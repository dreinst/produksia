import type { PeranPengguna } from "@/prisma-klien/enums";

export const NAMA_COOKIE_SESI = "sesi_ac";

export const JALUR_PUBLIK: readonly string[] = ["/masuk", "/lupa-kata-sandi", "/atur-ulang", "/api/sehat", "/b", "/api/integrasi/v1"];

export function jalurPublik(pathname: string): boolean {
  return JALUR_PUBLIK.some((j) => pathname === j || pathname.startsWith(`${j}/`));
}

export type ModulDokumen = "penjualan" | "pembelian" | "kas-bank" | "buku-besar" | "persediaan" | "aset-tetap" | "sdm" | "crm" | "pemasaran" | "proyek" | "berkas";
export type AksiDokumen = "lihat" | "buat" | "ubah" | "setujui" | "hapus";

export const DOKUMEN_HAK = [
  { kode: "penawaran", label: "Penawaran Penjualan", modul: "penjualan", aksi: ["lihat", "buat", "ubah", "setujui", "hapus"] },
  { kode: "pesanan", label: "Pesanan Penjualan", modul: "penjualan", aksi: ["lihat", "buat", "ubah", "setujui", "hapus"] },
  { kode: "pembatalan-pesanan", label: "Pembatalan Pesanan (DP hangus)", modul: "penjualan", aksi: ["lihat", "buat", "hapus"] },
  { kode: "uang-muka", label: "Uang Muka Pelanggan", modul: "penjualan", aksi: ["lihat", "buat", "ubah", "setujui", "hapus"] },
  { kode: "pengiriman", label: "Surat Jalan (Pengiriman)", modul: "penjualan", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "faktur", label: "Faktur Penjualan", modul: "penjualan", aksi: ["lihat", "buat", "ubah", "setujui", "hapus"] },
  { kode: "penerimaan", label: "Penerimaan Penjualan", modul: "penjualan", aksi: ["lihat", "buat", "ubah", "setujui", "hapus"] },
  { kode: "retur-penjualan", label: "Retur Penjualan", modul: "penjualan", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "pengembalian-retur-penjualan", label: "Pengembalian Uang Retur Penjualan", modul: "penjualan", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "pesanan-pembelian", label: "Pesanan Pembelian", modul: "pembelian", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "penerimaan-barang", label: "Terima Barang", modul: "pembelian", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "faktur-pembelian", label: "Faktur Pembelian", modul: "pembelian", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "pembayaran", label: "Pembayaran Pembelian", modul: "pembelian", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "retur-pembelian", label: "Retur Pembelian", modul: "pembelian", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "pengembalian-retur-pembelian", label: "Pengembalian Uang Retur Pembelian", modul: "pembelian", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "kas-masuk", label: "Kas Masuk", modul: "kas-bank", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "kas-keluar", label: "Kas Keluar", modul: "kas-bank", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "prive", label: "Prive (pengambilan pemilik)", modul: "kas-bank", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "jurnal", label: "Jurnal Umum (manual)", modul: "buku-besar", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "tutup-buku", label: "Tutup Buku Tahunan", modul: "buku-besar", aksi: ["buat", "setujui"] },
  { kode: "pph-final", label: "PPh Final Bulanan", modul: "buku-besar", aksi: ["buat", "setujui", "hapus"] },
  { kode: "penyesuaian", label: "Penyesuaian Stok", modul: "persediaan", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "pindah-barang", label: "Pindah Barang", modul: "persediaan", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "peminjaman", label: "Peminjaman Barang", modul: "persediaan", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "kerusakan", label: "Laporan Kerusakan Barang", modul: "persediaan", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "aset", label: "Aset Tetap", modul: "aset-tetap", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "penyusutan", label: "Penyusutan Aset", modul: "aset-tetap", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "pelepasan-aset", label: "Pelepasan Aset (jual/hapus buku)", modul: "aset-tetap", aksi: ["buat", "setujui", "hapus"] },
  { kode: "penggajian", label: "Penggajian (proses gaji karyawan)", modul: "sdm", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "antar-perusahaan", label: "Transaksi Antar Perusahaan", modul: "buku-besar", aksi: ["lihat", "buat", "hapus"] },
  { kode: "lead", label: "Lead, pipeline & tindak lanjut (CRM)", modul: "crm", aksi: ["lihat", "buat", "ubah", "hapus"] },
  { kode: "konten", label: "Perencana Konten Media Sosial", modul: "pemasaran", aksi: ["lihat", "buat", "ubah", "setujui", "hapus"] },
  { kode: "tugas-desain", label: "Tugas Desain", modul: "pemasaran", aksi: ["lihat", "buat", "ubah", "setujui", "hapus"] },
  { kode: "kampanye", label: "Perencana Iklan Meta", modul: "pemasaran", aksi: ["lihat", "buat", "ubah", "hapus"] },
  { kode: "anggaran-proyek", label: "Anggaran & keuangan proyek", modul: "proyek", aksi: ["lihat", "buat", "ubah", "hapus"] },
  { kode: "bagi-hasil", label: "Mitra & bagi hasil proyek", modul: "proyek", aksi: ["lihat", "buat", "ubah", "hapus"] },
  { kode: "talangan-mitra", label: "Talangan Mitra (biaya dibayar mitra)", modul: "proyek", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "pembayaran-mitra", label: "Pembayaran ke Mitra (modal & bagi laba)", modul: "proyek", aksi: ["lihat", "buat", "setujui", "hapus"] },
  { kode: "berkas", label: "Berkas & lampiran", modul: "berkas", aksi: ["lihat", "buat", "ubah", "hapus"] },
  { kode: "perubahan-owner", label: "Pengajuan ke Pemilik (Harga Minimum, tutup dan buka tahun buku, Katalog Biaya)", modul: "buku-besar", aksi: ["lihat", "setujui"] },
] as const satisfies readonly { kode: string; label: string; modul: ModulDokumen; aksi: readonly AksiDokumen[] }[];

