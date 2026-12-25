import { D, kali, jumlahkan } from "@/lib/uang";
import { kunciBarangUrut, kurangiStok, tambahStok, labelBarang, ubahNilaiStok, sesuaikanHargaRata, urutBarang } from "@/lib/stok";
import { pastikanPengembalianTertutup } from "@/lib/pengembalianRetur";
import { kunciBarisPesananPembelian, kunciFakturPembelian } from "@/lib/kunciDokumen";
import { statusFaktur } from "@/lib/statusFaktur";
import { hapusJurnal, catatLog, daftarNomor, kunciStokBaris, type Tx, type JenisDokumen, type KonteksHapus, type PenghapusDokumen } from "@/lib/hapus/bersama";

async function segarkanStatusFakturPembelian(tx: Tx, fakturId: string) {
  const f = await tx.fakturPembelian.findUniqueOrThrow({ where: { id: fakturId }, include: { pembayaran: true, retur: true } });
  const status = statusFaktur(D(f.total), jumlahkan(f.pembayaran.map((p) => D(p.jumlah).plus(p.potonganPajak))), jumlahkan(f.retur.map((r) => r.total)));
  await tx.fakturPembelian.update({ where: { id: fakturId }, data: { status } });
  await pastikanPengembalianTertutup(tx, "beli", fakturId);
}

async function segarkanStatusPesananPembelian(tx: Tx, pesananId: string) {
  const baris = await tx.barisPesananPembelian.findMany({ where: { pesananId } });
  const semua = baris.every((l) => D(l.jumlahDiterima).gte(l.jumlah));
  const ada = baris.some((l) => D(l.jumlahDiterima).gt(0));
  await tx.pesananPembelian.update({ where: { id: pesananId }, data: { status: semua ? "DIPROSES" : ada ? "SEBAGIAN" : "DRAF" } });
}

