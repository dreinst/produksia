import { Prisma, type PrismaClient } from "@/prisma-klien/client";
import { punyaHak, type Hak, type PenggunaSesi } from "@/lib/hakAkses";
import { bacaWaktuLokal } from "@/lib/waktu";
import { potongAman } from "@/lib/tipeBerkas";
import { jenisLampiranTanpaHakLihat } from "@/lib/lampiran/akses";

export type KlienDb = PrismaClient | Prisma.TransactionClient;

export type ModulLog =
  | "auth"
  | "pengguna"
  | "pengaturan"
  | "perusahaan"
  | "antar-perusahaan"
  | "penjualan"
  | "pembelian"
  | "dokumen"
  | "crm"
  | "konten"
  | "tugas-desain"
  | "kampanye"
  | "proyek"
  | "anggaran-proyek"
  | "bagi-hasil"
  | "berkas"
  | "sdm"
  | "grade-event"
  | "target-keuangan"
  | "acuan-event"
  | "pemasok"
  | "pesanan-wa"
  | "leo-data";

export const MODUL_LOG: Record<ModulLog, { label: string; hakLihat: Hak | null }> = {
  "target-keuangan": { label: "Target & Forecast", hakLihat: "target-keuangan.kelola" },
  auth: { label: "Masuk", hakLihat: null },
  pengguna: { label: "Pengguna & peran", hakLihat: "pengguna.kelola" },
  pengaturan: { label: "Pengaturan", hakLihat: null },
  perusahaan: { label: "Perusahaan", hakLihat: null },
  "antar-perusahaan": { label: "Transaksi antar perusahaan", hakLihat: "antar-perusahaan.lihat" },
  penjualan: { label: "Dokumen penjualan", hakLihat: null },
  pembelian: { label: "Dokumen pembelian", hakLihat: null },
  dokumen: { label: "Cetak & PDF dokumen", hakLihat: null },
  crm: { label: "CRM", hakLihat: "lead.lihat" },
  konten: { label: "Konten media sosial", hakLihat: "konten.lihat" },
  "tugas-desain": { label: "Tugas desain", hakLihat: "tugas-desain.lihat" },
  kampanye: { label: "Iklan", hakLihat: "kampanye.lihat" },
  proyek: { label: "Proyek", hakLihat: "data-induk.lihat" },
  "anggaran-proyek": { label: "Anggaran proyek", hakLihat: "anggaran-proyek.lihat" },
  "bagi-hasil": { label: "Mitra & bagi hasil", hakLihat: "bagi-hasil.lihat" },
  berkas: { label: "Berkas", hakLihat: "berkas.lihat" },
  sdm: { label: "SDM", hakLihat: "sdm.lihat" },
  "grade-event": { label: "Grade event", hakLihat: "grade-event.kelola" },
  "acuan-event": { label: "Acuan RAB event", hakLihat: "acuan-event.kelola" },
  pemasok: { label: "Pemasok", hakLihat: "data-induk.lihat" },
  "pesanan-wa": { label: "Pesanan WhatsApp", hakLihat: "grade-event.kelola" },
  "leo-data": { label: "Leo membaca data", hakLihat: "grade-event.kelola" },
};

export const DAFTAR_MODUL_LOG = Object.keys(MODUL_LOG) as ModulLog[];

export const LABEL_LOG_TANPA_MODUL = "Akuntansi & umum";

export const JENIS_LOG_SDM = ["Penggajian", "KomponenGaji", "Setoran PPh 21", "Karyawan", "Rekening Karyawan"] as const;

export function syaratLogTanpaModul(bolehSdm: boolean): Prisma.LogAktivitasWhereInput {
  return bolehSdm ? { modul: null } : { modul: null, jenis: { notIn: [...JENIS_LOG_SDM] } };
}

export function modulLogSah(nilai: string): nilai is ModulLog {
  return (DAFTAR_MODUL_LOG as readonly string[]).includes(nilai);
}

