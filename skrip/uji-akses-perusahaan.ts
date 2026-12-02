import "dotenv/config";
// Skrip ini memanggil aksi, halaman, dan rute di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import Link from "next/link";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { db } from "../src/lib/db";
import { hashKataSandi } from "../src/lib/kataSandi";
import { bolehAksesPerusahaan, PESAN_DATA_TIDAK_ADA } from "../src/lib/perusahaan";
import { setujuiDokumen, tolakDokumen } from "../src/lib/aksi/persetujuan";
import { hapusDokumen } from "../src/lib/aksi/hapusDokumen";
import { buatFaktur, buatPengiriman, buatPenerimaan, konversiPenawaranKePesanan } from "../src/lib/aksi/penjualan";
import { ubahStatusPenawaran } from "../src/lib/aksi/dokumenPenjualan";
import { hapusDataInduk, ubahDataInduk } from "../src/lib/aksi/dataInduk";
import { ubahTampilanDokumen } from "../src/lib/aksi/dokumenPenjualan";
import { simpanPdfDokumen } from "../src/lib/aksi/pdfPenjualan";
import { ubahPerusahaan } from "../src/lib/aksi/perusahaan";
import { tambahBarisAnggaran } from "../src/lib/aksi/anggaranProyek";
import { aturAksesPerusahaan, aturUlangKataSandi } from "../src/lib/aksi/pengguna";
import { ambilBerkasTerlihat } from "../src/lib/berkas";
import { penggunaSaatIni } from "../src/lib/otentikasi";
import { kirimNotifikasi } from "../src/lib/notifikasi";
import { daftarPerusahaanTerakses } from "../src/lib/perusahaan";
import HalamanRekonsiliasiKasBank from "../src/app/(aplikasi)/rekonsiliasi/kas-bank/page";
import HalamanTutupBuku from "../src/app/(aplikasi)/buku-besar/tutup-buku/page";
import { GET as unduhBerkas } from "../src/app/api/berkas/[id]/route";
import HalamanFakturPenjualanBaru from "../src/app/(aplikasi)/penjualan/faktur/baru/page";
import HalamanUbahPengguna from "../src/app/(aplikasi)/pengaturan/pengguna/[id]/page";
import FormulirAksi from "../src/komponen/FormulirAksi";
import HalamanCari from "../src/app/(aplikasi)/cari/page";
import HalamanDetailPenawaran from "../src/app/(aplikasi)/penjualan/penawaran/[id]/page";
import HalamanDetailPesanan from "../src/app/(aplikasi)/penjualan/pesanan/[id]/page";
import HalamanDetailFaktur from "../src/app/(aplikasi)/penjualan/faktur/[id]/page";
import HalamanRingkasanProyek from "../src/app/(aplikasi)/proyek/[id]/page";
import HalamanUbahDataInduk from "../src/app/(aplikasi)/data-induk/[entitas]/[id]/page";
import { GET as cetakDokumen } from "../src/app/cetak/[jenis]/[id]/route";
import { formulir, harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";

/*
 * Uji regresi pembatasan akses perusahaan (temuan tinjau T1 no. 1). Pengguna sungguhan "ujiap-bonanova" hanya punya
 * AksesPerusahaan bonanova. Ia tidak boleh membaca dokumen DPRO (perusahaan utama) lewat halaman detail, rute cetak,
 * atau pencarian, dan tidak boleh mengubahnya lewat aksi (setujui, tolak, hapus, konversi, ubah status, dokumen turunan,
 * ubah data induk). Penolakan harus tampil sama dengan data yang tidak ada: notFound di halaman, 404 di rute, dan pesan
 * "tidak ditemukan" di aksi. Untuk dokumen Bonanova semuanya tetap bisa. Sebagai kontrol, pengguna skrip (akses semua)
 * tetap bisa membuka dokumen DPRO yang sama, jadi penolakan di atas memang karena akses, bukan karena data rusak.
 * Data uji berawalan UJIAP dibuat langsung di basis data, lalu dihapus di awal dan akhir.
 */

const AWALAN = "UJIAP";
const NAMA_PENGGUNA = "ujiap-bonanova";

type Halaman = (props: { params: Promise<Record<string, string>>; searchParams: Promise<Record<string, string>> }) => Promise<unknown>;

/** Halaman harus memanggil notFound() (digest NEXT_HTTP_ERROR_FALLBACK;404). */
async function harus404(label: string, fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (err) {
    const digest = String((err as { digest?: string })?.digest ?? "");
    pastikan(digest === "NEXT_HTTP_ERROR_FALLBACK;404", `${label}: notFound (${digest || (err as Error)?.message})`);
    return;
  }
  console.error(`[FAIL] ${label}: halaman tampil, seharusnya notFound`);
  process.exit(1);
}

/** Halaman harus tampil tanpa notFound, redirect, atau galat lain. */
async function harusTampil(label: string, fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (err) {
    const digest = String((err as { digest?: string })?.digest ?? "");
    console.error(`[FAIL] ${label}: ${digest || (err as Error)?.message}`);
    process.exit(1);
  }
  console.log(`[ok] ${label}: tampil`);
}

const buka = (Halaman: Halaman, params: Record<string, string>) => () => Halaman({ params: Promise.resolve(params), searchParams: Promise.resolve({}) });

/** Teks dan tautan halaman /cari: komponen server dijalankan rekursif; Link dan FormulirAksi (klien) hanya dibaca anaknya. */
async function cari(q: string): Promise<{ teks: string; href: string[] }> {
  const teks: string[] = [];
  const href: string[] = [];
  const jalan = async (n: ReactNode | Promise<ReactNode>): Promise<void> => {
    const v = await n;
    if (v === null || v === undefined || typeof v === "boolean") return;
    if (typeof v === "string" || typeof v === "number") return void teks.push(String(v));
    if (Array.isArray(v)) {
      for (const x of v) await jalan(x);
      return;
    }
    if (!isValidElement(v)) return;
    const el = v as ReactElement<Record<string, unknown>>;
    if (el.type === Link) href.push(String(el.props.href));
    if (el.type === Link || el.type === FormulirAksi) return jalan(el.props.children as ReactNode);
    if (typeof el.type === "function") return jalan((el.type as (p: unknown) => ReactNode | Promise<ReactNode>)(el.props));
    return jalan(el.props.children as ReactNode);
  };
  await jalan(await HalamanCari({ searchParams: Promise.resolve({ q }) }));
  return { teks: teks.join(" "), href };
}

/** Semua teks di pohon elemen hasil halaman, termasuk props komponen klien, tanpa menjalankan komponen anak. */
function teksPohon(node: unknown, lihat = new Set<unknown>()): string {
  if (node === null || node === undefined || typeof node === "function" || typeof node === "symbol") return "";
  if (typeof node !== "object") return String(node);
  if (lihat.has(node)) return "";
  lihat.add(node);
  if (node instanceof Date) return node.toISOString();
  if (isValidElement(node)) return teksPohon((node as ReactElement).props, lihat);
  return Object.values(node as Record<string, unknown>).map((v) => teksPohon(v, lihat)).join(" ");
}

async function statusCetak(jenis: string, id: string): Promise<number> {
  const jawab = await cetakDokumen(new Request(`http://localhost/cetak/${jenis}/${id}`), { params: Promise.resolve({ jenis, id }) });
  return jawab.status;
}

async function bersihkan() {
  await db.barisPenawaranPenjualan.deleteMany({ where: { penawaran: { nomor: { startsWith: AWALAN } } } });
  await db.penawaranPenjualan.deleteMany({ where: { nomor: { startsWith: AWALAN } } });
  await db.dokumenKas.deleteMany({ where: { nomor: { startsWith: AWALAN } } });
  await db.proyek.deleteMany({ where: { kode: { startsWith: AWALAN } } });
  await db.berkas.deleteMany({ where: { namaBerkas: { startsWith: AWALAN } } });
  await db.notifikasi.deleteMany({ where: { judul: { startsWith: AWALAN } } });
  await db.logAktivitas.deleteMany({ where: { OR: [{ nomor: { startsWith: AWALAN } }, { penggunaNama: "Uji Akses Bonanova" }] } });
  await db.pengguna.deleteMany({ where: { namaPengguna: { in: [NAMA_PENGGUNA, `${NAMA_PENGGUNA}-2`] } } });
}

async function main() {
  await bersihkan();
  const sebelumnya = { UJI_PERUSAHAAN: process.env.UJI_PERUSAHAAN };
  try {
    // ---------- data ----------
    const pengguna = await db.pengguna.create({
      data: {
        namaPengguna: NAMA_PENGGUNA,
        nama: "Uji Akses Bonanova",
        kataSandiHash: await hashKataSandi("UjiAkses123"),
        peran: "PEMILIK",
        aksesPerusahaan: { create: [{ perusahaanId: "bonanova" }] },
      },
    });
    const sasaran = await db.pengguna.create({
      data: { namaPengguna: `${NAMA_PENGGUNA}-2`, nama: "Uji Akses Bonanova 2", kataSandiHash: pengguna.kataSandiHash, peran: "ADMIN", aksesPerusahaan: { create: [{ perusahaanId: "bonanova" }] } },
    });
    const [pelanggan, akunKas, akunLawan] = await Promise.all([
      db.pelanggan.findFirstOrThrow({ select: { id: true } }),
      db.akun.findFirstOrThrow({ where: { kode: "1-1100" }, select: { id: true } }),
      db.akun.findFirstOrThrow({ where: { kode: "4-1100" }, select: { id: true } }),
    ]);
    // dokumen DPRO dari seed (semua data seed milik utama)
    const [fakturDpro, pesananDpro, penawaranDpro, proyekDpro] = await Promise.all([
      db.fakturPenjualan.findFirstOrThrow({ where: { perusahaanId: "utama" }, select: { id: true, nomor: true } }),
      db.pesananPenjualan.findFirstOrThrow({ where: { perusahaanId: "utama" }, select: { id: true, nomor: true } }),
      db.penawaranPenjualan.findFirstOrThrow({ where: { perusahaanId: "utama", status: { not: "DIKONVERSI" } }, select: { id: true, nomor: true, statusKomersial: true } }),
      db.proyek.findFirstOrThrow({ where: { perusahaanId: "utama" }, select: { id: true, kode: true, nama: true, status: true } }),
    ]);
    const kas = (nomor: string, perusahaanId: string) =>
      db.dokumenKas.create({
        data: { nomor, jenis: "MASUK", akunKasId: akunKas.id, akunLawanId: akunLawan.id, jumlah: 125000, dibuatOleh: "Skrip Uji", perusahaanId, statusPersetujuan: "MENUNGGU" },
        select: { id: true, nomor: true },
      });
    const kasDpro = await kas(`${AWALAN}-KM-DPRO`, "utama");
    const kasBonanova = await kas(`${AWALAN}-KM-BNV`, "bonanova");
    const penawaranBonanova = await db.penawaranPenjualan.create({ data: { nomor: `${AWALAN}-PNW-BNV`, pelangganId: pelanggan.id, perusahaanId: "bonanova" }, select: { id: true, nomor: true } });
    const berkasBaru = (perusahaanId: string) =>
      db.berkas.create({ data: { namaBerkas: `${AWALAN}-${perusahaanId}.pdf`, tipeMime: "application/pdf", ukuran: 10, sha256: "0".repeat(64), diunggahOlehNama: "Skrip Uji", perusahaanId }, select: { id: true } });
    const [berkasDpro, berkasBonanova] = [await berkasBaru("utama"), await berkasBaru("bonanova")];
    // jurnal DPRO di akun kas/bank bersama (dari seed), untuk uji penyamaran rekonsiliasi
    const barisKasDpro = await db.barisJurnal.findFirstOrThrow({ where: { akun: { kasBank: true, perusahaanId: null }, jurnal: { perusahaanId: "utama" } }, select: { akunId: true, jurnal: { select: { nomor: true, tanggal: true } } }, orderBy: { jurnal: { tanggal: "desc" } } });
    const tanggalKasDpro = barisKasDpro.jurnal.tanggal.toISOString().slice(0, 10);
    const proyekBonanova = await db.proyek.create({ data: { kode: `${AWALAN}-PRJ-BNV`, nama: "Proyek Uji Bonanova", perusahaanId: "bonanova" }, select: { id: true, kode: true, nama: true } });

    // ---------- helper pusat ----------
    pastikan(await bolehAksesPerusahaan("bonanova", { id: pengguna.id }), "helper: bonanova boleh");
    pastikan(!(await bolehAksesPerusahaan("utama", { id: pengguna.id })), "helper: utama ditolak");
    pastikan(await bolehAksesPerusahaan(null, { id: pengguna.id }), "helper: data bersama (tanpa pemilik) boleh");
    pastikan(await bolehAksesPerusahaan("utama", { id: "skrip-uji" }), "helper: pengguna skrip boleh semua");
    const owner = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: "owner" }, select: { id: true } });
    pastikan((await db.aksesPerusahaan.count({ where: { penggunaId: owner.id } })) === 0 && (await bolehAksesPerusahaan("utama", owner)), "helper: pengguna tanpa baris akses boleh semua (perilaku lama)");

    process.env.UJI_PERUSAHAAN = "bonanova";

    // ---------- membaca lewat URL ----------
    await sebagai(NAMA_PENGGUNA, async () => {
      await harus404("detail faktur DPRO", buka(HalamanDetailFaktur as unknown as Halaman, { id: fakturDpro.id }));
      await harus404("detail pesanan DPRO", buka(HalamanDetailPesanan as unknown as Halaman, { id: pesananDpro.id }));
      await harus404("detail penawaran DPRO", buka(HalamanDetailPenawaran as unknown as Halaman, { id: penawaranDpro.id }));
      await harus404("ringkasan proyek DPRO", buka(HalamanRingkasanProyek as unknown as Halaman, { id: proyekDpro.id }));
      await harus404("ubah data induk proyek DPRO", buka(HalamanUbahDataInduk as unknown as Halaman, { entitas: "proyek", id: proyekDpro.id }));
      await harus404("detail penawaran yang tidak ada (pembanding)", buka(HalamanDetailPenawaran as unknown as Halaman, { id: "tidak-ada" }));
      await harusTampil("detail penawaran Bonanova", buka(HalamanDetailPenawaran as unknown as Halaman, { id: penawaranBonanova.id }));
      await harusTampil("ringkasan proyek Bonanova", buka(HalamanRingkasanProyek as unknown as Halaman, { id: proyekBonanova.id }));
      await harusTampil("ubah data induk proyek Bonanova", buka(HalamanUbahDataInduk as unknown as Halaman, { entitas: "proyek", id: proyekBonanova.id }));
      pastikan((await statusCetak("faktur", fakturDpro.id)) === 404, "cetak faktur DPRO: 404");
      pastikan((await statusCetak("penawaran", penawaranDpro.id)) === 404, "cetak penawaran DPRO: 404");
      const baru = teksPohon(await HalamanFakturPenjualanBaru({ searchParams: Promise.resolve({ pesananId: pesananDpro.id }) }));
      pastikan(!baru.includes(pesananDpro.nomor) && !baru.includes(pesananDpro.id), "faktur baru ?pesananId=DPRO tidak memuat pesanan DPRO");
      const saya = (await penggunaSaatIni())!;
      pastikan((await ambilBerkasTerlihat(db, saya, berkasDpro.id)) === null, "berkas DPRO tidak terlihat");
      pastikan((await ambilBerkasTerlihat(db, saya, berkasBonanova.id)) !== null, "berkas Bonanova terlihat");
      const unduh = await unduhBerkas(new Request(`http://localhost/api/berkas/${berkasDpro.id}`), { params: Promise.resolve({ id: berkasDpro.id }) });
      pastikan(unduh.status === 404, `unduh berkas DPRO lewat API: 404 (${unduh.status})`);
      await harus404("halaman pengguna berakses semua (owner)", buka(HalamanUbahPengguna as unknown as Halaman, { id: owner.id }));

      // ---------- kebocoran tahap 2 (keputusan user no. 5, temuan tinjau T2 no. 2, 7, 11) ----------
      pastikan((await daftarPerusahaanTerakses()).map((x) => x.id).join() === "bonanova", "pilihan perusahaan halaman baru hanya Bonanova");
      const rekon = teksPohon(await HalamanRekonsiliasiKasBank({ searchParams: Promise.resolve({ akun: barisKasDpro.akunId, dari: tanggalKasDpro, sampai: tanggalKasDpro }) }));
      pastikan(rekon.includes("Jurnal perusahaan lain") && !rekon.includes(barisKasDpro.jurnal.nomor), `rekonsiliasi akun bersama: jurnal DPRO ${barisKasDpro.jurnal.nomor} disamarkan`);
      const tutup = teksPohon(await HalamanTutupBuku({ searchParams: Promise.resolve({ tahun: tanggalKasDpro.slice(0, 4) }) }));
      pastikan(!tutup.includes("D'Production Event Organizer"), "tutup buku tidak memuat laba DPRO");
    });
    process.env.UJI_PERUSAHAAN = "utama";
    const rekonSemua = teksPohon(await HalamanRekonsiliasiKasBank({ searchParams: Promise.resolve({ akun: barisKasDpro.akunId, dari: tanggalKasDpro, sampai: tanggalKasDpro }) }));
    pastikan(rekonSemua.includes(barisKasDpro.jurnal.nomor), "kontrol: skrip (akses semua) melihat nomor jurnal DPRO di rekonsiliasi");
    const tutupSemua = teksPohon(await HalamanTutupBuku({ searchParams: Promise.resolve({ tahun: tanggalKasDpro.slice(0, 4) }) }));
    pastikan(tutupSemua.includes("D'Production Event Organizer"), "kontrol: skrip (akses semua) melihat DPRO di tutup buku");
    // notifikasi disaring per akses penerima
    await kirimNotifikasi(db, { penggunaIds: [pengguna.id, owner.id], judul: `${AWALAN} notif DPRO`, jenis: "PERSETUJUAN", perusahaanId: "utama" });
    await kirimNotifikasi(db, { penggunaIds: [pengguna.id, owner.id], judul: `${AWALAN} notif Bonanova`, jenis: "PERSETUJUAN", perusahaanId: "bonanova" });
    const notif = await db.notifikasi.findMany({ where: { judul: { startsWith: AWALAN } }, select: { penggunaId: true, judul: true } });
    pastikan(!notif.some((n) => n.penggunaId === pengguna.id && n.judul.includes("DPRO")), "notifikasi DPRO tidak sampai ke pengguna berakses Bonanova");
    pastikan(notif.some((n) => n.penggunaId === owner.id && n.judul.includes("DPRO")), "notifikasi DPRO sampai ke owner (akses semua)");
    pastikan(notif.some((n) => n.penggunaId === pengguna.id && n.judul.includes("Bonanova")), "notifikasi Bonanova sampai ke pengguna berakses Bonanova");
    pastikan(teksPohon(await HalamanFakturPenjualanBaru({ searchParams: Promise.resolve({ pesananId: pesananDpro.id }) })).includes(pesananDpro.nomor), "kontrol: skrip (akses semua) mendapat pesanan DPRO di faktur baru");
    await harusTampil("kontrol: skrip (akses semua) membuka detail faktur DPRO", buka(HalamanDetailFaktur as unknown as Halaman, { id: fakturDpro.id }));
    pastikan((await statusCetak("faktur", fakturDpro.id)) !== 404, "kontrol: skrip (akses semua) mencetak faktur DPRO");
    process.env.UJI_PERUSAHAAN = "bonanova";

    // ---------- pencarian ----------
    await sebagai(NAMA_PENGGUNA, async () => {
      pastikan(!(await cari(fakturDpro.nomor)).href.includes(`/penjualan/faktur/${fakturDpro.id}`), `cari: faktur DPRO ${fakturDpro.nomor} tidak tampil`);
      pastikan(!(await cari(penawaranDpro.nomor)).href.includes(`/penjualan/penawaran/${penawaranDpro.id}`), `cari: penawaran DPRO ${penawaranDpro.nomor} tidak tampil`);
      pastikan(!(await cari(pesananDpro.nomor)).teks.includes("Pesanan Penjualan"), `cari: pesanan DPRO ${pesananDpro.nomor} tidak tampil`);
      pastikan(!(await cari(proyekDpro.kode)).teks.includes(proyekDpro.nama), "cari: proyek DPRO tidak tampil");
      pastikan((await cari(AWALAN)).href.includes(`/penjualan/penawaran/${penawaranBonanova.id}`), "cari: penawaran Bonanova tampil");
      pastikan((await cari(proyekBonanova.kode)).teks.includes(proyekBonanova.nama), "cari: proyek Bonanova tampil");
      pastikan(!(await cari("Production Event")).teks.includes("D'Production Event Organizer"), "cari: kelompok Perusahaan tidak menawarkan DPRO");
    });
    process.env.UJI_PERUSAHAAN = "semua";
    pastikan((await cari(fakturDpro.nomor)).href.includes(`/penjualan/faktur/${fakturDpro.id}`), "kontrol: skrip (akses semua) menemukan faktur DPRO");
    pastikan((await cari("Production Event")).teks.includes("D'Production Event Organizer"), "kontrol: skrip (akses semua) mendapat DPRO di kelompok Perusahaan");
    process.env.UJI_PERUSAHAAN = "bonanova";

    // ---------- menulis lewat aksi ----------
    await sebagai(NAMA_PENGGUNA, async () => {
      await harusDitolak("setujui kas DPRO", () => setujuiDokumen("dokumenKas", kasDpro.id), "tidak ditemukan");
      await harusDitolak("tolak kas DPRO", () => tolakDokumen("dokumenKas", kasDpro.id, "uji akses"), "tidak ditemukan");
      await harusDitolak("hapus penawaran DPRO", () => hapusDokumen("penawaran", penawaranDpro.id), PESAN_DATA_TIDAK_ADA);
      await harusDitolak("hapus faktur DPRO", () => hapusDokumen("faktur", fakturDpro.id), PESAN_DATA_TIDAK_ADA);
      await harusDitolak("konversi penawaran DPRO", () => konversiPenawaranKePesanan(penawaranDpro.id), PESAN_DATA_TIDAK_ADA);
      await harusDitolak("ubah status penawaran DPRO", () => ubahStatusPenawaran(penawaranDpro.id, formulir({ statusKomersial: "TERKIRIM" })), "tidak ditemukan");
      await harusDitolak("surat jalan dari pesanan DPRO", () => buatPengiriman(formulir({ pesananId: pesananDpro.id, gudangId: "x", baris: [{ barisPesananId: "x", barangId: "x", jumlah: 1 }] })), PESAN_DATA_TIDAK_ADA);
      await harusDitolak("faktur dari pesanan DPRO", () => buatFaktur(formulir({ pesananId: pesananDpro.id, baris: [{ barisPesananId: "x", jumlah: 1 }] })), PESAN_DATA_TIDAK_ADA);
      await harusDitolak("penerimaan untuk faktur DPRO", () => buatPenerimaan(formulir({ fakturId: fakturDpro.id, akunId: akunKas.id, jumlah: 1000 })), PESAN_DATA_TIDAK_ADA);
      await harusDitolak("hapus data induk proyek DPRO", () => hapusDataInduk("proyek", proyekDpro.id), PESAN_DATA_TIDAK_ADA);
      await harusDitolak("ubah tampilan cetak faktur DPRO", () => ubahTampilanDokumen("faktur", fakturDpro.id, formulir({})), "tidak ditemukan");
      await harusDitolak("simpan PDF faktur DPRO", () => simpanPdfDokumen("faktur", fakturDpro.id, formulir({})), "tidak ditemukan");
      await harusDitolak("ubah identitas perusahaan DPRO", () => ubahPerusahaan("utama", formulir({ kode: "DPRO", nama: "Diambil alih" })), "Perusahaan tidak ditemukan");
      await harusDitolak("tambah baris anggaran proyek DPRO", () => tambahBarisAnggaran(proyekDpro.id, formulir({ deskripsi: "uji", rencana: 1000, kategoriId: "x" })), "tidak ditemukan");
      await harusDitolak("atur ulang kata sandi owner (akses semua)", () => aturUlangKataSandi(owner.id, formulir({ kataSandiBaru: "AmbilAlih123" })), "Pengguna tidak ditemukan");
      await harusDitolak("beri akses DPRO ke pengguna Bonanova lain", () => {
        const fd = new FormData();
        fd.append("perusahaanId", "bonanova");
        fd.append("perusahaanId", "utama");
        return aturAksesPerusahaan(sasaran.id, fd);
      }, "Perusahaan tidak ditemukan");
      await harusDitolak(
        "ubah data induk proyek DPRO (pindah ke Bonanova)",
        () => ubahDataInduk("proyek", proyekDpro.id, formulir({ kode: proyekDpro.kode, nama: proyekDpro.nama, status: proyekDpro.status, perusahaanId: "bonanova" })),
        "tidak ditemukan",
      );
    });
    // tidak ada yang berubah di data DPRO
    const [kasDproSesudah, penawaranDproSesudah, fakturDproAda, proyekDproSesudah] = await Promise.all([
      db.dokumenKas.findUniqueOrThrow({ where: { id: kasDpro.id }, select: { statusPersetujuan: true } }),
      db.penawaranPenjualan.findUnique({ where: { id: penawaranDpro.id }, select: { status: true, statusKomersial: true } }),
      db.fakturPenjualan.count({ where: { id: fakturDpro.id } }),
      db.proyek.findUniqueOrThrow({ where: { id: proyekDpro.id }, select: { perusahaanId: true } }),
    ]);
    pastikan(kasDproSesudah.statusPersetujuan === "MENUNGGU", "kas DPRO tetap MENUNGGU");
    pastikan(penawaranDproSesudah?.status !== "DIKONVERSI" && penawaranDproSesudah?.statusKomersial === penawaranDpro.statusKomersial, "penawaran DPRO tetap ada, tidak dikonversi, status komersial tetap");
    pastikan(fakturDproAda === 1, "faktur DPRO tetap ada");
    pastikan(proyekDproSesudah.perusahaanId === "utama", "proyek DPRO tetap milik utama");
    const perusahaanDpro = await db.perusahaan.findUniqueOrThrow({ where: { id: "utama" }, select: { nama: true } });
    pastikan(perusahaanDpro.nama === "D'Production Event Organizer", "identitas DPRO tidak berubah");

    // dokumen Bonanova tetap bisa diubah pengguna yang sama
    await sebagai(NAMA_PENGGUNA, async () => {
      await jalankan("tolak kas Bonanova", () => tolakDokumen("dokumenKas", kasBonanova.id, "uji akses"));
      await jalankan("ubah status penawaran Bonanova", () => ubahStatusPenawaran(penawaranBonanova.id, formulir({ statusKomersial: "TERKIRIM" })));
      await jalankan("ubah data induk proyek Bonanova", () => ubahDataInduk("proyek", proyekBonanova.id, formulir({ kode: proyekBonanova.kode, nama: "Proyek Uji Bonanova diubah", status: "BERJALAN", perusahaanId: "bonanova" })));
      await jalankan("hapus penawaran Bonanova", () => hapusDokumen("penawaran", penawaranBonanova.id));
    });
    const [kasBnvSesudah, pnwBnv, prjBnv] = await Promise.all([
      db.dokumenKas.findUniqueOrThrow({ where: { id: kasBonanova.id }, select: { statusPersetujuan: true } }),
      db.penawaranPenjualan.count({ where: { id: penawaranBonanova.id } }),
      db.proyek.findUniqueOrThrow({ where: { id: proyekBonanova.id }, select: { nama: true } }),
    ]);
    pastikan(kasBnvSesudah.statusPersetujuan === "DITOLAK", "kas Bonanova DITOLAK");
    pastikan(pnwBnv === 0, "penawaran Bonanova terhapus");
    pastikan(prjBnv.nama === "Proyek Uji Bonanova diubah", "proyek Bonanova diubah");
  } finally {
    if (sebelumnya.UJI_PERUSAHAAN === undefined) delete process.env.UJI_PERUSAHAAN;
    else process.env.UJI_PERUSAHAAN = sebelumnya.UJI_PERUSAHAAN;
    await bersihkan();
  }
  console.log("\nSemua uji akses perusahaan lulus.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
