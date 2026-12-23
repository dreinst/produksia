import Link from "next/link";
import type { BarisBarang } from "@/lib/barangPemasok";

const rp = (n: number | null) => (n === null ? "Belum ada" : `Rp ${n.toLocaleString("id-ID", { maximumFractionDigits: 2 })}`);

/** Tabel barang per pemasok. Kolom NET hanya dirender bila server menyertakan `harga` (Superadmin dan Pemilik). */
export default function TabelBarangPemasok({ baris, denganNet, denganPemasok, kosong }: { baris: BarisBarang[]; denganNet: boolean; denganPemasok: boolean; kosong: string }) {
  return (
    <div className="bungkus-tabel">
      <table className="tabel tabel-kartu min-w-[44rem]">
        <thead>
          <tr>
            <th>Barang</th>
            {denganPemasok && <th>Pemasok</th>}
            <th>Kategori</th>
            <th className="text-right">Jumlah</th>
            <th>Acara</th>
            {denganNet && <><th className="text-right">NET satuan</th><th className="text-right">NET</th></>}
          </tr>
        </thead>
        <tbody>
          {baris.map((b) => (
            <tr key={b.id}>
              <td className="break-words">{b.nama}</td>
              {denganPemasok && <td><Link href={`/data-induk/pemasok/barang?pemasok=${b.pemasokId}`} className="tombol-tautan">{b.pemasok}</Link></td>}
              <td>{b.kategori}</td>
              <td className="text-right angka whitespace-nowrap">{b.jumlah === null ? "-" : `${b.jumlah.toLocaleString("id-ID")} ${b.satuan ?? ""}`.trim()}</td>
              <td>
                <div>
                  {b.acara}
                  {(b.bersama || b.perluDicek) && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {b.perluDicek && <span className="lencana lencana-amber">Perlu dicek</span>}
                      {b.bersama && <span className="lencana lencana-slate">Bersama pemasok lain</span>}
                    </div>
                  )}
                </div>
              </td>
              {denganNet && <><td className="text-right angka whitespace-nowrap">{rp(b.harga?.netSatuan ?? null)}</td><td className="text-right angka whitespace-nowrap">{rp(b.harga?.net ?? null)}</td></>}
            </tr>
          ))}
          {baris.length === 0 && <tr><td colSpan={4 + (denganPemasok ? 1 : 0) + (denganNet ? 2 : 0)} className="kosong">{kosong}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
