process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { aturPersetujuan, formulir, harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";
import { ambilPemetaanAkun } from "../src/lib/akuntansi";
import { hapusDokumen } from "../src/lib/aksi/hapusDokumen";
import { batalkanTagihanTermin, terbitkanTagihanTermin, ubahRencanaTermin } from "../src/lib/aksi/dokumenPenjualan";
import { batalkanPesanan } from "../src/lib/aksi/pembatalanPesanan";
import { buatFaktur, buatPengiriman } from "../src/lib/aksi/penjualan/pengirimanFaktur";
import { buatPesanan } from "../src/lib/aksi/penjualan/penawaranPesanan";
import { buatUangMuka } from "../src/lib/aksi/penjualan/penerimaanUangMuka";
import { labaRugiKas } from "../src/lib/basisKas";
import { ringkasanKeuanganProyek } from "../src/lib/keuanganProyek";
import { saldoAkunPeriode } from "../src/lib/laporan";
import { ringkasanPendapatan } from "../src/lib/laporanPendapatan";
import { laporanPiutang } from "../src/lib/laporanRekanan";
import { bacaRencanaBatal } from "../src/lib/pembatalanPesanan";
import { ringkasanProyek } from "../src/lib/proyek";
import { periksaSinkron } from "../src/lib/sinkron";
import { D, jumlahkan } from "../src/lib/uang";
import { hariIniWib } from "../src/lib/waktu";

const CAP = `BTL${Date.now().toString(36)}`;
const HARI = hariIniWib(), TAHUN = Number(HARI.slice(0, 4));
const PUTARAN = Number(process.env.UJI_PUTARAN ?? 6);
const mulaiUji = new Date();
const catatan = console.log;
const diam = async <T>(kerja: () => Promise<T>): Promise<T> => {
  console.log = () => {};
  try {
    return await kerja();
  } finally {
    console.log = catatan;
  }
};
const lakukan = (kerja: () => Promise<unknown>) => jalankan("langkah", kerja);
const hasil = async (kerja: () => Promise<unknown>): Promise<string> => {
  try {
    await lakukan(kerja);
    return "ok";
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
};
const sama = (a: unknown, b: unknown) => D(a as never).equals(D(b as never));
const periode = { dari: new Date(`${TAHUN}-01-01T00:00:00`), sampai: new Date(`${TAHUN}-12-31T23:59:59`) } as never;

type Konteks = { pelangganId: string; barangId: string; gudangId: string; kasId: string; proyekId: string; uangMukaId: string; pendapatanId: string };

const bacaPesanan = (id: string) => db.pesananPenjualan.findUniqueOrThrow({ where: { id }, include: { baris: true, rencanaTermin: { orderBy: { no: "asc" } }, uangMuka: { orderBy: { nomor: "asc" } }, pembatalan: { include: { hangus: true, jurnal: { include: { baris: { include: { akun: true } } } } } } } });

async function saldo(akunId: string) {
  const a = await db.barisJurnal.aggregate({ where: { akunId }, _sum: { debit: true, kredit: true } });
  return D(a._sum.debit ?? 0).minus(a._sum.kredit ?? 0);
}

async function pesananBaru(k: Konteks, dp: number[], isian: object = {}): Promise<string> {
  return diam(async () => {
    const lama = new Set((await db.pesananPenjualan.findMany({ where: { pelangganId: k.pelangganId }, select: { id: true } })).map((p) => p.id));
    await lakukan(() => buatPesanan(formulir({ pelangganId: k.pelangganId, proyekId: k.proyekId, ppnPersen: 0, baris: [{ barangId: k.barangId, jumlah: 4, harga: 250_000 }], ...isian })));
    const p = (await db.pesananPenjualan.findMany({ where: { pelangganId: k.pelangganId }, select: { id: true } })).find((x) => !lama.has(x.id))!;
    for (const jumlah of dp) await lakukan(() => buatUangMuka(formulir({ pesananId: p.id, akunId: k.kasId, jumlah })));
    return p.id;
  });
}

const isiBatal = async (pesananId: string, lain: object = {}) => formulir({ pesananId, tanggal: HARI, alasan: "Acara tidak jadi", setuju: "ya", dp: (await bacaRencanaBatal(db, pesananId)).sidik, ...lain });
const batalkan = async (pesananId: string, lain: object = {}) => batalkanPesanan(await isiBatal(pesananId, lain));

async function cocok(label: string) {
  for (const s of [await periksaSinkron(db, { perusahaanId: "utama" }), await periksaSinkron(db)]) {
    pastikan(s.seimbang && s.uangMuka.selisih.isZero() && s.piutang.selisih.isZero() && s.barangTerkirim.selisih.isZero(), `${label}: neraca saldo seimbang, uang muka, piutang, dan barang terkirim selisih 0`);
  }
}

async function potret(k: Konteks) {
  const [kas, uangMuka, pendapatan, lrKas, lr, perPelanggan, proyek, uangProyek, piutang] = [
    await saldo(k.kasId), await saldo(k.uangMukaId), await saldo(k.pendapatanId), await labaRugiKas(db, periode, { perusahaanId: "utama" }),
    await saldoAkunPeriode(db, new Date(`${TAHUN}-01-01T00:00:00`), new Date(`${TAHUN}-12-31T23:59:59`), true, { perusahaanId: "utama" }),
    await ringkasanPendapatan(db, periode, { perusahaanId: "utama" }), await ringkasanProyek(db, k.proyekId), await ringkasanKeuanganProyek(db, k.proyekId),
    await laporanPiutang(db, new Date(`${HARI}T23:59:59`), "utama"),
  ];
  return {
    kas: kas.toFixed(2), uangMuka: uangMuka.toFixed(2), pendapatan: pendapatan.toFixed(2), surplusKas: lrKas.surplus.toFixed(2), piutang: piutang.total.toFixed(2),
    laba: jumlahkan(lr.filter((a) => a.jenis === "PENDAPATAN" || a.jenis === "BEBAN").map((a) => (a.jenis === "PENDAPATAN" ? D(a.saldo) : D(a.saldo).neg()))).toFixed(2),
    pelanggan: JSON.stringify(perPelanggan).includes(`Pelanggan ${CAP}`), totalPesanan: proyek!.pemasukan.totalPesanan.toFixed(2),
    kontrak: uangProyek!.ringkasan.kontrak.toFixed(2), ditagih: uangProyek!.ringkasan.ditagih.toFixed(2), diterima: uangProyek!.ringkasan.diterima.toFixed(2), piutangProyek: uangProyek!.ringkasan.piutang.toFixed(2), belumDitagih: uangProyek!.ringkasan.belumDitagih.toFixed(2),
  };
}

async function alurUtama(k: Konteks) {
  const id = await pesananBaru(k, [300_000, 200_000]);
  const p = await bacaPesanan(id);
  const [satu, dua] = p.uangMuka;
  const awal = await potret(k);
  await cocok("sebelum dibatalkan");

  await harusDitolak("tanpa alasan", () => batalkan(id, { alasan: " " }), "Alasan pembatalan wajib diisi");
  await harusDitolak("alasan terlalu panjang", () => batalkan(id, { alasan: "x".repeat(501) }), "paling panjang 500 huruf");
  await harusDitolak("tanpa persetujuan", () => batalkan(id, { setuju: "" }), `${satu.nomor} Rp 300.000, ${dua.nomor} Rp 200.000 menjadi pendapatan dan tidak dikembalikan`);
  await harusDitolak("daftar DP basi", () => batalkan(id, { dp: `${satu.nomor}=300000.00` }), "berubah sejak halaman ini dibuka. Sekarang yang menjadi pendapatan Rp 500.000");
  await harusDitolak("tanpa tanggal", () => batalkan(id, { tanggal: "" }), "Tanggal pembatalan wajib diisi");
  await harusDitolak("tanggal tidak ada", () => batalkan(id, { tanggal: `${TAHUN}-02-31` }), "tidak valid");
  await harusDitolak("masa depan", () => batalkan(id, { tanggal: `${TAHUN + 1}-01-01` }), "masa depan");
  await harusDitolak("sebelum uang mukanya", () => batalkan(id, { tanggal: "2001-01-01" }), "tidak boleh sebelum tanggal pesanan dan uang mukanya");
  await harusDitolak("pesanan palsu", () => batalkanPesanan(formulir({ pesananId: "tidak-ada", tanggal: HARI, alasan: "x" })), "Data tidak ditemukan");
  await sebagai("gudang", () => harusDitolak("peran gudang", () => batalkan(id), "tidak punya hak"));
  await sebagai("kasir", () => harusDitolak("peran kasir", () => batalkan(id), "tidak punya hak"));
  const adminAsli = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: "admin" } });
  const lain = await db.perusahaan.findFirstOrThrow({ where: { id: { not: "utama" }, aktif: true } });
  const terbatas = await db.pengguna.create({ data: { namaPengguna: CAP.toLowerCase(), nama: CAP, kataSandiHash: adminAsli.kataSandiHash, peran: "ADMIN", aksesPerusahaan: { create: [{ perusahaanId: lain.id }] } } });
  try {
    await sebagai(terbatas.namaPengguna, () => harusDitolak("admin perusahaan lain membatalkan", () => batalkan(id), "Data tidak ditemukan"));
    if (!(await db.tutupBuku.findUnique({ where: { tahun: TAHUN } }))) {
      const tutup = await db.tutupBuku.create({ data: { tahun: TAHUN, labaBersih: 0, penggunaNama: CAP } });
      try {
        await harusDitolak("tahun tertutup", () => batalkan(id), `Tahun buku ${TAHUN} sudah ditutup`);
      } finally {
        await db.tutupBuku.delete({ where: { id: tutup.id } });
      }
    }
    pastikan((await db.pembatalanPesanan.count({ where: { pesananId: id } })) === 0 && JSON.stringify(await potret(k)) === JSON.stringify(awal), "kiriman yang ditolak tidak mengubah apa pun");

    await sebagai("admin", () => lakukan(() => batalkan(id)));
    const b = await bacaPesanan(id);
    const btl = b.pembatalan!;
    pastikan(/^BTL-\d{4}-\d{4,}$/.test(btl.nomor) && b.status === "DIBATALKAN" && btl.statusSebelum === p.status && sama(btl.jumlah, 500_000) && btl.hangus.length === 2, `${btl.nomor} mencatat dua uang muka hangus 500.000`);
    const j = btl.jurnal!;
    const debit = j.baris.filter((x) => D(x.debit).gt(0)), kredit = j.baris.filter((x) => D(x.kredit).gt(0));
    pastikan(j.nomor.startsWith("JU-BTL-") && debit.length === 2 && debit.every((x) => x.akunId === k.uangMukaId) && sama(jumlahkan(debit.map((x) => x.debit)), 500_000) && kredit.length === 1 && kredit[0].akunId === k.pendapatanId && sama(kredit[0].kredit, 500_000), `jurnal ${j.nomor}: Dr ${debit[0].akun.kode} ${debit[0].akun.nama}, Cr ${kredit[0].akun.kode} ${kredit[0].akun.nama} 500.000`);
    pastikan(j.perusahaanId === "utama" && j.proyekId === k.proyekId, "jurnal membawa perusahaan dan proyek pesanannya");
    const kini = await potret(k);
    pastikan(kini.kas === awal.kas && kini.surplusKas === awal.surplusKas && kini.piutang === awal.piutang, "kas, laba rugi kas, dan umur piutang tidak bergerak");
    pastikan(sama(D(kini.uangMuka).minus(awal.uangMuka), 500_000) && sama(D(kini.pendapatan).minus(awal.pendapatan), -500_000) && sama(D(kini.laba).minus(awal.laba), 500_000), "uang muka turun 500.000, pendapatan dan laba rugi naik 500.000");
    pastikan(kini.pelanggan && !awal.pelanggan, "laporan pendapatan mengaitkannya ke pelanggan pesanan");
    pastikan(sama(kini.totalPesanan, D(awal.totalPesanan).minus(1_000_000)) && sama(D(kini.kontrak).minus(awal.kontrak), -500_000) && sama(D(kini.ditagih).minus(awal.ditagih), 500_000) && kini.diterima === awal.diterima && sama(kini.piutangProyek, 0) && sama(kini.belumDitagih, 0), `laporan proyek: kontrak ${kini.kontrak}, ditagih ${kini.ditagih}, diterima ${kini.diterima}, piutang 0, belum ditagih 0`);
    await cocok("sesudah dibatalkan");

    await harusDitolak("dibatalkan dua kali", () => batalkan(id), "sudah dibatalkan");
    await harusDitolak("faktur memakai DP hangus", () => buatFaktur(formulir({ pesananId: id, ppnPersen: 0, uangMuka: 100_000, baris: [{ barangId: k.barangId, jumlah: 4, harga: 250_000 }] })), "");
    await harusDitolak("faktur tanpa DP", () => buatFaktur(formulir({ pesananId: id, ppnPersen: 0, baris: [{ barangId: k.barangId, jumlah: 4, harga: 250_000 }] })), "dibatalkan");
    await harusDitolak("surat jalan", () => buatPengiriman(formulir({ pesananId: id, gudangId: k.gudangId, baris: [{ barisPesananId: b.baris[0].id, barangId: k.barangId, jumlah: 1 }] })), "dibatalkan");
    await harusDitolak("uang muka baru", () => buatUangMuka(formulir({ pesananId: id, akunId: k.kasId, jumlah: 1 })), "dibatalkan");
    await harusDitolak("rencana termin", () => ubahRencanaTermin("pesanan", id, formulir({ rencanaTermin: [{ label: "DP", nilai: 50 }, { label: "Pelunasan" }] })), "dibatalkan");
    await harusDitolak("hapus uang muka", () => hapusDokumen("uangMuka", satu.id), `lewat pembatalan ${btl.nomor}`);
    await harusDitolak("hapus pesanan", () => hapusDokumen("pesanan", id), `sudah dibatalkan lewat ${btl.nomor}`);

    await sebagai("kasir", () => harusDitolak("kasir mengaktifkan lagi", () => hapusDokumen("pembatalanPesanan", btl.id), "tidak punya hak"));
    await sebagai(terbatas.namaPengguna, () => harusDitolak("admin perusahaan lain mengaktifkan lagi", () => hapusDokumen("pembatalanPesanan", btl.id), ""));
    if (!(await db.tutupBuku.findUnique({ where: { tahun: TAHUN } }))) {
      const tutup = await db.tutupBuku.create({ data: { tahun: TAHUN, labaBersih: 0, penggunaNama: CAP } });
      try {
        await harusDitolak("mengaktifkan lagi di tahun tertutup", () => hapusDokumen("pembatalanPesanan", btl.id), `Tahun buku ${TAHUN} sudah ditutup`);
      } finally {
        await db.tutupBuku.delete({ where: { id: tutup.id } });
      }
    }
    await sebagai("admin", () => lakukan(() => hapusDokumen("pembatalanPesanan", btl.id)));
    const pulih = await bacaPesanan(id);
    pastikan(pulih.status === p.status && !pulih.pembatalan && pulih.uangMuka.every((u) => sama(u.jumlahDipakai, 0)) && (await db.jurnal.count({ where: { id: btl.jurnalId! } })) === 0, "aktifkan lagi mengembalikan pesanan dan uang muka, jurnalnya hilang");
    pastikan(JSON.stringify(await potret(k)) === JSON.stringify(awal), "semua angka laporan kembali seperti semula");
    await cocok("sesudah diaktifkan lagi");
    await lakukan(() => buatFaktur(formulir({ pesananId: id, ppnPersen: 0, uangMuka: 500_000, baris: [{ barangId: k.barangId, jumlah: 4, harga: 250_000 }] })));
    pastikan((await bacaPesanan(id)).uangMuka.every((u) => sama(u.jumlah, u.jumlahDipakai)), "uang mukanya bisa dipakai lagi di faktur");
    const log = await db.logAktivitas.findMany({ where: { waktu: { gte: mulaiUji }, nomor: btl.nomor } });
    pastikan(log.length === 2 && log.some((l) => l.aksi === "BUAT" && l.modul === "penjualan" && l.perusahaanId === "utama" && l.keterangan!.includes(satu.nomor)) && log.some((l) => l.aksi === "HAPUS"), "catat dan hapus masuk log aktivitas");
  } finally {
    await db.pengguna.delete({ where: { id: terbatas.id } });
  }
}

