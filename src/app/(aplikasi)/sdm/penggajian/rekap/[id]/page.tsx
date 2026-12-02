import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { punyaHak } from "@/lib/hakAkses";
import { aksesPerusahaan, bolehAksesPerusahaan, PERUSAHAAN_UTAMA } from "@/lib/perusahaan";
import { formatTanggal } from "@/lib/waktu";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import { statusRekap } from "@/komponen/sdm/BagianRekapAbsen";

const rp = (v: { toString(): string } | number) => Number(v.toString()).toLocaleString("id-ID");
const jam = (menit: number) => (menit / 60).toLocaleString("id-ID", { maximumFractionDigits: 2 });

/**
 * Rincian satu rekap kehadiran dari dproabsent: per crew menit dibayar, lembur, hari kapten, alpa (sesi), upah, dan
 * status rekening. Hanya untuk pengguna berakses DPRO (Honor Event selalu di DPRO); proyek perusahaan lain disamarkan.
 */
export default async function HalamanRekapKehadiran({ params }: { params: Promise<{ id: string }> }) {
  const pengguna = await wajibHak("penggajian.lihat");
  if (!(await bolehAksesPerusahaan(PERUSAHAAN_UTAMA))) notFound();
  const { id } = await params;
  const r = await db.rekapKehadiranMasuk.findUnique({
    where: { id },
    include: { baris: { orderBy: [{ peran: "asc" }, { absenUserId: "asc" }] }, penggajian: { select: { id: true, nomor: true, statusPersetujuan: true, jurnalPelunasanId: true } } },
  });
  if (!r) notFound();
  const [tautan, karyawan, versiLain] = await Promise.all([
    db.tautanAcaraAbsen.findUnique({ where: { absenEventId: r.absenEventId }, select: { nama: true, mulai: true, selesai: true, proyek: { select: { id: true, kode: true, nama: true, perusahaanId: true } } } }),
    db.karyawan.findMany({ where: { absenUserId: { in: r.baris.map((b) => b.absenUserId) } }, select: { id: true, kode: true, nama: true, jenis: true, absenUserId: true, perusahaanId: true, bankRekening: true, rekeningPerluVerifikasi: true } }),
    db.rekapKehadiranMasuk.findMany({ where: { absenEventId: r.absenEventId, NOT: { id } }, orderBy: { versi: "desc" }, select: { id: true, versi: true, diganti: true, totalUpah: true, diterimaPada: true } }),
  ]);
  const akses = await aksesPerusahaan(pengguna.id);
  const proyekBoleh = tautan?.proyek && (!akses || akses.has(tautan.proyek.perusahaanId));
  const petaKaryawan = new Map(karyawan.map((k) => [k.absenUserId, k]));
  const bolehSdm = punyaHak(pengguna, "sdm.tulis");
  const st = statusRekap(r.penggajian);
  const baris = r.baris;
  const total = (f: (b: (typeof baris)[number]) => number) => baris.reduce((s, b) => s + f(b), 0);

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "SDM" }, { label: "Penggajian", href: "/sdm/penggajian" }]}
        judul={`Rekap ${tautan?.nama ?? `acara #${r.absenEventId}`}`}
        subjudul={`Versi ${r.versi}${r.diganti ? " (sudah digantikan versi lebih baru)" : ""}, diterima ${formatTanggal(r.diterimaPada)}. Upah dihitung di aplikasi absen dan tidak bisa diubah di sini.`}
        aksi={<Link href="/sdm/penggajian" className="tombol tombol-garis">Kembali</Link>}
      />

      <div className="kartu grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <span className="label">Proyek</span>
          <span>{tautan?.proyek ? (proyekBoleh ? `${tautan.proyek.kode} ${tautan.proyek.nama}` : "Proyek perusahaan lain") : "Belum tertaut proyek"}</span>
        </div>
        <div>
          <span className="label">Tanggal acara</span>
          <span>{tautan?.mulai ? formatTanggal(tautan.mulai) : "-"}{tautan?.selesai && tautan.mulai && formatTanggal(tautan.selesai) !== formatTanggal(tautan.mulai) ? ` s.d. ${formatTanggal(tautan.selesai)}` : ""}</span>
        </div>
        <div>
          <span className="label">Total upah</span>
          <span className="angka font-semibold">Rp {rp(r.totalUpah)}</span>
        </div>
        <div>
          <span className="label">Status</span>
          <span className={st.warna}>{r.penggajian ? <Link href={`/sdm/penggajian/${r.penggajian.id}`} className="hover:underline">{st.teks}</Link> : st.teks}</span>
        </div>
      </div>

      <div className="kartu kartu-tabel">
        <div className="bungkus-tabel">
          <table className="tabel min-w-[60rem] whitespace-nowrap">
            <thead>
              <tr>
                <th>Crew</th>
                <th>Peran</th>
                <th className="text-right">Jam dibayar</th>
                <th className="text-right">Lembur (jam)</th>
                <th className="text-right">Hari kapten</th>
                <th className="text-right">Alpa (sesi)</th>
                <th className="text-right">Upah</th>
                <th>Rekening</th>
              </tr>
            </thead>
            <tbody>
              {r.baris.map((b) => {
                const k = petaKaryawan.get(b.absenUserId);
                return (
                  <tr key={b.id}>
                    <td>
                      {k ? (
                        <>
                          {bolehSdm ? <Link href={`/data-induk/karyawan/${k.id}`} className="text-sky-700 hover:underline"><span className="mono">{k.kode}</span> {k.nama}</Link> : <><span className="mono text-slate-500">{k.kode}</span> {k.nama}</>}
                          {k.jenis === "INHOUSE" && <span className="lencana lencana-slate ml-2">Inhouse</span>}
                          {k.perusahaanId !== PERUSAHAAN_UTAMA && <span className="block text-xs text-rose-700">Bukan karyawan DPRO, honor tidak bisa dibuat</span>}
                        </>
                      ) : (
                        <span className="text-amber-700">Crew absen #{b.absenUserId} belum ada di Produksia</span>
                      )}
                    </td>
                    <td>{b.peran}</td>
                    <td className="text-right angka">{jam(b.menitDibayar)}</td>
                    <td className="text-right angka">{jam(b.menitLembur)}</td>
                    <td className="text-right angka">{b.hariKapten}</td>
                    <td className="text-right angka">{b.alpa}</td>
                    <td className="text-right angka">{rp(b.upah)}</td>
                    <td className="text-sm">
                      {!k || k.jenis === "INHOUSE" ? (
                        <span className="text-slate-500">{k ? "Lewat gaji bulanan" : "-"}</span>
                      ) : k.rekeningPerluVerifikasi ? (
                        bolehSdm ? <Link href={`/data-induk/karyawan/${k.id}#rekening`} className="lencana lencana-amber">Perlu verifikasi</Link> : <span className="lencana lencana-amber">Perlu verifikasi</span>
                      ) : k.bankRekening ? (
                        <span className="text-emerald-700">Siap</span>
                      ) : (
                        <span className="text-amber-700">Belum ada rekening</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="font-semibold">
                <td colSpan={2}>Total {new Set(r.baris.map((b) => b.absenUserId)).size} crew</td>
                <td className="text-right angka">{jam(total((b) => b.menitDibayar))}</td>
                <td className="text-right angka">{jam(total((b) => b.menitLembur))}</td>
                <td className="text-right angka">{total((b) => b.hariKapten)}</td>
                <td className="text-right angka">{total((b) => b.alpa)}</td>
                <td className="text-right angka">{rp(r.totalUpah)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {versiLain.length > 0 && (
        <div className="kartu kartu-tabel">
          <div className="kepala-kartu">
            <h2 className="judul-kartu">Versi lain acara ini</h2>
          </div>
          <div className="bungkus-tabel">
            <table className="tabel min-w-[32rem]">
              <thead>
                <tr>
                  <th>Versi</th>
                  <th>Diterima</th>
                  <th className="text-right">Total upah</th>
                  <th>Keadaan</th>
                </tr>
              </thead>
              <tbody>
                {versiLain.map((v) => (
                  <tr key={v.id}>
                    <td><Link href={`/sdm/penggajian/rekap/${v.id}`} className="text-sky-700 hover:underline">Versi {v.versi}</Link></td>
                    <td>{formatTanggal(v.diterimaPada)}</td>
                    <td className="text-right angka">{rp(v.totalUpah)}</td>
                    <td>{v.diganti ? "Digantikan" : "Aktif"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
