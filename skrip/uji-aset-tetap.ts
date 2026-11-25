import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { buatAsetTetap, jalankanPenyusutanBulanan } from "../src/lib/aksi/asetTetap";
import { tanggalIso } from "../src/lib/waktu";

/*
 * Regresi penyusutan bulanan. Berjalan di perusahaan uji sendiri (UJI_PERUSAHAAN) supaya aset seed di perusahaan utama
 * tidak ikut menahan urutan periode. Periode dihitung dari hari ini, jadi uji tetap berlaku kapan pun dijalankan.
 * Yang diuji: tanggal jurnal = hari terakhir periode, periode berurutan per aset, tolak periode sebelum perolehan,
 * tolak periode sesudah periode berjalan, dan kunci tahun buku memakai tanggal periode (bukan hari ini).
 */

async function jalankanAbaikanRedirect(label: string, fn: () => Promise<void>) {
  try {
    await fn();
    console.log(`[ok, nomor redirect thrown] ${label}`);
  } catch (err: unknown) {
    const digest = (err as { digest?: string })?.digest;
    const message = (err as { message?: string })?.message ?? "";
    if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) {
      console.log(`[ok] ${label} -> redirected as expected`);
    } else if (message.includes("static generation store missing")) {
      console.log(`[ok, ignored outside-Next-context artifact] ${label}`);
    } else {
      console.error(`[FAIL] ${label}`, err);
      throw err;
    }
  }
}

async function harapGagal(label: string, fn: () => Promise<void>, expectedSubstring: string) {
  try {
    await fn();
  } catch (err: unknown) {
    const message = (err as { message?: string })?.message ?? "";
    if (message.includes(expectedSubstring)) {
      console.log(`[ok] ${label} -> ditolak: ${message}`);
      return;
    }
    throw err;
  }
  throw new Error(`${label} seharusnya ditolak`);
}

function pastikan(kondisi: unknown, pesan: string) {
  if (!kondisi) throw new Error(`[FAIL] ${pesan}`);
  console.log(`[ok] ${pesan}`);
}

