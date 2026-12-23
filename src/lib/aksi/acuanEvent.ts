"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/prisma-klien/client";
import { db } from "@/lib/db";
import { pastikanHak, wajibHakAksi } from "@/lib/otentikasi";
import { punyaHak } from "@/lib/hakAkses";
import { catatAktivitas } from "@/lib/log";
import { jalankanFormulir, jalankanFormulirHasil, type StatusFormulir } from "@/lib/statusFormulir";
import { PERUSAHAAN_UTAMA, lingkupPerusahaan, pastikanAksesPerusahaan, pastikanTerakses } from "@/lib/perusahaan";
import { BATAS_UANG_D5, kunciBarisProyek } from "@/lib/keuanganProyek";
import { cariAtauBuatKategori, kunciNama } from "@/lib/kategoriAnggaran";
import { kodeGradeSah } from "@/lib/gradeEvent";
import { kirimNotifikasi, penggunaDenganHak, tanpaSuperadminKecualiKosong } from "@/lib/notifikasi";
import { amankanNotifikasi } from "@/lib/notifikasiPersetujuan";
import { dataAjukan, dataLangsungDisetujui, dataSetujui, dataTolak, idPenggunaTersimpan, type DataTransisi } from "@/lib/persetujuan";
import { hitungResmi, type ButirPotret } from "@/lib/persetujuanAcuan";
import { ambilPengaturanPerusahaan } from "@/lib/pengaturanPerusahaan";
import { FEE_BAWAAN, barisTabel, hitungKaki, susunTabel, terimaTabel, type IsiContohRab, type KirimanTabel, type TabelRancangan } from "@/lib/tabelRab";
import { pencariHarga } from "@/lib/contohRab";
import { D, format, kali } from "@/lib/uang";
import { AWALAN_KUNCI_ACUAN, PANJANG_CATATAN_KEMBALI, dasarHargaSah, gabungKiriman, susunButir, type Butir, type DasarHarga, type IsiAcuan, type KirimanButir, type Skala } from "@/lib/acuanEvent";

/*
 * Aksi rancangan RAB dari acuan event (src/lib/acuanEvent.ts). Menyusun, mengajukan, dan menarik kembali cukup dengan
 * acuan-event.kelola. NET, dasar harga, grade, persetujuan, revisi, dan penerapan ke anggaran proyek menuntut
 * grade-event.kelola (Superadmin dan Pemilik), dan diperiksa di sini, bukan hanya dengan menyembunyikan isian.
 *
 * Status memakai StatusPersetujuan dan kolom yang sama dengan dokumen lain (src/lib/persetujuan.ts):
 *   DRAFT atau DITOLAK (dikembalikan) > MENUNGGU > DISETUJUI > diterapkan, dan revisi mengembalikan DISETUJUI ke DRAFT.
 * Tidak lewat BERKAS dan setujuiDokumen karena dua aturannya berbeda: Pemilik boleh menyetujui rancangannya sendiri tanpa
 * mengajukan, dan tiap transisi menuntut nomor versi supaya yang disetujui persis yang dilihat.
 * Keterangan log dan notifikasi terbaca Admin, jadi tidak memuat NET, dasar harga, grade, margin, atau harga.
 */

const MODUL = "acuan-event" as const;
const JENIS = "Rancangan RAB";
const RUTE = "/proyek/acuan-event";
const TIDAK_ADA = "Rancangan tidak ditemukan (mungkin sudah dihapus).";

function bacaBulat(v: unknown, label: string, min: number, maks: number): number {
  const n = Number(typeof v === "string" ? v.trim() || NaN : v);
  if (!Number.isInteger(n) || n < min || n > maks) throw new Error(`${label} harus bilangan bulat ${min} sampai ${maks.toLocaleString("id-ID")}`);
  return n;
}
function bacaKepala(m: { nama?: unknown; peserta?: unknown; hari?: unknown; titik?: unknown; tanggalAcara?: unknown }): { nama: string; skala: Skala; tanggalAcara: Date | null } {
  const nama = typeof m.nama === "string" ? m.nama.replace(/\u0000/g, "").trim() : "";
  if (!nama) throw new Error("Nama rancangan wajib diisi");
  if ([...nama].length > 120) throw new Error("Nama rancangan maksimal 120 karakter");
  const skala = { peserta: bacaBulat(m.peserta, "Peserta", 1, 1_000_000), hari: bacaBulat(m.hari, "Hari", 1, 60), titik: bacaBulat(m.titik, "Titik", 1, 10_000) };
  const t = typeof m.tanggalAcara === "string" ? m.tanggalAcara.trim() : "";
  const tanggalAcara = t ? new Date(`${t}T00:00:00Z`) : null;
  if (tanggalAcara && (!/^20\d\d-\d\d-\d\d$/.test(t) || Number.isNaN(tanggalAcara.getTime()) || tanggalAcara.toISOString().slice(0, 10) !== t)) throw new Error("Tanggal hari H tidak sah");
  return { nama, skala, tanggalAcara };
}
const json = (b: Butir[] | TabelRancangan) => b as unknown as Prisma.InputJsonValue;

