import "dotenv/config";
// Skrip ini memanggil aksi server dan halaman di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { createHash, randomBytes } from "node:crypto";
import { isValidElement, type ReactElement } from "react";
import { db } from "../src/lib/db";
import { D } from "../src/lib/uang";
import { NAMA_COOKIE_SESI, PESAN_BARANG_HANYA_TAMBAH, PESAN_HARGA_DITOLAK, bolehLihatHarga } from "../src/lib/hakAkses";
import { buatDataInduk, ubahDataInduk } from "../src/lib/aksi/dataInduk";
import { buatPenyesuaianPersediaan } from "../src/lib/aksi/persediaan";
import HalamanPersediaan from "../src/app/(aplikasi)/persediaan/page";
import HalamanPenyesuaian from "../src/app/(aplikasi)/persediaan/penyesuaian/page";
import HalamanPenyesuaianBaru from "../src/app/(aplikasi)/persediaan/penyesuaian/baru/page";
import HalamanDataInduk from "../src/app/(aplikasi)/data-induk/[entitas]/page";
import HalamanUbahDataInduk from "../src/app/(aplikasi)/data-induk/[entitas]/[id]/page";
import { formulir, jalankan, sebagai } from "./bantuan";

/*
 * Peran Gudang tidak menerima harga sama sekali (BRIEF tahap 1 butir 1, keputusan Andrew 16 Des 2026):
 *  1. Aksi server: harga yang dikirim Gudang lewat permintaan buatan ditolak (Barang dan Penyesuaian Stok), mengubah
 *     Barang tanpa isian harga tidak mengenolkan harga lama, dan nilai penyesuaian Gudang diisi server dari harga pokok.
 *  2. Halaman: pohon render halaman Gudang (teks dan SEMUA props, termasuk props komponen klien yang menjadi payload
 *     RSC) tidak memuat harga penanda. Admin sebagai pembanding wajib memuatnya, supaya pemeriksaannya terbukti jalan.
 *  3. Respons mentah HTTP (HTML berikut payload RSC di dalamnya, dan permintaan RSC: 1) sebagai Gudang. Butuh server
 *     hidup: ALAMAT=http://localhost:3000 npx tsx skrip/uji-harga-gudang.ts. Tanpa ALAMAT bagian ini dilewati.
 * Data uji (barang, gudang, stok, penyesuaian, jurnal) dibuang di akhir, juga saat gagal.
 */

function pastikan(kondisi: unknown, pesan: string): asserts kondisi {
  if (!kondisi) throw new Error(`[FAIL] ${pesan}`);
  console.log(`[ok] ${pesan}`);
}
async function harusDitolak(label: string, fn: () => Promise<unknown>, potongan: string) {
  let pesan: string | null = null;
  try {
    await fn();
  } catch (err) {
    const digest = (err as { digest?: string })?.digest ?? "";
    pesan = (err as { message?: string })?.message ?? String(err);
    if (digest.startsWith("NEXT_REDIRECT") || pesan.includes("static generation store missing")) pesan = null;
  }
  pastikan(pesan !== null && pesan.includes(potongan), `${label} ditolak: "${pesan}"`);
}

// Harga penanda yang khas, dicari dalam bentuk mentah maupun berformat Indonesia dan Inggris
const BELI = 7314159;
const JUAL = 9265358;
const MINIMUM = 8979323;
const SATUAN_PS = 2384626;
const PENANDA = [BELI, JUAL, MINIMUM, SATUAN_PS];
const BENTUK = PENANDA.flatMap((n) => [String(n), n.toLocaleString("id-ID"), n.toLocaleString("en-US")]);
// label kolom atau kartu yang selalu disertai angka rupiah (kalimat penjelas seperti "nilai persediaan tidak berubah" boleh)
const LABEL_TERLARANG = ["Harga pokok", "Harga jual", "Harga Jual", "Harga Beli", "Harga Minimum", "Nilai persediaan (stok", "Saldo akun Persediaan", "Nilai penyesuaian", "Margin"];
const temukan = (teks: string) => [...BENTUK.filter((b) => teks.includes(b)), ...LABEL_TERLARANG.filter((l) => teks.includes(l))];

const akhiran = randomBytes(3).toString("hex").toUpperCase();
const KODE = `UJI-HRG-${akhiran}`;
const KETERANGAN = `Uji harga gudang ${akhiran}`;

/** Serialisasi props apa adanya: Decimal lewat toJSON, fungsi (aksi server) dilewati. */
function propsJson(props: Record<string, unknown>): string {
  const { children: _anak, ...lain } = props;
  void _anak;
  try {
    return JSON.stringify(lain, (_k, v) => (typeof v === "function" ? undefined : typeof v === "bigint" ? String(v) : v));
  } catch {
    return "";
  }
}