type Dok = (typeof DOKUMEN_HAK)[number];
export type KodeDokumen = Dok["kode"];
type HakDokumen = { [K in KodeDokumen]: `${K}.${Extract<Dok, { kode: K }>["aksi"][number]}` }[KodeDokumen];

export const HAK_LAIN = [
  "data-induk.lihat",
  "data-induk.tulis",
  "sdm.lihat",
  "sdm.tulis",
  "stok-induk.lihat",
  "stok-induk.tulis",
  "persediaan.lihat",
  "buku-besar.lihat",
  "buku-besar.tulis",
  "pengaturan.tulis",
  "pengguna.kelola",
  "log-aktivitas.lihat",
  "rekonsiliasi.lihat",
  "rekonsiliasi.tulis",
  "harga.nego",
  "pemetaan.tulis",
  "hak-akses.kelola",
  "perusahaan-gabungan.lihat",
  "tanda-tangan-cetak.buat",
  "pengaturan-crm.ubah",
  "proyek.lihat",
  "kategori-anggaran.ubah",
  "berkas.bagikan",
  "berkas.akses-penuh",
  "beranda-keuangan.lihat",
  "katalog.kelola",
  "katalog-biaya.kelola",
  "grade-event.kelola",
  "target-keuangan.kelola",
  "acuan-event.kelola",
  "pemasok.hapus",
] as const;

