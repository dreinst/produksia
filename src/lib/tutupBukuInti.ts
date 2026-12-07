import { Prisma, type PrismaClient } from "@/prisma-klien/client";
import { nomorDokumenBerikutnya } from "@/lib/penomoran";
import { format, jumlahkan, D, type Desimal } from "@/lib/uang";
import { pastikanAkunMilik, pastikanAkunRinci } from "@/lib/baganAkun";
import { PERUSAHAAN_UTAMA } from "@/lib/perusahaan";
import { akhirTahun, barisJurnalPenutup, kunciTahunBuku, ringkasanPenutupan, ringkasanPenutupanPerPerusahaan } from "@/lib/tutupBuku";

/*
 * Inti tutup buku dan buka kembali tahun buku, tanpa sesi dan tanpa "use server". Dipakai dua jalur:
 * aksi langsung Pemilik/Superadmin (src/lib/aksi/tutupBuku.ts) dan persetujuan pengajuan dari peran lain
 * (BERKAS.pengajuanPerubahan di src/lib/persetujuan.ts lewat src/lib/pengajuanPerubahan.ts). Keduanya menjalankan
 * fungsi yang sama di transaksi masing-masing dengan OPSI_TRANSAKSI_TUTUP_BUKU, jadi hasil jurnal dan kuncinya sama.
 */

type Klien = PrismaClient | Prisma.TransactionClient;
type Tx = Prisma.TransactionClient;

/** Tutup buku membaca saldo semua perusahaan di satu transaksi; batas bawaan Prisma 5 detik bisa terlewati. */
const BATAS_WAKTU = 60_000;
/**
 * Opsi transaksi tutup buku dan buka kembali. Batas waktu yang sama karena buka kembali bisa menunggu tutup buku yang
 * sedang berjalan (tinjauan P14 R1). Isolasi READ COMMITTED ditulis eksplisit karena pola "kunci dulu, baru baca" di
 * kunciTahunBuku salah di REPEATABLE READ (tinjauan P14 R3).
 */
export const OPSI_TRANSAKSI_TUTUP_BUKU = { timeout: BATAS_WAKTU, isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted };

/** Pelaku tutup atau buka buku: yang menjalankan dan kolom persetujuan TutupBuku. */
export type PelakuTutupBuku = {
  /** id pengguna tersimpan (null untuk pengguna semu skrip uji) */
  id: string | null;
  nama: string;
  diajukanOlehId: string | null;
  diajukanPada: Date;
  /** Tambahan keterangan log, mis. "atas pengajuan AJU-2026-0001 dari Admin" */
  catatanLog?: string;
};

/**
 * Pemeriksaan sebelum menutup tahun (dipanggil sebelum transaksi dan diulang saat pengajuan disetujui): tahun sudah
 * berjalan, belum ditutup, dan akun Laba Ditahan sudah dipetakan. Mengembalikan akun Laba Ditahan.
 */
export async function periksaSiapTutup(klien: Klien, tahun: number): Promise<{ id: string; kode: string; nama: string }> {
  if (tahun > new Date().getFullYear()) throw new Error(`Tahun ${tahun} belum berjalan; tutup buku hanya untuk tahun yang sudah/sedang berjalan`);
  if (await klien.tutupBuku.findUnique({ where: { tahun }, select: { id: true } })) throw new Error(`Tahun buku ${tahun} sudah ditutup`);
  const pemetaan = await klien.pemetaanAkun.findUnique({ where: { id: "default" }, include: { labaDitahan: { select: { id: true, kode: true, nama: true } } } });
  if (!pemetaan?.labaDitahanId || !pemetaan.labaDitahan) throw new Error("Pemetaan akun 'Laba Ditahan' belum diatur (Pengaturan > Pemetaan Akun)");
  await pastikanAkunRinci(klien, [pemetaan.labaDitahanId]);
  return pemetaan.labaDitahan;
}

/** Pemeriksaan sebelum membuka kembali tahun: tahun itu memang sedang ditutup. */
export async function periksaSiapBuka(klien: Klien, tahun: number): Promise<void> {
  if (!(await klien.tutupBuku.findUnique({ where: { tahun }, select: { id: true } }))) throw new Error(`Tahun buku ${tahun} tidak dalam keadaan ditutup`);
}

