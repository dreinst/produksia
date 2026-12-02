"use server";

import { revalidatePath } from "next/cache";
import { wajibHakAksi } from "@/lib/otentikasi";
import { db } from "@/lib/db";
import { wajibAksesPenuh } from "@/lib/perusahaan";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { catatAktivitas } from "@/lib/log";
import { D } from "@/lib/uang";
import { TABEL_PPH } from "@/lib/penggajianTarif";
import { KUNCI_PARAMETER_PPH } from "@/lib/penggajianHitung";
import type { PenggunaSesi } from "@/lib/hakAkses";
import type { Prisma } from "@/prisma-klien/client";

/*
 * Tarif PPh 21 berversi yang bisa diubah Owner (keputusan user sesudah tahap 2 no. 3): tabel TER A/B/C, TER harian,
 * Pasal 17, dan parameter (PTKP, biaya jabatan, ambang lepas, pengali tanpa NPWP). Versi baru berlaku mulai tanggal
 * tertentu; versi lama tetap tersimpan sebagai riwayat dan dipakai untuk tanggal sebelum itu. Versi baru ditolak bila
 * berlaku mulai pada atau sebelum dokumen gaji atau honor yang sudah disetujui (angka dokumen itu tidak boleh berubah
 * makna). Setiap perubahan dicatat di log aktivitas.
 */

async function wajibOwner() {
  const pengguna = await wajibHakAksi("pengaturan.tulis");
  if (pengguna.peran !== "PEMILIK" && pengguna.peran !== "SUPERADMIN") throw new Error("Tarif PPh 21 hanya bisa diubah Owner");
  await wajibAksesPenuh(pengguna);
  return pengguna;
}

function bacaBerlaku(dataFormulir: FormData): Date {
  const teks = String(dataFormulir.get("berlakuMulai") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(teks)) throw new Error("Tanggal berlaku mulai wajib diisi");
  return new Date(`${teks}T00:00:00Z`);
}

/** Tolak versi yang berlaku mundur sebelum dokumen gaji/honor disetujui (acuan gaji bulanan = akhir bulannya). */
async function pastikanTidakMundur(tx: Prisma.TransactionClient, berlaku: Date) {
  const bulan = berlaku.toISOString().slice(0, 7);
  const dok = await tx.penggajian.findFirst({
    where: {
      statusPersetujuan: "DISETUJUI",
      dibatalkanPada: null,
      OR: [{ jenis: "GAJI_BULANAN", bulan: { gte: bulan } }, { jenis: "HONOR_EVENT", tanggal: { gte: berlaku } }],
    },
    orderBy: { tanggal: "desc" },
    select: { nomor: true, bulan: true },
  });
  if (dok) throw new Error(`Sudah ada dokumen disetujui yang memakai tarif di tanggal itu (${dok.nomor}, ${dok.bulan}). Pilih tanggal berlaku sesudahnya`);
}

async function catat(tx: Prisma.TransactionClient, pengguna: PenggunaSesi, nomor: string, keterangan: string, meta: Prisma.InputJsonValue) {
  await catatAktivitas(tx, pengguna, { aksi: "UBAH", jenis: "Tarif PPh 21", nomor, keterangan, modul: "pengaturan", meta });
}

