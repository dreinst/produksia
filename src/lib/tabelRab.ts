/*
 * Rancangan acuan event berbentuk tabel RAB: bagian berhuruf berisi barang satu per satu, lalu Management Fee dan PPN di
 * bawahnya. Tipe dan hitungan murni tanpa Prisma, dipakai server dan komponen klien.
 *
 * Barang memperluas Butir (src/lib/acuanEvent.ts), jadi harga resmi, potret, dan penerapan memakai jalur yang sama.
 * `jumlah` = qty x freq dan selalu ditulis server; kalau suatu saat tidak cocok (rancangan pernah disimpan kode lama yang
 * hanya mengenal jumlah), yang dipakai `jumlah` lewat barisTabel. `pilih` selalu true: barang yang tidak perlu dihapus.
 *
 * harga, netIsi, jualLama, dan cek hanya untuk pemegang grade-event.kelola. Peran lain menerima barangUntukTim.
 */
import { kunciButir, netSatuan, type Butir, type DasarHarga, type Harga, type Skala } from "@/lib/acuanEvent";

export type AsalBarang = { nama: string; ukuran: string; satuan: string; qty: number; freq: number; satuanFreq: string };
export type Barang = Butir & {
  bagian: string;
  ukuran: string;
  qty: number;
  freq: number;
  satuanFreq: string;
  /** Isi baris saat diambil dari RAB contoh; null = ditambah belakangan. */
  asal: AsalBarang | null;
  /** Harga jual satuan di RAB contoh, hanya pembanding. */
  jualLama: number | null;
  /** Catatan pemeriksaan dari RAB contoh, misalnya qty x freq yang tidak cocok. */
  cek: string;
};
export type Bagian = { id: string; judul: string };
export type ContohAsal = { kunci: string; nama: string; skala: { peserta: number | null; hari: number | null; titik: number | null } };
export type TabelRancangan = { contoh: ContohAsal | null; bagian: Bagian[] };

/** Barang tanpa satu pun angka harga. */
export type BarangTim = Pick<Barang, "kunci" | "nama" | "kategori" | "satuan" | "jumlah" | "vendor" | "catatan" | "bagian" | "ukuran" | "qty" | "freq" | "satuanFreq" | "asal">;
/** Angka per barang yang hanya untuk Pemilik dan Superadmin. */
export type HargaBarang = { harga: Harga | null; netIsi: number | null; jualLama: number | null; cek: string };

/** Isi satu ContohRab.isi, ditulis skrip/impor-contoh-rab.ts. */
export type IsiContohRab = {
  bagian: { judul: string; barang: { deskripsi: string; ukuran: string; qty: number; satuan: string; freq: number; satuanFreq: string; vendor: string; kategori: string; catatan: string; netSatuan: number | null; jualLama: number | null; cek: string }[] }[];
};

export const FEE_BAWAAN = 10;
export const BATAS_BARANG = 800;
export const BATAS_BAGIAN = 40;
export const PANJANG = { nama: 200, ukuran: 200, satuan: 20, vendor: 120, catatan: 1000, judul: 120, kategori: 60 } as const;
const BATAS_ANGKA = 10_000_000_000_000;
const bulat = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