export const LABEL_HAK_LAIN: Record<(typeof HAK_LAIN)[number], string> = {
  "target-keuangan.kelola": "Target & Forecast · lihat dan atur target keuangan",
  "data-induk.lihat": "Data induk · lihat",
  "data-induk.tulis": "Data induk · ubah",
  "sdm.lihat": "SDM (Karyawan & Departemen) · lihat",
  "sdm.tulis": "SDM (Karyawan & Departemen) · ubah",
  "stok-induk.lihat": "Data induk stok (Barang, Kategori Barang, Gudang) · lihat",
  "stok-induk.tulis": "Data induk stok (Barang, Kategori Barang, Gudang) · ubah",
  "persediaan.lihat": "Stok per gudang · lihat",
  "buku-besar.lihat": "Laporan buku besar · lihat",
  "buku-besar.tulis": "Bagan akun · ubah",
  "pengaturan.tulis": "Pengaturan perusahaan · ubah",
  "pengguna.kelola": "Pengguna · kelola",
  "log-aktivitas.lihat": "Log aktivitas · lihat",
  "rekonsiliasi.lihat": "Rekonsiliasi (LPJ & kas/bank) · lihat",
  "rekonsiliasi.tulis": "Rekonsiliasi · impor mutasi & cocokkan",
  "harga.nego": "Harga jual · boleh nego (ubah harga di penawaran/pesanan)",
  "pemetaan.tulis": "Pemetaan akun · ubah",
  "hak-akses.kelola": "Hak akses · kelola",
  "perusahaan-gabungan.lihat": "Lingkup gabungan semua perusahaan · lihat",
  "tanda-tangan-cetak.buat": "Tanda tangan cetak · bubuhkan tanda tangan & stempel di PDF",
  "pengaturan-crm.ubah": "Pengaturan CRM (tahap pipeline & sumber lead) · ubah",
  "proyek.lihat": "Daftar proyek & hitungan pekerjaan per modul · lihat",
  "kategori-anggaran.ubah": "Kategori anggaran proyek & pemetaan akun beban · ubah",
  "berkas.bagikan": "Berkas · buat & cabut tautan bagi publik",
  "berkas.akses-penuh": "Berkas · semua folder & proyek terbatas, atur pembatasan, hapus permanen",
  "beranda-keuangan.lihat": "Dashboard · ringkasan keuangan",
  "katalog.kelola": "Katalog harga · kelola kategori, item, paket, dan harga",
  "katalog-biaya.kelola": "Katalog biaya · tambah item dan ajukan perubahan harga ke Pemilik",
  "grade-event.kelola": "Grade event · atur margin per grade, tetapkan grade proyek, lihat harga jual usulan",
  "acuan-event.kelola": "Acuan RAB event · susun rancangan kebutuhan, vendor, dan timeline (harga jual saja, tanpa NET dan margin)",
  "pemasok.hapus": "Pemasok · hapus beserta barang tercatatnya",
};

export type Hak = HakDokumen | (typeof HAK_LAIN)[number];

export const SEMUA_HAK: readonly Hak[] = [...DOKUMEN_HAK.flatMap((d) => d.aksi.map((a) => `${d.kode}.${a}` as Hak)), ...HAK_LAIN];

const ENTITAS_SDM = new Set(["karyawan", "departemen"]);
const ENTITAS_STOK_INDUK = new Set(["barang", "kelompok-barang", "gudang"]);

export function hakDataInduk(slug: string): { lihat: Hak; tulis: Hak } {
  if (slug === "akun") return { lihat: "data-induk.lihat", tulis: "buku-besar.tulis" };
  if (ENTITAS_SDM.has(slug)) return { lihat: "sdm.lihat", tulis: "sdm.tulis" };
  if (ENTITAS_STOK_INDUK.has(slug)) return { lihat: "stok-induk.lihat", tulis: "stok-induk.tulis" };
  return { lihat: "data-induk.lihat", tulis: "data-induk.tulis" };
}

const hakDok = (kode: KodeDokumen, ...aksi: AksiDokumen[]): Hak[] => aksi.map((a) => `${kode}.${a}` as Hak);
const lihatModul = (...modul: ModulDokumen[]): Hak[] =>
  DOKUMEN_HAK.filter((d) => modul.includes(d.modul) && (d.aksi as readonly string[]).includes("lihat")).map((d) => `${d.kode}.lihat` as Hak);

export const HAK_TERTINGGI_SAJA: readonly Hak[] = [
  "hak-akses.kelola",
  "sdm.lihat",
  "sdm.tulis",
  ...hakDok("penggajian", "lihat", "buat", "setujui", "hapus"),
  "berkas.akses-penuh",
  "perubahan-owner.setujui",
  "grade-event.kelola",
  "target-keuangan.kelola",
  "pemasok.hapus",
];

