"use server";

import { pastikanHak, wajibHakAksi } from "@/lib/otentikasi";
import type { PenggunaSesi } from "@/lib/hakAkses";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { nomorDokumenTerkunci } from "@/lib/penomoran";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { bacaProyekId } from "@/lib/proyek";
import { dataLangsungDisetujui } from "@/lib/persetujuan";
import { wajibRupiah } from "@/lib/mataUang";
import { ambilPengaturanPerusahaan, bacaTarifPpn } from "@/lib/pengaturanPerusahaan";
import { PESAN_DATA_TIDAK_ADA, pastikanBarangMilik, pastikanTerakses, perusahaanDokumenBaru } from "@/lib/perusahaan";
import { KOLOM_SALIN_BARIS, KOLOM_SALIN_PENAWARAN_KE_PESANAN, salinKolom } from "@/lib/penjualan/salinDokumen";
import { KOLOM_TEKS_PENAWARAN, KOLOM_TEKS_PESANAN, adaBarisBebas, bacaBarisDokumen, bacaBerlakuSampai, bacaModeDokumen, bacaNilaiAddOn, bacaTampilanEvent, bacaTeksDokumen, dataBarisDokumen, barisBerbarang, periksaHakBarisBebas, periksaHargaNego, pastikanBarangBolehDijual, pastikanKopSuratDokumen, rapikanTeks, type BarisDokumen as BarisDokumenPenjualan } from "@/lib/penjualan/isianDokumen";
import { bacaRingkasanDokumen } from "@/lib/penjualan/nilaiDokumen";
import { bacaRencanaTermin, dataButirTermin, periksaBrutoRencana, salinButirKePesanan, selesaikanRencana } from "@/lib/rencanaTermin";
import type { KlienTransaksi } from "@/lib/nomorCetak";
import { isiBarangLainLain, pastikanBarangLainLain } from "@/lib/barangLainLain";
import { catatAktivitasLead, tautanLeadNotifikasi } from "@/lib/crm/aktivitas";
import { pastikanLeadUntukPenawaran } from "@/lib/crm/konversi";
import type { StatusKomersial } from "@/prisma-klien/enums";
import { pastikanFeeTidakNegatif, bacaNomorCetakIsian, nomorCetakDokumen, tulisBernomor, kopIsian } from "@/lib/penjualan/isianAksi";

const LABEL_STATUS_KOMERSIAL: Record<StatusKomersial, string> = {
  DRAF: "Draf",
  TERKIRIM: "Terkirim",
  DITERIMA: "Diterima",
  DITOLAK: "Ditolak",
  KEDALUWARSA: "Kedaluwarsa",
};

async function bacaDokumenAkar(pengguna: PenggunaSesi, dataFormulir: FormData, dokumen: "penawaran" | "pesanan") {
  const pelangganId = String(dataFormulir.get("pelangganId") ?? "");
  if (!pelangganId) throw new Error("Pelanggan wajib dipilih");
  const mode = bacaModeDokumen(dataFormulir.get("mode"));
  const daftarBaris = bacaBarisDokumen(dataFormulir, { mode });
  await periksaHakBarisBebas(db, pengguna, daftarBaris);
  const berbarang = barisBerbarang(daftarBaris);
  await periksaHargaNego(db, pengguna, berbarang);
  await pastikanBarangBolehDijual(db, berbarang.map((l) => l.barangId));
  const perusahaanId = await perusahaanDokumenBaru(dataFormulir);
  await pastikanBarangMilik(db, berbarang.map((l) => l.barangId), perusahaanId);
  const proyekId = await bacaProyekId(dataFormulir, db, perusahaanId);

  const ringkasan = bacaRingkasanDokumen(dataFormulir, daftarBaris, dokumen);
  pastikanFeeTidakNegatif(ringkasan.fee);
  const [pengaturan, pengaturanDokumen] = await Promise.all([
    ambilPengaturanPerusahaan(db, perusahaanId),
    db.pengaturanDokumenPenjualan.findUnique({ where: { perusahaanId }, select: { tampilanEvent: true } }),
  ]);
  const ppnPersen = bacaTarifPpn(dataFormulir.get("ppnPersen"), pengaturan);
  const tampilanEvent = bacaTampilanEvent(dataFormulir.get("tampilanEvent"), pengaturanDokumen?.tampilanEvent ?? "RINCI");
  const rencana = selesaikanRencana(bacaRencanaTermin(dataFormulir), ringkasan.total);
  periksaBrutoRencana(rencana, ppnPersen);
  const kopSuratId = kopIsian(dataFormulir);
  return { pelangganId, mode, daftarBaris, perusahaanId, proyekId, ringkasan, ppnPersen, tampilanEvent, rencana, kopSuratId };
}