/**
 * Isian `contoh` menentukan bentuknya: kunci ContohRab atau teks kosong (tabel kosong) menghasilkan rancangan berbentuk
 * tabel. Tanpa isian itu yang dibuat bentuk lama yang diringkas per kebutuhan; formulirnya sudah tidak ada, tetapi
 * jalurnya dipertahankan supaya bentuk lama tetap teruji selama rancangannya masih bisa dibuka.
 */
export async function buatRancangan(fd: FormData) {
  const pengguna = await wajibHakAksi("acuan-event.kelola");
  const { nama, skala, tanggalAcara } = bacaKepala(Object.fromEntries(fd));
  const acuan = await db.acuanEvent.findUnique({ where: { jenis: String(fd.get("jenis") ?? "") } });
  if (!acuan) throw new Error("Pilih jenis event");
  const perusahaanId = (await lingkupPerusahaan()).perusahaanId ?? PERUSAHAAN_UTAMA;
  await pastikanAksesPerusahaan(pengguna, perusahaanId);
  const pilihan = fd.get("contoh");
  let isi: { butir: Prisma.InputJsonValue; tabel?: Prisma.InputJsonValue; feePersen?: number; ppnPersen?: Prisma.Decimal };
  let asal = "";
  if (pilihan === null) isi = { butir: json(susunButir(acuan.isi as unknown as IsiAcuan, skala)) };
  else {
    const kunci = String(pilihan);
    const contoh = kunci ? await db.contohRab.findUnique({ where: { kunci } }) : null;
    if (kunci && contoh?.jenis !== acuan.jenis) throw new Error("Pilih RAB contoh dari jenis event yang sama");
    const { tabel, barang } = susunTabel(contoh && { kunci: contoh.kunci, nama: contoh.nama, skala: { peserta: contoh.peserta, hari: contoh.hari, titik: contoh.titik }, isi: contoh.isi as unknown as IsiContohRab });
    isi = { butir: json(barang), tabel: json(tabel), feePersen: FEE_BAWAAN, ppnPersen: (await ambilPengaturanPerusahaan(db, perusahaanId)).tarifPpnPersen };
    asal = contoh ? ` dari RAB ${contoh.nama}, ${barang.length} barang` : " dari tabel kosong";
  }
  const { id } = await db.$transaction(async (tx) => {
    const r = await tx.rancanganEvent.create({
      data: { nama, jenis: acuan.jenis, ...skala, tanggalAcara, ...isi, perusahaanId, dibuatOlehId: pengguna.id === "skrip-uji" ? null : pengguna.id, dibuatOlehNama: pengguna.nama },
      select: { id: true },
    });
    await catatAktivitas(tx, pengguna, { aksi: "BUAT", jenis: JENIS, nomor: nama, keterangan: `Rancangan ${acuan.nama} dibuat${asal}: ${skala.peserta} peserta, ${skala.hari} hari, ${skala.titik} titik`, modul: MODUL, entitasId: r.id, perusahaanId });
    return r;
  });
  revalidatePath(RUTE);
  redirect(`${RUTE}/${id}`);
}
export async function buatRancanganFormulir(_s: StatusFormulir, fd: FormData) {
  return jalankanFormulir(() => buatRancangan(fd));
}

/** Mengunci baris rancangan, lalu menolak yang tidak terakses dan formulir usang. Status diperiksa pemanggil. */
async function kunciRancangan(tx: Prisma.TransactionClient, id: string, versi: number, pengguna: { id: string }) {
  await tx.$queryRaw`SELECT 1 FROM "RancanganEvent" WHERE "id" = ${id} FOR UPDATE`;
  const r = await pastikanTerakses(await tx.rancanganEvent.findUnique({ where: { id }, include: { acuan: true } }), TIDAK_ADA, pengguna);
  if (r.versi !== versi) throw new Error("Rancangan sudah diubah pengguna lain. Muat ulang halaman lalu ulangi perubahan");
  return r;
}
type Keadaan = { diterapkanPada: Date | null; statusPersetujuan: string };
function pastikanBelumDiterapkan(r: Keadaan) {
  if (r.diterapkanPada) throw new Error("Rancangan ini sudah diterapkan ke anggaran proyek, jadi tidak bisa diubah lagi");
}
/** `pemeriksa` = pemegang grade-event.kelola, yang boleh membetulkan rancangan selagi memeriksa. */
function pastikanBisaDiubah(r: Keadaan, pemeriksa: boolean) {
  pastikanBelumDiterapkan(r);
  if (r.statusPersetujuan === "DISETUJUI") throw new Error("Rancangan ini sudah disetujui. Pemilik perlu membukanya untuk revisi sebelum bisa diubah");
  if (r.statusPersetujuan === "MENUNGGU" && !pemeriksa) throw new Error("Rancangan ini sedang diperiksa Pemilik. Tarik kembali dulu kalau mau mengubahnya");
}
const segarkan = (id: string) => { for (const jalur of [`${RUTE}/${id}`, RUTE, "/persetujuan"]) revalidatePath(jalur); };

export type KirimanRancangan = {
  versi: number; nama: string; peserta: number | string; hari: number | string; titik: number | string; tanggalAcara: string; butir: KirimanButir[];
  dasarHarga?: string; gradeKode?: string;
};