const EMPAT_AKSI = ["lihat", "buat", "setujui", "hapus"] as const;
const AKSI_DOKUMEN_SEBELUM_PELEBURAN: ReadonlyMap<string, readonly string[]> = new Map<string, readonly string[]>([
  ["penawaran", EMPAT_AKSI], ["pesanan", EMPAT_AKSI], ["uang-muka", EMPAT_AKSI], ["pengiriman", EMPAT_AKSI],
  ["faktur", EMPAT_AKSI], ["penerimaan", EMPAT_AKSI], ["retur-penjualan", EMPAT_AKSI],
  ["pesanan-pembelian", EMPAT_AKSI], ["penerimaan-barang", EMPAT_AKSI], ["faktur-pembelian", EMPAT_AKSI],
  ["pembayaran", EMPAT_AKSI], ["retur-pembelian", EMPAT_AKSI],
  ["kas-masuk", EMPAT_AKSI], ["kas-keluar", EMPAT_AKSI], ["prive", EMPAT_AKSI],
  ["jurnal", EMPAT_AKSI], ["tutup-buku", ["buat", "setujui"]], ["pph-final", ["buat", "setujui", "hapus"]],
  ["penyesuaian", EMPAT_AKSI], ["pindah-barang", EMPAT_AKSI], ["peminjaman", EMPAT_AKSI], ["kerusakan", EMPAT_AKSI],
  ["aset", EMPAT_AKSI], ["penyusutan", EMPAT_AKSI], ["pelepasan-aset", ["buat", "setujui", "hapus"]],
  ["penggajian", EMPAT_AKSI],
]);
const HAK_LAIN_SEBELUM_PELEBURAN: ReadonlySet<string> = new Set([
  "data-induk.lihat", "data-induk.tulis", "sdm.lihat", "sdm.tulis", "stok-induk.lihat", "stok-induk.tulis",
  "persediaan.lihat", "buku-besar.lihat", "buku-besar.tulis", "pengaturan.tulis", "pengguna.kelola",
  "log-aktivitas.lihat", "rekonsiliasi.lihat", "rekonsiliasi.tulis", "harga.nego", "pemetaan.tulis", "hak-akses.kelola",
]);

export function kunciSebelumPeleburan(h: string): boolean {
  if (HAK_LAIN_SEBELUM_PELEBURAN.has(h)) return true;
  const i = h.lastIndexOf(".");
  return AKSI_DOKUMEN_SEBELUM_PELEBURAN.get(h.slice(0, i))?.includes(h.slice(i + 1)) ?? false;
}

const PENGECUALIAN_ADMIN_LAMA: readonly Hak[] = ["pengaturan.tulis", "pengguna.kelola", "buku-besar.tulis", ...HAK_TERTINGGI_SAJA];

export const HAK_ADMIN_BARU: readonly Hak[] = [
  "perusahaan-gabungan.lihat",
  ...hakDok("antar-perusahaan", "lihat", "buat", "hapus"),
  ...hakDok("pengembalian-retur-penjualan", "lihat", "buat", "setujui", "hapus"),
  ...hakDok("pembatalan-pesanan", "lihat", "buat", "hapus"),
  ...hakDok("pengembalian-retur-pembelian", "lihat", "buat", "setujui", "hapus"),
  ...hakDok("penawaran", "ubah"), ...hakDok("pesanan", "ubah"), ...hakDok("uang-muka", "ubah"), ...hakDok("faktur", "ubah"), ...hakDok("penerimaan", "ubah"),
  "tanda-tangan-cetak.buat",
  ...hakDok("lead", "lihat", "buat", "ubah", "hapus"),
  "proyek.lihat", "kategori-anggaran.ubah",
  ...hakDok("anggaran-proyek", "lihat", "buat", "ubah", "hapus"),
  ...hakDok("bagi-hasil", "lihat"),
  ...hakDok("talangan-mitra", "lihat", "buat", "setujui", "hapus"),
  ...hakDok("pembayaran-mitra", "lihat", "buat"),
  ...hakDok("konten", "lihat"), ...hakDok("tugas-desain", "lihat", "buat", "ubah"), ...hakDok("kampanye", "lihat"),
  ...hakDok("berkas", "lihat", "buat", "ubah"), "berkas.bagikan", "beranda-keuangan.lihat",
  "katalog.kelola",
  ...hakDok("perubahan-owner", "lihat"),
  "katalog-biaya.kelola",
  "acuan-event.kelola",
];