async function penghalang(k: Konteks) {
  const denganFaktur = await pesananBaru(k, [100_000]);
  await diam(() => lakukan(() => buatFaktur(formulir({ pesananId: denganFaktur, ppnPersen: 0, baris: [{ barangId: k.barangId, jumlah: 1, harga: 250_000 }] }))));
  await harusDitolak("masih ada faktur", () => batalkan(denganFaktur), "Hapus faktur itu dulu");
  const denganSj = await pesananBaru(k, []);
  const baris = (await bacaPesanan(denganSj)).baris[0].id;
  await diam(() => lakukan(() => buatPengiriman(formulir({ pesananId: denganSj, gudangId: k.gudangId, baris: [{ barisPesananId: baris, barangId: k.barangId, jumlah: 1 }] }))));
  await harusDitolak("masih ada surat jalan", () => batalkan(denganSj), "Hapus surat jalan itu dulu");

  const termin = await pesananBaru(k, [], { rencanaTermin: [{ label: "DP", nilai: 50 }, { label: "Pelunasan" }] });
  const butir = (await bacaPesanan(termin)).rencanaTermin;
  await diam(() => lakukan(() => terbitkanTagihanTermin(butir[0].id, formulir({}))));
  await harusDitolak("tagihan termin belum dibayar", () => batalkan(termin), "Tagihan termin DP sudah diterbitkan dan belum dibayar");
  await diam(() => lakukan(() => batalkanTagihanTermin(butir[0].id)));
  await diam(() => lakukan(() => terbitkanTagihanTermin(butir[0].id, formulir({}))));
  await diam(() => lakukan(() => buatUangMuka(formulir({ pesananId: termin, akunId: k.kasId, rencanaTerminId: butir[0].id, jumlah: 400_000 }))));
  await lakukan(() => batalkan(termin));
  pastikan(sama((await bacaPesanan(termin)).pembatalan!.jumlah, 400_000), "termin yang sudah dibayar tidak menghalangi dan pembayarannya menjadi pendapatan");
  await harusDitolak("tagihan termin baru", () => terbitkanTagihanTermin(butir[1].id, formulir({})), "dibatalkan");

  aturPersetujuan(true);
  try {
    const draf = await pesananBaru(k, [100_000]);
    const u = (await bacaPesanan(draf)).uangMuka[0];
    if (u.statusPersetujuan !== "DISETUJUI") {
      pastikan((await bacaRencanaBatal(db, draf)).halangan.some((h) => h.includes(`${u.nomor} belum disetujui`)), `uang muka ${u.statusPersetujuan} menghalangi pembatalan`);
      await harusDitolak("uang muka belum disetujui", () => batalkan(draf), "belum disetujui");
    }
    await db.uangMukaPelanggan.update({ where: { id: u.id }, data: { statusPersetujuan: "DRAFT" } });
    await harusDitolak("uang muka draf", () => batalkan(draf), "Setujui atau hapus uang muka itu dulu");
    await db.uangMukaPelanggan.update({ where: { id: u.id }, data: { statusPersetujuan: u.statusPersetujuan } });
  } finally {
    aturPersetujuan(false);
  }

  const kosong = await pesananBaru(k, []);
  await lakukan(() => batalkan(kosong, { setuju: "" }));
  const b = (await bacaPesanan(kosong)).pembatalan!;
  pastikan(b.jurnalId === null && sama(b.jumlah, 0) && b.hangus.length === 0, "pesanan tanpa uang muka dibatalkan tanpa jurnal");
  await lakukan(() => hapusDokumen("pembatalanPesanan", b.id));
  pastikan((await bacaPesanan(kosong)).status !== "DIBATALKAN", "dan bisa diaktifkan lagi");
  await cocok("sesudah semua penghalang");
}

