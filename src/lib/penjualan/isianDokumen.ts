import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import type { JenisNilai, ModeDokumen, TampilanEvent } from "@/prisma-klien/enums";
import { D, format, uang, type Desimal } from "@/lib/uang";
import { nilaiBaris } from "@/lib/nilaiBaris";
import { tanggalJatuhTempo } from "@/lib/pengaturanPerusahaan";
import { PERAN_TERTINGGI, punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { tanggalIso } from "@/lib/waktu";
import { KODE_BARANG_LAIN } from "@/lib/barangLainLain";

export type Klien = PrismaClient | Prisma.TransactionClient;
export type Angka = Desimal | number | string;

export const NOL = D(0);

export const JENIS_DOKUMEN_PENJUALAN = ["penawaran", "pesanan", "faktur", "penerimaan", "uangMuka"] as const;
export type JenisDokumenPenjualan = (typeof JENIS_DOKUMEN_PENJUALAN)[number];

export const LABEL_DOKUMEN_PENJUALAN: Record<JenisDokumenPenjualan, string> = {
  penawaran: "Penawaran Penjualan",
  pesanan: "Pesanan Penjualan",
  faktur: "Faktur Penjualan",
  penerimaan: "Penerimaan Penjualan",
  uangMuka: "Uang Muka Pelanggan",
};

export function jenisDokumenPenjualanSah(nilai: string): nilai is JenisDokumenPenjualan {
  return (JENIS_DOKUMEN_PENJUALAN as readonly string[]).includes(nilai);
}

export const TEKS_PEMBUKA_BAWAAN =
  "Bersama ini akan kami sampaikan anggaran yang diperlukan untuk acara yang saudara selenggarakan. Anggaran yang kami ajukan adalah sebagai berikut:";
export const TEKS_PENUTUP_BAWAAN =
  "Demikian pengajuan anggaran dari kami. Besar harapan kami untuk bisa bekerjasama dengan anda. Atas perhatian dan kerjasamanya kami ucapkan terima kasih.";
export const SEKSI_BAWAAN = ["Transportasi", "Akomodasi", "Venue", "Produksi", "Talent / Artis", "Kru / Tenaga", "Konsumsi", "Pemasaran", "Lain-lain"] as const;
export const MAKS_SEKSI = 60;
export const PANJANG_SEKSI_PENGATURAN = 60;

const panjang = (s: string) => Array.from(s).length;
export const potongKodeTitik = (s: string, batas: number) => (panjang(s) > batas ? Array.from(s).slice(0, batas).join("") : s);
export const rapikanSpasi = (s: string) => s.replace(/\s+/g, " ").trim();

export function rapikanDaftarSeksi(teks: string | null | undefined): string[] {
  const hasil: string[] = [];
  const sudah = new Set<string>();
  for (const baris of String(teks ?? "").split(/\r\n?|\n/)) {
    const s = potongKodeTitik(rapikanSpasi(baris), PANJANG_SEKSI_PENGATURAN);
    const kunci = s.toLocaleLowerCase("id-ID");
    if (!s || sudah.has(kunci)) continue;
    sudah.add(kunci);
    hasil.push(s);
    if (hasil.length >= MAKS_SEKSI) break;
  }
  return hasil;
}

export const ATURAN_TEKS = {
  judulCetak: { label: "Judul cetak", batas: 60 },
  perihal: { label: "Perihal", batas: 200 },
  lampiran: { label: "Lampiran", batas: 60 },
  referensi: { label: "Referensi", batas: 120 },
  teksPembuka: { label: "Teks pembuka", batas: 3000 },
  teksPenutup: { label: "Teks penutup", batas: 3000 },
  catatan: { label: "Catatan", batas: 3000 },
  catatanKanan: { label: "Catatan kanan", batas: 3000 },
  syaratPembayaran: { label: "Syarat pembayaran", batas: 3000 },
  infoBank: { label: "Info rekening", batas: 1000 },
  kepada: { label: "Kepada", batas: 200 },
  kepadaUp: { label: "U.p.", batas: 120 },
  kepadaAlamat: { label: "Alamat tujuan", batas: 500 },
  kepadaTelepon: { label: "Telepon tujuan", batas: 40 },
  kepadaEmail: { label: "Email tujuan", batas: 120 },
  namaEvent: { label: "Nama event", batas: 160 },
  venue: { label: "Venue", batas: 160 },
  tanggalEvent: { label: "Tanggal event", batas: 80 },
  keteranganAddOn: { label: "Keterangan add on", batas: 200 },
  terimaDari: { label: "Terima dari", batas: 200 },
  keperluan: { label: "Keperluan", batas: 300 },
} as const satisfies Record<string, { label: string; batas: number }>;
export type KolomTeks = keyof typeof ATURAN_TEKS;

export const KOLOM_TEKS_SURAT = [
  "perihal", "lampiran", "referensi", "teksPembuka", "teksPenutup", "catatan", "catatanKanan", "syaratPembayaran", "infoBank",
  "kepada", "kepadaUp", "kepadaAlamat", "kepadaTelepon", "kepadaEmail",
] as const satisfies readonly KolomTeks[];
export const KOLOM_TEKS_EVENT = ["namaEvent", "venue", "tanggalEvent"] as const satisfies readonly KolomTeks[];
export const KOLOM_TEKS_PENAWARAN = [...KOLOM_TEKS_SURAT, ...KOLOM_TEKS_EVENT, "judulCetak", "keteranganAddOn"] as const satisfies readonly KolomTeks[];
export const KOLOM_TEKS_PESANAN = [...KOLOM_TEKS_SURAT, ...KOLOM_TEKS_EVENT] as const satisfies readonly KolomTeks[];
export const KOLOM_TEKS_FAKTUR = [...KOLOM_TEKS_SURAT, "judulCetak"] as const satisfies readonly KolomTeks[];
export const KOLOM_TEKS_PENERIMAAN = ["judulCetak", "terimaDari", "keperluan", "catatan"] as const satisfies readonly KolomTeks[];
export const KOLOM_TEKS_UANG_MUKA = ["judulCetak", "terimaDari", "keperluan"] as const satisfies readonly KolomTeks[];

const POLA_EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function rapikanTeks(nilai: unknown): string | null {
  if (nilai === null || nilai === undefined) return null;
  const s = String(nilai).replace(/\r\n?/g, "\n").trim();
  return s === "" ? null : s;
}

export function bacaTeks(nilai: unknown, kolom: KolomTeks): string | null {
  const s = rapikanTeks(nilai);
  if (s === null) return null;
  const { label, batas } = ATURAN_TEKS[kolom];
  if (panjang(s) > batas) throw new Error(`${label} maksimal ${batas} karakter`);
  if (kolom === "kepadaEmail" && !POLA_EMAIL.test(s)) throw new Error("Email tujuan tidak valid");
  return s;
}

export function bacaTeksDokumen<K extends KolomTeks>(
  dataFormulir: FormData,
  kolom: readonly K[],
  opsi: { warisan?: Partial<Record<KolomTeks, string | null>> | null; bawaanSyarat?: string | null } = {},
): Record<K, string | null> {
  const hasil = {} as Record<K, string | null>;
  for (const k of kolom) {
    if (dataFormulir.has(k)) hasil[k] = bacaTeks(dataFormulir.get(k), k);
    else {
      const warisan = rapikanTeks(opsi.warisan?.[k] ?? null);
      hasil[k] = warisan ?? (k === "syaratPembayaran" ? rapikanTeks(opsi.bawaanSyarat ?? null) : null);
    }
  }
  return hasil;
}

export function bacaModeDokumen(nilai: unknown): ModeDokumen {
  const s = rapikanTeks(nilai);
  if (s === null || s === "STANDAR") return "STANDAR";
  if (s === "EVENT") return "EVENT";
  throw new Error("Mode dokumen tidak dikenal");
}

export function bacaTampilanEvent(nilai: unknown, bawaan: TampilanEvent = "RINCI"): TampilanEvent {
  const s = rapikanTeks(nilai);
  if (s === null) return bawaan;
  if (s === "RINCI" || s === "RINGKAS") return s;
  throw new Error("Tampilan event tidak dikenal");
}

export function bacaJenisNilai(nilai: unknown, untuk: "diskon" | "fee"): JenisNilai {
  const s = rapikanTeks(nilai);
  if (s === null) return untuk === "diskon" ? "NOMINAL" : "PERSEN";
  if (s === "NOMINAL" || s === "PERSEN") return s;
  throw new Error(untuk === "diskon" ? "Jenis diskon tidak dikenal" : "Jenis management fee tidak dikenal");
}

export function bacaAngka(nilai: unknown, label: string): Desimal {
  const s = rapikanTeks(nilai);
  if (s === null) return NOL;
  try {
    return uang(s);
  } catch {
    throw new Error(`${label} tidak valid`);
  }
}

export function bacaNilaiAddOn(nilai: unknown): Desimal | null {
  if (rapikanTeks(nilai) === null) return null;
  const d = bacaAngka(nilai, "Add on");
  if (d.isNegative()) throw new Error("Add on tidak boleh negatif");
  return d;
}

export function bacaTanggalIsian(nilai: unknown, pesanTidakValid: string): Date | null {
  const s = rapikanTeks(nilai);
  if (s === null) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) throw new Error(pesanTidakValid);
  const t = new Date(`${s}T12:00:00`);
  if (Number.isNaN(t.getTime()) || t.getFullYear() !== Number(m[1]) || t.getMonth() + 1 !== Number(m[2]) || t.getDate() !== Number(m[3])) throw new Error(pesanTidakValid);
  return t;
}