export const HAK_BAWAAN: Record<PeranPengguna, readonly Hak[]> = {
  SUPERADMIN: SEMUA_HAK,
  PEMILIK: SEMUA_HAK,
  ADMIN: [...SEMUA_HAK.filter((h) => kunciSebelumPeleburan(h) && !PENGECUALIAN_ADMIN_LAMA.includes(h)), ...HAK_ADMIN_BARU],
  KASIR: [
    ...lihatModul("penjualan", "pembelian", "kas-bank"),
    ...hakDok("penawaran", "buat"),
    ...hakDok("pesanan", "buat"),
    ...hakDok("uang-muka", "buat"),
    ...hakDok("faktur", "buat"),
    ...hakDok("penerimaan", "buat"),
    ...hakDok("retur-penjualan", "buat"),
    ...hakDok("pengembalian-retur-penjualan", "buat"),
    ...hakDok("pesanan-pembelian", "buat"),
    ...hakDok("faktur-pembelian", "buat"),
    ...hakDok("pembayaran", "buat"),
    ...hakDok("retur-pembelian", "buat"),
    ...hakDok("pengembalian-retur-pembelian", "buat"),
    ...hakDok("kas-masuk", "buat"),
    ...hakDok("kas-keluar", "buat"),
    "data-induk.lihat",
    "data-induk.tulis",
    "persediaan.lihat",
    "beranda-keuangan.lihat",
    "proyek.lihat",
    ...hakDok("penawaran", "ubah"), ...hakDok("pesanan", "ubah"), ...hakDok("uang-muka", "ubah"), ...hakDok("faktur", "ubah"), ...hakDok("penerimaan", "ubah"),
  ],
  GUDANG: [
    ...hakDok("pengiriman", "lihat", "buat"),
    ...hakDok("penerimaan-barang", "lihat", "buat"),
    ...hakDok("penyesuaian", "lihat", "buat"),
    ...hakDok("pindah-barang", "lihat", "buat"),
    ...hakDok("peminjaman", "lihat", "buat", "setujui"),
    ...hakDok("kerusakan", "lihat", "buat", "setujui"),
    "stok-induk.lihat",
    "stok-induk.tulis",
    "persediaan.lihat",
    "perusahaan-gabungan.lihat",
  ],
  KRU: [...hakDok("peminjaman", "lihat", "buat")],
  GUEST: [...hakDok("peminjaman", "lihat", "buat")],
  SOSMED: [
    "perusahaan-gabungan.lihat", "proyek.lihat",
    ...hakDok("konten", "lihat", "buat", "ubah", "hapus"),
    ...hakDok("tugas-desain", "lihat", "buat", "ubah", "setujui"),
    ...hakDok("berkas", "lihat", "buat", "ubah"), "berkas.bagikan",
  ],
  IKLAN: [
    "perusahaan-gabungan.lihat", "proyek.lihat",
    ...hakDok("konten", "lihat"),
    ...hakDok("tugas-desain", "lihat", "buat"),
    ...hakDok("kampanye", "lihat", "buat", "ubah", "hapus"),
    ...hakDok("berkas", "lihat", "buat"), "berkas.bagikan",
  ],
  DESAINER: [
    "perusahaan-gabungan.lihat", "proyek.lihat",
    ...hakDok("konten", "lihat"),
    ...hakDok("tugas-desain", "lihat", "ubah"),
    ...hakDok("berkas", "lihat", "buat"), "berkas.bagikan",
  ],
};

