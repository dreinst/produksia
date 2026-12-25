import type { PeranPengguna } from "@/prisma-klien/enums";
import { hanyaTambahBarang, punyaHak, type Hak, type PenggunaSesi } from "@/lib/hakAkses";

export const DOKUMEN_PERSETUJUAN = ["faktur", "faktur-pembelian", "kas-masuk", "kas-keluar", "penyesuaian", "peminjaman", "kerusakan", "aset", "penggajian", "talangan-mitra", "pembayaran-mitra"] as const;

export type TautanNavigasi = { href: string; label: string; kode?: string; hak: Hak; ikon?: string };
export type Grup = { judul: string; ikon: string; tautan: TautanNavigasi[] };
export type TautanBerikon = TautanNavigasi & { ikon: string };
export type TautanAtas = { href: string; label: string; ikon: string; boleh: (pengguna: PenggunaSesi) => boolean };

export const GRUP_OPERASIONAL: Grup[] = [
  {
    judul: "Penjualan",
    ikon: "point_of_sale",
    tautan: [
      { href: "/penjualan/penawaran", label: "Penawaran", kode: "PNW", hak: "penawaran.lihat" },
      { href: "/penjualan/pesanan", label: "Pesanan", kode: "PSJ", hak: "pesanan.lihat" },
      { href: "/penjualan/uang-muka", label: "Uang Muka", kode: "UM", hak: "uang-muka.lihat" },
      { href: "/penjualan/pembatalan", label: "Pembatalan Pesanan", kode: "BTL", hak: "pembatalan-pesanan.lihat" },
      { href: "/penjualan/pengiriman", label: "Pengiriman", kode: "SJ", hak: "pengiriman.lihat" },
      { href: "/penjualan/faktur", label: "Faktur Penjualan", kode: "FJ", hak: "faktur.lihat" },
      { href: "/penjualan/penerimaan", label: "Penerimaan", kode: "TRM", hak: "penerimaan.lihat" },
      { href: "/penjualan/retur", label: "Retur Penjualan", kode: "RJ", hak: "retur-penjualan.lihat" },
      { href: "/penjualan/pengembalian", label: "Uang Retur Keluar", kode: "KRJ", hak: "pengembalian-retur-penjualan.lihat" },
      { href: "/penjualan/katalog", label: "Katalog Harga", hak: "katalog.kelola" },
    ],
  },
  {
    judul: "CRM",
    ikon: "handshake",
    tautan: [
      { href: "/crm/dasbor", label: "Dasbor CRM", hak: "lead.lihat" },
      { href: "/crm/lead", label: "Lead", hak: "lead.lihat" },
      { href: "/crm/pipeline", label: "Pipeline", hak: "lead.lihat" },
      { href: "/crm/tindak-lanjut", label: "Tindak Lanjut", hak: "lead.lihat" },
    ],
  },
  {
    judul: "Pemasaran",
    ikon: "campaign",
    tautan: [
      { href: "/pemasaran/konten", label: "Konten", hak: "konten.lihat" },
      { href: "/pemasaran/desain", label: "Desain", hak: "tugas-desain.lihat" },
      { href: "/pemasaran/iklan", label: "Iklan", hak: "kampanye.lihat" },
    ],
  },
  {
    judul: "Pembelian",
    ikon: "shopping_bag",
    tautan: [
      { href: "/pembelian/pesanan", label: "Pesanan", kode: "PSB", hak: "pesanan-pembelian.lihat" },
      { href: "/pembelian/penerimaan-barang", label: "Penerimaan Barang", kode: "TB", hak: "penerimaan-barang.lihat" },
      { href: "/pembelian/faktur", label: "Faktur Pembelian", kode: "FB", hak: "faktur-pembelian.lihat" },
      { href: "/pembelian/pembayaran", label: "Pembayaran", kode: "BYR", hak: "pembayaran.lihat" },
      { href: "/pembelian/retur", label: "Retur Pembelian", kode: "RB", hak: "retur-pembelian.lihat" },
      { href: "/pembelian/pengembalian", label: "Uang Retur Masuk", kode: "KRB", hak: "pengembalian-retur-pembelian.lihat" },
    ],
  },
  {
    judul: "Kas & Bank",
    ikon: "account_balance",
    tautan: [
      { href: "/kas-bank/masuk", label: "Kas Masuk", kode: "KM", hak: "kas-masuk.lihat" },
      { href: "/kas-bank/keluar", label: "Kas Keluar", kode: "KK", hak: "kas-keluar.lihat" },
      { href: "/kas-bank/prive", label: "Prive", kode: "PRV", hak: "prive.lihat" },
    ],
  },
  {
    judul: "Buku Besar",
    ikon: "menu_book",
    tautan: [
      { href: "/buku-besar/jurnal", label: "Jurnal Umum", kode: "JU", hak: "jurnal.lihat" },
      { href: "/buku-besar/antar-perusahaan", label: "Transaksi Antar Perusahaan", kode: "AP", hak: "antar-perusahaan.lihat" },
      { href: "/buku-besar/alokasi-proyek", label: "Alokasi Biaya Proyek", kode: "ALB", hak: "jurnal.lihat" },
      { href: "/buku-besar/mutasi", label: "Buku Besar Mutasi", hak: "buku-besar.lihat" },
      { href: "/buku-besar/tutup-buku", label: "Tutup Buku", kode: "TUTUP", hak: "buku-besar.lihat" },
    ],
  },
  {
    judul: "Laporan",
    ikon: "monitoring",
    tautan: [
      { href: "/buku-besar/neraca-saldo", label: "Neraca Saldo", hak: "buku-besar.lihat" },
      { href: "/laporan/piutang", label: "Laporan Piutang", hak: "buku-besar.lihat" },
      { href: "/laporan/hutang", label: "Laporan Hutang", hak: "buku-besar.lihat" },
      { href: "/buku-besar/neraca", label: "Neraca", hak: "buku-besar.lihat" },
      { href: "/buku-besar/laba-rugi", label: "Laba Rugi (per event / per waktu)", hak: "buku-besar.lihat" },
      { href: "/laporan/pendapatan", label: "Ringkasan Pendapatan", hak: "buku-besar.lihat" },
      { href: "/laporan/perubahan-modal", label: "Perubahan Modal", hak: "buku-besar.lihat" },
      { href: "/laporan/prive", label: "Laporan Prive", hak: "buku-besar.lihat" },
      { href: "/buku-besar/arus-kas", label: "Arus Kas", hak: "buku-besar.lihat" },
      { href: "/buku-besar/pajak", label: "Pajak & SPT", hak: "buku-besar.lihat" },
    ],
  },
  {
    judul: "Rekonsiliasi",
    ikon: "fact_check",
    tautan: [
      { href: "/rekonsiliasi", label: "Rekonsiliasi Event (LPJ)", kode: "LPJ", hak: "rekonsiliasi.lihat" },
      { href: "/proyek/keuangan", label: "Keuangan Proyek", kode: "ANG", hak: "anggaran-proyek.lihat" },
      { href: "/rekonsiliasi/kas-bank", label: "Rekonsiliasi Kas/Bank", hak: "rekonsiliasi.lihat" },
      { href: "/rekonsiliasi/mutasi", label: "Impor Mutasi Rekening", kode: "CSV", hak: "rekonsiliasi.tulis" },
    ],
  },
  {
    judul: "Aset Tetap",
    ikon: "domain",
    tautan: [
      { href: "/aset-tetap", label: "Daftar Aset", hak: "aset.lihat" },
      { href: "/aset-tetap/penyusutan", label: "Hitung Penyusutan", kode: "PNY", hak: "penyusutan.lihat" },
    ],
  },
  {
    judul: "SDM",
    ikon: "group",
    tautan: [
      { href: "/data-induk/karyawan", label: "Karyawan", hak: "sdm.lihat" },
      { href: "/data-induk/departemen", label: "Departemen", hak: "sdm.lihat" },
      { href: "/sdm/penggajian", label: "Penggajian", kode: "GJ", hak: "penggajian.lihat" },
      { href: "/sdm/komponen-gaji", label: "Komponen Gaji", hak: "penggajian.lihat" },
      { href: "/sdm/setoran-pph21", label: "Setoran PPh 21", kode: "SPP", hak: "penggajian.lihat" },
    ],
  },
  { judul: "Target & Forecast", ikon: "trending_up", tautan: [{ href: "/target-forecast", label: "Target & Forecast", hak: "target-keuangan.kelola" }] },
];

