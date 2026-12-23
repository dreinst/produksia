import { Prisma } from "@/prisma-klien/client";
import { netSatuan, type Butir, type DasarHarga, type HargaResmiTampil } from "@/lib/acuanEvent";
import { pastikanMarginSah } from "@/lib/gradeEvent";
import type { Barang } from "@/lib/tabelRab";
import { D, jumlahkan, kali, uang, type Desimal } from "@/lib/uang";

/*
 * Harga resmi rancangan acuan event dan potret persetujuannya. Berkas ini untuk server (memakai Prisma.Decimal).
 *
 * Harga resmi satuan = NET satuan / (1 - margin), dibulatkan KE ATAS menjadi dua angka penting; totalnya jumlah dari
 * jumlah x harga resmi satuan. Pembulatan ini yang menyamarkan NET dan margin dari Admin, jadi harga sebelum
 * dibulatkan tidak boleh dikirim ke peramban untuk peran tanpa grade-event.kelola.
 */

/** Harga resmi satuan. Di bawah Rp100 dibulatkan ke atas ke rupiah bulat. */
export function hargaResmi(net: Desimal | string | number, marginPersen: Desimal | string | number): Desimal {
  const n = uang(net);
  if (n.isNegative()) throw new Error("NET tidak boleh negatif");
  const m = D(marginPersen);
  pastikanMarginSah(m);
  const rupiah = n.mul(100).div(D(100).minus(m)).toDecimalPlaces(0, Prisma.Decimal.ROUND_UP);
  return rupiah.lt(100) ? rupiah : rupiah.toSignificantDigits(2, Prisma.Decimal.ROUND_UP);
}

/** Satu butir di potret persetujuan. Memuat NET, jadi hanya hargaTampilPotret yang boleh dikirim ke peran tanpa NET. */
export type ButirPotret = {
  kunci: string; nama: string; kategori: string; satuan: string; jumlah: number; vendor: string; catatan: string;
  netSatuan: number;
  /** Asal NET untuk catatan baris anggaran, misalnya "median dari 4 data". */
  asalNet: string;
  hargaSatuan: number;
  hargaJumlah: number;
  /** Hanya ada di potret rancangan berbentuk tabel. */
  bagian?: string; ukuran?: string; qty?: number; freq?: number; satuanFreq?: string;
};
export type HitunganResmi = { butir: ButirPotret[]; tanpaHarga: { kunci: string; nama: string }[]; totalNet: Desimal; totalHarga: Desimal };

/** Menghitung butir terpilih saja. Butir tanpa NET dikembalikan di tanpaHarga dan tidak dihitung nol diam-diam. */
export function hitungResmi(butir: readonly Butir[], dasar: DasarHarga, marginPersen: Desimal | string | number): HitunganResmi {
  const hasil: ButirPotret[] = [];
  const tanpaHarga: { kunci: string; nama: string }[] = [];
  for (const b of butir) {
    if (!b.pilih) continue;
    const net = netSatuan(b, dasar);
    if (net === null) { tanpaHarga.push({ kunci: b.kunci, nama: b.nama }); continue; }
    const harga = hargaResmi(net, marginPersen);
    hasil.push({
      kunci: b.kunci, nama: b.nama, kategori: b.kategori, satuan: b.satuan, jumlah: b.jumlah, vendor: b.vendor, catatan: b.catatan,
      netSatuan: net, asalNet: b.netIsi !== null ? "diisi manual" : (b as Barang).asal ? "RAB contoh" : `${dasar} dari ${b.harga!.jumlahData} data`,
      hargaSatuan: harga.toNumber(), hargaJumlah: kali(b.jumlah, harga).toNumber(),
      ...("qty" in b ? (({ bagian, ukuran, qty, freq, satuanFreq }) => ({ bagian, ukuran, qty, freq, satuanFreq }))(b as Barang) : {}),
    });
  }
  return { butir: hasil, tanpaHarga, totalNet: jumlahkan(hasil.map((b) => kali(b.jumlah, b.netSatuan))), totalHarga: jumlahkan(hasil.map((b) => b.hargaJumlah)) };
}

/** Yang boleh dilihat Admin: harga resmi butir terpilih dan totalnya. NET, dasar harga, grade, dan margin tidak ikut. */
export function hargaTampil(h: Pick<HitunganResmi, "butir" | "tanpaHarga" | "totalHarga">): HargaResmiTampil {
  return {
    satuan: Object.fromEntries([...h.butir.map((b) => [b.kunci, b.hargaSatuan] as const), ...h.tanpaHarga.map((b) => [b.kunci, null] as const)]),
    total: h.totalHarga.toNumber(),
  };
}
