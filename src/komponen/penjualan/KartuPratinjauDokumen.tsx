import Link from "next/link";
import { bolehLihatHarga, punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { HAK_CETAK_PENJUALAN, type JenisCetakPenjualan } from "@/lib/cetak/tipe";
import PratinjauPdf from "@/komponen/cetak/PratinjauPdf";
import Ikon from "@/komponen/ui/Ikon";

/** Penanda versi pratinjau: berubah tiap render server, jadi iframe dimuat ulang sesudah aksi di halaman yang sama. */
function versiPratinjau() {
  return Date.now().toString(36);
}

/** Alamat PDF pratinjau: tanpa tanda tangan (ttd=0) supaya tidak tercatat sebagai cetak; unduhan tetap ?unduh=1. */
export function alamatPratinjau(jenis: JenisCetakPenjualan, id: string, versi = versiPratinjau()) {
  return `/cetak/${jenis}/${encodeURIComponent(id)}?ttd=0&v=${versi}`;
}

export type PilihanPratinjau = { kunci: string; label: string; href: string; aktif: boolean };

/**
 * Kartu "Pratinjau dokumen" di halaman detail dokumen penjualan: PDF yang sama dengan hasil cetak (kop dan template
 * bawaan dokumen), supaya Pemilik dan Superadmin bisa memeriksa isi sebelum menyetujui dan Admin melihat hasil
 * suntingannya. Tidak tampil tanpa hak lihat jenis cetak. `pilihan` dipakai pesanan untuk memilih butir termin.
 * Pratinjau tidak bertanda tangan; tanda tangan dan stempel hanya ada di unduhan.
 */
export default function KartuPratinjauDokumen({
  jenis,
  id,
  pengguna,
  judul = "Pratinjau dokumen",
  pilihan,
}: {
  jenis: JenisCetakPenjualan;
  id: string;
  pengguna: PenggunaSesi;
  judul?: string;
  pilihan?: readonly PilihanPratinjau[];
}) {
  if (!punyaHak(pengguna, HAK_CETAK_PENJUALAN[jenis]) || !bolehLihatHarga(pengguna)) return null;
  const src = alamatPratinjau(jenis, id);
  return (
    <section className="kartu space-y-3" aria-label="Pratinjau dokumen" data-uji="kartu-pratinjau">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="judul-kartu">{judul}</h2>
          <p className="petunjuk">Tampilan PDF yang sama dengan hasil cetak, tanpa tanda tangan. Sesudah perubahan disimpan, pratinjau memuat isi terbaru.</p>
        </div>
        <a href={src} target="_blank" rel="noopener" className="tombol tombol-lembut max-lg:hidden">
          <Ikon nama="open_in_new" className="!text-[18px]" />
          Buka di tab baru
        </a>
      </div>
      {pilihan && pilihan.length > 1 && (
        <nav aria-label="Pilih dokumen" className="flex flex-wrap gap-2">
          {pilihan.map((p) => (
            <Link key={p.kunci} href={p.href} scroll={false} aria-current={p.aktif ? "page" : undefined} className={`tombol ${p.aktif ? "tombol-utama" : "tombol-garis"}`}>
              {p.label}
            </Link>
          ))}
        </nav>
      )}
      <PratinjauPdf src={src} judul={judul} />
    </section>
  );
}
