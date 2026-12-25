import type { GayaAngka, GayaEntitas, JenisAsetKop, TataLetakCetak, UkuranKertas } from "@/prisma-klien/enums";
import type { Hak } from "@/lib/hakAkses";
import type { Desimal } from "@/lib/uang";

export type JenisCetakPenjualan = "penawaran" | "faktur" | "kwitansi" | "kwitansi-dp" | "tagihan-termin";

export const JENIS_CETAK_PENJUALAN: readonly JenisCetakPenjualan[] = ["penawaran", "faktur", "kwitansi", "kwitansi-dp", "tagihan-termin"];

export const HAK_CETAK_PENJUALAN: Record<JenisCetakPenjualan, Hak> = {
  penawaran: "penawaran.lihat",
  faktur: "faktur.lihat",
  kwitansi: "penerimaan.lihat",
  "kwitansi-dp": "uang-muka.lihat",
  "tagihan-termin": "pesanan.lihat",
};

export function jenisCetakPenjualanSah(nilai: string | null | undefined): nilai is JenisCetakPenjualan {
  return (JENIS_CETAK_PENJUALAN as readonly string[]).includes(nilai ?? "");
}

export type ModeDokumenCetak = "STANDAR" | "EVENT";
export type TampilanEventCetak = "RINCI" | "RINGKAS";
export type JenisPotongan = "NOMINAL" | "PERSEN";

export type KepadaCetak = { nama: string; up: string | null; alamat: string | null; telepon: string | null; email: string | null; npwp: string | null };
export type EventCetak = { mode: ModeDokumenCetak; tampilan: TampilanEventCetak; namaEvent: string | null; venue: string | null; tanggalEvent: string | null };

export type DokumenCetakPenjualan = {
  jenis: JenisCetakPenjualan;
  id: string;
  perusahaanId: string;
  kopSuratId: string | null;
  nomorTampil: string;
  nomorInternal: string;
  draf: boolean;
  judul: string | null;
  tanggal: Date;
  tanggalKedua: { label: "Berlaku sampai" | "Jatuh tempo"; tanggal: Date } | null;
  referensi: string | null;
  kepada: KepadaCetak;
  surat: { perihal: string | null; lampiran: string | null; teksPembuka: string | null; teksPenutup: string | null };
  event: EventCetak;
  baris: {
    no: number;
    bagian: string | null;
    nama: string;
    deskripsi: string | null;
    jumlah: string;
    satuan: string;
    frekuensi: string;
    satuanFrekuensi: string | null;
    harga: string;
    subtotal: string;
    keterangan: string | null;
  }[];
  ringkasan: {
    subtotal: string;
    jenisDiskon: JenisPotongan;
    nilaiDiskon: string;
    diskon: string;
    jenisFee: JenisPotongan;
    nilaiFee: string;
    fee: string;
    dpp: string;
    ppnPersen: string;
    ppn: string;
    total: string;
    uangMuka: string;
    terbayar: string;
    retur: string;
    dikembalikan: string;
    sisa: string;
    addOn: { nilai: string; keterangan: string | null } | null;
  };
  uangMukaDipakai: { nomor: string; labelTermin: string | null; jumlah: string }[];
  termin: { no: number; label: string; persen: string; jumlah: string; jumlahBruto: string; jatuhTempo: Date | null; status: string; ditagih?: boolean }[];
  konteksTermin: {
    no: number;
    jumlahButir: number;
    label: string;
    persen: string;
    jumlah: string;
    jumlahBruto: string;
    nilaiKontrakBruto: string;
    dibayarSebelumnya: string | null;
    sisaSetelahTermin: string;
    nomorPesanan: string;
  } | null;
  kwitansi: { terimaDari: string; jumlah: string; potonganPajak: string; keperluan: string; metodeBayar: string; untukDokumen: string | null } | null;
  catatan: string | null;
  catatanKanan: string | null;
  syaratPembayaran: string | null;
  infoBank: string | null;
  namaPelanggan?: string | null;
};

export type JenisCetak = JenisCetakPenjualan;

