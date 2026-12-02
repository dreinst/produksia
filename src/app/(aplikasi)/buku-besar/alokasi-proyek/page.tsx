import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { punyaHak } from "@/lib/hakAkses";
import { lingkupPerusahaan, saringAksesPerusahaan, saringMilikAtauBersama, PERUSAHAAN_UTAMA } from "@/lib/perusahaan";
import { buatAlokasiBiayaProyekFormulir } from "@/lib/aksi/alokasiBiaya";
import { formatTanggal, hariIniWib } from "@/lib/waktu";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import FormulirAksi from "@/komponen/FormulirAksi";
import TombolHapusDokumen from "@/komponen/TombolHapusDokumen";
import { SelPersetujuan } from "@/komponen/KontrolPersetujuan";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import EditorAlokasiProyek from "@/komponen/buku-besar/EditorAlokasiProyek";

const rp = (v: { toString(): string } | number) => `Rp ${Number(v.toString()).toLocaleString("id-ID")}`;

/**
 * Alokasi Biaya Proyek (tahap 3, KEBIJAKAN-AKUNTANSI.md "Dimensi proyek"). Memindahkan biaya yang sudah tercatat tanpa
 * proyek di satu akun beban ke beberapa proyek lewat satu jurnal JU-ALB, dengan alur persetujuan. Pilihan akun
 * menampilkan biaya tanpa proyek tahun berjalan sebagai batas atas.
 */
