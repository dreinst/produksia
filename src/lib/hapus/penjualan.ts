import { galatMasihDipakai } from "@/lib/statusFormulir";
import { D, kali, jumlahkan, terkecil } from "@/lib/uang";
import { kurangiStok, tambahStok, labelBarang, ubahNilaiStok, urutBarang } from "@/lib/stok";
import { Prisma } from "@/prisma-klien/client";
import { pastikanPengembalianTertutup } from "@/lib/pengembalianRetur";
import { kunciFakturPenjualan, kunciUangMukaPesanan } from "@/lib/kunciDokumen";
import { kunciBarisPesananPenjualan, kunciBarisSuratJalan, kunciBarisSuratJalanPesanan } from "@/lib/penjualan/barisFaktur";
import { statusFaktur } from "@/lib/statusFaktur";
import { hapusJurnal, catatLog, daftarNomor, kunciStokBaris, type Tx, type JenisDokumen, type KonteksHapus, type PenghapusDokumen } from "@/lib/hapus/bersama";

async function segarkanStatusFakturPenjualan(tx: Tx, fakturId: string) {
  const f = await tx.fakturPenjualan.findUniqueOrThrow({ where: { id: fakturId }, include: { penerimaan: true, retur: true } });
  const status = statusFaktur(D(f.total), D(f.uangMuka).plus(jumlahkan(f.penerimaan.map((p) => D(p.jumlah).plus(p.potonganPajak)))), jumlahkan(f.retur.map((r) => r.total)));
  await tx.fakturPenjualan.update({ where: { id: fakturId }, data: { status } });
  await pastikanPengembalianTertutup(tx, "jual", fakturId);
}

async function segarkanStatusPesananPenjualan(tx: Tx, pesananId: string) {
  const baris = await tx.barisPesananPenjualan.findMany({ where: { pesananId } });
  const semua = baris.every((l) => D(l.jumlahTerkirim).gte(l.jumlah));
  const ada = baris.some((l) => D(l.jumlahTerkirim).gt(0));
  await tx.pesananPenjualan.update({ where: { id: pesananId }, data: { status: semua ? "DIPROSES" : ada ? "SEBAGIAN" : "DRAF" } });
}