/** Dasar harga dan grade hanya dibaca dari pemegang NET; kiriman peran lain diabaikan. */
function bacaSetelanHarga(k: { dasarHarga?: string; gradeKode?: string }, bolehNet: boolean): { dasarHarga?: DasarHarga; gradeKode?: string | null } {
  if (!bolehNet) return {};
  if (!dasarHargaSah(k.dasarHarga)) throw new Error("Pilih dasar harga");
  if (k.gradeKode && !kodeGradeSah(k.gradeKode)) throw new Error("Grade tidak dikenal");
  return { dasarHarga: k.dasarHarga, gradeKode: k.gradeKode || null };
}

export async function simpanRancangan(id: string, k: KirimanRancangan) {
  const pengguna = await wajibHakAksi("acuan-event.kelola");
  const bolehNet = punyaHak(pengguna, "grade-event.kelola");
  const { nama, skala, tanggalAcara } = bacaKepala(k);
  if (!Array.isArray(k.butir)) throw new Error("Isi rancangan tidak terbaca");
  const harga = bacaSetelanHarga(k, bolehNet);
  await db.$transaction(async (tx) => {
    const r = await kunciRancangan(tx, id, k.versi, pengguna);
    pastikanBisaDiubah(r, bolehNet);
    if (r.tabel) throw new Error("Rancangan ini berbentuk tabel. Muat ulang halaman");
    const isi = r.acuan.isi as unknown as IsiAcuan;
    const skalaBerubah = r.peserta !== skala.peserta || r.hari !== skala.hari || r.titik !== skala.titik;
    const butir = gabungKiriman(r.butir as unknown as Butir[], k.butir, {
      bolehNet,
      ...(skalaBerubah ? { hitunganLama: susunButir(isi, r), hitunganBaru: susunButir(isi, skala) } : {}),
    });
    await tx.rancanganEvent.update({ where: { id }, data: { nama, ...skala, tanggalAcara, ...harga, butir: json(butir), versi: { increment: 1 } } });
    await catatAktivitas(tx, pengguna, { aksi: "UBAH", jenis: JENIS, nomor: nama, keterangan: `Rancangan disimpan: ${butir.filter((b) => b.pilih).length} dari ${butir.length} kebutuhan dipilih`, modul: MODUL, entitasId: id, perusahaanId: r.perusahaanId });
  });
  segarkan(id);
}
export async function simpanRancanganFormulir(id: string, k: KirimanRancangan): Promise<StatusFormulir> {
  return jalankanFormulir(() => simpanRancangan(id, k));
}

export type KirimanTabelRancangan = Omit<KirimanRancangan, "butir"> & KirimanTabel & { feePersen?: number; ppnPersen?: number };

function bacaPersen(v: unknown, label: string): number {
  const n = typeof v === "number" ? Math.round(v * 100) / 100 : NaN;
  if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error(`${label} harus 0 sampai 100 persen`);
  return n;
}

/** Menyimpan rancangan berbentuk tabel, lalu mengembalikan versi barunya. Persentase fee dan PPN hanya dari pemegang NET. */
export async function simpanTabelRancangan(id: string, k: KirimanTabelRancangan): Promise<number> {
  const pengguna = await wajibHakAksi("acuan-event.kelola");
  const bolehNet = punyaHak(pengguna, "grade-event.kelola");
  const { nama, skala, tanggalAcara } = bacaKepala(k);
  const harga = { ...bacaSetelanHarga(k, bolehNet), ...(bolehNet ? { feePersen: bacaPersen(k.feePersen, "Management Fee"), ppnPersen: bacaPersen(k.ppnPersen, "PPN") } : {}) };
  const versi = await db.$transaction(async (tx) => {
    const r = await kunciRancangan(tx, id, k.versi, pengguna);
    pastikanBisaDiubah(r, bolehNet);
    if (!r.tabel) throw new Error("Rancangan ini bukan berbentuk tabel. Muat ulang halaman");
    const { tabel, barang } = terimaTabel(barisTabel(r.butir), r.tabel as unknown as TabelRancangan, k, { bolehNet, cariHarga: await pencariHarga(tx, r.acuan.isi as unknown as IsiAcuan, skala) });
    const baru = await tx.rancanganEvent.update({ where: { id }, data: { nama, ...skala, tanggalAcara, ...harga, tabel: json(tabel), butir: json(barang), versi: { increment: 1 } }, select: { versi: true } });
    await catatAktivitas(tx, pengguna, { aksi: "UBAH", jenis: JENIS, nomor: nama, keterangan: `Rancangan disimpan: ${barang.length} barang di ${tabel.bagian.length} bagian`, modul: MODUL, entitasId: id, perusahaanId: r.perusahaanId });
    return baru.versi;
  });
  segarkan(id);
  return versi;
}
export async function simpanTabelRancanganFormulir(id: string, k: KirimanTabelRancangan) {
  return jalankanFormulirHasil(() => simpanTabelRancangan(id, k));
}

