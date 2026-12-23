import Link from "next/link";
import FormulirPemasok from "@/komponen/data-induk/FormulirPemasok";
import TombolHapusPemasok from "@/komponen/data-induk/TombolHapusPemasok";
import PesanSuksesHalaman from "@/komponen/PesanSuksesHalaman";
import KontrolDaftar from "@/komponen/ui/KontrolDaftar";
import { buatDataIndukFormulir, hapusDataIndukFormulir } from "@/lib/aksi/dataInduk";
import { bacaParamDaftar, normalkanKataCari } from "@/lib/daftar";
import { ambilDaftarOpsi } from "@/lib/dataInduk";
import { db } from "@/lib/db";
import { hakDataInduk, punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { ambilKonfigurasiEntitas } from "@/lib/konfigurasiDataInduk";
import { muatDaftarPemasok } from "@/lib/pemasok";
import { teksJumlahAcara } from "@/lib/namaPemasok";

const BATAS_ALIAS = 2;
const awalBesar = (teks: string) => teks.charAt(0).toUpperCase() + teks.slice(1);

/** Daftar pemasok: usaha asal, nama kontak, bidang usaha, nama lain, jumlah acara menurut RAB, dan contoh barangnya. Tanpa NET untuk semua peran. */
export default async function HalamanPemasok({ pengguna, searchParams }: { pengguna: PenggunaSesi; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const config = ambilKonfigurasiEntitas("pemasok")!;
  const bolehTulis = punyaHak(pengguna, hakDataInduk("pemasok").tulis), bolehHapus = punyaHak(pengguna, "pemasok.hapus");
  const param = { ...(await bacaParamDaftar(searchParams)), q: normalkanKataCari((await searchParams).q) };
  const [semua, daftarOpsi] = await Promise.all([muatDaftarPemasok(db, pengguna, param.q), bolehTulis ? ambilDaftarOpsi(config) : ({} as Awaited<ReturnType<typeof ambilDaftarOpsi>>)]);

  // tahun cukup ditulis sekali di keterangan selama semua pemasok dihitung dari tahun yang sama
  const tahun = [...new Set(semua.flatMap((p) => p.tahunAcara ?? []))], satuTahun = tahun.length === 1;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="judul-halaman">{config.label}</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/data-induk/pemasok/barang" className="tombol tombol-garis">Cari barang per pemasok</Link>
          {punyaHak(pengguna, "grade-event.kelola") && <Link href="/data-induk/pemasok/pesanan-wa" className="tombol tombol-garis">Pesanan WhatsApp</Link>}
        </div>
      </div>

      <PesanSuksesHalaman />

      {/* terlipat supaya kotak cari langsung terlihat di HP */}
      {bolehTulis && (
        <details>
          <summary data-leo="tambah-pemasok" className="tombol tombol-utama min-h-11 cursor-pointer">Tambah {config.label}</summary>
          <div className="mt-4"><FormulirPemasok aksi={buatDataIndukFormulir.bind(null, "pemasok")} opsiMataUang={daftarOpsi.mataUangId ?? []} /></div>
        </details>
      )}

      <div className="kartu kartu-tabel">
        <KontrolDaftar param={param} total={semua.length} placeholder="Cari nama, usaha, barang…" />
        <p className="px-5 py-3 text-xs text-slate-500 md:px-6">Acara dan barang dihitung dari RAB{satuTahun ? ` ${tahun[0]}` : ""}. Isinya masih rencana, belum tentu semuanya dipakai.</p>
        <div className="bungkus-tabel">
          <table className="tabel tabel-kartu min-w-[56rem]">
            <thead>
              <tr><th>Kode</th><th>Nama</th><th>Bidang usaha</th><th>Acara di RAB</th><th>Barang</th><th className="th-lekat" /></tr>
            </thead>
            <tbody>
              {semua.slice(param.lewati, param.lewati + param.ambil).map((p) => (
                <tr key={p.id} data-pemasok={p.nama}>
                  <td className="whitespace-nowrap text-slate-500">{p.kode}</td>
                  <td className="break-words">
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-semibold text-slate-900">{p.nama}</div>
                      {p.usaha && <div className="text-xs text-slate-500">{p.usaha}</div>}
                      {p.kontak && <div className="text-xs text-slate-500">Kontak: {p.kontak}</div>}
                      {p.telepon && <div className="text-xs text-slate-500">{p.telepon}</div>}
                      {p.alias.length > 0 && (
                        <div className="text-xs text-slate-500" title={p.alias.join(", ")}>
                          Nama lain: {p.alias.slice(0, BATAS_ALIAS).join(", ")}{p.alias.length > BATAS_ALIAS && ` +${p.alias.length - BATAS_ALIAS} lagi`}
                        </div>
                      )}
                    </div>
                  </td>
                  <td>{p.bidang ? awalBesar(p.bidang) : "-"}</td>
                  <td className="whitespace-nowrap">{teksJumlahAcara(satuTahun ? { ...p, tahunAcara: null } : p, p.jumlahBarang) ?? "Belum diketahui"}</td>
                  <td className="break-words">
                    {p.jumlahBarang === 0 ? "-" : (
                      <div className="min-w-0 space-y-0.5 md:max-w-[22rem]">
                        {p.contoh.map((nama) => <div key={nama} className="break-words md:line-clamp-1 md:break-all" title={nama}>{nama}</div>)}
                        <Link href={`/data-induk/pemasok/barang?pemasok=${p.id}${p.jumlahCocok ? `&q=${encodeURIComponent(param.q)}` : ""}`} className="tombol-tautan">
                          {p.jumlahCocok ? `${p.jumlahCocok} dari ${p.jumlahBarang} barang cocok` : `Lihat ${p.jumlahBarang} barang`}
                        </Link>
                      </div>
                    )}
                  </td>
                  <td className="td-lekat whitespace-nowrap text-right">
                    {bolehTulis ? (
                      <div className="inline-flex items-center gap-2">
                        <Link href={`/data-induk/pemasok/${p.id}`} className="tombol tombol-garis max-md:min-h-11" aria-label={`Ubah ${p.nama}`}>Ubah</Link>
                        {bolehHapus && <TombolHapusPemasok aksi={hapusDataIndukFormulir.bind(null, "pemasok", p.id)} pemasok={{ nama: p.nama, kode: p.kode, tanda: p.tanda, barangTercatat: p.barangTercatat }} />}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">hanya lihat</span>
                    )}
                  </td>
                </tr>
              ))}
              {semua.length === 0 && <tr><td colSpan={6} className="kosong">{param.q ? "Tidak ada data yang cocok." : "Belum ada data."}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
