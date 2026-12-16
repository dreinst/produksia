import TombolHapusDokumen from "@/komponen/TombolHapusDokumen";
import Link from "next/link";
import { db } from "@/lib/db";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import { lingkupPerusahaan } from "@/lib/perusahaan";
import { wajibHak } from "@/lib/otentikasi";
import { punyaHak } from "@/lib/hakAkses";
import { bacaParamDaftar, cocokTeks } from "@/lib/daftar";
import KontrolDaftar from "@/komponen/ui/KontrolDaftar";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import { NomorDokumen } from "@/komponen/ui/Lencana";

export default async function HalamanPindahBarang({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const pengguna = await wajibHak("pindah-barang.lihat");
  const bolehHapus = punyaHak(pengguna, "pindah-barang.hapus");
  const param = await bacaParamDaftar(searchParams);
  // Lingkup perusahaan (D1 §7.4): satu perusahaan = dokumen miliknya saja; gabungan = kueri lama + kolom Perusahaan
  const { perusahaanId } = await lingkupPerusahaan();
  const cari = param.q
    ? { OR: [{ nomor: cocokTeks(param.q) }, { keterangan: cocokTeks(param.q) }, { gudangAsal: { nama: cocokTeks(param.q) } }, { gudangTujuan: { nama: cocokTeks(param.q) } }] }
    : undefined;
  const where = perusahaanId ? { AND: [cari ?? {}, { perusahaanId }] } : cari;
  const [total, daftar] = await Promise.all([
    db.pindahBarang.count({ where }),
    db.pindahBarang.findMany({
      where,
      include: { perusahaan: { select: { kode: true, nama: true, warna: true } }, gudangAsal: true, gudangTujuan: true, baris: { include: { barang: { select: { kode: true, nama: true, satuan: true } } } } },
      orderBy: { tanggal: "desc" },
      skip: param.lewati,
      take: param.ambil,
    }),
  ]);

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "Persediaan" }, { label: "Stok per Gudang", href: "/persediaan" }]}
        judul="Pindah Barang"
        subjudul="Perpindahan stok fisik antar gudang. Nilai persediaan tidak berubah, jadi tidak ada jurnal."
        aksi={
          punyaHak(pengguna, "pindah-barang.buat") ? (
            <Link href="/persediaan/pindah/baru" className="tombol tombol-utama">
              + Pindah Barang Baru
            </Link>
          ) : undefined
        }
      />

      <div className="kartu kartu-tabel">
        <KontrolDaftar param={param} total={total} placeholder="Cari nomor / keterangan / gudang…" />
        <div className="bungkus-tabel">
          <table className="tabel tabel-kartu min-w-[44rem]">
            <thead>
              <tr>
                <th>No</th>
                {!perusahaanId && <th>Perusahaan</th>}
                <th>Tanggal</th>
                <th>Dari</th>
                <th>Ke</th>
                <th>Keterangan</th>
                <th>Barang</th>
                <th className="th-lekat" />
              </tr>
            </thead>
            <tbody>
              {daftar.map((p) => (
                <tr key={p.id}>
                  <td><NomorDokumen nomor={p.nomor} /></td>
                  {!perusahaanId && <td><LencanaPerusahaan kode={p.perusahaan.kode} warna={p.perusahaan.warna} nama={p.perusahaan.nama} /></td>}
                  <td className="text-slate-500 whitespace-nowrap">{p.tanggal.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}</td>
                  <td>{p.gudangAsal.nama}</td>
                  <td>{p.gudangTujuan.nama}</td>
                  <td className="text-slate-600">{p.keterangan ?? "-"}</td>
                  <td className="text-slate-600 text-xs">
                    {p.baris.map((b) => (
                      <span key={b.id} className="inline-block mr-2 whitespace-nowrap">
                        <span className="text-slate-800">{b.barang.nama}</span> <span className="mono text-slate-400">{b.barang.kode}</span> × <span className="angka">{Number(b.jumlah).toLocaleString("id-ID")}</span> {b.barang.satuan}
                      </span>
                    ))}
                  </td>
                  <td className="text-right td-lekat"><TombolHapusDokumen jenis="pindahBarang" id={p.id} nomor={p.nomor} boleh={bolehHapus} /></td>
                </tr>
              ))}
              {daftar.length === 0 && (
                <tr>
                  <td colSpan={perusahaanId ? 7 : 8} className="kosong">
                    {param.q ? "Tidak ada yang cocok dengan pencarian." : "Belum ada pindah barang."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