const KOSONGKAN_TRANSISI: DataTransisi = {
  statusPersetujuan: "DRAFT", diajukanOlehId: null, diajukanPada: null, disetujuiOlehId: null, disetujuiPada: null, ditolakOlehId: null, ditolakPada: null, catatanPenolakan: null,
};

/** DRAFT atau DITOLAK menjadi MENUNGGU. Pemilik diberi notifikasi dan rancangannya muncul di halaman Persetujuan. */
export async function ajukanRancangan(id: string, versi: number) {
  const pengguna = await wajibHakAksi("acuan-event.kelola");
  await db.$transaction(async (tx) => {
    const r = await kunciRancangan(tx, id, versi, pengguna);
    pastikanBelumDiterapkan(r);
    if (r.statusPersetujuan !== "DRAFT" && r.statusPersetujuan !== "DITOLAK") throw new Error("Rancangan ini sudah diajukan atau sudah disetujui. Muat ulang halaman");
    if (!(r.butir as unknown as Butir[]).some((b) => b.pilih)) throw new Error("Belum ada kebutuhan yang dipilih");
    await tx.rancanganEvent.update({ where: { id }, data: { ...dataAjukan(pengguna), versi: { increment: 1 } } });
    await catatAktivitas(tx, pengguna, { aksi: "AJUKAN", jenis: JENIS, nomor: r.nama, keterangan: "Diajukan untuk persetujuan Pemilik", modul: MODUL, entitasId: id, perusahaanId: r.perusahaanId });
    await amankanNotifikasi(tx, async () => {
      const calon = (await penggunaDenganHak(tx, "grade-event.kelola")).filter((p) => p.id !== pengguna.id);
      return kirimNotifikasi(tx, { penggunaIds: tanpaSuperadminKecualiKosong(calon).map((p) => p.id), kecuali: pengguna.id, judul: `Persetujuan diminta: ${JENIS} ${r.nama}`, isi: `Diajukan oleh ${pengguna.nama}`, tautan: `${RUTE}/${id}`, jenis: "PERSETUJUAN", perusahaanId: r.perusahaanId });
    });
  });
  segarkan(id);
}
export async function ajukanRancanganFormulir(id: string, versi: number) {
  return jalankanFormulir(() => ajukanRancangan(id, versi));
}

/** MENUNGGU kembali ke DRAFT atas permintaan penyusun. */
export async function tarikRancangan(id: string, versi: number) {
  const pengguna = await wajibHakAksi("acuan-event.kelola");
  await db.$transaction(async (tx) => {
    const r = await kunciRancangan(tx, id, versi, pengguna);
    if (r.statusPersetujuan !== "MENUNGGU") throw new Error("Rancangan ini tidak sedang menunggu persetujuan. Muat ulang halaman");
    await tx.rancanganEvent.update({ where: { id }, data: { ...KOSONGKAN_TRANSISI, versi: { increment: 1 } } });
    await catatAktivitas(tx, pengguna, { aksi: "UBAH", jenis: JENIS, nomor: r.nama, keterangan: "Pengajuan ditarik kembali", modul: MODUL, entitasId: id, perusahaanId: r.perusahaanId });
  });
  segarkan(id);
}
export async function tarikRancanganFormulir(id: string, versi: number) {
  return jalankanFormulir(() => tarikRancangan(id, versi));
}

/** Notifikasi hasil pemeriksaan ke pengaju, atau ke pembuatnya bila disetujui tanpa pernah diajukan. */
async function beritahuHasil(tx: Prisma.TransactionClient, r: { id: string; nama: string; perusahaanId: string; diajukanOlehId: string | null; dibuatOlehId: string | null }, pelaku: { id: string; nama: string }, hasil: string, isi: string) {
  await amankanNotifikasi(tx, () => kirimNotifikasi(tx, { penggunaIds: [r.diajukanOlehId ?? r.dibuatOlehId], kecuali: pelaku.id, judul: `${JENIS} ${r.nama} ${hasil}`, isi, tautan: `${RUTE}/${r.id}`, jenis: "HASIL_PERSETUJUAN", perusahaanId: r.perusahaanId }));
}

/** MENUNGGU menjadi DITOLAK dengan catatan wajib; penyusun membetulkan lalu mengajukan lagi. */
export async function kembalikanRancangan(id: string, versi: number, catatan: string) {
  const pengguna = await wajibHakAksi("acuan-event.kelola");
  pastikanHak(pengguna, "grade-event.kelola");
  const alasan = catatan.replace(/\u0000/g, "").trim();
  if (!alasan) throw new Error("Catatan wajib diisi supaya penyusun tahu apa yang harus dibetulkan");
  if ([...alasan].length > PANJANG_CATATAN_KEMBALI) throw new Error(`Catatan maksimal ${PANJANG_CATATAN_KEMBALI} karakter`);
  await db.$transaction(async (tx) => {
    const r = await kunciRancangan(tx, id, versi, pengguna);
    if (r.statusPersetujuan !== "MENUNGGU") throw new Error("Rancangan ini tidak sedang menunggu persetujuan. Muat ulang halaman");
    await tx.rancanganEvent.update({ where: { id }, data: { ...dataTolak(pengguna, alasan), versi: { increment: 1 } } });
    await catatAktivitas(tx, pengguna, { aksi: "TOLAK", jenis: JENIS, nomor: r.nama, keterangan: `Dikembalikan: ${alasan}`, modul: MODUL, entitasId: id, perusahaanId: r.perusahaanId });
    await beritahuHasil(tx, r, pengguna, "dikembalikan", `Catatan: ${alasan}`);
  });
  segarkan(id);
}
export async function kembalikanRancanganFormulir(id: string, versi: number, _s: StatusFormulir, fd: FormData) {
  return jalankanFormulir(() => kembalikanRancangan(id, versi, String(fd.get("catatan") ?? "")));
}

