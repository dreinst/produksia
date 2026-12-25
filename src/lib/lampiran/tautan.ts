import { createHash, randomBytes } from "node:crypto";
import type { PenggunaSesi } from "@/lib/hakAkses";
import type { KlienDb } from "@/lib/log";
import { kepalaDisposisi } from "@/lib/tipeBerkas";
import { PESAN_BERKAS_TIDAK_ADA, idTersimpan, bolehAksesBerkas, ambilBerkasTerlihat } from "@/lib/lampiran/akses";
import { dalamTransaksi, catatLogBerkas } from "@/lib/lampiran/simpan";

export const MAKS_TAUTAN_AKTIF = 10;
export const MASA_BERLAKU_TAUTAN = [1, 7, 30] as const;
export const MASA_BERLAKU_BAWAAN = 7;

export const PESAN_TAUTAN_TIDAK_BERLAKU = "Tautan tidak berlaku atau sudah kedaluwarsa";

export function hashTokenBagi(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

type HasilTautanPublik = { status: 200 | 404; kepala: Record<string, string>; isi?: Uint8Array<ArrayBuffer> };

const kepalaTautanPublik = (namaBerkas: string, ukuran: number): Record<string, string> => ({
  "Content-Type": "application/octet-stream",
  "Content-Disposition": kepalaDisposisi("attachment", namaBerkas),
  "Content-Length": String(ukuran),
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
});

async function tautanPublikBerlaku(klien: KlienDb, token: string, sekarang: Date) {
  if (!token || token.length > 200) return null;
  const t = await klien.tautanBagiBerkas.findUnique({
    where: { tokenHash: hashTokenBagi(token) },
    select: { id: true, kedaluwarsa: true, dicabutPada: true, berkas: { select: { id: true, namaBerkas: true, ukuran: true, dihapusPada: true, isiDihapusPada: true } } },
  });
  if (!t || t.dicabutPada || t.kedaluwarsa <= sekarang || t.berkas.dihapusPada || t.berkas.isiDihapusPada) return null;
  return t;
}

const TAUTAN_TIDAK_BERLAKU = { status: 404 as const, kepala: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" } };

export async function bacaTautanPublik(klien: KlienDb, token: string): Promise<HasilTautanPublik> {
  const sekarang = new Date();
  const t = await tautanPublikBerlaku(klien, token, sekarang);
  if (!t) return TAUTAN_TIDAK_BERLAKU;
  const isi = await klien.isiBerkas.findUnique({ where: { berkasId: t.berkas.id } });
  if (!isi) return TAUTAN_TIDAK_BERLAKU;
  await klien.tautanBagiBerkas.updateMany({ where: { id: t.id }, data: { jumlahUnduh: { increment: 1 }, terakhirDiunduh: sekarang } });
  return { status: 200, kepala: kepalaTautanPublik(t.berkas.namaBerkas, isi.isi.byteLength), isi: new Uint8Array(isi.isi) };
}

export async function periksaTautanPublik(klien: KlienDb, token: string): Promise<HasilTautanPublik> {
  const t = await tautanPublikBerlaku(klien, token, new Date());
  if (!t) return TAUTAN_TIDAK_BERLAKU;
  return { status: 200, kepala: kepalaTautanPublik(t.berkas.namaBerkas, t.berkas.ukuran) };
}

export async function buatTautanBagiBerkas(klien: KlienDb, pengguna: PenggunaSesi, berkasId: string, masaBerlaku: string): Promise<{ token: string; kedaluwarsa: Date; tautanId: string }> {
  const b = await ambilBerkasTerlihat(klien, pengguna, berkasId);
  if (!b) throw new Error(PESAN_BERKAS_TIDAK_ADA);
  if (!bolehAksesBerkas(pengguna, b, "bagikan")) throw new Error("Anda tidak punya hak membagikan berkas ini");
  const isian = masaBerlaku.trim();
  const hari = isian ? Number(isian) : MASA_BERLAKU_BAWAAN;
  if (!/^\d*$/.test(isian) || !(MASA_BERLAKU_TAUTAN as readonly number[]).includes(hari)) throw new Error("Masa berlaku tidak dikenal");
  const sekarang = new Date();
  const token = randomBytes(32).toString("base64url");
  const kedaluwarsa = new Date(sekarang.getTime() + hari * 24 * 60 * 60 * 1000);
  const tautanId = await dalamTransaksi(klien, async (tx) => {
    const terkunci = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "Berkas" WHERE "id" = ${b.id} AND "dihapusPada" IS NULL AND "isiDihapusPada" IS NULL FOR UPDATE`;
    if (terkunci.length === 0) throw new Error(PESAN_BERKAS_TIDAK_ADA);
    const aktif = await tx.tautanBagiBerkas.count({ where: { berkasId: b.id, dicabutPada: null, kedaluwarsa: { gt: sekarang } } });
    if (aktif >= MAKS_TAUTAN_AKTIF) throw new Error(`Berkas ini sudah punya ${MAKS_TAUTAN_AKTIF} tautan aktif; cabut salah satu dulu`);
    const t = await tx.tautanBagiBerkas.create({ data: { berkasId: b.id, tokenHash: hashTokenBagi(token), kedaluwarsa, dibuatOlehId: idTersimpan(pengguna), dibuatOlehNama: pengguna.nama }, select: { id: true } });
    await catatLogBerkas(tx, pengguna, b, "BAGIKAN", { keterangan: `Tautan bagi ${hari} hari`, meta: { kedaluwarsa: kedaluwarsa.toISOString() } });
    return t.id;
  });
  return { token, kedaluwarsa, tautanId };
}
