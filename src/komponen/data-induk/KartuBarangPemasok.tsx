import Link from "next/link";
import TabelBarangPemasok from "@/komponen/data-induk/TabelBarangPemasok";
import { bolehLihatNetBarang, muatBarangPemasok } from "@/lib/barangPemasok";
import { db } from "@/lib/db";
import type { PenggunaSesi } from "@/lib/hakAkses";

const BATAS = 20;

/** Ringkasan barang di halaman ubah pemasok; daftar lengkapnya di /data-induk/pemasok/barang?pemasok=id. */
export default async function KartuBarangPemasok({ pemasokId, pengguna }: { pemasokId: string; pengguna: PenggunaSesi }) {
  const baris = await muatBarangPemasok(db, pengguna, { pemasokId });
  return (
    <div className="kartu kartu-tabel" id="barang">
      <div className="kepala-kartu">
        <h2 className="judul-kartu">Barang dari pemasok ini</h2>
        <p className="subjudul-kartu">
          {baris.length > BATAS ? `Menampilkan ${BATAS} dari ${baris.length} baris RAB. ` : "Menurut RAB acara yang pernah dikerjakan. "}
          {baris.length > 0 && <Link href={`/data-induk/pemasok/barang?pemasok=${pemasokId}`} className="tombol-tautan">Lihat semua dan cari</Link>}
        </p>
      </div>
      <TabelBarangPemasok baris={baris.slice(0, BATAS)} denganNet={bolehLihatNetBarang(pengguna)} denganPemasok={false} kosong="Belum ada barang tercatat dari pemasok ini." />
    </div>
  );
}
