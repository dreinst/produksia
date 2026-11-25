import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { punyaHak } from "@/lib/hakAkses";
import { lingkupPerusahaan } from "@/lib/perusahaan";
import { komponenBerlaku } from "@/lib/penggajianSiapkan";
import { ajukanKomponenGajiFormulir, putuskanKomponenGajiFormulir } from "@/lib/aksi/penggajian";
import { bulanIniWib, formatTanggal } from "@/lib/waktu";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import FormulirAksi from "@/komponen/FormulirAksi";

const rp = (v: { toString(): string }) => `Rp ${Number(v).toLocaleString("id-ID")}`;

/**
 * Komponen gaji berversi (karyawan inhouse): pengajuan oleh pemegang hak Penggajian, keputusan oleh Owner. Versi
 * berlaku di bulan P = versi disetujui dengan bulan mulai paling akhir yang <= P. Riwayat tidak pernah ditimpa.
 */
export default async function HalamanKomponenGaji() {
  const pengguna = await wajibHak("penggajian.lihat");
  const bolehAjukan = punyaHak(pengguna, "penggajian.buat");
  const owner = (pengguna.peran === "PEMILIK" || pengguna.peran === "SUPERADMIN") && punyaHak(pengguna, "penggajian.setujui");
  const { perusahaanId } = await lingkupPerusahaan();
  const bulanIni = bulanIniWib();
  const karyawan = await db.karyawan.findMany({
    where: { jenis: "INHOUSE", status: "AKTIF", ...(perusahaanId ? { perusahaanId } : {}) },
    orderBy: { nama: "asc" },
    select: { id: true, kode: true, nama: true, jabatan: true, statusPtkp: true },
  });
  const ids = karyawan.map((k) => k.id);
  const [berlaku, menunggu, riwayat] = await Promise.all([
    komponenBerlaku(db, ids, bulanIni),
    db.komponenGaji.findMany({ where: { karyawanId: { in: ids }, status: "MENUNGGU" }, include: { karyawan: { select: { kode: true, nama: true } } }, orderBy: { diajukanPada: "asc" } }),
    db.komponenGaji.findMany({ where: { karyawanId: { in: ids }, status: { not: "MENUNGGU" } }, include: { karyawan: { select: { kode: true, nama: true } } }, orderBy: { diajukanPada: "desc" }, take: 30 }),
  ]);
  const total = (v: { tunjJabatan: { toString(): string }; tunjKeluarga: { toString(): string }; tunjLain: { toString(): string } }) => Number(v.tunjJabatan) + Number(v.tunjKeluarga) + Number(v.tunjLain);

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "SDM" }]}
        judul="Komponen Gaji"
        subjudul="Gaji pokok, tunjangan, hari kerja, dan kepesertaan BPJS karyawan inhouse. Setiap perubahan diajukan dengan bulan mulai berlaku dan baru dipakai Proses Gaji setelah disetujui Owner."
      />

      {menunggu.length > 0 && (
        <div className="kartu kartu-tabel">
          <div className="kepala-kartu">
            <div>
              <h2 className="judul-kartu">Menunggu keputusan Owner</h2>
              <p className="subjudul-kartu">{owner ? "Pengaju tidak boleh memutuskan pengajuannya sendiri." : "Hanya Owner yang bisa menyetujui atau menolak."}</p>
            </div>
          </div>
          <div className="bungkus-tabel">
            <table className="tabel min-w-[56rem]">
              <thead>
                <tr>
                  <th>Karyawan</th>
                  <th>Berlaku</th>
                  <th className="text-right">Gaji pokok</th>
                  <th className="text-right">Tunjangan</th>
                  <th>BPJS</th>
                  <th>Alasan</th>
                  <th>Diajukan</th>
                  {owner && <th />}
                </tr>
              </thead>
              <tbody>
                {menunggu.map((v) => (
                  <tr key={v.id}>
                    <td><span className="mono text-slate-500">{v.karyawan.kode}</span> {v.karyawan.nama}</td>
                    <td className="mono">{v.berlakuMulai}</td>
                    <td className="text-right angka whitespace-nowrap">{rp(v.gajiPokok)}</td>
                    <td className="text-right angka whitespace-nowrap">{rp({ toString: () => String(total(v)) })}</td>
                    <td className="text-sm">{[v.ikutBpjsKesehatan && "Kesehatan", v.ikutBpjsTk && "Ketenagakerjaan"].filter(Boolean).join(", ") || "Tidak ikut"}</td>
                    <td className="text-sm">{v.alasan}</td>
                    <td className="text-sm text-slate-500">{v.diajukanOlehNama}, {formatTanggal(v.diajukanPada)}</td>
                    {owner && (
                      <td>
                        {v.diajukanOlehId === pengguna.id ? (
                          <span className="text-xs text-slate-500">Pengajuan Anda, menunggu Owner lain</span>
                        ) : (
                        <div className="flex flex-wrap gap-2 justify-end">
                          <FormulirAksi aksi={putuskanKomponenGajiFormulir} pesanKonfirmasi={`Setujui komponen gaji ${v.karyawan.nama} berlaku ${v.berlakuMulai}?`}>
                            <input type="hidden" name="id" value={v.id} />
                            <input type="hidden" name="keputusan" value="setujui" />
                            <button type="submit" className="tombol tombol-utama tombol-kecil">Setujui</button>
                          </FormulirAksi>
                          <FormulirAksi aksi={putuskanKomponenGajiFormulir} className="flex gap-2">
                            <input type="hidden" name="id" value={v.id} />
                            <input type="hidden" name="keputusan" value="tolak" />
                            <input name="catatan" className="isian isian-kecil w-36" placeholder="Alasan tolak" aria-label="Alasan tolak" required />
                            <button type="submit" className="tombol tombol-garis tombol-kecil">Tolak</button>
                          </FormulirAksi>
                        </div>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="kartu kartu-tabel">
        <div className="kepala-kartu">
          <div>
            <h2 className="judul-kartu">Berlaku bulan {bulanIni}</h2>
          </div>
        </div>
        <div className="bungkus-tabel">
          <table className="tabel min-w-[48rem]">
            <thead>
              <tr>
                <th>Karyawan</th>
                <th>PTKP</th>
                <th>Sejak</th>
                <th className="text-right">Gaji pokok</th>
                <th className="text-right">Tunjangan</th>
                <th className="text-right">Hari kerja</th>
                <th>BPJS</th>
              </tr>
            </thead>
            <tbody>
              {karyawan.map((k) => {
                const v = berlaku.get(k.id);
                return (
                  <tr key={k.id}>
                    <td><span className="mono text-slate-500">{k.kode}</span> {k.nama}{k.jabatan ? <span className="block text-xs text-slate-500">{k.jabatan}</span> : null}</td>
                    <td className="mono">{k.statusPtkp ?? <span className="text-amber-700">kosong</span>}</td>
                    {v ? (
                      <>
                        <td className="mono">{v.berlakuMulai}</td>
                        <td className="text-right angka whitespace-nowrap">{rp(v.gajiPokok)}</td>
                        <td className="text-right angka whitespace-nowrap">{rp({ toString: () => String(total(v)) })}</td>
                        <td className="text-right angka">{v.hariKerja}</td>
                        <td className="text-sm">{[v.ikutBpjsKesehatan && "Kesehatan", v.ikutBpjsTk && "Ketenagakerjaan"].filter(Boolean).join(", ") || "Tidak ikut"}</td>
                      </>
                    ) : (
                      <td colSpan={5} className="text-amber-700 text-sm">Belum ada komponen gaji yang disetujui</td>
                    )}
                  </tr>
                );
              })}
              {karyawan.length === 0 && <tr><td colSpan={7} className="kosong">Belum ada karyawan inhouse aktif.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {bolehAjukan && karyawan.length > 0 && (
        <FormulirAksi aksi={ajukanKomponenGajiFormulir} className="kartu grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl" verifikasi={{ judul: "Periksa pengajuan komponen gaji" }}>
          <div className="md:col-span-3">
            <h2 className="judul-kartu">Ajukan komponen gaji</h2>
            <p className="subjudul-kartu">Versi baru tidak menimpa versi lama; gaji bulan sebelum tanggal berlaku tetap memakai versi sebelumnya.</p>
          </div>
          <div className="bidang md:col-span-2">
            <label className="label" htmlFor="karyawanId">Karyawan *</label>
            <select id="karyawanId" name="karyawanId" className="isian" required defaultValue="">
              <option value="">Pilih karyawan…</option>
              {karyawan.map((k) => (
                <option key={k.id} value={k.id}>{k.kode} - {k.nama}</option>
              ))}
            </select>
          </div>
          <div className="bidang">
            <label className="label" htmlFor="berlakuMulai">Berlaku mulai *</label>
            <input id="berlakuMulai" name="berlakuMulai" type="month" className="isian" required defaultValue={bulanIni} />
          </div>
          <div className="bidang">
            <label className="label" htmlFor="gajiPokok">Gaji pokok/bulan *</label>
            <input id="gajiPokok" name="gajiPokok" type="number" min={0} step="1" className="isian" required />
          </div>
          <div className="bidang">
            <label className="label" htmlFor="tunjJabatan">Tunjangan jabatan</label>
            <input id="tunjJabatan" name="tunjJabatan" type="number" min={0} step="1" className="isian" defaultValue={0} />
          </div>
          <div className="bidang">
            <label className="label" htmlFor="tunjKeluarga">Tunjangan keluarga</label>
            <input id="tunjKeluarga" name="tunjKeluarga" type="number" min={0} step="1" className="isian" defaultValue={0} />
          </div>
          <div className="bidang">
            <label className="label" htmlFor="tunjLain">Tunjangan lain</label>
            <input id="tunjLain" name="tunjLain" type="number" min={0} step="1" className="isian" defaultValue={0} />
          </div>
          <div className="bidang">
            <label className="label" htmlFor="hariKerja">Hari kerja sebulan *</label>
            <input id="hariKerja" name="hariKerja" type="number" min={1} max={31} step="1" className="isian" required defaultValue={22} />
            <span className="petunjuk">Dasar potongan absen: gaji pokok / hari kerja x alpa.</span>
          </div>
          <div className="bidang justify-end gap-2">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="ikutBpjsKesehatan" defaultChecked /> Ikut BPJS Kesehatan</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="ikutBpjsTk" defaultChecked /> Ikut BPJS Ketenagakerjaan</label>
          </div>
          <div className="bidang md:col-span-3">
            <label className="label" htmlFor="alasan">Alasan perubahan *</label>
            <input id="alasan" name="alasan" className="isian" required placeholder="mis. Kenaikan gaji tahunan" />
          </div>
          <div className="md:col-span-3">
            <button type="submit" className="tombol tombol-utama">Ajukan ke Owner</button>
          </div>
        </FormulirAksi>
      )}

      {riwayat.length > 0 && (
        <div className="kartu kartu-tabel">
          <div className="kepala-kartu">
            <h2 className="judul-kartu">Riwayat keputusan</h2>
          </div>
          <div className="bungkus-tabel">
            <table className="tabel min-w-[48rem]">
              <thead>
                <tr>
                  <th>Karyawan</th>
                  <th>Berlaku</th>
                  <th className="text-right">Gaji pokok</th>
                  <th>Status</th>
                  <th>Diputuskan</th>
                </tr>
              </thead>
              <tbody>
                {riwayat.map((v) => (
                  <tr key={v.id}>
                    <td><span className="mono text-slate-500">{v.karyawan.kode}</span> {v.karyawan.nama}</td>
                    <td className="mono">{v.berlakuMulai}</td>
                    <td className="text-right angka whitespace-nowrap">{rp(v.gajiPokok)}</td>
                    <td>{v.status === "DISETUJUI" ? <span className="lencana lencana-emerald">Disetujui</span> : <span className="lencana lencana-rose" title={v.catatanPenolakan ?? undefined}>Ditolak</span>}</td>
                    <td className="text-sm text-slate-500">{v.diputuskanOlehNama ?? "-"}{v.diputuskanPada ? `, ${formatTanggal(v.diputuskanPada)}` : ""}</td>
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
