import Link from "next/link";
import TombolHapusDokumen from "@/komponen/TombolHapusDokumen";
import KontrolDaftar from "@/komponen/ui/KontrolDaftar";
import { NomorDokumen, Rp } from "@/komponen/ui/Lencana";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import { bacaParamDaftar, cocokTeks } from "@/lib/daftar";
import { db } from "@/lib/db";
import { punyaHak } from "@/lib/hakAkses";
import { wajibHak } from "@/lib/otentikasi";
import { lingkupPerusahaan, saringPerusahaan } from "@/lib/perusahaan";
import { formatTanggal } from "@/lib/waktu";

export default async function HalamanPembatalanPesanan({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const pengguna = await wajibHak("pembatalan-pesanan.lihat");
  const bolehHapus = punyaHak(pengguna, "pembatalan-pesanan.hapus");
  const lihatPesanan = punyaHak(pengguna, "pesanan.lihat");
  const param = await bacaParamDaftar(searchParams);
  const { perusahaanId } = await lingkupPerusahaan();
  const q = param.q;
  const where = {
    AND: [
      saringPerusahaan(perusahaanId),
      q ? { OR: [{ nomor: cocokTeks(q) }, { alasan: cocokTeks(q) }, { pesanan: { nomor: cocokTeks(q) } }, { pesanan: { pelanggan: { nama: cocokTeks(q) } } }, { hangus: { some: { uangMuka: { nomor: cocokTeks(q) } } } }] } : {},
    ],
  };
  const [total, daftar] = await Promise.all([
    db.pembatalanPesanan.count({ where }),
    db.pembatalanPesanan.findMany({
      where,
      select: {
        id: true, nomor: true, tanggal: true, alasan: true, jumlah: true,
        pesanan: { select: { id: true, nomor: true, pelanggan: { select: { nama: true } } } },
        hangus: { select: { uangMuka: { select: { nomor: true } } }, orderBy: { uangMuka: { nomor: "asc" } } },
        perusahaan: { select: { kode: true, nama: true, warna: true } },
      },
      orderBy: [{ tanggal: "desc" }, { nomor: "desc" }],
      skip: param.lewati,
      take: param.ambil,
    }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="judul-halaman">Pembatalan Pesanan</h1>
      <p className="redup">
        Pesanan yang batal. Sisa uang mukanya menjadi pendapatan dan tidak dikembalikan ke pelanggan. Dibuat dari tombol &quot;Batalkan pesanan&quot; di halaman <Link href="/penjualan/pesanan" className="tombol-tautan">pesanannya</Link>.
      </p>
      <div className="kartu kartu-tabel">
        <KontrolDaftar param={param} total={total} placeholder="Cari nomor / pesanan / uang muka / pelanggan…" />
        <div className="bungkus-tabel">
          <table className="tabel tabel-kartu min-w-[44rem]">
            <thead>
              <tr>
                <th>No</th>
                {!perusahaanId && <th>Perusahaan</th>}
                <th>Tanggal</th>
                <th>Pesanan</th>
                <th>Pelanggan</th>
                <th>Uang muka</th>
                <th className="text-right">Jadi pendapatan</th>
                <th>Alasan</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {daftar.map((b) => (
                <tr key={b.id}>
                  <td className="whitespace-nowrap"><NomorDokumen nomor={b.nomor} /></td>
                  {!perusahaanId && <td><LencanaPerusahaan kode={b.perusahaan.kode} warna={b.perusahaan.warna} nama={b.perusahaan.nama} /></td>}
                  <td className="text-slate-500 whitespace-nowrap">{formatTanggal(b.tanggal)}</td>
                  <td>{lihatPesanan ? <Link href={`/penjualan/pesanan/${b.pesanan.id}`} className="tombol-tautan">{b.pesanan.nomor}</Link> : b.pesanan.nomor}</td>
                  <td>{b.pesanan.pelanggan.nama}</td>
                  <td>{b.hangus.map((h) => h.uangMuka.nomor).join(", ") || "-"}</td>
                  <td className="text-right angka"><Rp nilai={b.jumlah} /></td>
                  <td className="[overflow-wrap:anywhere]">{b.alasan}</td>
                  <td className="text-right">
                    <TombolHapusDokumen
                      jenis="pembatalanPesanan"
                      id={b.id}
                      nomor={b.nomor}
                      boleh={bolehHapus}
                      label="Aktifkan lagi"
                      pesanKonfirmasi={`Aktifkan lagi ${b.pesanan.nomor}? ${b.hangus.length ? "Pendapatan dari uang mukanya dibalik dan uang mukanya bisa dipakai lagi. " : ""}${b.nomor} dihapus dan tercatat di log aktivitas.`}
                    />
                  </td>
                </tr>
              ))}
              {daftar.length === 0 && (
                <tr>
                  <td colSpan={perusahaanId ? 8 : 9} className="kosong">{q ? "Tidak ada yang cocok dengan pencarian." : "Belum ada pesanan yang dibatalkan."}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