/** A, B, ... Z, AA, AB: huruf bagian mengikuti urutannya di tabel. */
export function hurufBagian(i: number): string {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

export const hitungJumlah = (qty: number, freq: number) => bulat(qty * freq, 4);

/** Barang dari kolom butir. Bila jumlahnya tidak lagi sama dengan qty x freq, jumlah yang dipercaya. */
export function barisTabel(butir: unknown): Barang[] {
  return (butir as Barang[]).map((b) => (hitungJumlah(b.qty, b.freq) === b.jumlah ? b : { ...b, qty: b.jumlah, freq: 1, satuanFreq: b.satuanFreq || "Event" }));
}

const satuNet = (n: number): Harga => ({ terendah: n, median: n, tertinggi: n, jumlahData: 1 });

/** Tabel awal dari RAB contoh, atau satu bagian kosong. Qty dan freq disalin apa adanya. */
export function susunTabel(contoh: (ContohAsal & { isi: IsiContohRab }) | null): { tabel: TabelRancangan; barang: Barang[] } {
  if (!contoh) return { tabel: { contoh: null, bagian: [{ id: "b1", judul: "Kebutuhan acara" }] }, barang: [] };
  const barang: Barang[] = [];
  const bagian = contoh.isi.bagian.map((b, i) => {
    const id = `b${i + 1}`;
    for (const x of b.barang) {
      const asal = { nama: x.deskripsi, ukuran: x.ukuran, satuan: x.satuan, qty: x.qty, freq: x.freq, satuanFreq: x.satuanFreq };
      barang.push({
        kunci: `rab-${barang.length + 1}`, nama: x.deskripsi, kategori: x.kategori, satuan: x.satuan, sifat: "sering", frekuensi: "", caraJumlah: "", pilih: true, jumlah: hitungJumlah(x.qty, x.freq), vendor: x.vendor, catatan: x.catatan,
        opsiVendor: [], harga: x.netSatuan === null ? null : satuNet(x.netSatuan), netIsi: null, bagian: id, ukuran: x.ukuran, qty: x.qty, freq: x.freq, satuanFreq: x.satuanFreq, asal, jualLama: x.jualLama, cek: x.cek,
      });
    }
    return { id, judul: b.judul };
  });
  return { tabel: { contoh: { kunci: contoh.kunci, nama: contoh.nama, skala: contoh.skala }, bagian }, barang };
}

/** Barang untuk peran tanpa NET, disusun dari kolom yang boleh. */
export function barangUntukTim(b: Barang): BarangTim {
  return {
    kunci: b.kunci, nama: b.nama, kategori: b.kategori, satuan: b.satuan, jumlah: b.jumlah, vendor: b.vendor, catatan: b.catatan, bagian: b.bagian, ukuran: b.ukuran, qty: b.qty, freq: b.freq, satuanFreq: b.satuanFreq,
    asal: b.asal && { nama: b.asal.nama, ukuran: b.asal.ukuran, satuan: b.asal.satuan, qty: b.asal.qty, freq: b.asal.freq, satuanFreq: b.asal.satuanFreq },
  };
}

/** Harga acuan untuk barang baru, dicari dari nama dan satuan yang sama persis. */
export type CariHarga = (nama: string, satuan: string) => Harga | null;
export const kunciHarga = (nama: string, satuan: string) => `${kunciButir(nama)}|${kunciButir(satuan)}`;

export type KirimanBarang = {
  kunci: string; bagian: string; nama: string; ukuran: string; qty: number; satuan: string; freq: number; satuanFreq: string; vendor: string; kategori: string; catatan: string;
  /** Kunci barang asal bila baris ini hasil gandakan; harganya disalin server. */
  salinDari?: string;
  netIsi?: number | null;
};
export type KirimanTabel = { bagian: Bagian[]; barang: KirimanBarang[] };

const TIDAK_TERBACA = "Isi tabel tidak terbaca. Muat ulang halaman lalu simpan lagi";
function teks(v: unknown, label: string, batas: number, wajib = false): string {
  const t = typeof v === "string" ? v.replace(/\u0000/g, "").trim() : "";
  if (wajib && !t) throw new Error(`${label} wajib diisi`);
  if ([...t].length > batas) throw new Error(`${label} maksimal ${batas} karakter`);
  return t;
}
function angka(v: unknown, label: string): number {
  const n = bulat(typeof v === "number" ? v : NaN, 2);
  if (!Number.isFinite(n) || n <= 0 || n > 1_000_000_000) throw new Error(`${label} harus lebih dari 0`);
  return n;
}

/**
 * Isi tabel yang dikirim formulir menjadi barang tersimpan. Yang tidak ada di kiriman berarti dihapus. Harga acuan, harga
 * jual lama, catatan pemeriksaan, dan isi asal selalu dari server; NET dari kiriman hanya dibaca bila `bolehNet`.
 */
export function terimaTabel(tersimpan: readonly Barang[], tabel: TabelRancangan, k: KirimanTabel, opsi: { bolehNet: boolean; cariHarga: CariHarga }): { tabel: TabelRancangan; barang: Barang[] } {
  if (!Array.isArray(k?.bagian) || !Array.isArray(k.barang)) throw new Error(TIDAK_TERBACA);
  if (k.barang.length > BATAS_BARANG) throw new Error(`Rancangan maksimal ${BATAS_BARANG} barang`);
  if (k.bagian.length === 0) throw new Error("Rancangan harus punya minimal satu bagian");
  if (k.bagian.length > BATAS_BAGIAN) throw new Error(`Rancangan maksimal ${BATAS_BAGIAN} bagian`);
  const idBagian = new Set<string>();
  const bagian = k.bagian.map((b, i) => {
    if (typeof b?.id !== "string" || !/^b[a-z0-9-]{1,40}$/.test(b.id) || idBagian.has(b.id)) throw new Error(TIDAK_TERBACA);
    idBagian.add(b.id);
    return { id: b.id, judul: teks(b.judul, `Nama bagian ${hurufBagian(i)}`, PANJANG.judul, true) };
  });
  const lama = new Map(tersimpan.map((b) => [b.kunci, b]));
  const terpakai = new Set<string>();
  const barang = k.barang.map((x): Barang => {
    if (typeof x?.kunci !== "string" || !/^(rab|tambahan)-[a-z0-9-]{1,40}$/.test(x.kunci) || terpakai.has(x.kunci) || !idBagian.has(x.bagian)) throw new Error(TIDAK_TERBACA);
    terpakai.add(x.kunci);
    const nama = teks(x.nama, `Nama barang di bagian ${hurufBagian(bagian.findIndex((b) => b.id === x.bagian))}`, PANJANG.nama, true);
    const satuan = teks(x.satuan, `Satuan ${nama}`, PANJANG.satuan, true);
    const qty = angka(x.qty, `Qty ${nama}`), freq = angka(x.freq, `Freq ${nama}`);
    const jumlah = hitungJumlah(qty, freq);
    const l = lama.get(x.kunci) ?? (typeof x.salinDari === "string" ? lama.get(x.salinDari) : undefined);
    let netIsi = l?.netIsi ?? null;
    if (opsi.bolehNet && x.netIsi !== undefined) {
      netIsi = x.netIsi === null ? null : typeof x.netIsi === "number" ? bulat(x.netIsi, 2) : NaN;
      if (netIsi !== null && (!Number.isFinite(netIsi) || netIsi < 0 || netIsi * jumlah > BATAS_ANGKA)) throw new Error(`NET ${nama} tidak sah`);
    }
    return {
      kunci: x.kunci, nama, satuan, qty, freq, jumlah, netIsi, bagian: x.bagian,
      kategori: teks(x.kategori, `Kategori ${nama}`, PANJANG.kategori, true), ukuran: teks(x.ukuran, `Ukuran ${nama}`, PANJANG.ukuran), satuanFreq: teks(x.satuanFreq, `Satuan freq ${nama}`, PANJANG.satuan, true),
      vendor: teks(x.vendor, `Vendor ${nama}`, PANJANG.vendor), catatan: teks(x.catatan, `Catatan ${nama}`, PANJANG.catatan),
      sifat: l ? l.sifat : "tambahan", frekuensi: "", caraJumlah: "", pilih: true, opsiVendor: [],
      harga: l ? l.harga : opsi.cariHarga(nama, satuan), asal: l?.asal ?? null, jualLama: l?.jualLama ?? null, cek: l?.cek ?? "",
    };
  });
  // urutan simpanan mengikuti urutan bagian, lalu urutan di dalamnya
  const urutan = new Map(bagian.map((b, i) => [b.id, i]));
  barang.sort((a, b) => urutan.get(a.bagian)! - urutan.get(b.bagian)!);
  return { tabel: { contoh: tabel.contoh, bagian }, barang };
}

/** Yang perlu diperiksa Pemilik: catatan dari RAB contoh dan barang yang isinya diganti sesudah NET-nya diambil. */
export function perluDicek(b: Pick<BarangTim, "nama" | "satuan" | "ukuran" | "asal">, h: Pick<HargaBarang, "harga" | "netIsi" | "cek">): string[] {
  const hasil = h.cek ? [h.cek] : [];
  if (b.asal && h.harga && h.netIsi === null) {
    const ganti = [kunciButir(b.nama) !== kunciButir(b.asal.nama) && `nama (semula ${b.asal.nama})`, kunciButir(b.satuan) !== kunciButir(b.asal.satuan) && `satuan (semula ${b.asal.satuan})`, kunciButir(b.ukuran) !== kunciButir(b.asal.ukuran) && `ukuran (semula ${b.asal.ukuran || "kosong"})`].filter(Boolean);
    if (ganti.length) hasil.push(`NET masih dari contoh, padahal ${ganti.join(" dan ")} sudah diganti`);
  }
  return hasil;
}

export const netBarang = (h: Pick<HargaBarang, "harga" | "netIsi">, dasar: DasarHarga) => netSatuan(h, dasar);

/** Bagian bawah RAB: Total, Management Fee, Sub total, PPN, Grand Total. Fee dan PPN dibulatkan ke rupiah. */
export type KakiRab = { total: number; fee: number; subTotal: number; ppn: number; grandTotal: number };
export function hitungKaki(total: number, feePersen: number, ppnPersen: number): KakiRab {
  // sen dan perseratus persen sebagai bilangan bulat, supaya 0,5 rupiah selalu naik dan sama di server dan peramban
  const persen = (sen: bigint, p: number) => Number((sen * BigInt(Math.round(p * 100)) + BigInt(500_000)) / BigInt(1_000_000));
  const sen = BigInt(Math.round(total * 100));
  const fee = persen(sen, feePersen);
  const subSen = sen + BigInt(fee) * BigInt(100);
  const ppn = persen(subSen, ppnPersen);
  const subTotal = Number(subSen) / 100;
  return { total, fee, subTotal, ppn, grandTotal: Number(subSen + BigInt(ppn) * BigInt(100)) / 100 };
}

/* ---------- Usulan qty menurut skala ---------- */

const IKUT_PESERTA = /\b(medali|medal|jersey|kaos|bib|race ?pack|goodie|souvenir|merchandise|snack|makan|dinner|lunch|breakfast|konsumsi|air mineral|minum|minuman|tumbler|totebag|sertifikat|welcome drink|coffee break|tiket|jeep|check in|hotel|kamar|polo shirt|slayer|payung|handuk)\b/i;
const SATUAN_ORANG = /^(pax|pcs|orang|paket|botol|porsi|box|lembar|room|kamar)$/i;
const SATUAN_HARI = /^(hari|day|days)$/i;
export type Usulan = { kunci: string; nama: string; bagian: string; kolom: "qty" | "freq"; sebelum: number; sesudah: number; satuan: string; alasan: string };

/**
 * Usulan qty dan freq dari perbandingan skala contoh dan skala rancangan. Hanya barang yang jelas mengikuti peserta, hari,
 * atau titik, dan dihitung dari qty contoh, jadi menerapkannya dua kali tidak melipatgandakan apa pun.
 */
export function usulanSkala(barang: readonly BarangTim[], contoh: ContohAsal | null, skala: Skala): Usulan[] {
  if (!contoh) return [];
  const hasil: Usulan[] = [];
  const { peserta, hari, titik } = contoh.skala;
  const f = (n: number) => n.toLocaleString("id-ID");
  for (const b of barang) {
    const a = b.asal;
    if (!a) continue;
    const usul = (kolom: "qty" | "freq", sesudah: number, satuan: string, alasan: string) => { if (sesudah !== b[kolom] && sesudah > 0) hasil.push({ kunci: b.kunci, nama: b.nama, bagian: b.bagian, kolom, sebelum: b[kolom], sesudah, satuan, alasan }); };
    // qty yang jauh di bawah jumlah peserta (piala, meja) tidak dianggap mengikuti peserta
    if (peserta && peserta !== skala.peserta && SATUAN_ORANG.test(a.satuan) && IKUT_PESERTA.test(a.nama) && a.qty >= peserta * 0.3) usul("qty", Math.ceil((a.qty * skala.peserta) / peserta), b.satuan, `peserta ${f(peserta)} menjadi ${f(skala.peserta)}`);
    else if (titik && titik !== skala.titik && /^titik$/i.test(a.satuan)) usul("qty", Math.max(1, Math.round((a.qty * skala.titik) / titik)), b.satuan, `titik ${f(titik)} menjadi ${f(skala.titik)}`);
    if (hari && hari > 1 && hari !== skala.hari && SATUAN_HARI.test(a.satuanFreq) && a.freq === hari) usul("freq", skala.hari, b.satuanFreq, `hari ${f(hari)} menjadi ${f(skala.hari)}`);
  }
  return hasil;
}

const KATA_UMUM = new Set(["dan", "atau", "untuk", "dengan", "acara", "event", "area", "utama", "lain", "biaya", "sewa", "tim", "paket"]);
const kata = (s: string) => kunciButir(s).replace(/[^a-z0-9 ]/g, " ").split(" ").filter((k) => k.length > 2 && !KATA_UMUM.has(k));

/** Kebutuhan yang belum terwakili: tidak ada barang yang memuat dua kata pertama namanya. */
export function belumAda<T extends { nama: string }>(kebutuhan: readonly T[], barang: readonly { nama: string }[]): T[] {
  const ada = barang.map((b) => new Set(kata(b.nama)));
  return kebutuhan.filter((k) => {
    const inti = kata(k.nama).slice(0, 2);
    return inti.length > 0 && !ada.some((s) => inti.every((w) => s.has(w)));
  });
}
