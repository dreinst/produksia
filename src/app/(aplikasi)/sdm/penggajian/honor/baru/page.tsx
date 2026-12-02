import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { bolehAksesPerusahaan, PERUSAHAAN_UTAMA } from "@/lib/perusahaan";
import { daftarAkunKasBank } from "@/lib/baganAkun";
import { buatHonorEventFormulir, pratinjauHonorEvent } from "@/lib/aksi/penggajian";
import { formatTanggal, hariIniWib } from "@/lib/waktu";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import FormulirAksi from "@/komponen/FormulirAksi";
import EditorHonorEvent from "@/komponen/sdm/EditorHonorEvent";

/**
 * Honor Event baru untuk satu proyek, dari rekap kehadiran absen yang belum dipakai. Honor selalu dibukukan di DPRO
 * (keputusan user sesudah tahap 2 no. 1); syarat akses dan lingkup diperiksa pratinjauHonorEvent dan ditampilkan
 * sebagai galat.
 */
export default async function HalamanHonorEventBaru({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await wajibHak("penggajian.buat");
  const sp = await searchParams;
  const proyekId = Array.isArray(sp.proyek) ? sp.proyek[0] : sp.proyek;
  if (!proyekId) notFound();
  const proyek = await db.proyek.findUnique({ where: { id: proyekId }, select: { id: true, kode: true, nama: true, perusahaanId: true } });
  if (!proyek || !(await bolehAksesPerusahaan(proyek.perusahaanId))) notFound();
  const proyekDpro = proyek.perusahaanId === PERUSAHAAN_UTAMA;
  const [siap, akunKas, acara] = await Promise.all([
    pratinjauHonorEvent(proyek.id, []),
    daftarAkunKasBank(db, PERUSAHAAN_UTAMA),
    db.tautanAcaraAbsen.findMany({ where: { proyekId: proyek.id }, orderBy: { mulai: "asc" } }),
  ]);
  const rekap = await db.rekapKehadiranMasuk.findMany({ where: { absenEventId: { in: acara.map((a) => a.absenEventId) }, diganti: false }, select: { absenEventId: true, versi: true, totalUpah: true, penggajian: { select: { id: true, nomor: true } } } });
  const hariIni = hariIniWib();
  const bisaDibuat = siap.ok && siap.baris.length > 0 && siap.peringatan.length === 0;

  return (
    <div className="space-y-6 max-w-5xl">
      <KepalaHalaman
        jejak={[{ label: "SDM" }, { label: "Penggajian", href: "/sdm/penggajian" }]}
        judul={`Honor Event ${proyek.kode}`}
        subjudul={`${proyek.nama}. Honor selalu dibukukan di DPRO. Jurnal saat disetujui: Dr 5-1200 Biaya Langsung Event${proyekDpro ? " (bertanda proyek)" : " (proyek perusahaan lain hanya dicatat sebagai rujukan dokumen)"} / Cr Hutang PPh 21 / Cr Hutang Gaji dan Upah, lalu dilunasi lewat kas DPRO.`}
        aksi={<Link href="/sdm/penggajian" className="tombol tombol-garis">Kembali</Link>}
      />

      <div className="kartu kartu-tabel">
        <div className="kepala-kartu">
          <h2 className="judul-kartu">Acara absen tertaut</h2>
        </div>
        <div className="bungkus-tabel">
          <table className="tabel min-w-[40rem]">
            <thead>
              <tr>
                <th>Acara</th>
                <th>Waktu</th>
                <th>Rekap</th>
              </tr>
            </thead>
            <tbody>
              {acara.map((a) => {
                const r = rekap.find((x) => x.absenEventId === a.absenEventId);
                return (
                  <tr key={a.absenEventId}>
                    <td>
                      <span className="mono text-slate-500">#{a.absenEventId}</span> {a.nama}
                    </td>
                    <td className="text-sm text-slate-500 whitespace-nowrap">{a.mulai ? formatTanggal(a.mulai) : "-"}{a.selesai && a.mulai && formatTanggal(a.selesai) !== formatTanggal(a.mulai) ? ` sampai ${formatTanggal(a.selesai)}` : ""}</td>
                    <td className="text-sm">
                      {!r ? (
                        <span className="text-slate-500">Belum disahkan di absen</span>
                      ) : r.penggajian ? (
                        <Link href={`/sdm/penggajian/${r.penggajian.id}`} className="mono text-sky-700 hover:underline">Versi {r.versi}, dipakai {r.penggajian.nomor}</Link>
                      ) : (
                        <span className="text-emerald-700">Versi {r.versi}, Rp {Number(r.totalUpah).toLocaleString("id-ID")}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {acara.length === 0 && <tr><td colSpan={3} className="kosong">Belum ada acara absen yang tertaut ke proyek ini.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {!siap.ok && <div className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{siap.galat}</div>}
      {siap.ok && siap.peringatan.length > 0 && (
        <ul className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 list-disc pl-6">
          {siap.peringatan.map((p) => <li key={p}>{p}</li>)}
        </ul>
      )}
      {siap.ok && siap.baris.length === 0 && <div className="kartu text-sm text-slate-600">Tidak ada rekap absen baru untuk proyek ini.</div>}

      {siap.ok && siap.baris.length > 0 && (
        <FormulirAksi aksi={buatHonorEventFormulir} className="kartu grid grid-cols-1 md:grid-cols-2 gap-4" verifikasi={{ judul: "Periksa Honor Event" }}>
          <input type="hidden" name="proyekId" value={proyek.id} />
          <div className="bidang">
            <label className="label" htmlFor="tanggal">Tanggal pengakuan *</label>
            <input id="tanggal" name="tanggal" type="date" required defaultValue={siap.tanggal} min={siap.bulanAcara ? `${siap.bulanAcara}-01` : undefined} max={siap.bulanAcara && `${siap.bulanAcara}-31` < hariIni ? akhirBulanTeks(siap.bulanAcara) : hariIni} className="isian" />
            <span className="petunjuk">Wajib di bulan selesainya acara{siap.bulanAcara ? ` (${siap.bulanAcara})` : ""}. Tarif PPh 21 dibaca per tanggal ini.</span>
          </div>
          <div className="bidang">
            <label className="label" htmlFor="akunKasId">Rencana dibayar dari *</label>
            <select id="akunKasId" name="akunKasId" required className="isian" defaultValue="">
              <option value="">-</option>
              {akunKas.map((a) => (
                <option key={a.id} value={a.id}>{a.kode} - {a.nama}</option>
              ))}
            </select>
            <span className="petunjuk">Bisa diganti saat pelunasan.</span>
          </div>
          <div className="bidang md:col-span-2">
            <label className="label" htmlFor="keterangan">Keterangan</label>
            <input id="keterangan" name="keterangan" className="isian" placeholder="mis. Honor crew hari H" />
          </div>
          <EditorHonorEvent proyekId={proyek.id} barisAwal={siap.baris} />
          <div className="md:col-span-2">
            <button type="submit" className="tombol tombol-utama" disabled={!bisaDibuat}>
              Buat Honor Event
            </button>
          </div>
        </FormulirAksi>
      )}
    </div>
  );
}

/** Tanggal terakhir bulan YYYY-MM sebagai teks YYYY-MM-DD. */
function akhirBulanTeks(bulan: string) {
  const [t, b] = bulan.split("-").map(Number);
  return new Date(Date.UTC(t, b, 0)).toISOString().slice(0, 10);
}
