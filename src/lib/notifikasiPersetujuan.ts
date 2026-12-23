import type { Prisma } from "@/prisma-klien/client";
import { peranTertinggi, type Hak, type PenggunaSesi } from "@/lib/hakAkses";
import { BERKAS, hakSetujui, type AksiPersetujuan, type JenisPersetujuan } from "@/lib/persetujuan";
import { kirimNotifikasi, penggunaDenganHak, tanpaSuperadminKecualiKosong } from "@/lib/notifikasi";

/*
 * Notifikasi alur persetujuan dokumen akuntansi lama (D7 §3.4.4). Dipanggil aksi ajukan, setujui, dan tolak
 * di dalam transaksinya, tepat setelah log persetujuan. Tidak menulis LogAktivitas. Galat di sini tidak boleh
 * menggagalkan persetujuan (DESAIN G14): beritahuPersetujuan memakai SAVEPOINT, jadi kegagalan notifikasi
 * dibatalkan sendiri, dicatat ke log server, dan transaksi dokumen tetap berjalan.
 */

type Tx = Prisma.TransactionClient;

export type MasukanBeritahuPersetujuan = {
  aksi: AksiPersetujuan;
  jenis: JenisPersetujuan;
  id: string;
  pelaku: PenggunaSesi;
  nomor: string;
  /** Pengaju dokumen (dok.diajukanOlehId); penerima hasil setujui dan tolak. */
  pengajuId: string | null;
  /** Alasan penolakan (aksi TOLAK). */
  catatan?: string | null;
};

/** Perusahaan dokumen per jenis persetujuan (kolom D1); dipakai untuk mengganti lingkup saat notifikasi dibuka. */
const PERUSAHAAN_DOKUMEN: Record<JenisPersetujuan, (tx: Tx, id: string) => Promise<{ perusahaanId: string } | null>> = {
  faktur: (tx, id) => tx.fakturPenjualan.findUnique({ where: { id }, select: { perusahaanId: true } }),
  fakturPembelian: (tx, id) => tx.fakturPembelian.findUnique({ where: { id }, select: { perusahaanId: true } }),
  dokumenKas: (tx, id) => tx.dokumenKas.findUnique({ where: { id }, select: { perusahaanId: true } }),
  penyesuaian: (tx, id) => tx.penyesuaianPersediaan.findUnique({ where: { id }, select: { perusahaanId: true } }),
  peminjaman: (tx, id) => tx.peminjamanBarang.findUnique({ where: { id }, select: { perusahaanId: true } }),
  kerusakan: (tx, id) => tx.laporanKerusakanBarang.findUnique({ where: { id }, select: { perusahaanId: true } }),
  aset: (tx, id) => tx.asetTetap.findUnique({ where: { id }, select: { perusahaanId: true } }),
  penggajian: (tx, id) => tx.penggajian.findUnique({ where: { id }, select: { perusahaanId: true } }),
  talanganMitra: (tx, id) => tx.talanganMitra.findUnique({ where: { id }, select: { perusahaanId: true } }),
  pembayaranMitra: (tx, id) => tx.pembayaranMitra.findUnique({ where: { id }, select: { perusahaanId: true } }),
  setoranPph21: (tx, id) => tx.setoranPph21.findUnique({ where: { id }, select: { perusahaanId: true } }),
  alokasiBiaya: (tx, id) => tx.alokasiBiayaProyek.findUnique({ where: { id }, select: { perusahaanId: true } }),
  pengajuanPerubahan: (tx, id) => tx.pengajuanPerubahan.findUnique({ where: { id }, select: { perusahaanId: true } }),
};

/**
 * Halaman dokumen mitra proyek (D5 §7.1, P37) bergantung pada proyek dokumennya, jadi tautannya dibaca per dokumen.
 * null bila dokumen sudah tidak ada.
 */