export const PANJANG_NOMOR_LOG = 120;
export const PANJANG_KETERANGAN_LOG = 500;

const potong = (teks: string, batas: number) => (teks.length > batas ? potongAman(teks, batas) : teks);

export type PelakuLog = { id: string; nama: string } | PenggunaSesi;

export type DataLog = {
  aksi: string;
  jenis: string;
  nomor: string;
  keterangan?: string | null;
  modul: ModulLog;
  entitasId?: string | null;
  meta?: Prisma.InputJsonValue;
  perusahaanId?: string | null;
};

export async function catatAktivitas(klien: KlienDb, pelaku: PelakuLog, data: DataLog): Promise<void> {
  await klien.logAktivitas.create({
    data: {
      penggunaId: pelaku.id === "skrip-uji" ? null : pelaku.id,
      penggunaNama: pelaku.nama,
      aksi: data.aksi,
      jenis: data.jenis,
      nomor: potong(data.nomor, PANJANG_NOMOR_LOG),
      keterangan: data.keterangan == null ? null : potong(data.keterangan, PANJANG_KETERANGAN_LOG),
      modul: data.modul,
      entitasId: data.entitasId ?? null,
      meta: data.meta,
      perusahaanId: data.perusahaanId ?? null,
    },
  });
}

export async function catatMasuk(klien: KlienDb, pengguna: { id: string; nama: string; namaPengguna: string }): Promise<boolean> {
  try {
    await catatAktivitas(klien, pengguna, { aksi: "MASUK", jenis: "Sesi", nomor: pengguna.namaPengguna, keterangan: "Masuk berhasil", modul: "auth" });
    return true;
  } catch (galat) {
    console.error("Gagal mencatat log masuk", galat);
    return false;
  }
}

export type RuangTersembunyi = {
  folder: string[];
  proyek: string[];
  perusahaan?: string[];
} | null;

export function syaratLogTerlihat(pengguna: PenggunaSesi, ruang: RuangTersembunyi): Prisma.LogAktivitasWhereInput {
  const boleh = DAFTAR_MODUL_LOG.filter((m) => {
    const h = MODUL_LOG[m].hakLihat;
    return !h || punyaHak(pengguna, h);
  });
  const bukan = (kunci: string, nilai: string): Prisma.LogAktivitasWhereInput => ({ NOT: { meta: { path: [kunci], equals: nilai } } });
  const bukanAtauTiada = (kunci: string, nilai: string): Prisma.LogAktivitasWhereInput => ({ OR: [bukan(kunci, nilai), { meta: { path: [kunci], equals: Prisma.DbNull } }] });
  const syaratBerkas: Prisma.LogAktivitasWhereInput[] = [
    ...(ruang ? [...ruang.folder.flatMap((f) => [bukan("folder", f), bukanAtauTiada("folderKunci", f)]), ...ruang.proyek.map((p) => bukan("proyekId", p))] : []),
    ...jenisLampiranTanpaHakLihat(pengguna).map((k) => bukanAtauTiada("jenisEntitas", k)),
  ];
  return {
    OR: [
      syaratLogTanpaModul(boleh.includes("sdm")),
      { modul: { in: boleh.filter((m) => m !== "berkas") } },
      ...(boleh.includes("berkas") ? [{ AND: [{ modul: "berkas" }, ...syaratBerkas] }] : []),
    ],
  };
}

export function saringLogLingkup(perusahaanId: string | null): Prisma.LogAktivitasWhereInput {
  return perusahaanId ? { OR: [{ perusahaanId }, { perusahaanId: null }] } : {};
}

