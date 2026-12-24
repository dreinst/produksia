import { cache } from "react";
import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import { db } from "@/lib/db";
import { D, uang, type Desimal } from "@/lib/uang";
import { tahunIniWib } from "@/lib/waktu";

type Klien = PrismaClient | Prisma.TransactionClient;

export type PengaturanPajak = {
  perusahaanId: string;
  nama: string;
  pkp: boolean;
  tarifPpnPersen: Desimal;
  terminHari: number;
  tahunBuku: number;
  akunPpnKeluaranId: string | null;
  akunPpnMasukanId: string | null;
  akunPph23DimukaId: string | null;
  akunPph23DipotongId: string | null;
  pphFinalPersen: Desimal;
  akunBebanPphFinalId: string | null;
  akunHutangPphFinalId: string | null;
};

const UTAMA = "utama";

export const PENGATURAN_BAWAAN: PengaturanPajak = {
  perusahaanId: UTAMA,
  nama: "Produksia",
  pkp: false,
  tarifPpnPersen: D(11),
  terminHari: 14,
  tahunBuku: tahunIniWib(),
  akunPpnKeluaranId: null,
  akunPpnMasukanId: null,
  akunPph23DimukaId: null,
  akunPph23DipotongId: null,
  pphFinalPersen: D("0.5"),
  akunBebanPphFinalId: null,
  akunHutangPphFinalId: null,
};

export function idPengaturan(perusahaanId: string): string {
  return perusahaanId === UTAMA ? "default" : perusahaanId;
}

export const ambilPengaturanPerusahaan = cache(async (klien: Klien = db, perusahaanId: string = UTAMA): Promise<PengaturanPajak> => {
  const utama = perusahaanId === UTAMA;
  const [p, global] = await Promise.all([
    klien.pengaturanPerusahaan.findUnique({ where: utama ? { id: "default" } : { perusahaanId } }),
    utama ? null : klien.pengaturanPerusahaan.findUnique({ where: { id: "default" } }),
  ]);
  const tahunGlobal = (utama ? p : global)?.tahunBuku ?? tahunIniWib();
  if (!p) {
    if (utama) return PENGATURAN_BAWAAN;
    const perusahaan = await klien.perusahaan.findUnique({ where: { id: perusahaanId }, select: { nama: true } });
    if (!perusahaan) throw new Error("Perusahaan tidak ditemukan");
    return {
      ...PENGATURAN_BAWAAN,
      perusahaanId,
      nama: perusahaan.nama,
      tahunBuku: tahunGlobal,
      akunPpnKeluaranId: global?.akunPpnKeluaranId ?? null,
      akunPpnMasukanId: global?.akunPpnMasukanId ?? null,
      akunPph23DimukaId: global?.akunPph23DimukaId ?? null,
      akunPph23DipotongId: global?.akunPph23DipotongId ?? null,
      akunBebanPphFinalId: global?.akunBebanPphFinalId ?? null,
      akunHutangPphFinalId: global?.akunHutangPphFinalId ?? null,
    };
  }
  return {
    perusahaanId,
    nama: p.nama,
    pkp: p.pkp,
    tarifPpnPersen: D(p.tarifPpnPersen),
    terminHari: p.terminHari,
    tahunBuku: tahunGlobal,
    akunPpnKeluaranId: p.akunPpnKeluaranId,
    akunPpnMasukanId: p.akunPpnMasukanId,
    akunPph23DimukaId: p.akunPph23DimukaId,
    akunPph23DipotongId: p.akunPph23DipotongId,
    pphFinalPersen: D(p.pphFinalPersen),
    akunBebanPphFinalId: p.akunBebanPphFinalId,
    akunHutangPphFinalId: p.akunHutangPphFinalId,
  };
});

export function pesanAkunPajakBelumDiatur(label: string, namaPerusahaan: string): string {
  return `${label} belum diatur untuk ${namaPerusahaan} (Pengaturan > Perusahaan & Pajak > ${namaPerusahaan})`;
}

export function bacaTarifPpn(nilai: FormDataEntryValue | null, pengaturan: PengaturanPajak): Desimal {
  const teks = typeof nilai === "string" ? nilai.trim() : "";
  const tarif = teks === "" ? (pengaturan.pkp ? pengaturan.tarifPpnPersen : D(0)) : uang(teks);
  if (tarif.isNegative() || tarif.gt(100)) throw new Error("Tarif PPN harus antara 0 dan 100 persen");
  if (tarif.gt(0) && !pengaturan.pkp) throw new Error(`Perusahaan ${pengaturan.nama} belum PKP. Aktifkan di Pengaturan > Perusahaan & Pajak > ${pengaturan.nama}`);
  return tarif;
}

export function hitungPpn(dpp: Desimal, tarifPersen: Desimal): Desimal {
  return uang(dpp.mul(tarifPersen).div(100));
}

export function tanggalJatuhTempo(terminHari: number, dari: Date = new Date()): Date {
  return new Date(dari.getTime() + terminHari * 24 * 60 * 60 * 1000);
}