/**
 * Menyetujui rancangan dan menyimpan potret harga resminya. Boleh dari DRAFT, DITOLAK, atau MENUNGGU, termasuk rancangan
 * yang dibuat penyetujunya sendiri. `totalDilihat` = total harga resmi di layar penyetuju; margin grade diatur di halaman
 * lain dan tidak menaikkan versi rancangan, jadi tanpa pembanding ini harga yang terkunci bisa berbeda dari yang dilihat.
 */
export async function setujuiRancangan(id: string, versi: number, totalDilihat: number) {
  const pengguna = await wajibHakAksi("acuan-event.kelola");
  pastikanHak(pengguna, "grade-event.kelola");
  await db.$transaction(async (tx) => {
    const r = await kunciRancangan(tx, id, versi, pengguna);
    pastikanBelumDiterapkan(r);
    if (r.statusPersetujuan === "DISETUJUI") throw new Error("Rancangan ini sudah disetujui. Muat ulang halaman");
    if (!r.gradeKode) throw new Error("Pilih grade lalu simpan sebelum menyetujui");
    await tx.$queryRaw`SELECT 1 FROM "GradeEvent" WHERE "kode" = ${r.gradeKode} FOR SHARE`;
    const { margin } = await tx.gradeEvent.findUniqueOrThrow({ where: { kode: r.gradeKode }, select: { margin: true } });
    const h = hitungResmi(r.tabel ? barisTabel(r.butir) : (r.butir as unknown as Butir[]), r.dasarHarga as DasarHarga, margin);
    if (h.tanpaHarga.length > 0) {
      const nama = h.tanpaHarga.slice(0, 10).map((b) => b.nama).join(", ") + (h.tanpaHarga.length > 10 ? `, dan ${h.tanpaHarga.length - 10} lagi` : "");
      throw new Error(`Belum ada harga untuk ${nama}. Isi NET atau ${r.tabel ? "hapus barangnya" : "hapus centangnya"} dulu`);
    }
    if (h.butir.length === 0) throw new Error("Belum ada kebutuhan yang dipilih");
    if (h.totalHarga.gt(BATAS_UANG_D5)) throw new Error("Total harga melebihi batas Rp 10 triliun");
    if (!h.totalHarga.eq(D(totalDilihat))) throw new Error("Harga berubah sejak halaman ini dibuka, kemungkinan margin grade baru diganti. Muat ulang halaman lalu periksa lagi");
    const kaki = r.tabel ? hitungKaki(h.totalHarga.toNumber(), Number(r.feePersen), Number(r.ppnPersen)) : null;
    if (kaki && D(kaki.grandTotal).gt(BATAS_UANG_D5)) throw new Error("Grand Total melebihi batas Rp 10 triliun");
    await tx.persetujuanRancangan.create({
      data: {
        rancanganId: id, versi: r.versi, nama: r.nama, peserta: r.peserta, hari: r.hari, titik: r.titik, tanggalAcara: r.tanggalAcara, dasarHarga: r.dasarHarga, gradeKode: r.gradeKode, marginPersen: margin,
        butir: h.butir as unknown as Prisma.InputJsonValue, totalNet: h.totalNet, totalHarga: h.totalHarga,
        ...(kaki ? { tabel: r.tabel as Prisma.InputJsonValue, feePersen: r.feePersen, ppnPersen: r.ppnPersen, totalFee: kaki.fee, totalPpn: kaki.ppn } : {}), disetujuiOlehId: idPenggunaTersimpan(pengguna), disetujuiOlehNama: pengguna.nama,
      },
    });
    const transisi = r.statusPersetujuan === "MENUNGGU" ? dataSetujui(pengguna) : { ...KOSONGKAN_TRANSISI, ...dataLangsungDisetujui(pengguna) };
    await tx.rancanganEvent.update({ where: { id }, data: { ...transisi, versi: { increment: 1 } } });
    await catatAktivitas(tx, pengguna, { aksi: "SETUJUI", jenis: JENIS, nomor: r.nama, keterangan: `Disetujui, harga resmi ${h.butir.length} ${r.tabel ? "barang" : "kebutuhan"} dikunci`, modul: MODUL, entitasId: id, perusahaanId: r.perusahaanId });
    await beritahuHasil(tx, r.statusPersetujuan === "MENUNGGU" ? r : { ...r, diajukanOlehId: null }, pengguna, "disetujui", `Disetujui oleh ${pengguna.nama}`);
  });
  segarkan(id);
}
export async function setujuiRancanganFormulir(id: string, versi: number, totalDilihat: number) {
  return jalankanFormulir(() => setujuiRancangan(id, versi, totalDilihat));
}

