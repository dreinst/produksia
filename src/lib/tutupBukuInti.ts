import { Prisma, type PrismaClient } from "@/prisma-klien/client";
import { nomorDokumenTerkunci } from "@/lib/penomoran";
import { format, jumlahkan, D, type Desimal } from "@/lib/uang";
import { pastikanAkunMilik, pastikanAkunRinci } from "@/lib/baganAkun";
import { PERUSAHAAN_UTAMA } from "@/lib/perusahaan";
import { akhirTahun, barisJurnalPenutup, kunciTahunBuku, ringkasanPenutupan, ringkasanPenutupanPerPerusahaan } from "@/lib/tutupBuku";
import { tahunIniWib } from "@/lib/waktu";

type Klien = PrismaClient | Prisma.TransactionClient;
type Tx = Prisma.TransactionClient;

const BATAS_WAKTU = 60_000;
export const OPSI_TRANSAKSI_TUTUP_BUKU = { timeout: BATAS_WAKTU, isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted };

export type PelakuTutupBuku = {
  id: string | null;
  nama: string;
  diajukanOlehId: string | null;
  diajukanPada: Date;
  catatanLog?: string;
};

export async function periksaSiapTutup(klien: Klien, tahun: number): Promise<{ id: string; kode: string; nama: string }> {
  if (tahun > tahunIniWib()) throw new Error(`Tahun ${tahun} belum berjalan; tutup buku hanya untuk tahun yang sudah/sedang berjalan`);
  if (await klien.tutupBuku.findUnique({ where: { tahun }, select: { id: true } })) throw new Error(`Tahun buku ${tahun} sudah ditutup`);
  const pemetaan = await klien.pemetaanAkun.findUnique({ where: { id: "default" }, include: { labaDitahan: { select: { id: true, kode: true, nama: true } } } });
  if (!pemetaan?.labaDitahanId || !pemetaan.labaDitahan) throw new Error("Pemetaan akun 'Laba Ditahan' belum diatur (Pengaturan > Pemetaan Akun)");
  await pastikanAkunRinci(klien, [pemetaan.labaDitahanId]);
  return pemetaan.labaDitahan;
}

export async function periksaSiapBuka(klien: Klien, tahun: number): Promise<void> {
  if (!(await klien.tutupBuku.findUnique({ where: { tahun }, select: { id: true } }))) throw new Error(`Tahun buku ${tahun} tidak dalam keadaan ditutup`);
}

const keteranganLog = (dasar: string, pelaku: PelakuTutupBuku) => (pelaku.catatanLog ? `${dasar}; ${pelaku.catatanLog}` : dasar);

export async function tutupTahunDalamTransaksi(tx: Tx, tahun: number, labaDitahan: { id: string; kode: string; nama: string }, pelaku: PelakuTutupBuku): Promise<void> {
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
    if (baris.length === 0) continue;
    const utama = p.id === PERUSAHAAN_UTAMA;
    try {
      await pastikanAkunRinci(tx, baris.map((b) => b.akunId));
      await pastikanAkunMilik(tx, baris.map((b) => b.akunId), p.id);
    } catch (e) {
      throw utama ? e : new Error(`Tutup buku ${p.kode} ${p.nama}: ${(e as Error).message}`);
    }
    if (!jumlahkan(baris.map((b) => b.debit)).equals(jumlahkan(baris.map((b) => b.kredit)))) {
      throw new Error(`Jurnal penutup ${p.kode} tidak seimbang. Laporkan ke pengembang`);
    }
    const nomor = await nomorDokumenTerkunci(tx, tx.jurnal, "JU-TUTUP");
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
  const gabungan = await ringkasanPenutupan(tx, tahun);
  if (!gabungan.labaBersih.equals(labaTotal)) throw new Error("Laba per perusahaan tidak sama dengan laba gabungan. Laporkan ke pengembang");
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

  const pengaturan = await tx.pengaturanPerusahaan.findUnique({ where: { id: "default" } });
  const tahunAktif = pengaturan?.tahunBuku ?? tahunIniWib();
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

export async function bukaKembaliTahunDalamTransaksi(tx: Tx, tahun: number, pelaku: PelakuTutupBuku): Promise<void> {
  await kunciTahunBuku(tx, tahun, true);
  const tutup = await tx.tutupBuku.findUnique({ where: { tahun }, include: { rincianPerusahaan: { select: { jurnalId: true } } } });
  if (!tutup) throw new Error(`Tahun buku ${tahun} tidak dalam keadaan ditutup`);
  const jurnalIds = [...new Set([tutup.jurnalId, ...tutup.rincianPerusahaan.map((r) => r.jurnalId)].filter((id): id is string => !!id))];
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