export function bacaBerlakuSampai(nilai: unknown, opsi: { saatBuat: boolean; hariIni?: Date }): Date | null {
  const t = bacaTanggalIsian(nilai, "Tanggal berlaku tidak valid");
  if (t && opsi.saatBuat && tanggalIso(t) < tanggalIso(opsi.hariIni ?? new Date())) throw new Error("Berlaku sampai tidak boleh sebelum hari ini");
  return t;
}

export function bacaJatuhTempo(dataFormulir: FormData, terminHari: number, tanggalFaktur: Date = new Date()): Date {
  const t = bacaTanggalIsian(dataFormulir.get("jatuhTempo"), "Jatuh tempo tidak valid");
  if (!t) return tanggalJatuhTempo(terminHari, tanggalFaktur);
  if (tanggalIso(t) < tanggalIso(tanggalFaktur)) throw new Error("Jatuh tempo tidak boleh sebelum tanggal faktur");
  return t;
}

export function bacaKopSuratId(dataFormulir: FormData): string | null {
  return rapikanTeks(dataFormulir.get("kopSuratId"));
}

export async function pastikanKopSuratDokumen(klien: Klien, kopSuratId: string | null, perusahaanId: string): Promise<string | null> {
  if (!kopSuratId) return null;
  const kop = await klien.kopSurat.findFirst({ where: { id: kopSuratId, perusahaanId, dihapusPada: null }, select: { id: true } });
  if (!kop) throw new Error("Kop surat tidak ditemukan atau bukan milik perusahaan dokumen");
  return kop.id;
}

