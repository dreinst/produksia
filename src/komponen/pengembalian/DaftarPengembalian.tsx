import TombolHapusDokumen from "@/komponen/TombolHapusDokumen";
import KontrolDaftar from "@/komponen/ui/KontrolDaftar";
import { NomorDokumen, Rp } from "@/komponen/ui/Lencana";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import { bacaParamDaftar, cocokTeks } from "@/lib/daftar";
import { db } from "@/lib/db";
import { bolehLihatHarga, punyaHak } from "@/lib/hakAkses";
import { wajibHak } from "@/lib/otentikasi";
import { SISI_RETUR, type SisiRetur } from "@/lib/pengembalianRetur";
import { lingkupPerusahaan, saringPerusahaan } from "@/lib/perusahaan";
import { formatTanggal } from "@/lib/waktu";

const DASAR = { retur: { select: { nomor: true } }, akun: { select: { kode: true, nama: true } }, perusahaan: { select: { kode: true, nama: true, warna: true } } } as const;

async function bacaDaftar(sisi: SisiRetur, q: string, perusahaanId: string | null, skip: number, take: number) {
  const orderBy = [{ tanggal: "desc" as const }, { nomor: "desc" as const }];
  const umum = [{ nomor: cocokTeks(q) }, { retur: { nomor: cocokTeks(q) } }, { faktur: { nomor: cocokTeks(q) } }];
  if (sisi === "jual") {
    const where = { AND: [saringPerusahaan(perusahaanId), q ? { OR: [...umum, { faktur: { pelanggan: { nama: cocokTeks(q) } } }] } : {}] };
    const [total, baris] = await Promise.all([
      db.pengembalianReturPenjualan.count({ where }),
      db.pengembalianReturPenjualan.findMany({ where, include: { ...DASAR, faktur: { select: { nomor: true, pelanggan: { select: { nama: true } } } } }, orderBy, skip, take }),
    ]);
    return { total, baris: baris.map((b) => ({ ...b, pihak: b.faktur.pelanggan.nama })) };
  }
  const where = { AND: [saringPerusahaan(perusahaanId), q ? { OR: [...umum, { faktur: { pemasok: { nama: cocokTeks(q) } } }] } : {}] };
  const [total, baris] = await Promise.all([
    db.pengembalianReturPembelian.count({ where }),
    db.pengembalianReturPembelian.findMany({ where, include: { ...DASAR, faktur: { select: { nomor: true, pemasok: { select: { nama: true } } } } }, orderBy, skip, take }),
  ]);
  return { total, baris: baris.map((b) => ({ ...b, pihak: b.faktur.pemasok.nama })) };
}

export default async function DaftarPengembalian({ sisi, searchParams }: { sisi: SisiRetur; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = SISI_RETUR[sisi];
  const pengguna = await wajibHak(`${s.hak}.lihat`);
  const lihatHarga = bolehLihatHarga(pengguna);
  const bolehHapus = punyaHak(pengguna, `${s.hak}.hapus`);
  const param = await bacaParamDaftar(searchParams);
  const { perusahaanId } = await lingkupPerusahaan();
  const { total, baris } = await bacaDaftar(sisi, param.q, perusahaanId, param.lewati, param.ambil);

  return (
    <div className="space-y-6">
      <h1 className="judul-halaman">{s.label}</h1>
      <p className="redup">
        {sisi === "jual" ? "Uang yang dikembalikan ke pelanggan karena retur membuat fakturnya kelebihan bayar." : "Uang yang diterima kembali dari pemasok karena retur membuat fakturnya kelebihan bayar."} Dibuat dari{" "}
        <a href={s.daftarRetur} className="tombol-tautan">halaman Retur</a>.
      </p>
      <div className="kartu kartu-tabel">
        <KontrolDaftar param={param} total={total} placeholder={`Cari nomor / retur / faktur / ${s.pihak.toLowerCase()}…`} />
        <div className="bungkus-tabel">
          <table className="tabel tabel-kartu min-w-[44rem]">
            <thead>
              <tr>
                <th>No</th>
                {!perusahaanId && <th>Perusahaan</th>}
                <th>Tanggal</th>
                <th>Retur</th>
                <th>Faktur</th>
                <th>{s.pihak}</th>
                <th>Kas/Bank</th>
                {lihatHarga && <th className="text-right">Jumlah</th>}
                <th>Catatan</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {baris.map((b) => (
                <tr key={b.id}>
                  <td className="whitespace-nowrap"><NomorDokumen nomor={b.nomor} /></td>
                  {!perusahaanId && <td><LencanaPerusahaan kode={b.perusahaan.kode} warna={b.perusahaan.warna} nama={b.perusahaan.nama} /></td>}
                  <td className="text-slate-500 whitespace-nowrap">{formatTanggal(b.tanggal)}</td>
                  <td>{b.retur.nomor}</td>
                  <td>{b.faktur.nomor}</td>
                  <td>{b.pihak}</td>
                  <td>{b.akun.nama}</td>
                  {lihatHarga && <td className="text-right angka"><Rp nilai={b.jumlah} /></td>}
                  <td>{b.catatan ?? "-"}</td>
                  <td className="text-right">
                    <span className="inline-flex items-center gap-3">
                      {lihatHarga && <a href={`/cetak/pengembalian/${sisi}/${b.id}`} target="_blank" rel="noopener" className="tombol-tautan">Cetak</a>}
                      <TombolHapusDokumen jenis={sisi === "jual" ? "pengembalianReturPenjualan" : "pengembalianReturPembelian"} id={b.id} nomor={b.nomor} boleh={bolehHapus} />
                    </span>
                  </td>
                </tr>
              ))}
              {baris.length === 0 && (
                <tr>
                  <td colSpan={8 + (perusahaanId ? 0 : 1) + (lihatHarga ? 1 : 0)} className="kosong">{param.q ? "Tidak ada yang cocok dengan pencarian." : "Belum ada pengembalian uang."}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
