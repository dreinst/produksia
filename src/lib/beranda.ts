import type { Hak, PenggunaSesi } from "@/lib/hakAkses";

export type TabBeranda = "keuangan" | "saya" | "penjualan" | "pemasaran" | "proyek" | "sistem";

export type DefinisiTab = {
  kode: TabBeranda;
  label: string;
  salahSatu: readonly Hak[];
  semua: readonly Hak[];
  tersedia: boolean;
};

export const TAB_BERANDA: readonly DefinisiTab[] = [
  { kode: "keuangan", label: "Keuangan", salahSatu: ["beranda-keuangan.lihat"], semua: [], tersedia: true },
  { kode: "saya", label: "Tugas Saya", salahSatu: ["lead.ubah", "konten.ubah", "tugas-desain.ubah"], semua: [], tersedia: true },
  { kode: "penjualan", label: "Penjualan & CRM", salahSatu: ["lead.lihat"], semua: [], tersedia: true },
  { kode: "pemasaran", label: "Pemasaran", salahSatu: ["konten.lihat", "tugas-desain.lihat", "kampanye.lihat"], semua: [], tersedia: true },
  { kode: "proyek", label: "Keuangan Proyek", salahSatu: ["anggaran-proyek.lihat"], semua: [], tersedia: true },
  { kode: "sistem", label: "Sistem", salahSatu: [], semua: ["pengguna.kelola", "log-aktivitas.lihat"], tersedia: true },
];

const KODE_TAB = new Set<string>(TAB_BERANDA.map((t) => t.kode));

export function labelTab(kode: TabBeranda): string {
  return TAB_BERANDA.find((t) => t.kode === kode)?.label ?? kode;
}

export function tabBeranda(pengguna: Pick<PenggunaSesi, "hak">, definisi: readonly DefinisiTab[] = TAB_BERANDA): TabBeranda[] {
  const boleh = (h: Hak) => pengguna.hak.includes(h);
  return definisi.filter(
    (t) => t.tersedia && (t.salahSatu.length === 0 || t.salahSatu.some(boleh)) && t.semua.every(boleh),
  ).map((t) => t.kode);
}

export function pilihTab(daftar: readonly TabBeranda[], nilai: string | string[] | undefined): TabBeranda | null {
  const teks = Array.isArray(nilai) ? nilai[0] : nilai;
  if (teks && KODE_TAB.has(teks) && daftar.includes(teks as TabBeranda)) return teks as TabBeranda;
  return daftar[0] ?? null;
}

export const KALIMAT_INTEGRITAS_LAMA = "Buku besar dicocokkan dengan dokumen dan stok fisik setiap kali beranda dibuka:";

export function kalimatIntegritas(lingkup: { perusahaanId: string | null; nama: string | null }, idPerusahaanAktif: readonly string[]): string {
  const satuSatunya = idPerusahaanAktif.length === 1 && idPerusahaanAktif[0] === lingkup.perusahaanId;
  if (lingkup.perusahaanId === null || satuSatunya) return KALIMAT_INTEGRITAS_LAMA;
  return `Buku besar ${lingkup.nama ?? "perusahaan ini"} dicocokkan dengan dokumen dan stok barang miliknya setiap kali beranda dibuka:`;
}
