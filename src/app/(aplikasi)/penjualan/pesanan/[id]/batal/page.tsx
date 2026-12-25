import Link from "next/link";
import { notFound } from "next/navigation";
import FormulirAksi from "@/komponen/FormulirAksi";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import { Rp } from "@/komponen/ui/Lencana";
import { batalkanPesananFormulir } from "@/lib/aksi/pembatalanPesanan";
import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { bacaRencanaBatal, sebutDp } from "@/lib/pembatalanPesanan";
import { bolehAksesPerusahaan } from "@/lib/perusahaan";
import { format } from "@/lib/uang";
import { formatTanggal, hariIniWib, tanggalIso } from "@/lib/waktu";

export default async function HalamanBatalkanPesanan({ params }: { params: Promise<{ id: string }> }) {
  await wajibHak("pembatalan-pesanan.buat");
  const { id } = await params;
  const p = await db.pesananPenjualan.findUnique({ where: { id }, select: { id: true, nomor: true, status: true, perusahaanId: true, pelanggan: { select: { nama: true } }, perusahaan: { select: { nama: true } } } });
  if (!p || !(await bolehAksesPerusahaan(p.perusahaanId))) notFound();
  const { halangan, dp, total, palingAwal, sidik } = await bacaRencanaBatal(db, id);
  const alasanTolak = p.status === "DIBATALKAN" ? [`${p.nomor} sudah dibatalkan`] : halangan;

  return (
    <div className="space-y-6 max-w-2xl">
      <KepalaHalaman
        jejak={[{ label: "Penjualan" }, { label: "Pesanan", href: "/penjualan/pesanan" }, { label: p.nomor, href: `/penjualan/pesanan/${p.id}` }, { label: "Batalkan" }]}
        judul={`Batalkan Pesanan ${p.nomor}`}
        subjudul={`${p.pelanggan.nama} · ${p.perusahaan.nama}`}
        aksi={<Link href={`/penjualan/pesanan/${p.id}`} className="tombol tombol-garis">Kembali ke pesanan</Link>}
      />
      {alasanTolak.length > 0 ? (
        <div className="kartu space-y-3" data-uji="halangan-batal">
          <h2 className="judul-kartu">Pesanan ini belum bisa dibatalkan</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
            {alasanTolak.map((h) => <li key={h}>{h}.</li>)}
          </ul>
        </div>
      ) : (
        <FormulirAksi
          aksi={batalkanPesananFormulir}
          pesanKonfirmasi={dp.length ? `Batalkan ${p.nomor}? ${sebutDp(dp)} menjadi pendapatan dan tidak dikembalikan ke pelanggan.` : `Batalkan ${p.nomor}?`}
          className="kartu flex flex-col gap-4"
        >
          <input type="hidden" name="pesananId" value={p.id} />
          <input type="hidden" name="dp" value={sidik} />
          {dp.length > 0 ? (
            <div className="rounded border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 space-y-2" data-uji="dp-hangus">
              <p>Uang muka ini akan menjadi pendapatan dan tidak dikembalikan ke pelanggan:</p>
              <ul className="space-y-1">
                {dp.map((u) => (
                  <li key={u.id} className="flex flex-wrap justify-between gap-x-4">
                    <span>{u.nomor} · {formatTanggal(u.tanggal)}</span>
                    <strong>Rp <Rp nilai={u.sisa} /></strong>
                  </li>
                ))}
              </ul>
              <p className="flex flex-wrap justify-between gap-x-4 border-t border-amber-200 pt-2">
                <span>Jumlah</span>
                <strong>Rp <Rp nilai={total} /></strong>
              </p>
            </div>
          ) : (
            <p className="text-sm text-slate-600">Pesanan ini tidak punya uang muka, jadi pembatalannya tidak membuat jurnal.</p>
          )}
          <div className="bidang">
            <label className="label" htmlFor="tanggal">Tanggal pembatalan *</label>
            <input id="tanggal" type="date" name="tanggal" required min={tanggalIso(palingAwal)} max={hariIniWib()} defaultValue={hariIniWib()} className="isian" />
          </div>
          <div className="bidang">
            <label className="label" htmlFor="alasan">Alasan *</label>
            <textarea id="alasan" name="alasan" rows={3} maxLength={500} required className="isian" />
          </div>
          {dp.length > 0 && (
            <label className="flex items-start gap-2 text-sm text-slate-700">
              <input type="checkbox" name="setuju" value="ya" required className="mt-1" />
              <span>Setuju, Rp {format(total)} menjadi pendapatan dan tidak dikembalikan ke pelanggan.</span>
            </label>
          )}
          <button type="submit" className="tombol tombol-bahaya">Batalkan Pesanan</button>
        </FormulirAksi>
      )}
    </div>
  );
}
