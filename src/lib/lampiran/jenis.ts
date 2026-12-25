import type { Hak } from "@/lib/hakAkses";
import type { KlienDb } from "@/lib/log";

export type InfoEntitas = { perusahaanId: string; proyekId: string | null; label: string };

export type JenisLampiran = {
  label: string;
  hakLihat: Hak;
  hakUnggah: readonly Hak[];
  hakUbah: readonly Hak[];
  hakHapus: readonly Hak[];
  folderBawaan: string;
  folderKunci?: string;
  baca: (klien: KlienDb, id: string) => Promise<InfoEntitas | null>;
  tautan: (id: string, info?: InfoEntitas | null) => string;
};

const dokumen = (kode: "penawaran" | "pesanan" | "uang-muka" | "faktur" | "penerimaan") => ({
  hakLihat: `${kode}.lihat` as Hak,
  hakUnggah: [`${kode}.buat`, `${kode}.ubah`] as Hak[],
  hakUbah: [`${kode}.buat`, `${kode}.ubah`] as Hak[],
  hakHapus: [`${kode}.hapus`] as Hak[],
});
const dokumenLama = (kode: "faktur-pembelian" | "pembayaran" | "kas-masuk" | "kas-keluar" | "jurnal" | "aset") => ({
  hakLihat: `${kode}.lihat` as Hak,
  hakUnggah: [`${kode}.buat`] as Hak[],
  hakUbah: [`${kode}.buat`] as Hak[],
  hakHapus: [`${kode}.hapus`] as Hak[],
});

async function bacaDokumenKas(klien: KlienDb, id: string, jenis: "MASUK" | "KELUAR"): Promise<InfoEntitas | null> {
  const d = await klien.dokumenKas.findUnique({ where: { id }, select: { perusahaanId: true, proyekId: true, nomor: true, jenis: true } });
  return d && d.jenis === jenis ? { perusahaanId: d.perusahaanId, proyekId: d.proyekId, label: d.nomor } : null;
}

async function bacaTugasDesain(klien: KlienDb, id: string): Promise<InfoEntitas | null> {
  const t = await klien.tugasDesain.findUnique({ where: { id }, select: { perusahaanId: true, proyekId: true, judul: true, diarsipkanPada: true } });
  return t && !t.diarsipkanPada ? { perusahaanId: t.perusahaanId, proyekId: t.proyekId, label: t.judul } : null;
}

async function bacaProyek(klien: KlienDb, id: string): Promise<InfoEntitas | null> {
  const p = await klien.proyek.findUnique({ where: { id }, select: { perusahaanId: true, kode: true } });
  return p ? { perusahaanId: p.perusahaanId, proyekId: id, label: p.kode } : null;
}