export const GRUP_PERSEDIAAN: Grup = {
  judul: "Persediaan",
  ikon: "inventory_2",
  tautan: [
    { href: "/persediaan", label: "Stok per Gudang", hak: "persediaan.lihat" },
    { href: "/persediaan/penyesuaian", label: "Penyesuaian Stok", kode: "PS", hak: "penyesuaian.lihat" },
    { href: "/persediaan/pindah", label: "Pindah Barang", kode: "PB", hak: "pindah-barang.lihat" },
    { href: "/persediaan/peminjaman", label: "Peminjaman Barang", kode: "PJ", hak: "peminjaman.lihat" },
    { href: "/persediaan/kerusakan", label: "Laporan Kerusakan Barang", kode: "BR", hak: "kerusakan.lihat" },
  ],
};

export const GRUP_DATA_INDUK: Grup = {
  judul: "Data Induk",
  ikon: "dataset",
  tautan: [
    { href: "/data-induk/pelanggan", label: "Pelanggan", hak: "data-induk.lihat" },
    { href: "/data-induk/pemasok", label: "Pemasok", hak: "data-induk.lihat" },
    { href: "/data-induk/pemasok/barang", label: "Barang per Pemasok", hak: "data-induk.lihat" },
    { href: "/data-induk/pemasok/pesanan-wa", label: "Pesanan WhatsApp", hak: "grade-event.kelola" },
    { href: "/data-induk/barang", label: "Barang & Jasa", hak: "stok-induk.lihat" },
    { href: "/data-induk/kelompok-barang", label: "Kategori Barang", hak: "stok-induk.lihat" },
    { href: "/data-induk/gudang", label: "Gudang", hak: "stok-induk.lihat" },
    { href: "/data-induk/akun", label: "Bagan Akun", hak: "data-induk.lihat" },
    { href: "/data-induk/proyek", label: "Proyek", hak: "data-induk.lihat" },
    { href: "/data-induk/katalog-biaya", label: "Katalog Biaya", hak: "anggaran-proyek.lihat" },
    { href: "/proyek/acuan-event", label: "Acuan RAB Event", hak: "acuan-event.kelola" },
  ],
};

