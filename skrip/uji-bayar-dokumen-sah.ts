process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { aturPersetujuan, formulir, harusDitolak, jalankan, pastikan } from "./bantuan";
import { buatFaktur } from "../src/lib/aksi/penjualan/pengirimanFaktur";
import { buatPenerimaan, buatUangMuka } from "../src/lib/aksi/penjualan/penerimaanUangMuka";
import { buatPesanan } from "../src/lib/aksi/penjualan/penawaranPesanan";
import { buatRetur } from "../src/lib/aksi/penjualan/retur";
import { buatFakturPembelian, buatPembayaranPembelian, buatPesananPembelian, buatReturPembelian } from "../src/lib/aksi/pembelian";
import { hapusDokumen } from "../src/lib/aksi/hapusDokumen";
import type { StatusPersetujuan } from "../src/prisma-klien/enums";

const HARGA = 1_000_000;
const TIDAK_SAH: [StatusPersetujuan, string][] = [["DRAFT", "belum disetujui"], ["MENUNGGU", "belum disetujui"], ["DITOLAK", "ditolak saat persetujuan"]];

async function main() {
  const pelanggan = await db.pelanggan.findFirstOrThrow();
  const pemasok = await db.pemasok.findFirstOrThrow();
  const jasa = await db.barang.findFirstOrThrow({ where: { jenis: "JASA", perusahaanId: "utama" } });
  const gudang = await db.gudang.findFirstOrThrow({ where: { OR: [{ perusahaanId: "utama" }, { perusahaanId: null }] } });
  const kas = await db.akun.findFirstOrThrow({ where: { kasBank: true, kelompok: false, OR: [{ perusahaanId: "utama" }, { perusahaanId: null }] } });
  const baris = [{ barangId: jasa.id, jumlah: 1, harga: HARGA }];

  aturPersetujuan(true);
  await jalankan("pesanan penjualan", () => buatPesanan(formulir({ pelangganId: pelanggan.id, baris })));
  const pesanan = await db.pesananPenjualan.findFirstOrThrow({ orderBy: { nomor: "desc" } });
  await jalankan("faktur penjualan belum disetujui", () => buatFaktur(formulir({ pesananId: pesanan.id, baris })));
  const faktur = await db.fakturPenjualan.findFirstOrThrow({ where: { pesananId: pesanan.id }, include: { baris: true } });
  await jalankan("pesanan pembelian", () => buatPesananPembelian(formulir({ pemasokId: pemasok.id, baris })));
  const po = await db.pesananPembelian.findFirstOrThrow({ orderBy: { nomor: "desc" } });
  await jalankan("faktur pembelian belum disetujui", () => buatFakturPembelian(formulir({ pesananId: po.id, baris })));
  const fakturBeli = await db.fakturPembelian.findFirstOrThrow({ where: { pesananId: po.id } });
  aturPersetujuan(false);

  const bayar = () => buatPenerimaan(formulir({ fakturId: faktur.id, akunId: kas.id, jumlah: 100_000 }));
  const retur = () => buatRetur(formulir({ fakturId: faktur.id, gudangId: gudang.id, baris: [{ barisFakturId: faktur.baris[0].id, barangId: jasa.id, jumlah: 1 }] }));
  const bayarBeli = () => buatPembayaranPembelian(formulir({ fakturId: fakturBeli.id, akunId: kas.id, jumlah: 100_000 }));
  const returBeli = () => buatReturPembelian(formulir({ fakturId: fakturBeli.id, gudangId: gudang.id, baris: [{ barangId: jasa.id, jumlah: 1 }] }));
  const jurnalAwal = await db.jurnal.count();

  for (const [statusPersetujuan, pesan] of TIDAK_SAH) {
    await db.fakturPenjualan.update({ where: { id: faktur.id }, data: { statusPersetujuan } });
    await db.fakturPembelian.update({ where: { id: fakturBeli.id }, data: { statusPersetujuan } });
    await harusDitolak(`penerimaan faktur ${statusPersetujuan}`, bayar, pesan);
    await harusDitolak(`retur penjualan faktur ${statusPersetujuan}`, retur, pesan);
    await harusDitolak(`pembayaran pembelian faktur ${statusPersetujuan}`, bayarBeli, pesan);
    await harusDitolak(`retur pembelian faktur ${statusPersetujuan}`, returBeli, pesan);
  }
  await db.fakturPenjualan.update({ where: { id: faktur.id }, data: { statusPersetujuan: "DISETUJUI", status: "DIBATALKAN" } });
  await db.fakturPembelian.update({ where: { id: fakturBeli.id }, data: { statusPersetujuan: "DISETUJUI", status: "DIBATALKAN" } });
  for (const [label, kerja] of [["penerimaan", bayar], ["retur penjualan", retur], ["pembayaran pembelian", bayarBeli], ["retur pembelian", returBeli]] as const) {
    await harusDitolak(`${label} faktur dibatalkan`, kerja, "sudah dibatalkan");
  }

  await jalankan("pesanan kedua", () => buatPesanan(formulir({ pelangganId: pelanggan.id, baris })));
  const batal = await db.pesananPenjualan.findFirstOrThrow({ orderBy: { nomor: "desc" } });
  await db.pesananPenjualan.update({ where: { id: batal.id }, data: { status: "DIBATALKAN" } });
  await harusDitolak("uang muka atas pesanan dibatalkan", () => buatUangMuka(formulir({ pesananId: batal.id, akunId: kas.id, jumlah: 100_000 })), "sudah dibatalkan");
  await harusDitolak("faktur atas pesanan dibatalkan", () => buatFaktur(formulir({ pesananId: batal.id, baris })), "sudah dibatalkan");
  pastikan((await db.jurnal.count()) === jurnalAwal, "tidak ada jurnal yang tercatat dari kiriman yang ditolak");

  await db.fakturPenjualan.update({ where: { id: faktur.id }, data: { status: "DRAF" } });
  await db.fakturPembelian.update({ where: { id: fakturBeli.id }, data: { status: "DRAF" } });
  await jalankan("penerimaan faktur yang sudah disetujui", bayar);
  await jalankan("pembayaran pembelian faktur yang sudah disetujui", bayarBeli);

  const terima = await db.penerimaanPenjualan.findFirstOrThrow({ where: { fakturId: faktur.id } });
  const keluar = await db.pembayaranPembelian.findFirstOrThrow({ where: { fakturId: fakturBeli.id } });
  pastikan(Number(terima.jumlah) === 100_000 && Number(keluar.jumlah) === 100_000, "pembayaran sah tersimpan utuh");
  for (const [jenis, id] of [["penerimaan", terima.id], ["pembayaran", keluar.id], ["faktur", faktur.id], ["fakturPembelian", fakturBeli.id], ["pesanan", pesanan.id], ["pesanan", batal.id], ["pesananPembelian", po.id]] as const) {
    await jalankan(`hapus ${jenis}`, () => hapusDokumen(jenis, id));
  }
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
