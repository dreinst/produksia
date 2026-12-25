import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import { formatRupiah, formatTanggalPanjang } from "@/lib/cetak/format";
import { identitasCetak, pilihKop } from "@/lib/cetak/kop";
import { KERTAS, KanvasCetak, type Perekam } from "@/lib/cetak/mesin/kanvas";
import { terbilangRupiah } from "@/lib/cetak/terbilang";
import type { IdentitasCetak } from "@/lib/cetak/tipe";
import type { SisiRetur } from "@/lib/pengembalianRetur";
import { D, type Desimal } from "@/lib/uang";

export type BuktiPengembalian = {
  id: string;
  nomor: string;
  tanggal: Date;
  jumlah: Desimal;
  catatan: string | null;
  akun: string;
  nomorRetur: string;
  nomorFaktur: string;
  pihak: string;
  perusahaanId: string;
  sah: boolean;
  identitas: IdentitasCetak;
};

export async function dataBuktiPengembalian(klien: PrismaClient | Prisma.TransactionClient, sisi: SisiRetur, id: string): Promise<BuktiPengembalian | null> {
  const dasar = { akun: { select: { nama: true } }, retur: { select: { nomor: true } }, perusahaan: true } as const;
  const jual = sisi === "jual" ? await klien.pengembalianReturPenjualan.findUnique({ where: { id }, include: { ...dasar, faktur: { select: { nomor: true, nomorCetak: true, pelanggan: { select: { nama: true } } } } } }) : null;
  const beli = sisi === "beli" ? await klien.pengembalianReturPembelian.findUnique({ where: { id }, include: { ...dasar, faktur: { select: { nomor: true, pemasok: { select: { nama: true } } } } } }) : null;
  const d = jual ?? beli;
  if (!d) return null;
  const kop = await pilihKop(klien, d.perusahaanId, null, null);
  return {
    id: d.id,
    nomor: d.nomor,
    tanggal: d.tanggal,
    jumlah: D(d.jumlah),
    catatan: d.catatan,
    akun: d.akun.nama,
    nomorRetur: d.retur.nomor,
    nomorFaktur: jual ? (jual.faktur.nomorCetak ?? jual.faktur.nomor) : d.faktur.nomor,
    pihak: jual ? jual.faktur.pelanggan.nama : beli!.faktur.pemasok.nama,
    perusahaanId: d.perusahaanId,
    sah: d.statusPersetujuan === "DISETUJUI",
    identitas: identitasCetak(kop, d.perusahaan),
  };
}

export async function buatPdfBuktiPengembalian(d: BuktiPengembalian, sisi: SisiRetur, perekam?: Perekam): Promise<Uint8Array> {
  const judul = "Bukti Pengembalian Uang";
  const k = new KanvasCetak({ judul: `${judul} ${d.nomor}`, subjek: judul, penulis: d.identitas.nama, perekam });
  const mm = (v: number) => k.mm(v);
  const tinta = "#1F2937";
  k.aturArea({ atas: mm(19), bawah: mm(19), kiri: mm(19), kanan: mm(19) });
  if (!d.sah) k.stempelStatus("DRAF");
  k.halamanBaru(KERTAS.A4);
  const { kiri: x, lebar } = k.areaIsi;
  const tengah = { x, lebar, warna: tinta, rata: "tengah" as const };
  k.teks(d.identitas.judulMerek || d.identitas.nama, { ...tengah, ukuran: 20, font: "B" });
  const kontak = [d.identitas.alamat, d.identitas.telepon].filter((t): t is string => !!t?.trim()).join(" | ").replace(/\s*\n\s*/g, ", ");
  if (kontak) k.teks(kontak, { ...tengah, ukuran: 9 });
  k.y += mm(6);
  k.teks(judul.toUpperCase(), { ...tengah, ukuran: 14, font: "B" });
  k.teks(`No: ${d.nomor}`, { ...tengah, ukuran: 11 });
  k.y += mm(8);

  const desimal = d.jumlah.isInteger() ? 0 : 2;
  const perusahaan = d.identitas.namaLegal || d.identitas.nama;
  const isian: [string, string][] = [
    ["Tanggal", formatTanggalPanjang(d.tanggal)],
    ["Dibayar oleh", sisi === "jual" ? perusahaan : d.pihak],
    ["Diterima oleh", sisi === "jual" ? d.pihak : perusahaan],
    ["Jumlah", formatRupiah(d.jumlah, "TITIK", desimal)],
    ["Terbilang", terbilangRupiah(d.jumlah, "JUDUL")],
    [sisi === "jual" ? "Dari kas/bank" : "Masuk ke kas/bank", d.akun],
    ["Untuk", `Pengembalian kelebihan bayar atas retur ${d.nomorRetur}, faktur ${d.nomorFaktur}`],
    ...(d.catatan ? [["Catatan", d.catatan] as [string, string]] : []),
  ];
  const lebarLabel = mm(42);
  for (const [label, nilai] of isian) {
    const opsi = { x: x + lebarLabel, lebar: lebar - lebarLabel, ukuran: 11, warna: tinta };
    k.pastikanRuang(Math.min(k.ukur(nilai, opsi).tinggi, mm(60)));
    const y = k.y;
    k.teks(label, { x, y, lebar: lebarLabel, ukuran: 11, font: "B", warna: tinta });
    k.teks(nilai, { ...opsi, font: label === "Jumlah" ? "B" : "R" });
    k.y += mm(2);
  }

  k.y += mm(10);
  k.pastikanRuang(mm(42));
  const kolom = (lebar - mm(10)) / 2;
  const y0 = k.y;
  const perusahaanTtd = d.identitas.penandaTangan ?? d.identitas.nama;
  const ttd: [string, string][] = sisi === "jual" ? [["Yang menyerahkan,", perusahaanTtd], ["Yang menerima,", d.pihak]] : [["Yang menyerahkan,", d.pihak], ["Yang menerima,", perusahaanTtd]];
  ttd.forEach(([peran, nama], i) => {
    const opsi = { x: x + i * (kolom + mm(10)), lebar: kolom, ukuran: 11, warna: tinta, rata: "tengah" as const };
    k.teks(peran, { ...opsi, y: y0 });
    k.teks(nama, { ...opsi, y: y0 + mm(30), font: "B" });
  });
  return k.selesai();
}
