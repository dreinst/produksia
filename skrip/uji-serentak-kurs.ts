process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { formulir, jalankan, pastikan } from "./bantuan";
import { buatFaktur, buatPenerimaan, buatPesanan } from "../src/lib/aksi/penjualan";
import { buatFakturPembelian, buatPembayaranPembelian, buatPesananPembelian } from "../src/lib/aksi/pembelian";
import { catatKurs, jalankanPenilaianKurs, tambahMataUang } from "../src/lib/aksi/mataUang";
import { hapusDokumen } from "../src/lib/aksi/hapusDokumen";
import { D } from "../src/lib/uang";
import { hariIniWib, tanggalIso } from "../src/lib/waktu";

const PUTARAN = Number(process.env.UJI_PUTARAN ?? 10);
const KODE = "UJV";
const KEMARIN = tanggalIso(new Date(Date.now() - 86_400_000));
const catatan = console.log;
const diam = async <T>(kerja: () => Promise<T>) => {
  console.log = () => {};
  try {
    return await kerja();
  } finally {
    console.log = catatan;
  }
};

let jurnalLama: string[] = [];
const jurnalKursBaru = () => ({ sumber: "SELISIH_KURS" as const, id: { notIn: jurnalLama } });
const milikUji = { mataUang: { kode: KODE } };
async function buangJurnalKurs() {
  const jurnal = jurnalKursBaru();
  await db.barisJurnal.deleteMany({ where: { jurnal } });
  await db.jurnal.deleteMany({ where: jurnal });
  await db.fakturPenjualan.updateMany({ where: milikUji, data: { kursRevaluasi: null, revaluasiPada: null } });
  await db.fakturPembelian.updateMany({ where: milikUji, data: { kursRevaluasi: null, revaluasiPada: null } });
}
async function buangPembayaran() {
  for (const p of await db.penerimaanPenjualan.findMany({ where: { faktur: milikUji }, select: { id: true } })) await jalankan("hapus penerimaan", () => hapusDokumen("penerimaan", p.id));
  for (const p of await db.pembayaranPembelian.findMany({ where: { faktur: milikUji }, select: { id: true } })) await jalankan("hapus pembayaran", () => hapusDokumen("pembayaran", p.id));
}
async function bersihkan() {
  await buangJurnalKurs();
  await buangPembayaran();
  const jual = await db.fakturPenjualan.findMany({ where: milikUji, select: { id: true, pesananId: true }, orderBy: { nomor: "desc" } });
  const beli = await db.fakturPembelian.findMany({ where: milikUji, select: { id: true, pesananId: true }, orderBy: { nomor: "desc" } });
  for (const f of jual) await jalankan("hapus faktur", () => hapusDokumen("faktur", f.id));
  for (const f of jual) if (f.pesananId) await jalankan("hapus pesanan", () => hapusDokumen("pesanan", f.pesananId!));
  for (const f of beli) await jalankan("hapus faktur beli", () => hapusDokumen("fakturPembelian", f.id));
  for (const f of beli) if (f.pesananId) await jalankan("hapus pesanan beli", () => hapusDokumen("pesananPembelian", f.pesananId!));
  await db.kursMataUang.deleteMany({ where: milikUji });
  await db.mataUang.deleteMany({ where: { kode: KODE } });
}