const HALAMAN_DOKUMEN_MITRA: Partial<Record<JenisPersetujuan, (tx: Tx, id: string) => Promise<string | null>>> = {
  talanganMitra: async (tx, id) => {
    const d = await tx.talanganMitra.findUnique({ where: { id }, select: { proyekId: true } });
    return d ? `/proyek/${d.proyekId}/keuangan/talangan/${id}` : null;
  },
  pembayaranMitra: async (tx, id) => {
    const d = await tx.pembayaranMitra.findUnique({ where: { id }, select: { proyekId: true } });
    return d ? `/proyek/${d.proyekId}/keuangan/bayar/${id}` : null;
  },
};

/** Label dokumen untuk teks notifikasi; Kas Masuk dan Kas Keluar dibedakan menurut kode haknya. */
function labelDokumen(jenis: JenisPersetujuan, kode: string): string {
  if (jenis === "dokumenKas") return kode === "kas-masuk" ? "Kas Masuk" : "Kas Keluar";
  return BERKAS[jenis].label;
}

/**
 * Halaman tempat pengaju melihat dokumennya. Kas memakai kode hasil hakSetujui karena jalur[0] selalu Kas Masuk.
 * Dokumen mitra proyek tidak punya halaman daftar sendiri; tautannya per dokumen lewat tautanHasilPersetujuan, jadi di
 * sini null.
 */
export function tautanDokumenPersetujuan(jenis: JenisPersetujuan, kode: string): string | null {
  if (HALAMAN_DOKUMEN_MITRA[jenis]) return null;
  if (jenis === "dokumenKas") return kode === "kas-masuk" ? "/kas-bank/masuk" : "/kas-bank/keluar";
  return BERKAS[jenis].jalur[0];
}

/** Tautan notifikasi hasil persetujuan: halaman dokumen mitra (butuh proyek dan id), selain itu tautanDokumenPersetujuan. */
export async function tautanHasilPersetujuan(tx: Tx, jenis: JenisPersetujuan, kode: string, id: string): Promise<string | null> {
  const perDokumen = HALAMAN_DOKUMEN_MITRA[jenis];
  return perDokumen ? perDokumen(tx, id) : tautanDokumenPersetujuan(jenis, kode);
}

/**
 * Dokumen yang punya halaman detail berisi pratinjau dan kontrol setujui/tolak. Notifikasi "Persetujuan diminta"
 * membuka halaman itu bagi penerima yang memegang hak lihatnya, supaya isi dokumen bisa diperiksa sebelum disetujui;
 * penerima yang hanya memegang hak setujui tetap diarahkan ke antrean /persetujuan.
 */
const HALAMAN_TINJAU: Partial<Record<JenisPersetujuan, { hakLihat: Hak; tautan: (id: string) => string }>> = {
  faktur: { hakLihat: "faktur.lihat", tautan: (id) => `/penjualan/faktur/${id}` },
};

/** Halaman tempat pemeriksa menyetujui. Gudang dialihkan dari /persetujuan, jadi dokumen persediaannya ke halamannya sendiri. */
function tautanAntrean(jenis: JenisPersetujuan): string {
  if (jenis === "peminjaman") return "/persediaan/peminjaman";
  if (jenis === "kerusakan") return "/persediaan/kerusakan";
  return "/persetujuan";
}

