import Link from "next/link";
import { NomorDokumen, Rp } from "@/komponen/ui/Lencana";
import type { LaporanUmur } from "@/lib/laporanRekanan";

export default function KelebihanBayar({ laporan, keterangan, tautanFaktur, tautanRetur }: { laporan: LaporanUmur; keterangan: string; tautanFaktur: string; tautanRetur: string }) {
  if (laporan.kelebihan.length === 0) return null;
  return (
    <section className="kartu p-5 space-y-3" aria-label="Kelebihan bayar">
      <div>
        <h2 className="judul-kartu">Kelebihan bayar yang belum dikembalikan {keterangan}</h2>
        <p className="text-sm text-slate-500">Timbul dari retur atas faktur yang sudah dibayar. Catat pengembaliannya di <Link href={tautanRetur} className="tombol-tautan">halaman Retur</Link>.</p>
      </div>
      <ul className="text-sm divide-y divide-slate-100">
        {laporan.kelebihan.map((k) => (
          <li key={k.fakturId} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2">
            <span>{k.nama} · <Link href={`${tautanFaktur}?q=${encodeURIComponent(k.nomor)}`} className="hover:underline"><NomorDokumen nomor={k.nomor} /></Link></span>
            <Rp nilai={k.jumlah} />
          </li>
        ))}
      </ul>
      <dl className="text-sm border-t border-slate-200 pt-3 space-y-1">
        <div className="flex justify-between gap-4"><dt>Total sisa tagihan</dt><dd><Rp nilai={laporan.total} /></dd></div>
        <div className="flex justify-between gap-4"><dt>Kelebihan bayar</dt><dd>- <Rp nilai={laporan.totalKelebihan} /></dd></div>
        <div className="flex justify-between gap-4 font-semibold"><dt>Saldo menurut buku besar</dt><dd><Rp nilai={laporan.total.minus(laporan.totalKelebihan)} /></dd></div>
      </dl>
    </section>
  );
}
