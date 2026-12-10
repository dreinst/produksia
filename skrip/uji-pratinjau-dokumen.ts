import "dotenv/config";
// Skrip ini memanggil route handler di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { tujuanOtomatis, PERINGATAN_REKENING_KOSONG } from "../src/lib/tujuanDokumen";
import { dataCetakPenjualan } from "../src/lib/dataCetakPenjualan";
import { buatPerekam, renderPdfDokumenPenjualan, type Perekam } from "../src/lib/cetak";
import { penggunaSaatIni } from "../src/lib/otentikasi";
import { beritahuPersetujuan } from "../src/lib/notifikasiPersetujuan";
import type { JenisCetakPenjualan } from "../src/lib/cetak/tipe";
import { GET as cetakGet } from "../src/app/cetak/[jenis]/[id]/route";
import nextConfig from "../next.config";
import { pastikan } from "./bantuan";

/*
 * Uji pratinjau dan cetak dokumen penjualan (permintaan user Desember 2026):
 *  1. tujuanOtomatis: Kepada = nama event (mode event) atau pelanggan, U.p. = kontak atau pelanggan, tanpa nama ganda.
 *  2. Data cetak lima jenis: Kepada dan U.p. otomatis walau kolom kepada, kepadaUp, infoBank lama berisi catatan
 *     revisi; infoBank selalu null; nama pelanggan terbawa untuk nama berkas.
 *  3. PDF: rekening perusahaan tercetak; bila rekening perusahaan (dan kop) kosong, peringatan tercetak dan nomor
 *     rekening lama tidak muncul (dijalankan di transaksi yang dibatalkan).
 *  4. Rute: pratinjau ?ttd=0 tidak mencatat log CETAK, ?unduh=1 mencatat satu log dan menjawab attachment dengan nama
 *     berkas berisi nomor dan nama pelanggan.
 *  5. Header: rute /cetak/{jenis}/{id} SAMEORIGIN dan frame-ancestors 'self'; halaman lain dan /cetak/contoh tetap
 *     DENY dan 'none' (konfigurasi next.config, plus HTTP sungguhan bila UJI_ALAMAT diisi, mis. http://localhost:3494).
 *  6. Notifikasi "Persetujuan diminta" faktur menuju halaman faktur bagi pemegang faktur.lihat (transaksi dibatalkan).
 * Data asli diubah hanya di dalam transaksi yang dibatalkan; log uji dihapus di akhir.
 */

const ASAL = "http://localhost";
const BATAL = "batalkan-transaksi-uji";
const teksSemua = (r: Perekam) => r.teks.map((t) => t.teks).join("\n");

