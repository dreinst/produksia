import Link from "next/link";
import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { KODE_BARANG_LAIN } from "@/lib/barangLainLain";
import { saringAksesAtauBersama } from "@/lib/perusahaan";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import Ikon from "@/komponen/ui/Ikon";
import KelolaKatalog, { type ItemKelola } from "@/komponen/penjualan/KelolaKatalog";

/*
 * Katalog harga (hak katalog.kelola): kategori dua tingkat dan item untuk penyusunan proposal. Item = Barang & Jasa
 * yang sama dengan data induk, jadi barang stok lama ikut tampil (tanpa kategori bila belum dikelompokkan). Item
 * semua perusahaan yang boleh diakses ditampilkan dengan lencananya, supaya urutan satu kategori selalu lengkap.
 */
export default async function HalamanKatalog() {
  await wajibHak("katalog.kelola");
  const akses = await saringAksesAtauBersama();
  const [kategori, barang] = await Promise.all([
    db.kelompokBarang.findMany({ select: { id: true, nama: true, indukId: true, urutan: true, aktif: true } }),
    db.barang.findMany({
      where: { kode: { not: KODE_BARANG_LAIN }, ...akses },
      select: {
        id: true,
        kode: true,
        nama: true,
        deskripsi: true,
        satuan: true,
        satuanDurasi: true,
        hargaJual: true,
        hargaBelumDitetapkan: true,
        titipanKlien: true,
        keteranganSumber: true,
        aktif: true,
        urutan: true,
        kelompokId: true,
        jenis: true,
        sumber: true,
        perusahaan: { select: { kode: true, warna: true } },
        _count: { select: { komponenPaket: true } },
      },
    }),
  ]);
  const item: ItemKelola[] = barang.map(({ hargaJual, _count, ...b }) => ({ ...b, harga: Number(hargaJual), jumlahKomponen: _count.komponenPaket }));
  return (
    <div className="space-y-6 max-w-6xl">
      <KepalaHalaman
        jejak={[{ label: "Penjualan" }, { label: "Katalog Harga" }]}
        judul="Katalog Harga"
        subjudul="Kategori dan item yang dipilih saat menyusun penawaran atau pesanan. Mengubah harga di sini tidak mengubah dokumen yang sudah tersimpan."
        aksi={
          <Link href="/penjualan/katalog/item/baru" className="tombol tombol-utama min-h-11">
            <Ikon nama="add" className="!text-[18px]" />
            Tambah item
          </Link>
        }
      />
      <KelolaKatalog kategori={kategori} item={item} />
    </div>
  );
}
