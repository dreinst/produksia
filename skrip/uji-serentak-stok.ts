process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { aturPersetujuan, formulir, jalankan, pastikan } from "./bantuan";
import { buatFaktur, buatPengiriman } from "../src/lib/aksi/penjualan/pengirimanFaktur";
import { buatPesanan } from "../src/lib/aksi/penjualan/penawaranPesanan";
import { buatRetur } from "../src/lib/aksi/penjualan/retur";
import { buatFakturPembelian, buatPenerimaanBarang, buatPesananPembelian, buatReturPembelian } from "../src/lib/aksi/pembelian";
import { buatPenyesuaianPersediaan, buatPindahBarang } from "../src/lib/aksi/persediaan";
import { buatPeminjamanBarang } from "../src/lib/aksi/peminjaman";
import { buatLaporanKerusakan } from "../src/lib/aksi/kerusakan";
import { ubahDataInduk } from "../src/lib/aksi/dataInduk";
import { ubahStokBarang } from "../src/lib/aksi/barang";
import { ajukanDokumen, setujuiDokumen } from "../src/lib/aksi/persetujuan";
import { hapusDokumen } from "../src/lib/aksi/hapusDokumen";
import type { JenisDokumen } from "../src/lib/hapus/bersama";
import { ambilPemetaanAkun } from "../src/lib/akuntansi";
import { D, jumlahkan } from "../src/lib/uang";

const PUTARAN = Number(process.env.UJI_PUTARAN ?? 3);
const mulaiUji = new Date();
const CAP = `SRT${Date.now().toString(36)}`;
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9]);
const STOK_HABIS = "tidak cukup di gudang ini";

type Kiriman = () => Promise<unknown>;
type BarangUji = { id: string; akunId: string };
type Rekap = { kiriman: number; ditolak: number; galat: Map<string, number>; selisihNilai: number; selisihStok: number };

const catatan = console.log;
const diam = async <T>(kerja: () => Promise<T>): Promise<T> => {
  console.log = () => {};
  try {
    return await kerja();
  } finally {
    console.log = catatan;
  }
};
const lakukan = (kerja: Kiriman) => jalankan("kiriman", kerja);
const berfoto = (isian: Parameters<typeof formulir>[0]) => {
  const fd = formulir(isian);
  fd.append("foto", new File([new Uint8Array(JPEG)], "bukti.jpg", { type: "image/jpeg" }));
  return fd;
};

async function serentak(kiriman: Kiriman[], rekap: Rekap, wajar?: string): Promise<number> {
  let masuk = 0;
  await Promise.all(
    kiriman.map(async (kerja, i) => {
      rekap.kiriman++;
      await new Promise((r) => setTimeout(r, (i * 7) % 23));
      try {
        await lakukan(kerja);
        masuk++;
      } catch (e) {
        const pesan = (e as Error).message;
        if (wajar && pesan.includes(wajar)) return;
        rekap.ditolak++;
        const ringkas = pesan.split("\n").filter(Boolean).at(-1)!.slice(0, 140);
        rekap.galat.set(ringkas, (rekap.galat.get(ringkas) ?? 0) + 1);
      }
    }),
  );
  return masuk;
}