/**
 * Menguraikan pohon render seperti server: komponen server (fungsi tanpa hook) dipanggil, komponen klien (yang memakai
 * hook dan melempar di luar render) berhenti di props-nya. Semua props dan teks dikumpulkan, jadi yang diperiksa adalah
 * superset payload RSC yang sampai ke peramban.
 */
async function urai(node: unknown, kumpul: string[], dalam = 0): Promise<void> {
  if (dalam > 200 || node === null || node === undefined || typeof node === "boolean") return;
  if (typeof node === "string" || typeof node === "number") return void kumpul.push(String(node));
  if (Array.isArray(node)) {
    for (const n of node) await urai(n, kumpul, dalam + 1);
    return;
  }
  if (node instanceof Promise) return urai(await node, kumpul, dalam + 1);
  if (!isValidElement(node)) return;
  const el = node as ReactElement<Record<string, unknown>>;
  kumpul.push(propsJson(el.props));
  if (typeof el.type === "function") {
    try {
      await urai(await (el.type as (p: unknown) => unknown)(el.props), kumpul, dalam + 1);
      return;
    } catch (err) {
      const digest = (err as { digest?: string })?.digest ?? "";
      if (digest.startsWith("NEXT_REDIRECT")) throw err;
      // komponen klien: props sudah dicatat, anak-anaknya tetap diperiksa
    }
  }
  await urai(el.props.children, kumpul, dalam + 1);
}

async function renderHalaman(halaman: (args: never) => unknown, args: Record<string, unknown>): Promise<string> {
  const kumpul: string[] = [];
  const bungkus = Object.fromEntries(Object.entries(args).map(([k, v]) => [k, Promise.resolve(v)]));
  // memanggil komponen klien di luar render memicu peringatan hook dari React; peringatan itu memang diharapkan
  const galatAsli = console.error;
  console.error = () => {};
  try {
    await urai(await halaman(bungkus as never), kumpul);
  } finally {
    console.error = galatAsli;
  }
  return kumpul.join("\n");
}

const dibuat = { barangId: "", barangPolosId: "", gudangId: "", penyesuaianId: [] as string[] };

async function siapkanData() {
  const gudang = await db.gudang.create({ data: { kode: `G-${akhiran}`, nama: `Gudang uji harga ${akhiran}` } });
  dibuat.gudangId = gudang.id;
  const barang = await db.barang.create({
    data: { kode: KODE, nama: `Barang uji harga ${akhiran}`, jenis: "BARANG", satuan: "pcs", hargaBeli: D(BELI), hargaJual: D(JUAL), hargaMinimum: D(MINIMUM) },
  });
  dibuat.barangId = barang.id;
  // barang tanpa harga pokok, untuk pesan galat Gudang saat stok bertambah
  const polos = await db.barang.create({ data: { kode: `${KODE}-0`, nama: `Barang uji tanpa harga ${akhiran}`, jenis: "BARANG", satuan: "pcs" } });
  dibuat.barangPolosId = polos.id;
  await db.stokBarang.create({ data: { barangId: barang.id, gudangId: gudang.id, jumlah: D(1) } });
  // penyesuaian lama bernilai 1 x SATUAN_PS, supaya kolom Nilai di daftar penyesuaian memuat penanda
  const akun = await db.akun.findFirstOrThrow({ where: { kelompok: false, jenis: "MODAL" } });
  const ps = await db.penyesuaianPersediaan.create({
    data: {
      nomor: `PS-UJI-${akhiran}`,
      gudangId: gudang.id,
      akunLawanId: akun.id,
      keterangan: KETERANGAN,
      baris: { create: [{ barangId: barang.id, jumlahSebelum: D(0), jumlahSesudah: D(1), hargaSatuan: D(SATUAN_PS) }] },
    },
  });
  dibuat.penyesuaianId.push(ps.id);
  return { akunId: akun.id };
}

async function bersihkan() {
  const ps = await db.penyesuaianPersediaan.findMany({
    where: { OR: [{ id: { in: dibuat.penyesuaianId } }, { baris: { some: { barangId: { in: [dibuat.barangId, dibuat.barangPolosId] } } } }] },
    select: { id: true, nomor: true, jurnalId: true },
  });
  const jurnal = ps.map((p) => p.jurnalId).filter((x): x is string => !!x);
  await db.$transaction([
    db.barisPenyesuaianPersediaan.deleteMany({ where: { penyesuaianId: { in: ps.map((p) => p.id) } } }),
    db.penyesuaianPersediaan.deleteMany({ where: { id: { in: ps.map((p) => p.id) } } }),
    db.barisJurnal.deleteMany({ where: { jurnalId: { in: jurnal } } }),
    db.jurnal.deleteMany({ where: { id: { in: jurnal } } }),
    db.stokBarang.deleteMany({ where: { barangId: { in: [dibuat.barangId, dibuat.barangPolosId] } } }),
    db.barang.deleteMany({ where: { kode: { startsWith: KODE } } }),
    db.gudang.deleteMany({ where: { id: dibuat.gudangId } }),
  ]);
}