/** Simpan versi baru satu tabel lapisan. Isian `lapisan` = JSON [{ batasAtas: number|null, persen: number }]. */
export async function simpanVersiTabelPph(dataFormulir: FormData) {
  const pengguna = await wajibOwner();
  const tabel = String(dataFormulir.get("tabel") ?? "");
  if (!(TABEL_PPH as readonly string[]).includes(tabel)) throw new Error("Tabel tarif tidak dikenal");
  const berlaku = bacaBerlaku(dataFormulir);
  let mentah: unknown;
  const teks = dataFormulir.get("lapisanTeks");
  if (typeof teks === "string") {
    // satu lapisan per baris: "<batas atas> <persen>", batas "-" untuk lapisan terakhir; titik ribuan dan koma desimal boleh
    mentah = teks
      .split(/\r?\n/)
      .map((b) => b.trim())
      .filter(Boolean)
      .map((b) => {
        const [batas, persen] = b.split(/[\s;]+/);
        const angka = (x: string | undefined) => (x ?? "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
        return { batasAtas: !batas || batas === "-" ? null : angka(batas), persen: angka(persen) };
      });
  } else {
    try {
      mentah = JSON.parse(String(dataFormulir.get("lapisan") ?? "[]"));
    } catch {
      throw new Error("Format lapisan tidak valid");
    }
  }
  if (!Array.isArray(mentah) || mentah.length === 0 || mentah.length > 60) throw new Error("Isi 1 sampai 60 lapisan");
  const lapisan = mentah.map((x, i) => {
    const o = x as { batasAtas?: unknown; persen?: unknown };
    const batas = o.batasAtas === null || o.batasAtas === "" || o.batasAtas === undefined ? null : Number(o.batasAtas);
    const persen = Number(o.persen);
    if (batas !== null && (!Number.isFinite(batas) || batas <= 0)) throw new Error(`Lapisan ${i + 1}: batas atas harus angka positif atau kosong`);
    if (!Number.isFinite(persen) || persen < 0 || persen > 100) throw new Error(`Lapisan ${i + 1}: persen harus 0 sampai 100`);
    return { batasAtas: batas, persen };
  });
  for (let i = 0; i < lapisan.length; i++) {
    const terakhir = i === lapisan.length - 1;
    if (terakhir && lapisan[i].batasAtas !== null) throw new Error("Lapisan terakhir harus tanpa batas atas");
    if (!terakhir && lapisan[i].batasAtas === null) throw new Error(`Lapisan ${i + 1}: hanya lapisan terakhir yang boleh tanpa batas atas`);
    if (i > 0 && !terakhir && lapisan[i].batasAtas! <= lapisan[i - 1].batasAtas!) throw new Error(`Lapisan ${i + 1}: batas atas harus naik`);
  }
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('tarif-pph21'))`;
    await pastikanTidakMundur(tx, berlaku);
    const lama = await tx.lapisanTarifPph.count({ where: { tabel, berlakuMulai: berlaku } });
    await tx.lapisanTarifPph.deleteMany({ where: { tabel, berlakuMulai: berlaku } });
    await tx.lapisanTarifPph.createMany({ data: lapisan.map((l, i) => ({ tabel, berlakuMulai: berlaku, urutan: i + 1, batasAtas: l.batasAtas === null ? null : D(l.batasAtas), persen: D(l.persen) })) });
    await catat(tx, pengguna, tabel, `${lama ? "Versi diganti" : "Versi baru"} ${tabel} berlaku ${berlaku.toISOString().slice(0, 10)}: ${lapisan.length} lapisan`, { tabel, berlakuMulai: berlaku.toISOString().slice(0, 10), lapisan });
  });
  revalidatePath("/pengaturan/tarif-pph21");
}

/** Simpan versi baru satu parameter PPh 21. */
export async function simpanParameterPph(dataFormulir: FormData) {
  const pengguna = await wajibOwner();
  const kunci = String(dataFormulir.get("kunci") ?? "");
  if (!(KUNCI_PARAMETER_PPH as readonly string[]).includes(kunci)) throw new Error("Parameter tidak dikenal");
  const berlaku = bacaBerlaku(dataFormulir);
  const nilaiTeks = String(dataFormulir.get("nilai") ?? "").trim();
  if (!/^\d+(\.\d{1,4})?$/.test(nilaiTeks)) throw new Error("Nilai harus angka tanpa minus");
  const nilai = D(nilaiTeks);
  if (kunci.endsWith("_PERSEN") && nilai.gt(200)) throw new Error("Persen terlalu besar");
  const keterangan = String(dataFormulir.get("keterangan") ?? "").trim().slice(0, 200) || null;
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('tarif-pph21'))`;
    await pastikanTidakMundur(tx, berlaku);
    const sebelum = await tx.parameterPph21.findFirst({ where: { kunci, berlakuMulai: { lte: berlaku } }, orderBy: { berlakuMulai: "desc" } });
    await tx.parameterPph21.upsert({ where: { kunci_berlakuMulai: { kunci, berlakuMulai: berlaku } }, create: { kunci, berlakuMulai: berlaku, nilai, keterangan }, update: { nilai, keterangan } });
    await catat(tx, pengguna, kunci, `${kunci} berlaku ${berlaku.toISOString().slice(0, 10)}: ${sebelum ? `${D(sebelum.nilai).toString()} menjadi ` : ""}${nilai.toString()}`, { kunci, berlakuMulai: berlaku.toISOString().slice(0, 10), nilai: nilai.toString(), sebelum: sebelum ? D(sebelum.nilai).toString() : null });
  });
  revalidatePath("/pengaturan/tarif-pph21");
}

export async function simpanVersiTabelPphFormulir(_s: StatusFormulir, f: FormData) {
  return jalankanFormulir(() => simpanVersiTabelPph(f));
}
export async function simpanParameterPphFormulir(_s: StatusFormulir, f: FormData) {
  return jalankanFormulir(() => simpanParameterPph(f));
}
