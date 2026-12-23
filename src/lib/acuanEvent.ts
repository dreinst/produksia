/*
 * Acuan RAB per jenis event: tipe dan hitungan murni, tanpa basis data dan tanpa Prisma, supaya dipakai server dan
 * komponen klien. Acuan dihitung dari RAB nyata di luar repo dan dimuat lewat skrip/impor-acuan-event.ts.
 *
 * Rancangan = daftar butir. Tiap butir punya jumlah dan tiga harga NET (terendah, median, tertinggi) yang sudah
 * dikalikan skala event. NET, grade, dan margin hanya untuk pemegang grade-event.kelola (Superadmin dan Pemilik).
 * Penyusun lain (Admin) menerima harga jual saja, dihitung di server lewat jualUntukTim.
 * Peran lain menerima ButirTim dari butirUntukTim, yang disusun dari daftar kolom yang boleh.
 */

export const DASAR_HARGA = ["terendah", "median", "tertinggi"] as const;
export type DasarHarga = (typeof DASAR_HARGA)[number];
export const LABEL_DASAR: Record<DasarHarga, string> = { terendah: "Terendah", median: "Median", tertinggi: "Tertinggi" };
export function dasarHargaSah(v: unknown): v is DasarHarga {
  return typeof v === "string" && (DASAR_HARGA as readonly string[]).includes(v);
}

export type Pendorong = "tetap" | "peserta" | "hari" | "titik";
export type Skala = { peserta: number; hari: number; titik: number };

type Sebaran = { terendah: number; median: number; tertinggi: number; jumlahData: number };
export type KebutuhanAcuan = {
  nama: string;
  kategori: string;
  satuan: string | null;
  cara: "per satuan" | "per acara";
  sifat: "wajib" | "sering" | "opsional";
  frekuensi: { teks: string };
  jumlah?: { pendorong: Pendorong; nilai: number } | null;
  hargaNet?: Sebaran;
  biayaNet?: Sebaran & { pendorong: Pendorong; nilai: number };
  vendor: { nama: string; proyek: string[]; internal: boolean }[];
};
export type ProyekAcuan = { kunci: string; nama: string; tanggal: string | null; skala: { peserta: number | null; hari: number | null; titik: number | null }; totalNet: number | null; tanda: string | null };
export type TahapAcuan = { tahap: string; hMulai: number; hSelesai: number; jam: string | null; penanggungJawab: string | null; dasar: string; proyek: string | null };
export type IsiAcuan = {
  jenis: string;
  nama: string;
  jumlahContoh: number;
  contohDenganNet: string[] | number;
  kelayakan: string;
  peringatan: string[];
  proyek: ProyekAcuan[];
  kebutuhan: KebutuhanAcuan[];
  timeline: TahapAcuan[];
  kru: { peran: string; jumlah: Record<string, number> }[];
  ceklis: { teks: string; dasar: string }[];
};

export type Harga = Record<DasarHarga, number> & { jumlahData: number };
export type Butir = {
  kunci: string;
  nama: string;
  kategori: string;
  satuan: string;
  sifat: "wajib" | "sering" | "opsional" | "tambahan";
  frekuensi: string;
  caraJumlah: string;
  pilih: boolean;
  jumlah: number;
  vendor: string;
  catatan: string;
  opsiVendor: { nama: string; acara: string }[];
  /** NET satuan dari acuan; null = belum ada harga. */
  harga: Harga | null;
  /** NET satuan yang diisi Pemilik, mengalahkan harga acuan. */
  netIsi: number | null;
};
/** Butir tanpa satu pun angka harga. */
export type ButirTim = Omit<Butir, "harga" | "netIsi">;