/** DISETUJUI kembali ke DRAFT. Potret lamanya tetap tersimpan sebagai riwayat untuk Pemilik. */
export async function revisiRancangan(id: string, versi: number) {
  const pengguna = await wajibHakAksi("acuan-event.kelola");
  pastikanHak(pengguna, "grade-event.kelola");
  await db.$transaction(async (tx) => {
    const r = await kunciRancangan(tx, id, versi, pengguna);
    if (r.diterapkanPada) throw new Error("Rancangan ini sudah diterapkan ke anggaran proyek. Batalkan penerapannya dulu");
    if (r.statusPersetujuan !== "DISETUJUI") throw new Error("Rancangan ini belum disetujui, jadi bisa langsung diubah. Muat ulang halaman");
    await tx.rancanganEvent.update({ where: { id }, data: { ...KOSONGKAN_TRANSISI, versi: { increment: 1 } } });
    await catatAktivitas(tx, pengguna, { aksi: "UBAH", jenis: JENIS, nomor: r.nama, keterangan: "Dibuka untuk revisi, persetujuan sebelumnya gugur", modul: MODUL, entitasId: id, perusahaanId: r.perusahaanId });
  });
  segarkan(id);
}
export async function revisiRancanganFormulir(id: string, versi: number) {
  return jalankanFormulir(() => revisiRancangan(id, versi));
}

/** Qty dan freq ditulis terpisah untuk rancangan berbentuk tabel, supaya terbaca seperti di RAB-nya. */
const volume = (b: ButirPotret) => (b.qty === undefined ? `${b.jumlah.toLocaleString("id-ID")} ${b.satuan}` : `${b.qty.toLocaleString("id-ID")} ${b.satuan} x ${b.freq!.toLocaleString("id-ID")} ${b.satuanFreq}`);

/** Proyek yang boleh menerima rancangan: masih berjalan atau ditunda. */
const STATUS_PENERIMA = ["BERJALAN", "DITUNDA"];

/** Yang ditulis saat penerapan, disimpan di RancanganEvent.penerapan sebagai pembanding pembatalan. */
type BarisTerapan = { deskripsi: string; vendor: string | null; rencana: string; catatan: string; kategoriId: string; kunciSumber: string };
type Penerapan = { proyekId: string; proyekKode: string; baris: BarisTerapan[]; /** null = grade proyek tidak diubah */ grade: { sebelum: string | null; dipasang: string; pada: string } | null };

function segarkanProyek(id: string, proyekId: string | null) {
  segarkan(id);
  if (proyekId) { revalidatePath(`/proyek/${proyekId}/keuangan`); revalidatePath(`/proyek/${proyekId}`); }
  revalidatePath("/proyek/keuangan");
}

/**
 * Tiap butir di potret persetujuan menjadi satu baris anggaran proyek, memakai NET dari potret. Management Fee dan PPN
 * bukan biaya, jadi tidak menjadi baris, dan Proyek.nilaiKontrak tidak diubah: Pemilik mengisinya sendiri di data proyek. Satuan, jumlah, dan harga
 * satuan ditulis di catatan karena CHECK BarisAnggaranProyek_item_check hanya mengizinkan kolomnya untuk baris item
 * Katalog Biaya. Urutan kunci: rancangan, lalu proyek. Rancangan yang sudah diterapkan ditolak, jadi klik ganda tidak
 * menggandakan baris.
 */
