import TombolHapusDokumen from "@/komponen/TombolHapusDokumen";
import { bolehLihatHarga, punyaHak, type Hak } from "@/lib/hakAkses";
import KontrolDaftar from "@/komponen/ui/KontrolDaftar";
import { bacaParamDaftar, cocokTeks } from "@/lib/daftar";
import { wajibHak } from "@/lib/otentikasi";
import Link from "next/link";
import { NomorDokumen, LencanaStatus } from "@/komponen/ui/Lencana";
import { SelPersetujuan } from "@/komponen/KontrolPersetujuan";
import { db } from "@/lib/db";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import { lingkupPerusahaan } from "@/lib/perusahaan";

export default async function HalamanFakturPembelian({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const pengguna = await wajibHak("faktur-pembelian.lihat");
  // peran tanpa harga yang diberi hak dokumen: kolom uang tidak dirender (tahap 1 butir 7)
  const lihatHarga = bolehLihatHarga(pengguna);
  const boleh = (hak: Hak) => punyaHak(pengguna, hak);
  const bolehHapus = boleh("faktur-pembelian.hapus");
  const param = await bacaParamDaftar(searchParams);
  // Lingkup perusahaan (D1 §7.4): satu perusahaan = dokumen miliknya saja; gabungan = kueri lama + kolom Perusahaan
  const { perusahaanId } = await lingkupPerusahaan();
  const cari = param.q ? { OR: [{ nomor: cocokTeks(param.q) }, { pemasok: { nama: cocokTeks(param.q) } }] } : undefined;
  const where = perusahaanId ? { AND: [cari ?? {}, { perusahaanId }] } : cari;
  const [total, daftarFaktur] = await Promise.all([
    db.fakturPembelian.count({ where }),
    db.fakturPembelian.findMany({ where, include: { perusahaan: { select: { kode: true, nama: true, warna: true } }, pemasok: true, pembayaran: true }, orderBy: { tanggal: "desc" }, skip: param.lewati, take: param.ambil }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="judul-halaman">Faktur Pembelian</h1>
      <p className="redup">
        Faktur dibuat dari halaman Pesanan Pembelian (tombol &quot;Fakturkan&quot;). Selama alur persetujuan
        menyala, faktur baru berstatus Draf dan belum menambah hutang di buku besar sampai disetujui pengguna lain.
      </p>

      <div className="kartu kartu-tabel">
        <KontrolDaftar param={param} total={total} placeholder="Cari nomor / pemasok…" />
        <div className="bungkus-tabel">
        <table className="tabel tabel-kartu min-w-[36rem]">
        <thead>
          <tr>
            <th>No</th>
            {!perusahaanId && <th>Perusahaan</th>}
            <th>Tanggal</th>
            <th>Pemasok</th>
            {lihatHarga && <th className="text-right">Total</th>}
            {lihatHarga && <th className="text-right">Terbayar</th>}
            <th>Status</th>
            <th>Persetujuan</th>
            <th className="th-lekat" />
          </tr>
        </thead>
        <tbody>
          {daftarFaktur.map((inv) => {
            const paid = inv.pembayaran.reduce((s, p) => s + Number(p.jumlah), 0);
            return (
              <tr key={inv.id}>
                <td><NomorDokumen nomor={inv.nomor} /></td>
                {!perusahaanId && <td><LencanaPerusahaan kode={inv.perusahaan.kode} warna={inv.perusahaan.warna} nama={inv.perusahaan.nama} /></td>}
                <td className="text-slate-500 whitespace-nowrap">{inv.tanggal.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}</td>
                <td>{inv.pemasok.nama}</td>
                {lihatHarga && <td className="text-right angka">{Number(inv.total).toLocaleString("id-ID")}</td>}
                {lihatHarga && <td className="text-right angka">{paid.toLocaleString("id-ID")}</td>}
                <td><LencanaStatus status={inv.status} /></td>
                <td>
                  <SelPersetujuan
                    jenis="fakturPembelian"
                    kode="faktur-pembelian"
                    id={inv.id}
                    nomor={inv.nomor}
                    status={inv.statusPersetujuan}
                    diajukanOlehId={inv.diajukanOlehId}
                    pengguna={pengguna}
                    catatanPenolakan={inv.catatanPenolakan}
                  />
                </td>
                <td className="space-x-3 whitespace-nowrap td-lekat">
                  {inv.statusPersetujuan === "DISETUJUI" && inv.status !== "LUNAS" && boleh("pembayaran.buat") && (
                    <Link
                      href={`/pembelian/pembayaran/baru?fakturId=${inv.id}`}
                      className="tombol-tautan"
                    >
                      Bayar
                    </Link>
                  )}
                  {inv.statusPersetujuan === "DISETUJUI" && boleh("retur-pembelian.buat") && (
                    <Link
                    href={`/pembelian/retur/baru?fakturId=${inv.id}`}
                    className="tombol-tautan"
                  >
                    Retur
                  </Link>
                  )}
                  <TombolHapusDokumen jenis="fakturPembelian" id={inv.id} nomor={inv.nomor} boleh={bolehHapus} />
                </td>
              </tr>
            );
          })}
          {daftarFaktur.length === 0 && (
            <tr>
              <td colSpan={perusahaanId ? 8 : 9} className="kosong">
                {param.q ? "Tidak ada yang cocok dengan pencarian." : "Belum ada faktur pembelian."}
              </td>
            </tr>
          )}
        </tbody>
        </table>
      </div></div>
    </div>
  );
}
