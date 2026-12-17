import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { createHash, randomBytes } from "node:crypto";
import { db } from "../src/lib/db";
import { DOKUMEN_UANG, NAMA_COOKIE_SESI, PESAN_UANG_DOKUMEN_DITOLAK, hakUangDitolak, hitungHakPengguna, type Hak } from "../src/lib/hakAkses";
import { wajibHakAksi } from "../src/lib/otentikasi";
import { simpanPdfDokumen } from "../src/lib/aksi/pdfPenjualan";
import { pastikan, sebagai } from "./bantuan";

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
const HAK_UBAH = ["faktur.buat", "penawaran.ubah", "faktur.setujui", "penerimaan.hapus", "pengiriman.buat", "penerimaan-barang.buat"];
const ditambahkan: string[] = [];
const gagal: string[] = [];

/** Seperti pastikan, tetapi tidak menghentikan proses supaya HakAksesPeran selalu dikembalikan di finally. */
function cek(kondisi: unknown, pesan: string) {
  if (kondisi) console.log(`[ok] ${pesan}`);
  else {
    console.error(`[FAIL] ${pesan}`);
    gagal.push(pesan);
  }
}

// Hak dokumen uang tidak masuk hak efektif peran tanpa harga, jadi aksi ditolak dengan pesan "tidak punya hak" biasa.
/** Aksi harus melempar galat berisi potongan pesan; versi harusDitolak yang tidak menghentikan proses. */
async function cekDitolak(label: string, fn: () => Promise<unknown>, potongan: string) {
  try {
    await fn();
    cek(false, `${label} ditolak`);
  } catch (err) {
    const pesan = (err as { message?: string })?.message ?? String(err);
    cek(pesan.includes(potongan), `${label} ditolak: "${pesan}"`);
  }
}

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
    pastikan(hakUangDitolak({ peran: "GUDANG" }, "faktur.setujui") && hakUangDitolak({ peran: "GUDANG" }, "penerimaan.hapus"), "Gudang: setujui dan hapus dokumen uang ditolak");
    pastikan(hakUangDitolak({ peran: "GUDANG" }, "kas-masuk.lihat") && hakUangDitolak({ peran: "KRU" }, "prive.lihat"), "Kas masuk, kas keluar, dan prive tertutup seluruhnya bagi peran tanpa harga");
    pastikan(!hakUangDitolak({ peran: "ADMIN" }, "faktur.buat" as Hak), "Admin: buat faktur tidak terkena aturan ini");
    const efektif = hitungHakPengguna("GUDANG", [], [{ peran: "GUDANG", hak: "faktur.buat", boleh: true }, { peran: "GUDANG", hak: "faktur.lihat", boleh: true }, { peran: "GUDANG", hak: "kas-masuk.lihat", boleh: true }]);
    pastikan(efektif.includes("faktur.lihat") && !efektif.includes("faktur.buat") && !efektif.includes("kas-masuk.lihat"), "Hak efektif Gudang: faktur.lihat masuk, faktur.buat dan kas-masuk.lihat tidak (menu dan tombol ikut hilang)");

    for (const hak of [...HAK_LIHAT, ...HAK_UBAH]) {
      const ada = await db.hakAksesPeran.findUnique({ where: { peran_hak: { peran: "GUDANG", hak } } });
      if (ada) continue;
      await db.hakAksesPeran.create({ data: { peran: "GUDANG", hak, boleh: true } });
      ditambahkan.push(hak);
    }

    console.log("=== 2. Aksi ditolak walau haknya diberikan ===");
    await sebagai("gudang", async () => {
      await cekDitolak("Gudang ber-hak faktur.buat", () => wajibHakAksi("faktur.buat"), "tidak punya hak");
      await cekDitolak("Gudang ber-hak penawaran.ubah", () => wajibHakAksi("penawaran.ubah"), "tidak punya hak");
      await cekDitolak("Gudang ber-hak faktur.setujui", () => wajibHakAksi("faktur.setujui"), "tidak punya hak");
      await cekDitolak("Gudang ber-hak penerimaan.hapus", () => wajibHakAksi("penerimaan.hapus"), "tidak punya hak");
      await cekDitolak("Gudang ber-hak kas-masuk.lihat", () => wajibHakAksi("kas-masuk.lihat"), "tidak punya hak");
      const f = await db.fakturPenjualan.findFirst({ orderBy: { nomor: "asc" }, select: { id: true } });
      if (f) await cekDitolak("Gudang ber-hak faktur.lihat menyimpan PDF faktur", () => simpanPdfDokumen("faktur", f.id, new FormData()), PESAN_UANG_DOKUMEN_DITOLAK);
      await wajibHakAksi("faktur.lihat").then(() => cek(true, "Gudang ber-hak faktur.lihat tetap lolos"), (e) => cek(false, `Gudang ber-hak faktur.lihat tetap lolos: ${e}`));
    });

    await ujiHttp();
    if (!gagal.length) console.log("SEMUA LULUS");
  } finally {
    if (ditambahkan.length) await db.hakAksesPeran.deleteMany({ where: { peran: "GUDANG", hak: { in: ditambahkan } } });
    console.log(`HakAksesPeran dikembalikan (${ditambahkan.length} baris uji dibuang)`);
    await db.$disconnect();
  }
  if (gagal.length) {
    console.error(`${gagal.length} cek GAGAL`);
    process.exit(1);
  }
}