export const TAUTAN_PENGATURAN: TautanBerikon[] = [
  { href: "/pengaturan/perusahaan", label: "Perusahaan & Pajak", ikon: "domain", hak: "pengaturan.tulis" },
  { href: "/pengaturan/pemetaan-akun", label: "Pemetaan Akun", ikon: "tune", hak: "pemetaan.tulis" },
  { href: "/pengaturan/kategori-anggaran", label: "Kategori Anggaran Proyek", ikon: "category", hak: "kategori-anggaran.ubah" },
  { href: "/pengaturan/grade-event", label: "Grade Event", ikon: "trending_up", hak: "grade-event.kelola" },
  { href: "/pengaturan/bagan-akun", label: "Bagan Akun Standar", ikon: "account_tree", hak: "pengaturan.tulis" },
  { href: "/pengaturan/tarif-pph21", label: "Tarif PPh 21", ikon: "calculate", hak: "pengaturan.tulis" },
  { href: "/pengaturan/pengguna", label: "Pengguna", ikon: "group", hak: "pengguna.kelola" },
  { href: "/pengaturan/hak-akses", label: "Hak Akses", ikon: "shield", hak: "hak-akses.kelola" },
  { href: "/pengaturan/log-aktivitas", label: "Log Aktivitas", ikon: "history", hak: "log-aktivitas.lihat" },
  { href: "/crm/pengaturan", label: "Pengaturan CRM", ikon: "handshake", hak: "pengaturan-crm.ubah" },
  { href: "/pengaturan/daftar-pilihan", label: "Daftar Pilihan", ikon: "format_list_bulleted", hak: "pengaturan.tulis" },
  { href: "/pengaturan/berkas", label: "Akses Berkas", ikon: "lock", hak: "berkas.akses-penuh" },
];

export const GRUP_PENGATURAN: Grup = { judul: "Pengaturan", ikon: "settings", tautan: TAUTAN_PENGATURAN };

export type KunciBagian = "operasional" | "keuangan" | "administrasi";
export type SusunanBagian = { kunci: KunciBagian; judul: string; terbukaBawaan: boolean; grup: readonly string[] };

export const SUSUNAN_BAGIAN: readonly SusunanBagian[] = [
  { kunci: "operasional", judul: "Operasional", terbukaBawaan: true, grup: ["Penjualan", "CRM", "Pemasaran", "Pembelian", "Persediaan"] },
  { kunci: "keuangan", judul: "Keuangan", terbukaBawaan: false, grup: ["Target & Forecast", "Kas & Bank", "Buku Besar", "Laporan", "Rekonsiliasi", "Aset Tetap"] },
  { kunci: "administrasi", judul: "Administrasi", terbukaBawaan: false, grup: ["SDM", "Data Induk", "Pengaturan"] },
];

export const PERAN_TANPA_BERANDA: ReadonlySet<PeranPengguna> = new Set<PeranPengguna>(["GUDANG", "KRU", "GUEST"]);

