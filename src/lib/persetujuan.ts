import { Prisma, type PrismaClient } from "@/prisma-klien/client";
import { postingSetoranPph21 } from "@/lib/setoranPph21";
import { postingAlokasiBiayaProyek } from "@/lib/alokasiBiaya";
import { pastikanRekeningTerverifikasi } from "@/lib/rekening";
import type { StatusPersetujuan } from "@/prisma-klien/enums";
import { peranTertinggi, type Hak, type KodeDokumen, type PenggunaSesi } from "@/lib/hakAkses";
import { D, format, type Desimal } from "@/lib/uang";
import { pastikanPeminjamanSendiri } from "@/lib/peminjaman";
import { bandingId, kunciStokUrut, kurangiStok, labelBarang, pastikanStokTersedia, perbaruiHargaRata } from "@/lib/stok";
import { catatJurnalPenggajian, ringkasanPenggajian } from "@/lib/sdm";
import type { ModulLog } from "@/lib/log";
import { LABEL_PENGAJUAN_PERUBAHAN, pastikanPenyetujuPengajuan, ringkasPengajuanPerubahan, terapkanPengajuanPerubahan, tolakPengajuanPerubahan } from "@/lib/pengajuanPerubahan";
import { OPSI_TRANSAKSI_TUTUP_BUKU } from "@/lib/tutupBukuInti";
import { ambilPengaturanPerusahaan } from "@/lib/pengaturanPerusahaan";
import { alokasiNomorCetak, simpanNomorCetak } from "@/lib/nomorCetak";
import { postingPembayaranMitra, postingTalanganMitra } from "@/lib/jurnalMitra";
import {
  catatJurnal,
  catatJurnalFakturPembelian,
  catatJurnalFakturPenjualan,
  catatJurnalPenyesuaianPersediaan,
  catatJurnalPerolehanAset,
  type AsliMataUang,
  type KonsumsiTransit,
} from "@/lib/akuntansi";

/*
 * Alur persetujuan maker-checker (pemisahan tugas / segregation of duties).
 *
 * Aturan intinya: dokumen yang baru dibuat TIDAK langsung masuk buku besar. Dokumen lahir sebagai
 * DRAFT, pembuatnya mengajukan (MENUNGGU), lalu ORANG LAIN yang punya hak "<dokumen>.setujui"
 * menyetujui (DISETUJUI, jurnal dicatat saat itu) atau menolak (DITOLAK, dengan catatan alasan).
 * Yang mengajukan tidak boleh menyetujui dokumennya sendiri; itu pengendalian internalnya, dan
 * diperiksa sungguhan di `pastikanBukanPengaju`.
 *
 * DRAFT / MENUNGGU / DITOLAK = belum ada jurnal sama sekali; yang tersimpan baru "niat transaksi".
 * DISETUJUI = jurnalnya ada dan saldo buku besar sudah berubah.
 *
 * Modul ini berisi bagian yang dipakai bersama (penjaga transisi, pemeriksaan pengaju, log aktivitas,
 * dan berkas per jenis dokumen berisi cara mencatat jurnalnya). Aksi servernya ada di
 * src/lib/aksi/persetujuan.ts, satu berkas untuk semua jenis dokumen, seperti pola hapusDokumen.ts.
 */

type Klien = PrismaClient | Prisma.TransactionClient;
type Tx = Prisma.TransactionClient;

export const LABEL_STATUS_PERSETUJUAN: Record<StatusPersetujuan, string> = {
  DRAFT: "Draf",
  MENUNGGU: "Menunggu persetujuan",
  DISETUJUI: "Disetujui",
  DITOLAK: "Ditolak",
};

/** Kolom persetujuan minimum yang dibutuhkan semua jenis dokumen. */
export type DokumenPersetujuan = {
  id: string;
  nomor: string;
  /** Tanggal dokumen: jurnalnya memakai tanggal ini, jadi ini juga yang diuji terhadap tahun buku tertutup. */
  tanggal: Date;
  statusPersetujuan: StatusPersetujuan;
  diajukanOlehId: string | null;
  /** Pembuat draf (temuan tinjau T2 no. 10); undefined/null untuk dokumen lama. */
  dibuatOlehId?: string | null;
  /** Pemilik dokumen, diperiksa pastikanTerakses sebelum transisi (temuan tinjau T1 no. 1). */
  perusahaanId: string;
};

/** Kolom yang ditulis saat status berpindah; bentuknya sama untuk semua model dokumen. */
export type DataTransisi = {
  statusPersetujuan: StatusPersetujuan;
  diajukanOlehId?: string | null;
  diajukanPada?: Date | null;
  disetujuiOlehId?: string | null;
  disetujuiPada?: Date | null;
  ditolakOlehId?: string | null;
  ditolakPada?: Date | null;
  catatanPenolakan?: string | null;
};

/** Status yang sah sebagai asal untuk tiap tujuan transisi. */
const ASAL_SAH: Record<Exclude<StatusPersetujuan, "DRAFT">, readonly StatusPersetujuan[]> = {
  // DITOLAK boleh diajukan ulang setelah pembuatnya memperbaiki dokumen
  MENUNGGU: ["DRAFT", "DITOLAK"],
  DISETUJUI: ["MENUNGGU"],
  // Menolak dokumen yang masih DRAFT dipakai untuk membatalkan draf lama (mis. sisa tahun yang sudah ditutup)
  DITOLAK: ["DRAFT", "MENUNGGU"],
};