export async function terapkanRancangan(id: string, versi: number, proyekId: string, pasangGrade: boolean) {
  const pengguna = await wajibHakAksi("acuan-event.kelola");
  pastikanHak(pengguna, "grade-event.kelola");
  pastikanHak(pengguna, "anggaran-proyek.buat");
  await db.$transaction(async (tx) => {
    const r = await kunciRancangan(tx, id, versi, pengguna);
    pastikanBelumDiterapkan(r);
    if (r.statusPersetujuan !== "DISETUJUI") throw new Error("Rancangan ini belum disetujui, jadi belum bisa diterapkan");
    const potret = await tx.persetujuanRancangan.findFirstOrThrow({ where: { rancanganId: id }, orderBy: { versi: "desc" } });
    await kunciBarisProyek(tx, proyekId);
    const proyek = await pastikanTerakses(await tx.proyek.findUnique({ where: { id: proyekId }, select: { id: true, kode: true, status: true, perusahaanId: true, perusahaan: { select: { nama: true } } } }), "Pilih proyek tujuan", pengguna);
    if (proyek.perusahaanId !== r.perusahaanId) throw new Error(`Proyek ${proyek.kode} milik ${proyek.perusahaan.nama}, berbeda dengan perusahaan rancangan ini`);
    if (!STATUS_PENERIMA.includes(proyek.status)) throw new Error(`Proyek ${proyek.kode} sudah tidak berjalan`);
    const terpilih = potret.butir as unknown as ButirPotret[];
    const kategori = new Map<string, string>();
    for (const [kunci, nama] of [...new Map(terpilih.map((b) => [kunciNama(b.kategori), b.kategori]))].sort(([a], [b]) => (a < b ? -1 : 1))) kategori.set(kunci, (await cariAtauBuatKategori(tx, nama)).id);
    const baris = terpilih.map((b): BarisTerapan => {
      const rencana = kali(b.jumlah, b.netSatuan);
      if (rencana.gt(BATAS_UANG_D5)) throw new Error(`Biaya ${b.nama} melebihi batas Rp 10 triliun`);
      return {
        kategoriId: kategori.get(kunciNama(b.kategori))!, deskripsi: [...b.nama].slice(0, 200).join(""), vendor: b.vendor || null, rencana: rencana.toFixed(2),
        catatan: [b.catatan, ...(b.ukuran ? [`Ukuran ${b.ukuran}`] : []), `Volume ${volume(b)}, NET satuan Rp ${format(b.netSatuan)} (${b.asalNet})`].filter(Boolean).join(" | "), kunciSumber: `${AWALAN_KUNCI_ACUAN}${id}:${b.kunci}`.slice(0, 250),
      };
    });
    await tx.barisAnggaranProyek.createMany({ data: baris.map((b) => ({ ...b, proyekId })) });
    let grade: Penerapan["grade"] = null;
    if (pasangGrade) {
      const pada = new Date();
      const isi = { kode: potret.gradeKode, diubahOlehId: idPenggunaTersimpan(pengguna), diubahOlehNama: pengguna.nama, diubahPada: pada };
      const lama = await tx.gradeProyek.findUnique({ where: { proyekId }, select: { kode: true } });
      if (lama?.kode !== potret.gradeKode) {
        await tx.gradeProyek.upsert({ where: { proyekId }, create: { proyekId, ...isi }, update: isi });
        await catatAktivitas(tx, pengguna, { aksi: "UBAH", jenis: "Grade Proyek", nomor: proyek.kode, keterangan: `Grade proyek ${lama ? `diubah dari ${lama.kode} ke` : "ditetapkan"} ${potret.gradeKode} dari rancangan RAB`, modul: "grade-event", entitasId: proyekId, perusahaanId: proyek.perusahaanId });
        grade = { sebelum: lama?.kode ?? null, dipasang: potret.gradeKode, pada: pada.toISOString() };
      }
    }
    const penerapan: Penerapan = { proyekId, proyekKode: proyek.kode, baris, grade };
    await tx.rancanganEvent.update({ where: { id }, data: { proyekId, penerapan, diterapkanPada: new Date(), diterapkanOlehNama: pengguna.nama, versi: { increment: 1 } } });
    await catatAktivitas(tx, pengguna, { aksi: "TERAPKAN", jenis: JENIS, nomor: r.nama, keterangan: `Rancangan diterapkan ke ${proyek.kode}: ${baris.length} baris anggaran`, modul: MODUL, entitasId: id, perusahaanId: proyek.perusahaanId });
  });
  segarkanProyek(id, proyekId);
}
export async function terapkanRancanganFormulir(id: string, versi: number, _s: StatusFormulir, fd: FormData) {
  return jalankanFormulir(() => terapkanRancangan(id, versi, String(fd.get("proyekId") ?? ""), fd.get("pasangGrade") === "on"));
}

/** Nama baris yang isinya tidak lagi sama dengan yang ditulis saat penerapan, beserta sebabnya. */
function selisihBaris(ditulis: BarisTerapan[], ada: (Omit<BarisTerapan, "rencana" | "kunciSumber"> & { kunciSumber: string | null; rencana: Prisma.Decimal; itemBiayaId: string | null; sumberPenawaranId: string | null; sumberPesananId: string | null; _count: { barangPemasok: number } })[]): string[] {
  const sisa = new Map(ada.map((b) => [b.kunciSumber, b]));
  const masalah: string[] = [];
  for (const t of ditulis) {
    const b = sisa.get(t.kunciSumber);
    if (!b) masalah.push(`${t.deskripsi} (sudah dihapus atau dipindah)`);
    else if (b._count.barangPemasok > 0) masalah.push(`${b.deskripsi} (sudah dirujuk catatan barang pemasok)`);
    else if (b.itemBiayaId || b.sumberPenawaranId || b.sumberPesananId || b.deskripsi !== t.deskripsi || b.vendor !== t.vendor || b.catatan !== t.catatan || b.kategoriId !== t.kategoriId || !b.rencana.eq(t.rencana)) masalah.push(`${b.deskripsi} (sudah diubah)`);
  }
  return masalah;
}

/**
 * Membatalkan penerapan: semua baris anggaran acuan:<id>: dihapus dan rancangan kembali DISETUJUI. Ditolak bila ada baris
 * yang sudah diubah, dihapus, atau dirujuk data lain, supaya pekerjaan orang tidak hilang. Grade proyek yang ikut
 * dipasang dikembalikan hanya bila belum disentuh lagi. Bila proyeknya sudah dihapus, barisnya ikut hilang bersama
 * proyek, jadi yang dilepas tinggal rancangannya.
 */
