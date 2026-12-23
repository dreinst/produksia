import Link from "next/link";
import { notFound } from "next/navigation";
import FormulirPemasok from "@/komponen/data-induk/FormulirPemasok";
import KartuBarangPemasok from "@/komponen/data-induk/KartuBarangPemasok";
import TombolHapusPemasok from "@/komponen/data-induk/TombolHapusPemasok";
import PesanSuksesHalaman from "@/komponen/PesanSuksesHalaman";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import { hapusDataIndukFormulir, ubahDataIndukFormulir } from "@/lib/aksi/dataInduk";
import { ambilDaftarOpsi } from "@/lib/dataInduk";
import { db } from "@/lib/db";
import { hakDataInduk, punyaHak } from "@/lib/hakAkses";
import { ambilKonfigurasiEntitas } from "@/lib/konfigurasiDataInduk";
import { aliasBeda } from "@/lib/namaPemasok";
import { wajibHak } from "@/lib/otentikasi";
import { PILIH_PEMASOK, tandaPemasok } from "@/lib/pemasok";

/** Ubah satu pemasok: isian, nama lain, hapus, dan ringkasan barangnya. */
export default async function HalamanUbahPemasok({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pengguna = await wajibHak(hakDataInduk("pemasok").tulis);
  const [p, opsi] = await Promise.all([
    db.pemasok.findUnique({ where: { id }, select: { ...PILIH_PEMASOK, _count: { select: { barang: true } } } }),
    ambilDaftarOpsi(ambilKonfigurasiEntitas("pemasok")!),
  ]);
  if (!p) notFound();
  const tanda = tandaPemasok(p);
  const nilai = { kode: p.kode, nama: p.nama, usaha: p.usaha, kontak: p.kontak, bidang: p.bidang, telepon: p.telepon, alamat: p.alamat, mataUangId: p.mataUangId, alias: aliasBeda(p.nama, p.alias), tanda };

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "Data Induk" }, { label: "Pemasok", href: "/data-induk/pemasok" }]}
        judul="Ubah Pemasok"
        subjudul={p.nama}
        aksi={
          <div className="flex gap-2">
            <Link href="/data-induk/pemasok" className="tombol tombol-garis max-md:min-h-11">Kembali</Link>
            {punyaHak(pengguna, "pemasok.hapus") && <TombolHapusPemasok aksi={hapusDataIndukFormulir.bind(null, "pemasok", id)} pemasok={{ nama: p.nama, kode: p.kode, tanda, barangTercatat: p._count.barang }} alihkanKe="/data-induk/pemasok" />}
          </div>
        }
      />
      <PesanSuksesHalaman />
      <FormulirPemasok key={tanda} aksi={ubahDataIndukFormulir.bind(null, "pemasok", id)} nilai={nilai} opsiMataUang={opsi.mataUangId ?? []} />
      <KartuBarangPemasok pemasokId={id} pengguna={pengguna} />
    </div>
  );
}
