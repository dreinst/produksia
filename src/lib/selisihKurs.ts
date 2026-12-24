import type { Prisma } from "@/prisma-klien/client";
import { catatJurnal, ambilPemetaanAkun } from "@/lib/akuntansi";
import { kunciFakturValas } from "@/lib/kunciDokumen";
import { kursPada } from "@/lib/mataUang";
import { PERUSAHAAN_UTAMA } from "@/lib/perusahaan";
import { D, format, uang, jumlahkan, type Desimal } from "@/lib/uang";

type Tx = Prisma.TransactionClient;

export type BarisRevaluasi = {
  jenis: "PIUTANG" | "HUTANG";
  perusahaanId: string;
  nomor: string;
  rekanan: string;
  kodeMataUang: string;
  saldoAsli: Desimal;
  kursLama: Desimal;
  kursBaru: Desimal;
  selisih: Desimal;
};

export type RingkasanRevaluasi = {
  tanggal: Date;
  baris: BarisRevaluasi[];
  totalPiutang: Desimal;
  totalHutang: Desimal;
  labaRugi: Desimal;
};

const NOL = D(0);

function kursDibawa(dok: { kurs: Desimal | number | string; kursRevaluasi: Desimal | number | string | null }): Desimal {
  return dok.kursRevaluasi === null ? D(dok.kurs) : D(dok.kursRevaluasi);
}

export async function hitungRevaluasi(tx: Tx, tanggal: Date, perusahaanId?: string | null): Promise<RingkasanRevaluasi> {
  const milik = perusahaanId ? { perusahaanId } : {};
  const [fakturJual, fakturBeli] = await Promise.all([
    tx.fakturPenjualan.findMany({
      where: { statusPersetujuan: "DISETUJUI", mataUangId: { not: null }, tanggal: { lte: tanggal }, ...milik },
      include: { mataUang: true, pelanggan: { select: { nama: true } }, penerimaan: true, retur: true },
    }),
    tx.fakturPembelian.findMany({
      where: { statusPersetujuan: "DISETUJUI", mataUangId: { not: null }, tanggal: { lte: tanggal }, ...milik },
      include: { mataUang: true, pemasok: { select: { nama: true } }, pembayaran: true, retur: true },
    }),
  ]);

  const kursBaruPer = new Map<string, Desimal>();
  const kursBaruUntuk = async (mataUangId: string) => {
    const ada = kursBaruPer.get(mataUangId);
    if (ada) return ada;
    const k = await kursPada(tx, mataUangId, tanggal);
    kursBaruPer.set(mataUangId, k);
    return k;
  };

  const baris: BarisRevaluasi[] = [];

  for (const f of fakturJual) {
    if (!f.mataUangId || !f.mataUang) continue;
    const dibayar = jumlahkan(f.penerimaan.map((p) => D(p.jumlah).plus(p.potonganPajak)));
    const diretur = jumlahkan(f.retur.map((r) => r.total));
    const terbukaIdrAsli = D(f.total).minus(f.uangMuka).minus(dibayar).minus(diretur);
    if (terbukaIdrAsli.lte(0)) continue;
    const kursDok = D(f.kurs);
    if (kursDok.lte(0)) continue;
    const saldoAsli = uang(terbukaIdrAsli.div(kursDok));
    const kursLama = kursDibawa(f);
    const kursBaru = await kursBaruUntuk(f.mataUangId);
    const selisih = uang(saldoAsli.mul(kursBaru.minus(kursLama)));
    if (selisih.isZero()) continue;
    baris.push({ jenis: "PIUTANG", perusahaanId: f.perusahaanId, nomor: f.nomor, rekanan: f.pelanggan.nama, kodeMataUang: f.mataUang.kode, saldoAsli, kursLama, kursBaru, selisih });
  }

  for (const f of fakturBeli) {
    if (!f.mataUangId || !f.mataUang) continue;
    const dibayar = jumlahkan(f.pembayaran.map((p) => D(p.jumlah).plus(p.potonganPajak)));
    const diretur = jumlahkan(f.retur.map((r) => r.total));
    const terbukaIdrAsli = D(f.total).minus(dibayar).minus(diretur);
    if (terbukaIdrAsli.lte(0)) continue;
    const kursDok = D(f.kurs);
    if (kursDok.lte(0)) continue;
    const saldoAsli = uang(terbukaIdrAsli.div(kursDok));
    const kursLama = kursDibawa(f);
    const kursBaru = await kursBaruUntuk(f.mataUangId);
    const selisih = uang(saldoAsli.mul(kursBaru.minus(kursLama)));
    if (selisih.isZero()) continue;
    baris.push({ jenis: "HUTANG", perusahaanId: f.perusahaanId, nomor: f.nomor, rekanan: f.pemasok.nama, kodeMataUang: f.mataUang.kode, saldoAsli, kursLama, kursBaru, selisih });
  }

  const totalPiutang = jumlahkan(baris.filter((b) => b.jenis === "PIUTANG").map((b) => b.selisih));
  const totalHutang = jumlahkan(baris.filter((b) => b.jenis === "HUTANG").map((b) => b.selisih));
  return { tanggal, baris, totalPiutang, totalHutang, labaRugi: totalPiutang.minus(totalHutang) };
}