async function kirim(tx: Tx, m: MasukanBeritahuPersetujuan): Promise<number> {
  const kodeHak = await hakSetujui(m.jenis, tx, m.id);
  const kode = kodeHak.slice(0, kodeHak.lastIndexOf("."));
  const label = labelDokumen(m.jenis, kode);
  const perusahaanId = (await PERUSAHAAN_DOKUMEN[m.jenis](tx, m.id))?.perusahaanId ?? null;

  if (m.aksi === "AJUKAN") {
    // Pelaku dibuang lebih dulu, baru aturan tanpa Superadmin, supaya pengajuan tidak pernah tanpa penerima.
    let calon = (await penggunaDenganHak(tx, kodeHak)).filter((p) => p.id !== m.pelaku.id);
    // Peminjaman yang diajukan Gudang hanya boleh disetujui Pemilik/Superadmin (BERKAS.peminjaman.pastikanBolehSetujui)
    if (m.jenis === "peminjaman" && m.pelaku.peran === "GUDANG") calon = calon.filter((p) => peranTertinggi(p.peran));
    const penerima = tanpaSuperadminKecualiKosong(calon);
    const umum = { kecuali: m.pelaku.id, judul: `Persetujuan diminta: ${label} ${m.nomor}`, isi: `Diajukan oleh ${m.pelaku.nama}`, jenis: "PERSETUJUAN" as const, perusahaanId };
    const tinjau = HALAMAN_TINJAU[m.jenis];
    if (!tinjau) return kirimNotifikasi(tx, { ...umum, penggunaIds: penerima.map((p) => p.id), tautan: tautanAntrean(m.jenis) });
    const bolehLihat = new Set((await penggunaDenganHak(tx, tinjau.hakLihat)).map((p) => p.id));
    const keDokumen = penerima.filter((p) => bolehLihat.has(p.id)).map((p) => p.id);
    const keAntrean = penerima.filter((p) => !bolehLihat.has(p.id)).map((p) => p.id);
    return (
      (await kirimNotifikasi(tx, { ...umum, penggunaIds: keDokumen, tautan: tinjau.tautan(m.id) })) +
      (await kirimNotifikasi(tx, { ...umum, penggunaIds: keAntrean, tautan: tautanAntrean(m.jenis) }))
    );
  }

  const disetujui = m.aksi === "SETUJUI";
  return kirimNotifikasi(tx, {
    penggunaIds: [m.pengajuId],
    kecuali: m.pelaku.id,
    judul: `${label} ${m.nomor} ${disetujui ? "disetujui" : "ditolak"}`,
    isi: disetujui ? `Disetujui oleh ${m.pelaku.nama}` : `Alasan: ${(m.catatan ?? "").trim()}`,
    tautan: await tautanHasilPersetujuan(tx, m.jenis, kode, m.id),
    jenis: "HASIL_PERSETUJUAN",
    perusahaanId,
  });
}

/**
 * Menjalankan pengiriman notifikasi di dalam SAVEPOINT supaya kegagalannya tidak membatalkan transaksi pemanggil:
 * perubahan notifikasi dibatalkan, galat dicatat ke log server, dan kembaliannya 0. Dipakai juga oleh rancangan acuan
 * event (src/lib/aksi/acuanEvent.ts), yang transisinya butuh nomor versi sehingga tidak lewat BERKAS.
 */
export async function amankanNotifikasi(tx: Tx, kirimkan: () => Promise<number>): Promise<number> {
  await tx.$executeRawUnsafe("SAVEPOINT notifikasi_persetujuan");
  try {
    const jumlah = await kirimkan();
    await tx.$executeRawUnsafe("RELEASE SAVEPOINT notifikasi_persetujuan");
    return jumlah;
  } catch (galat) {
    console.error("[notifikasi persetujuan]", galat);
    try {
      await tx.$executeRawUnsafe("ROLLBACK TO SAVEPOINT notifikasi_persetujuan");
    } catch {
      // Transaksi sudah tertutup (mis. lewat batas waktu): galat notifikasi aslinya yang dilempar, bukan galat ROLLBACK
      throw galat;
    }
    return 0;
  }
}

/**
 * Memberi tahu pemeriksa (ajukan) atau pengaju (setujui, tolak). Selalu dipanggil di dalam transaksi persetujuan.
 * Mengembalikan jumlah notifikasi tersimpan; 0 bila gagal, dan persetujuan dokumen tetap tersimpan.
 */
export async function beritahuPersetujuan(tx: Tx, m: MasukanBeritahuPersetujuan): Promise<number> {
  return amankanNotifikasi(tx, () => kirim(tx, m));
}
