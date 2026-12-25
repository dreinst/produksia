import { Prisma, type PrismaClient } from "@/prisma-klien/client";
import { db } from "@/lib/db";
import { D, format, type Desimal } from "@/lib/uang";
import { akunKeuanganProyek } from "@/lib/keuanganProyek";

export type Perbandingan = { bukuBesar: Desimal; dokumen: Desimal; selisih: Desimal; sinkron: boolean; masalah?: string[] };
export type HasilSinkron = {
  pemetaanAda: boolean;
  seimbang: boolean;
  totalDebit: Desimal;
  totalKredit: Desimal;
  persediaan: Perbandingan;
  piutang: Perbandingan;
  hutang: Perbandingan;
  barangBelumDitagih: Perbandingan;
  barangTerkirim: Perbandingan;
  uangMuka: Perbandingan;
  hutangMitra: Perbandingan;
};

const TOLERANSI = D(1);
const nm = (nama: string) => Prisma.raw(`"${nama}"`);

function banding(bukuBesar: Desimal, dokumen: Desimal): Perbandingan {
  const selisih = bukuBesar.minus(dokumen);
  return { bukuBesar, dokumen, selisih, sinkron: selisih.abs().lte(TOLERANSI) };
}

function denganMasalah(hasil: Perbandingan, masalah: string[]): Perbandingan {
  return masalah.length ? { ...hasil, sinkron: false, masalah } : hasil;
}

type Jumlah = { nilai: Desimal | number | null }[];
const satu = (r: Jumlah) => D(r[0]?.nilai ?? 0);

const TAGIHAN = {
  jual: { faktur: "FakturPenjualan", bayar: "PenerimaanPenjualan", retur: "ReturPenjualan", pengembalian: "PengembalianReturPenjualan", uangMuka: Prisma.sql`f."uangMuka"` },
  beli: { faktur: "FakturPembelian", bayar: "PembayaranPembelian", retur: "ReturPembelian", pengembalian: "PengembalianReturPembelian", uangMuka: Prisma.sql`0` },
} as const;

export async function periksaTagihanPerDokumen(klien: PrismaClient | Prisma.TransactionClient, sisi: keyof typeof TAGIHAN, perusahaanId?: string): Promise<string[]> {
  const t = TAGIHAN[sisi];
  const baris = await klien.$queryRaw<{ nomor: string; sah: boolean; lebih: Desimal; bayar: Desimal; retur: Desimal; kembali: Desimal; lebihKembali: Desimal }[]>`
    WITH d AS (
      SELECT f."nomor", f."total", ${t.uangMuka} AS "uangMuka",
             (f."statusPersetujuan" = 'DISETUJUI' AND f."status" <> 'DIBATALKAN') AS sah,
             COALESCE(b.jumlah, 0) AS bayar, COALESCE(r.jumlah, 0) AS retur, COALESCE(r2.jumlah, 0) AS "returSebelumBayar", COALESCE(k.jumlah, 0) AS kembali
        FROM ${nm(t.faktur)} f
        LEFT JOIN (SELECT "fakturId", SUM("jumlah" + "potonganPajak") AS jumlah, MAX("tanggal") AS akhir FROM ${nm(t.bayar)} GROUP BY 1) b ON b."fakturId" = f."id"
        LEFT JOIN (SELECT "fakturId", SUM("total") AS jumlah FROM ${nm(t.retur)} GROUP BY 1) r ON r."fakturId" = f."id"
        LEFT JOIN (SELECT "fakturId", SUM("jumlah") AS jumlah FROM ${nm(t.pengembalian)} GROUP BY 1) k ON k."fakturId" = f."id"
        LEFT JOIN LATERAL (SELECT SUM(x."total") AS jumlah FROM ${nm(t.retur)} x WHERE x."fakturId" = f."id" AND x."tanggal" <= b.akhir) r2 ON TRUE
       ${perusahaanId ? Prisma.sql`WHERE f."perusahaanId" = ${perusahaanId}` : Prisma.empty}
    ), h AS (
      SELECT *, GREATEST("uangMuka" + bayar + "returSebelumBayar" - "total", "uangMuka" - "total", retur - "total") AS lebih,
             kembali - GREATEST("uangMuka" + bayar + retur - "total", 0) AS "lebihKembali" FROM d
    )
    SELECT "nomor", sah, lebih, bayar, retur, kembali, "lebihKembali" FROM h
     WHERE lebih > 0 OR "lebihKembali" > 0 OR (NOT sah AND (bayar > 0 OR retur > 0))
     ORDER BY "nomor" LIMIT 20`;
  return baris.map((b) =>
    b.sah && D(b.lebihKembali).gt(0) ? `${b.nomor} mengembalikan uang retur ${format(b.kembali)}, melebihi kelebihan bayarnya sebesar ${format(b.lebihKembali)}` : b.sah ? `${b.nomor} dibayar atau diretur melebihi totalnya sebesar ${format(b.lebih)}` : `${b.nomor} belum sah tetapi punya ${D(b.bayar).gt(0) ? `pembayaran ${format(b.bayar)}` : `retur ${format(b.retur)}`}`,
  );
}

