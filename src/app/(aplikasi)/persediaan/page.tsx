import Link from "next/link";
import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { bolehLihatHarga, punyaHak } from "@/lib/hakAkses";
import { bacaParamDaftar, cocokTeks } from "@/lib/daftar";
import { periksaSinkron } from "@/lib/sinkron";
import KontrolDaftar from "@/komponen/ui/KontrolDaftar";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import Ikon from "@/komponen/ui/Ikon";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import { lingkupPerusahaan } from "@/lib/perusahaan";
import { kunciDiLuar, petaDiLuar } from "@/lib/stok";

export default async function HalamanPersediaan({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const pengguna = await wajibHak("persediaan.lihat");
  // Gudang tidak menerima harga: kolom harga, margin, dan nilai rupiah persediaan tidak dihitung maupun dirender
  const lihatHarga = bolehLihatHarga(pengguna);
  const param = await bacaParamDaftar(searchParams);
  // Lingkup perusahaan (D1 §7.4, §8.4): stok menurut pemilik barang; gabungan = kueri lama + kolom Perusahaan
  const { perusahaanId } = await lingkupPerusahaan();
  const milik = perusahaanId ? { barang: { perusahaanId } } : undefined;
  const cari = param.q
    ? { barang: { OR: [{ kode: cocokTeks(param.q) }, { nama: cocokTeks(param.q) }] } }
    : undefined;
  const where = milik ? { AND: [cari ?? {}, milik] } : cari;
  const [total, daftarStok, semuaStok, sinkron, diLuar] = await Promise.all([
    db.stokBarang.count({ where }),
    db.stokBarang.findMany({ where, include: { barang: { include: { perusahaan: { select: { kode: true, nama: true, warna: true } } } }, gudang: true }, orderBy: [{ barang: { kode: "asc" } }, { gudang: { kode: "asc" } }], skip: param.lewati, take: param.ambil }),
    lihatHarga ? db.stokBarang.findMany({ where: milik, include: { barang: { select: { hargaBeli: true, jenis: true } } } }) : [],
    !lihatHarga ? null : perusahaanId ? periksaSinkron(db, { perusahaanId }) : periksaSinkron(db),
    petaDiLuar(db),
  ]);
  const nilaiSeluruh = semuaStok.filter((s) => s.barang.jenis === "BARANG").reduce((t, s) => t + Number(s.jumlah) * Number(s.barang.hargaBeli), 0);

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "Persediaan" }]}
        judul="Stok per Gudang"
        subjudul={
          lihatHarga
            ? "Jumlah milik perusahaan per gudang (termasuk yang sedang dipinjam ke lokasi event), harga pokok, harga jual, dan margin. Nilai stok harus sama dengan saldo akun Persediaan."
            : "Jumlah milik perusahaan per gudang, termasuk yang sedang dipinjam ke lokasi event."
        }
        aksi={
          punyaHak(pengguna, "pindah-barang.buat") || punyaHak(pengguna, "penyesuaian.buat") ? (
            <span className="flex items-center gap-2">
              {punyaHak(pengguna, "pindah-barang.buat") && (
                <Link href="/persediaan/pindah/baru" className="tombol tombol-garis">
                  <Ikon nama="swap_horiz" className="!text-[18px]" />
                  Pindah Barang
                </Link>
              )}
              {punyaHak(pengguna, "penyesuaian.buat") && (
                <Link href="/persediaan/penyesuaian/baru" className="tombol tombol-utama">
                  <Ikon nama="tune" className="!text-[18px]" />
                  Penyesuaian Stok
                </Link>
              )}
            </span>
          ) : undefined
        }
      />

      {sinkron && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="kartu p-5">
            <div className="teks-label">Nilai persediaan (stok × harga pokok)</div>
            <div className="font-heading text-2xl font-bold angka mt-1">Rp {nilaiSeluruh.toLocaleString("id-ID")}</div>
          </div>
          <div className="kartu p-5">
            <div className="teks-label">Saldo akun Persediaan (buku besar)</div>
            <div className="font-heading text-2xl font-bold angka mt-1">Rp {Number(sinkron.persediaan.bukuBesar).toLocaleString("id-ID")}</div>
          </div>
          <div className={`kartu p-5 ${sinkron.persediaan.sinkron ? "border-emerald-200" : "border-rose-300"}`}>
            <div className="teks-label">Sinkronisasi</div>
            <div className={`font-heading text-2xl font-bold mt-1 ${sinkron.persediaan.sinkron ? "text-emerald-700" : "text-rose-700"}`}>
              {sinkron.persediaan.sinkron ? "Sinkron" : `Selisih Rp ${Number(sinkron.persediaan.selisih).toLocaleString("id-ID")}`}
            </div>
          </div>
        </div>
      )}

      <div className="kartu kartu-tabel">
        <KontrolDaftar param={param} total={total} placeholder="Cari kode / nama barang…" />
        <div className="bungkus-tabel">
          <table className="tabel tabel-kartu min-w-[48rem]">
            <thead>
              <tr>
                <th>Kode</th>
                {!perusahaanId && <th>Perusahaan</th>}
                <th>Barang</th>
                <th>Gudang</th>
                <th className="text-right">Jumlah</th>
                <th className="text-right">Di lokasi</th>
                <th className="text-right">Tersedia</th>
                <th>Satuan</th>
                {lihatHarga && (
                  <>
                    <th className="text-right">Harga pokok</th>
                    <th className="text-right">Harga jual</th>
                    <th className="text-right">Margin</th>
                    <th className="text-right">Nilai</th>
                  </>
                )}
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {daftarStok.map((s) => {
                const jumlah = Number(s.jumlah);
                const dipinjam = Number(diLuar.get(kunciDiLuar(s.barangId, s.gudangId)) ?? 0);
                const tersedia = jumlah - dipinjam;
                const minimum = Number(s.barang.stokMinimum);
                const nilai = jumlah * Number(s.barang.hargaBeli);
                const hargaPokok = Number(s.barang.hargaBeli);
                const hargaJual = Number(s.barang.hargaJual);
                const hargaMinimum = Number(s.barang.hargaMinimum);
                const margin = hargaJual - hargaPokok;
                const marginPersen = hargaPokok > 0 ? (margin / hargaPokok) * 100 : null;
                return (
                  <tr key={`${s.barangId}-${s.gudangId}`}>
                    <td className="mono">{s.barang.kode}</td>
                    {!perusahaanId && (
                      <td>{s.barang.perusahaan ? <LencanaPerusahaan kode={s.barang.perusahaan.kode} warna={s.barang.perusahaan.warna} nama={s.barang.perusahaan.nama} /> : <span className="redup">Bersama</span>}</td>
                    )}
                    <td className="font-medium text-slate-900">{s.barang.nama}</td>
                    <td className="text-slate-500">{s.gudang.nama}</td>
                    <td className="text-right angka font-semibold">{jumlah.toLocaleString("id-ID")}</td>
                    <td className="text-right angka text-slate-500">{dipinjam > 0 ? dipinjam.toLocaleString("id-ID") : "-"}</td>
                    <td className="text-right angka">{tersedia.toLocaleString("id-ID")}</td>
                    <td className="text-slate-500">{s.barang.satuan}</td>
                    {lihatHarga && (
                      <>
                        <td className="text-right angka">{hargaPokok.toLocaleString("id-ID")}</td>
                        <td className="text-right angka">
                          {hargaJual.toLocaleString("id-ID")}
                          {hargaMinimum > 0 && <div className="text-xs text-slate-400">min. {hargaMinimum.toLocaleString("id-ID")}</div>}
                        </td>
                        <td className={`text-right angka ${margin < 0 ? "text-rose-700" : margin > 0 ? "text-emerald-700" : ""}`}>
                          {margin.toLocaleString("id-ID")}
                          {marginPersen !== null && <div className="text-xs text-slate-400">{marginPersen.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%</div>}
                        </td>
                        <td className="text-right angka">{nilai.toLocaleString("id-ID")}</td>
                      </>
                    )}
                    <td>
                      {minimum > 0 && jumlah < minimum ? (
                        <span className="lencana lencana-rose">Di bawah minimum {minimum.toLocaleString("id-ID")}</span>
                      ) : tersedia <= 0 && jumlah > 0 ? (
                        <span className="lencana lencana-amber whitespace-nowrap" title="Semua unit sedang dipinjam ke lokasi event">Di lokasi</span>
                      ) : jumlah === 0 ? (
                        <span className="lencana lencana-slate">Kosong</span>
                      ) : (
                        <span className="lencana lencana-emerald">Aman</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {daftarStok.length === 0 && (
                <tr>
                  <td colSpan={(perusahaanId ? 12 : 13) - (lihatHarga ? 0 : 4)} className="kosong">
                    {param.q ? "Tidak ada yang cocok dengan pencarian." : "Belum ada stok. Isi saldo awal lewat Penyesuaian Stok."}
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