export const DAFTAR_PERAN: readonly PeranPengguna[] = ["SUPERADMIN", "PEMILIK", "ADMIN", "KASIR", "GUDANG", "KRU", "GUEST", "SOSMED", "IKLAN", "DESAINER"];

export const PERAN_USANG: readonly PeranPengguna[] = ["KASIR"];
export function peranUsang(peran: PeranPengguna): boolean {
  return PERAN_USANG.includes(peran);
}

export const HAK_ADMIN_SAJA: readonly Hak[] = ["harga.nego"];
export function hakBolehUntukPeran(peran: PeranPengguna, hak: string): boolean {
  if (peranTertinggi(peran)) return true;
  if ((HAK_TERTINGGI_SAJA as readonly string[]).includes(hak)) return false;
  return !(HAK_ADMIN_SAJA as readonly string[]).includes(hak) || peran === "ADMIN";
}

export const PERAN_TERTINGGI: readonly PeranPengguna[] = ["SUPERADMIN", "PEMILIK"];
export function peranTertinggi(peran: PeranPengguna): boolean {
  return PERAN_TERTINGGI.includes(peran);
}
export const PERAN_DAPAT_DIATUR: readonly PeranPengguna[] = ["ADMIN", "KASIR", "GUDANG", "KRU", "GUEST", "SOSMED", "IKLAN", "DESAINER"];

export const LABEL_PERAN: Record<PeranPengguna, string> = {
  SUPERADMIN: "Superadmin",
  PEMILIK: "Pemilik",
  ADMIN: "Admin",
  KASIR: "Kasir",
  GUDANG: "Gudang",
  KRU: "Kru",
  GUEST: "Guest",
  SOSMED: "Pengelola Media Sosial",
  IKLAN: "Pengelola Iklan",
  DESAINER: "Desainer",
};

export const KETERANGAN_PERAN: Record<PeranPengguna, string> = {
  SUPERADMIN: "Admin IT. Akses penuh, sama dengan Pemilik, termasuk membalap (bypass) aturan yang membatasi peran lain.",
  PEMILIK: "Akses penuh.",
  ADMIN: "Semua dokumen, laporan, dan rekonsiliasi untuk semua perusahaan, termasuk transaksi antar perusahaan. Di modul baru: lead CRM penuh, anggaran proyek, talangan mitra, pengajuan pembayaran ke mitra, tugas desain (buat dan kerjakan), dan berkas tanpa hapus; konten, iklan, dan bagi hasil hanya dilihat. Tanpa hapus pemasok, pengaturan, pengguna, hak akses, ketentuan bagi hasil, dan persetujuan pembayaran ke mitra.",
  KASIR: "Dokumen penjualan, pembelian, kas, dan data induk (tanpa SDM), termasuk membetulkan teks cetak dokumen penjualan dan melihat daftar proyek. Bekerja satu perusahaan sekali waktu: pilih perusahaan di bilah samping. Tanpa laporan, tanpa hapus, dan tanpa nego harga. Peran lama: tidak bisa dipilih untuk pengguna lain.",
  GUDANG: "Hanya input/edit stok gudang: surat jalan, terima barang, pindah & penyesuaian stok, peminjaman barang (loading out/in), plus lapor & setujui barang rusak dan kelola Barang/Kategori Barang/Gudang sendiri. Kalau Gudang sendiri yang mau pinjam barang keluar, yang menyetujui hanya Pemilik/Superadmin (lihat pastikanBolehSetujuiPeminjaman di src/lib/persetujuan.ts). Tanpa dokumen penjualan/pembelian lain, tanpa Pelanggan/Pemasok/Bagan Akun/Proyek, tanpa SDM. Bisa melihat stok semua perusahaan sekaligus.",
  KRU: "Hanya Peminjaman Barang (ajukan pinjam & ajukan kembali), menunggu persetujuan Gudang (atau Pemilik/Superadmin). Tidak bisa mengakses halaman lain sama sekali.",
  GUEST: "Tamu/pihak luar. Sama seperti Kru: hanya Peminjaman Barang, menunggu persetujuan Gudang. Tidak wajib nomor WhatsApp saat didaftarkan.",
  SOSMED: "Merencanakan konten media sosial (buat, ubah, ajukan, arsipkan), meminta dan menyetujui tugas desain, mengunggah lampiran. Persetujuan konten oleh Pemilik. Tanpa dokumen keuangan dan laporan.",
  IKLAN: "Merencanakan iklan Meta (kampanye, set iklan, iklan, laporan), melihat konten, meminta tugas desain, mengunggah materi iklan. Tanpa dokumen keuangan dan laporan.",
  DESAINER: "Mengerjakan tugas desain (ubah status, unggah hasil, ajukan tinjauan) dan melihat konten. Tidak membuat atau menyetujui tugas, tidak menghapus berkas.",
};

