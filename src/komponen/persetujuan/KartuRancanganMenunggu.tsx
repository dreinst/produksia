import Link from "next/link";
import { db } from "@/lib/db";
import { punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { saringAksesPerusahaan } from "@/lib/perusahaan";
import { LencanaPersetujuan } from "@/komponen/ui/Lencana";
import { formatTanggal } from "@/lib/waktu";

/**
 * Rancangan RAB acuan event yang menunggu Pemilik, di halaman Persetujuan. Tampil bagi pemegang acuan-event.kelola di
 * perusahaan yang boleh diaksesnya, tanpa harga. Menyetujui dan mengembalikan dilakukan di halaman rancangannya, karena
 * Pemilik perlu memeriksa butir dan harganya dulu.
 */
export default async function KartuRancanganMenunggu({ pengguna }: { pengguna: PenggunaSesi }) {
  if (!punyaHak(pengguna, "acuan-event.kelola")) return null;
  const daftar = await db.rancanganEvent.findMany({
    where: { AND: [await saringAksesPerusahaan(pengguna), { statusPersetujuan: "MENUNGGU" }] },
    orderBy: { diajukanPada: "asc" },
    select: { id: true, nama: true, peserta: true, hari: true, titik: true, statusPersetujuan: true, diajukanPada: true, acuan: { select: { nama: true } }, perusahaan: { select: { nama: true } }, diajukanOleh: { select: { nama: true } } },
  });
  if (daftar.length === 0) return null;
  const pemeriksa = punyaHak(pengguna, "grade-event.kelola");
  return (
    <div className="kartu kartu-tabel" id="rancangan-rab">
      <div className="kepala-kartu">
        <h2 className="judul-kartu">{daftar.length} rancangan RAB menunggu Pemilik</h2>
        <p className="subjudul-kartu">{pemeriksa ? "Buka rancangannya untuk memeriksa harga, lalu setujui atau kembalikan." : "Pemilik memeriksa rancangan ini. Kamu bisa menariknya kembali dari halaman rancangan."}</p>
      </div>
      <div className="bungkus-tabel">
        <table className="tabel tabel-kartu min-w-[46rem]">
          <thead><tr><th>Rancangan</th><th>Perusahaan</th><th>Skala</th><th>Diajukan oleh</th><th>Status</th><th>Tindakan</th></tr></thead>
          <tbody>
            {daftar.map((r) => (
              <tr key={r.id}>
                <td><div><div className="font-semibold text-slate-900">{r.nama}</div><div className="text-xs font-normal text-slate-500">{r.acuan.nama}</div></div></td>
                <td>{r.perusahaan.nama}</td>
                <td>{r.peserta.toLocaleString("id-ID")} peserta, {r.hari} hari, {r.titik.toLocaleString("id-ID")} titik</td>
                <td>{r.diajukanOleh?.nama ?? "-"}{r.diajukanPada ? `, ${formatTanggal(r.diajukanPada)}` : ""}</td>
                <td><LencanaPersetujuan status={r.statusPersetujuan} /></td>
                <td><Link href={`/proyek/acuan-event/${r.id}`} className="tombol tombol-garis tombol-kecil">{pemeriksa ? "Periksa" : "Buka"}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
