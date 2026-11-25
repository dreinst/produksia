"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { pastikanHak, wajibHakAksi } from "@/lib/otentikasi";
import { hakDataInduk } from "@/lib/hakAkses";
import { catatAktivitas } from "@/lib/log";
import { bacaUang } from "@/lib/uang";
import { bacaTanggalIsian } from "@/lib/dokumenPenjualan";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { pastikanTerakses } from "@/lib/perusahaan";

/*
 * Penugasan karyawan ke proyek (PenugasanProyek, brief integrasi 7.1). Karyawan perusahaan mana pun boleh ditugaskan ke
 * proyek perusahaan mana pun: crew dicatat di perusahaan utama dan bekerja di event perusahaan lain lewat penugasan,
 * biayanya ditagih antar perusahaan. Mengubah penugasan butuh hak tulis data induk Proyek; honor hanya boleh diisi
 * pemegang sdm.tulis dan hanya tampil bagi pemegang sdm.lihat. Tidak ada jurnal.
 */

const PANJANG_PERAN = 60;
/** Pelanggaran kunci unik Prisma (karyawan, proyek, peran). */
const galatUnik = (e: unknown) => (e as { code?: unknown } | null)?.code === "P2002";
const PANJANG_CATATAN = 500;

const teks = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
};

function segarkan(proyekId: string) {
  revalidatePath(`/proyek/${proyekId}`);
}

export async function tambahPenugasan(proyekId: string, dataFormulir: FormData) {
  const pengguna = await wajibHakAksi(hakDataInduk("proyek").tulis);
  // proyek perusahaan lain = tidak ditemukan (temuan tinjau T1 no. 1); karyawan perusahaan mana pun tetap boleh ditugaskan
  const proyek = await pastikanTerakses(await db.proyek.findUnique({ where: { id: String(proyekId ?? "") }, select: { id: true, kode: true, perusahaanId: true } }), "Proyek tidak ditemukan");
  const karyawanId = teks(dataFormulir, "karyawanId");
  if (!karyawanId) throw new Error("Karyawan wajib dipilih");
  const karyawan = await db.karyawan.findUnique({ where: { id: karyawanId }, select: { id: true, kode: true, nama: true, status: true } });
  if (!karyawan) throw new Error("Karyawan tidak ditemukan");
  if (karyawan.status !== "AKTIF") throw new Error(`${karyawan.kode} - ${karyawan.nama} tidak aktif`);
  const peran = teks(dataFormulir, "peran");
  if (!peran) throw new Error("Peran wajib diisi");
  if ([...peran].length > PANJANG_PERAN) throw new Error(`Peran maksimal ${PANJANG_PERAN} karakter`);
  const mulai = bacaTanggalIsian(dataFormulir.get("mulai"), "Tanggal mulai tidak valid");
  const selesai = bacaTanggalIsian(dataFormulir.get("selesai"), "Tanggal selesai tidak valid");
  if (mulai && selesai && selesai < mulai) throw new Error("Tanggal selesai tidak boleh sebelum tanggal mulai");
  const catatan = teks(dataFormulir, "catatan") || null;
  if (catatan && [...catatan].length > PANJANG_CATATAN) throw new Error(`Catatan maksimal ${PANJANG_CATATAN} karakter`);
  const isianHonor = teks(dataFormulir, "honor");
  if (isianHonor) pastikanHak(pengguna, "sdm.tulis");
  const honor = isianHonor ? bacaUang(isianHonor, "Honor", { allowZero: true }) : null;

  try {
    await db.$transaction(async (tx) => {
      await tx.penugasanProyek.create({ data: { proyekId: proyek.id, karyawanId: karyawan.id, peran, mulai, selesai, honor, catatan } });
      await catatAktivitas(tx, pengguna, {
        aksi: "BUAT",
        jenis: "Penugasan Proyek",
        nomor: proyek.kode,
        // Nominal honor tidak dicatat: log modul proyek terbaca pemegang hak proyek tanpa sdm.lihat (temuan tinjau T1 no. 7)
        keterangan: `${karyawan.kode} - ${karyawan.nama} ditugaskan sebagai ${peran}${honor ? ", dengan honor" : ""}`,
        modul: "proyek",
        entitasId: proyek.id,
        perusahaanId: proyek.perusahaanId,
      });
    });
  } catch (e) {
    if (galatUnik(e)) throw new Error(`${karyawan.nama} sudah ditugaskan sebagai ${peran} di proyek ini`);
    throw e;
  }
  segarkan(proyek.id);
}

export async function hapusPenugasan(proyekId: string, penugasanId: string) {
  const pengguna = await wajibHakAksi(hakDataInduk("proyek").tulis);
  const p = await db.penugasanProyek.findUnique({
    where: { id: String(penugasanId ?? "") },
    select: { id: true, proyekId: true, peran: true, karyawan: { select: { kode: true, nama: true } }, proyek: { select: { kode: true, perusahaanId: true } } },
  });
  if (!p || p.proyekId !== proyekId) throw new Error("Penugasan tidak ditemukan di proyek ini");
  await pastikanTerakses(p.proyek, "Penugasan tidak ditemukan di proyek ini");
  await db.$transaction(async (tx) => {
    await tx.penugasanProyek.delete({ where: { id: p.id } });
    await catatAktivitas(tx, pengguna, {
      aksi: "HAPUS",
      jenis: "Penugasan Proyek",
      nomor: p.proyek.kode,
      keterangan: `${p.karyawan.kode} - ${p.karyawan.nama} (${p.peran}) dilepas dari proyek`,
      modul: "proyek",
      entitasId: p.proyekId,
      perusahaanId: p.proyek.perusahaanId,
    });
  });
  segarkan(p.proyekId);
}

export async function tambahPenugasanFormulir(proyekId: string, _sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => tambahPenugasan(proyekId, dataFormulir));
}

// Dipakai lewat .bind(null, proyekId, penugasanId); argumen useActionState diabaikan
export async function hapusPenugasanFormulir(proyekId: string, penugasanId: string) {
  return jalankanFormulir(() => hapusPenugasan(proyekId, penugasanId));
}
