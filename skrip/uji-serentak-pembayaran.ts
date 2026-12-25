process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { formulir, jalankan, pastikan } from "./bantuan";
import { buatFaktur } from "../src/lib/aksi/penjualan/pengirimanFaktur";
import { buatPenerimaan, buatUangMuka } from "../src/lib/aksi/penjualan/penerimaanUangMuka";
import { buatPesanan } from "../src/lib/aksi/penjualan/penawaranPesanan";
import { buatRetur } from "../src/lib/aksi/penjualan/retur";
import { buatFakturPembelian, buatPembayaranPembelian, buatPenerimaanBarang, buatPesananPembelian, buatReturPembelian } from "../src/lib/aksi/pembelian";
import { hapusDokumen } from "../src/lib/aksi/hapusDokumen";
import { ambilPengaturanPerusahaan } from "../src/lib/pengaturanPerusahaan";
import { periksaSinkron } from "../src/lib/sinkron";
import { D } from "../src/lib/uang";

const PUTARAN = Number(process.env.UJI_PUTARAN ?? 8);
const HANYA = process.env.UJI_JALUR?.split(",");
const HARGA = 1_000_000;
const DITOLAK_WAJAR = ["melebihi sisa", "sudah lunas", "melebihi yang bisa diretur", "melebihi nilai pesanan", "Sisa uang muka pesanan berubah", "sudah difaktur seluruhnya", "melebihi jumlah", "tidak lagi bisa diretur"];

type Hasil = { masuk: number; wajar: number; galat: string[] };
type Jalur = { nama: string; siapkan: () => Promise<{ kirim: ((i: number) => Promise<unknown>)[]; hitung: () => Promise<{ nilai: number; batas: number }>; diterima: number; bersihkan: () => Promise<void> }> };

const catatan = console.log;
const diam = async <T>(kerja: () => Promise<T>) => {
  console.log = () => {};
  try {
    return await kerja();
  } finally {
    console.log = catatan;
  }
};

async function serentak(kirim: ((i: number) => Promise<unknown>)[]): Promise<Hasil> {
  const hasil: Hasil = { masuk: 0, wajar: 0, galat: [] };
  await Promise.all(
    kirim.map(async (kerja, i) => {
      await new Promise((r) => setTimeout(r, i % 2 ? i * 5 : 0));
      try {
        await jalankan("kiriman", () => kerja(i));
        hasil.masuk++;
      } catch (e) {
        const pesan = (e as Error).message;
        if (DITOLAK_WAJAR.some((p) => pesan.includes(p))) hasil.wajar++;
        else hasil.galat.push(pesan.split("\n").filter(Boolean).at(-1)!.slice(0, 200));
      }
    }),
  );
  return hasil;
}

const ulang = <T>(n: number, buat: (i: number) => T) => Array.from({ length: n }, (_, i) => buat(i));
const hapusSemua = async (daftar: { jenis: Parameters<typeof hapusDokumen>[0]; ids: string[] }[]) => {
  for (const { jenis, ids } of daftar) for (const id of ids) await jalankan("hapus", () => hapusDokumen(jenis, id));
};