const keteranganLog = (dasar: string, pelaku: PelakuTutupBuku) => (pelaku.catatanLog ? `${dasar}; ${pelaku.catatanLog}` : dasar);

/**
 * Menutup tahun buku untuk SEMUA perusahaan sekaligus (D1 §4.3, K4): untuk setiap perusahaan yang punya saldo
 * pendapatan/beban, akun-akun itu dinolkan ke Laba Ditahan lewat satu jurnal JU-TUTUP milik perusahaan itu bertanggal
 * 31 Desember. Satu baris TutupBuku (kunci tahun global, labaBersih = Σ semua perusahaan, jurnalId = JU-TUTUP utama)
 * dan satu baris TutupBukuPerusahaan per jurnal. Bila satu perusahaan gagal, tidak ada yang ditutup.
 * Bila tahun yang ditutup adalah tahun buku aktif, tahun buku maju satu tahun. Wajib di transaksi
 * OPSI_TRANSAKSI_TUTUP_BUKU.
 */
export async function tutupTahunDalamTransaksi(tx: Tx, tahun: number, labaDitahan: { id: string; kode: string; nama: string }, pelaku: PelakuTutupBuku): Promise<void> {
  // Kunci eksklusif tahun (tinjauan P12 R3): menunggu transaksi jurnal tahun ini yang sedang berjalan, lalu memeriksa
  // ulang di dalam transaksi supaya klik ganda berakhir dengan pesan "sudah ditutup", bukan galat unik.
  await kunciTahunBuku(tx, tahun, true);
  if (await tx.tutupBuku.findUnique({ where: { tahun }, select: { id: true } })) throw new Error(`Tahun buku ${tahun} sudah ditutup`);
  let labaTotal: Desimal = D(0);
  let jumlahAkun = 0;
  let jurnalUtamaId: string | null = null;
  const rincian: { perusahaanId: string; labaBersih: Desimal; jurnalId: string }[] = [];
  for (const { perusahaan: p, ringkasan } of await ringkasanPenutupanPerPerusahaan(tx, tahun)) {
    const baris = barisJurnalPenutup(ringkasan, labaDitahan.id);
    labaTotal = labaTotal.plus(ringkasan.labaBersih);
    jumlahAkun += ringkasan.pendapatan.length + ringkasan.beban.length;
    if (baris.length === 0) continue; // perusahaan tanpa saldo pendapatan/beban: tanpa jurnal penutup
    const utama = p.id === PERUSAHAAN_UTAMA;
    try {
      await pastikanAkunRinci(tx, baris.map((b) => b.akunId));
      // jurnal penutup dibuat langsung (bukan catatJurnal), jadi kepemilikan akun diperiksa sendiri (kontrak P11)
      await pastikanAkunMilik(tx, baris.map((b) => b.akunId), p.id);
    } catch (e) {
      // pesan utama sama dengan sebelumnya; perusahaan lain disebut supaya pemilik tahu buku mana yang bermasalah
      throw utama ? e : new Error(`Tutup buku ${p.kode} ${p.nama}: ${(e as Error).message}`);
    }
    if (!jumlahkan(baris.map((b) => b.debit)).equals(jumlahkan(baris.map((b) => b.kredit)))) {
      throw new Error(`Jurnal penutup ${p.kode} tidak seimbang. Laporkan ke pengembang`);
    }
    const nomor = await nomorDokumenBerikutnya(tx.jurnal, "JU-TUTUP");
    const jurnal = await tx.jurnal.create({
      data: {
        nomor,
        tanggal: akhirTahun(tahun),
        keterangan: `Jurnal penutup tahun buku ${tahun}${utama ? "" : ` ${p.kode}`} (laba bersih ${format(ringkasan.labaBersih)})`,
        sumber: "PENUTUP",
        perusahaanId: p.id,
        baris: { create: baris },
      },
    });
    if (utama) jurnalUtamaId = jurnal.id;
    rincian.push({ perusahaanId: p.id, labaBersih: ringkasan.labaBersih, jurnalId: jurnal.id });
  }
  // Pengaman: setiap jurnal milik tepat satu perusahaan, jadi Σ per perusahaan harus sama dengan gabungan
  const gabungan = await ringkasanPenutupan(tx, tahun);
  if (!gabungan.labaBersih.equals(labaTotal)) throw new Error("Laba per perusahaan tidak sama dengan laba gabungan. Laporkan ke pengembang");
  // Langsung DISETUJUI: oleh Pemilik/Superadmin sendiri, atau oleh Pemilik yang menyetujui pengajuan peran lain
  const sekarang = new Date();
  await tx.tutupBuku.create({
    data: {
      tahun,
      labaBersih: labaTotal,
      penggunaNama: pelaku.nama,
      jurnalId: jurnalUtamaId,
      statusPersetujuan: "DISETUJUI",
      diajukanOlehId: pelaku.diajukanOlehId,
      diajukanPada: pelaku.diajukanPada,
      disetujuiOlehId: pelaku.id,
      disetujuiPada: sekarang,
      rincianPerusahaan: { create: rincian },
    },
  });

  // Tahun buku aktif ikut maju bila yang ditutup adalah tahun yang sedang dibuka
  const pengaturan = await tx.pengaturanPerusahaan.findUnique({ where: { id: "default" } });
  const tahunAktif = pengaturan?.tahunBuku ?? new Date().getFullYear();
  if (tahunAktif === tahun) {
    await tx.pengaturanPerusahaan.upsert({ where: { id: "default" }, create: { id: "default", tahunBuku: tahun + 1 }, update: { tahunBuku: tahun + 1 } });
  }
  await tx.logAktivitas.create({
    data: {
      penggunaId: pelaku.id,
      penggunaNama: pelaku.nama,
      aksi: "TUTUP",
      jenis: "Tutup Buku",
      nomor: `TAHUN ${tahun}`,
      keterangan: keteranganLog(`Laba bersih ${format(labaTotal)} dipindahkan ke ${labaDitahan.kode} ${labaDitahan.nama}; ${jumlahAkun} akun dinolkan; ${rincian.length} perusahaan`, pelaku),
    },
  });
}

