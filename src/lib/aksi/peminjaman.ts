"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { wajibHakAksi } from "@/lib/otentikasi";
import { nomorDokumenTerkunci } from "@/lib/penomoran";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { D, format, uang, type Desimal } from "@/lib/uang";
import { bacaFotoDariFormulir } from "@/lib/foto";
import { kunciStokUrut, labelBarang, pastikanStokTersedia } from "@/lib/stok";
import { hanyaPeminjamanSendiri, menungguKonfirmasiBaris, pastikanPeminjamanSendiri, sisaBaris } from "@/lib/peminjaman";
import { bacaProyekId } from "@/lib/proyek";
import { bacaNomorTelepon } from "@/lib/identitasPengguna";
import { BERKAS, dataLangsungDisetujui, idPenggunaTersimpan, persetujuanWajib, dataDraf } from "@/lib/persetujuan";
import { pastikanGudangMilik, pastikanTerakses, perusahaanDokumenPersediaan } from "@/lib/perusahaan";
import type { PenggunaSesi } from "@/lib/hakAkses";
import type { Prisma, PrismaClient } from "@/prisma-klien/client";

type KlienDb = PrismaClient | Prisma.TransactionClient;
type TahapFoto = "KELUAR" | "KEMBALI";
type BarisKeluar = { barangId: string; jumlah: Desimal };
type BarisKembali = { barangId: string; jumlahKembali: Desimal };

function bacaJson(raw: FormDataEntryValue | null): unknown[] {
  if (typeof raw !== "string" || !raw) throw new Error("Minimal 1 baris barang wajib diisi");
  let hasil: unknown;
  try {
    hasil = JSON.parse(raw);
  } catch {
    throw new Error("Format baris tidak valid");
  }
  if (!Array.isArray(hasil)) throw new Error("Minimal 1 baris barang wajib diisi");
  return hasil;
}

function pastikanTidakGanda(daftar: { barangId: string }[]) {
  const ganda = daftar.map((b) => b.barangId).filter((id, i, arr) => arr.indexOf(id) !== i);
  if (ganda.length) throw new Error("Satu barang hanya boleh muncul sekali per dokumen");
}

function bacaBarisKeluar(raw: FormDataEntryValue | null): BarisKeluar[] {
  const daftar = (bacaJson(raw) as { barangId?: string; jumlah?: string | number }[])
    .filter((b) => b.barangId)
    .map((b) => ({ barangId: String(b.barangId), jumlah: uang(b.jumlah) }));
  if (daftar.length === 0) throw new Error("Minimal 1 baris barang wajib diisi");
  if (daftar.some((b) => b.jumlah.lte(0))) throw new Error("Jumlah tiap baris harus lebih dari 0");
  pastikanTidakGanda(daftar);
  return daftar;
}

function bacaBarisKembali(raw: FormDataEntryValue | null): BarisKembali[] {
  const daftar = (bacaJson(raw) as { barangId?: string; jumlahKembali?: string | number }[])
    .filter((b) => b.barangId)
    .map((b) => ({ barangId: String(b.barangId), jumlahKembali: uang(b.jumlahKembali) }));
  if (daftar.some((b) => b.jumlahKembali.isNegative())) throw new Error("Jumlah tidak boleh negatif");
  pastikanTidakGanda(daftar);
  return daftar;
}

function bacaRencanaKembali(raw: FormDataEntryValue | null): Date | null {
  const teks = typeof raw === "string" ? raw.trim() : "";
  if (!teks) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(teks)) throw new Error("Rencana kembali harus berformat tanggal (YYYY-MM-DD)");
  return new Date(`${teks}T00:00:00Z`);
}

function bacaNamaPengambil(raw: FormDataEntryValue | null): string {
  const nama = String(raw ?? "").trim();
  if (!nama) throw new Error("Nama pengambil wajib diisi");
  return nama;
}

async function pastikanPeminjamanTerakses(peminjamanId: string) {
  await pastikanTerakses(await db.peminjamanBarang.findUnique({ where: { id: String(peminjamanId ?? "") }, select: { perusahaanId: true } }), "Dokumen peminjaman tidak ditemukan");
}

