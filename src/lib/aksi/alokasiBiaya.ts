"use server";

import { revalidatePath } from "next/cache";
import { wajibHakAksi } from "@/lib/otentikasi";
import { db } from "@/lib/db";
import { nomorDokumenBerikutnya } from "@/lib/penomoran";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { D, format, jumlahkan, uang } from "@/lib/uang";
import { pastikanAkunMilik, pastikanAkunRinci } from "@/lib/baganAkun";
import { perusahaanDokumenBaru } from "@/lib/perusahaan";
import { bacaProyekId } from "@/lib/proyek";
import { pastikanProyekMilik } from "@/lib/akuntansi";
import { pastikanTahunTerbuka } from "@/lib/tutupBuku";
import { dataDraf, dataLangsungDisetujui, idPenggunaTersimpan, persetujuanWajib } from "@/lib/persetujuan";
import { catatAktivitas } from "@/lib/log";
import { kunciAlokasi, pastikanSaldoCukup, postingAlokasiBiayaProyek } from "@/lib/alokasiBiaya";

type BarisMasuk = { proyekId: string; jumlah: ReturnType<typeof uang>; keterangan: string | null; urutan: number };

function bacaBaris(raw: FormDataEntryValue | null): BarisMasuk[] {
  if (typeof raw !== "string" || !raw.trim()) throw new Error("Isi minimal satu proyek tujuan");
  let isi: unknown;
  try {
    isi = JSON.parse(raw);
  } catch {
    throw new Error("Format baris alokasi tidak valid");
  }
  if (!Array.isArray(isi)) throw new Error("Format baris alokasi tidak valid");
  return (isi as { proyekId?: unknown; jumlah?: unknown; keterangan?: unknown }[])
    .map((r, urutan) => ({
      proyekId: typeof r.proyekId === "string" ? r.proyekId.trim() : "",
      jumlah: uang(r.jumlah as string | number | undefined),
      keterangan: typeof r.keterangan === "string" && r.keterangan.trim() ? r.keterangan.trim().slice(0, 300) : null,
      urutan,
    }))
    .filter((r) => r.proyekId || !r.jumlah.isZero());
}

/**
 * Buat Alokasi Biaya Proyek (tahap 3). Satu akun beban sumber, minimal satu proyek tujuan dengan nominal positif,
 * proyek tidak berulang dan milik perusahaan dokumen. Selama alur persetujuan menyala dokumen dibuat sebagai draf dan
 * jurnalnya dicatat saat disetujui pengguna lain; saldo tanpa proyek diperiksa lagi saat itu.
 */
export async function buatAlokasiBiayaProyek(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("jurnal.buat");
  const perusahaanId = await perusahaanDokumenBaru(dataFormulir);
  const tanggalTeks = String(dataFormulir.get("tanggal") ?? "");
  const tanggal = new Date(`${tanggalTeks}T12:00:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggalTeks) || Number.isNaN(tanggal.getTime())) throw new Error("Tanggal tidak valid");
  if (tanggal.getTime() > Date.now() + 86_400_000) throw new Error("Tanggal tidak boleh di masa depan");
  const akunBebanId = String(dataFormulir.get("akunBebanId") ?? "");
  const akun = akunBebanId ? await db.akun.findUnique({ where: { id: akunBebanId }, select: { kode: true, jenis: true } }) : null;
  if (!akun) throw new Error("Akun beban wajib dipilih");
  if (akun.jenis !== "BEBAN") throw new Error(`Akun ${akun.kode} bukan akun beban; alokasi proyek hanya untuk biaya`);
  await pastikanAkunRinci(db, [akunBebanId]);
  await pastikanAkunMilik(db, [akunBebanId], perusahaanId);
  const keterangan = String(dataFormulir.get("keterangan") ?? "").trim().slice(0, 300) || null;
  const baris = bacaBaris(dataFormulir.get("baris"));
  if (baris.length === 0) throw new Error("Isi minimal satu proyek tujuan");
  if (baris.some((b) => !b.proyekId)) throw new Error("Setiap baris alokasi wajib memilih proyek");
  if (baris.some((b) => !b.jumlah.gt(0))) throw new Error("Jumlah setiap proyek wajib lebih dari nol");
  if (new Set(baris.map((b) => b.proyekId)).size !== baris.length) throw new Error("Satu proyek hanya boleh muncul sekali");
  // proyek perusahaan yang tidak boleh diakses diperlakukan seperti tidak ada (sama dengan bacaProyekId di formulir lain)
  for (const b of baris) {
    const f = new FormData();
    f.set("proyekId", b.proyekId);
    await bacaProyekId(f, db, perusahaanId);
  }
  await pastikanProyekMilik(db, baris.map((b) => b.proyekId), perusahaanId);
  const jumlah = jumlahkan(baris.map((b) => b.jumlah));
  const perluPersetujuan = await persetujuanWajib(db);
  const nomor = await nomorDokumenBerikutnya(db.alokasiBiayaProyek, "ALB");

  await db.$transaction(async (tx) => {
    await pastikanTahunTerbuka(tx, tanggal);
    await kunciAlokasi(tx, perusahaanId, akunBebanId);
    await pastikanSaldoCukup(tx, { perusahaanId, akunBebanId, tanggal, jumlah: D(jumlah) }, akun.kode);
    const d = await tx.alokasiBiayaProyek.create({
      data: {
        nomor,
        perusahaanId,
        tanggal,
        akunBebanId,
        jumlah,
        keterangan,
        dibuatOlehId: idPenggunaTersimpan(pengguna),
        dibuatOlehNama: pengguna.nama,
        ...(perluPersetujuan ? dataDraf(pengguna) : dataLangsungDisetujui(pengguna)),
        baris: { create: baris },
      },
    });
    if (!perluPersetujuan) await postingAlokasiBiayaProyek(tx, d.id);
    await catatAktivitas(tx, pengguna, {
      aksi: "BUAT",
      jenis: "Alokasi Biaya Proyek",
      nomor,
      keterangan: `Akun ${akun.kode}, ${format(jumlah)} ke ${baris.length} proyek${perluPersetujuan ? "; masih draf" : ""}`,
      modul: "proyek",
      entitasId: d.id,
      perusahaanId,
    });
  });
  revalidatePath("/buku-besar/alokasi-proyek");
  revalidatePath("/buku-besar/jurnal");
  if (perluPersetujuan) revalidatePath("/persetujuan");
}

export async function buatAlokasiBiayaProyekFormulir(_s: StatusFormulir, f: FormData) {
  return jalankanFormulir(() => buatAlokasiBiayaProyek(f));
}