async function lomba(k: Konteks) {
  const adu: Record<string, (id: string, barisId: string, umId: string, terminId: string) => Promise<unknown>> = {
    "faktur yang memakai DP": (id) => buatFaktur(formulir({ pesananId: id, ppnPersen: 0, uangMuka: 300_000, baris: [{ barangId: k.barangId, jumlah: 4, harga: 250_000 }] })),
    "faktur tanpa DP": (id) => buatFaktur(formulir({ pesananId: id, ppnPersen: 0, baris: [{ barangId: k.barangId, jumlah: 4, harga: 250_000 }] })),
    "surat jalan": (id, barisId) => buatPengiriman(formulir({ pesananId: id, gudangId: k.gudangId, baris: [{ barisPesananId: barisId, barangId: k.barangId, jumlah: 1 }] })),
    "uang muka baru": (id) => buatUangMuka(formulir({ pesananId: id, akunId: k.kasId, jumlah: 50_000 })),
    "hapus uang muka": (_id, _b, umId) => hapusDokumen("uangMuka", umId),
    "tagihan termin": (_id, _b, _u, terminId) => terbitkanTagihanTermin(terminId, formulir({})),
    "pembatalan kedua": (id) => batalkan(id),
  };
  for (const [nama, lawan] of Object.entries(adu)) {
    let menang = 0;
    for (let i = 0; i < PUTARAN; i++) {
      const id = await pesananBaru(k, [300_000], { rencanaTermin: [{ label: "DP", nilai: 50 }, { label: "Pelunasan" }] });
      const p = await bacaPesanan(id);
      const isi = await isiBatal(id);
      const jeda = () => new Promise((r) => setTimeout(r, (i % 3) * 8));
      const r = await diam(() => Promise.all([
        hasil(async () => { if (i % 2) await jeda(); await batalkanPesanan(isi); }),
        hasil(async () => { if (!(i % 2)) await jeda(); await lawan(id, p.baris[0].id, p.uangMuka[0].id, p.rencanaTermin[1].id); }),
      ]));
      const jadi = r.filter((x) => x === "ok").length;
      if (jadi !== 1) pastikan(false, `${nama} putaran ${i + 1}: ${jadi} yang jadi (${r.map((x) => x.slice(0, 90)).join(" | ")})`);
      if (r.some((x) => /deadlock|40P01|P20\d\d/.test(x))) pastikan(false, `${nama}: galat basis data ${r.join(" | ")}`);
      if (r[0] === "ok") menang++;
      const q = await bacaPesanan(id);
      if (q.uangMuka.some((u) => D(u.jumlahDipakai).gt(u.jumlah)) || (q.pembatalan === null) === (q.status === "DIBATALKAN")) pastikan(false, `${nama}: DP terpakai melebihi jumlahnya atau status tidak cocok`);
    }
    pastikan(true, `pembatalan berlomba dengan ${nama}: selalu tepat satu yang jadi (${menang} dari ${PUTARAN} dimenangkan pembatalan)`);
  }
  const id = await pesananBaru(k, [300_000]);
  await diam(() => lakukan(() => batalkan(id)));
  const btl = (await bacaPesanan(id)).pembatalan!;
  const r = await diam(() => Promise.all([1, 2, 3].map(() => hasil(() => hapusDokumen("pembatalanPesanan", btl.id)))));
  pastikan(r.filter((x) => x === "ok").length === 1 && sama((await bacaPesanan(id)).uangMuka[0].jumlahDipakai, 0), "tiga kali aktifkan lagi serentak: satu yang jadi, uang muka tidak minus");
  await cocok("sesudah lomba");
}

