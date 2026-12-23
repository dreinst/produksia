import Link from "next/link";
import FormulirAksi from "@/komponen/FormulirAksi";
import FormulirDataInduk from "@/komponen/data-induk/FormulirDataInduk";
import KontrolDaftar from "@/komponen/ui/KontrolDaftar";
import { buatDataIndukFormulir, hapusDataIndukFormulir } from "@/lib/aksi/dataInduk";
import { bacaParamDaftar, normalkanKataCari } from "@/lib/daftar";
import { ambilDaftarOpsi } from "@/lib/dataInduk";
import { db } from "@/lib/db";
import { hakDataInduk, punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { ambilKonfigurasiEntitas } from "@/lib/konfigurasiDataInduk";
import { muatDaftarPemasok } from "@/lib/pemasok";

/** Daftar pemasok: bidang usaha, nama lain, jumlah acara menurut RAB, dan contoh barangnya. Tanpa NET untuk semua peran. */
export default async function HalamanPemasok({ pengguna, searchParams }: { pengguna: PenggunaSesi; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const config = ambilKonfigurasiEntitas("pemasok")!;
  const bolehTulis = punyaHak(pengguna, hakDataInduk("pemasok").tulis);
  const param = { ...(await bacaParamDaftar(searchParams)), q: normalkanKataCari((await searchParams).q) };
  const [semua, daftarOpsi] = await Promise.all([muatDaftarPemasok(db, pengguna, param.q), bolehTulis ? ambilDaftarOpsi(config) : {}]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="judul-halaman">{config.label}</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/data-induk/pemasok/barang" className="tombol tombol-garis">Cari barang per pemasok</Link>
          {punyaHak(pengguna, "grade-event.kelola") && <Link href="/data-induk/pemasok/pesanan-wa" className="tombol tombol-garis">Pesanan WhatsApp</Link>}
        </div>
      </div>

      {/* terlipat supaya kotak cari langsung terlihat di HP */}
      {bolehTulis && (
        <details>
          <summary className="tombol tombol-utama min-h-11 cursor-pointer">Tambah {config.label}</summary>
          <div className="mt-4"><FormulirDataInduk config={config} daftarOpsi={daftarOpsi} aksi={buatDataIndukFormulir.bind(null, "pemasok")} perusahaanBawaan={null} labelTombol={`Simpan ${config.label}`} /></div>
        </details>
      )}

      <div className="kartu kartu-tabel">
        <KontrolDaftar param={param} total={semua.length} placeholder="Cari nama, barang, bidang…" />
        <p className="px-5 py-2 text-xs text-slate-500 md:px-6">Jumlah acara dan barang berasal dari RAB, jadi masih rencana dan belum tentu semuanya dipakai.</p>
        <div className="bungkus-tabel">
          <table className="tabel tabel-kartu min-w-[56rem]">
            <thead>
              <tr><th>Kode</th><th>Nama</th><th>Bidang usaha</th><th>Acara di RAB</th><th>Barang</th><th className="th-lekat" /></tr>
            </thead>
            <tbody>
              {semua.slice(param.lewati, param.lewati + param.ambil).map((p) => (
                <tr key={p.id} data-pemasok={p.nama}>
                  <td className="whitespace-nowrap">{p.kode}</td>
                  <td className="break-words">
                    <div>
                      <div className="font-medium">{p.nama}</div>
                      {p.alias.length > 0 && <div className="text-xs text-slate-500">Di RAB juga tertulis: {p.alias.join(", ")}</div>}
                      {p.telepon && <div className="text-xs text-slate-500">{p.telepon}</div>}
                    </div>
                  </td>
                  <td>{p.bidang ?? "-"}</td>
                  <td className="whitespace-nowrap">{p.jumlahAcara === null ? "Belum dihitung" : `${p.jumlahAcara} acara${p.tahunAcara ? ` di ${p.tahunAcara}` : ""}`}</td>
                  <td className="break-words">
                    {p.jumlahBarang === 0 ? "-" : (
                      <div>
                        <div className="text-sm">{p.contoh.join("; ")}</div>
                        <Link href={`/data-induk/pemasok/barang?pemasok=${p.id}${p.jumlahCocok ? `&q=${encodeURIComponent(param.q)}` : ""}`} className="tombol-tautan">
                          {p.jumlahCocok ? `${p.jumlahCocok} dari ${p.jumlahBarang} barang cocok` : `Lihat ${p.jumlahBarang} barang`}
                        </Link>
                      </div>
                    )}
                  </td>
                  <td className="td-lekat whitespace-nowrap text-right">
                    {bolehTulis ? (
                      <div className="inline-flex items-center gap-3">
                        <Link href={`/data-induk/pemasok/${p.id}`} className="tombol-tautan">Ubah</Link>
                        <FormulirAksi aksi={hapusDataIndukFormulir.bind(null, "pemasok", p.id)} pesanKonfirmasi={`Hapus ${config.label} ini? Tindakan tidak bisa dibatalkan.`} className="inline">
                          <button type="submit" className="tombol-tautan-bahaya">Hapus</button>
                        </FormulirAksi>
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