export async function periksaSinkron(klien: PrismaClient = db, opsi: { perusahaanId?: string } = {}): Promise<HasilSinkron> {
  const p = opsi.perusahaanId || undefined;
  const saringJurnal = p ? { jurnal: { perusahaanId: p } } : {};
  const saringDok = p ? { perusahaanId: p } : {};
  const milikBarang = p ? Prisma.sql` AND b."perusahaanId" = ${p}` : Prisma.empty;
  const [masalahPiutang, masalahHutang] = await Promise.all([periksaTagihanPerDokumen(klien, "jual", p), periksaTagihanPerDokumen(klien, "beli", p)]);
  const [pemetaan, total, akunPersediaanBarang, nilaiStokRaw, nilaiRusakRaw, fakturJual, terimaJual, returJual, kembaliJual, fakturBeli, bayarBeli, returBeli, kembaliBeli, belumDitagihRaw, terkirimRaw, uangMukaAgg, akunMitra, talanganAgg, modalMitraAgg] = await Promise.all([
    klien.pemetaanAkun.findUnique({ where: { id: "default" } }),
    p ? klien.barisJurnal.aggregate({ where: saringJurnal, _sum: { debit: true, kredit: true } }) : klien.barisJurnal.aggregate({ _sum: { debit: true, kredit: true } }),
    klien.barang.findMany({ where: { akunPersediaanId: { not: null } }, select: { akunPersediaanId: true }, distinct: ["akunPersediaanId"] }),
    klien.$queryRaw<Jumlah>`SELECT COALESCE(SUM(s."jumlah" * b."hargaBeli"), 0) AS nilai FROM "StokBarang" s JOIN "Barang" b ON b."id" = s."barangId" WHERE b."jenis" = 'BARANG'${milikBarang}`,
    klien.$queryRaw<Jumlah>`
      SELECT COALESCE(SUM(bk."jumlah" * b."hargaBeli"), 0) AS nilai
      FROM "BarisKerusakanBarang" bk
      JOIN "LaporanKerusakanBarang" k ON k."id" = bk."laporanId"
      JOIN "Barang" b ON b."id" = bk."barangId"
      WHERE k."statusPersetujuan" = 'DISETUJUI' AND b."jenis" = 'BARANG'${milikBarang}`,
    klien.fakturPenjualan.aggregate({ where: { statusPersetujuan: "DISETUJUI", ...saringDok }, _sum: { total: true, uangMuka: true } }),
    p ? klien.penerimaanPenjualan.aggregate({ where: saringDok, _sum: { jumlah: true, potonganPajak: true } }) : klien.penerimaanPenjualan.aggregate({ _sum: { jumlah: true, potonganPajak: true } }),
    p ? klien.returPenjualan.aggregate({ where: saringDok, _sum: { total: true } }) : klien.returPenjualan.aggregate({ _sum: { total: true } }),
    klien.pengembalianReturPenjualan.aggregate({ where: saringDok, _sum: { jumlah: true } }),
    klien.fakturPembelian.aggregate({ where: { statusPersetujuan: "DISETUJUI", ...saringDok }, _sum: { total: true } }),
    p ? klien.pembayaranPembelian.aggregate({ where: saringDok, _sum: { jumlah: true, potonganPajak: true } }) : klien.pembayaranPembelian.aggregate({ _sum: { jumlah: true, potonganPajak: true } }),
    p ? klien.returPembelian.aggregate({ where: saringDok, _sum: { total: true } }) : klien.returPembelian.aggregate({ _sum: { total: true } }),
    klien.pengembalianReturPembelian.aggregate({ where: saringDok, _sum: { jumlah: true } }),
    klien.$queryRaw<Jumlah>`
      SELECT COALESCE(SUM((t."diterima" - bp."jumlahDifaktur") * bp."harga"), 0) AS nilai
      FROM (
        SELECT bt."barisPesananId", SUM(bt."jumlah") AS diterima
        FROM "BarisPenerimaanBarang" bt JOIN "Barang" b ON b."id" = bt."barangId"
        WHERE b."jenis" = 'BARANG' GROUP BY bt."barisPesananId"
      ) t JOIN "BarisPesananPembelian" bp ON bp."id" = t."barisPesananId"${
        p ? Prisma.sql` JOIN "PesananPembelian" ps ON ps."id" = bp."pesananId" WHERE ps."perusahaanId" = ${p}` : Prisma.empty
      }`,
    p
      ? klien.$queryRaw<Jumlah>`SELECT COALESCE(SUM((bp."jumlah" - bp."jumlahDifaktur") * bp."hargaPokok"), 0) AS nilai FROM "BarisPengiriman" bp JOIN "Barang" b ON b."id" = bp."barangId" JOIN "PengirimanPesanan" pp ON pp."id" = bp."pengirimanId" WHERE b."jenis" = 'BARANG' AND pp."perusahaanId" = ${p}`
      : klien.$queryRaw<Jumlah>`SELECT COALESCE(SUM((bp."jumlah" - bp."jumlahDifaktur") * bp."hargaPokok"), 0) AS nilai FROM "BarisPengiriman" bp JOIN "Barang" b ON b."id" = bp."barangId" WHERE b."jenis" = 'BARANG'`,
    p ? klien.uangMukaPelanggan.aggregate({ where: saringDok, _sum: { jumlah: true, jumlahDipakai: true } }) : klien.uangMukaPelanggan.aggregate({ _sum: { jumlah: true, jumlahDipakai: true } }),
    akunKeuanganProyek(klien),
    klien.talanganMitra.aggregate({ where: { statusPersetujuan: "DISETUJUI", ...saringDok }, _sum: { jumlah: true } }),
    klien.pembayaranMitra.aggregate({ where: { statusPersetujuan: "DISETUJUI", jenis: "MODAL", ...saringDok }, _sum: { jumlah: true } }),
  ]);
  const totalDebit = D(total._sum.debit ?? 0);
  const totalKredit = D(total._sum.kredit ?? 0);
  const nol = D(0);
  const kosong = banding(nol, nol);
  if (!pemetaan) {
    return { pemetaanAda: false, seimbang: totalDebit.equals(totalKredit), totalDebit, totalKredit, persediaan: kosong, piutang: denganMasalah(kosong, masalahPiutang), hutang: denganMasalah(kosong, masalahHutang), barangBelumDitagih: kosong, barangTerkirim: kosong, uangMuka: kosong, hutangMitra: kosong };
  }

  const akunPersediaan = [...new Set([pemetaan.persediaanId, ...akunPersediaanBarang.map((b) => b.akunPersediaanId!)])];
  const akunDicek = [...new Set([...akunPersediaan, pemetaan.piutangUsahaId, pemetaan.utangUsahaId, pemetaan.barangBelumDitagihId, pemetaan.barangTerkirimId, pemetaan.uangMukaPelangganId, akunMitra.hutangMitra?.id].filter((x): x is string => Boolean(x)))];
  const saldoPerAkun = new Map<string, { debit: Desimal; kredit: Desimal }>();
  for (const g of await klien.barisJurnal.groupBy({ by: ["akunId"], where: { akunId: { in: akunDicek }, ...saringJurnal }, _sum: { debit: true, kredit: true } })) {
    saldoPerAkun.set(g.akunId, { debit: D(g._sum.debit ?? 0), kredit: D(g._sum.kredit ?? 0) });
  }
  const saldo = (ids: (string | null | undefined)[], normalDebit: boolean) => {
    let debit = nol, kredit = nol;
    for (const id of ids) {
      const s = id ? saldoPerAkun.get(id) : undefined;
      if (!s) continue;
      debit = debit.plus(s.debit);
      kredit = kredit.plus(s.kredit);
    }
    return normalDebit ? debit.minus(kredit) : kredit.minus(debit);
  };

  const persediaan = banding(saldo(akunPersediaan, true), satu(nilaiStokRaw).plus(satu(nilaiRusakRaw)));
  const sisaPiutang = D(fakturJual._sum.total ?? 0).minus(fakturJual._sum.uangMuka ?? 0).minus(terimaJual._sum.jumlah ?? 0).minus(terimaJual._sum.potonganPajak ?? 0).minus(returJual._sum.total ?? 0).plus(kembaliJual._sum.jumlah ?? 0);
  const piutang = denganMasalah(banding(saldo([pemetaan.piutangUsahaId], true), sisaPiutang), masalahPiutang);
  const sisaHutang = D(fakturBeli._sum.total ?? 0).minus(bayarBeli._sum.jumlah ?? 0).minus(bayarBeli._sum.potonganPajak ?? 0).minus(returBeli._sum.total ?? 0).plus(kembaliBeli._sum.jumlah ?? 0);
  const hutang = denganMasalah(banding(saldo([pemetaan.utangUsahaId], false), sisaHutang), masalahHutang);
  const barangBelumDitagih = pemetaan.barangBelumDitagihId ? banding(saldo([pemetaan.barangBelumDitagihId], false), satu(belumDitagihRaw)) : kosong;
  const barangTerkirim = pemetaan.barangTerkirimId ? banding(saldo([pemetaan.barangTerkirimId], true), satu(terkirimRaw)) : kosong;
  const nilaiUangMuka = D(uangMukaAgg._sum.jumlah ?? 0).minus(uangMukaAgg._sum.jumlahDipakai ?? 0);
  const uangMuka = pemetaan.uangMukaPelangganId ? banding(saldo([pemetaan.uangMukaPelangganId], false), nilaiUangMuka) : kosong;

  const dokumenMitra = D(talanganAgg._sum.jumlah ?? 0).minus(modalMitraAgg._sum.jumlah ?? 0);
  const hutangMitra = banding(akunMitra.hutangMitra ? saldo([akunMitra.hutangMitra.id], false) : nol, dokumenMitra);

  return { pemetaanAda: true, seimbang: totalDebit.equals(totalKredit), totalDebit, totalKredit, persediaan, piutang, hutang, barangBelumDitagih, barangTerkirim, uangMuka, hutangMitra };
}

