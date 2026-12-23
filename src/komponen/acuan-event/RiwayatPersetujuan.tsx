import type { PersetujuanRancangan } from "@/prisma-klien/client";
import type { ButirPotret } from "@/lib/persetujuanAcuan";
import { formatWaktu } from "@/lib/waktu";

const rp = (v: { toString(): string }) => `Rp ${Number(v.toString()).toLocaleString("id-ID", { maximumFractionDigits: 2 })}`;

/** Semua potret persetujuan satu rancangan, terbaru dulu. Memuat NET dan margin: hanya untuk grade-event.kelola. */
export default function RiwayatPersetujuan({ riwayat, berlakuId }: { riwayat: PersetujuanRancangan[]; berlakuId: string | null }) {
  return (
    <section className="kartu space-y-4" aria-labelledby="judul-riwayat" data-panel="riwayat-persetujuan">
      <div>
        <h2 id="judul-riwayat" className="judul-kartu">Riwayat persetujuan</h2>
        <p className="subjudul-kartu">Hanya terlihat oleh Superadmin dan Pemilik. Isinya tidak bisa diubah atau dihapus.</p>
      </div>
      {riwayat.map((p, i) => {
        const butir = p.butir as unknown as ButirPotret[];
        const nyata = Number(p.totalHarga) > 0 ? (1 - Number(p.totalNet) / Number(p.totalHarga)) * 100 : 0;
        return (
          <details key={p.id} className="rounded border border-slate-200 px-4 py-3">
            <summary className="min-h-11 cursor-pointer text-sm">
              <span className="font-semibold text-slate-900">Persetujuan ke-{riwayat.length - i}</span>{" "}
              {p.id === berlakuId ? <span className="lencana lencana-emerald">Berlaku</span> : <span className="lencana lencana-slate">Gugur</span>}
              <span className="mt-1 block text-slate-600">{p.disetujuiOlehNama}, {formatWaktu(p.disetujuiPada)}. Total {rp(p.totalHarga)}, NET {rp(p.totalNet)}, grade {p.gradeKode} margin {Number(p.marginPersen).toLocaleString("id-ID")}% (sebenarnya {nyata.toLocaleString("id-ID", { maximumFractionDigits: 2 })}%).</span>
              {p.totalFee !== null && p.totalPpn !== null && <span className="mt-1 block text-slate-600">Management Fee {Number(p.feePersen).toLocaleString("id-ID")}% {rp(p.totalFee)}, PPN {Number(p.ppnPersen).toLocaleString("id-ID")}% {rp(p.totalPpn)}, Grand Total {rp(p.totalHarga.plus(p.totalFee).plus(p.totalPpn))}.</span>}
            </summary>
            <div className="bungkus-tabel mt-3">
              <table className="tabel tabel-kartu min-w-[48rem]">
                <thead><tr><th>Kebutuhan</th><th className="text-right">Jumlah</th><th>Vendor</th><th className="text-right">NET satuan</th><th className="text-right">Harga satuan</th><th className="text-right">Harga</th></tr></thead>
                <tbody>
                  {butir.map((b) => (
                    <tr key={b.kunci}><td data-label="Kebutuhan">{b.nama}{b.ukuran ? ` (${b.ukuran})` : ""}</td><td data-label="Jumlah" className="text-right angka">{b.qty === undefined ? `${b.jumlah.toLocaleString("id-ID")} ${b.satuan}` : `${b.qty.toLocaleString("id-ID")} ${b.satuan} x ${b.freq!.toLocaleString("id-ID")} ${b.satuanFreq}`}</td><td data-label="Vendor">{b.vendor || "-"}</td><td data-label="NET satuan" className="whitespace-nowrap text-right angka">{rp(b.netSatuan)}</td><td data-label="Harga satuan" className="whitespace-nowrap text-right angka">{rp(b.hargaSatuan)}</td><td data-label="Harga" className="whitespace-nowrap text-right angka">{rp(b.hargaJumlah)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        );
      })}
    </section>
  );
}
