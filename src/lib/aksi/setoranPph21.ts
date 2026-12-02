"use server";

import { revalidatePath } from "next/cache";
import { wajibHakAksi } from "@/lib/otentikasi";
import { db } from "@/lib/db";
import { nomorDokumenBerikutnya } from "@/lib/penomoran";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { D, format } from "@/lib/uang";
import { pastikanAkunMilik } from "@/lib/baganAkun";
import { perusahaanDokumenBaru } from "@/lib/perusahaan";
import { pastikanTahunTerbuka } from "@/lib/tutupBuku";
import { dataLangsungDisetujui, idPenggunaTersimpan, persetujuanWajib } from "@/lib/persetujuan";
import { catatAktivitas } from "@/lib/log";
import { POLA_MASA, POLA_NTPN, postingSetoranPph21, pph21TerutangMasa, setoranMasa } from "@/lib/setoranPph21";

/**
 * Buat Setoran PPh 21 satu masa pajak (keputusan user sesudah tahap 2 no. 4). Wajib NTPN (16 huruf/angka) atau rujukan
 * bukti. Jumlah tidak boleh melebihi PPh 21 terutang masa itu dikurangi setoran lain yang masih berlaku. Selama alur
 * persetujuan menyala, dokumen dibuat sebagai draf dan jurnalnya dicatat saat disetujui pengguna lain.
 */
export async function buatSetoranPph21(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("penggajian.buat");
  const masa = String(dataFormulir.get("masaPajak") ?? "").trim();
  if (!POLA_MASA.test(masa)) throw new Error("Masa pajak wajib dipilih (bulan dan tahun)");
  const tanggalTeks = String(dataFormulir.get("tanggal") ?? "");
  const tanggal = new Date(`${tanggalTeks}T12:00:00`);
  if (!tanggalTeks || Number.isNaN(tanggal.getTime())) throw new Error("Tanggal setor tidak valid");
  if (tanggal.getTime() > Date.now() + 86_400_000) throw new Error("Tanggal setor tidak boleh di masa depan");
  if (tanggalTeks.slice(0, 7) < masa) throw new Error("Tanggal setor tidak boleh sebelum masa pajaknya");
  const jumlahTeks = String(dataFormulir.get("jumlah") ?? "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(jumlahTeks) || !D(jumlahTeks).gt(0)) throw new Error("Jumlah setoran harus angka lebih dari 0");
  const jumlah = D(jumlahTeks);
  const ntpn = String(dataFormulir.get("ntpn") ?? "").trim().toUpperCase().replace(/\s/g, "") || null;
  const bukti = String(dataFormulir.get("bukti") ?? "").trim().slice(0, 200) || null;
  if (ntpn && !POLA_NTPN.test(ntpn)) throw new Error("NTPN harus 16 huruf atau angka");
  if (!ntpn && !bukti) throw new Error("Isi NTPN atau rujukan bukti setor");
  const keterangan = String(dataFormulir.get("keterangan") ?? "").trim().slice(0, 300) || null;
  const perusahaanId = await perusahaanDokumenBaru(dataFormulir);
  const akunKasId = String(dataFormulir.get("akunKasId") ?? "");
  const akunKas = akunKasId ? await db.akun.findUnique({ where: { id: akunKasId } }) : null;
  if (!akunKas?.kasBank) throw new Error("Akun kas/bank wajib dipilih");
  await pastikanAkunMilik(db, [akunKasId], perusahaanId);
  const perluPersetujuan = await persetujuanWajib(db);
  const nomor = await nomorDokumenBerikutnya(db.setoranPph21, "SPP");

  await db.$transaction(async (tx) => {
    await pastikanTahunTerbuka(tx, tanggal);
    // satu masa dikunci per perusahaan supaya dua setoran serentak tidak melampaui terutang bersama-sama
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`setoran-pph21:${perusahaanId}:${masa}`}))`;
    const terutang = await pph21TerutangMasa(tx, perusahaanId, masa);
    const sudah = await setoranMasa(tx, perusahaanId, masa);
    if (jumlah.plus(sudah).gt(terutang)) {
      throw new Error(`Setoran ${format(jumlah)} melebihi sisa PPh 21 masa ${masa}: terutang ${format(terutang)}, sudah tercatat setoran ${format(sudah)}`);
    }
    const d = await tx.setoranPph21.create({
      data: {
        nomor,
        perusahaanId,
        masaPajak: masa,
        tanggal,
        akunKasId,
        jumlah,
        ntpn,
        bukti,
        keterangan,
        dibuatOlehId: idPenggunaTersimpan(pengguna),
        dibuatOlehNama: pengguna.nama,
        ...(perluPersetujuan ? { statusPersetujuan: "DRAFT" as const } : dataLangsungDisetujui(pengguna)),
      },
    });
    if (!perluPersetujuan) await postingSetoranPph21(tx, d.id);
    await catatAktivitas(tx, pengguna, {
      aksi: "BUAT",
      jenis: "Setoran PPh 21",
      nomor,
      keterangan: `Masa ${masa}, ${format(jumlah)}${ntpn ? `, NTPN ${ntpn}` : `, bukti ${bukti}`}${perluPersetujuan ? "; masih draf" : ""}`,
      modul: "sdm",
      entitasId: d.id,
      perusahaanId,
    });
  });
  revalidatePath("/sdm/setoran-pph21");
  revalidatePath("/buku-besar/jurnal");
  if (perluPersetujuan) revalidatePath("/persetujuan");
}

export async function buatSetoranPph21Formulir(_s: StatusFormulir, f: FormData) {
  return jalankanFormulir(() => buatSetoranPph21(f));
}