export type KodeKonsumsiSj = "TRANSIT_CATATAN" | "CATATAN_MELEBIHI_DIFAKTUR" | "DIFAKTUR_DI_LUAR_BATAS" | "CATATAN_FAKTUR_TIDAK_TERCATAT";
export type HasilKonsumsiSj = { sinkron: boolean; rincian: { kode: KodeKonsumsiSj; label: string; jumlah: number; contoh: string[] }[] };

const LABEL_KONSUMSI_SJ: Record<KodeKonsumsiSj, string> = {
  TRANSIT_CATATAN: "Baris faktur yang nilai transitnya beda dari catatan konsumsi surat jalannya",
  CATATAN_MELEBIHI_DIFAKTUR: "Baris surat jalan yang catatan konsumsinya melebihi jumlah yang sudah difaktur",
  DIFAKTUR_DI_LUAR_BATAS: "Baris surat jalan atau pesanan dengan jumlah difaktur di bawah nol atau di atas jumlahnya",
  CATATAN_FAKTUR_TIDAK_TERCATAT: "Catatan konsumsi surat jalan milik faktur lama yang ditandai belum tercatat",
};
const URUTAN_KONSUMSI_SJ = Object.keys(LABEL_KONSUMSI_SJ) as KodeKonsumsiSj[];

