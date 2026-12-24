import "dotenv/config";
process.env.UJI_TANPA_SESI = "1";
import type { Prisma } from "../src/prisma-klien/client";
import { db } from "../src/lib/db";
import { mitraIndukDariNama } from "../src/lib/mitra";
import { kunciDiLuar, petaDiLuar } from "../src/lib/stok";
import { D } from "../src/lib/uang";
import { periksaSinkron } from "../src/lib/sinkron";
import { BERKAS, type JenisPersetujuan } from "../src/lib/persetujuan";
import { ajukanDokumen, setujuiDokumen, tolakDokumen } from "../src/lib/aksi/persetujuan";
import { hapusDokumen } from "../src/lib/aksi/hapusDokumen";
import { konfirmasiKembaliPeminjamanBarang } from "../src/lib/aksi/peminjaman";
import { harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";

const AWALAN = "UJIKP";

const TABEL: Record<JenisPersetujuan, string> = {
  faktur: "FakturPenjualan",
  fakturPembelian: "FakturPembelian",
  dokumenKas: "DokumenKas",
  penyesuaian: "PenyesuaianPersediaan",
  peminjaman: "PeminjamanBarang",
  kerusakan: "LaporanKerusakanBarang",
  aset: "AsetTetap",
  penggajian: "Penggajian",
  talanganMitra: "TalanganMitra",
  pembayaranMitra: "PembayaranMitra",
  setoranPph21: "SetoranPph21",
  alokasiBiaya: "AlokasiBiayaProyek",
  pengajuanPerubahan: "PengajuanPerubahan",
};

async function bersihkan() {
  for (const p of await db.penyesuaianPersediaan.findMany({ where: { nomor: { startsWith: AWALAN } }, select: { id: true, jurnalId: true } })) {
    await db.barisPenyesuaianPersediaan.deleteMany({ where: { penyesuaianId: p.id } });
    await db.penyesuaianPersediaan.delete({ where: { id: p.id } });
    if (p.jurnalId) {
      await db.barisJurnal.deleteMany({ where: { jurnalId: p.jurnalId } });
      await db.jurnal.delete({ where: { id: p.jurnalId } });
    }
  }
  await db.barisJurnal.deleteMany({ where: { jurnal: { keterangan: { contains: AWALAN } } } });
  await db.jurnal.deleteMany({ where: { keterangan: { contains: AWALAN } } });
  await db.fakturPenjualan.deleteMany({ where: { nomor: { startsWith: AWALAN } } });
  await db.fakturPembelian.deleteMany({ where: { nomor: { startsWith: AWALAN } } });
  await db.dokumenKas.deleteMany({ where: { nomor: { startsWith: AWALAN } } });
  await db.peminjamanBarang.deleteMany({ where: { nomor: { startsWith: AWALAN } } });
  await db.laporanKerusakanBarang.deleteMany({ where: { nomor: { startsWith: AWALAN } } });
  await db.asetTetap.deleteMany({ where: { kode: { startsWith: AWALAN } } });
  await db.penggajian.deleteMany({ where: { nomor: { startsWith: AWALAN } } });
  await db.talanganMitra.deleteMany({ where: { nomor: { startsWith: AWALAN } } });
  await db.pembayaranMitra.deleteMany({ where: { nomor: { startsWith: AWALAN } } });
  await db.setoranPph21.deleteMany({ where: { nomor: { startsWith: AWALAN } } });
  await db.alokasiBiayaProyek.deleteMany({ where: { nomor: { startsWith: AWALAN } } });
  await db.pengajuanPerubahan.deleteMany({ where: { nomor: { startsWith: AWALAN } } });
  await db.proyek.deleteMany({ where: { kode: { startsWith: AWALAN } } });
  await db.stokBarang.deleteMany({ where: { barang: { kode: { startsWith: AWALAN } } } });
  await db.barang.deleteMany({ where: { kode: { startsWith: AWALAN } } });
  await db.pelanggan.deleteMany({ where: { kode: { startsWith: AWALAN } } });
  await db.pemasok.deleteMany({ where: { kode: { startsWith: AWALAN } } });
  await db.notifikasi.deleteMany({ where: { OR: [{ judul: { contains: AWALAN } }, { isi: { contains: AWALAN } }] } });
  await db.logAktivitas.deleteMany({ where: { nomor: { startsWith: AWALAN } } });
}

function sqlstate(e: unknown): string {
  const meta = (e as { meta?: { code?: string } })?.meta;
  if (meta?.code) return meta.code;
  return /Code: `([0-9A-Z]{5})`/.exec(String((e as Error)?.message ?? ""))?.[1] ?? "";
}

async function cobaKunci(sql: () => Promise<unknown>): Promise<string> {
  try {
    await sql();
    return "ok";
  } catch (e) {
    return sqlstate(e) || String((e as Error)?.message ?? e);
  }
}

async function selagiTerkunci<T>(pegang: (tx: Prisma.TransactionClient) => Promise<unknown>, selagi: (pid: number) => Promise<T>): Promise<T> {
  let lepas!: () => void;
  let siap!: (pid: number) => void;
  const tahan = new Promise<void>((r) => (lepas = r));
  const terkunci = new Promise<number>((r) => (siap = r));
  const penahan = db.$transaction(
    async (tx) => {
      await pegang(tx);
      const [{ pid }] = await tx.$queryRaw<{ pid: number }[]>`SELECT pg_backend_pid() AS "pid"`;
      siap(pid);
      await tahan;
    },
    { timeout: 60_000 },
  );
  const pid = await Promise.race([terkunci, penahan.then(() => -1)]);
  try {
    return await selagi(pid);
  } finally {
    lepas();
    await penahan;
  }
}

async function tungguAntre(pidPenahan: number, n: number) {
  for (let t = 0; t < 400; t++) {
    const [{ antre }] = await db.$queryRaw<{ antre: number }[]>`
      WITH RECURSIVE rantai(pid) AS (
        SELECT a.pid FROM pg_stat_activity a WHERE ${pidPenahan}::int = ANY(pg_blocking_pids(a.pid))
        UNION
        SELECT a.pid FROM pg_stat_activity a JOIN rantai r ON r.pid = ANY(pg_blocking_pids(a.pid))
      )
      SELECT count(*)::int AS "antre" FROM rantai`;
    if (antre >= n) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`antrean kunci tidak mencapai ${n}`);
}

async function berantre(pegang: (tx: Prisma.TransactionClient) => Promise<unknown>, kerja: (() => Promise<unknown>)[]): Promise<string[]> {
  const { janji } = await selagiTerkunci(pegang, async (pid) => {
    const janji: Promise<string>[] = [];
    for (const [i, k] of kerja.entries()) {
      janji.push(aksi(k));
      await tungguAntre(pid, i + 1);
    }
    return { janji };
  });
  return Promise.all(janji);
}

async function aksi(k: () => Promise<unknown>): Promise<string> {
  try {
    await k();
    return "ok";
  } catch (e) {
    const pesan = String((e as Error)?.message ?? e);
    return pesan.includes("static generation store missing") ? "ok" : pesan;
  }
}

async function main() {
  await bersihkan();
  const sinkronAwal = await periksaSinkron(db);
  const jurnalAwal = await db.jurnal.count();
  const hakAwal = await db.hakAksesPeran.count();
  const m = await db.pemetaanAkun.findUniqueOrThrow({ where: { id: "default" } });
  const akunKode = async (kode: string) => (await db.akun.findFirstOrThrow({ where: { kode } })).id;
  const kKas = await akunKode("1-1100");
  const akunBeban = await db.akun.findFirstOrThrow({ where: { jenis: "BEBAN", kelompok: false, perusahaanId: null }, orderBy: { kode: "asc" } });
  const gudang = await db.gudang.findFirstOrThrow({ orderBy: { kode: "asc" } });
  const kasir = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: "kasir" } });

  try {
    console.log("=== 1. Kunci baris per jenis: FOR NO KEY UPDATE pada tabel yang benar (butir 4 dan 6) ===");
    const pelanggan = await db.pelanggan.create({ data: { kode: `${AWALAN}-PLG`, nama: "Pelanggan Uji Kunci" } });
    const pemasok = await db.pemasok.create({ data: { kode: `${AWALAN}-PMS`, nama: "Pemasok Uji Kunci" } });
    const proyek = await db.proyek.create({ data: { kode: `${AWALAN}-PRY`, nama: "Proyek Uji Kunci" } });
    const mitra = await db.mitraProyek.create({ data: { proyekId: proyek.id, mitraIndukId: (await mitraIndukDariNama(db, "Mitra Uji Kunci")).id, nama: "Mitra Uji Kunci", nilai: 10 } });
    const id: Record<JenisPersetujuan, string> = {
      faktur: (await db.fakturPenjualan.create({ data: { nomor: `${AWALAN}-FJ1`, pelangganId: pelanggan.id } })).id,
      fakturPembelian: (await db.fakturPembelian.create({ data: { nomor: `${AWALAN}-FB1`, pemasokId: pemasok.id } })).id,
      dokumenKas: (await db.dokumenKas.create({ data: { nomor: `${AWALAN}-KM1`, jenis: "MASUK", akunKasId: kKas, akunLawanId: m.pendapatanPenjualanId!, jumlah: 1000, dibuatOleh: "kasir" } })).id,
      penyesuaian: (await db.penyesuaianPersediaan.create({ data: { nomor: `${AWALAN}-PS1`, gudangId: gudang.id, akunLawanId: akunBeban.id } })).id,
      peminjaman: (await db.peminjamanBarang.create({ data: { nomor: `${AWALAN}-PJ1`, gudangId: gudang.id, namaPengambil: "Uji", dicatatOlehNama: "Uji" } })).id,
      kerusakan: (await db.laporanKerusakanBarang.create({ data: { nomor: `${AWALAN}-LK1`, gudangId: gudang.id, namaPelapor: "Uji", dicatatOlehNama: "Uji" } })).id,
      aset: (await db.asetTetap.create({ data: { kode: `${AWALAN}-AST1`, nama: "Aset Uji Kunci", hargaPerolehan: 1000, umurBulan: 12, akunAsetId: kKas, akunBebanPenyusutanId: akunBeban.id, akunAkumulasiPenyusutanId: kKas } })).id,
      penggajian: (await db.penggajian.create({ data: { nomor: `${AWALAN}-GJ1`, periode: `${AWALAN}-2099-12`, bulan: "2099-12", akunKasId: kKas, penggunaNama: "Uji" } })).id,
      talanganMitra: (await db.talanganMitra.create({ data: { nomor: `${AWALAN}-TLM1`, tanggal: new Date(), proyekId: proyek.id, mitraId: mitra.id, akunBebanId: akunBeban.id, jumlah: 1000, deskripsi: "Uji", dicatatOlehNama: "Uji" } })).id,
      pembayaranMitra: (await db.pembayaranMitra.create({ data: { nomor: `${AWALAN}-BYM1`, tanggal: new Date(), proyekId: proyek.id, mitraId: mitra.id, akunKasId: kKas, jumlah: 1000, dicatatOlehNama: "Uji" } })).id,
      setoranPph21: (await db.setoranPph21.create({ data: { nomor: `${AWALAN}-SPP1`, masaPajak: "2026-01", tanggal: new Date(), akunKasId: kKas, jumlah: 1000, ntpn: "ABCDEFGH12345678", dibuatOlehNama: "Uji" } })).id,
      alokasiBiaya: (await db.alokasiBiayaProyek.create({ data: { nomor: `${AWALAN}-ALB1`, tanggal: new Date(), akunBebanId: akunBeban.id, jumlah: 1000, dibuatOlehNama: "Uji", baris: { create: [{ proyekId: proyek.id, jumlah: 1000 }] } } })).id,
      pengajuanPerubahan: (await db.pengajuanPerubahan.create({ data: { nomor: `${AWALAN}-AJU1`, jenis: "TUTUP_BUKU", sasaran: "Tahun buku 2099", tahun: 2099 } })).id,
    };
    pastikan(Object.keys(TABEL).length === Object.keys(BERKAS).length && (Object.keys(BERKAS) as JenisPersetujuan[]).every((j) => j in TABEL), "daftar tabel uji memuat setiap jenis di BERKAS");
    for (const jenis of Object.keys(BERKAS) as JenisPersetujuan[]) {
      const tabel = TABEL[jenis];
      const baris = id[jenis];
      const coba = (mode: string) => cobaKunci(() => db.$queryRawUnsafe(`SELECT 1 FROM "${tabel}" WHERE "id" = $1 FOR ${mode} NOWAIT`, baris));
      const [noKey, share, keyShare] = await selagiTerkunci(
        (tx) => BERKAS[jenis].kunci(tx, baris),
        async () => [await coba("NO KEY UPDATE"), await coba("SHARE"), await coba("KEY SHARE")],
      );
      pastikan(noKey === "55P03", `${jenis}: selagi kunci dipegang, FOR NO KEY UPDATE NOWAIT pada ${tabel} gagal 55P03 (${noKey})`);
      pastikan(share === "55P03", `${jenis}: FOR SHARE NOWAIT juga gagal 55P03, jadi kuncinya bukan FOR SHARE (${share})`);
      pastikan(keyShare === "ok", `${jenis}: FOR KEY SHARE NOWAIT (sisipan baris anak) tidak terhalang (${keyShare})`);
      const sesudah = await coba("NO KEY UPDATE");
      pastikan(sesudah === "ok", `${jenis}: sesudah kunci dilepas, NOWAIT berhasil (${sesudah})`);
      const [keyShareHapus, noKeyHapus] = await selagiTerkunci(
        (tx) => BERKAS[jenis].kunci(tx, baris, "hapus"),
        async () => [await coba("KEY SHARE"), await coba("NO KEY UPDATE")],
      );
      pastikan(keyShareHapus === "55P03" && noKeyHapus === "55P03", `${jenis}: selagi kunci hapus dipegang, FOR KEY SHARE dan NO KEY UPDATE NOWAIT gagal 55P03 (${keyShareHapus}, ${noKeyHapus})`);
    }

    console.log("=== 2. Posting Penyesuaian Stok mengunci baris stok (butir 2) ===");
    const barang = await db.barang.create({ data: { kode: `${AWALAN}-BRG`, nama: "Barang Uji Kunci", jenis: "BARANG" } });
    await db.stokBarang.create({ data: { barangId: barang.id, gudangId: gudang.id, jumlah: 10 } });
    const stok = async () => D((await db.stokBarang.findUniqueOrThrow({ where: { barangId_gudangId: { barangId: barang.id, gudangId: gudang.id } } })).jumlah).toFixed(2);
    const buatPs = (nomor: string, sebelum: number, sesudah: number) =>
      db.penyesuaianPersediaan.create({
        data: {
          nomor,
          gudangId: gudang.id,
          akunLawanId: akunBeban.id,
          statusPersetujuan: "MENUNGGU",
          diajukanOlehId: kasir.id,
          baris: { create: [{ barangId: barang.id, jumlahSebelum: sebelum, jumlahSesudah: sesudah, hargaSatuan: 100 }] },
        },
      });
    const p1 = await buatPs(`${AWALAN}-PS2`, 10, 12);
    const hasilP1 = await selagiTerkunci(
      async (tx) => {
        await tx.$queryRaw`SELECT 1 FROM "StokBarang" WHERE "barangId" = ${barang.id} AND "gudangId" = ${gudang.id} FOR UPDATE`;
        await tx.stokBarang.update({ where: { barangId_gudangId: { barangId: barang.id, gudangId: gudang.id } }, data: { jumlah: { decrement: 3 } } });
      },
      async (pid) => {
        const janji = sebagai("owner", () => aksi(() => setujuiDokumen("penyesuaian", p1.id)));
        await tungguAntre(pid, 1);
        return { janji };
      },
    ).then((h) => h.janji);
    const p1Akhir = await db.penyesuaianPersediaan.findUniqueOrThrow({ where: { id: p1.id } });
    pastikan(hasilP1.includes("sudah berubah sejak") && (await stok()) === "7.00", `setujui yang menunggu mutasi stok lain ditolak "sudah berubah", stok 7 tidak tertimpa 12 (${hasilP1}, stok ${await stok()})`);
    pastikan(p1Akhir.statusPersetujuan === "MENUNGGU" && p1Akhir.jurnalId === null, "penyesuaian yang ditolak tetap MENUNGGU tanpa jurnal");

    const p2 = await buatPs(`${AWALAN}-PS3`, 7, 9);
    await sebagai("owner", () => jalankan("setujui penyesuaian 7 ke 9", () => setujuiDokumen("penyesuaian", p2.id)));
    pastikan((await stok()) === "9.00" && (await db.penyesuaianPersediaan.findUniqueOrThrow({ where: { id: p2.id } })).jurnalId !== null, "kontrol: stok 9 dan jurnal penyesuaian tercatat");
    await sebagai("owner", () => jalankan("hapus penyesuaian 7 ke 9", () => hapusDokumen("penyesuaian", p2.id)));
    pastikan((await stok()) === "7.00", "hapus penyesuaian mengembalikan stok 7");

    for (let i = 1; i <= 3; i++) {
      const awal = Number(await stok());
      const a = await buatPs(`${AWALAN}-PS4${i}`, awal, awal + 2);
      const b = await buatPs(`${AWALAN}-PS5${i}`, awal, awal - 1);
      const [ha, hb] = await sebagai("owner", () => Promise.all([aksi(() => setujuiDokumen("penyesuaian", a.id)), aksi(() => setujuiDokumen("penyesuaian", b.id))]));
      const lolos = [ha, hb].filter((h) => h === "ok").length;
      const harap = ha === "ok" ? awal + 2 : awal - 1;
      pastikan(lolos === 1 && [ha, hb].some((h) => h.includes("sudah berubah sejak")) && (await stok()) === harap.toFixed(2), `putaran ${i}: dua penyesuaian serentak, tepat satu disetujui, stok ${await stok()} sesuai pemenang (${ha} | ${hb})`);
      for (const p of [a, b]) {
        const s = await db.penyesuaianPersediaan.findUniqueOrThrow({ where: { id: p.id } });
        if (s.statusPersetujuan === "DISETUJUI") await sebagai("owner", () => jalankan(`hapus ${s.nomor}`, () => hapusDokumen("penyesuaian", p.id)));
      }
      pastikan((await stok()) === awal.toFixed(2), `putaran ${i}: sesudah pemenang dihapus stok kembali ${awal}`);
    }
    pastikan((await periksaSinkron(db)).seimbang, "periksaSinkron seimbang sesudah uji penyesuaian");

    console.log("=== 3. Pesan ajukan dan tolak ganda (butir 5) ===");
    const km = await db.dokumenKas.create({ data: { nomor: `${AWALAN}-KM2`, jenis: "MASUK", akunKasId: kKas, akunLawanId: m.pendapatanPenjualanId!, jumlah: 2000, keterangan: `Kas masuk ${AWALAN}-KM2`, dibuatOleh: "kasir" } });
    await sebagai("kasir", () => jalankan("ajukan KM2", () => ajukanDokumen("dokumenKas", km.id)));
    await harusDitolak("ajukan KM2 lagi", () => sebagai("kasir", () => ajukanDokumen("dokumenKas", km.id)), `Kas Masuk / Kas Keluar ${AWALAN}-KM2 sudah berstatus "Menunggu persetujuan". Muat ulang halaman untuk melihat status terbarunya`);
    await sebagai("owner", () => jalankan("tolak KM2", () => tolakDokumen("dokumenKas", km.id, "Uji tolak")));
    await harusDitolak("tolak KM2 lagi", () => sebagai("owner", () => tolakDokumen("dokumenKas", km.id, "Uji tolak")), `${AWALAN}-KM2 sudah berstatus "Ditolak". Muat ulang halaman`);
    await sebagai("kasir", () => jalankan("ajukan ulang KM2 sesudah ditolak", () => ajukanDokumen("dokumenKas", km.id)));
    await sebagai("owner", () => jalankan("setujui KM2", () => setujuiDokumen("dokumenKas", km.id)));
    const jurnalKm2 = (await db.dokumenKas.findUniqueOrThrow({ where: { id: km.id } })).jurnalId!;
    await harusDitolak("setujui KM2 lagi (pesan lama)", () => sebagai("owner", () => setujuiDokumen("dokumenKas", km.id)), "sudah disetujui dan jurnalnya sudah masuk buku besar");
    await harusDitolak("ajukan KM2 yang sudah disetujui (pesan lama)", () => sebagai("kasir", () => ajukanDokumen("dokumenKas", km.id)), "sudah disetujui dan jurnalnya sudah masuk buku besar");
    await harusDitolak("KASIR tanpa kas-masuk.hapus menghapus jurnal KM2", () => sebagai("kasir", () => hapusDokumen("jurnal", jurnalKm2)), "tidak punya hak");
    pastikan((await db.jurnal.count({ where: { id: jurnalKm2 } })) === 1 && (await db.dokumenKas.findUniqueOrThrow({ where: { id: km.id } })).jurnalId === jurnalKm2, "jurnal KM2 dan dokumen kasnya tetap utuh sesudah penolakan hak");
    await sebagai("owner", () => jalankan("hapus jurnal KM2 lewat menu jurnal (jenis jurnal)", () => hapusDokumen("jurnal", jurnalKm2)));
    pastikan((await db.jurnal.count({ where: { id: jurnalKm2 } })) === 0 && (await db.dokumenKas.count({ where: { id: km.id } })) === 0, "hapus lewat jenis jurnal membuang jurnal KM2 dan dokumen kasnya");
    pastikan((await db.logAktivitas.count({ where: { aksi: "HAPUS", jenis: "Kas Masuk / Kas Keluar", nomor: `${AWALAN}-KM2` } })) === 1, "log HAPUS dokumen kas KM2 tercatat");
    const km3 = await db.dokumenKas.create({ data: { nomor: `${AWALAN}-KM3`, jenis: "MASUK", akunKasId: kKas, akunLawanId: m.pendapatanPenjualanId!, jumlah: 1000, keterangan: `Kas masuk ${AWALAN}-KM3`, dibuatOleh: "kasir" } });
    await sebagai("kasir", () => jalankan("ajukan KM3", () => ajukanDokumen("dokumenKas", km3.id)));
    await sebagai("owner", () => jalankan("setujui KM3", () => setujuiDokumen("dokumenKas", km3.id)));
    const jurnalKm3 = (await db.dokumenKas.findUniqueOrThrow({ where: { id: km3.id } })).jurnalId!;
    await sebagai("owner", () => jalankan("hapus KM3 lewat dokumen kas", () => hapusDokumen("dokumenKas", km3.id)));
    pastikan((await db.jurnal.count({ where: { id: jurnalKm3 } })) === 0, "hapus lewat dokumen kas membuang jurnal KM3");

    console.log("=== 4. Penyesuaian dua baris berurutan terbalik dan baris stok baru (tinjauan perbaikan P22 butir 3 dan 5) ===");
    const [bA, bB] = (
      await Promise.all([1, 2].map((i) => db.barang.create({ data: { kode: `${AWALAN}-BRG${i}`, nama: `Barang Uji Kunci ${i}`, jenis: "BARANG" } })))
    ).sort((x, y) => (x.id < y.id ? -1 : 1));
    for (const b of [bA, bB]) await db.stokBarang.create({ data: { barangId: b.id, gudangId: gudang.id, jumlah: 10 } });
    const stokDari = async (barangId: string) => D((await db.stokBarang.findUnique({ where: { barangId_gudangId: { barangId, gudangId: gudang.id } } }))?.jumlah ?? -1).toFixed(2);
    const tersediaDari = async (barangId: string) => D(await stokDari(barangId)).minus((await petaDiLuar(db, { gudangId: gudang.id, barangIds: [barangId] })).get(kunciDiLuar(barangId, gudang.id)) ?? 0).toFixed(2);
    const buatPsBaris = (nomor: string, baris: { barangId: string; jumlahSebelum: number; jumlahSesudah: number }[]) =>
      db.penyesuaianPersediaan.create({
        data: { nomor, gudangId: gudang.id, akunLawanId: akunBeban.id, statusPersetujuan: "MENUNGGU", diajukanOlehId: kasir.id, baris: { create: baris.map((b) => ({ ...b, hargaSatuan: 100 })) } },
      });
    const x = await buatPsBaris(`${AWALAN}-PS6`, [
      { barangId: bB.id, jumlahSebelum: 10, jumlahSesudah: 11 },
      { barangId: bA.id, jumlahSebelum: 10, jumlahSesudah: 12 },
    ]);
    const y = await buatPsBaris(`${AWALAN}-PS7`, [
      { barangId: bA.id, jumlahSebelum: 10, jumlahSesudah: 9 },
      { barangId: bB.id, jumlahSebelum: 10, jumlahSesudah: 8 },
    ]);
    const [hx, hy] = await sebagai("owner", () =>
      berantre((tx) => tx.$queryRaw`SELECT 1 FROM "StokBarang" WHERE "barangId" = ${bB.id} AND "gudangId" = ${gudang.id} FOR UPDATE`, [
        () => setujuiDokumen("penyesuaian", x.id),
        () => setujuiDokumen("penyesuaian", y.id),
      ]),
    );
    pastikan(hx === "ok" && hy.includes("sudah berubah sejak") && !/deadlock|40P01/i.test(hx + hy), `X (B, A) disetujui, Y (A, B) ditolak "sudah berubah", tanpa deadlock (${hx} | ${hy})`);
    pastikan((await stokDari(bA.id)) === "12.00" && (await stokDari(bB.id)) === "11.00", "stok A 12 dan B 11 sesuai X");
    await sebagai("owner", () => jalankan("hapus X", () => hapusDokumen("penyesuaian", x.id)));
    pastikan((await stokDari(bA.id)) === "10.00" && (await stokDari(bB.id)) === "10.00", "hapus X mengembalikan A dan B ke 10");

    const bC = await db.barang.create({ data: { kode: `${AWALAN}-BRG3`, nama: "Barang Uji Kunci 3", jenis: "BARANG" } });
    const z = await buatPsBaris(`${AWALAN}-PS8`, [{ barangId: bC.id, jumlahSebelum: 0, jumlahSesudah: 5 }]);
    const [hz] = await sebagai("owner", () =>
      berantre((tx) => tx.stokBarang.create({ data: { barangId: bC.id, gudangId: gudang.id, jumlah: 3 } }), [() => setujuiDokumen("penyesuaian", z.id)]),
    );
    pastikan(hz.includes("sudah berubah sejak") && hz.includes("sekarang 3") && (await stokDari(bC.id)) === "3.00", `baris stok baru: setujui menunggu sisipan lain lalu ditolak, stok C tetap 3 (${hz})`);
    await db.stokBarang.delete({ where: { barangId_gudangId: { barangId: bC.id, gudangId: gudang.id } } });
    const z2 = await buatPsBaris(`${AWALAN}-PS9`, [{ barangId: bC.id, jumlahSebelum: 0, jumlahSesudah: 5 }]);
    await sebagai("owner", () => jalankan("setujui penyesuaian C 0 ke 5 tanpa baris stok", () => setujuiDokumen("penyesuaian", z2.id)));
    pastikan((await stokDari(bC.id)) === "5.00", "baris stok C dibuat dengan 5");
    await sebagai("owner", () => jalankan("hapus penyesuaian C", () => hapusDokumen("penyesuaian", z2.id)));
    pastikan((await stokDari(bC.id)) === "0.00", "hapus penyesuaian C mengembalikan stok 0");

    for (let i = 1; i <= 3; i++) {
      const [bD, bE] = (
        await Promise.all([1, 2].map((j) => db.barang.create({ data: { kode: `${AWALAN}-BRN${i}${j}`, nama: `Barang Baru Uji ${i}.${j}`, jenis: "BARANG" } })))
      ).sort((p1, p2) => (p1.id < p2.id ? -1 : 1));
      const u = await buatPsBaris(`${AWALAN}-PSN${i}1`, [
        { barangId: bE.id, jumlahSebelum: 0, jumlahSesudah: 4 },
        { barangId: bD.id, jumlahSebelum: 0, jumlahSesudah: 5 },
      ]);
      const v = await buatPsBaris(`${AWALAN}-PSN${i}2`, [
        { barangId: bD.id, jumlahSebelum: 0, jumlahSesudah: 2 },
        { barangId: bE.id, jumlahSebelum: 0, jumlahSesudah: 3 },
      ]);
      let lepas!: () => void;
      let siap!: (pid: number) => void;
      const tahan = new Promise<void>((r) => (lepas = r));
      const terkunci = new Promise<number>((r) => (siap = r));
      const penahan = db
        .$transaction(async (tx) => {
          await tx.stokBarang.create({ data: { barangId: bD.id, gudangId: gudang.id, jumlah: 0 } });
          const [{ pid }] = await tx.$queryRaw<{ pid: number }[]>`SELECT pg_backend_pid() AS "pid"`;
          siap(pid);
          await tahan;
          throw new Error("batal penahan");
        })
        .catch(() => undefined);
      const pid = await terkunci;
      const janjiV = aksi(() => sebagai("owner", () => setujuiDokumen("penyesuaian", v.id)));
      await tungguAntre(pid, 1);
      const janjiU = aksi(() => sebagai("owner", () => setujuiDokumen("penyesuaian", u.id)));
      await tungguAntre(pid, 2);
      lepas();
      await penahan;
      const [hu, hv] = await Promise.all([janjiU, janjiV]);
      const lolos = [hu, hv].filter((h) => h === "ok").length;
      pastikan(lolos === 1 && [hu, hv].some((h) => h.includes("sudah berubah sejak")) && !/deadlock|40P01/i.test(hu + hv), `putaran ${i}: dua barang baru urutan terbalik, tepat satu disetujui tanpa deadlock (${hu} | ${hv})`);
      const pemenang = hu === "ok" ? u : v;
      await sebagai("owner", () => jalankan(`hapus ${pemenang.nomor}`, () => hapusDokumen("penyesuaian", pemenang.id)));
      pastikan((await stokDari(bD.id)) === "0.00" && (await stokDari(bE.id)) === "0.00", `putaran ${i}: hapus pemenang mengembalikan stok D dan E ke 0`);
    }

    console.log("=== 5. Hapus peminjaman melawan setujui dan konfirmasi kembali (tinjauan perbaikan P22 butir 2 dan 5) ===");
    const bP = await db.barang.create({ data: { kode: `${AWALAN}-BRG4`, nama: "Barang Uji Pinjam", jenis: "BARANG" } });
    await db.stokBarang.create({ data: { barangId: bP.id, gudangId: gudang.id, jumlah: 10 } });
    const buatPj = (nomor: string) =>
      db.peminjamanBarang.create({
        data: { nomor, gudangId: gudang.id, namaPengambil: "Uji", dicatatOlehNama: "Uji", statusPersetujuan: "MENUNGGU", diajukanOlehId: kasir.id, baris: { create: [{ barangId: bP.id, jumlah: 4 }] } },
      });
    const kunciPj = (pjId: string) => (tx: Prisma.TransactionClient) => BERKAS.peminjaman.kunci(tx, pjId);
    for (const [i, setujuiDulu] of [true, false].entries()) {
      const pj = await buatPj(`${AWALAN}-PJS${i + 1}`);
      const setujui = () => setujuiDokumen("peminjaman", pj.id);
      const hapus = () => hapusDokumen("peminjamanBarang", pj.id);
      const h = await sebagai("owner", () => berantre(kunciPj(pj.id), setujuiDulu ? [setujui, hapus] : [hapus, setujui]));
      const [hS, hH] = setujuiDulu ? h : [h[1], h[0]];
      pastikan(
        hH === "ok" && (setujuiDulu ? hS === "ok" : hS.includes("tidak ditemukan")) && (await db.peminjamanBarang.count({ where: { id: pj.id } })) === 0 && (await stokDari(bP.id)) === "10.00",
        `peminjaman, ${setujuiDulu ? "setujui lalu hapus" : "hapus lalu setujui"}: dokumen hilang dan stok kembali 10 (${hS} | ${hH}, stok ${await stokDari(bP.id)})`,
      );
    }
    for (const [i, konfirmasiDulu] of [true, false].entries()) {
      const pj = await buatPj(`${AWALAN}-PJK${i + 1}`);
      await sebagai("owner", () => jalankan(`setujui ${pj.nomor}`, () => setujuiDokumen("peminjaman", pj.id)));
      await db.barisPeminjamanBarang.updateMany({ where: { peminjamanId: pj.id }, data: { jumlahDiajukanKembali: 3 } });
      pastikan((await stokDari(bP.id)) === "10.00" && (await tersediaDari(bP.id)) === "6.00", `${pj.nomor}: StokBarang tetap 10, tersedia 6 sesudah disetujui, 3 diklaim kembali`);
      const konfirmasi = () => {
        const fd = new FormData();
        fd.set("baris", JSON.stringify([{ barangId: bP.id, jumlahKembali: 3 }]));
        fd.set("catatan", "Uji konfirmasi");
        return konfirmasiKembaliPeminjamanBarang(pj.id, fd);
      };
      const hapus = () => hapusDokumen("peminjamanBarang", pj.id);
      const h = await sebagai("owner", () => berantre(kunciPj(pj.id), konfirmasiDulu ? [konfirmasi, hapus] : [hapus, konfirmasi]));
      const [hK, hH] = konfirmasiDulu ? h : [h[1], h[0]];
      pastikan(
        hH === "ok" && (konfirmasiDulu ? hK === "ok" : hK.includes("tidak ditemukan")) && (await db.peminjamanBarang.count({ where: { id: pj.id } })) === 0 && (await stokDari(bP.id)) === "10.00",
        `peminjaman, ${konfirmasiDulu ? "konfirmasi lalu hapus" : "hapus lalu konfirmasi"}: tanpa deadlock, stok kembali tepat 10 (${hK} | ${hH}, stok ${await stokDari(bP.id)})`,
      );
    }
  } finally {
    await bersihkan();
  }
  pastikan((await db.jurnal.count()) === jurnalAwal, "jumlah jurnal sama dengan sebelum uji");
  pastikan((await db.hakAksesPeran.count()) === hakAwal, "HakAksesPeran tidak berubah");
  const sinkronAkhir = await periksaSinkron(db);
  pastikan(sinkronAkhir.seimbang && JSON.stringify(sinkronAkhir) === JSON.stringify(sinkronAwal), "periksaSinkron seimbang dan sama dengan sebelum uji");
  console.log("=== DONE, all kunci-persetujuan checks passed ===");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
