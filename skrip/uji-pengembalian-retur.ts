process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { formulir, harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";
import { buatFaktur } from "../src/lib/aksi/penjualan/pengirimanFaktur";
import { buatPenerimaan } from "../src/lib/aksi/penjualan/penerimaanUangMuka";
import { buatPesanan } from "../src/lib/aksi/penjualan/penawaranPesanan";
import { buatRetur } from "../src/lib/aksi/penjualan/retur";
import { buatFakturPembelian, buatPembayaranPembelian, buatPenerimaanBarang, buatPesananPembelian, buatReturPembelian } from "../src/lib/aksi/pembelian";
import { buatPengembalianReturPembelian, buatPengembalianReturPenjualan } from "../src/lib/aksi/pengembalianRetur";
import { hapusDokumen } from "../src/lib/aksi/hapusDokumen";
import type { JenisDokumen } from "../src/lib/hapus/bersama";
import { ambilPemetaanAkun } from "../src/lib/akuntansi";
import { hitungArusKas } from "../src/lib/arusKas";
import { labaRugiKas, labaRugiKasBulanan } from "../src/lib/basisKas";
import { buatPerekam } from "../src/lib/cetak/mesin/kanvas";
import { dataCetakPenjualan } from "../src/lib/dataCetakPenjualan";
import { jalankanAlat } from "../src/lib/ai/data/hakData";
import { laporanHutang, laporanPiutang } from "../src/lib/laporanRekanan";
import { buatPdfBuktiPengembalian, dataBuktiPengembalian } from "../src/lib/pdf/buktiPengembalian";
import { SISI_RETUR, sisaPerRetur, sisaReturFaktur, type SisiRetur } from "../src/lib/pengembalianRetur";
import { periksaSinkron } from "../src/lib/sinkron";
import { D, jumlahkan } from "../src/lib/uang";
import { hariIniWib, tanggalIso } from "../src/lib/waktu";

const CAP = `KMB${Date.now().toString(36)}`;
const HARI = hariIniWib();
const N = Number(process.env.UJI_KIRIMAN ?? 8);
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
const HAPUS: Record<SisiRetur, { bayar: JenisDokumen; retur: JenisDokumen; kembali: JenisDokumen; faktur: JenisDokumen }> = {
  jual: { bayar: "penerimaan", retur: "returPenjualan", kembali: "pengembalianReturPenjualan", faktur: "faktur" },
  beli: { bayar: "pembayaran", retur: "returPembelian", kembali: "pengembalianReturPembelian", faktur: "fakturPembelian" },
};
const kirimKembali = (sisi: SisiRetur) => (sisi === "jual" ? buatPengembalianReturPenjualan : buatPengembalianReturPembelian);

type Konteks = { pelangganId: string; pemasokId: string; barangId: string; gudangId: string; kasId: string; bukanKasId: string; piutangId: string; utangId: string };
type Siap = { fakturId: string; returId: string; bayarId: string };

const daftarKembali = async (sisi: SisiRetur, returId: string) => {
  const saring = { where: { returId }, orderBy: { nomor: "asc" }, include: { jurnal: { include: { baris: { include: { akun: true } } } } } } as const;
  return sisi === "jual" ? db.pengembalianReturPenjualan.findMany(saring) : db.pengembalianReturPembelian.findMany(saring);
};
const sisa = async (sisi: SisiRetur, s: Siap) => (await sisaReturFaktur(db, sisi, [s.fakturId])).get(s.returId)!;

async function saldoAkun(akunId: string) {
  const a = await db.barisJurnal.aggregate({ where: { akunId, jurnal: { perusahaanId: "utama" } }, _sum: { debit: true, kredit: true } });
  return D(a._sum.debit ?? 0).minus(a._sum.kredit ?? 0);
}

async function fakturLunasDiretur(k: Konteks, sisi: SisiRetur, dibayar: number, jumlahRetur: number): Promise<Siap> {
  return diam(async () => {
    if (sisi === "jual") {
      await lakukan(() => buatPesanan(formulir({ pelangganId: k.pelangganId, baris: [{ barangId: k.barangId, jumlah: 4, harga: 50_000 }] })));
      const p = await db.pesananPenjualan.findFirstOrThrow({ where: { pelangganId: k.pelangganId }, orderBy: { nomor: "desc" } });
      await lakukan(() => buatFaktur(formulir({ pesananId: p.id, ppnPersen: 0, baris: [{ barangId: k.barangId, jumlah: 4, harga: 50_000 }] })));
      const f = await db.fakturPenjualan.findFirstOrThrow({ where: { pesananId: p.id }, include: { baris: true } });
      await lakukan(() => buatPenerimaan(formulir({ fakturId: f.id, akunId: k.kasId, jumlah: dibayar })));
      await lakukan(() => buatRetur(formulir({ fakturId: f.id, gudangId: k.gudangId, baris: [{ barisFakturId: f.baris[0].id, barangId: k.barangId, jumlah: jumlahRetur }] })));
      const r = await db.returPenjualan.findFirstOrThrow({ where: { fakturId: f.id } });
      return { fakturId: f.id, returId: r.id, bayarId: (await db.penerimaanPenjualan.findFirstOrThrow({ where: { fakturId: f.id } })).id };
    }
    await lakukan(() => buatPesananPembelian(formulir({ pemasokId: k.pemasokId, baris: [{ barangId: k.barangId, jumlah: 4, harga: 50_000 }] })));
    const p = await db.pesananPembelian.findFirstOrThrow({ where: { pemasokId: k.pemasokId }, orderBy: { nomor: "desc" }, include: { baris: true } });
    await lakukan(() => buatPenerimaanBarang(formulir({ pesananId: p.id, gudangId: k.gudangId, baris: [{ barisPesananId: p.baris[0].id, barangId: k.barangId, jumlah: 4 }] })));
    await lakukan(() => buatFakturPembelian(formulir({ pesananId: p.id, ppnPersen: 0, baris: [{ barangId: k.barangId, jumlah: 4, harga: 50_000 }] })));
    const f = await db.fakturPembelian.findFirstOrThrow({ where: { pesananId: p.id } });
    await lakukan(() => buatPembayaranPembelian(formulir({ fakturId: f.id, akunId: k.kasId, jumlah: dibayar })));
    await lakukan(() => buatReturPembelian(formulir({ fakturId: f.id, gudangId: k.gudangId, baris: [{ barangId: k.barangId, jumlah: jumlahRetur }] })));
    return { fakturId: f.id, returId: (await db.returPembelian.findFirstOrThrow({ where: { fakturId: f.id } })).id, bayarId: (await db.pembayaranPembelian.findFirstOrThrow({ where: { fakturId: f.id } })).id };
  });
}

async function cocokBukuBesar(k: Konteks, label: string) {
  const akhir = new Date(`${HARI}T23:59:59`);
  const [ar, ap, s, sBuku] = [await laporanPiutang(db, akhir, "utama"), await laporanHutang(db, akhir, "utama"), await periksaSinkron(db, { perusahaanId: "utama" }), await periksaSinkron(db)];
  const [bukuAr, bukuAp] = [await saldoAkun(k.piutangId), (await saldoAkun(k.utangId)).neg()];
  pastikan(sama(ar.total.minus(ar.totalKelebihan), bukuAr), `${label}: laporan piutang ${ar.total.minus(ar.totalKelebihan)} = buku besar ${bukuAr}`);
  pastikan(sama(ap.total.minus(ap.totalKelebihan), bukuAp), `${label}: laporan utang ${ap.total.minus(ap.totalKelebihan)} = buku besar ${bukuAp}`);
  for (const x of [s, sBuku]) pastikan(x.piutang.selisih.isZero() && x.hutang.selisih.isZero() && x.seimbang, `${label}: periksa sinkron piutang dan utang selisih 0`);
  pastikan(!JSON.stringify(sBuku).includes("mengembalikan uang retur"), `${label}: tidak ada pengembalian melebihi kelebihan bayar`);
}

async function satuSisi(k: Konteks, sisi: SisiRetur) {
  const kirim = kirimKembali(sisi);
  const h = HAPUS[sisi];
  console.log(`=== ${SISI_RETUR[sisi].label} ===`);
  const s = await fakturLunasDiretur(k, sisi, 200_000, 3);
  pastikan(sama((await sisa(sisi, s)).sisa, 150_000), "faktur 200.000 lunas, diretur 150.000: sisa yang harus dikembalikan 150.000");
  await cocokBukuBesar(k, "sebelum pengembalian");
  const isi = (jumlah: number | string, lain: object = {}) => formulir({ returId: s.returId, akunId: k.kasId, tanggal: HARI, jumlah, ...lain });

  await harusDitolak("melebihi sisa", () => kirim(isi(150_000.01)), "melebihi sisa yang harus dikembalikan (sisa 150.000)");
  for (const j of [0, -1, "abc", ""]) pastikan((await hasil(() => kirim(isi(j)))) !== "ok", `jumlah "${j}" ditolak`);
  await harusDitolak("tanpa tanggal", () => kirim(isi(1, { tanggal: "" })), "Tanggal pengembalian wajib diisi");
  await harusDitolak("tanggal tidak ada", () => kirim(isi(1, { tanggal: `${HARI.slice(0, 4)}-02-31` })), "tidak valid");
  await harusDitolak("masa depan", () => kirim(isi(1, { tanggal: `${Number(HARI.slice(0, 4)) + 1}-01-01` })), "masa depan");
  await harusDitolak("sebelum returnya", () => kirim(isi(1, { tanggal: "2001-01-01" })), "tidak boleh sebelum tanggal returnya");
  await harusDitolak("akun beban", () => kirim(isi(1, { akunId: k.bukanKasId })), "");
  await harusDitolak("retur palsu", () => kirim(isi(1, { returId: "tidak-ada" })), "Data tidak ditemukan");
  await harusDitolak("mata uang asing", () => kirim(isi(1, { mataUangId: "usd" })), "");
  pastikan((await daftarKembali(sisi, s.returId)).length === 0, "kiriman yang ditolak tidak meninggalkan dokumen");

  const kasAwal = await saldoAkun(k.kasId);
  const periode = { dari: new Date(`${HARI.slice(0, 4)}-01-01T00:00:00`), sampai: new Date(`${HARI.slice(0, 4)}-12-31T23:59:59`) };
  const [kasLr, bulanan, arus] = [await labaRugiKas(db, periode as never, { perusahaanId: "utama" }), await labaRugiKasBulanan(db, Number(HARI.slice(0, 4)), { perusahaanId: "utama" }), await hitungArusKas(db, periode as never, { perusahaanId: "utama" })];
  await lakukan(() => kirim(isi(50_000, { catatan: "Cicilan pertama" })));
  const [d] = await daftarKembali(sisi, s.returId);
  pastikan(new RegExp(`^${SISI_RETUR[sisi].awalan}-\\d{4}-\\d{4,}$`).test(d.nomor) && d.statusPersetujuan === "DISETUJUI" && d.disetujuiPada !== null && d.catatan === "Cicilan pertama" && tanggalIso(d.tanggal) === HARI, `${d.nomor} tersimpan dan langsung disetujui seperti pembayaran`);
  const lawan = sisi === "jual" ? k.piutangId : k.utangId;
  const debit = d.jurnal!.baris.find((b) => D(b.debit).gt(0))!, kredit = d.jurnal!.baris.find((b) => D(b.kredit).gt(0))!;
  pastikan(d.jurnal!.baris.length === 2 && debit.akunId === (sisi === "jual" ? lawan : k.kasId) && kredit.akunId === (sisi === "jual" ? k.kasId : lawan) && sama(debit.debit, 50_000) && sama(kredit.kredit, 50_000), `jurnal ${d.jurnal!.nomor}: Dr ${debit.akun.kode} ${debit.akun.nama} 50.000, Cr ${kredit.akun.kode} ${kredit.akun.nama} 50.000`);
  const arah = sisi === "jual" ? -50_000 : 50_000;
  pastikan(sama((await saldoAkun(k.kasId)).minus(kasAwal), arah), `kas bergerak ${arah}`);
  const [kasLr2, bulanan2, arus2] = [await labaRugiKas(db, periode as never, { perusahaanId: "utama" }), await labaRugiKasBulanan(db, Number(HARI.slice(0, 4)), { perusahaanId: "utama" }), await hitungArusKas(db, periode as never, { perusahaanId: "utama" })];
  pastikan(sama(kasLr2.surplus.minus(kasLr.surplus), arah) && sama(bulanan2.total.surplus.minus(bulanan.total.surplus), arah) && sama(arus2.kasAkhir.minus(arus.kasAkhir), arah), "laba rugi kas, kas per bulan, dan arus kas bergerak sebesar pengembaliannya");
  if (sisi === "jual") pastikan(sama(kasLr2.totalPendapatan.minus(kasLr.totalPendapatan), -50_000) && sama(kasLr2.totalPengeluaran, kasLr.totalPengeluaran) && kasLr2.jumlahDokumen === kasLr.jumlahDokumen, "basis kas mengurangi pendapatan pelanggan, tidak menambah pengeluaran");
  const h2 = await sisa(sisi, s);
  pastikan(sama(h2.sisa, 100_000) && sama(h2.dikembalikan, 50_000), "sesudah cicilan pertama sisa 100.000");
  await cocokBukuBesar(k, "sesudah cicilan");

  const banyak = await diam(() => Promise.all(Array.from({ length: N }, () => hasil(() => kirim(isi(30_000))))));
  pastikan(banyak.filter((x) => x === "ok").length === 3 && banyak.filter((x) => x !== "ok").every((x) => x.includes("melebihi sisa")), `${N} kiriman 30.000 serentak pada sisa 100.000: 3 tersimpan, ${N - 3} ditolak melebihi sisa`);
  pastikan(sama((await sisa(sisi, s)).sisa, 10_000), "sisa 10.000, tidak pernah minus");
  await harusDitolak("hapus retur", () => hapusDokumen(h.retur, s.returId), "sudah punya pengembalian uang");
  await harusDitolak("hapus pembayaran", () => hapusDokumen(h.bayar, s.bayarId), "Hapus pengembalian itu dulu");
  const statusFaktur = sisi === "jual" ? await db.fakturPenjualan.findUniqueOrThrow({ where: { id: s.fakturId } }) : await db.fakturPembelian.findUniqueOrThrow({ where: { id: s.fakturId } });
  pastikan(statusFaktur.status === "LUNAS", "faktur tetap lunas sesudah uangnya dikembalikan");
  await lakukan(() => kirim(isi(10_000)));
  await harusDitolak("sesudah habis", () => kirim(isi(1)), "Tidak ada uang yang harus dikembalikan");
  await cocokBukuBesar(k, "sesudah lunas dikembalikan");

  const kasSebelumHapus = await saldoAkun(k.kasId);
  await lakukan(() => hapusDokumen(h.kembali, d.id));
  pastikan((await db.jurnal.count({ where: { id: d.jurnalId! } })) === 0 && sama((await saldoAkun(k.kasId)).minus(kasSebelumHapus), -arah) && sama((await sisa(sisi, s)).sisa, 50_000), "hapus pengembalian membalik jurnal dan sisanya kembali 50.000");
  await cocokBukuBesar(k, "sesudah satu pengembalian dihapus");

  const tahun = Number(HARI.slice(0, 4));
  if (!(await db.tutupBuku.findUnique({ where: { tahun } }))) {
    const tutup = await db.tutupBuku.create({ data: { tahun, labaBersih: 0, penggunaNama: CAP } });
    try {
      const satu = (await daftarKembali(sisi, s.returId))[0];
      await harusDitolak("catat di tahun tertutup", () => kirim(isi(1_000)), `Tahun buku ${tahun} sudah ditutup`);
      await harusDitolak("hapus di tahun tertutup", () => hapusDokumen(h.kembali, satu.id), `Tahun buku ${tahun} sudah ditutup`);
    } finally {
      await db.tutupBuku.delete({ where: { id: tutup.id } });
    }
  }

  await sebagai("gudang", () => harusDitolak("peran gudang mencatat", () => kirim(isi(1_000)), "tidak punya hak"));
  await sebagai("kasir", async () => {
    await lakukan(() => kirim(isi(1_000)));
    const baru = (await daftarKembali(sisi, s.returId)).at(-1)!;
    await harusDitolak("kasir menghapus", () => hapusDokumen(h.kembali, baru.id), "tidak punya hak");
  });
  await sebagai("admin", async () => {
    const lama = new Set((await daftarKembali(sisi, s.returId)).map((x) => x.id));
    await lakukan(() => kirim(isi(1_000)));
    const baru = (await daftarKembali(sisi, s.returId)).find((x) => !lama.has(x.id))!;
    await lakukan(() => hapusDokumen(h.kembali, baru.id));
    pastikan((await daftarKembali(sisi, s.returId)).length === lama.size, "admin boleh mencatat dan menghapus");
  });
  const kasirAsli = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: "kasir" } });
  const lain = await db.perusahaan.findFirstOrThrow({ where: { id: { not: "utama" }, aktif: true } });
  const terbatas = await db.pengguna.create({ data: { namaPengguna: CAP.toLowerCase(), nama: CAP, kataSandiHash: kasirAsli.kataSandiHash, peran: "KASIR", aksesPerusahaan: { create: [{ perusahaanId: lain.id }] } } });
  try {
    await sebagai(terbatas.namaPengguna, () => harusDitolak("kasir perusahaan lain", () => kirim(isi(1_000)), "Data tidak ditemukan"));
  } finally {
    await db.pengguna.delete({ where: { id: terbatas.id } });
  }

  const contoh = (await daftarKembali(sisi, s.returId))[0];
  const bukti = (await dataBuktiPengembalian(db, sisi, contoh.id))!;
  const perekam = buatPerekam();
  const pdf = await buatPdfBuktiPengembalian(bukti, sisi, perekam);
  const teks = perekam.teks.map((t) => t.teks).join(" ");
  pastikan(Buffer.from(pdf.slice(0, 5)).toString() === "%PDF-" && perekam.halaman === 1 && [contoh.nomor, "30.000", "Tiga Puluh Ribu Rupiah"].every((t) => teks.includes(t)), `bukti ${contoh.nomor} satu halaman berisi nomor, jumlah, dan terbilang`);
  pastikan((await dataBuktiPengembalian(db, sisi, "tidak-ada")) === null, "bukti yang tidak ada mengembalikan null");
  if (sisi === "jual") {
    const cetak = (await dataCetakPenjualan("faktur", s.fakturId))!.ringkasan;
    const kembali = jumlahkan((await daftarKembali(sisi, s.returId)).map((x) => x.jumlah));
    pastikan(sama(cetak.dikembalikan, kembali) && sama(cetak.sisa, D(cetak.total).minus(cetak.terbayar).minus(cetak.retur).plus(kembali)), "cetakan faktur menghitung uang yang sudah dikembalikan");
  }

  const pengguna = { ...(await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: "superadmin" } })) };
  const { SEMUA_HAK } = await import("../src/lib/hakAkses");
  const sesi = { pengguna: async () => ({ ...pengguna, hak: SEMUA_HAK }) as never, aktif: async () => "utama", kunci: async () => CAP };
  const nama = sisi === "jual" ? `Pelanggan ${CAP}` : `Pemasok ${CAP}`;
  const tanya = (alat: "piutang" | "utang" | "pembayaran", fokus: string) => jalankanAlat(sesi, db, alat, { fokus, cari: nama, status: "", basis: "kas", daftar: false, urut: "terbesar" }, "utama", { dari: `${tahun}-01-01`, sampai: HARI, label: "" }, HARI);
  const leo = await tanya(sisi === "jual" ? "piutang" : "utang", "");
  const sisaSekarang = (await sisa(sisi, s)).sisa;
  pastikan(leo.isi.catatan?.includes(`kelebihan bayar Rp`) && leo.isi.catatan.replace(/\D/g, "") === sisaSekarang.toFixed(0), `Leo menyebut kelebihan bayar: ${leo.isi.catatan}`);
  const uang = await tanya("pembayaran", sisi === "jual" ? "dari_klien" : "ke_vendor");
  pastikan(uang.isi.catatan?.includes("Belum dikurangi uang retur"), `Leo menyebut uang retur di pembayaran: ${uang.isi.catatan}`);

  const sebagian = await fakturLunasDiretur(k, sisi, 120_000, 2);
  pastikan(sama((await sisa(sisi, sebagian)).sisa, 20_000), "dibayar 120.000 dari 200.000 lalu diretur 100.000: hanya 20.000 yang dikembalikan");
  const belum = await fakturLunasDiretur(k, sisi, 50_000, 1);
  pastikan(sama((await sisa(sisi, belum)).sisa, 0), "retur yang masih tertutup sisa tagihan tidak menghasilkan pengembalian");
  await harusDitolak("tanpa kelebihan", () => kirim(formulir({ returId: belum.returId, akunId: k.kasId, tanggal: HARI, jumlah: 1 })), "Tidak ada uang yang harus dikembalikan");

  for (let i = 0; i < 4; i++) {
    const x = await fakturLunasDiretur(k, sisi, 200_000, 2);
    const isiX = () => formulir({ returId: x.returId, akunId: k.kasId, tanggal: HARI, jumlah: 100_000 });
    const lomba = await diam(() => Promise.all([hasil(() => kirim(isiX())), hasil(() => hapusDokumen(i % 2 ? h.retur : h.bayar, i % 2 ? x.returId : x.bayarId))]));
    pastikan(lomba.filter((r) => r === "ok").length === 1, `pengembalian berlomba dengan hapus ${i % 2 ? "retur" : "pembayaran"}: satu yang jadi (${lomba.map((r) => r.slice(0, 60)).join(" | ")})`);
  }
  await cocokBukuBesar(k, "sesudah lomba");
}