async function hapusPesananPembelian({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.pesananPembelian.findUniqueOrThrow({ where: { id }, include: { penerimaanBarang: true, faktur: true } });
  if (d.penerimaanBarang.length) throw new Error(`${d.nomor} sudah punya terima barang ${daftarNomor(d.penerimaanBarang)}; hapus itu dulu`);
  if (d.faktur.length) throw new Error(`${d.nomor} sudah punya faktur ${daftarNomor(d.faktur)}; hapus itu dulu`);
  await tx.barisPesananPembelian.deleteMany({ where: { pesananId: id } });
  await tx.pesananPembelian.delete({ where: { id } });
  await catatLog(tx, pengguna, jenis, d.nomor, "Pesanan pembelian dihapus");
}

async function hapusPenerimaanBarang({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.penerimaanBarang.findUniqueOrThrow({ where: { id }, include: { baris: { include: { barang: { select: { jenis: true } } } } } });
  await kunciBarisPesananPembelian(tx, d.pesananId);
  const label = await labelBarang(tx, d.baris.map((b) => b.barangId));
  await kunciStokBaris(tx, d.baris.filter((b) => b.barang.jenis === "BARANG"), d.gudangId);
  for (const b of urutBarang(d.baris)) {
    if (b.barang.jenis === "BARANG") {
      await kurangiStok(tx, b.barangId, d.gudangId, D(b.jumlah), label.get(b.barangId) ?? b.barangId);
      await ubahNilaiStok(tx, b.barangId, D(b.jumlah).neg(), kali(b.jumlah, b.hargaSatuan).neg());
    }
    await tx.barisPesananPembelian.update({ where: { id: b.barisPesananId }, data: { jumlahDiterima: { decrement: b.jumlah } } });
  }
  await tx.fakturPembelian.updateMany({ where: { penerimaanId: id }, data: { penerimaanId: null } });
  await tx.barisPenerimaanBarang.deleteMany({ where: { penerimaanId: id } });
  await tx.penerimaanBarang.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await segarkanStatusPesananPembelian(tx, d.pesananId);
  await catatLog(tx, pengguna, jenis, d.nomor, "Stok dikeluarkan lagi, progres pesanan dikurangi, jurnal TB dihapus");
}

async function hapusFakturPembelian({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.fakturPembelian.findUniqueOrThrow({
    where: { id },
    include: { pembayaran: true, retur: true, baris: { include: { barang: { select: { jenis: true } } } }, pesanan: { include: { baris: true } } },
  });
  if (d.pembayaran.length) throw new Error(`${d.nomor} sudah punya pembayaran ${daftarNomor(d.pembayaran)}; hapus itu dulu`);
  if (d.retur.length) throw new Error(`${d.nomor} sudah punya retur ${daftarNomor(d.retur)}; hapus itu dulu`);
  if (d.pesananId) await kunciBarisPesananPembelian(tx, d.pesananId);
  await kunciBarangUrut(tx, d.baris.map((b) => b.barangId));
  for (const b of urutBarang(d.baris)) {
    if (d.pesananId) {
      const bp = d.pesanan?.baris.find((ol) => ol.barangId === b.barangId);
      if (bp) {
        await tx.barisPesananPembelian.update({ where: { id: bp.id }, data: { jumlahDifaktur: { decrement: b.jumlah } } });
        if (b.barang.jenis === "BARANG") await sesuaikanHargaRata(tx, b.barangId, kali(b.jumlah, D(b.harga).minus(bp.harga)).neg());
      }
    }
  }
  await tx.barisFakturPembelian.deleteMany({ where: { fakturId: id } });
  await tx.fakturPembelian.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await catatLog(tx, pengguna, jenis, d.nomor, "Hutang, PPN masukan, beban/persediaan dibalik; progres faktur pesanan dikurangi");
}

async function hapusPembayaran({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.pembayaranPembelian.findUniqueOrThrow({ where: { id } });
  await kunciFakturPembelian(tx, d.fakturId);
  await tx.pembayaranPembelian.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await segarkanStatusFakturPembelian(tx, d.fakturId);
  await catatLog(tx, pengguna, jenis, d.nomor, "Kas/bank dan hutang dibalik; status faktur dihitung ulang");
}

async function hapusReturPembelian({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.returPembelian.findUniqueOrThrow({ where: { id }, include: { baris: { include: { barang: { select: { jenis: true } } } } } });
  await kunciFakturPembelian(tx, d.fakturId);
  const pengembalian = await tx.pengembalianReturPembelian.findMany({ where: { returId: id }, select: { nomor: true }, orderBy: { nomor: "asc" } });
  if (pengembalian.length) throw new Error(`${d.nomor} sudah punya pengembalian uang ${daftarNomor(pengembalian)}; hapus itu dulu`);
  await kunciStokBaris(tx, d.baris.filter((b) => b.barang.jenis === "BARANG"), d.gudangId, true);
  for (const b of urutBarang(d.baris)) {
    if (b.barang.jenis === "BARANG") {
      await tambahStok(tx, b.barangId, d.gudangId, D(b.jumlah));
      await ubahNilaiStok(tx, b.barangId, D(b.jumlah), kali(b.jumlah, b.hargaPokok));
    }
  }
  await tx.barisReturPembelian.deleteMany({ where: { returId: id } });
  await tx.returPembelian.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await segarkanStatusFakturPembelian(tx, d.fakturId);
  await catatLog(tx, pengguna, jenis, d.nomor, "Barang retur dikembalikan ke gudang, jurnal retur dihapus, status faktur dihitung ulang");
}

async function hapusPengembalianReturPembelian({ tx, id, pengguna, jenis }: KonteksHapus) {
  const { fakturId } = await tx.pengembalianReturPembelian.findUniqueOrThrow({ where: { id }, select: { fakturId: true } });
  await kunciFakturPembelian(tx, fakturId);
  const d = await tx.pengembalianReturPembelian.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await catatLog(tx, pengguna, jenis, d.nomor, "Kas/bank dan hutang dibalik; uang retur kembali tercatat belum diterima");
}

export const HAPUS_PEMBELIAN = {
  pesananPembelian: hapusPesananPembelian,
  penerimaanBarang: hapusPenerimaanBarang,
  fakturPembelian: hapusFakturPembelian,
  pembayaran: hapusPembayaran,
  returPembelian: hapusReturPembelian,
  pengembalianReturPembelian: hapusPengembalianReturPembelian,
} satisfies Partial<Record<JenisDokumen, PenghapusDokumen>>;
