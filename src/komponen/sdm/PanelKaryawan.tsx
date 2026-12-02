import Link from "next/link";
import { db } from "@/lib/db";
import { aksesPerusahaan } from "@/lib/perusahaan";
import { punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { empatAkhir } from "@/lib/rekening";
import { verifikasiRekeningFormulir } from "@/lib/aksi/rekening";
import { formatTanggal } from "@/lib/waktu";
import FormulirAksi from "@/komponen/FormulirAksi";

const rp = (v: { toString(): string } | number) => Number(v.toString()).toLocaleString("id-ID");
const SUMBER: Record<string, string> = { ABSEN: "dproabsent", FORMULIR: "Formulir", IMPOR: "Impor", VERIFIKASI: "Verifikasi" };

/**
 * Bagian tambahan detail karyawan: status dan log rekening (temuan tinjau T2 no. 4), riwayat kehadiran event dari
 * rekap absen, Honor Event, dan arsip honor lama. Nama proyek milik perusahaan yang tidak bisa diakses disamarkan.
 */
export default async function PanelKaryawan({ id, pengguna }: { id: string; pengguna: PenggunaSesi }) {
  const k = await db.karyawan.findUniqueOrThrow({
    where: { id },
    select: { id: true, kode: true, absenUserId: true, bankNama: true, bankRekening: true, rekeningPerluVerifikasi: true, rekeningDiubahOlehId: true, rekeningDiverifikasiOleh: true, rekeningDiverifikasiPada: true },
  });
  const akses = await aksesPerusahaan(pengguna.id);
  const boleh = (perusahaanId: string | null | undefined) => !perusahaanId || !akses || akses.has(perusahaanId);
  const [log, kehadiran, honor, arsip] = await Promise.all([
    db.logRekeningKaryawan.findMany({ where: { karyawanId: id }, orderBy: { waktu: "desc" }, take: 20 }),
    k.absenUserId == null
      ? Promise.resolve([])
      : db.barisRekapKehadiran.findMany({
          where: { absenUserId: k.absenUserId, rekap: { diganti: false } },
          orderBy: { rekap: { diterimaPada: "desc" } },
          take: 50,
          select: { id: true, peran: true, menitDibayar: true, menitLembur: true, hariKapten: true, upah: true, alpa: true, rekap: { select: { id: true, absenEventId: true, versi: true, penggajian: { select: { id: true, nomor: true, perusahaanId: true } } } } },
        }),
    db.barisPenggajian.findMany({
      where: { karyawanId: id, penggajian: { jenis: "HONOR_EVENT" } },
      orderBy: { penggajian: { tanggal: "desc" } },
      take: 30,
      select: { id: true, upahEvent: true, pph21: true, diterima: true, penggajian: { select: { id: true, nomor: true, tanggal: true, perusahaanId: true, dibatalkanPada: true, statusPersetujuan: true, jurnalPelunasanId: true } } },
    }),
    db.arsipHonorLama.findMany({ where: { karyawanId: id }, orderBy: { tanggalEvent: "desc" }, take: 50, select: { id: true, namaEvent: true, tanggalEvent: true, jobdesc: true, honor: true, dibayar: true, status: true } }),
  ]);
  const acara = await db.tautanAcaraAbsen.findMany({
    where: { absenEventId: { in: [...new Set(kehadiran.map((b) => b.rekap.absenEventId))] } },
    select: { absenEventId: true, nama: true, mulai: true, proyek: { select: { kode: true, perusahaanId: true } } },
  });
  const petaAcara = new Map(acara.map((a) => [a.absenEventId, a]));
  const bolehVerifikasi = k.rekeningPerluVerifikasi && punyaHak(pengguna, "sdm.tulis") && k.rekeningDiubahOlehId !== pengguna.id;

  return (
    <>
      <div className="kartu kartu-tabel" id="rekening">
        <div className="kepala-kartu">
          <div>
            <h2 className="judul-kartu">Rekening</h2>
            <p className="subjudul-kartu">
              {k.bankRekening ? `${k.bankNama ?? "Bank belum diisi"}, berakhiran ${empatAkhir(k.bankRekening)}. ` : "Belum ada rekening. "}
              {k.rekeningPerluVerifikasi ? (
                <span className="font-semibold text-amber-700">Berubah dan belum diverifikasi; pelunasan honor dan gaji ditolak sampai diverifikasi.</span>
              ) : k.rekeningDiverifikasiPada ? (
                <span className="text-emerald-700">Diverifikasi {k.rekeningDiverifikasiOleh}, {formatTanggal(k.rekeningDiverifikasiPada)}.</span>
              ) : null}
            </p>
          </div>
          {k.rekeningPerluVerifikasi &&
            (bolehVerifikasi ? (
              <FormulirAksi aksi={verifikasiRekeningFormulir} pesanKonfirmasi={`Rekening ${k.kode} berakhiran ${empatAkhir(k.bankRekening) ?? "-"} sudah dicek dengan karyawan?`} pesanSukses="Rekening diverifikasi">
                <input type="hidden" name="karyawanId" value={k.id} />
                <button type="submit" className="tombol tombol-utama">Verifikasi rekening</button>
              </FormulirAksi>
            ) : (
              <span className="text-xs text-slate-500">{k.rekeningDiubahOlehId === pengguna.id ? "Anda yang mengubah; diverifikasi pengguna SDM lain" : "Butuh hak SDM ubah"}</span>
            ))}
        </div>
        <div className="bungkus-tabel">
          <table className="tabel min-w-[40rem]">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Sumber</th>
                <th>Oleh</th>
                <th>Akhir lama</th>
                <th>Akhir baru</th>
                <th>Bagian</th>
              </tr>
            </thead>
            <tbody>
              {log.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap">{formatTanggal(l.waktu)} {l.waktu.toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" })}</td>
                  <td>{SUMBER[l.sumber] ?? l.sumber}</td>
                  <td>{l.penggunaNama}</td>
                  <td className="mono">{l.akhirLama ? `...${l.akhirLama}` : "-"}</td>
                  <td className="mono">{l.akhirBaru ? `...${l.akhirBaru}` : "-"}</td>
                  <td className="text-sm">{l.rincian ?? "-"}</td>
                </tr>
              ))}
              {log.length === 0 && <tr><td colSpan={6} className="kosong">Belum ada perubahan rekening tercatat.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {k.absenUserId != null && (
        <div className="kartu kartu-tabel" id="kehadiran">
          <div className="kepala-kartu">
            <div>
              <h2 className="judul-kartu">Riwayat kehadiran event</h2>
              <p className="subjudul-kartu">Dari rekap absen versi terbaru per acara.</p>
            </div>
          </div>
          <div className="bungkus-tabel">
            <table className="tabel min-w-[52rem] whitespace-nowrap">
              <thead>
                <tr>
                  <th>Acara</th>
                  <th>Proyek</th>
                  <th>Peran</th>
                  <th className="text-right">Jam dibayar</th>
                  <th className="text-right">Lembur (jam)</th>
                  <th className="text-right">Hari kapten</th>
                  <th className="text-right">Upah</th>
                  <th>Honor</th>
                </tr>
              </thead>
              <tbody>
                {kehadiran.map((b) => {
                  const a = petaAcara.get(b.rekap.absenEventId);
                  const g = b.rekap.penggajian;
                  return (
                    <tr key={b.id}>
                      <td>
                        <Link href={`/sdm/penggajian/rekap/${b.rekap.id}`} className="text-sky-700 hover:underline">{a?.nama ?? `Acara #${b.rekap.absenEventId}`}</Link>
                        <span className="block text-xs text-slate-500">{a?.mulai ? formatTanggal(a.mulai) : "-"}, versi {b.rekap.versi}</span>
                      </td>
                      <td className="mono">{a?.proyek ? (boleh(a.proyek.perusahaanId) ? a.proyek.kode : "Proyek perusahaan lain") : "-"}</td>
                      <td>{b.peran}</td>
                      <td className="text-right angka">{(b.menitDibayar / 60).toLocaleString("id-ID", { maximumFractionDigits: 2 })}</td>
                      <td className="text-right angka">{(b.menitLembur / 60).toLocaleString("id-ID", { maximumFractionDigits: 2 })}</td>
                      <td className="text-right angka">{b.hariKapten}</td>
                      <td className="text-right angka">{rp(b.upah)}</td>
                      <td>{g && boleh(g.perusahaanId) ? <Link href={`/sdm/penggajian/${g.id}`} className="mono text-sky-700 hover:underline">{g.nomor}</Link> : <span className="text-slate-500">Belum diproses</span>}</td>
                    </tr>
                  );
                })}
                {kehadiran.length === 0 && <tr><td colSpan={8} className="kosong">Belum ada rekap kehadiran dari absen.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {honor.length > 0 && (
        <div className="kartu kartu-tabel" id="honor">
          <div className="kepala-kartu">
            <h2 className="judul-kartu">Honor Event</h2>
          </div>
          <div className="bungkus-tabel">
            <table className="tabel min-w-[40rem] whitespace-nowrap">
              <thead>
                <tr>
                  <th>Dokumen</th>
                  <th>Tanggal</th>
                  <th className="text-right">Honor</th>
                  <th className="text-right">PPh 21</th>
                  <th className="text-right">Diterima</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {honor.filter((h) => boleh(h.penggajian.perusahaanId)).map((h) => (
                  <tr key={h.id}>
                    <td><Link href={`/sdm/penggajian/${h.penggajian.id}`} className="mono text-sky-700 hover:underline">{h.penggajian.nomor}</Link></td>
                    <td>{formatTanggal(h.penggajian.tanggal)}</td>
                    <td className="text-right angka">{rp(h.upahEvent)}</td>
                    <td className="text-right angka">{rp(h.pph21)}</td>
                    <td className="text-right angka">{rp(h.diterima)}</td>
                    <td className="text-sm">{h.penggajian.dibatalkanPada ? "Dibatalkan" : h.penggajian.jurnalPelunasanId ? "Lunas" : h.penggajian.statusPersetujuan === "DISETUJUI" ? "Belum dibayar" : "Draf atau menunggu"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {arsip.length > 0 && (
        <div className="kartu kartu-tabel" id="arsip-honor">
          <div className="kepala-kartu">
            <div>
              <h2 className="judul-kartu">Arsip honor lama</h2>
              <p className="subjudul-kartu">Honor dari aplikasi absen sebelum integrasi (hanya catatan, tidak berjurnal).</p>
            </div>
          </div>
          <div className="bungkus-tabel">
            <table className="tabel min-w-[40rem] whitespace-nowrap">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Tanggal</th>
                  <th>Jobdesc</th>
                  <th className="text-right">Honor</th>
                  <th>Dibayar</th>
                </tr>
              </thead>
              <tbody>
                {arsip.map((a) => (
                  <tr key={a.id}>
                    <td>{a.namaEvent}</td>
                    <td>{a.tanggalEvent ? formatTanggal(a.tanggalEvent) : "-"}</td>
                    <td>{a.jobdesc ?? "-"}</td>
                    <td className="text-right angka">{rp(a.honor)}</td>
                    <td>{a.dibayar ? "Ya" : "Belum"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
