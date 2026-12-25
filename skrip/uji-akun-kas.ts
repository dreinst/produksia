process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { aturPersetujuan, formulir, harusDitolak, jalankan, pastikan } from "./bantuan";
import { buatFaktur } from "../src/lib/aksi/penjualan/pengirimanFaktur";
import { buatPenerimaan, buatUangMuka } from "../src/lib/aksi/penjualan/penerimaanUangMuka";
import { buatPesanan } from "../src/lib/aksi/penjualan/penawaranPesanan";
import { buatFakturPembelian, buatPembayaranPembelian, buatPesananPembelian } from "../src/lib/aksi/pembelian";
import { buatKasKeluar, buatKasMasuk } from "../src/lib/aksi/jurnal";
import { hapusDokumen } from "../src/lib/aksi/hapusDokumen";
import { daftarAkunKasBank } from "../src/lib/baganAkun";

const KODE = "UJIAK";

async function main() {
  const pelanggan = await db.pelanggan.findFirstOrThrow({ where: { mataUangId: null } });
  const pemasok = await db.pemasok.findFirstOrThrow({ where: { mataUangId: null } });
  const jasa = await db.barang.findFirstOrThrow({ where: { jenis: "JASA", perusahaanId: "utama" } });
  const lain = await db.perusahaan.findFirstOrThrow({ where: { id: { not: "utama" }, aktif: true } });
  const beban = await db.akun.findFirstOrThrow({ where: { jenis: "BEBAN", kelompok: false, OR: [{ perusahaanId: "utama" }, { perusahaanId: null }] } });
  const sah = (await daftarAkunKasBank(db, "utama"))[0]!;

  await db.akun.deleteMany({ where: { kode: { startsWith: KODE } } });
  const akun = {
    bukanKas: await db.akun.create({ data: { kode: `${KODE}-PERLENGKAPAN`, nama: "Perlengkapan Uji", jenis: "ASET" } }),
    kelompok: await db.akun.create({ data: { kode: `${KODE}-KELOMPOK`, nama: "Kelompok Kas Uji", jenis: "ASET", kasBank: true, kelompok: true } }),
    milikLain: await db.akun.create({ data: { kode: `${KODE}-LAIN`, nama: "Bank Perusahaan Lain Uji", jenis: "ASET", kasBank: true, perusahaanId: lain.id } }),
  };
  const baris = [{ barangId: jasa.id, jumlah: 1, harga: 1_000_000 }];
  await jalankan("pesanan", () => buatPesanan(formulir({ pelangganId: pelanggan.id, baris })));
  const pesanan = await db.pesananPenjualan.findFirstOrThrow({ orderBy: { nomor: "desc" } });
  await jalankan("faktur", () => buatFaktur(formulir({ pesananId: pesanan.id, baris })));
  const faktur = await db.fakturPenjualan.findFirstOrThrow({ where: { pesananId: pesanan.id } });
  await jalankan("pesanan terbuka", () => buatPesanan(formulir({ pelangganId: pelanggan.id, baris })));
  const terbuka = await db.pesananPenjualan.findFirstOrThrow({ orderBy: { nomor: "desc" } });
  await jalankan("pesanan pembelian", () => buatPesananPembelian(formulir({ pemasokId: pemasok.id, baris })));
  const po = await db.pesananPembelian.findFirstOrThrow({ orderBy: { nomor: "desc" } });
  await jalankan("faktur pembelian", () => buatFakturPembelian(formulir({ pesananId: po.id, baris })));
  const fakturBeli = await db.fakturPembelian.findFirstOrThrow({ where: { pesananId: po.id } });

  const jalur: [string, (akunId: string) => Promise<unknown>][] = [
    ["penerimaan", (akunId) => buatPenerimaan(formulir({ fakturId: faktur.id, akunId, jumlah: 1000 }))],
    ["uang muka", (akunId) => buatUangMuka(formulir({ pesananId: terbuka.id, akunId, jumlah: 1000 }))],
    ["pembayaran pembelian", (akunId) => buatPembayaranPembelian(formulir({ fakturId: fakturBeli.id, akunId, jumlah: 1000 }))],
    ["kas masuk", (akunKasId) => buatKasMasuk(formulir({ akunKasId, akunLawanId: beban.id, jumlah: 1000, keterangan: KODE }))],
    ["kas keluar", (akunKasId) => buatKasKeluar(formulir({ akunKasId, akunLawanId: beban.id, jumlah: 1000, keterangan: KODE }))],
  ];
  const jurnalAwal = await db.jurnal.count();
  for (const wajib of [false, true]) {
    aturPersetujuan(wajib);
    for (const [nama, kerja] of jalur) {
      const ket = `${nama}${wajib ? " (persetujuan aktif)" : ""}`;
      await harusDitolak(`${ket} ke akun aset bukan kas`, () => kerja(akun.bukanKas.id), "bukan akun kas atau bank");
      await harusDitolak(`${ket} ke akun kelompok`, () => kerja(akun.kelompok.id), "Akun kelompok tidak bisa dijurnal");
      await harusDitolak(`${ket} ke akun beban`, () => kerja(beban.id), nama.startsWith("kas") ? "tidak boleh sama" : "bukan akun kas atau bank");
      await harusDitolak(`${ket} ke akun kas perusahaan lain`, () => kerja(akun.milikLain.id), "tidak bisa dipakai di pembukuan");
      await harusDitolak(`${ket} ke akun yang tidak ada`, () => kerja("tidak-ada"), "tidak ditemukan");
    }
  }
  aturPersetujuan(false);
  pastikan((await db.jurnal.count()) === jurnalAwal && (await db.dokumenKas.count({ where: { keterangan: KODE } })) === 0, "kiriman yang ditolak tidak meninggalkan jurnal atau dokumen kas");
  for (const [nama, kerja] of jalur) await jalankan(`${nama} ke akun kas yang sah`, () => kerja(sah.id));

  const jurnalKas = await db.jurnal.findMany({ where: { keterangan: KODE }, select: { id: true } });
  pastikan(jurnalKas.length === 2, "kas masuk dan kas keluar yang sah tercatat");
  for (const j of jurnalKas) await jalankan("hapus jurnal kas", () => hapusDokumen("jurnal", j.id));
  for (const p of await db.penerimaanPenjualan.findMany({ where: { fakturId: faktur.id } })) await jalankan("hapus penerimaan", () => hapusDokumen("penerimaan", p.id));
  for (const u of await db.uangMukaPelanggan.findMany({ where: { pesananId: terbuka.id } })) await jalankan("hapus uang muka", () => hapusDokumen("uangMuka", u.id));
  for (const p of await db.pembayaranPembelian.findMany({ where: { fakturId: fakturBeli.id } })) await jalankan("hapus pembayaran", () => hapusDokumen("pembayaran", p.id));
  for (const [jenis, id] of [["faktur", faktur.id], ["pesanan", pesanan.id], ["pesanan", terbuka.id], ["fakturPembelian", fakturBeli.id], ["pesananPembelian", po.id]] as const) await jalankan(`hapus ${jenis}`, () => hapusDokumen(jenis, id));
  await db.akun.deleteMany({ where: { kode: { startsWith: KODE } } });
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