export async function periksaKonsumsiSj(klien: PrismaClient | Prisma.TransactionClient = db): Promise<HasilKonsumsiSj> {
  const baris = await klien.$queryRaw<{ kode: KodeKonsumsiSj; jumlah: number; contoh: string[] | null }[]>`
    WITH transit AS (
      SELECT f."nomor" FROM "BarisFakturPenjualan" bf
        JOIN "FakturPenjualan" f ON f."id" = bf."fakturId"
        LEFT JOIN (SELECT "barisFakturId", SUM("nilaiTransit") AS nilai FROM "KonsumsiSuratJalan" GROUP BY "barisFakturId") k ON k."barisFakturId" = bf."id"
       WHERE f."konsumsiSjTercatat" AND bf."nilaiTransit" <> COALESCE(k.nilai, 0)
    ), melebihi AS (
      SELECT s."nomor" FROM "BarisPengiriman" bp
        JOIN (SELECT "barisPengirimanId", SUM("jumlah") AS jumlah FROM "KonsumsiSuratJalan" GROUP BY "barisPengirimanId") k ON k."barisPengirimanId" = bp."id"
        JOIN "PengirimanPesanan" s ON s."id" = bp."pengirimanId"
       WHERE k.jumlah > bp."jumlahDifaktur"
    ), batas AS (
      SELECT s."nomor" FROM "BarisPengiriman" bp JOIN "PengirimanPesanan" s ON s."id" = bp."pengirimanId"
       WHERE bp."jumlahDifaktur" < 0 OR bp."jumlahDifaktur" > bp."jumlah"
      UNION ALL
      SELECT p."nomor" FROM "BarisPesananPenjualan" bp JOIN "PesananPenjualan" p ON p."id" = bp."pesananId"
       WHERE bp."jumlahDifaktur" < 0 OR bp."jumlahDifaktur" > bp."jumlah"
    ), tidak_tercatat AS (
      SELECT f."nomor" FROM "KonsumsiSuratJalan" k
        JOIN "BarisFakturPenjualan" bf ON bf."id" = k."barisFakturId"
        JOIN "FakturPenjualan" f ON f."id" = bf."fakturId"
       WHERE NOT f."konsumsiSjTercatat"
    )
    SELECT 'TRANSIT_CATATAN' AS kode, (SELECT COUNT(*) FROM transit)::int AS jumlah, ARRAY(SELECT DISTINCT "nomor" FROM transit ORDER BY "nomor" LIMIT 5) AS contoh
    UNION ALL
    SELECT 'CATATAN_MELEBIHI_DIFAKTUR', (SELECT COUNT(*) FROM melebihi)::int, ARRAY(SELECT DISTINCT "nomor" FROM melebihi ORDER BY "nomor" LIMIT 5)
    UNION ALL
    SELECT 'DIFAKTUR_DI_LUAR_BATAS', (SELECT COUNT(*) FROM batas)::int, ARRAY(SELECT DISTINCT "nomor" FROM batas ORDER BY "nomor" LIMIT 5)
    UNION ALL
    SELECT 'CATATAN_FAKTUR_TIDAK_TERCATAT', (SELECT COUNT(*) FROM tidak_tercatat)::int, ARRAY(SELECT DISTINCT "nomor" FROM tidak_tercatat ORDER BY "nomor" LIMIT 5)`;
  const perKode = new Map(baris.map((b) => [b.kode, b]));
  const rincian: HasilKonsumsiSj["rincian"] = URUTAN_KONSUMSI_SJ.map((kode) => ({
    kode,
    label: LABEL_KONSUMSI_SJ[kode],
    jumlah: Number(perKode.get(kode)?.jumlah ?? 0),
    contoh: perKode.get(kode)?.contoh ?? [],
  }));
  return { sinkron: rincian.every((r) => r.jumlah === 0), rincian };
}

