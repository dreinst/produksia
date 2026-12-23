import "dotenv/config";
import { existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { db } from "../src/lib/db";
import { kunciNamaPemasok } from "../src/lib/namaPemasok";
import { argumen, dalamTransaksi, pastikanArgumen } from "./tujuan-basis-data";

/*
 * Memuat pesanan vendor dari basis data SQLite bot WhatsApp (tabel `pesanan`) ke PesananWaPemasok.
 *
 *   npx tsx skrip/impor-pesanan-wa.ts --berkas=<vendor.db> [--terapkan] [--produksi]
 *
 * Kuncinya periode + chat: semua baris satu chat dalam satu periode diganti dengan isi berkas, pasangan lain dibiarkan.
 * Yang isinya sama tidak ditulis ulang, jadi aman diulang. Sumbernya chat pribadi: keluaran, log, dan pesan galat skrip
 * ini hanya berisi jumlah, tidak pernah isi baris.
 */

const TEKS = ["barang", "jumlah", "acara", "status", "pesan_terakhir"] as const;
type Baris = { periode: string; chat: string; urutan: number; vendor: string; diSheet: boolean; pemasokId: string | null; barang: string | null; jumlah: string | null; acara: string | null; status: string | null; pesanTerakhir: string | null };
class GalatImpor extends Error {}

function baca(alamat: string): Map<string, Baris[]> {
  if (!existsSync(alamat)) throw new GalatImpor("berkas tidak ditemukan");
  const sumber = new DatabaseSync(alamat, { readOnly: true });
  try {
    const kolom = new Set(sumber.prepare("SELECT name FROM pragma_table_info('pesanan')").all().map((k) => String(k.name)));
    const kurang = ["periode", "chat", "vendor", "di_sheet", ...TEKS].filter((k) => !kolom.has(k));
    if (kurang.length) throw new GalatImpor(`tabel pesanan tidak punya kolom ${kurang.join(", ")}`);
    const teks = (v: unknown) => (v === null || v === undefined ? null : String(v).trim() || null);
    const hasil = new Map<string, Baris[]>();
    for (const [i, b] of sumber.prepare("SELECT * FROM pesanan ORDER BY rowid").all().entries()) {
      const periode = teks(b.periode), chat = teks(b.chat), vendor = teks(b.vendor);
      if (!periode || !chat || !vendor) throw new GalatImpor(`baris ke-${i + 1} tanpa periode, chat, atau vendor`);
      if (Number(b.di_sheet) !== 0 && Number(b.di_sheet) !== 1) throw new GalatImpor(`baris ke-${i + 1}: di_sheet harus 0 atau 1`);
      const kunci = JSON.stringify([periode, chat]);
      const grup = hasil.get(kunci) ?? [];
      grup.push({ periode, chat, urutan: grup.length + 1, vendor, diSheet: Number(b.di_sheet) === 1, pemasokId: null, barang: teks(b.barang), jumlah: teks(b.jumlah), acara: teks(b.acara), status: teks(b.status), pesanTerakhir: teks(b.pesan_terakhir) });
      hasil.set(kunci, grup);
    }
    return hasil;
  } finally {
    sumber.close();
  }
}

async function main() {
  pastikanArgumen(["--berkas=", "--terapkan", "--produksi"]);
  const alamat = argumen("--berkas"), terapkan = process.argv.includes("--terapkan");
  if (!alamat) throw new GalatImpor("isi --berkas=<vendor.db>");
  const sumber = baca(alamat);
  await dalamTransaksi(terapkan, async (tx) => {
    if (terapkan) await tx.$executeRawUnsafe('LOCK TABLE "PesananWaPemasok" IN SHARE ROW EXCLUSIVE MODE');
    const pemasok = new Map((await tx.aliasPemasok.findMany({ select: { kunci: true, pemasokId: true } })).map((a) => [a.kunci, a.pemasokId]));
    for (const p of await tx.pemasok.findMany({ select: { id: true, nama: true } })) pemasok.set(kunciNamaPemasok(p.nama), p.id);
    const n = { baru: 0, ganti: 0, sama: 0, baris: 0, tanpaPemasok: 0 };
    for (const grup of sumber.values()) {
      // nama kontak (di_sheet = 0) tidak ditautkan walau kebetulan sama dengan nama pemasok
      for (const b of grup) { b.pemasokId = b.diSheet ? (pemasok.get(kunciNamaPemasok(b.vendor)) ?? null) : null; if (!b.pemasokId) n.tanpaPemasok++; }
      n.baris += grup.length;
      const { periode, chat } = grup[0];
      const ada = await tx.pesananWaPemasok.findMany({ where: { periode, chat }, orderBy: { urutan: "asc" }, omit: { id: true, diimporPada: true } });
      const sidik = (daftar: Baris[]) => JSON.stringify(daftar.map((b) => [b.urutan, b.vendor, b.diSheet, b.pemasokId, b.barang, b.jumlah, b.acara, b.status, b.pesanTerakhir]));
      if (sidik(ada) === sidik(grup)) { n.sama++; continue; }
      if (ada.length) n.ganti++; else n.baru++;
      if (!terapkan) continue;
      await tx.pesananWaPemasok.deleteMany({ where: { periode, chat } });
      await tx.pesananWaPemasok.createMany({ data: grup });
    }
    const ringkas = `${sumber.size} chat per periode (${n.baru} baru, ${n.ganti} diganti, ${n.sama} sama), ${n.baris} baris, ${n.tanpaPemasok} belum tertaut ke pemasok`;
    console.log(ringkas);
    if (terapkan && n.baru + n.ganti > 0) await tx.logAktivitas.create({ data: { penggunaNama: "Skrip impor pesanan WhatsApp", aksi: "IMPOR", jenis: "Pesanan WhatsApp", modul: "pesanan-wa", nomor: "Impor pesanan WhatsApp", keterangan: ringkas } });
  });
  console.log(terapkan ? "SELESAI, tersimpan dalam satu transaksi." : "Belum ada yang ditulis. Tambahkan --terapkan untuk menulis.");
}

// pesan galat Prisma dan SQLite bisa mengutip isi baris, jadi hanya jenis dan kodenya yang dicetak
main().catch((e) => {
  const aman = e instanceof GalatImpor || (e as Error).message.startsWith("Basis data ini bukan replika") || (e as Error).message.startsWith("Argumen tidak dikenal");
  console.error(`GAGAL: ${aman ? (e as Error).message : `${(e as Error).name} ${(e as { code?: string }).code ?? ""}`.trim()}`);
  process.exitCode = 1;
}).finally(() => db.$disconnect());
