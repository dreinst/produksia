import type { Prisma, TagBerkas } from "@/prisma-klien/client";
import type { PenggunaSesi } from "@/lib/hakAkses";
import type { KlienDb } from "@/lib/log";
import { disajikanInline, kepalaDisposisi } from "@/lib/tipeBerkas";
import { loloskanWildcard, normalkanKataCari } from "@/lib/daftar";
import { PESAN_BERKAS_TIDAK_ADA, ruangTersembunyi, syaratBerkasTerlihat, PILIH_META, ambilBerkasTerlihat, teks, syaratTag } from "@/lib/lampiran/akses";
import { catatLogBerkas } from "@/lib/lampiran/simpan";

export type HasilKirim = { status: 200 | 304 | 401 | 404; kepala: Record<string, string>; isi?: Uint8Array<ArrayBuffer>; galat?: string };

const cocokEtag = (ifNoneMatch: string | null, etag: string) =>
  !!ifNoneMatch && ifNoneMatch.split(",").some((t) => { const x = t.trim().replace(/^W\//, ""); return x === etag || x === "*"; });

export async function bacaUntukDikirim(klien: KlienDb, pengguna: PenggunaSesi | null, id: string, opsi: { unduh: boolean; ifNoneMatch: string | null }): Promise<HasilKirim> {
  if (!pengguna) return { status: 401, kepala: {}, galat: "Belum masuk" };
  const b = await ambilBerkasTerlihat(klien, pengguna, id);
  if (!b) return { status: 404, kepala: {}, galat: PESAN_BERKAS_TIDAK_ADA };
  const etag = `"${b.sha256}"`;
  const kepalaCache: Record<string, string> = opsi.unduh ? { "Cache-Control": "private, no-store" } : { ETag: etag, "Cache-Control": "private, no-cache" };
  if (!opsi.unduh && cocokEtag(opsi.ifNoneMatch, etag)) return { status: 304, kepala: kepalaCache };
  const isi = await klien.isiBerkas.findUnique({ where: { berkasId: b.id } });
  if (!isi) return { status: 404, kepala: {}, galat: PESAN_BERKAS_TIDAK_ADA };
  const inline = !opsi.unduh && disajikanInline(b.tipeMime);
  if (opsi.unduh) {
    try {
      await catatLogBerkas(klien, pengguna, b, "UNDUH");
    } catch (galat) {
      console.error("[berkas] gagal mencatat unduhan", galat);
    }
  }
  return {
    status: 200,
    kepala: {
      ...kepalaCache,
      "Content-Type": inline ? b.tipeMime : "application/octet-stream",
      "Content-Disposition": kepalaDisposisi(inline ? "inline" : "attachment", b.namaBerkas),
      "Content-Length": String(isi.isi.byteLength),
      "X-Content-Type-Options": "nosniff",
    },
    isi: new Uint8Array(isi.isi),
  };
}

export type SaringBerkas = {
  folderKode?: string | null;
  jenisEntitas?: string | null;
  entitasId?: string | null;
  proyekId?: string | null;
  q?: string | null;
  tag?: TagBerkas | null;
  perusahaanId?: string | null;
  sampah?: boolean;
  id?: string | null;
};

const PILIH_BARIS = { ...PILIH_META, folder: { select: { nama: true } }, proyek: { select: { kode: true, nama: true } } } as const satisfies Prisma.BerkasSelect;
export type BarisBerkas = Prisma.BerkasGetPayload<{ select: typeof PILIH_BARIS }>;

export async function daftarBerkasTerlihat(
  klien: KlienDb,
  pengguna: PenggunaSesi,
  saring: SaringBerkas = {},
  halaman?: { lewati: number; ambil: number },
): Promise<{ total: number; baris: BarisBerkas[] }> {
  const ruang = await ruangTersembunyi(klien, pengguna);
  const q = teks(saring.q);
  const where: Prisma.BerkasWhereInput = {
    AND: [
      syaratBerkasTerlihat(pengguna, ruang, { sampah: saring.sampah }),
      saring.id ? { id: saring.id } : {},
      saring.folderKode ? { folderKode: saring.folderKode } : {},
      saring.jenisEntitas ? { jenisEntitas: saring.jenisEntitas } : {},
      saring.entitasId ? { entitasId: saring.entitasId } : {},
      saring.proyekId !== undefined ? { proyekId: saring.proyekId } : {},
      q ? { namaBerkas: { contains: q, mode: "insensitive" as const } } : {},
      saring.tag ? syaratTag(saring.tag) : {},
      saring.perusahaanId ? { perusahaanId: saring.perusahaanId } : {},
    ],
  };
  const [total, baris] = await Promise.all([
    klien.berkas.count({ where }),
    klien.berkas.findMany({
      where,
      select: PILIH_BARIS,
      orderBy: saring.sampah ? [{ dihapusPada: "desc" }, { id: "asc" }] : [{ dibuatPada: "desc" }, { id: "asc" }],
      ...(halaman ? { skip: halaman.lewati, take: halaman.ambil } : {}),
    }),
  ]);
  return { total, baris };
}

export async function daftarFolderTerlihat(klien: KlienDb, pengguna: PenggunaSesi, opsi: { perusahaanId?: string | null } = {}): Promise<{ kode: string; nama: string; terbatas: boolean; jumlah: number }[]> {
  const ruang = await ruangTersembunyi(klien, pengguna);
  const [folder, hitungan] = await Promise.all([
    klien.folderBerkas.findMany({ orderBy: [{ urutan: "asc" }, { kode: "asc" }], select: { kode: true, nama: true, terbatas: true } }),
    klien.berkas.groupBy({
      by: ["folderKode"],
      where: { AND: [syaratBerkasTerlihat(pengguna, ruang), opsi.perusahaanId ? { perusahaanId: opsi.perusahaanId } : {}] },
      _count: { _all: true },
    }),
  ]);
  const jumlah = new Map(hitungan.map((h) => [h.folderKode, h._count._all]));
  return folder.filter((f) => !ruang || !ruang.folder.includes(f.kode)).map((f) => ({ kode: f.kode, nama: f.nama, terbatas: f.terbatas, jumlah: jumlah.get(f.kode) ?? 0 }));
}

export type HasilCariBerkas = { id: string; namaBerkas: string; tipeMime: string; folderKode: string; jenisEntitas: string | null; perusahaanId: string; dibuatPada: Date; tautan: string };

export async function cariBerkas(klien: KlienDb, pengguna: PenggunaSesi, q: string, perusahaanId?: string | null): Promise<HasilCariBerkas[]> {
  const kata = normalkanKataCari(q);
  if (!kata) return [];
  const ruang = await ruangTersembunyi(klien, pengguna);
  const baris = await klien.berkas.findMany({
    where: { AND: [syaratBerkasTerlihat(pengguna, ruang), { namaBerkas: { contains: loloskanWildcard(kata), mode: "insensitive" as const } }, perusahaanId ? { perusahaanId } : {}] },
    select: { id: true, namaBerkas: true, tipeMime: true, folderKode: true, jenisEntitas: true, perusahaanId: true, dibuatPada: true },
    orderBy: [{ dibuatPada: "desc" }, { id: "asc" }],
    take: 10,
  });
  return baris.map((b) => ({ ...b, tautan: `/berkas?sorot=${b.id}` }));
}

export async function ringkasPenyimpanan(klien: KlienDb): Promise<{ jumlah: number; totalByte: number }> {
  const r = await klien.berkas.aggregate({ where: { isiDihapusPada: null }, _count: { _all: true }, _sum: { ukuran: true } });
  return { jumlah: r._count._all, totalByte: r._sum.ukuran ?? 0 };
}

export async function bacaIsiBerkas(klien: KlienDb, berkasId: string): Promise<Uint8Array<ArrayBuffer> | null> {
  const isi = await klien.isiBerkas.findUnique({ where: { berkasId } });
  return isi ? new Uint8Array(isi.isi) : null;
}