export type PenyesuaianHak = { hak: string; boleh: boolean };

export function hitungHak(peran: PeranPengguna, penyesuaian: readonly PenyesuaianHak[] = []): Hak[] {
  if (peranTertinggi(peran)) return [...SEMUA_HAK];
  const hasil = new Set<Hak>(HAK_BAWAAN[peran]);
  for (const p of penyesuaian) {
    if (!(SEMUA_HAK as readonly string[]).includes(p.hak) || p.hak === "hak-akses.kelola") continue;
    if (p.boleh && !hakBolehUntukPeran(peran, p.hak)) continue;
    if (p.boleh) hasil.add(p.hak as Hak);
    else hasil.delete(p.hak as Hak);
  }
  return SEMUA_HAK.filter((h) => hasil.has(h));
}

export const PERAN_TAMBAHAN_BOLEH: readonly PeranPengguna[] = ["SOSMED", "IKLAN", "DESAINER"];
export type PenyesuaianPeran = PenyesuaianHak & { peran: PeranPengguna };

function peranTambahanSah(peran: PeranPengguna, peranTambahan: readonly PeranPengguna[] = []): PeranPengguna[] {
  return [...new Set(peranTambahan)].filter((p) => p !== peran && PERAN_TAMBAHAN_BOLEH.includes(p));
}

const HAK_PERAN_UTAMA_SAJA: readonly Hak[] = ["perusahaan-gabungan.lihat"];

export function hitungHakPengguna(peran: PeranPengguna, peranTambahan: readonly PeranPengguna[], penyesuaian: readonly PenyesuaianPeran[] = []): Hak[] {
  if (peranTertinggi(peran)) return [...SEMUA_HAK];
  const hasil = new Set<Hak>(hitungHak(peran, penyesuaian.filter((x) => x.peran === peran)));
  for (const p of peranTambahanSah(peran, peranTambahan)) {
    for (const h of hitungHak(p, penyesuaian.filter((x) => x.peran === p))) if (!HAK_PERAN_UTAMA_SAJA.includes(h)) hasil.add(h);
  }
  return SEMUA_HAK.filter((h) => hasil.has(h) && !hakUangDitolak({ peran }, h));
}

export type PenggunaSesi = {
  id: string;
  nama: string;
  namaPengguna: string;
  email: string | null;
  nomorTelepon: string | null;
  peran: PeranPengguna;
  peranTambahan?: readonly PeranPengguna[];
  hak: readonly Hak[];
};

export const PERAN_TANPA_HARGA: readonly PeranPengguna[] = ["GUDANG", "KRU", "GUEST"];
export function bolehLihatHarga(pengguna: Pick<PenggunaSesi, "peran">): boolean {
  return !PERAN_TANPA_HARGA.includes(pengguna.peran);
}
export const PESAN_HARGA_DITOLAK = "Peran ini tidak mengisi harga. Harga barang diisi Admin atau Pemilik.";
export function pesanHargaPokokBelumAda(label: string): string {
  return `Harga pokok ${label} belum ditetapkan, jadi stok yang bertambah belum bisa dinilai. Minta Admin atau Pemilik menetapkannya lebih dulu.`;
}

