import Link from "next/link";
import { db } from "@/lib/db";
import { aksesPerusahaan, bolehAksesPerusahaan, PERUSAHAAN_UTAMA } from "@/lib/perusahaan";
import { penggunaSaatIni } from "@/lib/otentikasi";
import { formatTanggal } from "@/lib/waktu";

const rp = (v: { toString(): string } | number) => `Rp ${Number(v.toString()).toLocaleString("id-ID")}`;
const HARI_DITOLAK = 60;

/** Label status rekap dari dokumen Honor Event yang memakainya. */
export function statusRekap(g: { nomor: string; statusPersetujuan: string; jurnalPelunasanId: string | null } | null): { teks: string; warna: string } {
  if (!g) return { teks: "Belum diproses", warna: "text-amber-700" };
  if (g.statusPersetujuan === "DRAFT") return { teks: `Draf ${g.nomor}`, warna: "text-slate-600" };
  if (g.statusPersetujuan === "MENUNGGU") return { teks: `Menunggu persetujuan ${g.nomor}`, warna: "text-sky-700" };
  if (g.statusPersetujuan === "DITOLAK") return { teks: `Persetujuan ditolak ${g.nomor}`, warna: "text-rose-700" };
  return { teks: g.jurnalPelunasanId ? `Disetujui dan lunas ${g.nomor}` : `Disetujui ${g.nomor}, belum dibayar`, warna: "text-emerald-700" };
}

/**
 * Rekap kehadiran dari dproabsent untuk halaman Penggajian. Honor Event selalu dibukukan di DPRO, jadi daftar ini hanya
 * untuk pengguna berakses DPRO dengan lingkup DPRO atau semua (null bila tidak). Proyek milik perusahaan yang tidak bisa
 * diakses pengguna disamarkan. Berisi rekap aktif (versi terbaru) 30 terakhir dan kiriman yang ditolak 409.
 */
export async function rekapAbsen(lingkup: string | null) {
  if (lingkup && lingkup !== PERUSAHAAN_UTAMA) return null;
  if (!(await bolehAksesPerusahaan(PERUSAHAAN_UTAMA))) return null;
  const pengguna = await penggunaSaatIni();
  const akses = pengguna ? await aksesPerusahaan(pengguna.id) : null;
  const [aktif, ditolak] = await Promise.all([
    db.rekapKehadiranMasuk.findMany({
      where: { diganti: false },
      orderBy: { diterimaPada: "desc" },
      take: 30,
      select: {
        id: true, absenEventId: true, versi: true, totalUpah: true, diterimaPada: true,
        baris: { select: { absenUserId: true } },
        penggajian: { select: { id: true, nomor: true, statusPersetujuan: true, jurnalPelunasanId: true } },
      },
    }),
    db.rekapKehadiranDitolak.findMany({ where: { terakhirPada: { gte: new Date(Date.now() - HARI_DITOLAK * 86_400_000) } }, orderBy: { terakhirPada: "desc" }, take: 20 }),
  ]);
  const eventIds = [...new Set([...aktif.map((r) => r.absenEventId), ...ditolak.map((r) => r.absenEventId)])];
  const crewIds = [...new Set(aktif.flatMap((r) => r.baris.map((b) => b.absenUserId)))];
  const [tautan, perluVerifikasi] = await Promise.all([
    db.tautanAcaraAbsen.findMany({ where: { absenEventId: { in: eventIds } }, select: { absenEventId: true, nama: true, mulai: true, selesai: true, proyek: { select: { id: true, kode: true, nama: true, perusahaanId: true } } } }),
    db.karyawan.findMany({ where: { absenUserId: { in: crewIds }, rekeningPerluVerifikasi: true }, select: { absenUserId: true } }),
  ]);
  const petaTautan = new Map(tautan.map((t) => [t.absenEventId, t]));
  const belumVerifikasi = new Set(perluVerifikasi.map((k) => k.absenUserId));
  const proyekDari = (eventId: number) => {
    const t = petaTautan.get(eventId);
    if (!t?.proyek) return null;
    const boleh = !akses || akses.has(t.proyek.perusahaanId);
    return boleh ? { id: t.proyek.id, kode: t.proyek.kode, nama: t.proyek.nama, boleh } : { id: null, kode: "", nama: "Proyek perusahaan lain", boleh };
  };
  return {
    aktif: aktif.map((r) => {
      const crew = new Set(r.baris.map((b) => b.absenUserId));
      const t = petaTautan.get(r.absenEventId);
      return {
        id: r.id,
        acara: t?.nama ?? `Acara #${r.absenEventId}`,
        tanggal: t?.selesai ?? t?.mulai ?? null,
        versi: r.versi,
        proyek: proyekDari(r.absenEventId),
        jumlahCrew: crew.size,
        totalUpah: r.totalUpah,
        rekeningBelum: [...crew].filter((c) => belumVerifikasi.has(c)).length,
        penggajian: r.penggajian,
      };
    }),
    ditolak: ditolak.map((d) => ({ ...d, acara: petaTautan.get(d.absenEventId)?.nama ?? `Acara #${d.absenEventId}`, proyek: proyekDari(d.absenEventId) })),
  };
}