async function catatLog(klien: KlienDb, pengguna: PenggunaSesi, aksi: string, nomor: string, keterangan: string) {
  await klien.logAktivitas.create({
    data: { penggunaId: idPenggunaTersimpan(pengguna), penggunaNama: pengguna.nama, aksi, jenis: "Peminjaman Barang", nomor, keterangan },
  });
}

async function simpanFotoBukti(tx: Prisma.TransactionClient, peminjamanId: string, tahap: TahapFoto, daftarFoto: Awaited<ReturnType<typeof bacaFotoDariFormulir>>) {
  const mulai = await tx.foto.count({ where: { peminjamanId, tahap } });
  await tx.foto.createMany({ data: daftarFoto.map((f, i) => ({ peminjamanId, tahap, urutan: mulai + i, tipe: f.tipe, ukuran: f.ukuran, isi: f.isi })) });
}

function revalidasi() {
  revalidatePath("/persediaan");
  revalidatePath("/persediaan/peminjaman");
  revalidatePath("/persetujuan");
  revalidatePath("/");
}

export async function buatPeminjamanBarang(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("peminjaman.buat");
  const gudangId = String(dataFormulir.get("gudangId") ?? "");
  if (!gudangId) throw new Error("Gudang wajib dipilih");
  const namaPengambil = bacaNamaPengambil(dataFormulir.get("namaPengambil"));
  const nomorTelepon = bacaNomorTelepon(String(dataFormulir.get("nomorTelepon") ?? ""), true);
  const keterangan = String(dataFormulir.get("keterangan") ?? "").trim();
  const rencanaKembali = bacaRencanaKembali(dataFormulir.get("rencanaKembali"));
  const daftarBaris = bacaBarisKeluar(dataFormulir.get("baris"));
  const proyekId = await bacaProyekId(dataFormulir);
  const daftarFoto = await bacaFotoDariFormulir(dataFormulir, "foto", { wajib: true });
  const gudang = await db.gudang.findUnique({ where: { id: gudangId }, select: { nama: true } });
  if (!gudang) throw new Error("Gudang tidak ditemukan");

  const perluPersetujuan = await persetujuanWajib(db);

  await db.$transaction(async (tx) => {
    const idBarang = daftarBaris.map((b) => b.barangId);
    const daftarBarang = await tx.barang.findMany({ where: { id: { in: idBarang } }, select: { id: true, kode: true, nama: true, jenis: true } });
    const petaBarang = new Map(daftarBarang.map((b) => [b.id, b]));
    for (const b of daftarBaris) {
      const barang = petaBarang.get(b.barangId);
      if (!barang) throw new Error("Barang tidak ditemukan");
      if (barang.jenis !== "BARANG") throw new Error(`${barang.kode} - ${barang.nama} adalah JASA, tidak punya stok`);
    }
    const perusahaanId = await perusahaanDokumenPersediaan(tx, idBarang, dataFormulir, pengguna);
    await pastikanGudangMilik(tx, [gudangId], perusahaanId);
    if (!perluPersetujuan) await kunciStokUrut(tx, daftarBaris.map((b) => ({ barangId: b.barangId, gudangId })));
    const nomor = await nomorDokumenTerkunci(tx, tx.peminjamanBarang, "PJ");
    const dokumen = await tx.peminjamanBarang.create({
      data: {
        nomor,
        perusahaanId,
        gudangId,
        proyekId,
        namaPengambil,
        nomorTelepon,
        keterangan: keterangan || null,
        rencanaKembali,
        dicatatOlehId: idPenggunaTersimpan(pengguna),
        dicatatOlehNama: pengguna.nama,
        ...(perluPersetujuan ? dataDraf(pengguna) : dataLangsungDisetujui(pengguna)),
        baris: { create: daftarBaris },
      },
    });
    await simpanFotoBukti(tx, dokumen.id, "KELUAR", daftarFoto);
    if (!perluPersetujuan) {
      const label = await labelBarang(tx, idBarang);
      for (const b of daftarBaris) await pastikanStokTersedia(tx, b.barangId, gudangId, b.jumlah, label.get(b.barangId) ?? b.barangId, dokumen.id);
    }
  });

  revalidasi();
  redirect("/persediaan/peminjaman");
}

export async function buatPeminjamanBarangFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatPeminjamanBarang(dataFormulir));
}