export const kunciButir = (nama: string) => nama.trim().replace(/\s+/g, " ").toLowerCase();
const CARA_JUMLAH: Record<Pendorong, string> = { tetap: "jumlah tetap per acara", peserta: "mengikuti jumlah peserta", hari: "mengikuti jumlah hari", titik: "mengikuti jumlah titik" };
const bulat2 = (n: number) => Math.round(n * 100) / 100;
const kali = (p: Pendorong, s: Skala) => (p === "tetap" ? 1 : s[p]);

/** Butir awal dari acuan untuk satu skala. Kebutuhan wajib dan sering terpilih, opsional tidak. */
export function susunButir(acuan: IsiAcuan, skala: Skala): Butir[] {
  const namaProyek = new Map(acuan.proyek.map((p) => [p.kunci, p.nama]));
  return acuan.kebutuhan.map((k) => {
    let jumlah = 1;
    let harga: Harga | null = null;
    // tanpa NET pun jumlahnya tetap berguna (misalnya medali satu per peserta); harganya diisi menyusul
    const perSatuan = !!k.jumlah && (k.cara === "per satuan" ? !!k.hargaNet : !k.biayaNet);
    if (perSatuan) jumlah = Math.max(1, Math.round(k.jumlah!.nilai * kali(k.jumlah!.pendorong, skala)));
    if (perSatuan && k.cara === "per satuan" && k.hargaNet) {
      harga = { terendah: k.hargaNet.terendah, median: k.hargaNet.median, tertinggi: k.hargaNet.tertinggi, jumlahData: k.hargaNet.jumlahData };
    } else if (k.biayaNet && k.biayaNet.median > 0) {
      // rentang mengikuti skala yang sama dengan median
      const b = k.biayaNet;
      const tengah = b.nilai * kali(b.pendorong, skala);
      harga = { terendah: Math.round((tengah * b.terendah) / b.median), median: Math.round(tengah), tertinggi: Math.round((tengah * b.tertinggi) / b.median), jumlahData: b.jumlahData };
    }
    return {
      kunci: kunciButir(k.nama),
      nama: k.nama,
      kategori: k.kategori,
      satuan: perSatuan ? (k.satuan ?? "unit") : "paket",
      sifat: k.sifat,
      frekuensi: k.frekuensi.teks,
      caraJumlah: perSatuan ? CARA_JUMLAH[k.jumlah!.pendorong] : "satu paket per acara",
      pilih: k.sifat !== "opsional",
      jumlah,
      vendor: "",
      catatan: "",
      opsiVendor: k.vendor.map((v) => ({ nama: v.nama, acara: v.proyek.map((p) => namaProyek.get(p) ?? p).join(", ") })),
      harga,
      netIsi: null,
    };
  });
}

/** NET satuan yang berlaku: isian Pemilik, lalu harga acuan menurut dasar yang dipilih. null = belum ada harga. */
export function netSatuan(b: Pick<Butir, "harga" | "netIsi">, dasar: DasarHarga): number | null {
  return b.netIsi ?? b.harga?.[dasar] ?? null;
}

export function netButir(b: Pick<Butir, "harga" | "netIsi" | "jumlah">, dasar: DasarHarga): number | null {
  const s = netSatuan(b, dasar);
  return s === null ? null : bulat2(b.jumlah * s);
}

export type RingkasanRancangan = { total: number; dipilih: number; tanpaHarga: string[]; perKategori: { kategori: string; total: number }[] };

/** Total butir terpilih. Butir tanpa harga tidak dihitung nol diam-diam: namanya dikembalikan di tanpaHarga. */
export function ringkasRancangan(butir: readonly Butir[], dasar: DasarHarga): RingkasanRancangan {
  const terpilih = butir.filter((b) => b.pilih);
  const kategori = new Map<string, number>();
  const tanpaHarga: string[] = [];
  let total = 0;
  for (const b of terpilih) {
    const n = netButir(b, dasar);
    if (n === null) tanpaHarga.push(b.nama);
    else total += n;
    kategori.set(b.kategori, bulat2((kategori.get(b.kategori) ?? 0) + (n ?? 0)));
  }
  return { total: bulat2(total), dipilih: terpilih.length, tanpaHarga, perKategori: [...kategori].map(([k, t]) => ({ kategori: k, total: t })).sort((a, b) => b.total - a.total) };
}

