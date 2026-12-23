import Link from "next/link";
import FormulirAksi from "@/komponen/FormulirAksi";
import LencanaRancangan from "@/komponen/acuan-event/LencanaRancangan";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import { buatRancanganFormulir } from "@/lib/aksi/acuanEvent";
import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { lingkupPerusahaan, saringAksesPerusahaan, saringPerusahaan } from "@/lib/perusahaan";

/*
 * Acuan RAB per jenis event: pilih jenis dan skala, lalu dapat rancangan kebutuhan, vendor, dan timeline. Halaman ini
 * hanya memuat jumlah contoh dan nama rancangan, tidak ada NET, jadi isinya sama untuk semua pemegang acuan-event.kelola.
 */

const tanggal = (d: Date | null) => (d ? d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "Belum ada");

export default async function HalamanAcuanEvent() {
  const pengguna = await wajibHak("acuan-event.kelola");
  const lingkup = await lingkupPerusahaan();
  const [acuan, rancangan] = await Promise.all([
    db.acuanEvent.findMany({ orderBy: [{ contohDenganNet: "desc" }, { jumlahContoh: "desc" }, { nama: "asc" }], select: { jenis: true, nama: true, jumlahContoh: true, contohDenganNet: true } }),
    db.rancanganEvent.findMany({
      where: { AND: [saringPerusahaan(lingkup.perusahaanId), await saringAksesPerusahaan(pengguna)] },
      orderBy: { diubahPada: "desc" },
      take: 100,
      select: { id: true, nama: true, peserta: true, hari: true, titik: true, tanggalAcara: true, dibuatOlehNama: true, diterapkanPada: true, statusPersetujuan: true, acuan: { select: { nama: true } }, proyek: { select: { kode: true } } },
    }),
  ]);

  return (
    <div className="space-y-6">
      <KepalaHalaman jejak={[{ label: "Proyek & Event", href: "/proyek" }]} judul="Acuan RAB Event" subjudul="Susun rancangan RAB dari event yang pernah dikerjakan: kebutuhan, vendor yang pernah dipakai, dan timeline mundur dari hari H." />

      {acuan.length === 0 ? (
        <p className="kartu text-sm text-slate-600">Data acuan belum dimuat ke basis data. Minta Superadmin menjalankan skrip impor acuan event.</p>
      ) : (
        <div className="kartu">
          <div className="kepala-kartu">
            <h2 className="judul-kartu">Rancangan baru</h2>
            <p className="subjudul-kartu">Titik berarti jumlah lokasi kerja, misalnya water station dan persimpangan di event lari, atau stan di festival.</p>
          </div>
          <FormulirAksi aksi={buatRancanganFormulir} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="bidang">
                <label className="label" htmlFor="jenis">Jenis event *</label>
                <select id="jenis" name="jenis" required defaultValue="" className="isian min-h-11">
                  <option value="">Pilih jenis event</option>
                  {acuan.map((a) => (
                    <option key={a.jenis} value={a.jenis}>{a.nama} ({a.jumlahContoh} contoh)</option>
                  ))}
                </select>
              </div>
              <div className="bidang">
                <label className="label" htmlFor="nama">Nama rancangan *</label>
                <input id="nama" name="nama" required maxLength={120} className="isian min-h-11" placeholder="Misalnya: Fun run Mei 2027" />
              </div>
              <div className="bidang">
                <label className="label" htmlFor="tanggalAcara">Hari H</label>
                <input id="tanggalAcara" name="tanggalAcara" type="date" className="isian min-h-11" />
              </div>
              <div className="bidang">
                <label className="label" htmlFor="peserta">Peserta *</label>
                <input id="peserta" name="peserta" type="number" min={1} step={1} required className="isian min-h-11" />
              </div>
              <div className="bidang">
                <label className="label" htmlFor="hari">Lama kerja di lokasi (hari) *</label>
                <input id="hari" name="hari" type="number" min={1} max={60} step={1} required className="isian min-h-11" />
              </div>
              <div className="bidang">
                <label className="label" htmlFor="titik">Titik *</label>
                <input id="titik" name="titik" type="number" min={1} step={1} required className="isian min-h-11" />
              </div>
            </div>
            <button type="submit" className="tombol tombol-utama min-h-11 w-full sm:w-auto">Buat rancangan</button>
          </FormulirAksi>
        </div>
      )}

      <div className="kartu kartu-tabel">
        <div className="kepala-kartu"><h2 className="judul-kartu">Rancangan tersimpan</h2></div>
        <div className="bungkus-tabel">
          <table className="tabel tabel-kartu min-w-[44rem]">
            <thead><tr><th>Nama</th><th>Jenis</th><th>Skala</th><th>Hari H</th><th>Dibuat oleh</th><th>Status</th></tr></thead>
            <tbody>
              {rancangan.map((r) => (
                <tr key={r.id}>
                  <td><Link href={`/proyek/acuan-event/${r.id}`} className="tombol-tautan">{r.nama}</Link></td>
                  <td>{r.acuan.nama}</td>
                  <td>{r.peserta.toLocaleString("id-ID")} peserta, {r.hari} hari, {r.titik.toLocaleString("id-ID")} titik</td>
                  <td>{tanggal(r.tanggalAcara)}</td>
                  <td>{r.dibuatOlehNama}</td>
                  <td><LencanaRancangan status={r.statusPersetujuan} diterapkan={!!r.diterapkanPada} proyek={r.proyek?.kode} /></td>
                </tr>
              ))}
              {rancangan.length === 0 && <tr><td colSpan={6} className="kosong">Belum ada rancangan.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {acuan.length > 0 && (
        <div className="kartu kartu-tabel">
          <div className="kepala-kartu">
            <h2 className="judul-kartu">Data yang tersedia</h2>
            <p className="subjudul-kartu">Kolom ada harga berisi jumlah acara yang punya NET per item. Makin sedikit contoh, makin besar kemungkinan acuannya meleset.</p>
          </div>
          <div className="bungkus-tabel">
            <table className="tabel">
              <thead><tr><th>Jenis event</th><th className="text-right">Contoh</th><th className="text-right">Ada harga</th></tr></thead>
              <tbody>
                {acuan.map((a) => (
                  <tr key={a.jenis}><td>{a.nama}</td><td className="text-right angka">{a.jumlahContoh}</td><td className="text-right angka">{a.contohDenganNet}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