export async function ajukanKembaliPeminjamanBarang(peminjamanId: string, dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("peminjaman.buat");
  const daftarKlaim = bacaBarisKembali(dataFormulir.get("baris"));
  if (!daftarKlaim.some((b) => b.jumlahKembali.gt(0))) throw new Error("Isi jumlah yang dibawa kembali minimal pada satu barang");
  const nomorTeleponKembali = bacaNomorTelepon(String(dataFormulir.get("nomorTeleponKembali") ?? ""), true);
  const daftarFoto = await bacaFotoDariFormulir(dataFormulir, "foto", { wajib: true });
  await pastikanPeminjamanTerakses(peminjamanId);

  await db.$transaction(async (tx) => {
    await BERKAS.peminjaman.kunci(tx, peminjamanId);
    const dokumen = await tx.peminjamanBarang.findUnique({
      where: { id: peminjamanId },
      include: { baris: { include: { barang: { select: { kode: true } } } } },
    });
    if (!dokumen) throw new Error("Dokumen peminjaman tidak ditemukan");
    pastikanPeminjamanSendiri(pengguna, dokumen);
    if (dokumen.statusPersetujuan !== "DISETUJUI") throw new Error(`${dokumen.nomor} belum disetujui Gudang; belum ada barang yang sungguh di luar`);
    if (dokumen.ditutupPada) throw new Error(`${dokumen.nomor} sudah ditutup`);
    const petaBaris = new Map(dokumen.baris.map((b) => [b.barangId, b]));
    for (const k of daftarKlaim) {
      const baris = petaBaris.get(k.barangId);
      if (!baris) throw new Error("Barang tidak ada di dokumen ini");
      if (k.jumlahKembali.isZero()) continue;
      const belumDiklaim = D(sisaBaris(baris)).minus(D(menungguKonfirmasiBaris(baris)));
      if (k.jumlahKembali.gt(belumDiklaim)) {
        throw new Error(`${baris.barang.kode} diklaim ${format(k.jumlahKembali)} melebihi sisa yang belum diklaim (${format(belumDiklaim)})`);
      }
      await tx.barisPeminjamanBarang.update({ where: { id: baris.id }, data: { jumlahDiajukanKembali: { increment: k.jumlahKembali } } });
    }
    await tx.peminjamanBarang.update({ where: { id: peminjamanId }, data: { nomorTeleponKembali } });
    await simpanFotoBukti(tx, peminjamanId, "KEMBALI", daftarFoto);
  });

  revalidasi();
}

export async function ajukanKembaliPeminjamanBarangFormulir(peminjamanId: string, _sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => ajukanKembaliPeminjamanBarang(peminjamanId, dataFormulir));
}

export async function konfirmasiKembaliPeminjamanBarang(peminjamanId: string, dataFormulir: FormData) {
  await wajibHakAksi("peminjaman.setujui");
  const tutupDenganSelisih = dataFormulir.get("tutupDenganSelisih") === "1";
  const catatan = String(dataFormulir.get("catatan") ?? "").trim();
  const daftarKonfirmasi = bacaBarisKembali(dataFormulir.get("baris"));
  if (!tutupDenganSelisih && !daftarKonfirmasi.some((b) => b.jumlahKembali.gt(0))) throw new Error("Isi jumlah yang dikonfirmasi kembali minimal pada satu barang");
  await pastikanPeminjamanTerakses(peminjamanId);

  await db.$transaction(async (tx) => {
    await BERKAS.peminjaman.kunci(tx, peminjamanId);
    const dokumen = await tx.peminjamanBarang.findUnique({
      where: { id: peminjamanId },
      include: { baris: { include: { barang: { select: { kode: true } } } } },
    });
    if (!dokumen) throw new Error("Dokumen peminjaman tidak ditemukan");
    if (dokumen.statusPersetujuan !== "DISETUJUI") throw new Error(`${dokumen.nomor} belum disetujui Gudang`);
    if (dokumen.ditutupPada) throw new Error(`${dokumen.nomor} sudah ditutup`);
    const petaBaris = new Map(dokumen.baris.map((b) => [b.barangId, b]));
    const sisaSetelah = new Map(dokumen.baris.map((b) => [b.barangId, D(sisaBaris(b))]));
    for (const k of daftarKonfirmasi) {
      const baris = petaBaris.get(k.barangId);
      if (!baris) throw new Error("Barang tidak ada di dokumen ini");
      if (k.jumlahKembali.isZero()) continue;
      const menunggu = D(menungguKonfirmasiBaris(baris));
      if (k.jumlahKembali.gt(menunggu)) {
        throw new Error(`${baris.barang.kode} dikonfirmasi ${format(k.jumlahKembali)} melebihi yang diklaim Kru (${format(menunggu)})`);
      }
      await tx.barisPeminjamanBarang.update({ where: { id: baris.id }, data: { jumlahKembali: { increment: k.jumlahKembali } } });
      sisaSetelah.set(k.barangId, sisaSetelah.get(k.barangId)!.minus(k.jumlahKembali));
    }
    const masihAdaSisa = [...sisaSetelah.values()].some((s) => s.gt(0));
    if (tutupDenganSelisih && masihAdaSisa && !catatan) throw new Error("Catatan wajib diisi bila menutup dokumen dengan selisih");
    const ditutup = !masihAdaSisa || tutupDenganSelisih;
    await tx.peminjamanBarang.update({
      where: { id: peminjamanId },
      data: { ...(ditutup ? { ditutupPada: new Date() } : {}), ...(catatan ? { catatanKembali: catatan } : {}) },
    });
  });

  revalidasi();
}

