process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { formulir, jalankan, pastikan } from "./bantuan";
import { buatFaktur } from "../src/lib/aksi/penjualan/pengirimanFaktur";
import { buatPenerimaan } from "../src/lib/aksi/penjualan/penerimaanUangMuka";
import { buatPesanan } from "../src/lib/aksi/penjualan/penawaranPesanan";
import { buatRetur } from "../src/lib/aksi/penjualan/retur";
import { buatFakturPembelian, buatPembayaranPembelian, buatPesananPembelian } from "../src/lib/aksi/pembelian";
import { hapusDokumen } from "../src/lib/aksi/hapusDokumen";
import { periksaSinkron } from "../src/lib/sinkron";

const HARGA = 1_000_000;

async function main() {
  const pelanggan = await db.pelanggan.findFirstOrThrow({ where: { mataUangId: null } });
  const pemasok = await db.pemasok.findFirstOrThrow({ where: { mataUangId: null } });
  const jasa = await db.barang.findFirstOrThrow({ where: { jenis: "JASA", perusahaanId: "utama" } });
  const gudang = await db.gudang.findFirstOrThrow({ where: { OR: [{ perusahaanId: "utama" }, { perusahaanId: null }] } });
  const kas = await db.akun.findFirstOrThrow({ where: { kasBank: true, kelompok: false, OR: [{ perusahaanId: "utama" }, { perusahaanId: null }] } });
  const pemetaan = await db.pemetaanAkun.findUniqueOrThrow({ where: { id: "default" } });
  const baris = [{ barangId: jasa.id, jumlah: 2, harga: HARGA / 2 }];
  const awal = await periksaSinkron();
  pastikan(awal.piutang.sinkron && awal.hutang.sinkron, "keadaan awal sinkron");

  await jalankan("pesanan", () => buatPesanan(formulir({ pelangganId: pelanggan.id, baris })));
  const pesanan = await db.pesananPenjualan.findFirstOrThrow({ orderBy: { nomor: "desc" } });
  await jalankan("faktur", () => buatFaktur(formulir({ pesananId: pesanan.id, ppnPersen: 0, baris })));
  const faktur = await db.fakturPenjualan.findFirstOrThrow({ where: { pesananId: pesanan.id }, include: { baris: true } });
  await jalankan("penerimaan", () => buatPenerimaan(formulir({ fakturId: faktur.id, akunId: kas.id, jumlah: HARGA })));
  const terima = await db.penerimaanPenjualan.findFirstOrThrow({ where: { fakturId: faktur.id } });
  await jalankan("pesanan pembelian", () => buatPesananPembelian(formulir({ pemasokId: pemasok.id, baris })));
  const po = await db.pesananPembelian.findFirstOrThrow({ orderBy: { nomor: "desc" } });
  await jalankan("faktur pembelian", () => buatFakturPembelian(formulir({ pesananId: po.id, ppnPersen: 0, baris })));
  const fakturBeli = await db.fakturPembelian.findFirstOrThrow({ where: { pesananId: po.id } });
  await jalankan("pembayaran", () => buatPembayaranPembelian(formulir({ fakturId: fakturBeli.id, akunId: kas.id, jumlah: HARGA })));
  const bayar = await db.pembayaranPembelian.findFirstOrThrow({ where: { fakturId: fakturBeli.id } });

  const sebut = async (sisi: "piutang" | "hutang", nomor: string, potongan: string) => {
    for (const opsi of [{}, { perusahaanId: "utama" }]) {
      const s = await periksaSinkron(db, opsi);
      const lain = sisi === "piutang" ? "hutang" : "piutang";
      pastikan(!s[sisi].sinkron && s[sisi].masalah?.some((m) => m.includes(nomor) && m.includes(potongan)), `${sisi} dilaporkan tidak sinkron dan menyebut ${nomor} (${potongan})${opsi.perusahaanId ? " per perusahaan" : ""}`);
      pastikan(s[lain].sinkron, `${lain} tidak ikut ditandai`);
      pastikan(s[sisi].selisih.abs().lte(1), "selisih buku besar tetap nol, jadi hanya pemeriksaan per dokumen yang menangkapnya");
    }
  };
  const lengkap = async (ket: string) => {
    const s = await periksaSinkron();
    pastikan(s.piutang.sinkron && s.hutang.sinkron && !s.piutang.masalah && !s.hutang.masalah, `${ket} tidak dilaporkan bermasalah`);
  };
  await lengkap("faktur yang lunas tepat");

  const ubahBayar = async (sisi: "jual" | "beli", jumlah: number) => {
    const jurnalId = (sisi === "jual" ? terima.jurnalId : bayar.jurnalId)!;
    const akunLawan = sisi === "jual" ? pemetaan.piutangUsahaId : pemetaan.utangUsahaId;
    const kredit = sisi === "jual";
    await db.$transaction([
      sisi === "jual" ? db.penerimaanPenjualan.update({ where: { id: terima.id }, data: { jumlah } }) : db.pembayaranPembelian.update({ where: { id: bayar.id }, data: { jumlah } }),
      db.barisJurnal.updateMany({ where: { jurnalId, akunId: akunLawan }, data: kredit ? { kredit: jumlah } : { debit: jumlah } }),
      db.barisJurnal.updateMany({ where: { jurnalId, akunId: kas.id }, data: kredit ? { debit: jumlah } : { kredit: jumlah } }),
    ]);
  };
  await ubahBayar("jual", HARGA + 250_000);
  await sebut("piutang", faktur.nomor, "melebihi totalnya");
  await ubahBayar("jual", HARGA);
  await ubahBayar("beli", HARGA + 250_000);
  await sebut("hutang", fakturBeli.nomor, "melebihi totalnya");
  await ubahBayar("beli", HARGA);
  await lengkap("sesudah jumlah dibetulkan");

  await db.fakturPenjualan.update({ where: { id: faktur.id }, data: { status: "DIBATALKAN" } });
  await sebut("piutang", faktur.nomor, "belum sah tetapi punya pembayaran");
  await db.fakturPenjualan.update({ where: { id: faktur.id }, data: { status: "LUNAS", statusPersetujuan: "DRAFT" } });
  const draf = await periksaSinkron();
  pastikan(!draf.piutang.sinkron && draf.piutang.masalah?.some((m) => m.includes(faktur.nomor)), "faktur DRAFT yang punya penerimaan dilaporkan");
  await db.fakturPenjualan.update({ where: { id: faktur.id }, data: { statusPersetujuan: "DISETUJUI" } });

  await jalankan("retur sesudah lunas", () => buatRetur(formulir({ fakturId: faktur.id, gudangId: gudang.id, baris: [{ barisFakturId: faktur.baris[0].id, barangId: jasa.id, jumlah: 1 }] })));
  await lengkap("retur sesudah lunas (kelebihan milik pelanggan yang sah)");

  const retur = await db.returPenjualan.findFirstOrThrow({ where: { fakturId: faktur.id } });
  for (const [jenis, id] of [["returPenjualan", retur.id], ["penerimaan", terima.id], ["faktur", faktur.id], ["pesanan", pesanan.id], ["pembayaran", bayar.id], ["fakturPembelian", fakturBeli.id], ["pesananPembelian", po.id]] as const) await jalankan(`hapus ${jenis}`, () => hapusDokumen(jenis, id));
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