function hitungan() {
  const t = (n: number) => new Date(2026, 0, n);
  const f = { id: "f", total: 100, dibayar: D(100), retur: [{ id: "a", nomor: "RJ-1", tanggal: t(1), total: 30 }, { id: "b", nomor: "RJ-2", tanggal: t(2), total: 40 }], pengembalian: [] as { returId: string; jumlah: number }[] };
  const baca = (x: typeof f) => ["a", "b"].map((id) => sisaPerRetur(x).get(id)!.sisa.toNumber()).join();
  pastikan(baca(f) === "30,40", "dua retur atas faktur lunas: sisa masing-masing sebesar returnya");
  pastikan(baca({ ...f, dibayar: D(80) }) === "10,40", "dibayar 80: kelebihan 50 jatuh ke retur terbaru dulu");
  pastikan(baca({ ...f, pengembalian: [{ returId: "a", jumlah: 25 }] }) === "5,40", "pengembalian mengurangi sisa retur yang bersangkutan");
  pastikan(baca({ ...f, dibayar: D(80), pengembalian: [{ returId: "b", jumlah: 40 }] }) === "10,0", "jumlah sisa semua retur sama dengan sisa kelebihan faktur");
}

async function main() {
  hitungan();
  const pemetaan = await ambilPemetaanAkun(db);
  const kas = await db.akun.create({ data: { kode: `${CAP}-KAS`, nama: `Kas ${CAP}`, jenis: "ASET", kasBank: true, perusahaanId: "utama" } });
  const beban = await db.akun.create({ data: { kode: `${CAP}-BB`, nama: `Beban ${CAP}`, jenis: "BEBAN" } });
  const pelanggan = await db.pelanggan.create({ data: { kode: `${CAP}-C`, nama: `Pelanggan ${CAP}` } });
  const pemasok = await db.pemasok.create({ data: { kode: `${CAP}-V`, nama: `Pemasok ${CAP}` } });
  const gudang = await db.gudang.create({ data: { kode: `${CAP}-G`, nama: `Gudang ${CAP}` } });
  const barang = await db.barang.create({ data: { kode: `${CAP}-B`, nama: `Barang ${CAP}`, hargaBeli: 50_000, hargaJual: 50_000, perusahaanId: "utama" } });
  const k = { pelangganId: pelanggan.id, pemasokId: pemasok.id, barangId: barang.id, gudangId: gudang.id, kasId: kas.id, bukanKasId: beban.id, piutangId: pemetaan.piutangUsahaId, utangId: pemetaan.utangUsahaId };
  await satuSisi(k, "beli");
  await satuSisi(k, "jual");
  const log = await db.logAktivitas.findMany({ where: { waktu: { gte: mulaiUji }, jenis: SISI_RETUR.jual.label } });
  pastikan(log.some((l) => l.aksi === "BUAT" && l.modul === "penjualan" && l.perusahaanId === "utama") && log.some((l) => l.aksi === "HAPUS"), "catat dan hapus masuk log aktivitas");
}