export async function konfirmasiKembaliPeminjamanBarangFormulir(peminjamanId: string, _sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => konfirmasiKembaliPeminjamanBarang(peminjamanId, dataFormulir));
}

export async function ubahPeminjamanBarang(peminjamanId: string, dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("peminjaman.buat");
  const namaPengambil = bacaNamaPengambil(dataFormulir.get("namaPengambil"));
  const keterangan = String(dataFormulir.get("keterangan") ?? "").trim();
  const rencanaKembali = bacaRencanaKembali(dataFormulir.get("rencanaKembali"));
  const proyekId = await bacaProyekId(dataFormulir);
  const dokumen = await pastikanTerakses(await db.peminjamanBarang.findUnique({ where: { id: peminjamanId }, select: { nomor: true, dicatatOlehId: true, perusahaanId: true } }), "Dokumen peminjaman tidak ditemukan");
  pastikanPeminjamanSendiri(pengguna, dokumen);
  await db.$transaction(async (tx) => {
    const hanyaSendiri = hanyaPeminjamanSendiri(pengguna);
    const { count } = await tx.peminjamanBarang.updateMany({
      where: { id: peminjamanId, ditutupPada: null, statusPersetujuan: hanyaSendiri ? { in: ["DRAFT", "DITOLAK"] } : { not: "MENUNGGU" } },
      data: { namaPengambil, proyekId, keterangan: keterangan || null, rencanaKembali },
    });
    if (count === 0) {
      throw new Error(
        hanyaSendiri
          ? `${dokumen.nomor} sedang menunggu persetujuan, sudah disetujui, atau sudah ditutup, tidak bisa diubah`
          : `${dokumen.nomor} sedang menunggu persetujuan atau sudah ditutup, tidak bisa diubah`,
      );
    }
    await catatLog(tx, pengguna, "UBAH", dokumen.nomor, `Pengambil ${namaPengambil}${keterangan ? `; ${keterangan}` : ""}`);
  });
  revalidatePath("/persediaan/peminjaman");
}

export async function ubahPeminjamanBarangFormulir(peminjamanId: string, _sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => ubahPeminjamanBarang(peminjamanId, dataFormulir));
}

