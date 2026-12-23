import Link from "next/link";
import FormRancangan, { type KartuContoh } from "@/komponen/acuan-event/FormRancangan";
import LencanaRancangan from "@/komponen/acuan-event/LencanaRancangan";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import { db } from "@/lib/db";
import { punyaHak } from "@/lib/hakAkses";
import { wajibHak } from "@/lib/otentikasi";
import { lingkupPerusahaan, saringAksesPerusahaan, saringPerusahaan } from "@/lib/perusahaan";

/*
 * Acuan RAB per jenis event: pilih jenis dan satu RAB acara lama, lalu tabelnya disalin menjadi rancangan. Kelengkapan
 * NET dan catatan sumber tiap contoh, juga jumlah acuan ber-NET, hanya disusun untuk pemegang grade-event.kelola. Urutan
 * contohnya menurut jumlah barang, sama untuk semua peran, jadi tidak membocorkan kelengkapan NET.
 */

const tanggal = (d: Date | null) => (d ? d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "Belum ada");

/** "2026-04-23" atau "2026-12" menjadi "April 2026". */
const teksBulan = (t: string) => new Date(`${t.slice(0, 7)}-01T00:00:00Z`).toLocaleDateString("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });

export default async function HalamanAcuanEvent() {
  const pengguna = await wajibHak("acuan-event.kelola");
  const lingkup = await lingkupPerusahaan();
  const lihatNet = punyaHak(pengguna, "grade-event.kelola");
  const [acuan, contoh, rancangan] = await Promise.all([
    db.acuanEvent.findMany({ orderBy: [{ jumlahContoh: "desc" }, { nama: "asc" }], select: { jenis: true, nama: true, jumlahContoh: true, contohDenganNet: true } }),
    db.contohRab.findMany({ orderBy: { urut: "asc" }, select: { kunci: true, jenis: true, nama: true, tanggal: true, peserta: true, hari: true, titik: true, jumlahBarang: true, barangBerNet: true, tanda: true } }),
    db.rancanganEvent.findMany({
      where: { AND: [saringPerusahaan(lingkup.perusahaanId), await saringAksesPerusahaan(pengguna)] },
      orderBy: { diubahPada: "desc" },
      take: 100,
      select: { id: true, nama: true, peserta: true, hari: true, titik: true, tanggalAcara: true, dibuatOlehNama: true, diterapkanPada: true, statusPersetujuan: true, acuan: { select: { nama: true } }, proyek: { select: { kode: true } } },
    }),
  ]);

  const kartu = contoh.map((c): KartuContoh => ({
    kunci: c.kunci, jenis: c.jenis, nama: c.nama, tanggal: c.tanggal && teksBulan(c.tanggal), jumlahBarang: c.jumlahBarang,
    skala: [c.peserta && `${c.peserta.toLocaleString("id-ID")} peserta`, c.hari && `${c.hari} hari`, c.titik && `${c.titik.toLocaleString("id-ID")} titik`].filter(Boolean).join(", "),
    harga: lihatNet ? { berNet: c.barangBerNet, tanda: c.tanda } : null,
  }));

  return (
    <div className="space-y-6">
      <KepalaHalaman jejak={[{ label: "Proyek & Event", href: "/proyek" }]} judul="Acuan RAB Event" subjudul="Susun RAB event baru dari RAB acara yang pernah dikerjakan, lengkap dengan bagian, barang, vendor, dan timeline mundur dari hari H." />

      {acuan.length === 0 ? (
        <p className="kartu text-sm text-slate-600">Data acuan belum dimuat ke basis data. Minta Superadmin menjalankan skrip impor acuan event.</p>
      ) : (
        <div className="kartu">
          <div className="kepala-kartu">
            <h2 className="judul-kartu">Rancangan baru</h2>
            <p className="subjudul-kartu">Pilih satu RAB acara lama sebagai contoh. Seluruh barisnya disalin, lalu bisa kamu ubah, tambah, atau hapus.</p>
          </div>
          <FormRancangan jenis={acuan.map((a) => ({ jenis: a.jenis, nama: a.nama }))} contoh={kartu} />
        </div>
      )}

      <div className="kartu kartu-tabel" data-leo="rancangan-tersimpan">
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
            <p className="subjudul-kartu">{lihatNet ? "Kolom ada harga berisi jumlah acara yang punya NET per item. " : ""}Makin sedikit contoh, makin besar kemungkinan acuannya meleset.</p>
          </div>
          <div className="bungkus-tabel">
            <table className="tabel">
              <thead><tr><th>Jenis event</th><th className="text-right">Contoh</th>{lihatNet && <th className="text-right">Ada harga</th>}</tr></thead>
              <tbody>
                {acuan.map((a) => (
                  <tr key={a.jenis}><td>{a.nama}</td><td className="text-right angka">{a.jumlahContoh}</td>{lihatNet && <td className="text-right angka">{a.contohDenganNet}</td>}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