export const DOKUMEN_UANG = ["penawaran", "pesanan", "pembatalan-pesanan", "uang-muka", "faktur", "penerimaan", "retur-penjualan", "pesanan-pembelian", "faktur-pembelian", "pembayaran", "retur-pembelian", "pengembalian-retur-penjualan", "pengembalian-retur-pembelian", "kas-masuk", "kas-keluar", "prive"] as const;
export const PESAN_UANG_DOKUMEN_DITOLAK = "Peran ini hanya melihat sisi fisik dokumen. Angka uang diisi dan diubah Admin, Pemilik, atau Superadmin.";

export const DOKUMEN_UANG_MURNI = ["pembatalan-pesanan", "pengembalian-retur-penjualan", "pengembalian-retur-pembelian", "kas-masuk", "kas-keluar", "prive"] as const;

export function hakUangDitolak(pengguna: Pick<PenggunaSesi, "peran">, hak: string): boolean {
  if (bolehLihatHarga(pengguna)) return false;
  const [kode, aksi] = hak.split(".");
  if ((DOKUMEN_UANG_MURNI as readonly string[]).includes(kode)) return true;
  return aksi !== "lihat" && (DOKUMEN_UANG as readonly string[]).includes(kode);
}

export function hanyaTambahBarang(pengguna: Pick<PenggunaSesi, "peran">): boolean {
  return !bolehLihatHarga(pengguna);
}
export const PESAN_BARANG_HANYA_TAMBAH = "Peran ini hanya bisa menambah barang. Mengubah dan menghapus barang dilakukan Pemilik atau Superadmin.";
export const PESAN_JASA_DITOLAK = "Peran ini hanya menambah barang fisik. Jasa ditambahkan Pemilik atau Superadmin.";
export const PESAN_AKUN_BARANG_DITOLAK = "Peran ini tidak mengisi akun khusus barang. Akunnya diatur Pemilik atau Superadmin.";

export function peranEfektif(p: Pick<PenggunaSesi, "peran" | "peranTambahan">): PeranPengguna[] {
  return [p.peran, ...peranTambahanSah(p.peran, p.peranTambahan)];
}

export function labelPeranPengguna(p: Pick<PenggunaSesi, "peran" | "peranTambahan">): string {
  return peranEfektif(p).map((x) => LABEL_PERAN[x]).join(" + ");
}

export function punyaHak(subjek: PenggunaSesi | PeranPengguna, hak: Hak): boolean {
  if (typeof subjek === "string") return HAK_BAWAAN[subjek].includes(hak);
  return subjek.hak.includes(hak);
}

export function modulTerlihat(pengguna: PenggunaSesi, modul: ModulDokumen): boolean {
  if (modul === "buku-besar" && punyaHak(pengguna, "buku-besar.lihat")) return true;
  if (modul === "persediaan" && punyaHak(pengguna, "persediaan.lihat")) return true;
  return lihatModul(modul).some((h) => punyaHak(pengguna, h));
}

export const LABEL_AKSI: Record<AksiDokumen, string> = { lihat: "lihat", buat: "buat", ubah: "ubah", setujui: "setujui", hapus: "hapus" };

export function labelHak(hak: string): string {
  if ((HAK_LAIN as readonly string[]).includes(hak)) return LABEL_HAK_LAIN[hak as (typeof HAK_LAIN)[number]];
  const titik = hak.lastIndexOf(".");
  const dok = DOKUMEN_HAK.find((d) => d.kode === hak.slice(0, titik));
  const aksi = hak.slice(titik + 1) as AksiDokumen;
  return dok ? `${dok.label} · ${LABEL_AKSI[aksi] ?? aksi}` : hak;
}

export function inisialNama(nama: string): string {
  const kata = nama.trim().split(/\s+/).filter(Boolean);
  if (kata.length === 0) return "?";
  return (kata[0][0] + (kata.length > 1 ? kata[kata.length - 1][0] : "")).toUpperCase();
}