export type KodeKonsistensi =
  | "JURNAL_DOKUMEN"
  | "ANAK_INDUK"
  | "AKUN_JURNAL"
  | "AKUN_DOKUMEN"
  | "GUDANG_DOKUMEN"
  | "PROYEK_DOKUMEN"
  | "BARANG_BARIS"
  | "STOK_GUDANG"
  | "KARYAWAN_GAJI"
  | "BERKAS_ENTITAS"
  | "KOP_DOKUMEN";
export type HasilKonsistensi = { konsisten: boolean; total: number; rincian: { kode: KodeKonsistensi; label: string; jumlah: number }[] };

const bedaInduk = (t: string, fk: string, ti: string, kp = "perusahaanId", kpAnak = "perusahaanId") =>
  Prisma.sql`SELECT COUNT(*) FROM ${nm(t)} a JOIN ${nm(ti)} b ON b."id" = a.${nm(fk)} WHERE a.${nm(kpAnak)} <> b.${nm(kp)}`;

const DOKUMEN_BERJURNAL = [
  "PengirimanPesanan", "PembatalanPesanan", "FakturPenjualan", "UangMukaPelanggan", "PenerimaanPenjualan", "ReturPenjualan", "PenerimaanBarang", "FakturPembelian",
  "PembayaranPembelian", "ReturPembelian", "PengembalianReturPenjualan", "PengembalianReturPembelian", "DokumenKas", "PenyesuaianPersediaan", "Prive", "Penggajian", "PphFinalBulanan", "TutupBukuPerusahaan",
  "TalanganMitra", "PembayaranMitra", "AlokasiBiayaProyek",
];

const ANAK_INDUK: [string, string, string][] = [
  ["PesananPenjualan", "penawaranId", "PenawaranPenjualan"],
  ["PengirimanPesanan", "pesananId", "PesananPenjualan"],
  ["FakturPenjualan", "pesananId", "PesananPenjualan"],
  ["FakturPenjualan", "pengirimanId", "PengirimanPesanan"],
  ["UangMukaPelanggan", "pesananId", "PesananPenjualan"],
  ["PembatalanPesanan", "pesananId", "PesananPenjualan"],
  ["UangMukaPelanggan", "rencanaTerminId", "RencanaTermin"],
  ["PenerimaanPenjualan", "fakturId", "FakturPenjualan"],
  ["ReturPenjualan", "fakturId", "FakturPenjualan"],
  ["PengembalianReturPenjualan", "returId", "ReturPenjualan"],
  ["PengembalianReturPenjualan", "fakturId", "FakturPenjualan"],
  ["PenerimaanBarang", "pesananId", "PesananPembelian"],
  ["FakturPembelian", "pesananId", "PesananPembelian"],
  ["FakturPembelian", "penerimaanId", "PenerimaanBarang"],
  ["PembayaranPembelian", "fakturId", "FakturPembelian"],
  ["ReturPembelian", "fakturId", "FakturPembelian"],
  ["PengembalianReturPembelian", "returId", "ReturPembelian"],
  ["PengembalianReturPembelian", "fakturId", "FakturPembelian"],
  ["PeminjamanBarang", "penyesuaianId", "PenyesuaianPersediaan"],
  ["LaporanKerusakanBarang", "penyesuaianId", "PenyesuaianPersediaan"],
  ["RencanaTermin", "penawaranId", "PenawaranPenjualan"],
  ["RencanaTermin", "pesananId", "PesananPenjualan"],
  ["Lead", "tahapId", "TahapLead"],
  ["TindakLanjut", "leadId", "Lead"],
  ["PenawaranPenjualan", "leadId", "Lead"],
  ["PesananPenjualan", "leadId", "Lead"],
  ["TugasDesain", "kontenId", "Konten"],
  ["TugasDesain", "kampanyeId", "Kampanye"],
];

const AKUN_KEPALA: [string, string][] = [
  ["DokumenKas", "akunKasId"], ["DokumenKas", "akunLawanId"], ["Prive", "akunKasId"], ["Prive", "akunPriveId"], ["UangMukaPelanggan", "akunId"],
  ["PenerimaanPenjualan", "akunId"], ["PembayaranPembelian", "akunId"], ["PengembalianReturPenjualan", "akunId"], ["PengembalianReturPembelian", "akunId"], ["Penggajian", "akunKasId"], ["PenyesuaianPersediaan", "akunLawanId"],
  ["TalanganMitra", "akunBebanId"], ["PembayaranMitra", "akunKasId"], ["AsetTetap", "akunAsetId"], ["AsetTetap", "akunBebanPenyusutanId"],
  ["AsetTetap", "akunAkumulasiPenyusutanId"], ["AsetTetap", "akunPembayaranId"],
];