async function pemetaanAkun(k: Konteks) {
  const lain = await db.akun.create({ data: { kode: `${CAP}-PD`, nama: `Pendapatan ${CAP}`, jenis: "PENDAPATAN" } });
  const beban = await db.akun.create({ data: { kode: `${CAP}-BB`, nama: `Beban ${CAP}`, jenis: "BEBAN" } });
  const peran = await db.pemetaanAkunTambahan.create({ data: { kunci: "pendapatan-dp-hangus", label: "Pendapatan DP Hangus", dibuatOleh: CAP, akunId: lain.id } });
  try {
    const id = await pesananBaru(k, [70_000]);
    await lakukan(() => batalkan(id));
    pastikan((await bacaPesanan(id)).pembatalan!.jurnal!.baris.some((b) => b.akunId === lain.id && sama(b.kredit, 70_000)), "pemetaan tambahan Pendapatan DP Hangus dipakai bila diisi");
    await db.pemetaanAkunTambahan.update({ where: { id: peran.id }, data: { akunId: beban.id } });
    const kedua = await pesananBaru(k, [70_000]);
    await harusDitolak("pemetaan ke akun beban", () => batalkan(kedua), "harus akun rinci jenis Pendapatan");
  } finally {
    await db.pemetaanAkunTambahan.delete({ where: { id: peran.id } });
  }
}