async function ujiAksi(akunId: string) {
  pastikan(!bolehLihatHarga({ peran: "GUDANG" }) && bolehLihatHarga({ peran: "ADMIN" }), "bolehLihatHarga: Gudang tidak, Admin ya");

  await sebagai("gudang", async () => {
    // permintaan buatan: harga Barang dalam bentuk apa pun ditolak, termasuk nilai yang sama dengan nilai lama
    await harusDitolak("Gudang membuat barang dengan Harga Beli", () => buatDataInduk("barang", formulir({ kode: `${KODE}-B`, nama: "x", jenis: "BARANG", hargaBeli: 5000 })), PESAN_HARGA_DITOLAK);
    await harusDitolak("Gudang membuat barang dengan Harga Jual kosong", () => buatDataInduk("barang", formulir({ kode: `${KODE}-C`, nama: "x", jenis: "BARANG", hargaJual: "" })), PESAN_HARGA_DITOLAK);
    await harusDitolak("Gudang membuat barang dengan Jumlah Awal", () => buatDataInduk("barang", formulir({ kode: `${KODE}-D`, nama: "x", jenis: "BARANG", jumlahAwal: 3 })), "Jumlah Awal dinilai");
    for (const [kolom, nilai] of [["hargaBeli", BELI], ["hargaJual", JUAL], ["hargaMinimum", MINIMUM]] as const) {
      await harusDitolak(`Gudang mengubah ${kolom} ke nilai lamanya (bukan oracle)`, () => ubahDataInduk("barang", dibuat.barangId, formulir({ kode: KODE, nama: "Ganti nama", jenis: "BARANG", [kolom]: nilai })), PESAN_HARGA_DITOLAK);
    }
    // Gudang hanya menambah barang (tahap 1 butir 2): mengubah tanpa isian harga pun ditolak, harga lama tetap
    await harusDitolak("Gudang mengubah nama barang tanpa isian harga", () => ubahDataInduk("barang", dibuat.barangId, formulir({ kode: KODE, nama: `Barang uji harga ${akhiran} diubah`, jenis: "BARANG", satuan: "pcs" })), PESAN_BARANG_HANYA_TAMBAH);
    const b = await db.barang.findUniqueOrThrow({ where: { id: dibuat.barangId } });
    pastikan(!b.nama.endsWith("diubah"), "nama barang tidak berubah");
    pastikan(D(b.hargaBeli).eq(BELI) && D(b.hargaJual).eq(JUAL) && D(b.hargaMinimum).eq(MINIMUM), "harga beli, jual, dan minimum tetap nilai lama");

    // Penyesuaian Stok: harga satuan dari Gudang ditolak, nilai diisi server dari harga pokok
    const isian = (baris: object[]) => formulir({ gudangId: dibuat.gudangId, akunLawanId: akunId, keterangan: KETERANGAN, baris });
    await harusDitolak("Gudang mengirim harga satuan penyesuaian", () => buatPenyesuaianPersediaan(isian([{ barangId: dibuat.barangId, jumlahSesudah: 5, hargaSatuan: 1 }])), PESAN_HARGA_DITOLAK);
    await harusDitolak("Gudang menambah stok barang tanpa harga pokok", () => buatPenyesuaianPersediaan(isian([{ barangId: dibuat.barangPolosId, jumlahSesudah: 2, hargaSatuan: "" }])), "belum ditetapkan");
    await jalankan("Gudang menambah stok tanpa harga satuan", () => buatPenyesuaianPersediaan(isian([{ barangId: dibuat.barangId, jumlahSesudah: 3, hargaSatuan: "" }])));
  });
  const baris = await db.barisPenyesuaianPersediaan.findFirstOrThrow({ where: { barangId: dibuat.barangId, jumlahSesudah: D(3) } });
  pastikan(D(baris.hargaSatuan).eq(BELI), "nilai penyesuaian Gudang memakai harga pokok dari server");
  const stok = await db.stokBarang.findUniqueOrThrow({ where: { barangId_gudangId: { barangId: dibuat.barangId, gudangId: dibuat.gudangId } } });
  pastikan(D(stok.jumlah).eq(3), "stok fisik bertambah menjadi 3");
}

