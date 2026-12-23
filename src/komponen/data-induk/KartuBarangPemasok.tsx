import Link from "next/link";
import TabelBarangPemasok from "@/komponen/data-induk/TabelBarangPemasok";
import { bolehLihatNetBarang, muatBarangPemasok } from "@/lib/barangPemasok";
import { db } from "@/lib/db";
import type { PenggunaSesi } from "@/lib/hakAkses";
import { aliasBeda } from "@/lib/namaPemasok";

const BATAS = 20;

/** Ringkasan barang di halaman ubah pemasok; daftar lengkapnya di /data-induk/pemasok/barang?pemasok=id. */
export default async function KartuBarangPemasok({ pemasokId, pengguna }: { pemasokId: string; pengguna: PenggunaSesi }) {
  const [baris, pemasok] = await Promise.all([
    muatBarangPemasok(db, pengguna, { pemasokId }),
    db.pemasok.findUnique({ where: { id: pemasokId }, select: { nama: true, jumlahAcara: true, tahunAcara: true, alias: { select: { nama: true }, orderBy: { nama: "asc" } } } }),
  ]);
  const alias = pemasok ? aliasBeda(pemasok.nama, pemasok.alias) : [];
  return (
    <div className="kartu kartu-tabel" id="barang">
      <div className="kepala-kartu">
        <h2 className="judul-kartu">Barang dari pemasok ini</h2>
        <div className="space-y-1">
          <p className="subjudul-kartu">
            {baris.length > BATAS ? `Menampilkan ${BATAS} dari ${baris.length} baris RAB. ` : "Menurut RAB acara yang pernah dikerjakan. "}
            {baris.length > 0 && <Link href={`/data-induk/pemasok/barang?pemasok=${pemasokId}`} className="tombol-tautan">Lihat semua dan cari</Link>}
          </p>
          {pemasok?.jumlahAcara != null && <p className="subjudul-kartu">{pemasok.jumlahAcara} acara{pemasok.tahunAcara ? ` di ${pemasok.tahunAcara}` : ""} menurut rencana RAB, belum tentu semuanya dipakai.</p>}
          {alias.length > 0 && <p className="subjudul-kartu">Di RAB juga tertulis: {alias.join(", ")}</p>}
        </div>
      </div>
      <TabelBarangPemasok baris={baris.slice(0, BATAS)} denganNet={bolehLihatNetBarang(pengguna)} denganPemasok={false} kosong="Belum ada barang tercatat dari pemasok ini." />
    </div>
  );
}
