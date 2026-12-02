"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { wajibHakAksi } from "@/lib/otentikasi";
import { bacaLembarKerja } from "@/lib/lembarKerja";
import { periksaImporKaryawan, simpanImporKaryawan } from "@/lib/imporKaryawan";
import { aksesPerusahaan } from "@/lib/perusahaan";
import { catatAktivitas } from "@/lib/log";

/** Ringkasan per baris untuk pratinjau; isi baris (NIK, rekening) sengaja tidak dikirim balik ke peramban. */
export type BarisPratinjauImpor = { nomor: number; kode: string; nama: string; aksi: "BARU" | "UBAH"; galat: string[] };
export type StatusImporKaryawan = {
  galat?: string | null;
  peringatan?: string | null;
  namaBerkas?: string;
  baris?: BarisPratinjauImpor[];
  tersimpan?: { baru: number; ubah: number; gajiDiajukan?: number } | null;
};

/** revalidatePath di luar permintaan Next (skrip uji) melempar galat; data sudah tersimpan, jadi galat itu diabaikan. */
function segarkanDaftar() {
  try {
    revalidatePath("/data-induk/karyawan");
  } catch (e) {
    if (!(e instanceof Error && e.message.includes("static generation store missing"))) throw e;
  }
}

/**
 * Satu aksi untuk dua tombol: langkah=pratinjau hanya memeriksa, langkah=simpan memeriksa ulang lalu menyimpan
 * semuanya dalam satu transaksi. Berkas yang sama dikirim ulang saat simpan, jadi tidak ada keadaan sementara di server.
 */
export async function imporKaryawanFormulir(_sebelumnya: StatusImporKaryawan, dataFormulir: FormData): Promise<StatusImporKaryawan> {
  try {
    const pengguna = await wajibHakAksi("sdm.tulis");
    const berkas = dataFormulir.get("berkas");
    if (!(berkas instanceof File) || berkas.size === 0) return { galat: "Pilih berkas CSV atau XLSX lebih dulu" };
    if (!/\.(csv|xlsx)$/i.test(berkas.name)) return { galat: "Berkas harus berakhiran .csv atau .xlsx" };
    const lembar = bacaLembarKerja(Buffer.from(await berkas.arrayBuffer()));
    const hasil = await periksaImporKaryawan(db, lembar, await aksesPerusahaan(pengguna.id));
    const ringkas = hasil.baris.map(({ nomor, kode, nama, aksi, galat }) => ({ nomor, kode, nama, aksi, galat }));
    const dasar = { peringatan: hasil.peringatan ?? null, namaBerkas: berkas.name, baris: ringkas, tersimpan: null };
    if (hasil.galatBerkas) return { ...dasar, galat: hasil.galatBerkas };
    const bergalat = hasil.baris.filter((b) => b.galat.length).length;
    if (dataFormulir.get("langkah") !== "simpan") return dasar;
    if (bergalat) return { ...dasar, galat: `${bergalat} baris masih bergalat; perbaiki berkasnya lalu pratinjau ulang. Tidak ada yang disimpan.` };
    const tersimpan = await db.$transaction(async (tx) => {
      const n = await simpanImporKaryawan(tx, hasil.baris, pengguna, berkas.name);
      await catatAktivitas(tx, pengguna, { aksi: "IMPOR", jenis: "Karyawan", nomor: berkas.name.slice(0, 60), keterangan: `${n.baru} karyawan baru, ${n.ubah} diperbarui dari berkas ${berkas.name}${n.gajiDiajukan ? `; ${n.gajiDiajukan} gaji awal diajukan ke Komponen Gaji` : ""}`, modul: "sdm" });
      return n;
    }, { timeout: 30_000 });
    segarkanDaftar();
    return { ...dasar, tersimpan };
  } catch (e) {
    return { galat: e instanceof Error ? e.message : "Impor gagal" };
  }
}