/**
 * Pratinjau harga jual usulan di peramban. Rumus dan pembulatannya sama dengan hitungHargaJualUsulan
 * (src/lib/gradeEvent.ts, setengah ke atas), dihitung dengan BigInt karena Prisma.Decimal tidak dibawa ke klien.
 */
export function hargaJualPratinjau(biaya: number, marginPersen: number): number {
  const atas = BigInt(Math.round(biaya * 100)) * BigInt(10000);
  const bawah = BigInt(10000 - Math.round(marginPersen * 100)) * BigInt(100);
  const dua = BigInt(2);
  return Number((dua * atas + bawah) / (dua * bawah));
}

/** Harga jual untuk penyusun tanpa hak NET. `satuan` null = belum ada harga; `total` dihitung dari total NET supaya sama dengan yang dilihat Pemilik. */
export type JualTim = { satuan: Record<string, number | null>; total: number; sementara: boolean };

/** Hanya memuat hasil akhir: NET, dasar harga, kode grade, dan margin tidak ikut dikembalikan. `sementara` = grade belum ditetapkan Pemilik. */
export function jualUntukTim(butir: readonly Butir[], dasar: DasarHarga, marginPersen: number, sementara: boolean): JualTim {
  return {
    satuan: Object.fromEntries(butir.map((b) => {
      const s = netSatuan(b, dasar);
      // dua desimal supaya harga satuan kecil dengan jumlah besar tidak melenceng
      return [b.kunci, s === null ? null : hargaJualPratinjau(s * 100, marginPersen) / 100];
    })),
    total: hargaJualPratinjau(ringkasRancangan(butir, dasar).total, marginPersen),
    sementara,
  };
}

/** Butir untuk peran tanpa NET: disusun dari kolom yang boleh, jadi kolom baru tidak ikut terkirim tanpa sengaja. */
export function butirUntukTim(b: Butir): ButirTim {
  return {
    kunci: b.kunci, nama: b.nama, kategori: b.kategori, satuan: b.satuan, sifat: b.sifat, frekuensi: b.frekuensi, caraJumlah: b.caraJumlah,
    pilih: b.pilih, jumlah: b.jumlah, vendor: b.vendor, catatan: b.catatan, opsiVendor: b.opsiVendor.map((v) => ({ nama: v.nama, acara: v.acara })),
  };
}

