import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { createHash, randomBytes } from "node:crypto";
import { db } from "../src/lib/db";
import { DOKUMEN_UANG, NAMA_COOKIE_SESI, PESAN_UANG_DOKUMEN_DITOLAK, hakUangDitolak, type Hak } from "../src/lib/hakAkses";
import { wajibHakAksi } from "../src/lib/otentikasi";
import { harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";

/*
 * Gudang yang diberi hak dokumen jual dan beli lewat HakAksesPeran (tahap 1 butir 7, keputusan "sembunyikan angka"):
 *  1. Aturan: hak buat dan ubah dokumen uang ditolak bagi peran tanpa harga, hak lihat tetap boleh.
 *  2. Aksi: wajibHakAksi menolak faktur.buat dan penawaran.ubah walau haknya diberikan.
 *  3. Respons mentah HTTP (HTML dan RSC) daftar, detail, pratinjau, cetak, dan pencarian dokumen tidak memuat satu pun
 *     angka uang dokumen itu (semua kolom numerik header dan baris, kecuali jumlah barang). Admin sebagai pembanding
 *     wajib memuatnya. Butuh server hidup: ALAMAT=http://localhost:3471 npx tsx skrip/uji-harga-dokumen-gudang.ts.
 * Baris HakAksesPeran yang ditambahkan dibuang lagi di akhir, juga saat gagal.
 */

const HAK_LIHAT = DOKUMEN_UANG.map((k) => `${k}.lihat`);
const HAK_UBAH = ["faktur.buat", "penawaran.ubah"];
const ditambahkan: string[] = [];

/** Angka uang dokumen: semua kolom numerik bernilai minimal 10.000, dalam tiga bentuk tulisan. */
async function angkaUang(tabel: string, id: string, tabelBaris?: string, kolomInduk?: string): Promise<string[]> {
  const kolom = async (t: string, kecuali: string[]) =>
    (await db.$queryRawUnsafe<{ column_name: string }[]>(`select column_name from information_schema.columns where table_name = $1 and data_type = 'numeric'`, t))
      .map((k) => k.column_name)
      .filter((k) => !kecuali.includes(k));
  const nilai: number[] = [];
  const ambil = async (t: string, kecuali: string[], where: string) => {
    const k = await kolom(t, kecuali);
    if (!k.length) return;
    const baris = await db.$queryRawUnsafe<Record<string, unknown>[]>(`select ${k.map((x) => `"${x}"::float8 as "${x}"`).join(",")} from "${t}" where ${where}`, id);
    for (const b of baris) for (const v of Object.values(b)) if (typeof v === "number" && Math.abs(v) >= 10000) nilai.push(Math.abs(v));
  };
  await ambil(tabel, ["kurs", "kursRevaluasi"], `id = $1`);
  if (tabelBaris && kolomInduk) await ambil(tabelBaris, ["jumlah", "frekuensi", "jumlahDiterima", "jumlahDikirim"], `"${kolomInduk}" = $1`);
  return [...new Set(nilai)].flatMap((n) => [n.toLocaleString("id-ID"), n.toLocaleString("en-US"), String(n)]).filter((t) => t.length >= 5);
}

async function main() {
  try {
    console.log("=== 1. Aturan hak uang ===");
    pastikan(hakUangDitolak({ peran: "GUDANG" }, "faktur.buat" as Hak) && hakUangDitolak({ peran: "GUDANG" }, "penawaran.ubah" as Hak), "Gudang: buat dan ubah dokumen uang ditolak");
    pastikan(!hakUangDitolak({ peran: "GUDANG" }, "faktur.lihat" as Hak) && !hakUangDitolak({ peran: "GUDANG" }, "pengiriman.buat" as Hak), "Gudang: lihat dokumen uang dan buat surat jalan tetap boleh");
    pastikan(!hakUangDitolak({ peran: "ADMIN" }, "faktur.buat" as Hak), "Admin: buat faktur tidak terkena aturan ini");

    for (const hak of [...HAK_LIHAT, ...HAK_UBAH]) {
      const ada = await db.hakAksesPeran.findUnique({ where: { peran_hak: { peran: "GUDANG", hak } } });
      if (ada) continue;
      await db.hakAksesPeran.create({ data: { peran: "GUDANG", hak, boleh: true } });
      ditambahkan.push(hak);
    }

    console.log("=== 2. Aksi ditolak walau haknya diberikan ===");
    await sebagai("gudang", async () => {
      await harusDitolak("Gudang ber-hak faktur.buat", () => wajibHakAksi("faktur.buat"), PESAN_UANG_DOKUMEN_DITOLAK);
      await harusDitolak("Gudang ber-hak penawaran.ubah", () => wajibHakAksi("penawaran.ubah"), PESAN_UANG_DOKUMEN_DITOLAK);
      await jalankan("Gudang ber-hak faktur.lihat tetap lolos", () => wajibHakAksi("faktur.lihat"));
    });

    await ujiHttp();
    console.log("SEMUA LULUS");
  } finally {
    if (ditambahkan.length) await db.hakAksesPeran.deleteMany({ where: { peran: "GUDANG", hak: { in: ditambahkan } } });
    console.log(`HakAksesPeran dikembalikan (${ditambahkan.length} baris uji dibuang)`);
    await db.$disconnect();
  }
}

async function ujiHttp() {
  const alamat = process.env.ALAMAT;
  if (!alamat) {
    console.log("[lewati] respons mentah HTTP: set ALAMAT ke server yang hidup untuk menjalankannya");
    return;
  }
  console.log("=== 3. Respons mentah HTTP sebagai Gudang ber-hak dokumen ===");
  const sesi: string[] = [];
  const kue = async (namaPengguna: string) => {
    const p = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna } });
    const token = randomBytes(32).toString("base64url");
    const s = await db.sesi.create({ data: { tokenHash: createHash("sha256").update(token).digest("hex"), penggunaId: p.id, kedaluwarsa: new Date(Date.now() + 30 * 60 * 1000) } });
    sesi.push(s.id);
    return `${NAMA_COOKIE_SESI}=${token}`;
  };
  try {
    const kueGudang = await kue("gudang");
    const kueAdmin = await kue("admin");
    const pertama = <T>(p: Promise<T | null>) => p;
    const dok = [
      { jalur: "/penjualan/penawaran", cetak: "penawaran", r: await pertama(db.penawaranPenjualan.findFirst({ orderBy: { nomor: "asc" }, select: { id: true, nomor: true } })), tabel: "PenawaranPenjualan", baris: "BarisPenawaranPenjualan", induk: "penawaranId", detail: true },
      { jalur: "/penjualan/pesanan", cetak: "tagihan-termin", r: await db.pesananPenjualan.findFirst({ orderBy: { nomor: "asc" }, select: { id: true, nomor: true } }), tabel: "PesananPenjualan", baris: "BarisPesananPenjualan", induk: "pesananId", detail: true },
      { jalur: "/penjualan/faktur", cetak: "faktur", r: await db.fakturPenjualan.findFirst({ orderBy: { nomor: "asc" }, select: { id: true, nomor: true } }), tabel: "FakturPenjualan", baris: "BarisFakturPenjualan", induk: "fakturId", detail: true },
      { jalur: "/penjualan/uang-muka", cetak: "kwitansi-dp", r: await db.uangMukaPelanggan.findFirst({ orderBy: { nomor: "asc" }, select: { id: true, nomor: true } }), tabel: "UangMukaPelanggan", detail: true },
      { jalur: "/penjualan/penerimaan", cetak: "kwitansi", r: await db.penerimaanPenjualan.findFirst({ orderBy: { nomor: "asc" }, select: { id: true, nomor: true } }), tabel: "PenerimaanPenjualan", detail: true },
      { jalur: "/penjualan/retur", r: await db.returPenjualan.findFirst({ orderBy: { nomor: "asc" }, select: { id: true, nomor: true } }), tabel: "ReturPenjualan", baris: "BarisReturPenjualan", induk: "returId" },
      { jalur: "/pembelian/pesanan", r: await db.pesananPembelian.findFirst({ orderBy: { nomor: "asc" }, select: { id: true, nomor: true } }), tabel: "PesananPembelian", baris: "BarisPesananPembelian", induk: "pesananId" },
      { jalur: "/pembelian/faktur", r: await db.fakturPembelian.findFirst({ orderBy: { nomor: "asc" }, select: { id: true, nomor: true } }), tabel: "FakturPembelian", baris: "BarisFakturPembelian", induk: "fakturId" },
      { jalur: "/pembelian/pembayaran", r: await db.pembayaranPembelian.findFirst({ orderBy: { nomor: "asc" }, select: { id: true, nomor: true } }), tabel: "PembayaranPembelian" },
      { jalur: "/pembelian/retur", r: await db.returPembelian.findFirst({ orderBy: { nomor: "asc" }, select: { id: true, nomor: true } }), tabel: "ReturPembelian", baris: "BarisReturPembelian", induk: "returId" },
    ];
    let diperiksa = 0;
    for (const d of dok) {
      if (!d.r) {
        console.log(`[lewati] ${d.jalur}: basis data uji tidak punya dokumen ini`);
        continue;
      }
      const uang = await angkaUang(d.tabel, d.r.id, d.baris, d.induk);
      const jalur = [`${d.jalur}?q=${encodeURIComponent(d.r.nomor)}`, `/cari?q=${encodeURIComponent(d.r.nomor)}`];
      if (d.detail) jalur.push(`${d.jalur}/${d.r.id}`);
      for (const j of jalur) {
        for (const rsc of [false, true]) {
          const res = await fetch(`${alamat}${j}`, { headers: { cookie: kueGudang, ...(rsc ? { RSC: "1" } : {}) }, redirect: rsc ? "follow" : "manual" });
          const teks = await res.text();
          const bocor = uang.filter((u) => teks.includes(u));
          pastikan(res.status === 200 && bocor.length === 0, `HTTP ${rsc ? "RSC" : "HTML"} ${j} (Gudang) ${res.status} tanpa angka uang (${uang.length / 3} angka diperiksa)${bocor.length ? `, bocor: ${bocor.slice(0, 4).join(", ")}` : ""}`);
          diperiksa++;
        }
      }
      if (d.detail) {
        const pratinjau = await fetch(`${alamat}${d.jalur}/${d.r.id}/tampilan`, { headers: { cookie: kueGudang }, redirect: "manual" });
        const teks = await pratinjau.text();
        pastikan(pratinjau.status !== 200 && !uang.some((u) => teks.includes(u)), `pratinjau ${d.jalur}/${d.r.id}/tampilan (Gudang) ditutup: ${pratinjau.status}`);
      }
      if (d.cetak) {
        const res = await fetch(`${alamat}/cetak/${d.cetak}/${d.r.id}`, { headers: { cookie: kueGudang }, redirect: "manual" });
        pastikan(res.status === 403, `cetak ${d.cetak} (Gudang) ditolak: ${res.status}`);
      }
      if (d.detail && uang.length) {
        const teks = await (await fetch(`${alamat}${d.jalur}/${d.r.id}`, { headers: { cookie: kueAdmin }, redirect: "manual" })).text();
        pastikan(uang.some((u) => teks.includes(u)), `HTTP ${d.jalur}/${d.r.id} (Admin, pembanding) memuat angka uang`);
      }
    }
    const baru = await fetch(`${alamat}/penjualan/faktur/baru`, { headers: { cookie: kueGudang }, redirect: "manual" });
    pastikan(baru.status >= 300 && baru.status < 400 && (baru.headers.get("location") ?? "").includes("tanpa-akses"), `halaman Faktur baru (Gudang ber-hak faktur.buat) dialihkan ke tanpa akses: ${baru.status}`);
    pastikan(diperiksa > 0, `respons yang diperiksa: ${diperiksa}`);
  } finally {
    await db.sesi.deleteMany({ where: { id: { in: sesi } } });
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
