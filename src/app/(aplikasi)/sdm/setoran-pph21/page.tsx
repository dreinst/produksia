import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { punyaHak } from "@/lib/hakAkses";
import { lingkupPerusahaan, saringAksesPerusahaan, PERUSAHAAN_UTAMA } from "@/lib/perusahaan";
import { daftarAkunKasBank } from "@/lib/baganAkun";
import { buatSetoranPph21Formulir } from "@/lib/aksi/setoranPph21";
import { formatTanggal, hariIniWib } from "@/lib/waktu";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import FormulirAksi from "@/komponen/FormulirAksi";
import TombolHapusDokumen from "@/komponen/TombolHapusDokumen";
import { SelPersetujuan } from "@/komponen/KontrolPersetujuan";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";

const rp = (v: { toString(): string } | number) => `Rp ${Number(v.toString()).toLocaleString("id-ID")}`;

/**
 * Setoran PPh 21 per masa pajak (keputusan user sesudah tahap 2 no. 4). Ringkasan per masa membandingkan PPh 21
 * terutang (penggajian disetujui) dengan yang sudah disetor; pembatalan penggajian di masa yang sudah disetor ditolak.
 */
export default async function HalamanSetoranPph21() {
  const pengguna = await wajibHak("penggajian.lihat");
  const bolehBuat = punyaHak(pengguna, "penggajian.buat");
  const bolehHapus = punyaHak(pengguna, "penggajian.hapus");
  const { perusahaanId } = await lingkupPerusahaan();
  const pemilik = perusahaanId ?? PERUSAHAAN_UTAMA;
  const saring = perusahaanId ? { perusahaanId } : await saringAksesPerusahaan();
  const [daftar, terutang, akunKas] = await Promise.all([
    db.setoranPph21.findMany({ where: saring, include: { akunKas: { select: { kode: true, nama: true } }, jurnal: { select: { nomor: true } }, perusahaan: { select: { kode: true, nama: true, warna: true } } }, orderBy: [{ masaPajak: "desc" }, { tanggal: "desc" }], take: 100 }),
    db.penggajian.groupBy({ by: ["perusahaanId", "bulan"], where: { ...saring, statusPersetujuan: "DISETUJUI", dibatalkanPada: null, totalPph21: { gt: 0 } }, _sum: { totalPph21: true }, orderBy: { bulan: "desc" }, take: 24 }),
    daftarAkunKasBank(db, pemilik),
  ]);
  const disetor = new Map<string, number>();
  for (const d of daftar) if (d.statusPersetujuan === "DISETUJUI" && !d.dibatalkanPada) disetor.set(`${d.perusahaanId}|${d.masaPajak}`, (disetor.get(`${d.perusahaanId}|${d.masaPajak}`) ?? 0) + Number(d.jumlah));
  const hariIni = hariIniWib();

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "SDM" }]}
        judul="Setoran PPh 21"
        subjudul="Satu dokumen per setoran masa pajak, dengan NTPN atau rujukan bukti. Jurnal saat disetujui: Dr Hutang PPh 21 (2-1310) / Cr Kas-Bank. Penggajian di masa yang sudah disetor tidak bisa dibatalkan."
      />

      <div className="kartu kartu-tabel">
        <div className="kepala-kartu">
          <h2 className="judul-kartu">PPh 21 per masa</h2>
        </div>
        <div className="bungkus-tabel">
          <table className="tabel min-w-[36rem]">
            <thead>
              <tr>
                <th>Masa</th>
                {!perusahaanId && <th>Perusahaan</th>}
                <th className="text-right">Terutang</th>
                <th className="text-right">Disetor (disetujui)</th>
                <th className="text-right">Sisa</th>
              </tr>
            </thead>
            <tbody>
              {terutang.map((t) => {
                const s = disetor.get(`${t.perusahaanId}|${t.bulan}`) ?? 0;
                const sisa = Number(t._sum.totalPph21 ?? 0) - s;
                return (
                  <tr key={`${t.perusahaanId}|${t.bulan}`}>
                    <td className="mono">{t.bulan}</td>
                    {!perusahaanId && <td className="mono text-slate-500">{t.perusahaanId}</td>}
                    <td className="text-right angka">{rp(t._sum.totalPph21 ?? 0)}</td>
                    <td className="text-right angka">{rp(s)}</td>
                    <td className={`text-right angka ${sisa > 0 ? "text-amber-700 font-semibold" : "text-emerald-700"}`}>{rp(sisa)}</td>
                  </tr>
                );
              })}
              {terutang.length === 0 && <tr><td colSpan={perusahaanId ? 4 : 5} className="kosong">Belum ada PPh 21 terutang dari penggajian yang disetujui.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {bolehBuat && (
        <FormulirAksi aksi={buatSetoranPph21Formulir} className="kartu grid grid-cols-1 md:grid-cols-3 gap-4 items-end" pesanSukses="Setoran PPh 21 tersimpan">
          <input type="hidden" name="perusahaanId" value={pemilik} />
          <div className="md:col-span-3">
            <h2 className="judul-kartu">Catat setoran</h2>
            {!perusahaanId && <p className="subjudul-kartu">Lingkup semua perusahaan: setoran dicatat untuk DPRO. Pilih lingkup perusahaan lain untuk mencatat setorannya.</p>}
          </div>
          <div className="bidang">
            <label className="label" htmlFor="masaPajak">Masa pajak *</label>
            <input id="masaPajak" name="masaPajak" type="month" className="isian" required max={hariIni.slice(0, 7)} />
          </div>
          <div className="bidang">
            <label className="label" htmlFor="tanggal">Tanggal setor *</label>
            <input id="tanggal" name="tanggal" type="date" className="isian" required defaultValue={hariIni} max={hariIni} />
          </div>
          <div className="bidang">
            <label className="label" htmlFor="jumlah">Jumlah *</label>
            <input id="jumlah" name="jumlah" type="number" min={1} step="1" className="isian" required />
          </div>
          <div className="bidang">
            <label className="label" htmlFor="akunKasId">Dibayar dari *</label>
            <select id="akunKasId" name="akunKasId" className="isian" required defaultValue="">
              <option value="">-</option>
              {akunKas.map((a) => <option key={a.id} value={a.id}>{a.kode} - {a.nama}</option>)}
            </select>
          </div>
          <div className="bidang">
            <label className="label" htmlFor="ntpn">NTPN</label>
            <input id="ntpn" name="ntpn" className="isian mono" maxLength={20} placeholder="16 huruf atau angka" />
          </div>
          <div className="bidang">
            <label className="label" htmlFor="bukti">Rujukan bukti</label>
            <input id="bukti" name="bukti" className="isian" maxLength={200} placeholder="Wajib bila NTPN kosong" />
          </div>
          <div className="bidang md:col-span-2">
            <label className="label" htmlFor="keterangan">Keterangan</label>
            <input id="keterangan" name="keterangan" className="isian" maxLength={300} />
          </div>
          <button type="submit" className="tombol tombol-utama">Simpan setoran</button>
        </FormulirAksi>
      )}

      <div className="kartu kartu-tabel">
        <div className="bungkus-tabel">
          <table className="tabel min-w-[60rem]">
            <thead>
              <tr>
                <th>No</th>
                {!perusahaanId && <th>Perusahaan</th>}
                <th>Masa</th>
                <th>Tanggal</th>
                <th className="text-right">Jumlah</th>
                <th>NTPN / bukti</th>
                <th>Kas</th>
                <th>Jurnal</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {daftar.map((d) => (
                <tr key={d.id}>
                  <td className="mono">{d.nomor}</td>
                  {!perusahaanId && <td><LencanaPerusahaan kode={d.perusahaan.kode} warna={d.perusahaan.warna} nama={d.perusahaan.nama} /></td>}
                  <td className="mono">{d.masaPajak}</td>
                  <td>{formatTanggal(d.tanggal)}</td>
                  <td className="text-right angka">{rp(d.jumlah)}</td>
                  <td className="text-sm">{d.ntpn ? <span className="mono">{d.ntpn}</span> : d.bukti}</td>
                  <td className="text-slate-500">{d.akunKas.kode}</td>
                  <td className="mono text-slate-500">{d.jurnal?.nomor ?? "-"}</td>
                  <td>
                    {d.dibatalkanPada ? (
                      <span className="lencana lencana-rose" title={`Dibatalkan ${formatTanggal(d.dibatalkanPada)} oleh ${d.dibatalkanOlehNama ?? "-"}`}>Dibatalkan</span>
                    ) : (
                      <SelPersetujuan jenis="setoranPph21" kode="penggajian" id={d.id} nomor={d.nomor} status={d.statusPersetujuan} diajukanOlehId={d.diajukanOlehId} pengguna={pengguna} catatanPenolakan={d.catatanPenolakan} />
                    )}
                  </td>
                  <td className="text-right">
                    {!d.dibatalkanPada && (
                      <TombolHapusDokumen
                        jenis="setoranPph21"
                        id={d.id}
                        nomor={d.nomor}
                        boleh={bolehHapus}
                        label={d.statusPersetujuan === "DISETUJUI" ? "Batalkan" : "Hapus"}
                        pesanKonfirmasi={d.statusPersetujuan === "DISETUJUI" ? `Batalkan ${d.nomor}? Jurnalnya dibalik dan masa ${d.masaPajak} kembali tercatat belum disetor.` : undefined}
                      />
                    )}
                  </td>
                </tr>
              ))}
              {daftar.length === 0 && <tr><td colSpan={perusahaanId ? 9 : 10} className="kosong">Belum ada setoran.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