export function pastikanTransisi(dok: DokumenPersetujuan, ke: Exclude<StatusPersetujuan, "DRAFT">, label: string) {
  if (ASAL_SAH[ke].includes(dok.statusPersetujuan)) return;
  const sekarang = LABEL_STATUS_PERSETUJUAN[dok.statusPersetujuan];
  const tujuan = LABEL_STATUS_PERSETUJUAN[ke];
  if (dok.statusPersetujuan === "DISETUJUI") {
    // pengajuan ke Pemilik tidak berjurnal dan tidak bisa dihapus
    if (label === LABEL_PENGAJUAN_PERUBAHAN) throw new Error(`${label} ${dok.nomor} sudah disetujui dan perubahannya sudah berlaku. Muat ulang halaman untuk melihat status terbarunya`);
    throw new Error(`${label} ${dok.nomor} sudah disetujui dan jurnalnya sudah masuk buku besar; koreksi dilakukan dengan menghapus dokumen, bukan mengubah statusnya`);
  }
  // klik ganda atau dua tab: aksi kedua menemukan status tujuannya sudah tercapai (tinjauan perbaikan P21 butir 5)
  if (dok.statusPersetujuan === ke) throw new Error(`${label} ${dok.nomor} sudah berstatus "${sekarang}". Muat ulang halaman untuk melihat status terbarunya`);
  throw new Error(`${label} ${dok.nomor} berstatus "${sekarang}", tidak bisa diubah menjadi "${tujuan}"`);
}

/**
 * Pemisahan tugas: yang mengajukan dokumen tidak boleh menyetujuinya sendiri.
 * Ini pengendalian internal utama alur maker-checker, jadi diperiksa di server, bukan disembunyikan di UI.
 */
export function pastikanBukanPengaju(dok: DokumenPersetujuan, pengguna: PenggunaSesi, label: string) {
  // pembuat draf juga tidak boleh menyetujui walau yang mengajukan orang lain (temuan tinjau T2 no. 10)
  if (dok.dibuatOlehId && dok.dibuatOlehId === pengguna.id && dok.diajukanOlehId !== pengguna.id) {
    throw new Error(`${label} ${dok.nomor} dibuat oleh Anda sendiri. Pemisahan tugas: pembuat draf tidak boleh menyetujui dokumennya, minta pengguna lain yang berhak menyetujui`);
  }
  if (dok.diajukanOlehId && dok.diajukanOlehId === pengguna.id) {
    throw new Error(
      `${label} ${dok.nomor} diajukan oleh Anda sendiri. Pemisahan tugas: pembuat dokumen tidak boleh menyetujui dokumennya sendiri, minta pengguna lain yang berhak menyetujui`,
    );
  }
}

/** Pengguna semu skrip regresi tidak ada di tabel Pengguna, jadi tidak boleh ditulis sebagai kunci asing. */
export function idPenggunaTersimpan(pengguna: PenggunaSesi): string | null {
  return pengguna.id === "skrip-uji" ? null : pengguna.id;
}

export function dataAjukan(pengguna: PenggunaSesi): DataTransisi {
  return {
    statusPersetujuan: "MENUNGGU",
    diajukanOlehId: idPenggunaTersimpan(pengguna),
    diajukanPada: new Date(),
    ditolakOlehId: null,
    ditolakPada: null,
    catatanPenolakan: null,
  };
}
export function dataSetujui(pengguna: PenggunaSesi): DataTransisi {
  return { statusPersetujuan: "DISETUJUI", disetujuiOlehId: idPenggunaTersimpan(pengguna), disetujuiPada: new Date() };
}
export function dataTolak(pengguna: PenggunaSesi, catatan: string): DataTransisi {
  return { statusPersetujuan: "DITOLAK", ditolakOlehId: idPenggunaTersimpan(pengguna), ditolakPada: new Date(), catatanPenolakan: catatan };
}

/**
 * Dokumen yang dibuat TANPA melewati alur persetujuan (pengaturan `wajibPersetujuan` mati, atau jenis
 * dokumen yang belum disambungkan ke alur ini) langsung berstatus DISETUJUI karena jurnalnya memang
 * langsung dicatat. Pembuatnya sekaligus tercatat sebagai penyetuju supaya jejaknya tidak kosong.
 */
/** Isian dokumen baru yang masuk alur persetujuan: status DRAFT dan pembuatnya (temuan tinjau T2 no. 10). */
export function dataDraf(pengguna: PenggunaSesi): { statusPersetujuan: "DRAFT"; dibuatOlehId: string | null } {
  return { statusPersetujuan: "DRAFT", dibuatOlehId: idPenggunaTersimpan(pengguna) };
}

export function dataLangsungDisetujui(pengguna: PenggunaSesi): DataTransisi {
  const waktu = new Date();
  const id = idPenggunaTersimpan(pengguna);
  return { statusPersetujuan: "DISETUJUI", diajukanOlehId: id, diajukanPada: waktu, disetujuiOlehId: id, disetujuiPada: waktu };
}

/**
 * Apakah alur persetujuan sedang dinyalakan (Pengaturan › Perusahaan & Pajak). Bawaan: menyala.
 *
 * Pintu uji: skrip regresi lama (skrip/uji-*.ts) memeriksa "buat dokumen → jurnalnya langsung ada",
 * jadi di dalam skrip uji alur persetujuan MATI kecuali skripnya memintanya dengan UJI_PERSETUJUAN=1
 * (dipakai skrip/uji-persetujuan.ts). Pintu ini hanya terbuka di luar produksi DAN bila
 * UJI_TANPA_SESI=1, sama seperti pintu uji di src/lib/otentikasi.ts.
 */
export async function persetujuanWajib(klien: Klien): Promise<boolean> {
  if (process.env.NODE_ENV !== "production" && process.env.UJI_TANPA_SESI === "1") {
    return process.env.UJI_PERSETUJUAN === "1";
  }
  const p = await klien.pengaturanPerusahaan.findUnique({ where: { id: "default" }, select: { wajibPersetujuan: true } });
  return p?.wajibPersetujuan ?? true;
}

export type AksiPersetujuan = "AJUKAN" | "SETUJUI" | "TOLAK";

export async function catatLogPersetujuan(
  tx: Tx,
  pengguna: PenggunaSesi,
  aksi: AksiPersetujuan,
  label: string,
  nomor: string,
  keterangan: string,
  /** Modul log; null = catatan akuntansi umum (perilaku lama). Dokumen SDM wajib "sdm" supaya nilai gaji tidak terlihat Admin. */
  modul: ModulLog | null = null,
) {
  await tx.logAktivitas.create({
    data: { penggunaId: idPenggunaTersimpan(pengguna), penggunaNama: pengguna.nama, aksi, jenis: label, nomor, keterangan, modul },
  });
}