async function main() {
  jurnalLama = (await db.jurnal.findMany({ where: { sumber: "SELISIH_KURS" }, select: { id: true } })).map((j) => j.id);
  await diam(bersihkan);
  const asing = await db.fakturPenjualan.count({ where: { mataUangId: { not: null } } }) + (await db.fakturPembelian.count({ where: { mataUangId: { not: null } } }));
  pastikan(asing === 0, "tidak ada faktur valas lain di basis data uji");
  const pelanggan = await db.pelanggan.findFirstOrThrow({ where: { mataUangId: null } });
  const pemasok = await db.pemasok.findFirstOrThrow({ where: { mataUangId: null } });
  const jasa = await db.barang.findFirstOrThrow({ where: { jenis: "JASA", perusahaanId: "utama" } });
  const kas = await db.akun.findFirstOrThrow({ where: { kasBank: true, kelompok: false, OR: [{ perusahaanId: "utama" }, { perusahaanId: null }] } });
  try {
    await diam(async () => {
      await jalankan("mata uang", () => tambahMataUang(formulir({ kode: KODE, nama: "Uji Valas", simbol: "V", desimal: 2 })));
      const mu = await db.mataUang.findFirstOrThrow({ where: { kode: KODE } });
      await jalankan("kurs kemarin", () => catatKurs(formulir({ mataUangId: mu.id, tanggal: KEMARIN, kurs: 15000, sumber: "Uji" })));
      for (let i = 1; i <= 3; i++) {
        const baris = [{ barangId: jasa.id, jumlah: 1, harga: 15_000_000 * i }];
        await jalankan("pesanan", () => buatPesanan(formulir({ pelangganId: pelanggan.id, baris })));
        const p = await db.pesananPenjualan.findFirstOrThrow({ orderBy: { nomor: "desc" } });
        await jalankan("faktur", () => buatFaktur(formulir({ pesananId: p.id, mataUangId: mu.id, ppnPersen: 0, baris })));
        await jalankan("pesanan beli", () => buatPesananPembelian(formulir({ pemasokId: pemasok.id, baris })));
        const po = await db.pesananPembelian.findFirstOrThrow({ orderBy: { nomor: "desc" } });
        await jalankan("faktur beli", () => buatFakturPembelian(formulir({ pesananId: po.id, mataUangId: mu.id, ppnPersen: 0, baris })));
      }
      await jalankan("kurs hari ini", () => catatKurs(formulir({ mataUangId: mu.id, tanggal: hariIniWib(), kurs: 16000, sumber: "Uji" })));
    });
    const jual = await db.fakturPenjualan.findMany({ where: milikUji, orderBy: { total: "asc" } });
    const beli = await db.fakturPembelian.findMany({ where: milikUji, orderBy: { total: "asc" } });
    pastikan(jual.length === 3 && beli.length === 3 && [...jual, ...beli].every((f) => D(f.kurs).equals(15000)), "tiga faktur penjualan dan tiga faktur pembelian valas dengan kurs 15.000");

    const nilai = (total: number) => (total / 15000) * 1000;
    const semuaJual = nilai(90_000_000), semuaBeli = nilai(90_000_000), dibayar = nilai(3_000_000);
    let satuJurnal = 0, nilaiBenar = 0, bayarMasuk = 0;
    const galat: string[] = [];
    for (let putaran = 0; putaran < PUTARAN; putaran++) {
      const kirim: [string, () => Promise<unknown>][] = [
        ["kurs", () => jalankanPenilaianKurs(formulir({ tanggal: hariIniWib() }))],
        ["bayar", () => buatPenerimaan(formulir({ fakturId: jual[putaran % 3].id, akunId: kas.id, jumlah: 3_000_000 }))],
        ["kurs", () => jalankanPenilaianKurs(formulir({ tanggal: hariIniWib() }))],
        ["bayar", () => buatPembayaranPembelian(formulir({ fakturId: beli[(putaran + 1) % 3].id, akunId: kas.id, jumlah: 3_000_000 }))],
      ];
      await diam(() =>
        Promise.all(
          kirim.map(async ([jenis, kerja], i) => {
            await new Promise((r) => setTimeout(r, ((putaran + i) % 4) * 4));
            try {
              await jalankan(jenis, kerja);
              if (jenis === "bayar") bayarMasuk++;
            } catch (e) {
              galat.push(`${jenis}: ${(e as Error).message.split("\n").filter(Boolean).at(-1)!.slice(0, 200)}`);
            }
          }),
        ),
      );
      const jurnal = await db.jurnal.findMany({ where: jurnalKursBaru(), include: { baris: true } });
      if (jurnal.length === 1) satuJurnal++;
      const jumlah = (kata: string, sisi: "debit" | "kredit") => jurnal.reduce((a, j) => a + j.baris.filter((b) => b.keterangan?.includes(kata)).reduce((x, b) => x + Number(b[sisi]), 0), 0);
      const pas = (x: number, penuh: number) => [penuh, penuh - dibayar].some((y) => Math.abs(x - y) < 0.01);
      if (pas(jumlah("piutang", "debit"), semuaJual) && pas(jumlah("hutang", "kredit"), semuaBeli)) nilaiBenar++;
      await diam(async () => {
        await buangJurnalKurs();
        await buangPembayaran();
      });
    }
    console.log(`${PUTARAN} putaran: ${satuJurnal} dengan tepat satu jurnal, ${nilaiBenar} dengan nilai benar, ${bayarMasuk} pembayaran masuk, ${galat.length} galat ${[...new Set(galat)].join(" | ")}`);
    pastikan(satuJurnal === PUTARAN, "dua penilaian kurs serentak menghasilkan tepat satu jurnal");
    pastikan(nilaiBenar === PUTARAN, "selisih kurs dihitung dari sisa faktur sebelum atau sesudah pembayaran, tidak ganda");
    pastikan(bayarMasuk === PUTARAN * 2 && galat.length === 0, "pembayaran valas yang bersamaan tetap masuk, tanpa saling mengunci");
  } finally {
    await diam(bersihkan);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