function dataKepalaAkar(a: Awaited<ReturnType<typeof bacaDokumenAkar>>) {
  const r = a.ringkasan;
  return {
    perusahaanId: a.perusahaanId,
    pelangganId: a.pelangganId,
    proyekId: a.proyekId,
    total: r.total,
    mode: a.mode,
    tampilanEvent: a.tampilanEvent,
    jenisDiskon: r.jenisDiskon,
    nilaiDiskon: r.nilaiDiskon,
    diskon: r.diskon,
    jenisFee: r.jenisFee,
    nilaiFee: r.nilaiFee,
    fee: r.fee,
    ppnPersen: a.ppnPersen,
  };
}

async function selesaikanBaris(tx: KlienTransaksi, baris: readonly BarisDokumenPenjualan[]) {
  if (!adaBarisBebas(baris)) return baris as (BarisDokumenPenjualan & { barangId: string })[];
  return isiBarangLainLain(baris, await pastikanBarangLainLain(tx));
}

function dataBarisPesanan(baris: readonly (BarisDokumenPenjualan & { barangId: string })[]) {
  return dataBarisDokumen(baris).map((l) => ({
    barangId: l.barangId,
    jumlah: l.jumlah,
    harga: l.harga,
    frekuensi: l.frekuensi,
    satuanFrekuensi: l.satuanFrekuensi,
    bagian: l.bagian,
    urutan: l.urutan,
    nama: l.nama,
    deskripsi: l.deskripsi,
    satuan: l.satuan,
    keterangan: l.keterangan,
  }));
}

export async function buatPenawaran(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("penawaran.buat");
  await wajibRupiah(db, dataFormulir);
  const akar = await bacaDokumenAkar(pengguna, dataFormulir, "penawaran");
  const leadId = rapikanTeks(dataFormulir.get("leadId"));
  if (leadId) pastikanHak(pengguna, "lead.lihat");
  const teks = bacaTeksDokumen(dataFormulir, KOLOM_TEKS_PENAWARAN);
  const nilaiAddOn = bacaNilaiAddOn(dataFormulir.get("nilaiAddOn"));
  const berlakuSampai = bacaBerlakuSampai(dataFormulir.get("berlakuSampai"), { saatBuat: true });
  const nomorCetakManual = await bacaNomorCetakIsian(dataFormulir, "penawaran", akar.perusahaanId);
  const tanggal = new Date();

  await db.$transaction(async (tx) => {
    if (leadId) await pastikanLeadUntukPenawaran(tx, leadId, akar.perusahaanId);
    const kopSuratId = await pastikanKopSuratDokumen(tx, akar.kopSuratId, akar.perusahaanId);
    const baris = await selesaikanBaris(tx, akar.daftarBaris);
    const nomorCetak = await nomorCetakDokumen(tx, nomorCetakManual, { perusahaanId: akar.perusahaanId, jenis: "penawaran", tanggal });
    const nomor = await nomorDokumenTerkunci(tx, tx.penawaranPenjualan, "PNW");
    const penawaran = await tulisBernomor(nomorCetak, () =>
      tx.penawaranPenjualan.create({
        data: {
          nomor,
          tanggal,
          ...dataKepalaAkar(akar),
          ...teks,
          nilaiAddOn,
          berlakuSampai,
          kopSuratId,
          leadId,
          nomorCetak,
          ...dataLangsungDisetujui(pengguna),
          baris: { create: dataBarisDokumen(baris) },
          rencanaTermin: { create: dataButirTermin(akar.rencana, akar.perusahaanId) },
        },
        select: { id: true },
      }),
    );
    if (leadId) await catatAktivitasLead(tx, { leadId, jenis: "PENAWARAN_DIBUAT", meta: { penawaranId: penawaran.id, nomor }, pengguna });
  });

  revalidatePath("/penjualan/penawaran");
  const tautanLead = leadId ? tautanLeadNotifikasi(leadId) : null;
  if (tautanLead) revalidatePath(tautanLead);
  redirect(tautanLead ?? "/penjualan/penawaran");
}