export type BarisCetak = {
  no: number;
  nama: string;
  deskripsi: string | null;
  bagian: string | null;
  keterangan: string | null;
  jumlah: Desimal;
  satuan: string;
  frekuensi: Desimal;
  satuanFrekuensi: string | null;
  harga: Desimal;
  nilai: Desimal;
};

export type RingkasanNilai = {
  subtotal: Desimal;
  diskon: Desimal;
  diskonPersen: Desimal | null;
  fee: Desimal;
  feePersen: Desimal | null;
  dpp: Desimal;
  ppnPersen: Desimal;
  ppn: Desimal;
  total: Desimal;
  uangMuka: Desimal;
  terbayar: Desimal;
  retur: Desimal;
  dikembalikan: Desimal;
  sisa: Desimal;
  addOn: { nilai: Desimal; keterangan: string | null } | null;
};

export type DokumenCetak = {
  jenis: JenisCetak;
  id: string;
  perusahaanId: string;
  kopSuratId: string | null;
  nomorTampil: string;
  nomorInternal: string;
  draf: boolean;
  judul: string | null;
  tanggal: Date;
  tanggalKedua: { label: "Berlaku sampai" | "Jatuh tempo"; tanggal: Date } | null;
  referensi: string | null;
  kepada: KepadaCetak;
  surat: {
    perihal: string | null;
    lampiran: string | null;
    teksPembuka: string | null;
    teksPenutup: string | null;
    catatan: string | null;
    catatanKanan: string | null;
    syaratPembayaran: string | null;
    infoBank: string | null;
  };
  event: EventCetak;
  baris: BarisCetak[];
  ringkasan: RingkasanNilai;
  skemaTermin: { no: number; label: string; persen: Desimal; jumlahBruto: Desimal; jatuhTempo: Date | null }[];
  konteksTermin: null | {
    no: number;
    jumlahButir: number;
    label: string;
    persen: Desimal;
    jumlah: Desimal;
    jumlahBruto: Desimal;
    nilaiKontrakBruto: Desimal;
    dibayarSebelumnya: Desimal | null;
    sisaSetelahTermin: Desimal;
    nomorPesanan: string;
  };
  uangMukaDipakai: { nomor: string; labelTermin: string | null; jumlah: Desimal }[];
  kwitansi: null | { terimaDari: string; jumlah: Desimal; potonganPajak: Desimal; keperluan: string; metodeBayar: string; untukDokumen: string | null };
  lampiranItem: BarisCetak[];
};

export type IdentitasCetak = {
  nama: string;
  namaLegal: string;
  judulMerek: string;
  alamat: string | null;
  kota: string | null;
  telepon: string | null;
  email: string | null;
  website: string | null;
  instagram: string | null;
  npwp: string | null;
  namaBank: string | null;
  cabangBank: string | null;
  nomorRekening: string | null;
  atasNamaRekening: string | null;
  penandaTangan: string | null;
  jabatanPenandaTangan: string | null;
  teksKepala: string | null;
  facebook: string | null;
  alamatKaki: string | null;
  teksKaki: string | null;
  singkatanBank: string | null;
  catatanBank: string | null;
  teksSalam: string;
  namaKontak: string | null;
  teleponKontak: string | null;
};

export type TemaCetak = {
  warnaAksen: string;
  warnaUtama: string;
  warnaSekunder: string;
  warnaLembut: string;
  warnaTinta: string;
  gayaAngka: GayaAngka;
  desimal: 0 | 2;
  tampilLogo: boolean;
  tampilWatermark: boolean;
  gayaEntitas: GayaEntitas | null;
  aset: Partial<Record<JenisAsetKop, Uint8Array>>;
};

export type OpsiCetak = { kopId: string | null; ukuran: "A4" | "A5" | "A5L" | null; ttd: boolean | null; tampilan: TampilanEventCetak | null };

export type HasilPdf = { isi: Uint8Array; namaBerkas: string; judul: string; ukuran: UkuranKertas; tataLetak: TataLetakCetak; kopSuratId: string | null; tandaTangan: boolean };