async function main() {
  const pelanggan = await db.pelanggan.findFirstOrThrow({ where: { mataUangId: null } });
  const pemasok = await db.pemasok.findFirstOrThrow({ where: { mataUangId: null } });
  const pemetaan = await ambilPemetaanAkun(db);
  const lawan = pemetaan.selisihPersediaanId!;
  const gudang = await Promise.all([1, 2, 3].map((n) => db.gudang.create({ data: { kode: `${CAP}-G${n}`, nama: `Gudang ${CAP} ${n}` } })));
  const [g1, g2, g3] = gudang.map((g) => g.id);
  const buatan: BarangUji[] = [];

  const barangBaru = async (awal: [string, number, number][]): Promise<BarangUji> => {
    const n = buatan.length + 1;
    const akun = await db.akun.create({ data: { kode: `${CAP}-${n}`, nama: `Persediaan ${CAP} ${n}`, jenis: "ASET" } });
    const barang = await db.barang.create({ data: { kode: `${CAP}-B${n}`, nama: `Barang ${CAP} ${n}`, hargaBeli: 0, hargaJual: 50_000, perusahaanId: "utama", akunPersediaanId: akun.id } });
    const hasil = { id: barang.id, akunId: akun.id };
    buatan.push(hasil);
    for (const [gudangId, jumlah, harga] of awal) await lakukan(() => buatPenyesuaianPersediaan(formulir({ gudangId, akunLawanId: lawan, baris: [{ barangId: barang.id, jumlahSesudah: jumlah, hargaSatuan: harga }] })));
    return hasil;
  };
  const pesananJual = async (baris: { barangId: string; jumlah: number }[]) => {
    await lakukan(() => buatPesanan(formulir({ pelangganId: pelanggan.id, baris: baris.map((b) => ({ ...b, harga: 50_000 })) })));
    return db.pesananPenjualan.findFirstOrThrow({ orderBy: { nomor: "desc" }, include: { baris: { orderBy: { urutan: "asc" } } } });
  };
  const kirim = (p: Awaited<ReturnType<typeof pesananJual>>, gudangId: string, balik = false): Kiriman => {
    const baris = p.baris.map((b) => ({ barisPesananId: b.id, barangId: b.barangId, jumlah: Number(b.jumlah) }));
    return () => buatPengiriman(formulir({ pesananId: p.id, gudangId, baris: balik ? baris.reverse() : baris }));
  };
  const pesananBeli = async (baris: { barangId: string; jumlah: number; harga: number }[]) => {
    await lakukan(() => buatPesananPembelian(formulir({ pemasokId: pemasok.id, baris })));
    return db.pesananPembelian.findFirstOrThrow({ orderBy: { nomor: "desc" }, include: { baris: true } });
  };
  const terima = (po: Awaited<ReturnType<typeof pesananBeli>>, gudangId: string, balik = false): Kiriman => {
    const baris = po.baris.map((b) => ({ barisPesananId: b.id, barangId: b.barangId, jumlah: Number(b.jumlah) }));
    return () => buatPenerimaanBarang(formulir({ pesananId: po.id, gudangId, baris: balik ? baris.reverse() : baris }));
  };
  const fakturJual = async (barangId: string, jumlah: number) => {
    const p = await pesananJual([{ barangId, jumlah }]);
    await lakukan(kirim(p, g1));
    await lakukan(() => buatFaktur(formulir({ pesananId: p.id, ppnPersen: 0, baris: [{ barangId, jumlah, harga: 50_000 }] })));
    return db.fakturPenjualan.findFirstOrThrow({ where: { pesananId: p.id }, include: { baris: true } });
  };
  const fakturBeli = async (barangId: string, jumlah: number, harga: number) => {
    const po = await pesananBeli([{ barangId, jumlah, harga }]);
    await lakukan(terima(po, g1));
    await lakukan(() => buatFakturPembelian(formulir({ pesananId: po.id, ppnPersen: 0, baris: [{ barangId, jumlah, harga }] })));
    return db.fakturPembelian.findFirstOrThrow({ where: { pesananId: po.id } });
  };
  const jumlahStok = async (barangId: string, gudangId: string) => Number((await db.stokBarang.findUnique({ where: { barangId_gudangId: { barangId, gudangId } } }))?.jumlah ?? 0);
  const selisihNilai = async (b: BarangUji, termasukRusak = false) => {
    const [saldo, stok, barang, rusak] = await Promise.all([
      db.barisJurnal.aggregate({ where: { akunId: b.akunId }, _sum: { debit: true, kredit: true } }),
      db.stokBarang.aggregate({ where: { barangId: b.id }, _sum: { jumlah: true } }),
      db.barang.findUniqueOrThrow({ where: { id: b.id } }),
      db.barisKerusakanBarang.aggregate({ where: { barangId: b.id, laporan: { statusPersetujuan: "DISETUJUI" } }, _sum: { jumlah: true } }),
    ]);
    const jumlah = D(stok._sum.jumlah ?? 0).plus(termasukRusak ? (rusak._sum.jumlah ?? 0) : 0);
    return Math.abs(D(saldo._sum.debit ?? 0).minus(saldo._sum.kredit ?? 0).minus(jumlah.mul(barang.hargaBeli)).toNumber());
  };
  const terakhir = async (model: { findFirstOrThrow: (a: never) => Promise<{ id: string }> }, where: object) => (await model.findFirstOrThrow({ where, orderBy: { nomor: "desc" } } as never)).id;

  const jalur: Record<string, (rekap: Rekap) => Promise<void>> = {
    "campuran satu barang": async (rekap) => {
      const b = await barangBaru([[g1, 200, 10_000], [g2, 50, 10_000]]);
      const baru = [7_000, 13_000, 16_000, 9_000];
      const po = [];
      for (const harga of baru) po.push(await pesananBeli([{ barangId: b.id, jumlah: 10, harga }]));
      const jual = [];
      for (let i = 0; i < 4; i++) jual.push(await pesananJual([{ barangId: b.id, jumlah: 5 }]));
      const fj = await fakturJual(b.id, 4);
      const fb = await fakturBeli(b.id, 4, 12_000);
      const poFaktur = [];
      for (let i = 0; i < 2; i++) {
        const p = await pesananBeli([{ barangId: b.id, jumlah: 10, harga: 11_000 }]);
        await lakukan(terima(p, g1));
        poFaktur.push(p);
      }
      const hapus: [JenisDokumen, string][] = [];
      const sjHapus = await pesananJual([{ barangId: b.id, jumlah: 6 }]);
      await lakukan(kirim(sjHapus, g1));
      hapus.push(["pengiriman", await terakhir(db.pengirimanPesanan, { pesananId: sjHapus.id })]);
      const tbHapus = await pesananBeli([{ barangId: b.id, jumlah: 6, harga: 14_000 }]);
      await lakukan(terima(tbHapus, g1));
      hapus.push(["penerimaanBarang", await terakhir(db.penerimaanBarang, { pesananId: tbHapus.id })]);
      const awal1 = await jumlahStok(b.id, g1), awal2 = await jumlahStok(b.id, g2);
      const pindah: Kiriman = () => buatPindahBarang(formulir({ gudangAsalId: g1, gudangTujuanId: g2, baris: [{ barangId: b.id, jumlah: 5 }] }));
      const kiriman: Kiriman[] = [
        ...po.map((p) => terima(p, g1)),
        ...jual.map((p) => kirim(p, g1)),
        ...[1, 1].map((jumlah) => () => buatRetur(formulir({ fakturId: fj.id, gudangId: g1, baris: [{ barisFakturId: fj.baris[0].id, barangId: b.id, jumlah }] }))),
        ...[1, 1].map((jumlah) => () => buatReturPembelian(formulir({ fakturId: fb.id, gudangId: g1, baris: [{ barangId: b.id, jumlah }] }))),
        ...poFaktur.map((p, i) => () => buatFakturPembelian(formulir({ pesananId: p.id, ppnPersen: 0, baris: [{ barangId: b.id, jumlah: 10, harga: 13_000 + i * 2_500 }] }))),
        pindah, pindah,
        () => buatPenyesuaianPersediaan(formulir({ gudangId: g3, akunLawanId: lawan, baris: [{ barangId: b.id, jumlahSesudah: 20, hargaSatuan: 18_000 }] })),
        () => ubahStokBarang(b.id, formulir({ gudangId: g3, stok: 8, akunLawanId: lawan })),
        ...hapus.map(([jenis, id]) => () => hapusDokumen(jenis, id)),
      ];
      await serentak(kiriman, rekap);
      rekap.selisihNilai = Math.max(rekap.selisihNilai, await selisihNilai(b));
      rekap.selisihStok += Math.abs((await jumlahStok(b.id, g1)) - (awal1 + 40 - 20 + 2 - 2 - 10 + 6 - 6)) + Math.abs((await jumlahStok(b.id, g2)) - (awal2 + 10));
    },
    "penerimaan beda harga lalu hapus": async (rekap) => {
      const b = await barangBaru([[g1, 100, 10_000]]);
      const po = [];
      for (let i = 0; i < 8; i++) po.push(await pesananBeli([{ barangId: b.id, jumlah: 20, harga: 6_000 + i * 2_000 }]));
      await serentak(po.map((p) => terima(p, g1)), rekap);
      rekap.selisihNilai = Math.max(rekap.selisihNilai, await selisihNilai(b));
      const tb = await db.penerimaanBarang.findMany({ where: { pesananId: { in: po.map((p) => p.id) } } });
      const jual = [];
      for (let i = 0; i < 4; i++) jual.push(await pesananJual([{ barangId: b.id, jumlah: 10 }]));
      const masuk = tb.length;
      await serentak([...tb.slice(0, 4).map((t) => () => hapusDokumen("penerimaanBarang", t.id)), ...jual.map((p) => kirim(p, g1))], rekap);
      rekap.selisihNilai = Math.max(rekap.selisihNilai, await selisihNilai(b));
      rekap.selisihStok += Math.abs((await jumlahStok(b.id, g1)) - (100 + (masuk - Math.min(4, masuk)) * 20 - 40));
    },
    "dua barang urutan silang": async (rekap) => {
      const a = await barangBaru([[g1, 100, 10_000]]), b = await barangBaru([[g1, 100, 20_000]]);
      const jual = [], po = [];
      for (let i = 0; i < 6; i++) {
        jual.push(await pesananJual([{ barangId: a.id, jumlah: 3 }, { barangId: b.id, jumlah: 2 }]));
        po.push(await pesananBeli([{ barangId: a.id, jumlah: 4, harga: 12_000 + i * 500 }, { barangId: b.id, jumlah: 5, harga: 15_000 + i * 500 }]));
      }
      await serentak(
        [...jual.map((p, i) => kirim(p, g1, i % 2 === 1)), ...po.map((p, i) => terima(p, g1, i % 2 === 1)), ...[0, 1, 2, 3].map((i) => () => buatPindahBarang(formulir({ gudangAsalId: i % 2 ? g1 : g1, gudangTujuanId: g2, baris: (i % 2 ? [a, b] : [b, a]).map((x) => ({ barangId: x.id, jumlah: 1 })) })))],
        rekap,
      );
      rekap.selisihNilai = Math.max(rekap.selisihNilai, await selisihNilai(a), await selisihNilai(b));
      rekap.selisihStok += Math.abs((await jumlahStok(a.id, g1)) - 102) + Math.abs((await jumlahStok(b.id, g1)) - 114);
    },
    "stok terakhir diperebutkan": async (rekap) => {
      const b = await barangBaru([[g1, 5, 10_000]]);
      const jual = [];
      for (let i = 0; i < 4; i++) jual.push(await pesananJual([{ barangId: b.id, jumlah: 1 }]));
      const isian = { gudangId: g1, namaPengambil: CAP, namaPelapor: CAP, nomorTelepon: "081234567890", baris: [{ barangId: b.id, jumlah: 1 }] };
      const masuk = await serentak(
        [...jual.map((p) => kirim(p, g1)), ...[0, 1, 2, 3].map(() => () => buatPeminjamanBarang(berfoto(isian))), ...[0, 1, 2].map(() => () => buatLaporanKerusakan(berfoto(isian)))],
        rekap,
        STOK_HABIS,
      );
      rekap.selisihNilai = Math.max(rekap.selisihNilai, await selisihNilai(b, true));
      rekap.selisihStok += Math.abs(masuk - 5);
    },
    "penyesuaian disetujui bersama penerimaan": async (rekap) => {
      const b = await barangBaru([[g1, 100, 10_000], [g2, 30, 10_000], [g3, 30, 10_000]]);
      const po = [];
      for (let i = 0; i < 5; i++) po.push(await pesananBeli([{ barangId: b.id, jumlah: 20, harga: 14_000 + i * 1_000 }]));
      aturPersetujuan(true);
      const draf: string[] = [];
      try {
        for (const [gudangId, jumlahSesudah] of [[g2, 12], [g3, 45]] as const) {
          await lakukan(() => buatPenyesuaianPersediaan(formulir({ gudangId, akunLawanId: lawan, baris: [{ barangId: b.id, jumlahSesudah }] })));
          const id = await terakhir(db.penyesuaianPersediaan, { gudangId });
          await lakukan(() => ajukanDokumen("penyesuaian", id));
          draf.push(id);
        }
      } finally {
        aturPersetujuan(false);
      }
      await serentak([...po.map((p) => terima(p, g1)), ...draf.map((id) => () => setujuiDokumen("penyesuaian", id))], rekap);
      rekap.selisihNilai = Math.max(rekap.selisihNilai, await selisihNilai(b));
      rekap.selisihStok += Math.abs((await jumlahStok(b.id, g1)) - 200) + Math.abs((await jumlahStok(b.id, g2)) - 12) + Math.abs((await jumlahStok(b.id, g3)) - 45);
    },
  };

  const gagalan: string[] = [];
  const hanya = process.env.UJI_JALUR?.split(",");
  for (const [nama, kerja] of Object.entries(jalur)) {
    if (hanya && !hanya.includes(nama)) continue;
    const rekap: Rekap = { kiriman: 0, ditolak: 0, galat: new Map(), selisihNilai: 0, selisihStok: 0 };
    const mulai = Date.now();
    for (let i = 0; i < PUTARAN; i++) await diam(() => kerja(rekap));
    console.log(`${nama}: ${rekap.kiriman} kiriman, ${rekap.ditolak} kiriman sah ditolak, selisih nilai terbesar Rp${rekap.selisihNilai.toFixed(2)}, selisih stok ${rekap.selisihStok}, ${Date.now() - mulai} ms`);
    for (const [pesan, n] of rekap.galat) console.log(`    ${n}x ${pesan}`);
    if (rekap.ditolak) gagalan.push(`${nama}: ${rekap.ditolak} kiriman sah ditolak`);
    if (rekap.selisihStok) gagalan.push(`${nama}: selisih stok ${rekap.selisihStok}`);
    if (rekap.selisihNilai > BATAS_PEMBULATAN) gagalan.push(`${nama}: nilai persediaan berbeda Rp${rekap.selisihNilai.toFixed(2)} dari buku besar`);
  }
  const ubahan = await diam(() => barangBaru([[g1, 10, 10_000]]));
  const lama = await db.barang.findUniqueOrThrow({ where: { id: ubahan.id } });
  await diam(async () => lakukan(terima(await pesananBeli([{ barangId: ubahan.id, jumlah: 10, harga: 14_000 }]), g1)));
  const isianBarang = { kode: lama.kode, nama: lama.nama, jenis: "BARANG", satuan: lama.satuan, hargaJual: 60_000, hargaBeli: 10_000, akunPersediaanId: ubahan.akunId, perusahaanId: "utama" };
  await diam(() => lakukan(() => ubahDataInduk("barang", ubahan.id, formulir({ ...isianBarang, hargaBeliTerbaca: "10000" }))));
  const sesudah = await db.barang.findUniqueOrThrow({ where: { id: ubahan.id } });
  pastikan(D(sesudah.hargaBeli).equals(12_000) && D(sesudah.hargaJual).equals(60_000), "formulir barang yang dibuka sebelum penerimaan tidak menimpa harga pokok terbaru");
  await diam(() => lakukan(() => ubahDataInduk("barang", ubahan.id, formulir({ ...isianBarang, hargaBeli: 11_500, hargaBeliTerbaca: "12000" }))));
  pastikan(D((await db.barang.findUniqueOrThrow({ where: { id: ubahan.id } })).hargaBeli).equals(11_500), "Harga Beli yang memang diubah tetap tersimpan");

  const jurnal = await db.barisJurnal.groupBy({ by: ["jurnalId"], where: { jurnal: { baris: { some: { akunId: { in: buatan.map((b) => b.akunId) } } } } }, _sum: { debit: true, kredit: true } });
  pastikan(jurnal.length > 0 && jurnal.every((j) => D(j._sum.debit ?? 0).equals(D(j._sum.kredit ?? 0))), `${jurnal.length} jurnal dari kiriman serentak seimbang`);
  const nilai = jumlahkan((await db.stokBarang.findMany({ where: { barangId: { in: buatan.map((b) => b.id) } } })).map((s) => s.jumlah));
  pastikan(nilai.gte(0), "tidak ada stok negatif");
  pastikan(gagalan.length === 0, gagalan.length ? gagalan.join("; ") : "semua kiriman sah diterima, stok dan nilainya sama dengan buku besar");
}

