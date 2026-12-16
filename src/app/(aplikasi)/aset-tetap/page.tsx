import TombolHapusDokumen from "@/komponen/TombolHapusDokumen";
import { punyaHak, type Hak } from "@/lib/hakAkses";
import KontrolDaftar from "@/komponen/ui/KontrolDaftar";
import { bacaParamDaftar, cocokTeks } from "@/lib/daftar";
import { wajibHak } from "@/lib/otentikasi";
import Link from "next/link";
import { LencanaStatus } from "@/komponen/ui/Lencana";
import { SelPersetujuan } from "@/komponen/KontrolPersetujuan";
import { db } from "@/lib/db";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import { lingkupPerusahaan } from "@/lib/perusahaan";

export default async function HalamanAsetTetap({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const pengguna = await wajibHak("aset.lihat");
  const boleh = (hak: Hak) => punyaHak(pengguna, hak);
  const bolehHapus = boleh("aset.hapus");
  const bolehLepas = boleh("pelepasan-aset.buat");
  const bolehHapusLepas = boleh("pelepasan-aset.hapus");
  const param = await bacaParamDaftar(searchParams);
  // Lingkup perusahaan (D1 §7.4, §8.4): satu perusahaan = asetnya saja; gabungan = kueri lama + kolom Perusahaan
  const { perusahaanId } = await lingkupPerusahaan();
  const cari = param.q ? { OR: [{ kode: cocokTeks(param.q) }, { nama: cocokTeks(param.q) }] } : undefined;
  const where = perusahaanId ? { AND: [cari ?? {}, { perusahaanId }] } : cari;
  const [total, daftarAset] = await Promise.all([
    db.asetTetap.count({ where }),
    db.asetTetap.findMany({ where, include: { penyusutan: true, akunAset: true, pelepasan: { include: { jurnal: { select: { nomor: true } } } }, perusahaan: { select: { kode: true, nama: true, warna: true } } }, orderBy: { kode: "asc" }, skip: param.lewati, take: param.ambil }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="judul-halaman">Daftar Aset Tetap</h1>
        {(boleh("penyusutan.buat") || boleh("aset.buat")) && (
          <div className="space-x-3">
          {boleh("penyusutan.buat") && (
            <Link href="/aset-tetap/penyusutan" className="tombol-tautan">
              Jalankan Penyusutan →
            </Link>
          )}
          {boleh("aset.buat") && (
            <Link href="/aset-tetap/baru" className="tombol tombol-utama">
              + Aset Baru
            </Link>
          )}
        </div>
        )}
      </div>

      <div className="kartu kartu-tabel">
        <KontrolDaftar param={param} total={total} placeholder="Cari kode / nama aset…" />
        <div className="bungkus-tabel">
        <table className="tabel tabel-kartu min-w-[36rem]">
        <thead>
          <tr>
            <th>Kode</th>
            {!perusahaanId && <th>Perusahaan</th>}
            <th>Nama</th>
            <th>Tanggal Perolehan</th>
            <th className="text-right angka">Harga Perolehan</th>
            <th className="text-right angka">Akumulasi Penyusutan</th>
            <th className="text-right angka">Nilai Buku</th>
            <th>Status</th>
            <th>Persetujuan</th>
            <th>Pelepasan</th>
            <th className="th-lekat" />
          </tr>
        </thead>
        <tbody>
          {daftarAset.map((a) => {
            const accumulated = a.penyusutan.reduce((s, d) => s + Number(d.jumlah), 0);
            const bookValue = Number(a.hargaPerolehan) - accumulated;
            return (
              <tr key={a.id}>
                <td>{a.kode}</td>
                {!perusahaanId && <td><LencanaPerusahaan kode={a.perusahaan.kode} warna={a.perusahaan.warna} nama={a.perusahaan.nama} /></td>}
                <td>{a.nama}</td>
                <td>{a.tanggalPerolehan.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}</td>
                <td className="text-right angka">{Number(a.hargaPerolehan).toLocaleString("id-ID")}</td>
                <td className="text-right angka">{accumulated.toLocaleString("id-ID")}</td>
                <td className="text-right angka font-semibold">{bookValue.toLocaleString("id-ID")}</td>
                <td><LencanaStatus status={a.status} /></td>
                <td>
                  <SelPersetujuan
                    jenis="aset"
                    kode="aset"
                    id={a.id}
                    nomor={a.kode}
                    status={a.statusPersetujuan}
                    diajukanOlehId={a.diajukanOlehId}
                    pengguna={pengguna}
                    catatanPenolakan={a.catatanPenolakan}
                  />
                </td>
                <td className="text-xs text-slate-600 whitespace-nowrap">
                  {a.pelepasan ? (
                    <span>
                      {a.pelepasan.tanggal.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })} · jual {Number(a.pelepasan.hargaJual).toLocaleString("id-ID")} ·{" "}
                      <span className={Number(a.pelepasan.labaRugi) >= 0 ? "text-emerald-700" : "text-rose-700"}>{Number(a.pelepasan.labaRugi) >= 0 ? "laba" : "rugi"} {Math.abs(Number(a.pelepasan.labaRugi)).toLocaleString("id-ID")}</span>
                      {a.pelepasan.jurnal && <span className="mono text-slate-400"> {a.pelepasan.jurnal.nomor}</span>}
                    </span>
                  ) : (
                    "-"
                  )}
                </td>
                <td className="text-right space-x-3 whitespace-nowrap td-lekat">
                  {a.status === "AKTIF" && a.statusPersetujuan === "DISETUJUI" && bolehLepas && <Link href={`/aset-tetap/${a.id}/lepas`} className="tombol-tautan">Lepas</Link>}
                  {a.pelepasan ? (
                    <TombolHapusDokumen jenis="pelepasanAset" id={a.pelepasan.id} nomor={`pelepasan ${a.kode}`} boleh={bolehHapusLepas} />
                  ) : (
                    <TombolHapusDokumen jenis="aset" id={a.id} nomor={a.kode} boleh={bolehHapus} />
                  )}
                </td>
              </tr>
            );
          })}
          {daftarAset.length === 0 && (
            <tr>
              <td colSpan={perusahaanId ? 10 : 11} className="kosong">
                {param.q ? "Tidak ada yang cocok dengan pencarian." : "Belum ada aset tetap."}
              </td>
            </tr>
          )}
        </tbody>
        </table>
      </div></div>
    </div>
  );
}