export async function batalkanPenerapan(id: string, versi: number) {
  const pengguna = await wajibHakAksi("acuan-event.kelola");
  pastikanHak(pengguna, "grade-event.kelola");
  pastikanHak(pengguna, "anggaran-proyek.hapus");
  let proyekId: string | null = null;
  await db.$transaction(async (tx) => {
    const r = await kunciRancangan(tx, id, versi, pengguna);
    if (!r.diterapkanPada) throw new Error("Rancangan ini belum diterapkan. Muat ulang halaman");
    const p = r.penerapan as Penerapan | null;
    if (!p) throw new Error("Rancangan ini diterapkan sebelum pembatalan sekaligus tersedia. Hapus barisnya satu per satu di anggaran proyek");
    proyekId = p.proyekId;
    await kunciBarisProyek(tx, p.proyekId);
    const proyek = await tx.proyek.findUnique({ where: { id: p.proyekId }, select: { kode: true, status: true, perusahaanId: true } });
    if (proyek) {
      await pastikanTerakses(proyek, "Proyek tujuan tidak ditemukan", pengguna);
      if (!STATUS_PENERIMA.includes(proyek.status)) throw new Error(`Proyek ${proyek.kode} sudah tidak berjalan, jadi anggarannya tidak bisa dibatalkan`);
      const awalan = `${AWALAN_KUNCI_ACUAN}${id}:`;
      // dikunci dulu supaya baris yang sedang diubah pengguna lain tidak terhapus tanpa terbaca
      await tx.$queryRaw`SELECT 1 FROM "BarisAnggaranProyek" WHERE "proyekId" = ${p.proyekId} AND starts_with("kunciSumber", ${awalan}) ORDER BY "id" FOR UPDATE`;
      const syarat = { proyekId: p.proyekId, kunciSumber: { startsWith: awalan } };
      const masalah = selisihBaris(p.baris, await tx.barisAnggaranProyek.findMany({ where: syarat, include: { _count: { select: { barangPemasok: true } } } }) as Parameters<typeof selisihBaris>[1]);
      if (masalah.length > 0) throw new Error(`Penerapan tidak bisa dibatalkan karena ada baris anggaran yang berubah: ${masalah.slice(0, 10).join(", ")}${masalah.length > 10 ? `, dan ${masalah.length - 10} baris lagi` : ""}`);
      await tx.barisAnggaranProyek.deleteMany({ where: syarat });
      if (p.grade) {
        const g = await tx.gradeProyek.findUnique({ where: { proyekId: p.proyekId }, select: { kode: true, diubahPada: true } });
        if (g && g.kode === p.grade.dipasang && g.diubahPada.toISOString() === p.grade.pada) {
          if (p.grade.sebelum) await tx.gradeProyek.update({ where: { proyekId: p.proyekId }, data: { kode: p.grade.sebelum, diubahOlehId: idPenggunaTersimpan(pengguna), diubahOlehNama: pengguna.nama } });
          else await tx.gradeProyek.delete({ where: { proyekId: p.proyekId } });
          await catatAktivitas(tx, pengguna, { aksi: "UBAH", jenis: "Grade Proyek", nomor: proyek.kode, keterangan: `Grade proyek ${p.grade.sebelum ? `dikembalikan ke ${p.grade.sebelum}` : "dikosongkan lagi"} karena penerapan rancangan RAB dibatalkan`, modul: "grade-event", entitasId: p.proyekId, perusahaanId: proyek.perusahaanId });
        }
      }
    }
    await tx.rancanganEvent.update({ where: { id }, data: { proyekId: null, penerapan: Prisma.DbNull, diterapkanPada: null, diterapkanOlehNama: null, versi: { increment: 1 } } });
    await catatAktivitas(tx, pengguna, { aksi: "BATALKAN", jenis: JENIS, nomor: r.nama, keterangan: `Penerapan ke ${p.proyekKode} dibatalkan: ${proyek ? `${p.baris.length} baris anggaran dihapus` : "proyeknya sudah dihapus"}`, modul: MODUL, entitasId: id, perusahaanId: r.perusahaanId });
  });
  segarkanProyek(id, proyekId);
}
export async function batalkanPenerapanFormulir(id: string, versi: number) {
  return jalankanFormulir(() => batalkanPenerapan(id, versi));
}

export async function hapusRancangan(id: string, versi: number) {
  const pengguna = await wajibHakAksi("acuan-event.kelola");
  await db.$transaction(async (tx) => {
    const r = await kunciRancangan(tx, id, versi, pengguna);
    pastikanBisaDiubah(r, punyaHak(pengguna, "grade-event.kelola"));
    if ((await tx.persetujuanRancangan.count({ where: { rancanganId: id } })) > 0) throw new Error("Rancangan ini pernah disetujui, jadi riwayatnya harus tetap ada dan tidak bisa dihapus");
    await tx.rancanganEvent.delete({ where: { id } });
    await catatAktivitas(tx, pengguna, { aksi: "HAPUS", jenis: JENIS, nomor: r.nama, keterangan: "Rancangan dihapus", modul: MODUL, entitasId: id, perusahaanId: r.perusahaanId });
  });
  revalidatePath(RUTE);
  redirect(RUTE);
}
export async function hapusRancanganFormulir(id: string, versi: number) {
  return jalankanFormulir(() => hapusRancangan(id, versi));
}