export async function konversiPenawaranKePesanan(penawaranId: string) {
  const pengguna = await wajibHakAksi("pesanan.buat");
  const penawaran = await pastikanTerakses(
    await db.penawaranPenjualan.findUnique({ where: { id: penawaranId }, select: { id: true, nomor: true, status: true, statusKomersial: true, perusahaanId: true } }),
    PESAN_DATA_TIDAK_ADA,
    pengguna,
  );
  if (penawaran.status === "DIKONVERSI") throw new Error("Penawaran sudah dikonversi");
  if (penawaran.statusKomersial === "DITOLAK" || penawaran.statusKomersial === "KEDALUWARSA") {
    throw new Error(`Penawaran ${penawaran.nomor} berstatus ${LABEL_STATUS_KOMERSIAL[penawaran.statusKomersial]}; ubah statusnya dulu bila klien jadi setuju`);
  }


  await db.$transaction(async (tx) => {
    const { count } = await tx.penawaranPenjualan.updateMany({
      where: { id: penawaran.id, status: { not: "DIKONVERSI" }, statusKomersial: { notIn: ["DITOLAK", "KEDALUWARSA"] } },
      data: { status: "DIKONVERSI", statusKomersial: "DITERIMA", statusKomersialPada: new Date() },
    });
    if (count !== 1) {
      const kini = await tx.penawaranPenjualan.findUnique({ where: { id: penawaran.id }, select: { status: true, statusKomersial: true } });
      if (kini && kini.status !== "DIKONVERSI" && (kini.statusKomersial === "DITOLAK" || kini.statusKomersial === "KEDALUWARSA")) {
        throw new Error(`Penawaran ${penawaran.nomor} berstatus ${LABEL_STATUS_KOMERSIAL[kini.statusKomersial]}; ubah statusnya dulu bila klien jadi setuju`);
      }
      throw new Error("Penawaran sudah dikonversi");
    }
    const isi = await tx.penawaranPenjualan.findUniqueOrThrow({
      where: { id: penawaran.id },
      include: { baris: { orderBy: [{ urutan: "asc" }, { id: "asc" }] }, rencanaTermin: true },
    });
    const nomor = await nomorDokumenTerkunci(tx, tx.pesananPenjualan, "PSJ");
    await tx.pesananPenjualan.create({
      data: {
        nomor,
        penawaranId: isi.id,
        ...salinKolom(isi, KOLOM_SALIN_PENAWARAN_KE_PESANAN),
        ...dataLangsungDisetujui(pengguna),
        baris: { create: isi.baris.map((l) => salinKolom(l, KOLOM_SALIN_BARIS)) },
        rencanaTermin: { create: salinButirKePesanan(isi.rencanaTermin) },
      },
    });
  });

  revalidatePath("/penjualan/penawaran");
  revalidatePath("/penjualan/pesanan");
  redirect("/penjualan/pesanan");
}

export async function buatPesanan(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("pesanan.buat");
  await wajibRupiah(db, dataFormulir);
  const akar = await bacaDokumenAkar(pengguna, dataFormulir, "pesanan");
  const teks = bacaTeksDokumen(dataFormulir, KOLOM_TEKS_PESANAN);

  const pesanan = await db.$transaction(async (tx) => {
    const kopSuratId = await pastikanKopSuratDokumen(tx, akar.kopSuratId, akar.perusahaanId);
    const baris = await selesaikanBaris(tx, akar.daftarBaris);
    const nomor = await nomorDokumenTerkunci(tx, tx.pesananPenjualan, "PSJ");
    return tx.pesananPenjualan.create({
      data: {
        nomor,
        ...dataKepalaAkar(akar),
        ...teks,
        kopSuratId,
        ...dataLangsungDisetujui(pengguna),
        baris: { create: dataBarisPesanan(baris) },
        rencanaTermin: { create: dataButirTermin(akar.rencana, akar.perusahaanId) },
      },
      select: { id: true },
    });
  });

  revalidatePath("/penjualan/pesanan");
  if (String(dataFormulir.get("lanjut") ?? "") === "faktur") redirect(`/penjualan/faktur/baru?pesananId=${pesanan.id}`);
  redirect("/penjualan/pesanan");
}

export async function buatPenawaranFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatPenawaran(dataFormulir));
}
export async function konversiPenawaranKePesananFormulir(penawaranId: string) {
  return jalankanFormulir(() => konversiPenawaranKePesanan(penawaranId));
}
export async function buatPesananFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatPesanan(dataFormulir));
}
