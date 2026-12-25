import Link from "next/link";
import { db } from "@/lib/db";
import { punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { bacaParamDaftar } from "@/lib/daftar";
import { D } from "@/lib/uang";
import { formatTanggal } from "@/lib/waktu";
import { rincianRealisasi, type ProyekKeuangan, type RingkasanKeuangan } from "@/lib/keuanganProyek";
import Ikon from "@/komponen/ui/Ikon";
import KontrolDaftar from "@/komponen/ui/KontrolDaftar";
import { NomorDokumen } from "@/komponen/ui/Lencana";
import AngkaMargin from "@/komponen/proyek/AngkaMargin";
import { rp } from "./teksKeuangan";

const UKURAN_BIAYA = 30;

export async function TabBiaya({
  proyek,
  r,
  pengguna,
  searchParams,
  lihatBagi,
}: {
  proyek: ProyekKeuangan;
  r: RingkasanKeuangan;
  pengguna: PenggunaSesi;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  lihatBagi: boolean;
}) {
  const param = await bacaParamDaftar(searchParams, UKURAN_BIAYA);
  const rinci = await rincianRealisasi(db, proyek.id, { pengguna, denganBagiHasil: lihatBagi });
  const q = param.q.toLowerCase();
  const tersaring = q
    ? rinci.baris.filter((b) => [b.nomorJurnal, b.keterangan ?? "", b.akun.kode, b.akun.nama, b.kategori, b.didanaiOleh].some((x) => x.toLowerCase().includes(q)))
    : rinci.baris;
  const halaman = tersaring.slice(param.lewati, param.lewati + param.ambil);
  const totalBiaya = tersaring.filter((b) => !b.bagiHasil).reduce((t, b) => t.plus(b.jumlah), D(0));
  const bolehTalangan = punyaHak(pengguna, "talangan-mitra.buat") && proyek.perusahaan.aktif;
  const bolehKas = punyaHak(pengguna, "kas-keluar.buat");
  return (
    <section className="space-y-4">
      <p className="text-sm text-slate-600">Biaya aktual dibaca dari baris jurnal yang bertanda proyek ini, sama dengan LPJ. Bagi hasil mitra tidak termasuk.</p>
      {(bolehTalangan || bolehKas) && (
        <div className="flex flex-wrap items-center gap-3">
          {bolehTalangan && (
            <Link href={`/proyek/${proyek.id}/keuangan/talangan/baru`} className="tombol tombol-garis">
              <Ikon nama="handshake" className="!text-[18px]" />
              Catat talangan mitra
            </Link>
          )}
          {bolehKas && (
            <span className="text-sm text-slate-600">
              <Link href="/kas-bank/keluar" className="tombol-tautan">
                Catat lewat Kas Keluar
              </Link>{" "}
              Pilih event {proyek.kode} di formulirnya.
            </span>
          )}
        </div>
      )}
      {rinci.terpotong && (
        <p role="status" className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Menampilkan {rinci.batas.toLocaleString("id-ID")} baris jurnal terbaru. Baris yang lebih lama tidak tampil di sini, tetapi tetap dihitung di biaya aktual {rp(r.aktual)} dan di LPJ.
        </p>
      )}
      <div className="kartu kartu-tabel">
        <KontrolDaftar param={param} total={tersaring.length} placeholder="Cari jurnal, keterangan, akun, atau kategori…" tambahan={{ tab: "biaya" }} adaSaringan={!!param.q} />
        <div className="bungkus-tabel">
          <table className="tabel min-w-[64rem]">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Jurnal</th>
                <th>Keterangan</th>
                <th>Akun</th>
                <th>Kategori</th>
                <th>Didanai oleh</th>
                <th className="text-right">Jumlah</th>
                <th>Lampiran</th>
              </tr>
            </thead>
            <tbody>
              {halaman.length === 0 ? (
                <tr>
                  <td colSpan={8} className="kosong">
                    {param.q ? "Tidak ada biaya yang cocok dengan pencarian." : "Belum ada biaya yang dijurnal untuk proyek ini."}
                  </td>
                </tr>
              ) : (
                halaman.map((b) => (
                  <tr key={b.barisId}>
                    <td className="whitespace-nowrap text-slate-500">{formatTanggal(b.tanggal)}</td>
                    <td>
                      <NomorDokumen nomor={b.nomorJurnal} />
                    </td>
                    <td className="text-slate-600">
                      {b.keterangan ?? "-"}
                      {b.bagiHasil && <span className="lencana lencana-slate ml-2">Bagi hasil, di luar biaya aktual</span>}
                    </td>
                    <td className="text-slate-600 whitespace-nowrap">
                      <span className="mono text-xs">{b.akun.kode}</span> {b.akun.nama}
                    </td>
                    <td className="text-slate-600">{b.kategori}</td>
                    <td className="text-slate-600">{b.didanaiOleh}</td>
                    <td className="text-right">
                      <AngkaMargin nilai={b.jumlah} />
                    </td>
                    <td className="whitespace-nowrap text-slate-600">
                      {b.lampiran ? (
                        <span className="inline-flex items-center gap-1">
                          <Ikon nama="attach_file" className="!text-[16px]" />
                          {b.lampiran.toLocaleString("id-ID")}
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {tersaring.length > 0 && (
              <tfoot>
                <tr>
                  <th colSpan={6} className="text-left">
                    Total biaya {param.q ? "yang cocok" : rinci.terpotong ? `(${rinci.batas.toLocaleString("id-ID")} baris terbaru)` : ""}
                  </th>
                  <th className="text-right">
                    <AngkaMargin nilai={totalBiaya} />
                  </th>
                  <th />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
      {rinci.bagiLabaTersembunyi && !rinci.bagiLabaTersembunyi.isZero() && (
        <p className="petunjuk">
          Total beban di LPJ termasuk bagi laba mitra {rp(rinci.bagiLabaTersembunyi)}. Rincian per mitra hanya terlihat oleh pemegang hak bagi hasil.
        </p>
      )}
    </section>
  );
}