// ---------- Berkas per jenis dokumen ----------

/**
 * Satu berkas = cara sistem menangani persetujuan sebuah jenis dokumen:
 * membaca statusnya, menulis status barunya, dan mencatat jurnalnya saat disetujui.
 * Penutup (closure) dipakai supaya tiap model tetap bertipe ketat di sisi Prisma.
 */
type Berkas = {
  label: string;
  /** Dasar hak akses: `${kode}.setujui` */
  kode: KodeDokumen;
  jalur: readonly string[];
  /**
   * Mengunci baris dokumen di transaksi transisi dan hapus, SEBELUM statusnya dibaca. Dua transisi serentak atas
   * dokumen yang sama (dua setujui, atau setujui dan tolak), juga setujui dan hapus, jadi berurutan: yang kedua
   * menunggu yang pertama selesai, lalu membaca status terbarunya dan ditolak pastikanTransisi. Tanpa kunci keduanya
   * bisa melihat MENUNGGU dan mencatat dua jurnal (tinjauan P21 butir 1). Buat dengan kunciBaris("<Tabel>").
   * Mode "transisi" (ajukan, setujui, tolak, dan jalur yang mengubah baris anak atau stok dokumen) memakai
   * FOR NO KEY UPDATE: saling menunggu dengan sesamanya, tetapi tidak menghalangi sisipan baris anak yang hanya
   * mengambil FOR KEY SHARE lewat kunci asing (tinjauan perbaikan P21 butir 6). Mode "hapus" memakai FOR UPDATE sejak
   * awal, karena DELETE di transaksi yang sama menaikkan kunci ke FOR UPDATE. Bila hapus hanya memegang NO KEY UPDATE,
   * sisipan anak (penerimaan, retur, pembayaran, pelepasan) yang sudah memegang KEY SHARE lalu menunggu memperbarui
   * induknya membentuk siklus dengan DELETE itu (tinjauan perbaikan P22 butir 1). Wajib ada di setiap berkas.
   */
  kunci: (tx: Tx, id: string, mode?: ModeKunci) => Promise<void>;
  baca: (tx: Tx, id: string) => Promise<DokumenPersetujuan | null>;
  simpan: (tx: Tx, id: string, data: DataTransisi) => Promise<void>;
  /** Mencatat jurnal (dan efek lain yang memang menunggu persetujuan) saat dokumen disetujui. `penyetuju` = pengguna sesi. */
  posting: (tx: Tx, id: string, penyetuju?: PenggunaSesi) => Promise<void>;
  /**
   * false = setujuiDokumen tidak memeriksa tahun buku tanggal dokumen. Hanya untuk berkas yang tidak mencatat jurnal
   * bertanggal dokumen (pengajuan perubahan: tanggalnya waktu pengajuan, dan membuka tahun yang ditutup justru
   * tujuannya). Bawaan: diperiksa.
   */
  periksaTahunBuku?: false;
  /** Opsi transaksi setujui bila posting berat (tutup buku); bawaan batas waktu persetujuan biasa. */
  opsiTransaksi?: { timeout?: number; isolationLevel?: Prisma.TransactionIsolationLevel };
  /** Keterangan log saat disetujui; bawaan "Disetujui, jurnal dicatat". */
  pesanSetujui?: string;
  /** Keterangan tambahan untuk log aktivitas. */
  ringkas?: (tx: Tx, id: string) => Promise<string>;
  /** Modul log aktivitas (lihat catatLogPersetujuan); tidak diisi = catatan tanpa modul. */
  modulLog?: ModulLog;
  /**
   * Penjaga tambahan di luar hak `${kode}.setujui` biasa, dijalankan sebelum posting. Dipakai
   * Peminjaman Barang: kalau pengaju berperan GUDANG, yang boleh menyetujui HANYA Pemilik/Superadmin
   * (Gudang lain tidak boleh, meski secara hak dokumen dia punya "peminjaman.setujui" untuk
   * menyetujui pengajuan Kru/Guest). Lempar Error untuk menolak.
   */
  pastikanBolehSetujui?: (tx: Tx, id: string, pengguna: PenggunaSesi) => Promise<void>;
  /**
   * Penjaga tambahan di luar hak `${kode}.buat` biasa, dijalankan sebelum dokumen diajukan. Dipakai Peminjaman
   * Barang: Kru dan Guest hanya mengajukan peminjaman yang dicatatnya sendiri. Lempar Error untuk menolak.
   */
  pastikanBolehAjukan?: (tx: Tx, id: string, pengguna: PenggunaSesi) => Promise<void>;
  /**
   * Efek tambahan saat dokumen ditolak, di transaksi yang sama dengan perubahan statusnya. Dipakai pengajuan item
   * Katalog Biaya baru: itemnya ditandai DITOLAK supaya tidak menggantung sebagai "menunggu verifikasi".
   */
  setelahTolak?: (tx: Tx, id: string) => Promise<void>;
};

/** Lihat Berkas.kunci. */
export type ModeKunci = "transisi" | "hapus";
const KLAUSA_KUNCI: Record<ModeKunci, Prisma.Sql> = { transisi: Prisma.raw("FOR NO KEY UPDATE"), hapus: Prisma.raw("FOR UPDATE") };

/** Kunci baris dokumen untuk Berkas.kunci. Nama tabel selalu konstanta di BERKAS, bukan isian pengguna. */
function kunciBaris(tabel: string): Berkas["kunci"] {
  const namaTabel = Prisma.raw(`"${tabel}"`);
  return async (tx, id, mode = "transisi") => void (await tx.$queryRaw`SELECT 1 FROM ${namaTabel} WHERE "id" = ${id} ${KLAUSA_KUNCI[mode]}`);
}

