"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { wajibHakAksi } from "@/lib/otentikasi";
import { PESAN_DATA_TIDAK_ADA, bolehAksesPerusahaan, wajibAksesPenuh } from "@/lib/perusahaan";
import { catatAktivitas } from "@/lib/log";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { KODE_GRADE, bacaMargin, kodeGradeSah, teksMargin, type KodeGrade } from "@/lib/gradeEvent";
import { D, type Desimal } from "@/lib/uang";

/*
 * Aksi grade event (src/lib/gradeEvent.ts). Keduanya hanya untuk pemegang grade-event.kelola (Superadmin dan Pemilik,
 * HAK_TERTINGGI_SAJA) dan diperiksa di sini, bukan hanya dengan menyembunyikan formulir. Margin per grade adalah
 * pengaturan global, jadi hanya pengguna berakses ke semua perusahaan yang boleh mengubahnya (seperti tarif PPh 21).
 * Setiap perubahan dicatat di log aktivitas modul "grade-event" dengan nilai lama dan baru; modul itu hanya terlihat
 * bagi pemegang grade-event.kelola. Mengubah margin tidak menyentuh data proyek: usulan harga dihitung saat dilihat.
 */

/** Simpan margin keempat grade. Isian `margin-A` dst. wajib; `lama-A` dst. = nilai saat formulir dibuka (cegah timpa). */
export async function simpanMarginGrade(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("grade-event.kelola");
  await wajibAksesPenuh(pengguna);
  const baru = new Map<KodeGrade, Desimal>(KODE_GRADE.map((k) => [k, bacaMargin(dataFormulir.get(`margin-${k}`), `Margin grade ${k}`)]));

  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('grade-event'))`;
    const tersimpan = new Map((await tx.gradeEvent.findMany({ select: { kode: true, margin: true } })).map((g) => [g.kode, D(g.margin)]));
    const berubah: { kode: KodeGrade; lama: Desimal; baru: Desimal }[] = [];
    for (const kode of KODE_GRADE) {
      const lama = tersimpan.get(kode);
      if (!lama) throw new Error(`Grade ${kode} belum ada di basis data. Jalankan migrasi terbaru`);
      const lamaFormulir = dataFormulir.get(`lama-${kode}`);
      if (typeof lamaFormulir === "string" && lamaFormulir !== "" && !D(lamaFormulir.replace(",", ".")).eq(lama)) {
        throw new Error(`Margin grade ${kode} sudah diubah pengguna lain menjadi ${teksMargin(lama)}. Muat ulang halaman lalu isi lagi`);
      }
      const nilai = baru.get(kode)!;
      if (!nilai.eq(lama)) berubah.push({ kode, lama, baru: nilai });
    }
    if (berubah.length === 0) throw new Error("Belum ada margin yang diubah");
    const sekarang = new Date();
    for (const b of berubah) {
      await tx.gradeEvent.update({ where: { kode: b.kode }, data: { margin: b.baru, diubahOlehId: pengguna.id === "skrip-uji" ? null : pengguna.id, diubahOlehNama: pengguna.nama, diubahPada: sekarang } });
      await catatAktivitas(tx, pengguna, {
        aksi: "UBAH",
        jenis: "Grade Event",
        nomor: `Grade ${b.kode}`,
        keterangan: `Margin grade ${b.kode}: ${teksMargin(b.lama)} menjadi ${teksMargin(b.baru)}`,
        modul: "grade-event",
        entitasId: b.kode,
        meta: { kode: b.kode, lama: b.lama.toString(), baru: b.baru.toString() },
      });
    }
  });
  revalidatePath("/pengaturan/grade-event");
}

/** Tetapkan grade proyek dari isian `grade` (A sampai D, kosong = hapus grade). Tidak mengubah dokumen apa pun. */
export async function tetapkanGradeProyek(proyekId: string, dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("grade-event.kelola");
  const mentah = String(dataFormulir.get("grade") ?? "").trim();
  if (mentah !== "" && !kodeGradeSah(mentah)) throw new Error("Pilih grade A, B, C, atau D, atau kosongkan");
  const kode: KodeGrade | null = mentah === "" ? null : (mentah as KodeGrade);

  await db.$transaction(async (tx) => {
    const proyek = await tx.proyek.findUnique({ where: { id: proyekId }, select: { id: true, kode: true, perusahaanId: true } });
    if (!proyek || !(await bolehAksesPerusahaan(proyek.perusahaanId, pengguna))) throw new Error(PESAN_DATA_TIDAK_ADA);
    // kunci nasihat per proyek (bukan kunci baris Proyek, supaya urutan kunci keuangan proyek tidak terganggu):
    // dua penetapan serentak tercatat berurutan dengan nilai lama yang benar
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`grade-proyek:${proyek.id}`}))`;
    const lama = (await tx.gradeProyek.findUnique({ where: { proyekId: proyek.id }, select: { kode: true } }))?.kode ?? null;
    if (lama === kode) throw new Error(kode ? `Grade proyek sudah ${kode}` : "Proyek ini memang belum digrade");
    const pelaku = { diubahOlehId: pengguna.id === "skrip-uji" ? null : pengguna.id, diubahOlehNama: pengguna.nama };
    if (kode === null) await tx.gradeProyek.delete({ where: { proyekId: proyek.id } });
    else await tx.gradeProyek.upsert({ where: { proyekId: proyek.id }, create: { proyekId: proyek.id, kode, ...pelaku }, update: { kode, ...pelaku } });
    await catatAktivitas(tx, pengguna, {
      aksi: "UBAH",
      jenis: "Grade Proyek",
      nomor: proyek.kode,
      keterangan: `Grade proyek ${proyek.kode}: ${lama ?? "belum digrade"} menjadi ${kode ?? "belum digrade"}`,
      modul: "grade-event",
      entitasId: proyek.id,
      meta: { proyekId: proyek.id, lama, baru: kode },
      perusahaanId: proyek.perusahaanId,
    });
  });
  revalidatePath(`/proyek/${proyekId}/keuangan`);
}

export async function simpanMarginGradeFormulir(_s: StatusFormulir, f: FormData) {
  return jalankanFormulir(() => simpanMarginGrade(f));
}
export async function tetapkanGradeProyekFormulir(proyekId: string, _s: StatusFormulir, f: FormData) {
  return jalankanFormulir(() => tetapkanGradeProyek(proyekId, f));
}