/** Dialihkan ke tanpa akses: 3xx dengan Location, atau 200 dengan meta refresh redirect Next (halaman yang sudah mulai mengalir). */
async function dialihkanTanpaAkses(res: Response): Promise<{ ok: boolean; teks: string }> {
  const teks = await res.text();
  const lokasi = res.status >= 300 && res.status < 400 ? (res.headers.get("location") ?? "") : (teks.match(/__next-page-redirect"[^>]*url=([^"]+)"/)?.[1] ?? "");
  return { ok: lokasi.includes("/tanpa-akses"), teks };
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
    const semuaUang = new Set<string>();
    for (const d of dok) {
      if (!d.r) {
        console.log(`[lewati] ${d.jalur}: basis data uji tidak punya dokumen ini`);
        continue;
      }
      const uang = await angkaUang(d.tabel, d.r.id, d.baris, d.induk);
      for (const u of uang) semuaUang.add(u);
      const jalur = [`${d.jalur}?q=${encodeURIComponent(d.r.nomor)}`, `/cari?q=${encodeURIComponent(d.r.nomor)}`];
      if (d.detail) jalur.push(`${d.jalur}/${d.r.id}`);
      for (const j of jalur) {
        for (const rsc of [false, true]) {
          const res = await fetch(`${alamat}${j}`, { headers: { cookie: kueGudang, ...(rsc ? { RSC: "1" } : {}) }, redirect: rsc ? "follow" : "manual" });
          const teks = await res.text();
          const bocor = uang.filter((u) => teks.includes(u));
          cek(res.status === 200 && bocor.length === 0, `HTTP ${rsc ? "RSC" : "HTML"} ${j} (Gudang) ${res.status} tanpa angka uang (${uang.length / 3} angka diperiksa)${bocor.length ? `, bocor: ${bocor.slice(0, 4).join(", ")}` : ""}`);
          diperiksa++;
        }
      }
      if (d.detail) {
        const pratinjau = await fetch(`${alamat}${d.jalur}/${d.r.id}/tampilan`, { headers: { cookie: kueGudang }, redirect: "manual" });
        const { ok, teks } = await dialihkanTanpaAkses(pratinjau);
        cek(ok && !uang.some((u) => teks.includes(u)), `pratinjau ${d.jalur}/${d.r.id}/tampilan (Gudang) dialihkan ke tanpa akses tanpa angka uang: ${pratinjau.status}`);
      }
      if (d.cetak) {
        const res = await fetch(`${alamat}/cetak/${d.cetak}/${d.r.id}`, { headers: { cookie: kueGudang }, redirect: "manual" });
        cek(res.status === 403, `cetak ${d.cetak} (Gudang) ditolak: ${res.status}`);
      }
      if (d.detail && uang.length) {
        const teks = await (await fetch(`${alamat}${d.jalur}/${d.r.id}`, { headers: { cookie: kueAdmin }, redirect: "manual" })).text();
        cek(uang.some((u) => teks.includes(u)), `HTTP ${d.jalur}/${d.r.id} (Admin, pembanding) memuat angka uang`);
      }
    }
    // dokumen fisik yang dibuka dari dokumen uang: surat jalan dan penerimaan barang tidak membawa harga pesanan
    const pj = dok[1].r;
    const pb = dok[6].r;
    const fisik: [string, string[]][] = [];
    if (pj) fisik.push([`/penjualan/pengiriman/baru?pesananId=${pj.id}`, await angkaUang("PesananPenjualan", pj.id, "BarisPesananPenjualan", "pesananId")]);
    if (pb) fisik.push([`/pembelian/penerimaan-barang/baru?pesananId=${pb.id}`, await angkaUang("PesananPembelian", pb.id, "BarisPesananPembelian", "pesananId")]);
    for (const j of ["/", "/notifikasi", "/persetujuan", "/api/notifikasi", "/penjualan/pengiriman", "/pembelian/penerimaan-barang"]) fisik.push([j, [...semuaUang]]);
    for (const [j, uang] of fisik) {
      for (const rsc of [false, true]) {
        const res = await fetch(`${alamat}${j}`, { headers: { cookie: kueGudang, ...(rsc ? { RSC: "1" } : {}) }, redirect: rsc ? "follow" : "manual" });
        const teks = await res.text();
        const bocor = uang.filter((u) => teks.includes(u));
        cek(res.status === 200 && bocor.length === 0, `HTTP ${rsc ? "RSC" : "HTML"} ${j} (Gudang) ${res.status} tanpa angka uang (${uang.length} pola)${bocor.length ? `, bocor: ${bocor.slice(0, 4).join(", ")}` : ""}`);
      }
    }
    for (const j of ["/kas-bank/masuk", "/kas-bank/keluar", "/kas-bank/prive"]) {
      const res = await fetch(`${alamat}${j}`, { headers: { cookie: kueGudang }, redirect: "manual" });
      const { ok, teks } = await dialihkanTanpaAkses(res);
      cek(ok && ![...semuaUang].some((u) => teks.includes(u)), `${j} (Gudang ber-hak lihat) dialihkan ke tanpa akses: ${res.status}`);
    }
    const baru = await fetch(`${alamat}/penjualan/faktur/baru`, { headers: { cookie: kueGudang }, redirect: "manual" });
    cek((await dialihkanTanpaAkses(baru)).ok, `halaman Faktur baru (Gudang ber-hak faktur.buat) dialihkan ke tanpa akses: ${baru.status}`);
    cek(diperiksa > 0, `respons yang diperiksa: ${diperiksa}`);
  } finally {
    await db.sesi.deleteMany({ where: { id: { in: sesi } } });
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
