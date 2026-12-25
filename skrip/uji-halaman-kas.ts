import "dotenv/config";
process.env.UJI_TANPA_SESI = "1";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { db } from "../src/lib/db";
import { buatKasKeluar, buatKasKeluarFormulir, buatKasMasuk, buatKasMasukFormulir } from "../src/lib/aksi/jurnal";
import { PERINGATAN_PENDAPATAN_TANPA_FAKTUR, PERINGATAN_TANPA_EVENT } from "../src/lib/verifikasi";
import FormulirAksi from "../src/komponen/FormulirAksi";
import TombolHapusDokumen from "../src/komponen/TombolHapusDokumen";
import DaftarDokumenKasDraf from "../src/komponen/kas-bank/DaftarDokumenKasDraf";
import RincianProyekKas from "../src/komponen/kas-bank/RincianProyekKas";
import KontrolDaftar from "../src/komponen/ui/KontrolDaftar";
import HalamanKasMasuk from "../src/app/(aplikasi)/kas-bank/masuk/page";
import HalamanKasKeluar from "../src/app/(aplikasi)/kas-bank/keluar/page";
import { aturPersetujuan, formulir, jalankan, pastikan } from "./bantuan";

const PREFIKS = "UJIHK";

type Elemen = ReactElement<Record<string, unknown>>;
type Halaman = (p: { searchParams: Promise<Record<string, string | string[] | undefined>> }) => Promise<ReactNode>;

const TANPA_DIBUKA: unknown[] = [FormulirAksi, TombolHapusDokumen, DaftarDokumenKasDraf, RincianProyekKas, KontrolDaftar];

async function kumpulkan(node: ReactNode | Promise<ReactNode>, hasil: Elemen[]): Promise<string> {
  const v = await node;
  if (v === null || v === undefined || typeof v === "boolean") return "";
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (Array.isArray(v)) {
    let teks = "";
    for (const x of v) teks += await kumpulkan(x, hasil);
    return teks;
  }
  if (!isValidElement(v)) return "";
  const el = v as Elemen;
  hasil.push(el);
  if (typeof el.type === "function" && !TANPA_DIBUKA.includes(el.type)) {
    return kumpulkan((el.type as (p: unknown) => ReactNode | Promise<ReactNode>)(el.props), hasil);
  }
  return kumpulkan(el.props.children as ReactNode, hasil);
}

const teksDari = (node: unknown) => kumpulkan(node as ReactNode, []);

async function muat(halaman: Halaman, cari: string) {
  const elemen: Elemen[] = [];
  const teks = await kumpulkan(halaman({ searchParams: Promise.resolve({ q: cari }) }), elemen);
  const satu = (tipe: unknown) => elemen.filter((e) => e.type === tipe);
  const kepala = await Promise.all(satu("th").map((e) => teksDari(e.props.children)));
  const baris: string[][] = [];
  for (const tr of satu("tr")) {
    const sel: Elemen[] = [];
    await kumpulkan(tr.props.children as ReactNode, sel);
    const td = sel.filter((e) => e.type === "td");
    if (td.length > 1) baris.push(await Promise.all(td.map((e) => teksDari(e.props.children))));
  }
  return { teks, kepala, baris, satu };
}

async function denganPeran<T>(peran: string, fn: () => Promise<T>): Promise<T> {
  const lama = process.env.UJI_PERAN;
  process.env.UJI_PERAN = peran;
  try {
    return await fn();
  } finally {
    if (lama === undefined) delete process.env.UJI_PERAN;
    else process.env.UJI_PERAN = lama;
  }
}

async function bersihkan() {
  const jurnal = await db.jurnal.findMany({ where: { keterangan: { startsWith: PREFIKS } }, select: { id: true } });
  const id = jurnal.map((j) => j.id);
  await db.barisJurnal.deleteMany({ where: { jurnalId: { in: id } } });
  await db.jurnal.deleteMany({ where: { id: { in: id } } });
  await db.akun.deleteMany({ where: { kode: { startsWith: PREFIKS } } });
}