async function bersihkan() {
  const punya = { faktur: { pelanggan: { nama: `Pelanggan ${CAP}` } } };
  const punyaBeli = { faktur: { pemasok: { nama: `Pemasok ${CAP}` } } };
  for (const d of await db.pengembalianReturPenjualan.findMany({ where: punya })) await lakukan(() => hapusDokumen("pengembalianReturPenjualan", d.id));
  for (const d of await db.pengembalianReturPembelian.findMany({ where: punyaBeli })) await lakukan(() => hapusDokumen("pengembalianReturPembelian", d.id));
  for (const d of await db.returPenjualan.findMany({ where: punya })) await lakukan(() => hapusDokumen("returPenjualan", d.id));
  for (const d of await db.penerimaanPenjualan.findMany({ where: punya })) await lakukan(() => hapusDokumen("penerimaan", d.id));
  for (const d of await db.fakturPenjualan.findMany({ where: { pelanggan: { nama: `Pelanggan ${CAP}` } } })) await lakukan(() => hapusDokumen("faktur", d.id));
  for (const d of await db.pesananPenjualan.findMany({ where: { pelanggan: { nama: `Pelanggan ${CAP}` } } })) await lakukan(() => hapusDokumen("pesanan", d.id));
  for (const d of await db.returPembelian.findMany({ where: punyaBeli })) await lakukan(() => hapusDokumen("returPembelian", d.id));
  for (const d of await db.pembayaranPembelian.findMany({ where: punyaBeli })) await lakukan(() => hapusDokumen("pembayaran", d.id));
  for (const d of await db.fakturPembelian.findMany({ where: { pemasok: { nama: `Pemasok ${CAP}` } } })) await lakukan(() => hapusDokumen("fakturPembelian", d.id));
  const pesanan = await db.pesananPembelian.findMany({ where: { pemasok: { nama: `Pemasok ${CAP}` } } });
  for (const d of await db.penerimaanBarang.findMany({ where: { pesananId: { in: pesanan.map((p) => p.id) } } })) await lakukan(() => hapusDokumen("penerimaanBarang", d.id));
  for (const d of pesanan) await lakukan(() => hapusDokumen("pesananPembelian", d.id));
  const barang = await db.barang.findMany({ where: { kode: `${CAP}-B` } });
  await db.stokBarang.deleteMany({ where: { barangId: { in: barang.map((b) => b.id) } } });
  await db.barang.deleteMany({ where: { kode: `${CAP}-B` } });
  await db.gudang.deleteMany({ where: { kode: `${CAP}-G` } });
  await db.pelanggan.deleteMany({ where: { kode: `${CAP}-C` } });
  await db.pemasok.deleteMany({ where: { kode: `${CAP}-V` } });
  await db.akun.deleteMany({ where: { kode: { startsWith: `${CAP}-` } } });
  await db.logAktivitas.deleteMany({ where: { waktu: { gte: mulaiUji } } });
}

main()
  .then(() => console.log("=== DONE, all pengembalian-retur checks passed ==="))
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