export default async function HalamanAlokasiBiayaProyek() {
  const pengguna = await wajibHak("jurnal.lihat");
  const bolehBuat = punyaHak(pengguna, "jurnal.buat");
  const bolehHapus = punyaHak(pengguna, "jurnal.hapus");
  const { perusahaanId } = await lingkupPerusahaan();
  const pemilik = perusahaanId ?? PERUSAHAAN_UTAMA;
  const saring = perusahaanId ? { perusahaanId } : await saringAksesPerusahaan();
  const hariIni = hariIniWib();
  const awalTahun = new Date(`${hariIni.slice(0, 4)}-01-01T00:00:00`);
  const [daftar, akunBeban, proyek, saldo] = await Promise.all([
    db.alokasiBiayaProyek.findMany({
      where: saring,
      include: {
        akunBeban: { select: { kode: true, nama: true } },
        jurnal: { select: { nomor: true } },
        perusahaan: { select: { kode: true, nama: true, warna: true } },
        baris: { orderBy: { urutan: "asc" }, include: { proyek: { select: { kode: true, nama: true } } } },
      },
      orderBy: [{ tanggal: "desc" }, { nomor: "desc" }],
      take: 100,
    }),
    bolehBuat ? db.akun.findMany({ where: { jenis: "BEBAN", kelompok: false, ...saringMilikAtauBersama(pemilik) }, orderBy: { kode: "asc" }, select: { id: true, kode: true, nama: true } }) : [],
    bolehBuat ? db.proyek.findMany({ where: { perusahaanId: pemilik, status: { notIn: ["BATAL", "DIARSIP"] } }, orderBy: { kode: "asc" }, select: { id: true, kode: true, nama: true } }) : [],
    bolehBuat
      ? db.barisJurnal.groupBy({ by: ["akunId"], where: { proyekId: null, akun: { jenis: "BEBAN" }, jurnal: { perusahaanId: pemilik, tanggal: { gte: awalTahun }, sumber: { not: "PENUTUP" } } }, _sum: { debit: true, kredit: true } })
      : [],
  ]);
  const sisa = new Map(saldo.map((s) => [s.akunId, Number(s._sum.debit ?? 0) - Number(s._sum.kredit ?? 0)]));

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "Buku Besar" }]}
        judul="Alokasi Biaya Proyek"
        subjudul="Memindahkan biaya yang tercatat tanpa proyek ke beberapa proyek dengan nominal per proyek. Jurnal saat disetujui: Dr akun beban (per proyek) / Cr akun beban yang sama (tanpa proyek). Laba rugi perusahaan tidak berubah, laporan per proyek ikut berubah."
      />

      {bolehBuat && (
        <FormulirAksi aksi={buatAlokasiBiayaProyekFormulir} className="kartu grid grid-cols-1 md:grid-cols-3 gap-4 items-end" pesanSukses="Alokasi biaya proyek tersimpan">
          <input type="hidden" name="perusahaanId" value={pemilik} />
          <div className="md:col-span-3">
            <h2 className="judul-kartu">Alokasi baru</h2>
            {!perusahaanId && <p className="subjudul-kartu">Lingkup semua perusahaan: alokasi dicatat untuk DPRO. Pilih lingkup perusahaan lain untuk mengalokasikan biayanya.</p>}
          </div>
          <div className="bidang">
            <label className="label" htmlFor="tanggal">Tanggal *</label>
            <input id="tanggal" name="tanggal" type="date" className="isian" required defaultValue={hariIni} max={hariIni} />
          </div>
          <div className="bidang md:col-span-2">
            <label className="label" htmlFor="akunBebanId">Akun beban *</label>
            <select id="akunBebanId" name="akunBebanId" className="isian" required defaultValue="">
              <option value="">-</option>
              {akunBeban.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.kode} - {a.nama}
                  {sisa.get(a.id) ? ` (tanpa proyek tahun ini ${rp(sisa.get(a.id)!)})` : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="bidang md:col-span-3">
            <label className="label" htmlFor="keterangan">Keterangan</label>
            <input id="keterangan" name="keterangan" className="isian" maxLength={300} placeholder="Misalnya: sewa gudang Oktober dibagi per event" />
          </div>
          <EditorAlokasiProyek daftarProyek={proyek.map((p) => ({ id: p.id, label: `${p.kode} - ${p.nama}` }))} />
          <p className="md:col-span-2 text-sm text-slate-500">
            Total tidak boleh melebihi biaya akun itu yang belum berproyek dari awal tahun sampai tanggal alokasi. Batas ini diperiksa lagi saat disetujui.
          </p>
          <button type="submit" className="tombol tombol-utama">Simpan alokasi</button>
        </FormulirAksi>
      )}

      <div className="kartu kartu-tabel">
        <div className="bungkus-tabel">
          <table className="tabel min-w-[60rem]">
            <thead>
              <tr>
                <th>No</th>
                {!perusahaanId && <th>Perusahaan</th>}
                <th>Tanggal</th>
                <th>Akun</th>
                <th>Proyek tujuan</th>
                <th className="text-right">Jumlah</th>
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
                  <td>{formatTanggal(d.tanggal)}</td>
                  <td className="text-sm">
                    <span className="mono">{d.akunBeban.kode}</span> {d.akunBeban.nama}
                    {d.keterangan && <div className="text-slate-500">{d.keterangan}</div>}
                  </td>
                  <td className="text-sm">
                    {d.baris.map((b) => (
                      <div key={b.id}>
                        <span className="mono">{b.proyek.kode}</span> {rp(b.jumlah)}
                      </div>
                    ))}
                  </td>
                  <td className="text-right angka">{rp(d.jumlah)}</td>
                  <td className="mono text-slate-500">{d.jurnal?.nomor ?? "-"}</td>
                  <td>
                    {d.dibatalkanPada ? (
                      <span className="lencana lencana-rose" title={`Dibatalkan ${formatTanggal(d.dibatalkanPada)} oleh ${d.dibatalkanOlehNama ?? "-"}`}>Dibatalkan</span>
                    ) : (
                      <SelPersetujuan jenis="alokasiBiaya" kode="jurnal" id={d.id} nomor={d.nomor} status={d.statusPersetujuan} diajukanOlehId={d.diajukanOlehId} pengguna={pengguna} catatanPenolakan={d.catatanPenolakan} />
                    )}
                  </td>
                  <td className="text-right">
                    {!d.dibatalkanPada && (
                      <TombolHapusDokumen
                        jenis="alokasiBiaya"
                        id={d.id}
                        nomor={d.nomor}
                        boleh={bolehHapus}
                        label={d.statusPersetujuan === "DISETUJUI" ? "Batalkan" : "Hapus"}
                        pesanKonfirmasi={d.statusPersetujuan === "DISETUJUI" ? `Batalkan ${d.nomor}? Jurnalnya dibalik dan biaya kembali tercatat tanpa proyek.` : undefined}
                      />
                    )}
                  </td>
                </tr>
              ))}
              {daftar.length === 0 && <tr><td colSpan={perusahaanId ? 8 : 9} className="kosong">Belum ada alokasi biaya proyek.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