/** Tanggal kalender (YYYY-MM-DD) dari hari H ditambah selisih hari; hMulai -30 = 30 hari sebelum hari H. */
export function tanggalDariHariH(hariH: string, selisih: number): string {
  const d = new Date(`${hariH}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + selisih);
  return d.toISOString().slice(0, 10);
}
export const teksHari = (h: number) => (h === 0 ? "Hari H" : h < 0 ? `H-${-h}` : `H+${h}`);

export const BATAS_BUTIR = 400;
export const PANJANG_NAMA_BUTIR = 200;
export const PANJANG_VENDOR_BUTIR = 120;
export const PANJANG_CATATAN_BUTIR = 300;
export const PANJANG_SATUAN_BUTIR = 20;
const BATAS_ANGKA = 10_000_000_000_000;

export type KirimanButir = { kunci: string; pilih: boolean; jumlah: number; vendor: string; catatan: string; netIsi?: number | null; nama?: string; kategori?: string; satuan?: string };

function teksIsian(v: unknown, label: string, batas: number, wajib = false): string {
  const t = typeof v === "string" ? v.replace(/\u0000/g, "").trim() : "";
  if (wajib && !t) throw new Error(`${label} wajib diisi`);
  if ([...t].length > batas) throw new Error(`${label} maksimal ${batas} karakter`);
  return t;
}

/**
 * Menggabungkan kiriman formulir ke butir tersimpan. Nama, kategori, satuan, dan harga butir acuan selalu dari server.
 * `bolehNet` false: NET dari kiriman diabaikan dan NET tersimpan dipertahankan. Bila skala berubah, jumlah yang masih
 * sama dengan hitungan lama ikut dihitung ulang, sedangkan jumlah yang sudah diubah tim dibiarkan. Butir tersimpan yang
 * tidak ada di kiriman hanya dihapus bila berupa tambahan.
 */
export function gabungKiriman(tersimpan: readonly Butir[], kiriman: readonly KirimanButir[], opsi: { bolehNet: boolean; hitunganLama?: readonly Butir[]; hitunganBaru?: readonly Butir[] }): Butir[] {
  if (kiriman.length > BATAS_BUTIR) throw new Error(`Rancangan maksimal ${BATAS_BUTIR} baris`);
  const perKunci = new Map<string, KirimanButir>();
  for (const k of kiriman) {
    if (typeof k?.kunci !== "string" || perKunci.has(k.kunci)) throw new Error("Isi rancangan tidak terbaca. Muat ulang halaman lalu simpan lagi");
    perKunci.set(k.kunci, k);
  }
  const lama = new Map((opsi.hitunganLama ?? []).map((b) => [b.kunci, b]));
  const baru = new Map((opsi.hitunganBaru ?? []).map((b) => [b.kunci, b]));
  const terapkan = (dasar: Butir, k: KirimanButir): Butir => {
    let jumlah = bulat2(Number(k.jumlah));
    if (!Number.isFinite(jumlah) || jumlah <= 0 || jumlah > BATAS_ANGKA) throw new Error(`Jumlah ${dasar.nama} harus lebih dari 0`);
    const b = baru.get(dasar.kunci);
    if (b && lama.get(dasar.kunci)?.jumlah === jumlah) jumlah = b.jumlah;
    let netIsi = dasar.netIsi;
    if (opsi.bolehNet && k.netIsi !== undefined) {
      netIsi = k.netIsi === null ? null : bulat2(Number(k.netIsi));
      if (netIsi !== null && (!Number.isFinite(netIsi) || netIsi < 0 || netIsi * jumlah > BATAS_ANGKA)) throw new Error(`NET ${dasar.nama} tidak sah`);
    }
    return { ...dasar, harga: b ? b.harga : dasar.harga, pilih: k.pilih === true, jumlah, vendor: teksIsian(k.vendor, `Vendor ${dasar.nama}`, PANJANG_VENDOR_BUTIR), catatan: teksIsian(k.catatan, `Catatan ${dasar.nama}`, PANJANG_CATATAN_BUTIR), netIsi };
  };
  const hasil: Butir[] = [];
  for (const b of tersimpan) {
    const k = perKunci.get(b.kunci);
    if (k) hasil.push(terapkan(b, k));
    else if (b.sifat !== "tambahan") hasil.push(b);
    perKunci.delete(b.kunci);
  }
  for (const k of perKunci.values()) {
    if (!/^tambahan-[a-z0-9-]{1,40}$/.test(k.kunci)) throw new Error("Isi rancangan tidak terbaca. Muat ulang halaman lalu simpan lagi");
    const nama = teksIsian(k.nama, "Nama kebutuhan", PANJANG_NAMA_BUTIR, true);
    hasil.push(terapkan({
      kunci: k.kunci, nama, kategori: teksIsian(k.kategori, `Kategori ${nama}`, 60, true), satuan: teksIsian(k.satuan, `Satuan ${nama}`, PANJANG_SATUAN_BUTIR, true),
      sifat: "tambahan", frekuensi: "", caraJumlah: "", pilih: true, jumlah: 1, vendor: "", catatan: "", opsiVendor: [], harga: null, netIsi: null,
    }, k));
  }
  return hasil;
}