const HALAMAN = (id: string) => [
  { label: "Stok per Gudang", halaman: HalamanPersediaan, args: { searchParams: { q: KODE } } },
  { label: "Penyesuaian Stok", halaman: HalamanPenyesuaian, args: { searchParams: { q: KETERANGAN } } },
  { label: "Penyesuaian Stok Baru", halaman: HalamanPenyesuaianBaru, args: { searchParams: {} } },
  { label: "Barang & Jasa", halaman: HalamanDataInduk, args: { params: { entitas: "barang" }, searchParams: { q: KODE } } },
  { label: "Ubah Barang", halaman: HalamanUbahDataInduk, args: { params: { entitas: "barang", id }, searchParams: {} } },
];

async function ujiHalaman() {
  for (const h of HALAMAN(dibuat.barangId)) {
    const gudang = await sebagai("gudang", () => renderHalaman(h.halaman as never, h.args));
    pastikan(gudang.includes(KODE.slice(0, 8)) || h.label === "Penyesuaian Stok", `${h.label} (Gudang) benar-benar dirender`);
    const bocor = temukan(gudang);
    pastikan(bocor.length === 0, `${h.label} (Gudang) tanpa harga di teks maupun props${bocor.length ? `, bocor: ${bocor.join(", ")}` : ""}`);
    if (h.label === "Penyesuaian Stok Baru") continue; // daftar 25 barang pertama belum tentu memuat barang uji
    const admin = await sebagai("admin", () => renderHalaman(h.halaman as never, h.args));
    pastikan(BENTUK.some((b) => admin.includes(b)), `${h.label} (Admin, pembanding) tetap memuat harga`);
  }
}

const HEADER_RSC = { RSC: "1" };

async function ujiHttp() {
  const alamat = process.env.ALAMAT;
  if (!alamat) {
    console.log("[lewati] respons mentah HTTP: set ALAMAT ke server yang hidup untuk menjalankannya");
    return;
  }
  const sesi: string[] = [];
  const cookie = async (namaPengguna: string) => {
    const p = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna } });
    const token = randomBytes(32).toString("base64url");
    const s = await db.sesi.create({ data: { tokenHash: createHash("sha256").update(token).digest("hex"), penggunaId: p.id, kedaluwarsa: new Date(Date.now() + 30 * 60 * 1000) } });
    sesi.push(s.id);
    return `${NAMA_COOKIE_SESI}=${token}`;
  };
  try {
    const kueGudang = await cookie("gudang");
    const kueAdmin = await cookie("admin");
    const id = dibuat.barangId;
    const jalur = [
      `/persediaan?q=${KODE}`,
      `/persediaan/penyesuaian?q=${encodeURIComponent(KETERANGAN)}`,
      "/persediaan/penyesuaian/baru",
      `/data-induk/barang?q=${KODE}`,
      `/data-induk/barang/${id}`,
      "/persediaan/pindah",
      "/persediaan/pindah/baru",
      "/persediaan/peminjaman",
      "/persediaan/kerusakan",
      "/penjualan/pengiriman",
      "/pembelian/penerimaan-barang",
      `/cari?q=${KODE}`,
      "/notifikasi",
      "/",
    ];
    for (const j of jalur) {
      for (const rsc of [false, true]) {
        // Permintaan RSC (navigasi sisi klien) dialihkan Next sekali ke ?_rsc=<sidik header>, jadi pengalihannya diikuti
        const res = await fetch(`${alamat}${j}`, { headers: { cookie: kueGudang, ...(rsc ? HEADER_RSC : {}) }, redirect: rsc ? "follow" : "manual" });
        const teks = await res.text();
        const jenis = res.headers.get("content-type") ?? "";
        const bocor = temukan(teks);
        const sah = res.status === 200 && (rsc ? jenis.includes("text/x-component") : jenis.includes("text/html"));
        pastikan(sah && bocor.length === 0, `HTTP ${rsc ? "RSC" : "HTML"} ${j} (Gudang) ${res.status} ${jenis.split(";")[0]} tanpa harga${bocor.length ? `, bocor: ${bocor.join(", ")}` : ""}`);
      }
    }
    for (const j of [`/persediaan?q=${KODE}`, `/data-induk/barang/${id}`]) {
      const teks = await (await fetch(`${alamat}${j}`, { headers: { cookie: kueAdmin }, redirect: "manual" })).text();
      pastikan(BENTUK.some((b) => teks.includes(b)), `HTTP ${j} (Admin, pembanding) memuat harga`);
    }
  } finally {
    await db.sesi.deleteMany({ where: { id: { in: sesi } } });
  }
}

async function main() {
  let gagal: unknown = null;
  try {
    const { akunId } = await siapkanData();
    await ujiHalaman();
    await ujiHttp();
    await ujiAksi(akunId);
  } catch (err) {
    gagal = err;
  } finally {
    await bersihkan();
  }
  if (gagal) {
    console.error(gagal instanceof Error ? gagal.message : gagal);
    process.exit(1);
  }
  console.log("\n=== DONE, Gudang tidak menerima harga ===");
  process.exit(0);
}

main();