async function main() {
  const pemetaan = await ambilPemetaanAkun(db);
  const pendapatan = await db.akun.findUniqueOrThrow({ where: { kode: "4-9200" } });
  const kas = await db.akun.create({ data: { kode: `${CAP}-KAS`, nama: `Kas ${CAP}`, jenis: "ASET", kasBank: true, perusahaanId: "utama" } });
  const pelanggan = await db.pelanggan.create({ data: { kode: `${CAP}-C`, nama: `Pelanggan ${CAP}` } });
  const gudang = await db.gudang.create({ data: { kode: `${CAP}-G`, nama: `Gudang ${CAP}` } });
  const barang = await db.barang.create({ data: { kode: `${CAP}-B`, nama: `Barang ${CAP}`, hargaBeli: 0, hargaJual: 250_000, perusahaanId: "utama" } });
  await db.stokBarang.create({ data: { barangId: barang.id, gudangId: gudang.id, jumlah: 1_000 } });
  const proyek = await db.proyek.create({ data: { kode: `${CAP}-P`, nama: `Proyek ${CAP}`, perusahaanId: "utama" } });
  const k: Konteks = { pelangganId: pelanggan.id, barangId: barang.id, gudangId: gudang.id, kasId: kas.id, proyekId: proyek.id, uangMukaId: pemetaan.uangMukaPelangganId!, pendapatanId: pendapatan.id };
  await alurUtama(k);
  await penghalang(k);
  await pemetaanAkun(k);
  await lomba(k);
}