const WARNA_AKSI_TANPA_MODUL: Record<string, string> = { BUAT: "lencana-emerald", UBAH: "lencana-blue", HAPUS: "lencana-rose" };
const WARNA_AKSI_MODUL: Record<string, string> = {
  HAPUS: "lencana-rose",
  BUANG: "lencana-rose",
  HAPUS_PERMANEN: "lencana-rose",
  TOLAK: "lencana-rose",
  CABUT: "lencana-rose",
  ARSIP: "lencana-rose",
  ARSIPKAN: "lencana-rose",
  BUAT: "lencana-emerald",
  SETUJUI: "lencana-emerald",
  PULIHKAN: "lencana-emerald",
  AJUKAN: "lencana-amber",
  REVISI: "lencana-amber",
  STATUS: "lencana-amber",
  TUGASKAN: "lencana-amber",
  MASUK: "lencana-slate",
  UNGGAH: "lencana-slate",
  UNDUH: "lencana-slate",
  BAGIKAN: "lencana-slate",
};

export function gayaAksiLog(aksi: string, modul: string | null): string {
  const warna = modul ? (WARNA_AKSI_MODUL[aksi] ?? "lencana-blue") : (WARNA_AKSI_TANPA_MODUL[aksi] ?? "lencana-slate");
  return `lencana ${warna}`;
}

export function labelModulLog(modul: string | null): string {
  if (modul === null) return LABEL_LOG_TANPA_MODUL;
  return modulLogSah(modul) ? MODUL_LOG[modul].label : modul;
}

export const NILAI_MODUL_UMUM = "umum";
export const NILAI_TANPA_AKUN = "tanpa-akun";
export const NILAI_TINGKAT_SISTEM = "sistem";

export type SaringanLog = {
  modul: ModulLog | typeof NILAI_MODUL_UMUM | null;
  aksi: string | null;
  pengguna: string | null;
  perusahaan: string | null;
  dari: string | null;
  sampai: string | null;
};

type ParamMentah = Record<string, string | string[] | undefined>;

const ambilTeks = (p: ParamMentah, k: string): string | null => {
  const v = Array.isArray(p[k]) ? p[k][0] : p[k];
  const t = typeof v === "string" ? v.trim() : "";
  return t ? t : null;
};
const tanggalSah = (v: string | null): string | null => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) && bacaWaktuLokal(`${v}T00:00`) ? v : null);

export function bacaSaringanLog(p: ParamMentah): SaringanLog {
  const modul = ambilTeks(p, "modul");
  return {
    modul: modul === NILAI_MODUL_UMUM || (modul && modulLogSah(modul)) ? (modul as SaringanLog["modul"]) : null,
    aksi: ambilTeks(p, "aksi"),
    pengguna: ambilTeks(p, "pengguna"),
    perusahaan: ambilTeks(p, "perusahaan"),
    dari: tanggalSah(ambilTeks(p, "dari")),
    sampai: tanggalSah(ambilTeks(p, "sampai")),
  };
}

export function adaSaringanLog(s: SaringanLog): boolean {
  return Object.values(s).some((v) => v !== null);
}

export function paramSaringanLog(s: SaringanLog): Record<string, string | undefined> {
  return Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v ?? undefined]));
}

export function syaratSaringanLog(s: SaringanLog): Prisma.LogAktivitasWhereInput {
  const syarat: Prisma.LogAktivitasWhereInput[] = [];
  if (s.modul) syarat.push({ modul: s.modul === NILAI_MODUL_UMUM ? null : s.modul });
  if (s.aksi) syarat.push({ aksi: s.aksi });
  if (s.pengguna) syarat.push({ penggunaId: s.pengguna === NILAI_TANPA_AKUN ? null : s.pengguna });
  if (s.perusahaan) syarat.push({ perusahaanId: s.perusahaan === NILAI_TINGKAT_SISTEM ? null : s.perusahaan });
  if (s.dari) syarat.push({ waktu: { gte: bacaWaktuLokal(`${s.dari}T00:00`)! } });
  if (s.sampai) {
    const [th, bl, tg] = s.sampai.split("-").map(Number);
    const besok = new Date(Date.UTC(th, bl - 1, tg + 1)).toISOString().slice(0, 10);
    const batas = bacaWaktuLokal(`${besok}T00:00`);
    if (batas) syarat.push({ waktu: { lt: batas } });
  }
  return syarat.length ? { AND: syarat } : {};
}
