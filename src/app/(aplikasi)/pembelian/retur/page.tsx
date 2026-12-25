import { bolehLihatHarga, punyaHak } from "@/lib/hakAkses";
import { SelSisaRetur, TautanPengembalian } from "@/komponen/pengembalian/SisaRetur";
import { sisaReturFaktur } from "@/lib/pengembalianRetur";
import TombolHapusDokumen from "@/komponen/TombolHapusDokumen";
import KontrolDaftar from "@/komponen/ui/KontrolDaftar";
import { bacaParamDaftar, cocokTeks } from "@/lib/daftar";
import { wajibHak } from "@/lib/otentikasi";
import { db } from "@/lib/db";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import { lingkupPerusahaan } from "@/lib/perusahaan";
import { NomorDokumen } from "@/komponen/ui/Lencana";

export default async function HalamanReturPembelian({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const pengguna = await wajibHak("retur-pembelian.lihat");
  const bolehHapus = punyaHak(pengguna, "retur-pembelian.hapus");
  const param = await bacaParamDaftar(searchParams);
  const { perusahaanId } = await lingkupPerusahaan();
  const cari = param.q ? { OR: [{ nomor: cocokTeks(param.q) }, { faktur: { nomor: cocokTeks(param.q) } }, { faktur: { pemasok: { nama: cocokTeks(param.q) } } }] } : undefined;
  const where = perusahaanId ? { AND: [cari ?? {}, { perusahaanId }] } : cari;
  const [total, daftarRetur] = await Promise.all([
    db.returPembelian.count({ where }),
    db.returPembelian.findMany({ where, include: { perusahaan: { select: { kode: true, nama: true, warna: true } }, faktur: { include: { pemasok: true } }, gudang: true }, orderBy: { tanggal: "desc" }, skip: param.lewati, take: param.ambil }),
  ]);

  const lihatHarga = bolehLihatHarga(pengguna);
  const bolehKembalikan = punyaHak(pengguna, "pengembalian-retur-pembelian.buat");
  const hitung = await sisaReturFaktur(db, "beli", daftarRetur.map((r) => r.fakturId));

  return (
    <div className="space-y-6">
      <h1 className="judul-halaman">Retur Pembelian</h1>
      <p className="redup">
        Retur dibuat dari halaman Faktur Pembelian (tombol &quot;Retur&quot;).
      </p>

      <div className="kartu kartu-tabel">
        <KontrolDaftar param={param} total={total} placeholder="Cari nomor / faktur / pemasok…" />
        <div className="bungkus-tabel">
        <table className="tabel tabel-kartu min-w-[44rem]">
        <thead>
          <tr>
            <th>No</th>
            {!perusahaanId && <th>Perusahaan</th>}
            <th>Tanggal</th>
            <th>Faktur</th>
            <th>Pemasok</th>
            <th>Gudang</th>
            <th>Alasan</th>
            {lihatHarga && <th className="text-right">Belum dikembalikan</th>}
            <th />
          </tr>
        </thead>
        <tbody>
          {daftarRetur.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap"><NomorDokumen nomor={r.nomor} /></td>
              {!perusahaanId && <td><LencanaPerusahaan kode={r.perusahaan.kode} warna={r.perusahaan.warna} nama={r.perusahaan.nama} /></td>}
              <td className="text-slate-500 whitespace-nowrap">{r.tanggal.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}</td>
              <td>{r.faktur.nomor}</td>
              <td>{r.faktur.pemasok.nama}</td>
              <td>{r.gudang.nama}</td>
              <td>{r.alasan ?? "-"}</td>
              {lihatHarga && <td className="text-right angka"><SelSisaRetur hitung={hitung.get(r.id)} /></td>}
              <td className="text-right">
                <span className="inline-flex items-center gap-3">
                  <TautanPengembalian sisi="beli" returId={r.id} hitung={hitung.get(r.id)} boleh={bolehKembalikan} />
                  <TombolHapusDokumen jenis="returPembelian" id={r.id} nomor={r.nomor} boleh={bolehHapus} />
                </span>
              </td>
            </tr>
          ))}
          {daftarRetur.length === 0 && (
            <tr>
              <td colSpan={7 + (perusahaanId ? 0 : 1) + (lihatHarga ? 1 : 0)} className="kosong">
                {param.q ? "Tidak ada yang cocok dengan pencarian." : "Belum ada retur pembelian."}
              </td>
            </tr>
          )}
        </tbody>
        </table>
      </div></div>
    </div>
  );
}