async function hapusPenawaran({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.penawaranPenjualan.findUniqueOrThrow({ where: { id }, include: { pesanan: true } });
  if (d.pesanan) throw new Error(`${d.nomor} sudah dikonversi menjadi ${d.pesanan.nomor}; hapus pesanan itu dulu`);
  await tx.rencanaTermin.deleteMany({ where: { penawaranId: id } });
  await tx.barisPenawaranPenjualan.deleteMany({ where: { penawaranId: id } });
  await tx.penawaranPenjualan.delete({ where: { id } });
  await catatLog(tx, pengguna, jenis, d.nomor, "Penawaran draf dihapus");
}

async function hapusPesanan({ tx, id, pengguna, jenis }: KonteksHapus) {
  await kunciBarisPesananPenjualan(tx, id);
  const d = await tx.pesananPenjualan.findUniqueOrThrow({ where: { id }, include: { pengiriman: true, faktur: true, uangMuka: true, pembatalan: { select: { nomor: true } } } });
  if (d.pembatalan) throw new Error(`${d.nomor} sudah dibatalkan lewat ${d.pembatalan.nomor}; hapus pembatalan itu dulu`);
  if (d.pengiriman.length) throw new Error(`${d.nomor} sudah punya surat jalan ${daftarNomor(d.pengiriman)}; hapus itu dulu`);
  if (d.faktur.length) throw new Error(`${d.nomor} sudah punya faktur ${daftarNomor(d.faktur)}; hapus itu dulu`);
  if (d.uangMuka.length) throw new Error(`${d.nomor} sudah punya uang muka ${daftarNomor(d.uangMuka)}; hapus itu dulu`);
  try {
    await tx.rencanaTermin.deleteMany({ where: { pesananId: id } });
    await tx.barisPesananPenjualan.deleteMany({ where: { pesananId: id } });
    await tx.pesananPenjualan.delete({ where: { id } });
  } catch (e) {
    if (galatMasihDipakai(e)) throw new Error(`${d.nomor} punya uang muka baru; muat ulang halaman lalu coba lagi`);
    throw e;
  }
  if (d.penawaranId) await tx.penawaranPenjualan.update({ where: { id: d.penawaranId }, data: { status: "DRAF" } });
  await catatLog(tx, pengguna, jenis, d.nomor, d.penawaranId ? "Pesanan dihapus; penawaran asal kembali menjadi draf" : "Pesanan dihapus");
}

async function hapusPembatalanPesanan({ tx, id, pengguna, jenis }: KonteksHapus) {
  const { pesananId } = await tx.pembatalanPesanan.findUniqueOrThrow({ where: { id }, select: { pesananId: true } });
  await kunciUangMukaPesanan(tx, pesananId);
  await kunciBarisPesananPenjualan(tx, pesananId);
  const d = await tx.pembatalanPesanan.findUniqueOrThrow({ where: { id }, include: { hangus: true, pesanan: { select: { nomor: true } } } });
  for (const h of d.hangus) await tx.uangMukaPelanggan.update({ where: { id: h.uangMukaId }, data: { jumlahDipakai: { decrement: h.jumlah } } });
  await tx.pembatalanPesanan.delete({ where: { id } });
  await tx.pesananPenjualan.update({ where: { id: pesananId }, data: { status: d.statusSebelum } });
  await hapusJurnal(tx, d.jurnalId);
  await catatLog(tx, pengguna, jenis, d.nomor, `${d.pesanan.nomor} aktif lagi${d.hangus.length ? "; pendapatan DP hangus dibalik dan uang mukanya bisa dipakai lagi" : ""}`);
}

async function hapusPengiriman({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.pengirimanPesanan.findUniqueOrThrow({
    where: { id },
    include: { baris: { include: { barang: { select: { jenis: true, kode: true, nama: true } } } }, pesanan: { select: { nomor: true } }, faktur: true },
  });
  await kunciBarisPesananPenjualan(tx, d.pesananId, d.baris.map((b) => b.barisPesananId));
  await kunciStokBaris(tx, d.baris.filter((b) => b.barang.jenis === "BARANG"), d.gudangId, true);
  const fakturPesanan = await tx.fakturPenjualan.findMany({ where: { pesananId: d.pesananId }, select: { nomor: true, tanggal: true } });
  const fakturSetelah = fakturPesanan.filter((f) => f.tanggal >= d.tanggal);
  if (fakturSetelah.length) {
    throw new Error(`Faktur ${daftarNomor(fakturSetelah)} dibuat setelah ${d.nomor} dan sudah mengakui HPP-nya; hapus faktur itu dulu`);
  }
  const pemakai = await tx.fakturPenjualan.findMany({ where: { baris: { some: { konsumsiSj: { some: { barisPengiriman: { pengirimanId: id } } } } } }, select: { nomor: true } });
  if (pemakai.length) throw new Error(`Faktur ${daftarNomor(pemakai)} sudah mengakui HPP ${d.nomor}; hapus faktur itu dulu`);
  for (const b of urutBarang(d.baris)) {
    if (b.barang.jenis === "BARANG") {
      await tambahStok(tx, b.barangId, d.gudangId, D(b.jumlah));
      await ubahNilaiStok(tx, b.barangId, D(b.jumlah), kali(b.jumlah, b.hargaPokok));
    }
    await tx.barisPesananPenjualan.update({ where: { id: b.barisPesananId }, data: { jumlahTerkirim: { decrement: b.jumlah } } });
  }
  await tx.fakturPenjualan.updateMany({ where: { pengirimanId: id }, data: { pengirimanId: null } });
  await tx.barisPengiriman.deleteMany({ where: { pengirimanId: id } });
  await tx.pengirimanPesanan.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await segarkanStatusPesananPenjualan(tx, d.pesananId);
  await catatLog(tx, pengguna, jenis, d.nomor, `Stok dikembalikan ke gudang, progres pesanan ${d.pesanan.nomor} dikurangi, jurnal SJ dihapus`);
}

async function hapusFaktur({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.fakturPenjualan.findUniqueOrThrow({
    where: { id },
    include: {
      penerimaan: true,
      retur: true,
      baris: { orderBy: [{ urutan: "asc" }, { id: "asc" }], include: { barang: { select: { jenis: true } } } },
    },
  });
  if (d.penerimaan.length) throw new Error(`${d.nomor} sudah punya penerimaan ${daftarNomor(d.penerimaan)}; hapus itu dulu`);
  if (d.retur.length) throw new Error(`${d.nomor} sudah punya retur ${daftarNomor(d.retur)}; hapus itu dulu`);
  if (d.pesananId) await kunciBarisPesananPenjualan(tx, d.pesananId);
  const [fakturPesanan, sjPesanan, catatan] = await Promise.all([
    d.pesananId ? tx.fakturPenjualan.findMany({ where: { pesananId: d.pesananId }, select: { id: true, nomor: true, tanggal: true } }) : [],
    d.pesananId ? tx.pengirimanPesanan.findMany({ where: { pesananId: d.pesananId }, select: { id: true, nomor: true, tanggal: true } }) : [],
    tx.konsumsiSuratJalan.findMany({ where: { barisFaktur: { fakturId: id } }, orderBy: [{ barisPengirimanId: "asc" }, { id: "asc" }], include: { barisPengiriman: { select: { pengirimanId: true } } } }),
  ]);
  const lebihBaru = fakturPesanan.filter((f) => f.id !== id && f.tanggal > d.tanggal);
  if (lebihBaru.length) throw new Error(`Hapus faktur yang lebih baru dulu (${daftarNomor(lebihBaru)}) agar pengakuan HPP bisa dibalik urut`);
  const sjDikonsumsi = new Set(catatan.map((c) => c.barisPengiriman.pengirimanId));
  const sjSetelah = sjPesanan.filter((s) => s.tanggal > d.tanggal && !sjDikonsumsi.has(s.id));
  if (sjSetelah.length) throw new Error(`Surat jalan ${daftarNomor(sjSetelah)} dibuat setelah ${d.nomor}; hapus itu dulu`);
  for (const b of d.baris) {
    if (!d.pesananId) continue;
    const pesanTidakCocok = `Progres faktur baris pesanan lebih kecil dari jumlah ${d.nomor}; data pesanan tidak cocok, periksa dulu sebelum menghapus`;
    if (b.barisPesananId) {
      const { count } = await tx.barisPesananPenjualan.updateMany({ where: { id: b.barisPesananId, jumlahDifaktur: { gte: b.jumlah } }, data: { jumlahDifaktur: { decrement: b.jumlah } } });
      if (count !== 1) throw new Error(pesanTidakCocok);
      continue;
    }
    const kandidat = await tx.barisPesananPenjualan.findMany({
      where: { pesananId: d.pesananId, barangId: b.barangId },
      orderBy: [{ urutan: "desc" }, { id: "desc" }],
      select: { id: true, jumlahDifaktur: true },
    });
    if (kandidat.length === 0) continue;
    let sisa = D(b.jumlah);
    if (jumlahkan(kandidat.map((k) => k.jumlahDifaktur)).lt(sisa)) throw new Error(pesanTidakCocok);
    for (const k of kandidat) {
      if (sisa.lte(0)) break;
      const ambil = terkecil(D(k.jumlahDifaktur), sisa);
      if (ambil.lte(0)) continue;
      const { count } = await tx.barisPesananPenjualan.updateMany({ where: { id: k.id, jumlahDifaktur: { gte: ambil } }, data: { jumlahDifaktur: { decrement: ambil } } });
      if (count !== 1) throw new Error(pesanTidakCocok);
      sisa = sisa.minus(ambil);
    }
  }
  if (d.konsumsiSjTercatat) {
    await kunciBarisSuratJalan(tx, catatan.map((c) => c.barisPengirimanId));
    for (const c of catatan) {
      const { count } = await tx.barisPengiriman.updateMany({ where: { id: c.barisPengirimanId, jumlahDifaktur: { gte: c.jumlah } }, data: { jumlahDifaktur: { decrement: c.jumlah } } });
      if (count !== 1) throw new Error(`Catatan konsumsi ${d.nomor} tidak cocok dengan surat jalan (jumlah difaktur baris SJ lebih kecil); periksa integritas data sebelum menghapus`);
    }
  } else if (d.pesananId) {
    await kunciBarisSuratJalanPesanan(tx, d.pesananId);
    const adaFakturLain = fakturPesanan.some((f) => f.id !== id);
    const tercatat = new Map(
      (await tx.konsumsiSuratJalan.groupBy({ by: ["barisPengirimanId"], where: { barisPengiriman: { pengiriman: { pesananId: d.pesananId } } }, _sum: { jumlah: true } })).map((g) => [g.barisPengirimanId, D(g._sum.jumlah ?? 0)]),
    );
    for (const b of d.baris) {
      if (b.barang.jenis !== "BARANG") continue;
      let sisa = D(b.jumlah);
      let nilai = D(0);
      const batasNilai = D(b.nilaiTransit);
      const whereSj = b.barisPesananId ? { barisPesananId: b.barisPesananId, pengiriman: { pesananId: d.pesananId } } : { barangId: b.barangId, pengiriman: { pesananId: d.pesananId } };
      const barisSj = await tx.barisPengiriman.findMany({ where: whereSj, orderBy: [{ pengiriman: { tanggal: "desc" } }, { id: "desc" }] });
      for (const sj of barisSj) {
        if (sisa.lte(0)) break;
        if (adaFakturLain && nilai.gte(batasNilai)) break;
        let bisa = terkecil(D(sj.jumlahDifaktur).minus(tercatat.get(sj.id) ?? 0), sisa);
        const hargaPokok = D(sj.hargaPokok);
        if (adaFakturLain && hargaPokok.gt(0)) bisa = terkecil(bisa, batasNilai.minus(nilai).div(hargaPokok).toDecimalPlaces(2, Prisma.Decimal.ROUND_DOWN));
        if (bisa.lte(0)) continue;
        const { count } = await tx.barisPengiriman.updateMany({ where: { id: sj.id, jumlahDifaktur: { gte: bisa } }, data: { jumlahDifaktur: { decrement: bisa } } });
        if (count !== 1) throw new Error(`Surat jalan pesanan ${d.nomor} berubah saat dihapus; muat ulang halaman lalu coba lagi`);
        sisa = sisa.minus(bisa);
        nilai = nilai.plus(kali(bisa, hargaPokok));
      }
    }
  }
  const pemakaian = await tx.pemakaianUangMuka.findMany({ where: { fakturId: id } });
  for (const p of pemakaian) {
    await tx.uangMukaPelanggan.update({ where: { id: p.uangMukaId }, data: { jumlahDipakai: { decrement: p.jumlah } } });
  }
  await tx.pemakaianUangMuka.deleteMany({ where: { fakturId: id } });
  await tx.barisFakturPenjualan.deleteMany({ where: { fakturId: id } });
  await tx.fakturPenjualan.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await catatLog(tx, pengguna, jenis, d.nomor, pemakaian.length ? "Piutang, uang muka dipakai, pendapatan, PPN, dan HPP dibalik; progres faktur pesanan dikurangi" : "Piutang, pendapatan, PPN, dan HPP dibalik; progres faktur pesanan dikurangi");
}

async function hapusPenerimaan({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.penerimaanPenjualan.findUniqueOrThrow({ where: { id } });
  await kunciFakturPenjualan(tx, d.fakturId);
  await tx.penerimaanPenjualan.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await segarkanStatusFakturPenjualan(tx, d.fakturId);
  await catatLog(tx, pengguna, jenis, d.nomor, "Kas/bank dan piutang dibalik; status faktur dihitung ulang");
}

async function hapusUangMuka({ tx, id, pengguna, jenis }: KonteksHapus) {
  const { pesananId } = await tx.uangMukaPelanggan.findUniqueOrThrow({ where: { id }, select: { pesananId: true } });
  await kunciUangMukaPesanan(tx, pesananId);
  const d = await tx.uangMukaPelanggan.findUniqueOrThrow({ where: { id }, include: { pemakaian: { include: { faktur: { select: { nomor: true } } } }, hangus: { select: { pembatalan: { select: { nomor: true } } } } } });
  if (d.hangus) throw new Error(`${d.nomor} sudah menjadi pendapatan lewat pembatalan ${d.hangus.pembatalan.nomor}; hapus pembatalan itu dulu`);
  if (D(d.jumlahDipakai).gt(0)) throw new Error(`${d.nomor} sudah dipakai faktur ${daftarNomor(d.pemakaian.map((p) => p.faktur))}; hapus faktur itu dulu`);
  await tx.uangMukaPelanggan.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await catatLog(tx, pengguna, jenis, d.nomor, "Kas/bank dan uang muka pelanggan dibalik");
}

async function hapusReturPenjualan({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.returPenjualan.findUniqueOrThrow({ where: { id }, include: { baris: { include: { barang: { select: { jenis: true } } } } } });
  await kunciFakturPenjualan(tx, d.fakturId);
  const pengembalian = await tx.pengembalianReturPenjualan.findMany({ where: { returId: id }, select: { nomor: true }, orderBy: { nomor: "asc" } });
  if (pengembalian.length) throw new Error(`${d.nomor} sudah punya pengembalian uang ${daftarNomor(pengembalian)}; hapus itu dulu`);
  const label = await labelBarang(tx, d.baris.map((b) => b.barangId));
  await kunciStokBaris(tx, d.baris.filter((b) => b.barang.jenis === "BARANG"), d.gudangId);
  for (const b of urutBarang(d.baris)) {
    if (b.barang.jenis === "BARANG") {
      await kurangiStok(tx, b.barangId, d.gudangId, D(b.jumlah), label.get(b.barangId) ?? b.barangId);
      await ubahNilaiStok(tx, b.barangId, D(b.jumlah).neg(), kali(b.jumlah, b.hargaPokok).neg());
    }
  }
  await tx.barisReturPenjualan.deleteMany({ where: { returId: id } });
  await tx.returPenjualan.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await segarkanStatusFakturPenjualan(tx, d.fakturId);
  await catatLog(tx, pengguna, jenis, d.nomor, "Barang retur dikeluarkan lagi dari gudang, jurnal retur dihapus, status faktur dihitung ulang");
}

async function hapusPengembalianReturPenjualan({ tx, id, pengguna, jenis }: KonteksHapus) {
  const { fakturId } = await tx.pengembalianReturPenjualan.findUniqueOrThrow({ where: { id }, select: { fakturId: true } });
  await kunciFakturPenjualan(tx, fakturId);
  const d = await tx.pengembalianReturPenjualan.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await catatLog(tx, pengguna, jenis, d.nomor, "Kas/bank dan piutang dibalik; uang retur kembali tercatat belum dikembalikan");
}

export const HAPUS_PENJUALAN = {
  penawaran: hapusPenawaran,
  pesanan: hapusPesanan,
  pembatalanPesanan: hapusPembatalanPesanan,
  pengiriman: hapusPengiriman,
  faktur: hapusFaktur,
  penerimaan: hapusPenerimaan,
  uangMuka: hapusUangMuka,
  returPenjualan: hapusReturPenjualan,
  pengembalianReturPenjualan: hapusPengembalianReturPenjualan,
} satisfies Partial<Record<JenisDokumen, PenghapusDokumen>>;