const DOKUMEN_BERGUDANG: [string, string][] = [
  ["PengirimanPesanan", "gudangId"], ["ReturPenjualan", "gudangId"], ["PenerimaanBarang", "gudangId"], ["ReturPembelian", "gudangId"],
  ["PenyesuaianPersediaan", "gudangId"], ["PindahBarang", "gudangAsalId"], ["PindahBarang", "gudangTujuanId"], ["PeminjamanBarang", "gudangId"],
  ["LaporanKerusakanBarang", "gudangId"],
];

const DATA_BERPROYEK = ["PenawaranPenjualan", "PesananPenjualan", "PesananPembelian", "Jurnal", "DokumenKas", "Penggajian", "TalanganMitra", "PembayaranMitra", "Konten", "TugasDesain", "Kampanye", "Berkas"];

const BARIS_BERBARANG: [string, string, string][] = [
  ["BarisPenawaranPenjualan", "penawaranId", "PenawaranPenjualan"],
  ["BarisPesananPenjualan", "pesananId", "PesananPenjualan"],
  ["BarisPengiriman", "pengirimanId", "PengirimanPesanan"],
  ["BarisFakturPenjualan", "fakturId", "FakturPenjualan"],
  ["BarisReturPenjualan", "returId", "ReturPenjualan"],
  ["BarisPesananPembelian", "pesananId", "PesananPembelian"],
  ["BarisPenerimaanBarang", "penerimaanId", "PenerimaanBarang"],
  ["BarisFakturPembelian", "fakturId", "FakturPembelian"],
  ["BarisReturPembelian", "returId", "ReturPembelian"],
  ["BarisPenyesuaianPersediaan", "penyesuaianId", "PenyesuaianPersediaan"],
  ["BarisPindahBarang", "pindahId", "PindahBarang"],
  ["BarisPeminjamanBarang", "peminjamanId", "PeminjamanBarang"],
  ["BarisKerusakanBarang", "laporanId", "LaporanKerusakanBarang"],
];

export const TABEL_ENTITAS_BERKAS: Record<string, string> = {
  penawaran: "PenawaranPenjualan",
  pesanan: "PesananPenjualan",
  "uang-muka": "UangMukaPelanggan",
  faktur: "FakturPenjualan",
  penerimaan: "PenerimaanPenjualan",
  "faktur-pembelian": "FakturPembelian",
  pembayaran: "PembayaranPembelian",
  "kas-masuk": "DokumenKas",
  "kas-keluar": "DokumenKas",
  jurnal: "Jurnal",
  aset: "AsetTetap",
  proyek: "Proyek",
  "laporan-keuangan-proyek": "Proyek",
  "rencana-termin": "RencanaTermin",
  konten: "Konten",
  "tugas-desain": "TugasDesain",
  "hasil-desain": "TugasDesain",
  kampanye: "Kampanye",
  "kop-surat": "KopSurat",
  "talangan-mitra": "TalanganMitra",
  "pembayaran-mitra": "PembayaranMitra",
};