export function bolehBeranda(pengguna: PenggunaSesi): boolean {
  return !PERAN_TANPA_BERANDA.has(pengguna.peran);
}

export function bolehPersetujuan(pengguna: PenggunaSesi): boolean {
  return bolehBeranda(pengguna) && DOKUMEN_PERSETUJUAN.some((k) => punyaHak(pengguna, `${k}.buat` as Hak) || punyaHak(pengguna, `${k}.setujui` as Hak));
}

export const TAUTAN_ATAS: TautanAtas[] = [
  { href: "/", label: "Dashboard", ikon: "space_dashboard", boleh: bolehBeranda },
  { href: "/persetujuan", label: "Persetujuan", ikon: "verified", boleh: bolehPersetujuan },
  { href: "/berkas", label: "Berkas", ikon: "folder", boleh: (p) => punyaHak(p, "berkas.lihat") },
  { href: "/proyek", label: "Proyek & Event", ikon: "event_note", boleh: (p) => punyaHak(p, "proyek.lihat") },
];

export function saringGrup(daftar: readonly Grup[], pengguna: PenggunaSesi): Grup[] {
  return daftar
    .map((g) => ({
      ...g,
      tautan: g.tautan
        .filter((l) => punyaHak(pengguna, l.hak))
        .map((l) => (l.href === "/data-induk/barang" && hanyaTambahBarang(pengguna) ? { ...l, label: "Barang" } : l)),
    }))
    .filter((g) => g.tautan.length > 0);
}

export type MenuTerlihat = {
  atas: TautanAtas[];
  operasional: Grup[];
  administrasi: Grup[];
  pengaturan: TautanBerikon[];
};

export function menuTerlihat(pengguna: PenggunaSesi): MenuTerlihat {
  return {
    atas: TAUTAN_ATAS.filter((t) => t.boleh(pengguna)),
    operasional: saringGrup(GRUP_OPERASIONAL, pengguna),
    administrasi: saringGrup([GRUP_PERSEDIAAN, GRUP_DATA_INDUK], pengguna),
    pengaturan: TAUTAN_PENGATURAN.filter((l) => punyaHak(pengguna, l.hak)),
  };
}

export type BagianMenu = { kunci: KunciBagian; judul: string; terbukaBawaan: boolean; grup: Grup[] };
export type MenuBagian = { atas: TautanAtas[]; bagian: BagianMenu[] };

export function menuBagian(pengguna: PenggunaSesi): MenuBagian {
  const m = menuTerlihat(pengguna);
  const perJudul = new Map<string, Grup>([...m.operasional, ...m.administrasi].map((g) => [g.judul, g]));
  if (m.pengaturan.length > 0) perJudul.set(GRUP_PENGATURAN.judul, { ...GRUP_PENGATURAN, tautan: m.pengaturan });
  const bagian = SUSUNAN_BAGIAN.map((b) => ({
    kunci: b.kunci,
    judul: b.judul,
    terbukaBawaan: b.terbukaBawaan,
    grup: b.grup.flatMap((judul) => perJudul.get(judul) ?? []),
  })).filter((b) => b.grup.length > 0);
  return { atas: m.atas, bagian };
}

export function semuaHrefMenu(): string[] {
  return [
    ...TAUTAN_ATAS.map((t) => t.href),
    ...[...GRUP_OPERASIONAL, GRUP_PERSEDIAAN, GRUP_DATA_INDUK].flatMap((g) => g.tautan.map((l) => l.href)),
    ...TAUTAN_PENGATURAN.map((l) => l.href),
  ];
}

export function aktifDi(href: string, pathname: string): boolean {
  if (href === "/proyek") return pathname === "/proyek" || (/^\/proyek\/[^/]+$/.test(pathname) && pathname !== "/proyek/keuangan");
  if (href === "/proyek/keuangan") return pathname === "/proyek/keuangan" || /^\/proyek\/[^/]+\/keuangan(\/|$)/.test(pathname);
  if (href === "/aset-tetap") return pathname === "/aset-tetap" || pathname === "/aset-tetap/baru" || /^\/aset-tetap\/[^/]+\/lepas$/.test(pathname);
  if (href === "/data-induk/pemasok" && (pathname === "/data-induk/pemasok/barang" || pathname === "/data-induk/pemasok/pesanan-wa")) return false;
  if (href === "/rekonsiliasi") return pathname === "/rekonsiliasi" || pathname.startsWith("/rekonsiliasi/event");
  return pathname === href || pathname.startsWith(href + "/");
}
