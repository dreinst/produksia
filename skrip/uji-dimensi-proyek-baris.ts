import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { D, type Desimal } from "../src/lib/uang";
import { catatJurnal } from "../src/lib/akuntansi";
import { ringkasanProyek } from "../src/lib/proyek";
import { rincianRealisasi, ringkasanKeuanganProyek } from "../src/lib/keuanganProyek";
import { hitungLabaRugi, type Periode } from "../src/lib/laporan";
import { labaRugiKas } from "../src/lib/basisKas";
import { periksaKonsistensiPerusahaan } from "../src/lib/sinkron";
import { buatJurnalManual, buatKasKeluar } from "../src/lib/aksi/jurnal";
import { buatAlokasiBiayaProyek } from "../src/lib/aksi/alokasiBiaya";
import { ajukanDokumen, setujuiDokumen } from "../src/lib/aksi/persetujuan";
import { hapusDokumen } from "../src/lib/aksi/hapusDokumen";
import { FILTER_TANPA_PROYEK } from "../src/lib/filterProyek";
import { aturPersetujuan, formulir, harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";

/*
 * Uji dimensi proyek per baris jurnal (tahap 3, KEBIJAKAN-AKUNTANSI.md "Dimensi proyek").
 *  1. Satu Jurnal Umum dibagi ke dua proyek: tiap proyek hanya melihat barisnya di LPJ, laba rugi per proyek, basis
 *     kas, keuangan proyek, dan realisasi; jumlah kedua proyek sama dengan total jurnal (tidak ganda).
 *  2. Kas Keluar berincian: satu baris kas tanpa proyek, baris lawan per proyek, kas LPJ per proyek dari baris lawan.
 *  3. Proyek milik perusahaan lain ditolak lewat aksi Jurnal Umum, Kas Keluar, catatJurnal, insert mentah (trigger),
 *     dan proyek yang sudah dipakai jurnal tidak bisa dipindah perusahaannya.
 *  4. Alokasi Biaya Proyek: langsung dan lewat persetujuan, batas biaya tanpa proyek, pembatalan dengan pembalik.
 * Data uji berawalan DPB dan dibuang di akhir; periksaKonsistensiPerusahaan sama di awal dan akhir.
 */

const K = "DPB";
const P2 = "tapussa";
const ribu = (n: number) => D(n * 1000);
const sama = (a: Desimal | null | undefined, b: Desimal | number) => !!a && D(a).equals(D(b));
const semua: Periode = { dari: new Date("2000-01-01T00:00:00"), sampai: new Date("2100-12-31T23:59:59.999"), dariTeks: "2000-01-01", sampaiTeks: "2100-12-31" };

async function bersihkan() {
  const proyek = await db.proyek.findMany({ where: { kode: { startsWith: K } }, select: { id: true } });
  const akun = await db.akun.findMany({ where: { kode: { startsWith: K } }, select: { id: true } });
  const idProyek = proyek.map((p) => p.id);
  const idAkun = akun.map((a) => a.id);
  const jurnal = await db.jurnal.findMany({ where: { OR: [{ baris: { some: { akunId: { in: idAkun } } } }, { baris: { some: { proyekId: { in: idProyek } } } }, { proyekId: { in: idProyek } }] }, select: { id: true } });
  const idJurnal = jurnal.map((j) => j.id);
  await db.alokasiBiayaProyek.deleteMany({ where: { akunBebanId: { in: idAkun } } });
  await db.dokumenKas.deleteMany({ where: { OR: [{ akunLawanId: { in: idAkun } }, { jurnalId: { in: idJurnal } }] } });
  await db.barisJurnal.deleteMany({ where: { jurnalId: { in: idJurnal } } });
  await db.jurnal.deleteMany({ where: { id: { in: idJurnal } } });
  await db.proyek.deleteMany({ where: { id: { in: idProyek } } });
  await db.akun.deleteMany({ where: { id: { in: idAkun } } });
}

/** Beban akun uji per proyek menurut lima pembaca laporan proyek. */
async function bebanMenurutLaporan(proyekId: string, akunId: string, kodeAkun: string) {
  const lpj = await ringkasanProyek(db, proyekId);
  const lr = await hitungLabaRugi(db, semua, { proyekId });
  const kas = await labaRugiKas(db, semua, { proyekId });
  const keu = await ringkasanKeuanganProyek(db, proyekId, { denganBagiHasil: true });
  const realisasi = await rincianRealisasi(db, proyekId, { denganBagiHasil: true, batas: 1000 });
  const barisLr = [...lr.bebanPokok, ...lr.bebanLain].find((b) => b.kode === kodeAkun);
  return {
    lpj: lpj?.labaRugi.beban.find((b) => b.kode === kodeAkun)?.jumlah ?? D(0),
    lpjKasKeluar: lpj?.kas.keluar ?? D(0),
    labaRugi: barisLr ? D(barisLr.jumlah) : D(0),
    kas: kas.pengeluaran.find((b) => b.id === akunId)?.jumlah ?? D(0),
    aktual: keu?.ringkasan.aktual ?? D(0),
    realisasi: realisasi.baris.filter((b) => b.akun.id === akunId).reduce((s, b) => s.plus(b.jumlah), D(0)),
  };
}

async function main() {
  await bersihkan();
  aturPersetujuan(false);
  const konsistensiAwal = JSON.stringify(await periksaKonsistensiPerusahaan(db));
  const kas = await db.akun.findFirstOrThrow({ where: { kode: "1-1100" } });
  const beban = await db.akun.create({ data: { kode: `${K}-BEBAN`, nama: "Beban Uji Dimensi Proyek", jenis: "BEBAN" } });
  const prA = await db.proyek.create({ data: { kode: `${K}-A`, nama: "Proyek Uji A" } });
  const prB = await db.proyek.create({ data: { kode: `${K}-B`, nama: "Proyek Uji B" } });
  const prC = await db.proyek.create({ data: { kode: `${K}-C`, nama: "Proyek Uji C (perusahaan lain)", perusahaanId: P2 } });

  try {
    console.log("=== 1. Satu Jurnal Umum dibagi ke dua proyek ===");
    await jalankan("JU: Dr beban 600 rb (A), Dr beban 400 rb (B), Cr kas 1 jt (tanpa proyek)", () =>
      buatJurnalManual(
        formulir({
          keterangan: `${K} sewa alat dibagi dua event`,
          baris: [
            { akunId: beban.id, debit: 600_000, kredit: 0, keterangan: "Bagian A", proyekId: prA.id },
            { akunId: beban.id, debit: 400_000, kredit: 0, keterangan: "Bagian B", proyekId: prB.id },
            { akunId: kas.id, debit: 0, kredit: 1_000_000, keterangan: "Kas", proyekId: FILTER_TANPA_PROYEK },
          ],
        }),
      ),
    );
    const ju = await db.jurnal.findFirstOrThrow({ where: { keterangan: `${K} sewa alat dibagi dua event` }, include: { baris: true } });
    pastikan(ju.proyekId === null, "kepala jurnal tanpa proyek karena barisnya berproyek beda");
    pastikan(ju.baris.filter((b) => b.proyekId === prA.id).length === 1 && ju.baris.filter((b) => b.proyekId === prB.id).length === 1 && ju.baris.filter((b) => b.proyekId === null).length === 1, "baris A, baris B, dan baris kas tanpa proyek tersimpan");

    const a1 = await bebanMenurutLaporan(prA.id, beban.id, beban.kode);
    const b1 = await bebanMenurutLaporan(prB.id, beban.id, beban.kode);
    pastikan(sama(a1.lpj, ribu(600)) && sama(b1.lpj, ribu(400)), "LPJ: beban A 600 rb, B 400 rb");
    pastikan(sama(a1.labaRugi, ribu(600)) && sama(b1.labaRugi, ribu(400)), "Laba rugi per proyek: A 600 rb, B 400 rb");
    pastikan(sama(a1.kas, ribu(600)) && sama(b1.kas, ribu(400)), "Laba rugi basis kas per proyek: A 600 rb, B 400 rb");
    pastikan(sama(a1.realisasi, ribu(600)) && sama(b1.realisasi, ribu(400)), "Realisasi anggaran: A 600 rb, B 400 rb");
    pastikan(sama(a1.lpjKasKeluar, ribu(600)) && sama(b1.lpjKasKeluar, ribu(400)), "Kas keluar LPJ dari baris lawan: A 600 rb, B 400 rb");
    pastikan(sama(a1.aktual, ribu(600)) && sama(b1.aktual, ribu(400)), "Keuangan proyek (biaya aktual): A 600 rb, B 400 rb");
    const lrSemua = await hitungLabaRugi(db, semua);
    const totalSemua = [...lrSemua.bebanPokok, ...lrSemua.bebanLain].find((b) => b.kode === beban.kode);
    pastikan(!!totalSemua && sama(D(totalSemua.jumlah), ribu(1000)) && sama(a1.labaRugi.plus(b1.labaRugi), ribu(1000)), "A + B = total perusahaan 1 jt, tidak ganda");

    console.log("=== 2. Kas Keluar berincian per proyek ===");
    await jalankan("KK 500 rb dibagi A 300 rb, B 200 rb", () =>
      buatKasKeluar(
        formulir({
          akunKasId: kas.id,
          akunLawanId: beban.id,
          jumlah: 500_000,
          keterangan: `${K} konsumsi kru`,
          rincianProyek: [
            { proyekId: prA.id, jumlah: 300_000, keterangan: "Kru A" },
            { proyekId: prB.id, jumlah: 200_000, keterangan: "Kru B" },
          ],
        }),
      ),
    );
    const dk = await db.dokumenKas.findFirstOrThrow({ where: { keterangan: `${K} konsumsi kru` }, include: { rincianProyek: true, jurnal: { include: { baris: true } } } });
    pastikan(dk.rincianProyek.length === 2 && !!dk.jurnal, "dokumen kas menyimpan dua rincian dan sudah berjurnal (persetujuan mati)");
    const barisKas = dk.jurnal!.baris.filter((b) => b.akunId === kas.id);
    pastikan(barisKas.length === 1 && barisKas[0].proyekId === null && sama(barisKas[0].kredit, ribu(500)), "satu baris kas 500 rb tanpa proyek (rekonsiliasi bank tetap satu mutasi)");
    const a2 = await bebanMenurutLaporan(prA.id, beban.id, beban.kode);
    const b2 = await bebanMenurutLaporan(prB.id, beban.id, beban.kode);
    pastikan(sama(a2.lpj, ribu(900)) && sama(b2.lpj, ribu(600)), "LPJ sesudah KK: A 900 rb, B 600 rb");
    pastikan(sama(a2.lpjKasKeluar, ribu(900)) && sama(b2.lpjKasKeluar, ribu(600)), "kas keluar LPJ sesudah KK: A 900 rb, B 600 rb");
    pastikan(sama(a2.kas, ribu(900)) && sama(b2.kas, ribu(600)), "basis kas sesudah KK: A 900 rb, B 600 rb");
    await harusDitolak(
      "KK berincian dengan jumlah rincian tidak sama total",
      () => buatKasKeluar(formulir({ akunKasId: kas.id, akunLawanId: beban.id, jumlah: 500_000, keterangan: `${K} salah total`, rincianProyek: [{ proyekId: prA.id, jumlah: 100_000 }, { proyekId: prB.id, jumlah: 100_000 }] })),
      "belum sama dengan jumlah",
    );

    console.log("=== 3. Proyek milik perusahaan lain ditolak ===");
    await harusDitolak(
      "JU utama dengan baris berproyek Tapussa",
      () => buatJurnalManual(formulir({ keterangan: `${K} salah`, baris: [{ akunId: beban.id, debit: 1000, kredit: 0, keterangan: "x", proyekId: prC.id }, { akunId: kas.id, debit: 0, kredit: 1000, keterangan: "x" }] })),
      "perusahaannya sendiri",
    );
    await harusDitolak(
      "KK utama dengan rincian berproyek Tapussa",
      () => buatKasKeluar(formulir({ akunKasId: kas.id, akunLawanId: beban.id, jumlah: 2000, keterangan: `${K} salah`, rincianProyek: [{ proyekId: prA.id, jumlah: 1000 }, { proyekId: prC.id, jumlah: 1000 }] })),
      "pilih proyek",
    );
    await harusDitolak(
      "catatJurnal utama dengan baris berproyek Tapussa",
      () => db.$transaction((tx) => catatJurnal(tx, "JU-ALB", `${K} salah`, "ALOKASI_PROYEK", [{ akunId: beban.id, debit: D(1000), kredit: D(0), keterangan: "x", proyekId: prC.id }, { akunId: kas.id, debit: D(0), kredit: D(1000), keterangan: "x" }], { perusahaanId: "utama" })),
      "perusahaannya sendiri",
    );
    await harusDitolak("insert mentah BarisJurnal berproyek Tapussa ke jurnal utama", () => db.barisJurnal.create({ data: { jurnalId: ju.id, akunId: beban.id, debit: 1, kredit: 0, keterangan: "x", proyekId: prC.id } }), "milik perusahaan lain");
    await harusDitolak("pindah perusahaan proyek A yang sudah dipakai jurnal utama", () => db.proyek.update({ where: { id: prA.id }, data: { perusahaanId: P2 } }), "tidak bisa diganti");

    console.log("=== 4. Alokasi Biaya Proyek ===");
    await jalankan("JU biaya tanpa proyek 1 jt", () =>
      buatJurnalManual(formulir({ keterangan: `${K} listrik gudang`, baris: [{ akunId: beban.id, debit: 1_000_000, kredit: 0, keterangan: "Listrik" }, { akunId: kas.id, debit: 0, kredit: 1_000_000, keterangan: "Kas" }] })),
    );
    const hariIni = new Date().toISOString().slice(0, 10);
    await harusDitolak(
      "alokasi 1,2 jt melebihi biaya tanpa proyek 1 jt",
      () => buatAlokasiBiayaProyek(formulir({ tanggal: hariIni, akunBebanId: beban.id, baris: [{ proyekId: prA.id, jumlah: 700_000 }, { proyekId: prB.id, jumlah: 500_000 }] })),
      "melebihi biaya akun",
    );
    await harusDitolak("alokasi ke proyek Tapussa", () => buatAlokasiBiayaProyek(formulir({ tanggal: hariIni, akunBebanId: beban.id, baris: [{ proyekId: prC.id, jumlah: 100_000 }] })), "pilih proyek");
    await harusDitolak("alokasi proyek berulang", () => buatAlokasiBiayaProyek(formulir({ tanggal: hariIni, akunBebanId: beban.id, baris: [{ proyekId: prA.id, jumlah: 1000 }, { proyekId: prA.id, jumlah: 1000 }] })), "hanya boleh muncul sekali");
    await harusDitolak("alokasi dari akun bukan beban", () => buatAlokasiBiayaProyek(formulir({ tanggal: hariIni, akunBebanId: kas.id, baris: [{ proyekId: prA.id, jumlah: 1000 }] })), "bukan akun beban");

    await jalankan("alokasi langsung 1 jt: A 700 rb, B 300 rb", () =>
      buatAlokasiBiayaProyek(formulir({ tanggal: hariIni, akunBebanId: beban.id, keterangan: `${K} listrik dibagi`, baris: [{ proyekId: prA.id, jumlah: 700_000 }, { proyekId: prB.id, jumlah: 300_000 }] })),
    );
    const alb = await db.alokasiBiayaProyek.findFirstOrThrow({ where: { keterangan: `${K} listrik dibagi` }, include: { jurnal: { include: { baris: true } } } });
    pastikan(alb.statusPersetujuan === "DISETUJUI" && !!alb.jurnal && alb.jurnal.sumber === "ALOKASI_PROYEK", "alokasi langsung disetujui dan berjurnal ALOKASI_PROYEK");
    pastikan(alb.jurnal!.baris.length === 3 && alb.jurnal!.baris.every((b) => b.akunId === beban.id), "jurnal alokasi tiga baris di akun beban yang sama");
    const a3 = await bebanMenurutLaporan(prA.id, beban.id, beban.kode);
    const b3 = await bebanMenurutLaporan(prB.id, beban.id, beban.kode);
    pastikan(sama(a3.lpj, ribu(1600)) && sama(b3.lpj, ribu(900)), "LPJ sesudah alokasi: A 1,6 jt, B 900 rb");
    pastikan(sama(a3.labaRugi, ribu(1600)) && sama(b3.labaRugi, ribu(900)), "laba rugi per proyek sesudah alokasi: A 1,6 jt, B 900 rb");
    pastikan(sama(a3.realisasi, ribu(1600)) && sama(b3.realisasi, ribu(900)), "realisasi sesudah alokasi: A 1,6 jt, B 900 rb");
    pastikan(sama(a3.lpjKasKeluar, ribu(900)) && sama(b3.lpjKasKeluar, ribu(600)), "kas keluar LPJ tidak berubah oleh alokasi (bukan transaksi kas)");
    const lrSesudah = await hitungLabaRugi(db, semua);
    const totalSesudah = [...lrSesudah.bebanPokok, ...lrSesudah.bebanLain].find((b) => b.kode === beban.kode);
    pastikan(!!totalSesudah && sama(D(totalSesudah.jumlah), ribu(2500)), "laba rugi perusahaan tetap 2,5 jt di akun uji (alokasi hanya memindah dimensi)");
    await harusDitolak("alokasi lagi padahal biaya tanpa proyek sudah habis", () => buatAlokasiBiayaProyek(formulir({ tanggal: hariIni, akunBebanId: beban.id, baris: [{ proyekId: prA.id, jumlah: 1000 }] })), "melebihi biaya akun");
    await harusDitolak("hapus jurnal alokasi lewat menu Jurnal Umum", () => hapusDokumen("jurnal", alb.jurnalId!), "jurnal otomatis");

    await jalankan("batalkan alokasi yang disetujui", () => hapusDokumen("alokasiBiaya", alb.id));
    const albBatal = await db.alokasiBiayaProyek.findUniqueOrThrow({ where: { id: alb.id }, include: { jurnalPembalik: { include: { baris: true } } } });
    pastikan(!!albBatal.dibatalkanPada && !!albBatal.jurnalPembalik, "alokasi dibatalkan dengan jurnal pembalik");
    pastikan(albBatal.jurnalPembalik!.baris.filter((b) => b.proyekId === prA.id && sama(b.kredit, ribu(700))).length === 1, "pembalik menyalin proyek per baris (Cr 700 rb proyek A)");
    const a4 = await bebanMenurutLaporan(prA.id, beban.id, beban.kode);
    pastikan(sama(a4.lpj, ribu(900)) && sama(a4.labaRugi, ribu(900)), "sesudah pembatalan beban A kembali 900 rb");

    console.log("=== 4b. Alokasi lewat persetujuan (maker-checker) ===");
    aturPersetujuan(true);
    await sebagai("owner", () => jalankan("owner buat alokasi 400 rb ke B (draf)", () => buatAlokasiBiayaProyek(formulir({ tanggal: hariIni, akunBebanId: beban.id, keterangan: `${K} draf`, baris: [{ proyekId: prB.id, jumlah: 400_000 }] }))));
    const draf = await db.alokasiBiayaProyek.findFirstOrThrow({ where: { keterangan: `${K} draf` } });
    pastikan(draf.statusPersetujuan === "DRAFT" && !draf.jurnalId, "draf belum berjurnal");
    await sebagai("owner", () => jalankan("owner ajukan", () => ajukanDokumen("alokasiBiaya", draf.id)));
    await sebagai("owner", () => harusDitolak("owner menyetujui alokasinya sendiri", () => setujuiDokumen("alokasiBiaya", draf.id), "tidak boleh menyetujui"));
    await sebagai("admin", () => jalankan("admin setujui", () => setujuiDokumen("alokasiBiaya", draf.id)));
    const disetujui = await db.alokasiBiayaProyek.findUniqueOrThrow({ where: { id: draf.id } });
    pastikan(disetujui.statusPersetujuan === "DISETUJUI" && !!disetujui.jurnalId, "disetujui dan berjurnal");
    const b5 = await bebanMenurutLaporan(prB.id, beban.id, beban.kode);
    pastikan(sama(b5.lpj, ribu(1000)), "beban B 1 jt sesudah alokasi disetujui");
    aturPersetujuan(false);

    pastikan(JSON.stringify(await periksaKonsistensiPerusahaan(db)) === konsistensiAwal, "periksaKonsistensiPerusahaan sama dengan awal (tidak ada proyek lintas perusahaan)");
  } finally {
    aturPersetujuan(false);
    await bersihkan();
  }
  console.log("=== DONE, semua uji dimensi proyek per baris lulus ===");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