const BATAS_PEMBULATAN = 30;

async function bersihkan() {
  const barang = (await db.barang.findMany({ where: { kode: { startsWith: `${CAP}-B` } }, select: { id: true } })).map((b) => b.id);
  const milik = { some: { barangId: { in: barang } } };
  const hapusSemua = async (jenis: JenisDokumen, daftar: { id: string }[]) => {
    for (const d of daftar) await lakukan(() => hapusDokumen(jenis, d.id));
  };
  const urut = { orderBy: { nomor: "desc" as const }, select: { id: true } };
  await hapusSemua("returPenjualan", await db.returPenjualan.findMany({ where: { baris: milik }, ...urut }));
  await hapusSemua("returPembelian", await db.returPembelian.findMany({ where: { baris: milik }, ...urut }));
  await hapusSemua("faktur", await db.fakturPenjualan.findMany({ where: { baris: milik }, ...urut }));
  await hapusSemua("fakturPembelian", await db.fakturPembelian.findMany({ where: { baris: milik }, ...urut }));
  await hapusSemua("pengiriman", await db.pengirimanPesanan.findMany({ where: { baris: milik }, ...urut }));
  await hapusSemua("peminjamanBarang", await db.peminjamanBarang.findMany({ where: { baris: milik }, ...urut }));
  await hapusSemua("laporanKerusakan", await db.laporanKerusakanBarang.findMany({ where: { baris: milik }, ...urut }));
  await hapusSemua("pindahBarang", await db.pindahBarang.findMany({ where: { baris: milik }, ...urut }));
  await hapusSemua("penerimaanBarang", await db.penerimaanBarang.findMany({ where: { baris: milik }, ...urut }));
  await hapusSemua("penyesuaian", await db.penyesuaianPersediaan.findMany({ where: { baris: milik }, ...urut }));
  await hapusSemua("pesanan", await db.pesananPenjualan.findMany({ where: { baris: milik }, ...urut }));
  await hapusSemua("pesananPembelian", await db.pesananPembelian.findMany({ where: { baris: milik }, ...urut }));
  await db.stokBarang.deleteMany({ where: { barangId: { in: barang } } });
  await db.barang.deleteMany({ where: { id: { in: barang } } });
  await db.gudang.deleteMany({ where: { kode: { startsWith: `${CAP}-G` } } });
  await db.akun.deleteMany({ where: { kode: { startsWith: `${CAP}-` } } });
  await db.logAktivitas.deleteMany({ where: { waktu: { gte: mulaiUji } } });
}

main()
  .catch((e) => {
    if (!process.exitCode) console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    console.log = () => {};
    try {
      await bersihkan();
    } catch (e) {
      console.error("Pembersihan data uji gagal", e);
      process.exitCode = 1;
    }
    console.log = catatan;
    await db.$disconnect();
  });