/** Geser "YYYY-MM" sebanyak n bulan. */
function geser(p: string, n: number): string {
  const [th, bl] = p.split("-").map(Number);
  const t = th * 12 + (bl - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`;
}

function akhirBulanIso(p: string): string {
  const [th, bl] = p.split("-").map(Number);
  return `${p}-${String(new Date(th, bl, 0).getDate()).padStart(2, "0")}`;
}

const periode = (p: string) => {
  const fd = new FormData();
  fd.set("periode", p);
  return fd;
};

async function main() {
  const berjalan = tanggalIso(new Date()).slice(0, 7);
  const m0 = geser(berjalan, -2); // bulan perolehan aset uji
  const tahunTutup = Number(m0.slice(0, 4)) - 1; // tahun buku yang ditutup sementara untuk uji kunci tahun

  console.log("=== Siapkan perusahaan, akun, dan aset uji ===");
  const pt = await db.perusahaan.create({ data: { kode: "ATUJI", nama: "PT Uji Aset Tetap", urutan: 96 } });
  process.env.UJI_PERUSAHAAN = pt.id;
  const assetAcc = await db.akun.create({ data: { kode: "ATEST-ASET", nama: "Peralatan Test", jenis: "ASET" } });
  const expenseAcc = await db.akun.create({ data: { kode: "ATEST-BEBAN", nama: "Beban Penyusutan Test", jenis: "BEBAN" } });
  const accumAcc = await db.akun.create({ data: { kode: "ATEST-AKUM", nama: "Akumulasi Penyusutan Test", jenis: "ASET" } });
  const formAset = (kode: string, tanggal: string) => {
    const fd = new FormData();
    fd.set("kode", kode);
    fd.set("nama", `Mesin Giling ${kode}`);
    fd.set("tanggalPerolehan", tanggal);
    fd.set("hargaPerolehan", "12000000");
    fd.set("nilaiSisa", "0");
    fd.set("umurBulan", "12");
    fd.set("akunAsetId", assetAcc.id);
    fd.set("akunBebanPenyusutanId", expenseAcc.id);
    fd.set("akunAkumulasiPenyusutanId", accumAcc.id);
    fd.set("perusahaanId", pt.id);
    return fd;
  };
  const kodeAset = ["AT-TEST-01", "AT-TEST-LAMA", "AT-TEST-LAMBAT"];
  let tutupId: string | null = null;

  try {
    console.log("=== 1. Kunci tahun buku memakai tanggal periode ===");
    // Aset lama diperoleh Desember tahun yang ditutup. Kode lama memeriksa tahun hari ini, jadi jurnal ini lolos.
    await jalankanAbaikanRedirect("aset lama", () => buatAsetTetap(formAset("AT-TEST-LAMA", `${tahunTutup}-12-10`)));
    tutupId = (await db.tutupBuku.create({ data: { tahun: tahunTutup, penggunaNama: "Uji", statusPersetujuan: "DISETUJUI" } })).id;
    await harapGagal(`penyusutan ${tahunTutup}-12 di tahun yang ditutup`, () => jalankanPenyusutanBulanan(periode(`${tahunTutup}-12`)), `Tahun buku ${tahunTutup} sudah ditutup`);
    await db.tutupBuku.delete({ where: { id: tutupId } });
    tutupId = null;
    // aset lama tidak dipakai lagi (akan menahan urutan periode aset baru)
    await db.asetTetap.deleteMany({ where: { kode: "AT-TEST-LAMA" } });

    console.log(`=== 2. Aset baru diperoleh ${m0}-15 ===`);
    await jalankanAbaikanRedirect("buatAsetTetap", () => buatAsetTetap(formAset("AT-TEST-01", `${m0}-15`)));
    const aset = await db.asetTetap.findUniqueOrThrow({ where: { kode: "AT-TEST-01" } });

    await harapGagal("periode sebelum perolehan", () => jalankanPenyusutanBulanan(periode(geser(m0, -1))), "sebelum tanggal perolehan");
    await harapGagal("periode melompat", () => jalankanPenyusutanBulanan(periode(geser(m0, 1))), `belum disusutkan untuk periode ${m0}`);
    await harapGagal("periode sesudah periode berjalan", () => jalankanPenyusutanBulanan(periode(geser(berjalan, 1))), "periode berjalan");

    console.log(`=== 3. Penyusutan ${m0} ===`);
    await jalankanAbaikanRedirect(`penyusutan ${m0}`, () => jalankanPenyusutanBulanan(periode(m0)));
    const rec1 = await db.penyusutanAset.findFirstOrThrow({ where: { asetId: aset.id }, include: { jurnal: true } });
    pastikan(Number(rec1.jumlah) === 1_000_000, `penyusutan bulan pertama 1.000.000 (dapat ${rec1.jumlah})`);
    pastikan(rec1.jurnal && tanggalIso(rec1.jurnal.tanggal) === akhirBulanIso(m0), `jurnal bertanggal ${akhirBulanIso(m0)} (dapat ${rec1.jurnal ? tanggalIso(rec1.jurnal.tanggal) : "-"})`);
    pastikan(rec1.jurnal?.perusahaanId === pt.id, "jurnal milik perusahaan aset");

    await harapGagal("periode sama diulang", () => jalankanPenyusutanBulanan(periode(m0)), "sudah punya jurnal");

    console.log(`=== 4. Penyusutan ${geser(m0, 1)} ===`);
    await jalankanAbaikanRedirect(`penyusutan ${geser(m0, 1)}`, () => jalankanPenyusutanBulanan(periode(geser(m0, 1))));
    const allDeps = await db.penyusutanAset.findMany({ where: { asetId: aset.id } });
    const totalDepreciated = allDeps.reduce((s, d) => s + Number(d.jumlah), 0);
    pastikan(totalDepreciated === 2_000_000, `total dua bulan 2.000.000 (dapat ${totalDepreciated})`);

    const journalIds = allDeps.map((d) => d.jurnalId).filter((id): id is string => !!id);
    const daftarBaris = await db.barisJurnal.findMany({ where: { jurnalId: { in: journalIds } } });
    const totalDebit = daftarBaris.reduce((s, l) => s + Number(l.debit), 0);
    const totalKredit = daftarBaris.reduce((s, l) => s + Number(l.kredit), 0);
    pastikan(totalDebit === totalKredit, `jurnal penyusutan seimbang (${totalDebit} = ${totalKredit})`);
    pastikan(Number(aset.hargaPerolehan) - totalDepreciated === 10_000_000, "nilai buku 10.000.000");

    console.log(`=== 5. Aset tertinggal dilewati dengan peringatan (temuan tinjau T1 no. 8) ===`);
    await jalankanAbaikanRedirect("aset lambat", () => buatAsetTetap(formAset("AT-TEST-LAMBAT", `${m0}-20`)));
    let alamat = "";
    try {
      await jalankanPenyusutanBulanan(periode(berjalan));
    } catch (e) {
      alamat = `${String((e as { digest?: string }).digest ?? "")} ${String((e as Error).message ?? "")}`;
    }
    const lambat = await db.asetTetap.findUniqueOrThrow({ where: { kode: "AT-TEST-LAMBAT" }, include: { penyusutan: true } });
    const bulan3 = await db.penyusutanAset.count({ where: { asetId: aset.id } });
    pastikan(bulan3 === 3 && lambat.penyusutan.length === 0, "aset tepat waktu disusutkan, aset yang tertinggal dilewati");
    // di luar permintaan HTTP revalidatePath melempar lebih dulu, jadi yang diperiksa: proses tidak ditolak karena aset lambat
    pastikan(!alamat.includes("belum disusutkan"), "satu aset tertinggal tidak menahan proses penyusutan");

    console.log("=== DONE, all fixed aset checks passed ===");
  } finally {
    console.log("=== Bersih-bersih ===");
    delete process.env.UJI_PERUSAHAAN;
    if (tutupId) await db.tutupBuku.delete({ where: { id: tutupId } }).catch(() => {});
    const asetUji = await db.asetTetap.findMany({ where: { kode: { in: kodeAset } }, select: { id: true, jurnalPerolehanId: true } });
    const pny = await db.penyusutanAset.findMany({ where: { asetId: { in: asetUji.map((a) => a.id) } }, select: { jurnalId: true } });
    const jurnalIds = [...pny.map((p) => p.jurnalId), ...asetUji.map((a) => a.jurnalPerolehanId)].filter((id): id is string => !!id);
    await db.penyusutanAset.deleteMany({ where: { asetId: { in: asetUji.map((a) => a.id) } } });
    await db.asetTetap.deleteMany({ where: { id: { in: asetUji.map((a) => a.id) } } });
    await db.barisJurnal.deleteMany({ where: { jurnalId: { in: jurnalIds } } });
    await db.jurnal.deleteMany({ where: { id: { in: jurnalIds } } });
    await db.akun.deleteMany({ where: { id: { in: [assetAcc.id, expenseAcc.id, accumAcc.id] } } });
    await db.perusahaan.delete({ where: { id: pt.id } });
  }
  process.exit(0);
}

main().catch((err) => {
  console.error("TEST SUITE FAILED", err);
  process.exit(1);
});