async function main() {
  const mulai = new Date();

  // 1. aturan murni
  pastikan(tujuanOtomatis({ mode: "EVENT", namaEvent: "Gala Dinner" }, { nama: "PT A", namaKontak: "Budi" }).kepada === "Gala Dinner", "mode event: Kepada = nama event");
  pastikan(tujuanOtomatis({ mode: "EVENT", namaEvent: "Gala Dinner" }, { nama: "PT A", namaKontak: "Budi" }).up === "Budi", "mode event: U.p. = kontak pelanggan");
  pastikan(tujuanOtomatis({ mode: "EVENT", namaEvent: "Gala Dinner" }, { nama: "PT A", namaKontak: null }).up === "PT A", "mode event tanpa kontak: U.p. = nama pelanggan");
  pastikan(tujuanOtomatis({ mode: "EVENT", namaEvent: "  " }, { nama: "PT A", namaKontak: null }).kepada === "PT A", "mode event tanpa nama event: Kepada = pelanggan");
  pastikan(tujuanOtomatis({ mode: "STANDAR", namaEvent: "Gala Dinner" }, { nama: "PT A", namaKontak: "Budi" }).kepada === "PT A", "mode standar: Kepada = pelanggan walau nama event terisi");
  pastikan(tujuanOtomatis({ mode: "STANDAR", namaEvent: null }, { nama: "PT A", namaKontak: null }).up === null, "mode standar tanpa kontak: U.p. kosong (tidak mengulang nama)");

  // 2 dan 3. data cetak dan PDF lima jenis dokumen nyata
  const fj = await db.fakturPenjualan.findFirst({ where: { mode: "EVENT", namaEvent: { not: null } }, orderBy: { nomor: "asc" }, include: { pelanggan: true } });
  pastikan(fj, "ada faktur mode event di basis data uji");
  const dok: { jenis: JenisCetakPenjualan; id: string | undefined }[] = [
    { jenis: "faktur", id: fj.id },
    { jenis: "penawaran", id: (await db.penawaranPenjualan.findFirst({ orderBy: { nomor: "asc" } }))?.id },
    { jenis: "kwitansi", id: (await db.penerimaanPenjualan.findFirst({ orderBy: { nomor: "asc" } }))?.id },
    { jenis: "kwitansi-dp", id: (await db.uangMukaPelanggan.findFirst({ orderBy: { nomor: "asc" } }))?.id },
    { jenis: "tagihan-termin", id: (await db.rencanaTermin.findFirst({ where: { pesananId: { not: null } }, orderBy: { no: "asc" } }))?.id },
  ];
  const pengguna = await penggunaSaatIni();
  pastikan(pengguna, "pengguna uji (Pemilik) tersedia");

  for (const { jenis, id } of dok) {
    if (!id) {
      console.log(`[lewat] tidak ada dokumen ${jenis}`);
      continue;
    }
    // catatan revisi Admin yang dulu diketik di kolom manual tidak boleh tercetak lagi
    await db
      .$transaction(async (tx) => {
        if (jenis === "faktur") await tx.fakturPenjualan.update({ where: { id }, data: { kepada: "harusnya ikut atas aja", kepadaUp: "UP LAMA", infoBank: "dihapus aja" } });
        const data = await dataCetakPenjualan(jenis, id, tx);
        pastikan(data, `${jenis}: data cetak ada`);
        pastikan(data.infoBank === null, `${jenis}: infoBank selalu null (rekening ikut perusahaan)`);
        pastikan(!!data.namaPelanggan, `${jenis}: nama pelanggan terbawa untuk nama berkas`);
        if (jenis === "faktur") {
          pastikan(data.kepada.nama === fj.namaEvent, "faktur event: Kepada = nama event walau kolom kepada lama berisi catatan");
          pastikan(data.kepada.up === (fj.pelanggan.namaKontak?.trim() || fj.pelanggan.nama), "faktur event: U.p. = kontak pelanggan, kolom kepadaUp lama diabaikan");
        }
        const normal = buatPerekam();
        await renderPdfDokumenPenjualan(data, pengguna, { ttd: false }, { perekam: normal, klien: tx });
        const teks = teksSemua(normal);
        pastikan(!teks.includes("harusnya ikut atas aja") && !teks.includes("dihapus aja") && !teks.includes("UP LAMA"), `${jenis}: catatan revisi di kolom lama tidak tercetak`);
        pastikan(!teks.includes(PERINGATAN_REKENING_KOSONG.slice(0, 30)), `${jenis}: tanpa peringatan saat rekening perusahaan terisi`);
        const perusahaan = await tx.perusahaan.findUniqueOrThrow({ where: { id: data.perusahaanId }, select: { nomorRekening: true } });
        const tampilRekening = !!perusahaan.nomorRekening && teks.includes(perusahaan.nomorRekening);
        console.log(`[info] ${jenis}: tata letak ${tampilRekening ? "mencetak" : "tidak memuat"} blok rekening`);

        // rekening perusahaan dan semua kopnya dikosongkan: peringatan menggantikan rekening
        await tx.perusahaan.update({ where: { id: data.perusahaanId }, data: { nomorRekening: null } });
        await tx.kopSurat.updateMany({ where: { perusahaanId: data.perusahaanId }, data: { nomorRekening: null } });
        const kosong = buatPerekam();
        await renderPdfDokumenPenjualan(data, pengguna, { ttd: false }, { perekam: kosong, klien: tx });
        const teksKosong = teksSemua(kosong).replace(/\s+/g, " ");
        if (tampilRekening) {
          pastikan(teksKosong.includes("REKENING PERUSAHAAN BELUM DIISI"), `${jenis}: rekening kosong memunculkan peringatan di PDF`);
          pastikan(!teksKosong.includes(perusahaan.nomorRekening!), `${jenis}: rekening lama tidak dikarang ulang`);
        }
        throw new Error(BATAL);
      })
      .catch((e) => {
        if ((e as Error).message !== BATAL) throw e;
      });
  }

  // 4. rute: pratinjau tanpa log, unduhan dengan log dan nama berkas rapi
  const panggil = (q: string) => cetakGet(new Request(`${ASAL}/cetak/faktur/${fj.id}${q}`), { params: Promise.resolve({ jenis: "faktur", id: fj.id }) });
  const hitungLog = () => db.logAktivitas.count({ where: { aksi: "CETAK", entitasId: fj.id, waktu: { gte: mulai } } });
  const log0 = await hitungLog();
  const pratinjau = await panggil("?ttd=0&v=abc");
  pastikan(pratinjau.status === 200 && pratinjau.headers.get("content-type") === "application/pdf", "pratinjau ?ttd=0: 200 PDF");
  pastikan((pratinjau.headers.get("content-disposition") ?? "").startsWith("inline"), "pratinjau: inline");
  pastikan((await hitungLog()) === log0, "pratinjau ?ttd=0 tidak mencatat log CETAK");
  const unduh = await panggil("?unduh=1");
  const disposisi = unduh.headers.get("content-disposition") ?? "";
  pastikan(unduh.status === 200 && disposisi.startsWith("attachment"), "unduhan: 200 attachment");
  pastikan((await hitungLog()) === log0 + 1, "unduhan mencatat satu log CETAK");
  const nomorTampil = fj.nomorCetak || fj.nomor;
  pastikan(decodeURIComponent(disposisi.split("filename*=UTF-8''")[1] ?? "").includes(`${nomorTampil.replace(/[\\/:*?"<>|]/g, "-")} ${fj.pelanggan.nama}`), `nama berkas memuat nomor dan nama pelanggan (${disposisi.split(";")[1]?.trim()})`);

  // 5. header
  const aturan = await nextConfig.headers!();
  const nilaiHeader = (jalur: string, kunci: string) => {
    let hasil: string | undefined;
    for (const a of aturan) {
      const pola = new RegExp(
        "^" +
          a.source
            .replace(/:path\*/g, ".*")
            .replace(/:[a-z]+\(([^)]+)\)/gi, "($1)")
            .replace(/:[a-z]+/gi, "[^/]+") +
          "$",
      );
      if (pola.test(jalur)) hasil = a.headers.find((h) => h.key === kunci)?.value ?? hasil;
    }
    return hasil;
  };
  for (const j of ["penawaran", "faktur", "kwitansi", "kwitansi-dp", "tagihan-termin"]) {
    pastikan(nilaiHeader(`/cetak/${j}/abc`, "X-Frame-Options") === "SAMEORIGIN", `config: /cetak/${j}/{id} X-Frame-Options SAMEORIGIN`);
    pastikan(nilaiHeader(`/cetak/${j}/abc`, "Content-Security-Policy")?.includes("frame-ancestors 'self'"), `config: /cetak/${j}/{id} frame-ancestors 'self'`);
  }
  for (const jalur of ["/penjualan/faktur/abc", "/cetak/contoh/abc", "/cetak/proyek/abc/keuangan", "/", "/persetujuan"]) {
    pastikan(nilaiHeader(jalur, "X-Frame-Options") === "DENY", `config: ${jalur} tetap DENY`);
    pastikan(nilaiHeader(jalur, "Content-Security-Policy")?.includes("frame-ancestors 'none'"), `config: ${jalur} tetap frame-ancestors 'none'`);
  }
  const alamat = process.env.UJI_ALAMAT;
  if (alamat) {
    const kepala = async (jalur: string) => {
      const r = await fetch(alamat + jalur, { redirect: "manual" });
      return { xfo: r.headers.get("x-frame-options"), csp: r.headers.get("content-security-policy") ?? "" };
    };
    const c = await kepala(`/cetak/faktur/${fj.id}`);
    pastikan(c.xfo === "SAMEORIGIN" && c.csp.includes("frame-ancestors 'self'"), `HTTP: /cetak/faktur/{id} SAMEORIGIN (${c.xfo})`);
    for (const jalur of ["/masuk", `/penjualan/faktur/${fj.id}`, "/cetak/contoh/x"]) {
      const h = await kepala(jalur);
      pastikan(h.xfo === "DENY" && h.csp.includes("frame-ancestors 'none'"), `HTTP: ${jalur} tetap DENY (${h.xfo})`);
    }
  } else console.log("[lewat] UJI_ALAMAT kosong, header HTTP sungguhan tidak diperiksa");

  // 6. notifikasi persetujuan faktur
  const admin = await db.pengguna.findFirst({ where: { peran: "ADMIN", aktif: true }, select: { id: true, nama: true, namaPengguna: true, email: true, nomorTelepon: true, peran: true, peranTambahan: true } });
  if (admin) {
    await db
      .$transaction(async (tx) => {
        const pelaku = { ...admin, hak: [] };
        const n = await beritahuPersetujuan(tx, { aksi: "AJUKAN", jenis: "faktur", id: fj.id, pelaku, nomor: fj.nomor, pengajuId: admin.id });
        const notif = await tx.notifikasi.findMany({ where: { judul: { contains: fj.nomor }, dibuatPada: { gte: mulai } }, select: { tautan: true, pengguna: { select: { peran: true } } } });
        pastikan(n > 0 && notif.length === n, `notifikasi persetujuan faktur terkirim (${n})`);
        pastikan(
          notif.every((x) => x.tautan === `/penjualan/faktur/${fj.id}` || x.tautan === "/persetujuan"),
          "tautan notifikasi ke halaman faktur atau antrean",
        );
        pastikan(notif.some((x) => x.pengguna.peran === "PEMILIK" && x.tautan === `/penjualan/faktur/${fj.id}`), "Pemilik dibawa ke halaman faktur (pratinjau dan setujui)");
        throw new Error(BATAL);
      })
      .catch((e) => {
        if ((e as Error).message !== BATAL) throw e;
      });
  } else console.log("[lewat] tidak ada pengguna ADMIN untuk uji notifikasi");

  await db.logAktivitas.deleteMany({ where: { waktu: { gte: mulai }, penggunaNama: "Skrip Uji" } });
  console.log("Semua uji pratinjau dokumen lolos.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