function ringkasUntuk(tanggal: Date, baris: BarisRevaluasi[]): RingkasanRevaluasi {
  const totalPiutang = jumlahkan(baris.filter((b) => b.jenis === "PIUTANG").map((b) => b.selisih));
  const totalHutang = jumlahkan(baris.filter((b) => b.jenis === "HUTANG").map((b) => b.selisih));
  return { tanggal, baris, totalPiutang, totalHutang, labaRugi: totalPiutang.minus(totalHutang) };
}

export type JurnalRevaluasiPerusahaan = { perusahaanId: string; kode: string; nomor: string; ringkasan: RingkasanRevaluasi };

export async function jalankanRevaluasi(
  tx: Tx,
  tanggal: Date,
  perusahaanId?: string | null,
): Promise<{ ringkasan: RingkasanRevaluasi; nomorJurnal: string | null; jurnalPerPerusahaan: JurnalRevaluasiPerusahaan[] }> {
  await kunciFakturValas(tx, tanggal, perusahaanId);
  const ringkasan = await hitungRevaluasi(tx, tanggal, perusahaanId);
  if (ringkasan.baris.length === 0) return { ringkasan, nomorJurnal: null, jurnalPerPerusahaan: [] };

  const m = await ambilPemetaanAkun(tx);
  if (!m.selisihKursId) {
    throw new Error("Pemetaan akun 'Selisih Kurs' belum diatur (Pengaturan › Pemetaan Akun). Akun ini menampung laba/rugi kurs.");
  }

  const perusahaan = await tx.perusahaan.findMany({
    where: { id: { in: [...new Set(ringkasan.baris.map((b) => b.perusahaanId))] } },
    orderBy: [{ urutan: "asc" }, { nama: "asc" }],
    select: { id: true, kode: true },
  });
  const jurnalPerPerusahaan: JurnalRevaluasiPerusahaan[] = [];
  for (const p of perusahaan) {
    const kelompok = ringkasUntuk(tanggal, ringkasan.baris.filter((b) => b.perusahaanId === p.id));
    const { totalPiutang, totalHutang } = kelompok;
    const laba = totalPiutang.minus(totalHutang);
    const barisJurnal = [
      {
        akunId: m.piutangUsahaId,
        debit: totalPiutang.gt(0) ? totalPiutang : NOL,
        kredit: totalPiutang.lt(0) ? totalPiutang.neg() : NOL,
        keterangan: `Penilaian kembali piutang mata uang asing per ${tanggal.toLocaleDateString("id-ID")}`,
      },
      {
        akunId: m.utangUsahaId,
        debit: totalHutang.lt(0) ? totalHutang.neg() : NOL,
        kredit: totalHutang.gt(0) ? totalHutang : NOL,
        keterangan: `Penilaian kembali hutang mata uang asing per ${tanggal.toLocaleDateString("id-ID")}`,
      },
      {
        akunId: m.selisihKursId,
        debit: laba.lt(0) ? laba.neg() : NOL,
        kredit: laba.gt(0) ? laba : NOL,
        keterangan: `${laba.gte(0) ? "Laba" : "Rugi"} kurs belum terealisasi ${format(laba.abs())}`,
      },
    ];

    const jurnal = await catatJurnal(
      tx,
      "JU-SK",
      `Penilaian kembali kurs${p.id === PERUSAHAAN_UTAMA ? "" : ` ${p.kode}`} per ${tanggal.toLocaleDateString("id-ID")}: ${kelompok.baris.length} faktur, ${laba.gte(0) ? "laba" : "rugi"} kurs ${format(laba.abs())}`,
      "SELISIH_KURS",
      barisJurnal,
      { tanggal, perusahaanId: p.id },
    );
    if (jurnal) jurnalPerPerusahaan.push({ perusahaanId: p.id, kode: p.kode, nomor: jurnal.nomor, ringkasan: kelompok });
  }

  for (const b of ringkasan.baris) {
    if (b.jenis === "PIUTANG") await tx.fakturPenjualan.update({ where: { nomor: b.nomor }, data: { kursRevaluasi: b.kursBaru, revaluasiPada: tanggal } });
    else await tx.fakturPembelian.update({ where: { nomor: b.nomor }, data: { kursRevaluasi: b.kursBaru, revaluasiPada: tanggal } });
  }

  const nomorJurnal = jurnalPerPerusahaan.length ? jurnalPerPerusahaan.map((j) => j.nomor).join(", ") : null;
  return { ringkasan, nomorJurnal, jurnalPerPerusahaan };
}
