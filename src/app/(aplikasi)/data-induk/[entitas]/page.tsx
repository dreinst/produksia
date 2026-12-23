import Link from "next/link";
import { notFound } from "next/navigation";
import FormulirAksi from "@/komponen/FormulirAksi";
import FormulirDataInduk from "@/komponen/data-induk/FormulirDataInduk";
import KontrolDaftar from "@/komponen/ui/KontrolDaftar";
import { ambilKonfigurasiEntitas, ambilNilai, konfigurasiTanpaHarga } from "@/lib/konfigurasiDataInduk";
import { ambilDaftarOpsi, delegasiBaca, includeUntukKolom, wherePencarian } from "@/lib/dataInduk";
import { bacaParamDaftar } from "@/lib/daftar";
import { buatDataIndukFormulir, hapusDataIndukFormulir } from "@/lib/aksi/dataInduk";
import { wajibHak } from "@/lib/otentikasi";
import { bolehLihatHarga, hakDataInduk, punyaHak } from "@/lib/hakAkses";
import HalamanKategori from "@/komponen/data-induk/kategori/HalamanKategori";
import HalamanPemasok from "@/komponen/data-induk/HalamanPemasok";
import HalamanBarang from "@/komponen/data-induk/barang/HalamanBarang";
import { lingkupPerusahaan, saringMilikAtauBersama, saringPerusahaan } from "@/lib/perusahaan";

export default async function HalamanDataInduk({
  params,
  searchParams,
}: {
  params: Promise<{ entitas: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { entitas } = await params;
  const configLengkap = ambilKonfigurasiEntitas(entitas);
  if (!configLengkap) notFound();
  const hak = hakDataInduk(entitas);
  const pengguna = await wajibHak(hak.lihat);
  // Barang & Jasa punya halaman sendiri sesuai Figma (tabel, saringan, laci tambah); slug lain tetap tabel generik
  if (entitas === "barang") return <HalamanBarang pengguna={pengguna} searchParams={searchParams} />;
  // Kategori Barang & Jasa: satu daftar pohon untuk barang dan jasa (Figma 18:3)
  if (entitas === "kelompok-barang") return <HalamanKategori pengguna={pengguna} searchParams={searchParams} />;
  // Pemasok: bidang usaha, nama lain, dan barangnya ikut tampil dan ikut dicari
  if (entitas === "pemasok") return <HalamanPemasok pengguna={pengguna} searchParams={searchParams} />;
  const bolehTulis = punyaHak(pengguna, hak.tulis);
  // Gudang tidak menerima harga sama sekali: kolom dan isian harga dibuang sebelum dirender (src/lib/hakAkses.ts)
  const lihatHarga = bolehLihatHarga(pengguna);
  const config = lihatHarga ? configLengkap : konfigurasiTanpaHarga(configLengkap);

  const param = await bacaParamDaftar(searchParams);
  // data induk berpemilik disaring lingkup perusahaan aktif (D1 §3.2, §3.5); gabungan tanpa saringan
  const lingkup = await lingkupPerusahaan();
  const saringan =
    config.saringLingkup === "perusahaan" ? saringPerusahaan(lingkup.perusahaanId) : config.saringLingkup === "milikAtauBersama" ? saringMilikAtauBersama(lingkup.perusahaanId) : {};
  const pencarian = wherePencarian(config, param.q);
  const where = Object.keys(saringan).length === 0 ? pencarian : pencarian ? { AND: [pencarian, saringan] } : saringan;
  const delegasi = delegasiBaca(config.model);
  const kolomUrut = config.bidang.some((b) => b.nama === "kode") ? "kode" : "nama";
  const [total, daftar] = await Promise.all([
    delegasi.count({ where }),
    delegasi.findMany({ where, include: includeUntukKolom(config), orderBy: [{ [kolomUrut]: "asc" }], skip: param.lewati, take: param.ambil }),
  ]);
  const daftarOpsi = bolehTulis ? await ambilDaftarOpsi(config) : {};

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="judul-halaman">{config.label}</h1>
        {entitas === "karyawan" && bolehTulis && (
          <Link href="/sdm/karyawan/impor" className="tombol tombol-garis">
            Impor CSV atau XLSX
          </Link>
        )}
      </div>

      {bolehTulis && (
        <FormulirDataInduk
          config={config}
          daftarOpsi={daftarOpsi}
          aksi={buatDataIndukFormulir.bind(null, entitas)}
          perusahaanBawaan={lingkup.perusahaan?.aktif ? lingkup.perusahaanId : null}
          labelTombol={`Tambah ${config.label}`}
          bidangTerkunci={config.bidang.flatMap((b) => (b.hakUbah && !punyaHak(pengguna, b.hakUbah) ? [b.nama] : []))}
        />
      )}

      <div className="kartu kartu-tabel">
        <KontrolDaftar param={param} total={total} placeholder={`Cari ${config.label.toLowerCase()}…`} />
        <div className="bungkus-tabel">
          <table className="tabel tabel-kartu min-w-[36rem]">
            <thead>
              <tr>
                {config.kolom.map((kolom) => (
                  <th key={kolom.key} className={config.bidang.find((b) => b.nama === kolom.key)?.jenis === "number" ? "text-right" : undefined}>
                    {kolom.label}
                  </th>
                ))}
                <th className="th-lekat" />
              </tr>
            </thead>
            <tbody>
              {daftar.map((rekaman) => (
                <tr key={String(rekaman.id)}>
                  {config.kolom.map((kolom) => {
                    const angka = config.bidang.find((b) => b.nama === kolom.key)?.jenis === "number";
                    const mentah = ambilNilai(rekaman, kolom.key);
                    // pemilik kosong pada akun, gudang, dan jasa berarti dipakai bersama semua perusahaan
                    if (kolom.key === "perusahaan.kode" && mentah == null) {
                      return (
                        <td key={kolom.key} className="text-slate-500">
                          Bersama
                        </td>
                      );
                    }
                    return (
                      <td key={kolom.key} className={angka ? "text-right angka" : undefined}>
                        {angka ? Number(String(mentah ?? 0)).toLocaleString("id-ID") : typeof mentah === "boolean" ? (mentah ? "Ya" : "–") : mentah instanceof Date ? mentah.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : String(mentah ?? "")}
                      </td>
                    );
                  })}
                  <td className="whitespace-nowrap text-right td-lekat">
                    {bolehTulis ? (
                      <div className="inline-flex items-center gap-3">
                        <Link href={`/data-induk/${entitas}/${rekaman.id}`} className="tombol-tautan">
                          Ubah
                        </Link>
                        <FormulirAksi
                          aksi={hapusDataIndukFormulir.bind(null, entitas, String(rekaman.id))}
                          pesanKonfirmasi={`Hapus ${config.label} ini? Tindakan tidak bisa dibatalkan.`}
                          className="inline"
                        >
                          <button type="submit" className="tombol-tautan-bahaya">
                            Hapus
                          </button>
                        </FormulirAksi>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">hanya lihat</span>
                    )}
                  </td>
                </tr>
              ))}
              {daftar.length === 0 && (
                <tr>
                  <td colSpan={config.kolom.length + 1} className="kosong">
                    {param.q ? "Tidak ada data yang cocok." : "Belum ada data."}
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