export const MAKS_BARIS_DOKUMEN = 500;
export const FREKUENSI_MAKS = D(1_000_000);

export const ATURAN_TEKS_BARIS = {
  nama: { label: "nama", batas: 200 },
  deskripsi: { label: "deskripsi", batas: 3000 },
  satuan: { label: "satuan", batas: 20 },
  satuanFrekuensi: { label: "satuan frekuensi", batas: 20 },
  bagian: { label: "seksi", batas: 80 },
  keterangan: { label: "keterangan", batas: 300 },
} as const satisfies Record<string, { label: string; batas: number }>;
export type KolomTeksBaris = keyof typeof ATURAN_TEKS_BARIS;

export type BarisDokumen = {
  barangId: string | null;
  nama: string | null;
  deskripsi: string | null;
  jumlah: Desimal;
  satuan: string | null;
  frekuensi: Desimal;
  satuanFrekuensi: string | null;
  harga: Desimal;
  bagian: string | null;
  keterangan: string | null;
  urutan: number;
};

export function teksBaris(nilai: unknown, kolom: KolomTeksBaris, n: number): string | null {
  let s = rapikanTeks(nilai);
  if (s === null) return null;
  if (kolom === "bagian") s = rapikanSpasi(s);
  const { label, batas } = ATURAN_TEKS_BARIS[kolom];
  if (panjang(s) > batas) throw new Error(`Baris ${n}: ${label} maksimal ${batas} karakter`);
  return s;
}