export async function tautkanPenyesuaianPeminjaman(peminjamanId: string, dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("penyesuaian.setujui");
  const penyesuaianId = String(dataFormulir.get("penyesuaianId") ?? "").trim();
  if (!penyesuaianId) throw new Error("Penyesuaian Stok wajib dipilih");
  await pastikanPeminjamanTerakses(peminjamanId);
  await db.$transaction(async (tx) => {
    await BERKAS.peminjaman.kunci(tx, peminjamanId);
    const dokumen = await tx.peminjamanBarang.findUnique({ where: { id: peminjamanId }, include: { baris: true } });
    if (!dokumen) throw new Error("Dokumen peminjaman tidak ditemukan");
    if (!dokumen.ditutupPada) throw new Error(`${dokumen.nomor} masih terbuka; tutup dulu dengan selisih`);
    if (dokumen.penyesuaianId) throw new Error(`${dokumen.nomor} sudah ditautkan ke Penyesuaian Stok`);
    if (!dokumen.baris.some((b) => sisaBaris(b) > 0)) throw new Error(`${dokumen.nomor} tidak punya selisih; semua barang sudah kembali`);
    const penyesuaianMentah = await tx.penyesuaianPersediaan.findUnique({ where: { id: penyesuaianId }, select: { nomor: true, statusPersetujuan: true, gudangId: true, perusahaanId: true, baris: { select: { barangId: true, jumlahSebelum: true, jumlahSesudah: true } } } });
    const penyesuaian = await pastikanTerakses(penyesuaianMentah, "Penyesuaian Stok tidak ditemukan", pengguna, tx);
    if (penyesuaian.statusPersetujuan !== "DISETUJUI") throw new Error(`${penyesuaian.nomor} belum disetujui`);
    if (penyesuaian.gudangId !== dokumen.gudangId) throw new Error(`${penyesuaian.nomor} untuk gudang lain, bukan gudang dokumen ${dokumen.nomor}`);
    if (penyesuaian.perusahaanId !== dokumen.perusahaanId) throw new Error(`Penyesuaian ${penyesuaian.nomor} milik perusahaan lain`);
    const kurang = new Map<string, Desimal>();
    for (const b of penyesuaian.baris) kurang.set(b.barangId, (kurang.get(b.barangId) ?? D(0)).plus(D(b.jumlahSebelum).minus(D(b.jumlahSesudah))));
    const label = await labelBarang(tx, dokumen.baris.map((b) => b.barangId));
    for (const b of dokumen.baris) {
      const sisa = D(sisaBaris(b));
      if (sisa.lte(0)) continue;
      const dikurangi = kurang.get(b.barangId) ?? D(0);
      if (dikurangi.lt(sisa)) throw new Error(`${penyesuaian.nomor} hanya mengurangi ${format(dikurangi.gt(0) ? dikurangi : D(0))} ${label.get(b.barangId) ?? b.barangId}, padahal ${format(sisa)} tidak kembali`);
    }
    await tx.peminjamanBarang.update({ where: { id: peminjamanId }, data: { penyesuaianId } });
    await catatLog(tx, pengguna, "TAUTKAN", dokumen.nomor, `Selisih ditautkan ke ${penyesuaian.nomor}; barang yang tidak kembali dikeluarkan dari stok oleh penyesuaian itu`);
  });
  revalidasi();
}

export async function tautkanPenyesuaianPeminjamanFormulir(peminjamanId: string, _sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => tautkanPenyesuaianPeminjaman(peminjamanId, dataFormulir));
}

export async function unggahFotoPeminjaman(peminjamanId: string, tahap: TahapFoto, dataFormulir: FormData) {
  await wajibHakAksi("peminjaman.hapus");
  const daftarFoto = await bacaFotoDariFormulir(dataFormulir, "foto", { wajib: true });
  await pastikanPeminjamanTerakses(peminjamanId);
  await db.$transaction(async (tx) => {
    const ada = await tx.peminjamanBarang.count({ where: { id: peminjamanId } });
    if (!ada) throw new Error("Dokumen peminjaman tidak ditemukan");
    await simpanFotoBukti(tx, peminjamanId, tahap, daftarFoto);
  });
  revalidatePath("/persediaan/peminjaman");
}

export async function unggahFotoPeminjamanFormulir(peminjamanId: string, tahap: TahapFoto, _sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => unggahFotoPeminjaman(peminjamanId, tahap, dataFormulir));
}

export async function hapusFotoPeminjaman(fotoId: string) {
  await wajibHakAksi("peminjaman.hapus");
  const foto = await db.foto.findUnique({ where: { id: fotoId }, select: { peminjamanId: true, peminjaman: { select: { perusahaanId: true } } } });
  if (!foto?.peminjamanId || !foto.peminjaman) throw new Error("Foto bukti tidak ditemukan");
  await pastikanTerakses(foto.peminjaman, "Foto bukti tidak ditemukan");
  await db.foto.delete({ where: { id: fotoId } });
  revalidatePath("/persediaan/peminjaman");
}

export async function hapusFotoPeminjamanFormulir(fotoId: string) {
  return jalankanFormulir(() => hapusFotoPeminjaman(fotoId));
}