function aturanKonsistensi(): { kode: KodeKonsistensi; label: string; hitung: Prisma.Sql[] }[] {
  const jenisPerTabel = new Map<string, string[]>();
  for (const [jenis, tabel] of Object.entries(TABEL_ENTITAS_BERKAS)) jenisPerTabel.set(tabel, [...(jenisPerTabel.get(tabel) ?? []), jenis]);
  return [
    {
      kode: "JURNAL_DOKUMEN",
      label: "Jurnal berbeda perusahaan dengan dokumennya",
      hitung: [
        ...DOKUMEN_BERJURNAL.map((t) => bedaInduk(t, "jurnalId", "Jurnal")),
        bedaInduk("AsetTetap", "jurnalPerolehanId", "Jurnal"),
        Prisma.sql`SELECT COUNT(*) FROM "PelepasanAset" x JOIN "AsetTetap" a ON a."id" = x."asetId" JOIN "Jurnal" j ON j."id" = x."jurnalId" WHERE a."perusahaanId" <> j."perusahaanId"`,
        Prisma.sql`SELECT COUNT(*) FROM "PenyusutanAset" x JOIN "AsetTetap" a ON a."id" = x."asetId" JOIN "Jurnal" j ON j."id" = x."jurnalId" WHERE a."perusahaanId" <> j."perusahaanId"`,
        bedaInduk("TransaksiAntarPerusahaan", "jurnalPemberiId", "Jurnal", "perusahaanId", "pemberiId"),
        bedaInduk("TransaksiAntarPerusahaan", "jurnalPenerimaId", "Jurnal", "perusahaanId", "penerimaId"),
        Prisma.sql`SELECT COUNT(*) FROM "TutupBuku" x JOIN "Jurnal" j ON j."id" = x."jurnalId" WHERE j."perusahaanId" <> 'utama'`,
      ],
    },
    {
      kode: "ANAK_INDUK",
      label: "Dokumen turunan berbeda perusahaan dengan induknya",
      hitung: [
        ...ANAK_INDUK.map(([t, fk, ti]) => bedaInduk(t, fk, ti)),
        Prisma.sql`SELECT COUNT(*) FROM "PemakaianUangMuka" x JOIN "UangMukaPelanggan" u ON u."id" = x."uangMukaId" JOIN "FakturPenjualan" f ON f."id" = x."fakturId" WHERE u."perusahaanId" <> f."perusahaanId"`,
        ...[["sumberPenawaranId", "PenawaranPenjualan"], ["sumberPesananId", "PesananPenjualan"]].map(
          ([kolom, tabel]) => Prisma.sql`SELECT COUNT(*) FROM "BarisAnggaranProyek" x JOIN "Proyek" p ON p."id" = x."proyekId" JOIN ${nm(tabel)} d ON d."id" = x.${nm(kolom)} WHERE d."perusahaanId" <> p."perusahaanId"`,
        ),
        Prisma.sql`SELECT COUNT(*) FROM "KonsumsiSuratJalan" x JOIN "BarisFakturPenjualan" bf ON bf."id" = x."barisFakturId" JOIN "FakturPenjualan" f ON f."id" = bf."fakturId" JOIN "BarisPengiriman" bp ON bp."id" = x."barisPengirimanId" JOIN "PengirimanPesanan" s ON s."id" = bp."pengirimanId" WHERE f."perusahaanId" <> s."perusahaanId"`,
      ],
    },
    {
      kode: "AKUN_JURNAL",
      label: "Baris jurnal memakai akun milik perusahaan lain",
      hitung: [Prisma.sql`SELECT COUNT(*) FROM "BarisJurnal" bj JOIN "Jurnal" j ON j."id" = bj."jurnalId" JOIN "Akun" a ON a."id" = bj."akunId" WHERE a."perusahaanId" IS NOT NULL AND a."perusahaanId" <> j."perusahaanId"`],
    },
    {
      kode: "AKUN_DOKUMEN",
      label: "Dokumen memakai akun milik perusahaan lain",
      hitung: [
        ...AKUN_KEPALA.map(([t, kolom]) => Prisma.sql`SELECT COUNT(*) FROM ${nm(t)} d JOIN "Akun" a ON a."id" = d.${nm(kolom)} WHERE a."perusahaanId" IS NOT NULL AND a."perusahaanId" <> d."perusahaanId"`),
        ...["akunPenerimaanId", "akunLabaRugiId"].map(
          (kolom) => Prisma.sql`SELECT COUNT(*) FROM "PelepasanAset" x JOIN "AsetTetap" t ON t."id" = x."asetId" JOIN "Akun" a ON a."id" = x.${nm(kolom)} WHERE a."perusahaanId" IS NOT NULL AND a."perusahaanId" <> t."perusahaanId"`,
        ),
        ...[["akunPemberiId", "pemberiId"], ["akunPenerimaId", "penerimaId"]].map(
          ([kolom, pihak]) => Prisma.sql`SELECT COUNT(*) FROM "TransaksiAntarPerusahaan" d JOIN "Akun" a ON a."id" = d.${nm(kolom)} WHERE a."perusahaanId" IS NOT NULL AND a."perusahaanId" <> d.${nm(pihak)}`,
        ),
      ],
    },
    {
      kode: "GUDANG_DOKUMEN",
      label: "Dokumen memakai gudang milik perusahaan lain",
      hitung: DOKUMEN_BERGUDANG.map(([t, kolom]) => Prisma.sql`SELECT COUNT(*) FROM ${nm(t)} d JOIN "Gudang" g ON g."id" = d.${nm(kolom)} WHERE g."perusahaanId" IS NOT NULL AND g."perusahaanId" <> d."perusahaanId"`),
    },
    {
      kode: "PROYEK_DOKUMEN",
      label: "Dokumen atau jurnal memakai proyek perusahaan lain",
      hitung: [
        ...DATA_BERPROYEK.map((t) => bedaInduk(t, "proyekId", "Proyek")),
        Prisma.sql`SELECT COUNT(*) FROM "BarisJurnal" b JOIN "Jurnal" j ON j."id" = b."jurnalId" JOIN "Proyek" p ON p."id" = b."proyekId" WHERE p."perusahaanId" <> j."perusahaanId"`,
        Prisma.sql`SELECT COUNT(*) FROM "RincianProyekDokumenKas" r JOIN "DokumenKas" d ON d."id" = r."dokumenKasId" JOIN "Proyek" p ON p."id" = r."proyekId" WHERE p."perusahaanId" <> d."perusahaanId"`,
        Prisma.sql`SELECT COUNT(*) FROM "BarisAlokasiBiayaProyek" r JOIN "AlokasiBiayaProyek" d ON d."id" = r."alokasiId" JOIN "Proyek" p ON p."id" = r."proyekId" WHERE p."perusahaanId" <> d."perusahaanId"`,
        bedaInduk("TransaksiAntarPerusahaan", "proyekPemberiId", "Proyek", "perusahaanId", "pemberiId"),
        bedaInduk("TransaksiAntarPerusahaan", "proyekPenerimaId", "Proyek", "perusahaanId", "penerimaId"),
      ],
    },
    {
      kode: "BARANG_BARIS",
      label: "Baris dokumen memakai barang milik perusahaan lain",
      hitung: BARIS_BERBARANG.map(
        ([t, fk, tk]) => Prisma.sql`SELECT COUNT(*) FROM ${nm(t)} x JOIN ${nm(tk)} d ON d."id" = x.${nm(fk)} JOIN "Barang" b ON b."id" = x."barangId" WHERE b."perusahaanId" IS NOT NULL AND b."perusahaanId" <> d."perusahaanId"`,
      ),
    },
    {
      kode: "STOK_GUDANG",
      label: "Stok barang tersimpan di gudang milik perusahaan lain",
      hitung: [Prisma.sql`SELECT COUNT(*) FROM "StokBarang" s JOIN "Barang" b ON b."id" = s."barangId" JOIN "Gudang" g ON g."id" = s."gudangId" WHERE s."jumlah" <> 0 AND g."perusahaanId" IS NOT NULL AND g."perusahaanId" <> b."perusahaanId"`],
    },
    {
      kode: "KARYAWAN_GAJI",
      label: "Baris gaji untuk karyawan perusahaan lain",
      hitung: [Prisma.sql`SELECT COUNT(*) FROM "BarisPenggajian" x JOIN "Penggajian" g ON g."id" = x."penggajianId" JOIN "Karyawan" k ON k."id" = x."karyawanId" WHERE k."perusahaanId" <> g."perusahaanId"`],
    },
    {
      kode: "BERKAS_ENTITAS",
      label: "Berkas lampiran berbeda perusahaan dengan data yang dilampirinya",
      hitung: [
        ...[...jenisPerTabel].map(
          ([tabel, jenis]) => Prisma.sql`SELECT COUNT(*) FROM "Berkas" x JOIN ${nm(tabel)} e ON e."id" = x."entitasId" WHERE x."jenisEntitas" IN (${Prisma.join(jenis)}) AND x."perusahaanId" <> e."perusahaanId"`,
        ),
        Prisma.sql`SELECT COUNT(*) FROM "Iklan" x JOIN "SetIklan" s ON s."id" = x."setIklanId" JOIN "Kampanye" k ON k."id" = s."kampanyeId" JOIN "Berkas" b ON b."id" = x."berkasKreatifId" WHERE b."perusahaanId" <> k."perusahaanId"`,
      ],
    },
    {
      kode: "KOP_DOKUMEN",
      label: "Dokumen atau gambar kop memakai kop surat perusahaan lain",
      hitung: [
        ...["PenawaranPenjualan", "PesananPenjualan", "UangMukaPelanggan", "FakturPenjualan", "PenerimaanPenjualan"].map((t) => bedaInduk(t, "kopSuratId", "KopSurat")),
        Prisma.sql`SELECT COUNT(*) FROM "AsetKopSurat" x JOIN "KopSurat" k ON k."id" = x."kopSuratId" JOIN "Berkas" b ON b."id" = x."berkasId" WHERE b."perusahaanId" <> k."perusahaanId" OR b."jenisEntitas" IS DISTINCT FROM 'kop-surat' OR b."entitasId" IS DISTINCT FROM k."id"`,
      ],
    },
  ];
}