export function bacaJsonBaris(raw: FormDataEntryValue | null, pesanKosong: string): unknown[] {
  if (typeof raw !== "string" || !raw) throw new Error(pesanKosong);
  let hasil: unknown;
  try {
    hasil = JSON.parse(raw);
  } catch {
    throw new Error("Format baris barang tidak valid");
  }
  if (!Array.isArray(hasil)) throw new Error(pesanKosong);
  return hasil;
}

export const objek = (x: unknown): Record<string, unknown> => (x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
export const idTeks = (x: unknown): string | null => (typeof x === "string" && x.trim() ? x.trim() : typeof x === "number" ? String(x) : null);
export const angkaMentah = (x: unknown): string | number | null | undefined => (typeof x === "string" || typeof x === "number" ? x : x == null ? undefined : String(x));

export function uraiBarisDokumen(larik: readonly unknown[], opsi: { mode: ModeDokumen }): BarisDokumen[] {
  if (larik.length > MAKS_BARIS_DOKUMEN) throw new Error(`Maksimal ${MAKS_BARIS_DOKUMEN} baris per dokumen`);
  const event = opsi.mode === "EVENT";
  const hasil: BarisDokumen[] = [];
  larik.forEach((mentah, i) => {
    const n = i + 1;
    const l = objek(mentah);
    const barangId = idTeks(l.barangId);
    const nama = teksBaris(l.nama, "nama", n);
    if (!barangId && !nama) return;
    const jumlah = uang(angkaMentah(l.jumlah));
    if (jumlah.lte(0)) return;
    let frekuensi = D(1);
    if (event && rapikanTeks(l.frekuensi) !== null) {
      frekuensi = uang(angkaMentah(l.frekuensi));
      if (frekuensi.lte(0)) throw new Error(`Baris ${n}: frekuensi harus lebih dari 0`);
      if (frekuensi.gt(FREKUENSI_MAKS)) throw new Error(`Baris ${n}: frekuensi maksimal 1.000.000`);
    }
    hasil.push({
      barangId,
      nama,
      deskripsi: teksBaris(l.deskripsi, "deskripsi", n),
      jumlah,
      satuan: teksBaris(l.satuan, "satuan", n),
      frekuensi,
      satuanFrekuensi: event ? teksBaris(l.satuanFrekuensi, "satuanFrekuensi", n) : null,
      harga: uang(angkaMentah(l.harga)),
      bagian: event ? teksBaris(l.bagian, "bagian", n) : null,
      keterangan: teksBaris(l.keterangan, "keterangan", n),
      urutan: hasil.length,
    });
  });
  if (hasil.length === 0) throw new Error("Minimal 1 baris barang dengan jumlah > 0 wajib diisi");
  if (hasil.some((l) => l.harga.isNegative())) throw new Error("Harga tidak boleh negatif");
  return hasil;
}

export function bacaBarisDokumen(dataFormulir: FormData, opsi: { mode: ModeDokumen }): BarisDokumen[] {
  return uraiBarisDokumen(bacaJsonBaris(dataFormulir.get("baris"), "Minimal 1 baris barang wajib diisi"), opsi);
}

export function adaBarisBebas(baris: readonly { barangId: string | null }[]): boolean {
  return baris.some((b) => !b.barangId);
}

export type KatalogBarisBebas = { idBarangLain: string | null; namaBarang: ReadonlyMap<string, string> };

export function pastikanHakBarisBebas(pengguna: PenggunaSesi, baris: readonly { barangId: string | null; nama?: string | null }[], katalog?: KatalogBarisBebas) {
  if (punyaHak(pengguna, "harga.nego")) return;
  const idLain = katalog?.idBarangLain ?? null;
  if (adaBarisBebas(baris) || (idLain && baris.some((b) => b.barangId === idLain))) {
    throw new Error('Baris bebas (tanpa barang katalog) butuh hak "Harga jual · boleh nego"');
  }
  for (const b of baris) {
    if (!b.barangId || !b.nama) continue;
    const asli = katalog?.namaBarang.get(b.barangId);
    if (asli !== undefined && rapikanSpasi(b.nama) !== rapikanSpasi(asli)) {
      throw new Error(`Mengganti nama barang ${asli} butuh hak "Harga jual · boleh nego"`);
    }
  }
}

export async function periksaHakBarisBebas(klien: Klien, pengguna: PenggunaSesi, baris: readonly { barangId: string | null; nama?: string | null }[]) {
  if (punyaHak(pengguna, "harga.nego")) return;
  const ids = [...new Set(baris.flatMap((b) => (b.barangId ? [b.barangId] : [])))];
  const daftar = await klien.barang.findMany({ where: { OR: [{ id: { in: ids } }, { kode: KODE_BARANG_LAIN }] }, select: { id: true, kode: true, nama: true } });
  pastikanHakBarisBebas(pengguna, baris, {
    idBarangLain: daftar.find((b) => b.kode === KODE_BARANG_LAIN)?.id ?? null,
    namaBarang: new Map(daftar.map((b) => [b.id, b.nama])),
  });
}

export async function periksaHargaNego(klien: Klien, pengguna: PenggunaSesi, daftarBaris: readonly { barangId: string; harga: Desimal }[]) {
  const daftarBarang = await klien.barang.findMany({
    where: { id: { in: daftarBaris.map((l) => l.barangId) } },
    select: { id: true, nama: true, hargaJual: true, hargaMinimum: true },
  });
  const peta = new Map(daftarBarang.map((b) => [b.id, b]));
  const bolehNego = punyaHak(pengguna, "harga.nego");
  const bolehBawahMinimum = PERAN_TERTINGGI.includes(pengguna.peran);
  for (const l of daftarBaris) {
    const b = peta.get(l.barangId);
    if (!b) continue;
    const hargaJual = D(b.hargaJual);
    const minimum = D(b.hargaMinimum);
    if (l.harga.lt(hargaJual) && !bolehNego) {
      throw new Error(`Harga ${b.nama} di bawah harga jual (${format(hargaJual)}). Nego harga perlu hak "Harga jual · boleh nego".`);
    }
    if (minimum.gt(0) && l.harga.lt(minimum) && !bolehBawahMinimum) {
      throw new Error(`Harga ${b.nama} di bawah harga minimum (${format(minimum)}). Hanya Pemilik atau Superadmin yang boleh.`);
    }
  }
}

export async function pastikanBarangBolehDijual(klien: Klien, barangIds: readonly string[], barangLama: readonly string[] = []) {
  const lama = new Set(barangLama);
  const baru = [...new Set(barangIds)].filter((id) => !lama.has(id));
  if (baru.length === 0) return;
  const terlarang = await klien.barang.findMany({
    where: { id: { in: baru }, OR: [{ titipanKlien: true }, { aktif: false }] },
    select: { nama: true, titipanKlien: true },
    orderBy: { nama: "asc" },
  });
  const b = terlarang[0];
  if (b) {
    throw new Error(
      b.titipanKlien
        ? `${b.nama} adalah titipan klien, bukan produk yang dijual; pakai baris bebas bila perlu dicantumkan`
        : `${b.nama} sudah nonaktif dan tidak bisa ditambahkan ke dokumen penjualan`,
    );
  }
}

export function barisBerbarang(baris: readonly BarisDokumen[]): { barangId: string; jumlah: Desimal; harga: Desimal }[] {
  return baris.flatMap((b) => (b.barangId ? [{ barangId: b.barangId, jumlah: b.jumlah, harga: b.harga }] : []));
}

export function dataBarisDokumen(baris: readonly (BarisDokumen & { barangId: string })[]) {
  return baris.map((l) => ({
    barangId: l.barangId,
    jumlah: l.jumlah,
    harga: l.harga,
    subtotal: nilaiBaris(l),
    frekuensi: l.frekuensi,
    satuanFrekuensi: l.satuanFrekuensi,
    bagian: l.bagian,
    urutan: l.urutan,
    nama: l.nama,
    deskripsi: l.deskripsi,
    satuan: l.satuan,
    keterangan: l.keterangan,
  }));
}
