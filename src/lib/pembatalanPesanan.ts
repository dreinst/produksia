import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import { D, format, jumlahkan, type Desimal } from "@/lib/uang";

type Klien = PrismaClient | Prisma.TransactionClient;

export type DpHangus = { id: string; nomor: string; tanggal: Date; sisa: Desimal };
export type RencanaBatal = { halangan: string[]; dp: DpHangus[]; total: Desimal; palingAwal: Date; sidik: string };

const daftar = (d: readonly { nomor: string }[]) => d.map((x) => x.nomor).join(", ");

export function sebutDp(dp: readonly DpHangus[]): string {
  return dp.map((u) => `${u.nomor} Rp ${format(u.sisa)}`).join(", ");
}

export async function bacaRencanaBatal(klien: Klien, pesananId: string): Promise<RencanaBatal> {
  const p = await klien.pesananPenjualan.findUniqueOrThrow({
    where: { id: pesananId },
    select: {
      tanggal: true,
      pengiriman: { select: { nomor: true }, orderBy: { nomor: "asc" } },
      faktur: { select: { nomor: true }, orderBy: { nomor: "asc" } },
      rencanaTermin: { where: { ditagihPada: { not: null }, uangMuka: { none: {} } }, select: { label: true }, orderBy: { no: "asc" } },
      uangMuka: { select: { id: true, nomor: true, tanggal: true, jumlah: true, jumlahDipakai: true, statusPersetujuan: true, jurnalId: true }, orderBy: [{ tanggal: "asc" }, { nomor: "asc" }] },
    },
  });
  const belumSah = p.uangMuka.filter((u) => u.statusPersetujuan !== "DISETUJUI" || !u.jurnalId);
  const halangan: string[] = [];
  if (p.faktur.length) halangan.push(`Faktur ${daftar(p.faktur)} masih ada. Hapus faktur itu dulu. Kalau fakturnya memang ditagihkan ke pelanggan, pesanan ini tidak bisa dibatalkan`);
  if (p.pengiriman.length) halangan.push(`Surat jalan ${daftar(p.pengiriman)} masih ada. Hapus surat jalan itu dulu supaya stoknya kembali`);
  if (p.rencanaTermin.length) halangan.push(`Tagihan termin ${p.rencanaTermin.map((t) => t.label).join(", ")} sudah diterbitkan dan belum dibayar. Batalkan tagihannya dulu di halaman pesanan`);
  if (belumSah.length) halangan.push(`Uang muka ${daftar(belumSah)} belum disetujui. Setujui atau hapus uang muka itu dulu`);
  const dp = p.uangMuka.map((u) => ({ id: u.id, nomor: u.nomor, tanggal: u.tanggal, sisa: D(u.jumlah).minus(u.jumlahDipakai) })).filter((u) => u.sisa.gt(0));
  return {
    halangan,
    dp,
    total: jumlahkan(dp.map((u) => u.sisa)),
    palingAwal: [p.tanggal, ...p.uangMuka.map((u) => u.tanggal)].reduce((a, b) => (b > a ? b : a)),
    sidik: dp.map((u) => `${u.nomor}=${u.sisa.toFixed(2)}`).join(";"),
  };
}