async function periksa() {
  const kas = await db.akun.create({ data: { kode: `${PREFIKS}-1`, nama: `${PREFIKS} Kas`, jenis: "ASET", kasBank: true } });
  const lawan = await db.akun.create({ data: { kode: `${PREFIKS}-2`, nama: `${PREFIKS} Lawan`, jenis: "MODAL" } });
  const isian = { akunKasId: kas.id, akunLawanId: lawan.id };
  await jalankan("kas masuk", () => buatKasMasuk(formulir({ ...isian, jumlah: 125000, keterangan: `${PREFIKS} masuk` })));
  await jalankan("kas keluar", () => buatKasKeluar(formulir({ ...isian, jumlah: 75000, keterangan: `${PREFIKS} keluar` })));

  const kasus = [
    { nama: "Kas Masuk", halaman: HalamanKasMasuk as Halaman, jenis: "MASUK", aksi: buatKasMasukFormulir, awalan: "KM", label: "Akun Kas/Bank Penerima *", kolom: "Dari Akun", jumlah: "125.000", rincian: 0, judul: "Periksa kas masuk", peringatan: [PERINGATAN_PENDAPATAN_TANPA_FAKTUR, PERINGATAN_TANPA_EVENT] },
    { nama: "Kas Keluar", halaman: HalamanKasKeluar as Halaman, jenis: "KELUAR", aksi: buatKasKeluarFormulir, awalan: "KK", label: "Akun Kas/Bank Sumber *", kolom: "Ke Akun", jumlah: "75.000", rincian: 1, judul: "Periksa kas keluar", peringatan: [PERINGATAN_TANPA_EVENT] },
  ];
  for (const k of kasus) {
    const h = await muat(k.halaman, PREFIKS);
    const akhir = h.kepala.slice(-5);
    pastikan(JSON.stringify(akhir) === JSON.stringify(["Tanggal", "Akun Kas/Bank", k.kolom, "Jumlah", ""]), `${k.nama}: urutan kolom (${akhir.join(" | ")})`);
    pastikan(h.baris.length === 1, `${k.nama}: hanya jurnal jenisnya sendiri yang tampil (${h.baris.length})`);
    const sel = h.baris[0];
    pastikan(sel[0].includes(k.awalan), `${k.nama}: nomor berawalan ${k.awalan} (${sel[0]})`);
    pastikan(JSON.stringify(sel.slice(-4, -1)) === JSON.stringify([kas.nama, lawan.nama, k.jumlah]), `${k.nama}: akun kas, akun lawan, dan jumlah di kolomnya (${sel.slice(-4, -1).join(" | ")})`);
    const f = h.satu(FormulirAksi)[0]?.props;
    const verifikasi = f?.verifikasi as { judul: string; peringatan: string[] } | undefined;
    pastikan(f?.aksi === k.aksi, `${k.nama}: formulir memanggil aksinya sendiri`);
    pastikan(verifikasi?.judul === k.judul && JSON.stringify(verifikasi.peringatan) === JSON.stringify(k.peringatan), `${k.nama}: judul dan peringatan pemeriksaan`);
    pastikan(h.teks.includes(k.label), `${k.nama}: label akun kas`);
    pastikan(h.satu(RincianProyekKas).length === k.rincian, `${k.nama}: pembagian ke beberapa proyek ${k.rincian ? "ada" : "tidak ada"}`);
    pastikan(h.satu(DaftarDokumenKasDraf)[0]?.props.jenis === k.jenis, `${k.nama}: daftar draf jenis ${k.jenis}`);
    pastikan(String(h.satu(KontrolDaftar)[0]?.props.placeholder).includes(k.awalan), `${k.nama}: petunjuk pencarian menyebut ${k.awalan}`);
    pastikan(h.satu(TombolHapusDokumen)[0]?.props.boleh === true, `${k.nama}: Pemilik boleh menghapus`);
    const tolak = await denganPeran("KRU", () => muat(k.halaman, PREFIKS)).then(() => "", (err: { digest?: string; message?: string }) => err.digest ?? err.message ?? "");
    pastikan(/^NEXT_/.test(tolak), `${k.nama}: Kru ditolak membuka halaman (${tolak})`);
  }
}

async function main() {
  await bersihkan();
  aturPersetujuan(false);
  try {
    await periksa();
  } finally {
    await bersihkan();
  }
  console.log("=== DONE, halaman kas masuk dan kas keluar lolos ===");
  process.exit(0);
}

main().catch((err) => {
  console.error("TEST SUITE FAILED", err);
  process.exit(1);
});
