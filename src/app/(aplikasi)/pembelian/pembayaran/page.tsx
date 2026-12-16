import { bolehLihatHarga, punyaHak } from "@/lib/hakAkses";
import TombolHapusDokumen from "@/komponen/TombolHapusDokumen";
import KontrolDaftar from "@/komponen/ui/KontrolDaftar";
import { bacaParamDaftar, cocokTeks } from "@/lib/daftar";
import { wajibHak } from "@/lib/otentikasi";
import { db } from "@/lib/db";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import { lingkupPerusahaan } from "@/lib/perusahaan";
import { NomorDokumen, labelMetodeBayar } from "@/komponen/ui/Lencana";

export default async function HalamanPembayaranPembelian({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const pengguna = await wajibHak("pembayaran.lihat");
  // peran tanpa harga yang diberi hak dokumen: kolom uang tidak dirender (tahap 1 butir 7)
  const lihatHarga = bolehLihatHarga(pengguna);
  const bolehHapus = punyaHak(pengguna, "pembayaran.hapus");
  const param = await bacaParamDaftar(searchParams);
  // Lingkup perusahaan (D1 §7.4): satu perusahaan = dokumen miliknya saja; gabungan = kueri lama + kolom Perusahaan
  const { perusahaanId } = await lingkupPerusahaan();
  const cari = param.q ? { OR: [{ nomor: cocokTeks(param.q) }, { faktur: { nomor: cocokTeks(param.q) } }, { pemasok: { nama: cocokTeks(param.q) } }] } : undefined;
  const where = perusahaanId ? { AND: [cari ?? {}, { perusahaanId }] } : cari;
  const [total, daftarPembayaran] = await Promise.all([
    db.pembayaranPembelian.count({ where }),
    db.pembayaranPembelian.findMany({ where, include: { perusahaan: { select: { kode: true, nama: true, warna: true } }, pemasok: true, faktur: true }, orderBy: { tanggal: "desc" }, skip: param.lewati, take: param.ambil }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="judul-halaman">Pembayaran Pembelian</h1>
      <p className="redup">
        Pembayaran dibuat dari halaman Faktur Pembelian (tombol &quot;Bayar&quot;).
      </p>

      <div className="kartu kartu-tabel">
        <KontrolDaftar param={param} total={total} placeholder="Cari nomor / faktur / pemasok…" />
        <div className="bungkus-tabel">
        <table className="tabel tabel-kartu min-w-[36rem]">
        <thead>
          <tr>
            <th>No</th>
            {!perusahaanId && <th>Perusahaan</th>}
            <th>Tanggal</th>
            <th>Faktur</th>
            <th>Pemasok</th>
            {lihatHarga && <th className="text-right">Jumlah</th>}
            <th>Metode</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {daftarPembayaran.map((p) => (
            <tr key={p.id}>
              <td><NomorDokumen nomor={p.nomor} /></td>
              {!perusahaanId && <td><LencanaPerusahaan kode={p.perusahaan.kode} warna={p.perusahaan.warna} nama={p.perusahaan.nama} /></td>}
              <td className="text-slate-500 whitespace-nowrap">{p.tanggal.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}</td>
              <td>{p.faktur.nomor}</td>
              <td>{p.pemasok.nama}</td>
              {lihatHarga && <td className="text-right angka">{Number(p.jumlah).toLocaleString("id-ID")}</td>}
              <td>{labelMetodeBayar(p.metodeBayar)}</td>
              <td className="text-right"><TombolHapusDokumen jenis="pembayaran" id={p.id} nomor={p.nomor} boleh={bolehHapus} /></td>
            </tr>
          ))}
          {daftarPembayaran.length === 0 && (
            <tr>
              <td colSpan={perusahaanId ? 7 : 8} className="kosong">
                {param.q ? "Tidak ada yang cocok dengan pencarian." : "Belum ada pembayaran."}
              </td>
            </tr>
          )}
        </tbody>
        </table>
      </div></div>
    </div>
  );
}