export const JENIS_LAMPIRAN = {
  penawaran: {
    label: "Penawaran Penjualan",
    ...dokumen("penawaran"),
    folderBawaan: "PENAWARAN",
    folderKunci: "PENAWARAN",
    baca: async (klien, id) => {
      const d = await klien.penawaranPenjualan.findUnique({ where: { id }, select: { perusahaanId: true, proyekId: true, nomor: true } });
      return d ? { perusahaanId: d.perusahaanId, proyekId: d.proyekId, label: d.nomor } : null;
    },
    tautan: () => "/penjualan/penawaran",
  },
  pesanan: {
    label: "Pesanan Penjualan",
    ...dokumen("pesanan"),
    folderBawaan: "DOKUMEN",
    baca: async (klien, id) => {
      const d = await klien.pesananPenjualan.findUnique({ where: { id }, select: { perusahaanId: true, proyekId: true, nomor: true } });
      return d ? { perusahaanId: d.perusahaanId, proyekId: d.proyekId, label: d.nomor } : null;
    },
    tautan: () => "/penjualan/pesanan",
  },
  "uang-muka": {
    label: "Uang Muka Pelanggan",
    ...dokumen("uang-muka"),
    folderBawaan: "KUITANSI",
    folderKunci: "KUITANSI",
    baca: async (klien, id) => {
      const d = await klien.uangMukaPelanggan.findUnique({ where: { id }, select: { perusahaanId: true, nomor: true, pesanan: { select: { proyekId: true } } } });
      return d ? { perusahaanId: d.perusahaanId, proyekId: d.pesanan.proyekId, label: d.nomor } : null;
    },
    tautan: () => "/penjualan/uang-muka",
  },
  faktur: {
    label: "Faktur Penjualan",
    ...dokumen("faktur"),
    folderBawaan: "FAKTUR",
    folderKunci: "FAKTUR",
    baca: async (klien, id) => {
      const d = await klien.fakturPenjualan.findUnique({ where: { id }, select: { perusahaanId: true, nomor: true, pesanan: { select: { proyekId: true } } } });
      return d ? { perusahaanId: d.perusahaanId, proyekId: d.pesanan?.proyekId ?? null, label: d.nomor } : null;
    },
    tautan: () => "/penjualan/faktur",
  },
  penerimaan: {
    label: "Penerimaan Penjualan",
    ...dokumen("penerimaan"),
    folderBawaan: "KUITANSI",
    folderKunci: "KUITANSI",
    baca: async (klien, id) => {
      const d = await klien.penerimaanPenjualan.findUnique({ where: { id }, select: { perusahaanId: true, nomor: true, faktur: { select: { pesanan: { select: { proyekId: true } } } } } });
      return d ? { perusahaanId: d.perusahaanId, proyekId: d.faktur.pesanan?.proyekId ?? null, label: d.nomor } : null;
    },
    tautan: () => "/penjualan/penerimaan",
  },
  "faktur-pembelian": {
    label: "Faktur Pembelian",
    ...dokumenLama("faktur-pembelian"),
    folderBawaan: "KEUANGAN",
    baca: async (klien, id) => {
      const d = await klien.fakturPembelian.findUnique({ where: { id }, select: { perusahaanId: true, nomor: true, pesanan: { select: { proyekId: true } } } });
      return d ? { perusahaanId: d.perusahaanId, proyekId: d.pesanan?.proyekId ?? null, label: d.nomor } : null;
    },
    tautan: () => "/pembelian/faktur",
  },
  pembayaran: {
    label: "Pembayaran Pembelian",
    ...dokumenLama("pembayaran"),
    folderBawaan: "KEUANGAN",
    baca: async (klien, id) => {
      const d = await klien.pembayaranPembelian.findUnique({ where: { id }, select: { perusahaanId: true, nomor: true, faktur: { select: { pesanan: { select: { proyekId: true } } } } } });
      return d ? { perusahaanId: d.perusahaanId, proyekId: d.faktur.pesanan?.proyekId ?? null, label: d.nomor } : null;
    },
    tautan: () => "/pembelian/pembayaran",
  },
  "kas-masuk": {
    label: "Kas Masuk",
    ...dokumenLama("kas-masuk"),
    folderBawaan: "KEUANGAN",
    baca: (klien, id) => bacaDokumenKas(klien, id, "MASUK"),
    tautan: () => "/kas-bank/masuk",
  },
  "kas-keluar": {
    label: "Kas Keluar",
    ...dokumenLama("kas-keluar"),
    folderBawaan: "KEUANGAN",
    baca: (klien, id) => bacaDokumenKas(klien, id, "KELUAR"),
    tautan: () => "/kas-bank/keluar",
  },
  jurnal: {
    label: "Jurnal Umum",
    ...dokumenLama("jurnal"),
    folderBawaan: "KEUANGAN",
    baca: async (klien, id) => {
      const d = await klien.jurnal.findUnique({ where: { id }, select: { perusahaanId: true, proyekId: true, nomor: true } });
      return d ? { perusahaanId: d.perusahaanId, proyekId: d.proyekId, label: d.nomor } : null;
    },
    tautan: () => "/buku-besar/jurnal",
  },
  aset: {
    label: "Aset Tetap",
    ...dokumenLama("aset"),
    folderBawaan: "DOKUMEN",
    baca: async (klien, id) => {
      const d = await klien.asetTetap.findUnique({ where: { id }, select: { perusahaanId: true, kode: true } });
      return d ? { perusahaanId: d.perusahaanId, proyekId: null, label: d.kode } : null;
    },
    tautan: () => "/aset-tetap",
  },
  proyek: {
    label: "Proyek/Event",
    hakLihat: "proyek.lihat",
    hakUnggah: ["data-induk.tulis"],
    hakUbah: ["data-induk.tulis"],
    hakHapus: ["data-induk.tulis"],
    folderBawaan: "DOKUMEN",
    baca: bacaProyek,
    tautan: (id) => `/proyek/${id}`,
  },
  "rencana-termin": {
    label: "Tagihan Termin",
    hakLihat: "pesanan.lihat",
    hakUnggah: ["pesanan.buat", "pesanan.ubah"],
    hakUbah: ["pesanan.buat", "pesanan.ubah"],
    hakHapus: ["pesanan.hapus"],
    folderBawaan: "DOKUMEN",
    baca: async (klien, id) => {
      const t = await klien.rencanaTermin.findUnique({
        where: { id },
        select: { perusahaanId: true, no: true, label: true, pesanan: { select: { nomor: true, proyekId: true } }, penawaran: { select: { nomor: true, proyekId: true } } },
      });
      if (!t) return null;
      const induk = t.pesanan ?? t.penawaran;
      return { perusahaanId: t.perusahaanId, proyekId: induk?.proyekId ?? null, label: `${induk?.nomor ?? "Termin"} termin ${t.no}` };
    },
    tautan: () => "/penjualan/pesanan",
  },
  konten: {
    label: "Konten Media Sosial",
    hakLihat: "konten.lihat",
    hakUnggah: ["konten.ubah"],
    hakUbah: ["konten.ubah"],
    hakHapus: ["konten.hapus"],
    folderBawaan: "SOSMED",
    baca: async (klien, id) => {
      const k = await klien.konten.findUnique({ where: { id }, select: { perusahaanId: true, proyekId: true, judul: true, diarsipkanPada: true } });
      return k && !k.diarsipkanPada ? { perusahaanId: k.perusahaanId, proyekId: k.proyekId, label: k.judul } : null;
    },
    tautan: (id) => `/pemasaran/konten?konten=${id}`,
  },
  "tugas-desain": {
    label: "Tugas Desain (referensi)",
    hakLihat: "tugas-desain.lihat",
    hakUnggah: ["tugas-desain.ubah", "tugas-desain.buat"],
    hakUbah: ["tugas-desain.ubah"],
    hakHapus: ["tugas-desain.hapus"],
    folderBawaan: "DESAIN",
    baca: bacaTugasDesain,
    tautan: (id) => `/pemasaran/desain?tugas=${id}`,
  },
  "hasil-desain": {
    label: "Hasil Desain",
    hakLihat: "tugas-desain.lihat",
    hakUnggah: ["tugas-desain.ubah"],
    hakUbah: ["tugas-desain.ubah"],
    hakHapus: ["tugas-desain.hapus"],
    folderBawaan: "DESAIN",
    baca: bacaTugasDesain,
    tautan: (id) => `/pemasaran/desain?tugas=${id}`,
  },
  kampanye: {
    label: "Kampanye Iklan",
    hakLihat: "kampanye.lihat",
    hakUnggah: ["kampanye.ubah"],
    hakUbah: ["kampanye.ubah"],
    hakHapus: ["kampanye.hapus"],
    folderBawaan: "IKLAN",
    baca: async (klien, id) => {
      const k = await klien.kampanye.findUnique({ where: { id }, select: { perusahaanId: true, proyekId: true, nama: true, diarsipkanPada: true } });
      return k && !k.diarsipkanPada ? { perusahaanId: k.perusahaanId, proyekId: k.proyekId, label: k.nama } : null;
    },
    tautan: (id) => `/pemasaran/iklan/${id}`,
  },
  "kop-surat": {
    label: "Kop Surat",
    hakLihat: "pengaturan.tulis",
    hakUnggah: ["pengaturan.tulis"],
    hakUbah: ["pengaturan.tulis"],
    hakHapus: ["pengaturan.tulis"],
    folderBawaan: "KOP",
    baca: async (klien, id) => {
      const k = await klien.kopSurat.findUnique({ where: { id }, select: { perusahaanId: true, nama: true, dihapusPada: true } });
      return k && !k.dihapusPada ? { perusahaanId: k.perusahaanId, proyekId: null, label: `Kop ${k.nama}` } : null;
    },
    tautan: (id) => `/pengaturan/perusahaan/kop/${id}`,
  },
  "talangan-mitra": {
    label: "Talangan Mitra",
    hakLihat: "talangan-mitra.lihat",
    hakUnggah: ["talangan-mitra.buat"],
    hakUbah: ["talangan-mitra.buat"],
    hakHapus: ["talangan-mitra.hapus"],
    folderBawaan: "KEUANGAN",
    baca: async (klien, id) => {
      const d = await klien.talanganMitra.findUnique({ where: { id }, select: { perusahaanId: true, proyekId: true, nomor: true } });
      return d ? { perusahaanId: d.perusahaanId, proyekId: d.proyekId, label: d.nomor } : null;
    },
    tautan: (id, info) => (info?.proyekId ? `/proyek/${info.proyekId}/keuangan/talangan/${id}` : "/proyek"),
  },
  "pembayaran-mitra": {
    label: "Pembayaran ke Mitra",
    hakLihat: "pembayaran-mitra.lihat",
    hakUnggah: ["pembayaran-mitra.buat"],
    hakUbah: ["pembayaran-mitra.buat"],
    hakHapus: ["pembayaran-mitra.hapus"],
    folderBawaan: "KEUANGAN",
    baca: async (klien, id) => {
      const d = await klien.pembayaranMitra.findUnique({ where: { id }, select: { perusahaanId: true, proyekId: true, nomor: true } });
      return d ? { perusahaanId: d.perusahaanId, proyekId: d.proyekId, label: d.nomor } : null;
    },
    tautan: (id, info) => (info?.proyekId ? `/proyek/${info.proyekId}/keuangan/bayar/${id}` : "/proyek"),
  },
  "laporan-keuangan-proyek": {
    label: "Laporan Keuangan Proyek",
    hakLihat: "anggaran-proyek.lihat",
    hakUnggah: ["anggaran-proyek.ubah"],
    hakUbah: ["anggaran-proyek.ubah"],
    hakHapus: ["anggaran-proyek.hapus"],
    folderBawaan: "KEUANGAN",
    baca: bacaProyek,
    tautan: (id) => `/proyek/${id}/keuangan`,
  },
} satisfies Record<string, JenisLampiran>;

export type JenisEntitas = keyof typeof JENIS_LAMPIRAN;
export const DAFTAR_JENIS = Object.keys(JENIS_LAMPIRAN) as JenisEntitas[];

export function jenisLampiranSah(nilai: string | null | undefined): nilai is JenisEntitas {
  return !!nilai && Object.prototype.hasOwnProperty.call(JENIS_LAMPIRAN, nilai);
}

export function jenisLampiran(nilai: string | null | undefined): JenisLampiran | undefined {
  return jenisLampiranSah(nilai) ? JENIS_LAMPIRAN[nilai] : undefined;
}

export const JENIS_CETAK_KE_LAMPIRAN = {
  penawaran: "penawaran",
  faktur: "faktur",
  kwitansi: "penerimaan",
  "kwitansi-dp": "uang-muka",
  "tagihan-termin": "rencana-termin",
} as const satisfies Record<string, JenisEntitas>;