async function main() {
  const pelanggan = await db.pelanggan.findFirstOrThrow({ where: { mataUangId: null } });
  const pemasok = await db.pemasok.findFirstOrThrow({ where: { mataUangId: null } });
  const jasa = await db.barang.findFirstOrThrow({ where: { jenis: "JASA", perusahaanId: "utama" } });
  const barang = await db.barang.findFirstOrThrow({ where: { jenis: "BARANG", perusahaanId: "utama" } });
  const gudang = await db.gudang.findFirstOrThrow({ where: { OR: [{ perusahaanId: "utama" }, { perusahaanId: null }] } });
  const kas = await db.akun.findFirstOrThrow({ where: { kasBank: true, kelompok: false, OR: [{ perusahaanId: "utama" }, { perusahaanId: null }] } });
  const pengaturan = await ambilPengaturanPerusahaan(db, "utama");
  const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

  const pesananJual = async (barangId: string, jumlah: number, harga = HARGA) => {
    await jalankan("pesanan", () => buatPesanan(formulir({ pelangganId: pelanggan.id, baris: [{ barangId, jumlah, harga }] })));
    return db.pesananPenjualan.findFirstOrThrow({ orderBy: { nomor: "desc" } });
  };
  const fakturJual = async (barangId: string, jumlah: number, harga = HARGA) => {
    const pesanan = await pesananJual(barangId, jumlah, harga);
    await jalankan("faktur", () => buatFaktur(formulir({ pesananId: pesanan.id, ppnPersen: 0, baris: [{ barangId, jumlah, harga }] })));
    return db.fakturPenjualan.findFirstOrThrow({ where: { pesananId: pesanan.id }, include: { baris: true } });
  };
  const pesananBeli = async (barangId: string, jumlah: number, harga: number) => {
    await jalankan("pesanan beli", () => buatPesananPembelian(formulir({ pemasokId: pemasok.id, baris: [{ barangId, jumlah, harga }] })));
    return db.pesananPembelian.findFirstOrThrow({ orderBy: { nomor: "desc" }, include: { baris: true } });
  };
  const fakturBeli = async (barangId: string, jumlah: number, harga: number, terima = false) => {
    const po = await pesananBeli(barangId, jumlah, harga);
    if (terima) await jalankan("terima", () => buatPenerimaanBarang(formulir({ pesananId: po.id, gudangId: gudang.id, baris: [{ barisPesananId: po.baris[0].id, barangId, jumlah }] })));
    await jalankan("faktur beli", () => buatFakturPembelian(formulir({ pesananId: po.id, ppnPersen: 0, baris: [{ barangId, jumlah, harga }] })));
    return db.fakturPembelian.findFirstOrThrow({ where: { pesananId: po.id } });
  };
  const buangJual = async (pesananId: string) => {
    const f = await db.fakturPenjualan.findMany({ where: { pesananId }, orderBy: { nomor: "desc" }, include: { penerimaan: true, retur: true } });
    await hapusSemua([
      { jenis: "penerimaan", ids: f.flatMap((x) => ids(x.penerimaan)) },
      { jenis: "returPenjualan", ids: f.flatMap((x) => ids(x.retur)) },
      { jenis: "faktur", ids: ids(f) },
      { jenis: "uangMuka", ids: ids(await db.uangMukaPelanggan.findMany({ where: { pesananId } })) },
      { jenis: "pesanan", ids: [pesananId] },
    ]);
  };
  const buangBeli = async (pesananId: string) => {
    const f = await db.fakturPembelian.findMany({ where: { pesananId }, orderBy: { nomor: "desc" }, include: { pembayaran: true, retur: true } });
    await hapusSemua([
      { jenis: "pembayaran", ids: f.flatMap((x) => ids(x.pembayaran)) },
      { jenis: "returPembelian", ids: f.flatMap((x) => ids(x.retur)) },
      { jenis: "fakturPembelian", ids: ids(f) },
      { jenis: "penerimaanBarang", ids: ids(await db.penerimaanBarang.findMany({ where: { pesananId } })) },
      { jenis: "pesananPembelian", ids: [pesananId] },
    ]);
  };

  const semua: Jalur[] = [
    {
      nama: "penerimaan",
      siapkan: async () => {
        const f = await fakturJual(jasa.id, 1);
        return {
          kirim: ulang(6, () => () => buatPenerimaan(formulir({ fakturId: f.id, akunId: kas.id, jumlah: 300_000 }))),
          hitung: async () => ({ nilai: Number((await db.penerimaanPenjualan.aggregate({ where: { fakturId: f.id }, _sum: { jumlah: true } }))._sum.jumlah ?? 0), batas: HARGA }),
          diterima: 3,
          bersihkan: () => buangJual(f.pesananId!),
        };
      },
    },
    {
      nama: "pembayaran pembelian",
      siapkan: async () => {
        const f = await fakturBeli(jasa.id, 1, HARGA);
        return {
          kirim: ulang(6, () => () => buatPembayaranPembelian(formulir({ fakturId: f.id, akunId: kas.id, jumlah: 300_000 }))),
          hitung: async () => ({ nilai: Number((await db.pembayaranPembelian.aggregate({ where: { fakturId: f.id }, _sum: { jumlah: true } }))._sum.jumlah ?? 0), batas: HARGA }),
          diterima: 3,
          bersihkan: () => buangBeli(f.pesananId!),
        };
      },
    },
    {
      nama: "retur penjualan",
      siapkan: async () => {
        const f = await fakturJual(barang.id, 3, 1000);
        return {
          kirim: ulang(5, () => () => buatRetur(formulir({ fakturId: f.id, gudangId: gudang.id, baris: [{ barisFakturId: f.baris[0].id, barangId: barang.id, jumlah: 1 }] }))),
          hitung: async () => ({ nilai: Number((await db.barisReturPenjualan.aggregate({ where: { retur: { fakturId: f.id } }, _sum: { jumlah: true } }))._sum.jumlah ?? 0), batas: 3 }),
          diterima: 3,
          bersihkan: () => buangJual(f.pesananId!),
        };
      },
    },
    {
      nama: "retur pembelian",
      siapkan: async () => {
        const f = await fakturBeli(barang.id, 3, 1000, true);
        return {
          kirim: ulang(5, () => () => buatReturPembelian(formulir({ fakturId: f.id, gudangId: gudang.id, baris: [{ barangId: barang.id, jumlah: 1 }] }))),
          hitung: async () => ({ nilai: Number((await db.barisReturPembelian.aggregate({ where: { retur: { fakturId: f.id } }, _sum: { jumlah: true } }))._sum.jumlah ?? 0), batas: 3 }),
          diterima: 3,
          bersihkan: () => buangBeli(f.pesananId!),
        };
      },
    },
    {
      nama: "uang muka",
      siapkan: async () => {
        const p = await pesananJual(jasa.id, 1);
        const batas = D(HARGA).mul(pengaturan.pkp ? D(100).plus(pengaturan.tarifPpnPersen).div(100) : 1).toNumber();
        return {
          kirim: ulang(6, () => () => buatUangMuka(formulir({ pesananId: p.id, akunId: kas.id, jumlah: Math.floor(batas / 3.5) }))),
          hitung: async () => ({ nilai: Number((await db.uangMukaPelanggan.aggregate({ where: { pesananId: p.id }, _sum: { jumlah: true } }))._sum.jumlah ?? 0), batas }),
          diterima: 3,
          bersihkan: () => buangJual(p.id),
        };
      },
    },
    {
      nama: "pemakaian uang muka",
      siapkan: async () => {
        const p = await pesananJual(jasa.id, 5);
        await jalankan("uang muka", () => buatUangMuka(formulir({ pesananId: p.id, akunId: kas.id, jumlah: 3 * HARGA })));
        return {
          kirim: ulang(5, () => () => buatFaktur(formulir({ pesananId: p.id, ppnPersen: 0, uangMuka: HARGA, baris: [{ barangId: jasa.id, jumlah: 1, harga: HARGA }] }))),
          hitung: async () => ({ nilai: Number((await db.uangMukaPelanggan.aggregate({ where: { pesananId: p.id }, _sum: { jumlahDipakai: true } }))._sum.jumlahDipakai ?? 0), batas: 3 * HARGA }),
          diterima: 3,
          bersihkan: () => buangJual(p.id),
        };
      },
    },
    {
      nama: "terima barang",
      siapkan: async () => {
        const po = await pesananBeli(barang.id, 3, 1000);
        return {
          kirim: ulang(5, () => () => buatPenerimaanBarang(formulir({ pesananId: po.id, gudangId: gudang.id, baris: [{ barisPesananId: po.baris[0].id, barangId: barang.id, jumlah: 1 }] }))),
          hitung: async () => ({ nilai: Number((await db.barisPesananPembelian.findUniqueOrThrow({ where: { id: po.baris[0].id } })).jumlahDiterima), batas: 3 }),
          diterima: 3,
          bersihkan: () => buangBeli(po.id),
        };
      },
    },
    {
      nama: "faktur pembelian",
      siapkan: async () => {
        const po = await pesananBeli(barang.id, 3, 1000);
        await jalankan("terima", () => buatPenerimaanBarang(formulir({ pesananId: po.id, gudangId: gudang.id, baris: [{ barisPesananId: po.baris[0].id, barangId: barang.id, jumlah: 3 }] })));
        return {
          kirim: ulang(5, () => () => buatFakturPembelian(formulir({ pesananId: po.id, ppnPersen: 0, baris: [{ barangId: barang.id, jumlah: 1, harga: 1100 }] }))),
          hitung: async () => ({ nilai: Number((await db.barisPesananPembelian.findUniqueOrThrow({ where: { id: po.baris[0].id } })).jumlahDifaktur), batas: 3 }),
          diterima: 3,
          bersihkan: () => buangBeli(po.id),
        };
      },
    },
    {
      nama: "campuran bayar, retur, dan hapus",
      siapkan: async () => {
        const f = await fakturJual(barang.id, 4, 250_000);
        const b = await fakturBeli(barang.id, 4, 1000, true);
        await jalankan("bayar awal", () => buatPenerimaan(formulir({ fakturId: f.id, akunId: kas.id, jumlah: 100_000 })));
        const awal = await db.penerimaanPenjualan.findFirstOrThrow({ where: { fakturId: f.id } });
        return {
          kirim: [
            () => buatPenerimaan(formulir({ fakturId: f.id, akunId: kas.id, jumlah: 100_000 })),
            () => buatRetur(formulir({ fakturId: f.id, gudangId: gudang.id, baris: [{ barisFakturId: f.baris[0].id, barangId: barang.id, jumlah: 1 }] })),
            () => hapusDokumen("penerimaan", awal.id),
            () => buatReturPembelian(formulir({ fakturId: b.id, gudangId: gudang.id, baris: [{ barangId: barang.id, jumlah: 1 }] })),
            () => buatPembayaranPembelian(formulir({ fakturId: b.id, akunId: kas.id, jumlah: 1000 })),
            () => buatPenerimaan(formulir({ fakturId: f.id, akunId: kas.id, jumlah: 100_000 })),
          ],
          hitung: async () => {
            const [x, y] = await Promise.all([db.fakturPenjualan.findUniqueOrThrow({ where: { id: f.id }, include: { penerimaan: true, retur: true } }), db.fakturPembelian.findUniqueOrThrow({ where: { id: b.id }, include: { pembayaran: true, retur: true } })]);
            const utuh = x.penerimaan.length === 2 && x.retur.length === 1 && x.status === "SEBAGIAN" && y.pembayaran.length === 1 && y.retur.length === 1 && y.status === "SEBAGIAN";
            return { nilai: utuh ? 0 : 1, batas: 0 };
          },
          diterima: 6,
          bersihkan: async () => {
            await buangJual(f.pesananId!);
            await buangBeli(b.pesananId!);
          },
        };
      },
    },
  ];

  const daftar = HANYA ? semua.filter((_, i) => HANYA.includes(String(i + 1))) : semua;
  const sebelum = await periksaSinkron();
  let gagal = 0;
  for (const j of daftar) {
    const r = { lebih: 0, kurang: 0, galat: new Map<string, number>(), masuk: 0, kiriman: 0 };
    const mulai = Date.now();
    await diam(async () => {
      for (let i = 0; i < PUTARAN; i++) {
        const s = await j.siapkan();
        const h = await serentak(s.kirim);
        const { nilai, batas } = await s.hitung();
        r.kiriman += s.kirim.length;
        r.masuk += h.masuk;
        if (nilai > batas) r.lebih++;
        if (h.masuk < s.diterima) r.kurang++;
        for (const g of h.galat) r.galat.set(g, (r.galat.get(g) ?? 0) + 1);
        await s.bersihkan();
      }
    });
    const baik = r.lebih === 0 && r.kurang === 0 && r.galat.size === 0;
    if (!baik) gagal++;
    catatan(`${baik ? "[ok]" : "[FAIL]"} ${j.nama}: ${PUTARAN} putaran, ${r.kiriman} kiriman, ${r.masuk} masuk, ${r.lebih} melebihi batas, ${r.kurang} putaran dengan kiriman sah yang gagal, ${[...r.galat.values()].reduce((a, b) => a + b, 0)} galat tak wajar, ${Math.round((Date.now() - mulai) / 1000)} detik`);
    for (const [pesan, n] of r.galat) catatan(`       ${n}x ${pesan}`);
  }
  pastikan(gagal === 0, "kiriman serentak tidak melebihi sisa, tidak saling mengunci, dan yang sah tetap masuk");

  const sesudah = await periksaSinkron();
  for (const k of ["persediaan", "piutang", "hutang", "barangBelumDitagih", "uangMuka"] as const) {
    pastikan(sesudah[k].selisih.minus(sebelum[k].selisih).abs().lte(1), `${k} tetap cocok dengan buku besar sesudah semua putaran`);
  }

  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
