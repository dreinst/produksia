import Link from "next/link";
import { wajibHak } from "@/lib/otentikasi";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import Ikon from "@/komponen/ui/Ikon";
import ImporKaryawan from "@/komponen/sdm/ImporKaryawan";
import { BATAS_BARIS_IMPOR, KOLOM_IMPOR, PETUNJUK_IMPOR } from "@/lib/imporKaryawan";

export default async function HalamanImporKaryawan() {
  await wajibHak("sdm.tulis");
  return (
    <div className="space-y-6 max-w-5xl">
      <KepalaHalaman
        jejak={[{ label: "SDM" }, { label: "Karyawan", href: "/data-induk/karyawan" }]}
        judul="Impor Karyawan"
        subjudul={`Tambah atau perbarui karyawan dari berkas CSV atau XLSX, paling banyak ${BATAS_BARIS_IMPOR} baris. Periksa pratinjau dulu; bila ada satu baris bergalat, tidak ada yang disimpan. Crew dari aplikasi absen tidak diubah di sini.`}
        aksi={
          <span className="flex flex-wrap items-center gap-2">
            <a href="/sdm/karyawan/impor/templat?format=xlsx" className="tombol tombol-garis">
              <Ikon nama="download" className="!text-[18px]" />
              Templat XLSX
            </a>
            <a href="/sdm/karyawan/impor/templat?format=csv" className="tombol tombol-garis">
              <Ikon nama="download" className="!text-[18px]" />
              Templat CSV
            </a>
          </span>
        }
      />

      <section className="kartu space-y-4" aria-labelledby="judul-berkas-impor">
        <h2 id="judul-berkas-impor" className="judul-kartu">
          Berkas
        </h2>
        <ImporKaryawan />
      </section>

      <section className="kartu space-y-3" aria-labelledby="judul-aturan-impor">
        <h2 id="judul-aturan-impor" className="judul-kartu">
          Aturan kolom
        </h2>
        <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
          {PETUNJUK_IMPOR.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <p className="text-sm text-slate-600">
          Kolom: {KOLOM_IMPOR.map((k) => `${k.label}${k.wajib ? " *" : ""}`).join(", ")}. Urutan kolom bebas, kolom kosong boleh dihapus.
        </p>
        <p className="text-sm">
          <Link href="/data-induk/karyawan" className="tautan">
            Kembali ke daftar karyawan
          </Link>
        </p>
      </section>
    </div>
  );
}