export default function BagianRekapAbsen({ rekap, bolehBuat }: { rekap: NonNullable<Awaited<ReturnType<typeof rekapAbsen>>>; bolehBuat: boolean }) {
  if (!rekap.aktif.length && !rekap.ditolak.length) return null;
  return (
    <div className="kartu kartu-tabel" id="rekap-absen">
      <div className="kepala-kartu">
        <div>
          <h2 className="judul-kartu">Rekap absen masuk</h2>
          <p className="subjudul-kartu">Rekap upah yang disahkan di aplikasi absen (versi terbaru per acara). Honor Event dibuat per proyek dan selalu dibukukan di DPRO.</p>
        </div>
      </div>
      <div className="bungkus-tabel">
        <table className="tabel min-w-[64rem]">
          <thead>
            <tr>
              <th>Acara</th>
              <th>Proyek</th>
              <th className="text-right">Crew</th>
              <th className="text-right">Total upah</th>
              <th>Status</th>
              <th>Rekening</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rekap.aktif.map((r) => {
              const st = statusRekap(r.penggajian);
              return (
                <tr key={r.id}>
                  <td>
                    <Link href={`/sdm/penggajian/rekap/${r.id}`} className="text-sky-700 hover:underline">{r.acara}</Link>
                    <span className="block text-xs text-slate-500">{r.tanggal ? formatTanggal(r.tanggal) : "-"}, versi {r.versi}</span>
                  </td>
                  <td>{r.proyek ? (r.proyek.boleh ? <><span className="mono text-slate-500">{r.proyek.kode}</span> {r.proyek.nama}</> : <span className="text-slate-500">{r.proyek.nama}</span>) : <span className="text-amber-700">Belum tertaut proyek</span>}</td>
                  <td className="text-right angka">{r.jumlahCrew}</td>
                  <td className="text-right angka">{rp(r.totalUpah)}</td>
                  <td className={`text-sm ${st.warna}`}>
                    {r.penggajian ? <Link href={`/sdm/penggajian/${r.penggajian.id}`} className="hover:underline">{st.teks}</Link> : st.teks}
                  </td>
                  <td className="text-sm">{r.rekeningBelum > 0 ? <span className="lencana lencana-amber">{r.rekeningBelum} perlu verifikasi</span> : <span className="text-slate-500">Siap</span>}</td>
                  <td className="text-right whitespace-nowrap">
                    <span className="flex justify-end gap-2">
                      <Link href={`/sdm/penggajian/rekap/${r.id}`} className="tombol tombol-garis tombol-kecil">Rincian</Link>
                      {bolehBuat && !r.penggajian && r.proyek?.boleh && (
                        <Link href={`/sdm/penggajian/honor/baru?proyek=${r.proyek.id}`} className="tombol tombol-utama tombol-kecil">Buat Honor Event</Link>
                      )}
                    </span>
                  </td>
                </tr>
              );
            })}
            {rekap.ditolak.map((d) => (
              <tr key={d.id} className="bg-rose-50/50">
                <td>
                  {d.acara}
                  <span className="block text-xs text-slate-500">versi {d.versi}, dikirim {d.jumlahKirim} kali, terakhir {formatTanggal(d.terakhirPada)}</span>
                </td>
                <td>{d.proyek ? (d.proyek.boleh ? <span className="mono text-slate-500">{d.proyek.kode}</span> : <span className="text-slate-500">{d.proyek.nama}</span>) : "-"}</td>
                <td className="text-right angka">{d.jumlahCrew}</td>
                <td className="text-right angka">{rp(d.totalUpah)}</td>
                <td className="text-sm text-rose-700" colSpan={3}>Ditolak (409): {d.alasan}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