/**
 * Membuka kembali tahun yang sudah ditutup: semua jurnal penutup tahun itu (satu per perusahaan) dihapus, transaksi
 * tahun itu bisa dicatat lagi. Tutup buku lama tanpa baris rincian tetap terbuka lewat TutupBuku.jurnalId. Wajib di
 * transaksi OPSI_TRANSAKSI_TUTUP_BUKU.
 */
export async function bukaKembaliTahunDalamTransaksi(tx: Tx, tahun: number, pelaku: PelakuTutupBuku): Promise<void> {
  // Kunci yang sama dengan tutup; dibaca ulang di dalam transaksi supaya klik ganda memberi pesan yang sama
  await kunciTahunBuku(tx, tahun, true);
  const tutup = await tx.tutupBuku.findUnique({ where: { tahun }, include: { rincianPerusahaan: { select: { jurnalId: true } } } });
  if (!tutup) throw new Error(`Tahun buku ${tahun} tidak dalam keadaan ditutup`);
  const jurnalIds = [...new Set([tutup.jurnalId, ...tutup.rincianPerusahaan.map((r) => r.jurnalId)].filter((id): id is string => !!id))];
  // TutupBuku dihapus lebih dulu: baris rincian ikut terhapus (onDelete Cascade) sehingga jurnalnya bebas dihapus
  await tx.tutupBuku.delete({ where: { id: tutup.id } });
  if (jurnalIds.length > 0) {
    await tx.barisJurnal.deleteMany({ where: { jurnalId: { in: jurnalIds } } });
    await tx.jurnal.deleteMany({ where: { id: { in: jurnalIds } } });
  }
  const pengaturan = await tx.pengaturanPerusahaan.findUnique({ where: { id: "default" } });
  if (pengaturan?.tahunBuku === tahun + 1) {
    await tx.pengaturanPerusahaan.update({ where: { id: "default" }, data: { tahunBuku: tahun } });
  }
  await tx.logAktivitas.create({
    data: { penggunaId: pelaku.id, penggunaNama: pelaku.nama, aksi: "BUKA", jenis: "Tutup Buku", nomor: `TAHUN ${tahun}`, keterangan: keteranganLog("Jurnal penutup dihapus; tahun buku dibuka kembali", pelaku) },
  });
}