export async function periksaKonsistensiPerusahaan(klien: PrismaClient | Prisma.TransactionClient = db): Promise<HasilKonsistensi> {
  const aturan = aturanKonsistensi();
  const kolom = aturan.map((a, i) => Prisma.sql`(${Prisma.join(a.hitung.map((q) => Prisma.sql`(${q})`), " + ")})::int AS ${Prisma.raw(`"k${i}"`)}`);
  const [baris] = await klien.$queryRaw<Record<string, number | bigint>[]>`SELECT ${Prisma.join(kolom, ", ")}`;
  const rincian = aturan.map((a, i) => ({ kode: a.kode, label: a.label, jumlah: Number(baris?.[`k${i}`] ?? 0) }));
  const total = rincian.reduce((s, r) => s + r.jumlah, 0);
  return { konsisten: total === 0, total, rincian };
}

const UMUR_SIMPANAN_KONSISTENSI = 60_000;
const UMUR_SIMPANAN_GAGAL = 20_000;
let simpananKonsistensi: { sampai: number; hasil: Promise<HasilKonsistensi> } | null = null;

export function periksaKonsistensiTersimpan(): Promise<HasilKonsistensi> {
  const kini = Date.now();
  if (simpananKonsistensi && simpananKonsistensi.sampai > kini) return simpananKonsistensi.hasil;
  const hasil = periksaKonsistensiPerusahaan(db);
  const isi = { sampai: kini + UMUR_SIMPANAN_KONSISTENSI, hasil };
  simpananKonsistensi = isi;
  hasil.catch(() => {
    if (simpananKonsistensi === isi) isi.sampai = Math.min(isi.sampai, Date.now() + UMUR_SIMPANAN_GAGAL);
  });
  return hasil;
}

export function lupakanKonsistensiTersimpan() {
  simpananKonsistensi = null;
}
