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
import { db } from "@/lib/db";
import PengajuanHargaMinimumMenunggu from "@/komponen/persetujuan/PengajuanHargaMinimumMenunggu";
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

  // Barang & Jasa: tambahan kolom "Stok" (total lintas gudang) di luar sistem kolom generik,
  // karena nilainya hasil agregasi StokBarang, bukan bidang Barang langsung.
  let stokPerBarang: Map<string, number> | null = null;
  let fotoPerBarang: Map<string, number> | null = null;
  if (entitas === "barang" && daftar.length > 0) {
    const idBarang = daftar.map((b) => String(b.id));
    const [agregat, agregatFoto] = await Promise.all([
      db.stokBarang.groupBy({ by: ["barangId"], where: { barangId: { in: idBarang } }, _sum: { jumlah: true } }),
      db.foto.groupBy({ by: ["barangId"], where: { barangId: { in: idBarang } }, _count: { _all: true } }),
    ]);
    stokPerBarang = new Map(agregat.map((a) => [a.barangId, Number(a._sum.jumlah ?? 0)]));
    fotoPerBarang = new Map(agregatFoto.map((a) => [String(a.barangId), a._count._all]));
  }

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

      {entitas === "barang" && lihatHarga && <PengajuanHargaMinimumMenunggu />}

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
          <table className="tabel min-w-[36rem]">
            <thead>
              <tr>
                {config.kolom.map((kolom) => (
                  <th key={kolom.key} className={config.bidang.find((b) => b.nama === kolom.key)?.jenis === "number" ? "text-right" : undefined}>
                    {kolom.label}
                  </th>
                ))}
                {stokPerBarang && <th className="text-right">Stok</th>}
                {stokPerBarang && <th>Foto</th>}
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
                  {stokPerBarang && (
                    <td className="text-right angka">
                      {rekaman.jenis === "JASA" ? "-" : (stokPerBarang.get(String(rekaman.id)) ?? 0).toLocaleString("id-ID")}
                    </td>
                  )}
                  {stokPerBarang && (
                    <td className="whitespace-nowrap">
                      {rekaman.jenis === "JASA" ? (
                        "-"
                      ) : (fotoPerBarang?.get(String(rekaman.id)) ?? 0) > 0 ? (
                        <Link href={`/data-induk/barang/${rekaman.id}#foto`} className="tombol-tautan">
                          {fotoPerBarang?.get(String(rekaman.id))} foto
                        </Link>
                      ) : bolehTulis ? (
                        <Link href={`/data-induk/barang/${rekaman.id}#foto`} className="tombol-tautan">
                          Unggah
                        </Link>
                      ) : (
                        "-"
                      )}
                    </td>
                  )}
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
                  <td colSpan={config.kolom.length + (stokPerBarang ? 3 : 1)} className="kosong">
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