async function bersihkan() {
  const milik = { pelanggan: { kode: `${CAP}-C` } };
  for (const d of await db.pembatalanPesanan.findMany({ where: { pesanan: milik } })) await lakukan(() => hapusDokumen("pembatalanPesanan", d.id));
  for (const d of await db.fakturPenjualan.findMany({ where: milik })) await lakukan(() => hapusDokumen("faktur", d.id));
  for (const d of await db.pengirimanPesanan.findMany({ where: { pesanan: milik } })) await lakukan(() => hapusDokumen("pengiriman", d.id));
  for (const d of await db.uangMukaPelanggan.findMany({ where: milik })) await lakukan(() => hapusDokumen("uangMuka", d.id));
  for (const d of await db.pesananPenjualan.findMany({ where: milik })) await lakukan(() => hapusDokumen("pesanan", d.id));
  await db.stokBarang.deleteMany({ where: { barang: { kode: `${CAP}-B` } } });
  await db.barang.deleteMany({ where: { kode: `${CAP}-B` } });
  await db.gudang.deleteMany({ where: { kode: `${CAP}-G` } });
  await db.proyek.deleteMany({ where: { kode: `${CAP}-P` } });
  await db.pelanggan.deleteMany({ where: { kode: `${CAP}-C` } });
  await db.akun.deleteMany({ where: { kode: { startsWith: `${CAP}-` } } });
  await db.logAktivitas.deleteMany({ where: { waktu: { gte: mulaiUji } } });
}

main()
  .then(() => console.log("=== DONE, all dp-hangus checks passed ==="))
  .catch((e) => {
    if (!process.exitCode) console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await diam(bersihkan);
    } catch (e) {
      console.error("Pembersihan data uji gagal", e);
      process.exitCode = 1;
    }
    await db.$disconnect();
  });
