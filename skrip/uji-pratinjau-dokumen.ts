import "dotenv/config";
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
import { buatFaktur } from "../src/lib/aksi/penjualan/pengirimanFaktur";
import { buatPesanan } from "../src/lib/aksi/penjualan/penawaranPesanan";
import { hapusDokumen } from "../src/lib/aksi/hapusDokumen";
import { formulir, jalankan, pastikan } from "./bantuan";

const ASAL = "http://localhost";
const BATAL = "batalkan-transaksi-uji";
const PELANGGAN = "UJIPRT Pelanggan Event";

async function bersihkan() {
  const milik = { pelanggan: { nama: PELANGGAN } };
  for (const f of await db.fakturPenjualan.findMany({ where: milik, select: { id: true } })) await jalankan("hapus faktur uji", () => hapusDokumen("faktur", f.id));
  for (const p of await db.pesananPenjualan.findMany({ where: milik, select: { id: true } })) await jalankan("hapus pesanan uji", () => hapusDokumen("pesanan", p.id));
  await db.barang.deleteMany({ where: { kode: "UJIPRT-JASA" } });
  await db.pelanggan.deleteMany({ where: { nama: PELANGGAN } });
}

async function buatFakturEvent() {
  const pelanggan = await db.pelanggan.create({ data: { kode: "UJIPRT", nama: PELANGGAN, namaKontak: "Kontak Uji" } });
  const jasa = await db.barang.create({ data: { kode: "UJIPRT-JASA", nama: "Jasa Uji Pratinjau", satuan: "paket", jenis: "JASA" } });
  await jalankan("pesanan mode event", () => buatPesanan(formulir({ pelangganId: pelanggan.id, mode: "EVENT", namaEvent: "Malam Penghargaan Uji", ppnPersen: 0, baris: [{ barangId: jasa.id, jumlah: 1, harga: 1_500_000 }] })));
  const psj = await db.pesananPenjualan.findFirstOrThrow({ where: { pelangganId: pelanggan.id }, include: { baris: true } });
  await jalankan("faktur dari pesanan event", () => buatFaktur(formulir({ pesananId: psj.id, baris: [{ barisPesananId: psj.baris[0].id, jumlah: 1 }] })));
  const fj = await db.fakturPenjualan.findFirstOrThrow({ where: { pesananId: psj.id }, include: { pelanggan: true } });
  pastikan(fj.mode === "EVENT" && fj.namaEvent === "Malam Penghargaan Uji", "faktur uji bermode event dan membawa nama event");
  return fj;
}

const teksSemua = (r: Perekam) => r.teks.map((t) => t.teks).join("\n");

async function periksa() {
  const mulai = new Date();

  pastikan(tujuanOtomatis({ mode: "EVENT", namaEvent: "Gala Dinner" }, { nama: "PT A", namaKontak: "Budi" }).kepada === "Gala Dinner", "mode event: Kepada = nama event");
  pastikan(tujuanOtomatis({ mode: "EVENT", namaEvent: "Gala Dinner" }, { nama: "PT A", namaKontak: "Budi" }).up === "Budi", "mode event: U.p. = kontak pelanggan");
  pastikan(tujuanOtomatis({ mode: "EVENT", namaEvent: "Gala Dinner" }, { nama: "PT A", namaKontak: null }).up === "PT A", "mode event tanpa kontak: U.p. = nama pelanggan");
  pastikan(tujuanOtomatis({ mode: "EVENT", namaEvent: "  " }, { nama: "PT A", namaKontak: null }).kepada === "PT A", "mode event tanpa nama event: Kepada = pelanggan");
  pastikan(tujuanOtomatis({ mode: "STANDAR", namaEvent: "Gala Dinner" }, { nama: "PT A", namaKontak: "Budi" }).kepada === "PT A", "mode standar: Kepada = pelanggan walau nama event terisi");
  pastikan(tujuanOtomatis({ mode: "STANDAR", namaEvent: null }, { nama: "PT A", namaKontak: null }).up === null, "mode standar tanpa kontak: U.p. kosong (tidak mengulang nama)");

  const fj = await buatFakturEvent();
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

async function main() {
  await bersihkan();
  try {
    await periksa();
  } finally {
    await bersihkan();
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