export type JenisPersetujuan =
  | "faktur"
  | "fakturPembelian"
  | "dokumenKas"
  | "penyesuaian"
  | "peminjaman"
  | "kerusakan"
  | "aset"
  | "penggajian"
  | "talanganMitra"
  | "pembayaranMitra"
  | "setoranPph21"
  | "alokasiBiaya"
  | "pengajuanPerubahan";

const pilihPersetujuan = { id: true, nomor: true, tanggal: true, statusPersetujuan: true, diajukanOlehId: true, dibuatOlehId: true, perusahaanId: true } as const;

/** Mata uang & kurs dokumen untuk jejak di baris jurnal (buku besar tetap IDR). */
function asliDari(dok: { mataUangId: string | null; kurs: Desimal | number | string }): AsliMataUang | null {
  if (!dok.mataUangId) return null;
  const kurs = D(dok.kurs);
  return kurs.gt(0) ? { mataUangId: dok.mataUangId, kurs } : null;
}

export const BERKAS: Record<JenisPersetujuan, Berkas> = {
  faktur: {
    label: "Faktur Penjualan",
    kode: "faktur",
    jalur: ["/penjualan/faktur", "/penjualan/pesanan", "/buku-besar/jurnal"],
    kunci: kunciBaris("FakturPenjualan"),
    baca: (tx, id) => tx.fakturPenjualan.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.fakturPenjualan.update({ where: { id }, data })),
    posting: async (tx, id) => {
      const f = await tx.fakturPenjualan.findUniqueOrThrow({
        where: { id },
        include: { baris: true, pesanan: { select: { proyekId: true } } },
      });
      // pajak dari pengaturan perusahaan faktur (utama = baris default, seperti sebelumnya)
      const pengaturan = await ambilPengaturanPerusahaan(tx, f.perusahaanId);
      // Nomor cetak faktur dialokasikan saat jurnalnya dicatat (D2 §3.7, §8.2), jadi draf yang ditolak atau dihapus
      // tidak membuat lubang. Tanpa format faktur aktif hasilnya null dan faktur tidak disentuh. Nomor manual dipakai.
      // Nomor hanya ditulis bila faktur belum bernomor (sabuk pengaman di samping kunci baris di setujuiDokumen), supaya
      // nomor yang sudah ada tidak pernah tertimpa.
      if (!f.nomorCetak) {
        const nomorCetak = await alokasiNomorCetak(tx, { perusahaanId: f.perusahaanId, jenis: "faktur", tanggal: f.tanggal });
        if (nomorCetak) {
          const { count } = await simpanNomorCetak(nomorCetak, () => tx.fakturPenjualan.updateMany({ where: { id, nomorCetak: null }, data: { nomorCetak } }));
          if (count !== 1) throw new Error(`Faktur Penjualan ${f.nomor} sudah diproses orang lain. Muat ulang halaman lalu periksa statusnya`);
        }
      }
      // Konsumsi "Barang Terkirim Belum Ditagih" sudah dihitung & disimpan saat draf dibuat
      const konsumsiTransit: KonsumsiTransit[] = f.baris
        .filter((b) => D(b.nilaiTransit).gt(0))
        .map((b) => ({ barangId: b.barangId, nilai: D(b.nilaiTransit) }));
      const jurnal = await catatJurnalFakturPenjualan(
        tx,
        f,
        // frekuensi mode event ikut nilai pendapatan (nilaiBaris); baris lama berfrekuensi 1
        f.baris.map((b) => ({ barangId: b.barangId, jumlah: D(b.jumlah), harga: D(b.harga), frekuensi: D(b.frekuensi) })),
        pengaturan.akunPpnKeluaranId,
        konsumsiTransit,
        { tanggal: f.tanggal, proyekId: f.pesanan?.proyekId ?? null, asli: asliDari(f) },
      );
      if (jurnal) await tx.fakturPenjualan.update({ where: { id }, data: { jurnalId: jurnal.id } });
    },
    ringkas: async (tx, id) => {
      const f = await tx.fakturPenjualan.findUniqueOrThrow({ where: { id }, include: { pelanggan: { select: { nama: true } } } });
      return `${f.pelanggan.nama}, total ${format(f.total)}`;
    },
  },

  fakturPembelian: {
    label: "Faktur Pembelian",
    kode: "faktur-pembelian",
    jalur: ["/pembelian/faktur", "/pembelian/pesanan", "/buku-besar/jurnal"],
    kunci: kunciBaris("FakturPembelian"),
    baca: (tx, id) => tx.fakturPembelian.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.fakturPembelian.update({ where: { id }, data })),
    posting: async (tx, id) => {
      const f = await tx.fakturPembelian.findUniqueOrThrow({
        where: { id },
        include: { baris: true, pesanan: { include: { baris: true } } },
      });
      const pengaturan = await ambilPengaturanPerusahaan(tx, f.perusahaanId);
      const hargaPesanan = new Map((f.pesanan?.baris ?? []).map((ol) => [ol.barangId, D(ol.harga)]));
      const jurnal = await catatJurnalFakturPembelian(
        tx,
        f,
        f.baris.map((b) => ({ barangId: b.barangId, jumlah: D(b.jumlah), harga: D(b.harga) })),
        hargaPesanan,
        pengaturan.akunPpnMasukanId,
        { tanggal: f.tanggal, proyekId: f.pesanan?.proyekId ?? null, asli: asliDari(f) },
      );
      if (jurnal) await tx.fakturPembelian.update({ where: { id }, data: { jurnalId: jurnal.id } });
    },
    ringkas: async (tx, id) => {
      const f = await tx.fakturPembelian.findUniqueOrThrow({ where: { id }, include: { pemasok: { select: { nama: true } } } });
      return `${f.pemasok.nama}, total ${format(f.total)}`;
    },
  },

  dokumenKas: {
    label: "Kas Masuk / Kas Keluar",
    // Hak diperiksa per jenis (kas-masuk / kas-keluar) di hakSetujui(); nilai ini hanya cadangan
    kode: "kas-keluar",
    jalur: ["/kas-bank/masuk", "/kas-bank/keluar", "/buku-besar/jurnal"],
    kunci: kunciBaris("DokumenKas"),
    baca: (tx, id) => tx.dokumenKas.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.dokumenKas.update({ where: { id }, data })),
    posting: async (tx, id) => {
      const d = await tx.dokumenKas.findUniqueOrThrow({ where: { id }, include: { akunKas: { select: { kode: true } }, rincianProyek: { orderBy: { urutan: "asc" } } } });
      const jumlah = D(d.jumlah);
      const NOL = D(0);
      const ket = d.keterangan || (d.jenis === "MASUK" ? "Kas Masuk" : "Kas Keluar");
      // Kas Keluar berincian proyek (tahap 3): satu baris akun lawan per rincian dengan proyeknya, satu baris kas tanpa
      // proyek supaya tetap cocok dengan satu mutasi bank di rekonsiliasi
      const baris =
        d.rincianProyek.length > 0
          ? [
              ...d.rincianProyek.map((r) => ({ akunId: d.akunLawanId, debit: D(r.jumlah), kredit: NOL, keterangan: r.keterangan || ket, proyekId: r.proyekId })),
              { akunId: d.akunKasId, debit: NOL, kredit: jumlah, keterangan: ket, proyekId: null },
            ]
          : d.jenis === "MASUK"
          ? [
              { akunId: d.akunKasId, debit: jumlah, kredit: NOL, keterangan: ket },
              { akunId: d.akunLawanId, debit: NOL, kredit: jumlah, keterangan: ket },
            ]
          : [
              { akunId: d.akunLawanId, debit: jumlah, kredit: NOL, keterangan: ket },
              { akunId: d.akunKasId, debit: NOL, kredit: jumlah, keterangan: ket },
            ];
      const jurnal = await catatJurnal(tx, d.jenis === "MASUK" ? "KM" : "KK", ket, d.jenis === "MASUK" ? "KAS_MASUK" : "KAS_KELUAR", baris, {
        tanggal: d.tanggal,
        proyekId: d.proyekId,
        perusahaanId: d.perusahaanId,
      });
      if (jurnal) await tx.dokumenKas.update({ where: { id }, data: { jurnalId: jurnal.id } });
    },
    ringkas: async (tx, id) => {
      const d = await tx.dokumenKas.findUniqueOrThrow({ where: { id }, include: { akunKas: true, akunLawan: true, _count: { select: { rincianProyek: true } } } });
      const bagi = d._count.rincianProyek > 0 ? `, dibagi ke ${d._count.rincianProyek} rincian proyek` : "";
      return `${d.jenis === "MASUK" ? "Kas masuk" : "Kas keluar"} ${format(d.jumlah)}, ${d.akunKas.kode} ${d.akunKas.nama} ↔ ${d.akunLawan.kode} ${d.akunLawan.nama}${bagi}`;
    },
  },

  penyesuaian: {
    label: "Penyesuaian Stok",
    kode: "penyesuaian",
    jalur: ["/persediaan/penyesuaian", "/persediaan", "/buku-besar/jurnal"],
    kunci: kunciBaris("PenyesuaianPersediaan"),
    baca: (tx, id) => tx.penyesuaianPersediaan.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.penyesuaianPersediaan.update({ where: { id }, data })),
    /**
     * Penyesuaian stok adalah satu-satunya jenis yang MUTASI FISIKNYA juga ditahan sampai disetujui:
     * kalau stok sudah dipindah saat draf, jumlah barang di gudang dan saldo akun Persediaan akan
     * berbeda selama dokumen menunggu. Karena jumlahSebelum adalah potret saat draf dibuat, saat
     * disetujui dicek ulang; kalau stok sudah berubah, dokumen harus ditolak lalu dibuat ulang.
     */
    posting: async (tx, id) => {
      const p = await tx.penyesuaianPersediaan.findUniqueOrThrow({
        where: { id },
        include: { baris: { include: { barang: { select: { kode: true, nama: true } } } }, perusahaan: { select: { nama: true, aktif: true } } },
      });
      // sama dengan pastikanPerusahaanAktif (tinjauan P15 butir 10A): draf yang dibuat sebelum perusahaannya
      // diarsipkan tidak boleh mengubah stok dan buku perusahaan arsip saat disetujui
      if (!p.perusahaan.aktif) throw new Error(`Perusahaan ${p.perusahaan.nama} sudah diarsipkan; aktifkan dulu`);
      // Baris stok dikunci FOR UPDATE lewat kunciStokUrut sebelum dibandingkan, supaya mutasi stok lain (SJ, terima
      // barang, penyesuaian lain) tidak bisa masuk di antara pemeriksaan dan penulisan nilai absolut di bawah (tinjauan
      // perbaikan P21 butir 2). Baris stok yang belum ada untuk barang yang berubah dibuat nol oleh kunciStokUrut pada
      // urutan kunci yang sama dengan semua jalur stok berbaris banyak (tinjauan P22b T2).
      await kunciStokUrut(tx, p.baris.map((b) => ({ barangId: b.barangId, gudangId: p.gudangId, buatKosong: !D(b.jumlahSesudah).equals(D(b.jumlahSebelum)) })));
      // pemeriksaan dan penulisan tetap urut barangId seperti sebelumnya (pesan galat baris pertama yang berubah sama)
      for (const b of [...p.baris].sort((x, y) => bandingId(x.barangId, y.barangId))) {
        const stok = await tx.stokBarang.findUnique({ where: { barangId_gudangId: { barangId: b.barangId, gudangId: p.gudangId } } });
        const sekarang = D(stok?.jumlah ?? 0);
        if (!sekarang.equals(D(b.jumlahSebelum))) {
          throw new Error(
            `Stok ${b.barang.kode} - ${b.barang.nama} sudah berubah sejak ${p.nomor} diajukan (saat itu ${format(b.jumlahSebelum)}, sekarang ${format(sekarang)}). Tolak dokumen ini lalu buat penyesuaian baru`,
          );
        }
        const selisih = D(b.jumlahSesudah).minus(b.jumlahSebelum);
        if (selisih.isZero()) continue;
        await tx.stokBarang.upsert({
          where: { barangId_gudangId: { barangId: b.barangId, gudangId: p.gudangId } },
          create: { barangId: b.barangId, gudangId: p.gudangId, jumlah: D(b.jumlahSesudah) },
          update: { jumlah: D(b.jumlahSesudah) },
        });
        if (selisih.gt(0)) await perbaruiHargaRata(tx, b.barangId, selisih, D(b.hargaSatuan), true);
      }
      const jurnal = await catatJurnalPenyesuaianPersediaan(
        tx,
        p,
        p.baris.map((b) => ({ barangId: b.barangId, selisih: D(b.jumlahSesudah).minus(b.jumlahSebelum), hargaSatuan: D(b.hargaSatuan) })),
        { tanggal: p.tanggal },
      );
      if (jurnal) await tx.penyesuaianPersediaan.update({ where: { id }, data: { jurnalId: jurnal.id } });
    },
    ringkas: async (tx, id) => {
      const p = await tx.penyesuaianPersediaan.findUniqueOrThrow({ where: { id }, include: { baris: true, gudang: { select: { nama: true } } } });
      return `${p.baris.length} baris di gudang ${p.gudang.nama}`;
    },
  },

  peminjaman: {
    label: "Peminjaman Barang",
    kode: "peminjaman",
    jalur: ["/persediaan/peminjaman", "/persediaan"],
    kunci: kunciBaris("PeminjamanBarang"),
    baca: async (tx, id) => {
      const p = await tx.peminjamanBarang.findUnique({
        where: { id },
        select: { id: true, nomor: true, waktuKeluar: true, statusPersetujuan: true, diajukanOlehId: true, dibuatOlehId: true, perusahaanId: true },
      });
      return p ? { id: p.id, nomor: p.nomor, tanggal: p.waktuKeluar, statusPersetujuan: p.statusPersetujuan, diajukanOlehId: p.diajukanOlehId, dibuatOlehId: p.dibuatOlehId, perusahaanId: p.perusahaanId } : null;
    },
    simpan: async (tx, id, data) => void (await tx.peminjamanBarang.update({ where: { id }, data })),
    /**
     * Peminjaman tidak mengurangi StokBarang (KEBIJAKAN-AKUNTANSI 8c): barangnya tetap milik perusahaan dan tetap
     * dinilai di akun Persediaan, yang berubah hanya tempatnya. Saat disetujui hanya diperiksa bahwa barang yang
     * tersedia di gudang (stok dikurangi yang sedang dipinjam dokumen lain) cukup. Baris stok dikunci lebih dulu,
     * jadi dua persetujuan untuk barang yang sama berjalan bergiliran dan yang kedua melihat yang pertama. Kalau tidak
     * cukup, seluruh transaksi (termasuk perubahan status) dibatalkan dan dokumen tetap MENUNGGU. Tidak ada jurnal.
     */
    posting: async (tx, id) => {
      const p = await tx.peminjamanBarang.findUniqueOrThrow({ where: { id }, include: { baris: true, perusahaan: { select: { nama: true, aktif: true } } } });
      // sama dengan penyesuaian (tinjauan P17 butir 2): perusahaan arsip tidak boleh mengeluarkan barang
      if (!p.perusahaan.aktif) throw new Error(`Perusahaan ${p.perusahaan.nama} sudah diarsipkan; aktifkan dulu`);
      const label = await labelBarang(tx, p.baris.map((b) => b.barangId));
      await kunciStokUrut(tx, p.baris.map((b) => ({ barangId: b.barangId, gudangId: p.gudangId })));
      for (const b of p.baris) {
        await pastikanStokTersedia(tx, b.barangId, p.gudangId, D(b.jumlah), label.get(b.barangId) ?? b.barangId, p.id);
      }
    },
    ringkas: async (tx, id) => {
      const p = await tx.peminjamanBarang.findUniqueOrThrow({ where: { id }, include: { baris: true, gudang: { select: { nama: true } } } });
      return `${p.namaPengambil}, ${p.baris.length} barang di ${p.gudang.nama}`;
    },
    // Kru dan Guest hanya mengajukan peminjaman yang dicatatnya sendiri (src/lib/peminjaman.ts). Pesannya sama dengan
    // dokumen yang tidak ada di ajukanDokumen.
    pastikanBolehAjukan: async (tx, id, pengguna) => {
      const p = await tx.peminjamanBarang.findUnique({ where: { id }, select: { dicatatOlehId: true } });
      if (p) pastikanPeminjamanSendiri(pengguna, p, "Peminjaman Barang tidak ditemukan (mungkin sudah dihapus)");
    },
    // Kalau Gudang sendiri yang mengajukan (mau pinjam barang keluar), sesama Gudang tidak boleh
    // menyetujui -- harus Pemilik/Superadmin. Kru/Guest tetap bisa disetujui Gudang seperti biasa.
    pastikanBolehSetujui: async (tx, id, pengguna) => {
      if (peranTertinggi(pengguna.peran)) return;
      const p = await tx.peminjamanBarang.findUnique({ where: { id }, select: { diajukanOleh: { select: { peran: true } } } });
      if (p?.diajukanOleh?.peran === "GUDANG") {
        throw new Error("Peminjaman yang diajukan Gudang hanya boleh disetujui Pemilik atau Superadmin");
      }
    },
  },

  kerusakan: {
    label: "Laporan Kerusakan Barang",
    kode: "kerusakan",
    jalur: ["/persediaan/kerusakan", "/persediaan"],
    kunci: kunciBaris("LaporanKerusakanBarang"),
    baca: async (tx, id) => {
      const k = await tx.laporanKerusakanBarang.findUnique({
        where: { id },
        select: { id: true, nomor: true, waktuLapor: true, statusPersetujuan: true, diajukanOlehId: true, dibuatOlehId: true, perusahaanId: true },
      });
      return k ? { id: k.id, nomor: k.nomor, tanggal: k.waktuLapor, statusPersetujuan: k.statusPersetujuan, diajukanOlehId: k.diajukanOlehId, dibuatOlehId: k.dibuatOlehId, perusahaanId: k.perusahaanId } : null;
    },
    simpan: async (tx, id, data) => void (await tx.laporanKerusakanBarang.update({ where: { id }, data })),
    /**
     * Sama seperti peminjaman: stok baru dikurangi di sini, di dalam transaksi yang sama dengan
     * perubahan status. TIDAK ADA alur "kembali": begitu disetujui, barang dianggap rusak permanen.
     * Kalau stok sudah tidak cukup (mis. sudah dipakai/dipinjamkan duluan), kurangiStok melempar galat
     * dan seluruh transaksi (termasuk perubahan status) dibatalkan. Tidak ada jurnal.
     */
    posting: async (tx, id) => {
      const k = await tx.laporanKerusakanBarang.findUniqueOrThrow({ where: { id }, include: { baris: true, perusahaan: { select: { nama: true, aktif: true } } } });
      if (!k.perusahaan.aktif) throw new Error(`Perusahaan ${k.perusahaan.nama} sudah diarsipkan; aktifkan dulu`);
      const label = await labelBarang(tx, k.baris.map((b) => b.barangId));
      await kunciStokUrut(tx, k.baris.map((b) => ({ barangId: b.barangId, gudangId: k.gudangId })));
      for (const b of k.baris) {
        await kurangiStok(tx, b.barangId, k.gudangId, D(b.jumlah), label.get(b.barangId) ?? b.barangId);
      }
    },
    ringkas: async (tx, id) => {
      const k = await tx.laporanKerusakanBarang.findUniqueOrThrow({ where: { id }, include: { baris: true, gudang: { select: { nama: true } } } });
      return `${k.namaPelapor}, ${k.baris.length} barang di ${k.gudang.nama}`;
    },
  },

  aset: {
    label: "Aset Tetap",
    kode: "aset",
    jalur: ["/aset-tetap", "/buku-besar/jurnal"],
    kunci: kunciBaris("AsetTetap"),
    baca: async (tx, id) => {
      const a = await tx.asetTetap.findUnique({
        where: { id },
        select: { id: true, kode: true, tanggalPerolehan: true, statusPersetujuan: true, diajukanOlehId: true, dibuatOlehId: true, perusahaanId: true },
      });
      return a ? { id: a.id, nomor: a.kode, tanggal: a.tanggalPerolehan, statusPersetujuan: a.statusPersetujuan, diajukanOlehId: a.diajukanOlehId, dibuatOlehId: a.dibuatOlehId, perusahaanId: a.perusahaanId } : null;
    },
    simpan: async (tx, id, data) => void (await tx.asetTetap.update({ where: { id }, data })),
    posting: async (tx, id) => {
      const a = await tx.asetTetap.findUniqueOrThrow({ where: { id } });
      // Akun pembayaran kosong = aset sudah tercatat di buku besar, perolehannya tidak dijurnal lagi
      if (!a.akunPembayaranId) return;
      const jurnal = await catatJurnalPerolehanAset(
        tx,
        { kode: a.kode, nama: a.nama, hargaPerolehan: D(a.hargaPerolehan), akunAsetId: a.akunAsetId, akunPembayaranId: a.akunPembayaranId, perusahaanId: a.perusahaanId },
        { tanggal: a.tanggalPerolehan },
      );
      if (jurnal) await tx.asetTetap.update({ where: { id }, data: { jurnalPerolehanId: jurnal.id } });
    },
    ringkas: async (tx, id) => {
      const a = await tx.asetTetap.findUniqueOrThrow({ where: { id } });
      return `${a.nama}, harga perolehan ${format(a.hargaPerolehan)}, umur ${a.umurBulan} bulan`;
    },
  },

  penggajian: {
    label: "Penggajian",
    kode: "penggajian",
    modulLog: "sdm",
    jalur: ["/sdm/penggajian", "/buku-besar/jurnal"],
    kunci: kunciBaris("Penggajian"),
    baca: (tx, id) => tx.penggajian.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.penggajian.update({ where: { id }, data })),
    posting: async (tx, id) => {
      // gaji bulanan langsung dibayar dari kas di jurnal ini: rekening yang berubah wajib diverifikasi (T2 no. 4)
      const g = await tx.penggajian.findUniqueOrThrow({ where: { id }, select: { jenis: true, bulan: true, baris: { select: { karyawanId: true } } } });
      if (g.jenis === "GAJI_BULANAN") await pastikanRekeningTerverifikasi(tx, g.baris.map((b) => b.karyawanId), `Persetujuan gaji ${g.bulan}`);
      await catatJurnalPenggajian(tx, id);
    },
    ringkas: async (tx, id) => {
      const g = await tx.penggajian.findUniqueOrThrow({ where: { id }, include: { baris: true } });
      // bulan, bukan periode: periode perusahaan selain utama berisi kunci internal YYYY-MM@id (utama identik)
      return ringkasanPenggajian({ ...g, periode: g.bulan, totalGajiPokok: D(g.totalGajiPokok), totalTunjangan: D(g.totalTunjangan), totalPotongan: D(g.totalPotongan), totalDibayar: D(g.totalDibayar) });
    },
  },
  // D5 §4.5: dokumen mitra proyek. Halaman dokumennya dibuat paket Keuangan Proyek; jalur di sini hanya untuk
  // revalidatePath (tautan notifikasi hasil persetujuan tidak memakai jalur[0], lihat notifikasiPersetujuan.ts).
  talanganMitra: {
    label: "Talangan Mitra",
    kode: "talangan-mitra",
    jalur: ["/proyek", "/proyek/keuangan", "/buku-besar/jurnal"],
    kunci: kunciBaris("TalanganMitra"),
    baca: (tx, id) => tx.talanganMitra.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.talanganMitra.update({ where: { id }, data })),
    posting: (tx, id) => postingTalanganMitra(tx, id),
    ringkas: async (tx, id) => {
      const d = await tx.talanganMitra.findUniqueOrThrow({ where: { id }, include: { mitra: { select: { nama: true } }, proyek: { select: { kode: true } } } });
      return `${d.mitra.nama}, ${format(d.jumlah)}, proyek ${d.proyek.kode}`;
    },
  },

  pembayaranMitra: {
    label: "Pembayaran ke Mitra",
    kode: "pembayaran-mitra",
    jalur: ["/proyek", "/proyek/keuangan", "/buku-besar/jurnal"],
    kunci: kunciBaris("PembayaranMitra"),
    baca: (tx, id) => tx.pembayaranMitra.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.pembayaranMitra.update({ where: { id }, data })),
    posting: (tx, id) => postingPembayaranMitra(tx, id),
    ringkas: async (tx, id) => {
      const d = await tx.pembayaranMitra.findUniqueOrThrow({ where: { id }, include: { mitra: { select: { nama: true } }, proyek: { select: { kode: true } } } });
      return `${d.jenis === "MODAL" ? "Pengembalian modal" : "Bagi laba"}, ${d.mitra.nama}, ${format(d.jumlah)}, proyek ${d.proyek.kode}`;
    },
  },

  // Setoran PPh 21 per masa (keputusan user sesudah tahap 2 no. 4); hak memakai hak Penggajian
  setoranPph21: {
    label: "Setoran PPh 21",
    kode: "penggajian",
    modulLog: "sdm",
    jalur: ["/sdm/setoran-pph21", "/sdm/penggajian", "/buku-besar/jurnal"],
    kunci: kunciBaris("SetoranPph21"),
    baca: (tx, id) => tx.setoranPph21.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.setoranPph21.update({ where: { id }, data })),
    posting: (tx, id) => postingSetoranPph21(tx, id),
    ringkas: async (tx, id) => {
      const d = await tx.setoranPph21.findUniqueOrThrow({ where: { id } });
      return `masa ${d.masaPajak}, ${format(d.jumlah)}${d.ntpn ? `, NTPN ${d.ntpn}` : ""}`;
    },
  },

  // Alokasi Biaya Proyek (tahap 3): hak memakai hak Jurnal Umum
  alokasiBiaya: {
    label: "Alokasi Biaya Proyek",
    kode: "jurnal",
    jalur: ["/buku-besar/alokasi-proyek", "/buku-besar/jurnal", "/proyek", "/proyek/keuangan"],
    kunci: kunciBaris("AlokasiBiayaProyek"),
    baca: (tx, id) => tx.alokasiBiayaProyek.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.alokasiBiayaProyek.update({ where: { id }, data })),
    posting: (tx, id) => postingAlokasiBiayaProyek(tx, id),
    ringkas: async (tx, id) => {
      const d = await tx.alokasiBiayaProyek.findUniqueOrThrow({ where: { id }, include: { akunBeban: { select: { kode: true } }, _count: { select: { baris: true } } } });
      return `akun ${d.akunBeban.kode}, ${format(d.jumlah)} ke ${d._count.baris} proyek`;
    },
  },

  // Harga Minimum, tutup/buka tahun buku, serta harga dan item baru Katalog Biaya oleh selain Pemilik/Superadmin
  // (src/lib/pengajuanPerubahan.ts). Lahir MENUNGGU dari formulir asalnya (src/lib/ajukanPerubahan.ts); yang ditolak
  // tidak diajukan ulang dari sini.
  pengajuanPerubahan: {
    label: LABEL_PENGAJUAN_PERUBAHAN,
    kode: "perubahan-owner",
    jalur: ["/persetujuan", "/data-induk/barang", "/data-induk/katalog-biaya", "/buku-besar/tutup-buku", "/buku-besar/jurnal", "/penjualan/penawaran", "/penjualan/pesanan"],
    kunci: kunciBaris("PengajuanPerubahan"),
    baca: (tx, id) => tx.pengajuanPerubahan.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.pengajuanPerubahan.update({ where: { id }, data })),
    posting: (tx, id, penyetuju) => {
      if (!penyetuju) throw new Error("Pengajuan ke Pemilik hanya diterapkan lewat persetujuan");
      return terapkanPengajuanPerubahan(tx, id, penyetuju);
    },
    ringkas: (tx, id) => ringkasPengajuanPerubahan(tx, id),
    periksaTahunBuku: false,
    opsiTransaksi: OPSI_TRANSAKSI_TUTUP_BUKU,
    pesanSetujui: "Disetujui Pemilik, perubahan diterapkan",
    pastikanBolehSetujui: (tx, id, pengguna) => pastikanPenyetujuPengajuan(tx, id, pengguna),
    pastikanBolehAjukan: async () => {
      throw new Error("Pengajuan ke Pemilik yang ditolak sudah selesai. Ajukan perubahan baru dari formulir asalnya (Data Induk Barang, Tutup Buku, atau Katalog Biaya)");
    },
    setelahTolak: (tx, id) => tolakPengajuanPerubahan(tx, id),
  },
};

/** Hak "buat" yang dibutuhkan untuk mengajukan dokumen (yang mengajukan = pembuatnya). */
export async function hakAjukan(jenis: JenisPersetujuan, klien: Klien, id: string): Promise<Hak> {
  return `${await kodeDokumen(jenis, klien, id)}.buat` as Hak;
}
/** Hak "setujui" yang dibutuhkan untuk menyetujui/menolak dokumen. */
export async function hakSetujui(jenis: JenisPersetujuan, klien: Klien, id: string): Promise<Hak> {
  return `${await kodeDokumen(jenis, klien, id)}.setujui` as Hak;
}

/** Kas Masuk dan Kas Keluar berbagi satu model, haknya tetap dipisah per jenis. */
async function kodeDokumen(jenis: JenisPersetujuan, klien: Klien, id: string): Promise<KodeDokumen> {
  if (jenis !== "dokumenKas") return BERKAS[jenis].kode;
  const d = await klien.dokumenKas.findUnique({ where: { id }, select: { jenis: true } });
  return d?.jenis === "MASUK" ? "kas-masuk" : "kas-keluar";
}
