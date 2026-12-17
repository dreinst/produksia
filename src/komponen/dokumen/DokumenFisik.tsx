import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { bolehAksesPerusahaan } from "@/lib/perusahaan";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import { LencanaStatus } from "@/komponen/ui/Lencana";

/*
 * Sisi fisik dokumen penjualan untuk peran tanpa harga (Gudang dan sejenisnya) yang diberi hak lihat dokumen lewat
 * HakAksesPeran (tahap 1 butir 7). Kueri di sini hanya memilih kolom non uang, jadi harga, diskon, pajak, subtotal,
 * total, dan nilai uang lain tidak pernah sampai ke HTML maupun payload RSC.
 */

type JenisFisik = "penawaran" | "pesanan" | "faktur" | "penerimaan" | "uang-muka";

const LABEL: Record<JenisFisik, { judul: string; jalur: string }> = {
  penawaran: { judul: "Penawaran", jalur: "/penjualan/penawaran" },
  pesanan: { judul: "Pesanan Penjualan", jalur: "/penjualan/pesanan" },
  faktur: { judul: "Faktur", jalur: "/penjualan/faktur" },
  penerimaan: { judul: "Penerimaan", jalur: "/penjualan/penerimaan" },
  "uang-muka": { judul: "Uang Muka", jalur: "/penjualan/uang-muka" },
};

type Baris = { barang: { kode: string; nama: string; satuan: string }; nama: string | null; jumlah: unknown; frekuensi: unknown; satuan: string | null };
type Kepala = { nomor: string; tanggal: Date; perusahaanId: string; pelanggan: { nama: string }; status?: string; namaEvent?: string | null; baris?: Baris[] };

const pilihBaris = { orderBy: [{ urutan: "asc" as const }, { id: "asc" as const }], select: { barang: { select: { kode: true, nama: true, satuan: true } }, nama: true, jumlah: true, frekuensi: true, satuan: true } };
const pilihKepala = { nomor: true, tanggal: true, perusahaanId: true, pelanggan: { select: { nama: true } } };

async function muat(jenis: JenisFisik, id: string): Promise<Kepala | null> {
  switch (jenis) {
    case "penawaran":
      return db.penawaranPenjualan.findUnique({ where: { id }, select: { ...pilihKepala, status: true, namaEvent: true, baris: pilihBaris } });
    case "pesanan":
      return db.pesananPenjualan.findUnique({ where: { id }, select: { ...pilihKepala, status: true, namaEvent: true, baris: pilihBaris } });
    case "faktur":
      return db.fakturPenjualan.findUnique({ where: { id }, select: { ...pilihKepala, status: true, namaEvent: true, baris: pilihBaris } });
    case "penerimaan":
      return db.penerimaanPenjualan.findUnique({ where: { id }, select: pilihKepala });
    case "uang-muka":
      return db.uangMukaPelanggan.findUnique({ where: { id }, select: pilihKepala });
  }
}

const angka = (v: unknown) => Number(String(v ?? 0)).toLocaleString("id-ID");

export default async function DokumenFisik({ jenis, id }: { jenis: JenisFisik; id: string }) {
  const d = await muat(jenis, id);
  if (!d || !(await bolehAksesPerusahaan(d.perusahaanId))) notFound();
  const { judul, jalur } = LABEL[jenis];
  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "Penjualan" }, { label: judul, href: jalur }, { label: d.nomor }]}
        judul={`${judul} ${d.nomor}`}
        subjudul={`${d.pelanggan.nama} · ${d.tanggal.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}${d.namaEvent ? ` · ${d.namaEvent}` : ""}`}
        lencana={d.status ? <LencanaStatus status={d.status} /> : undefined}
        aksi={
          <Link href={jalur} className="tombol tombol-garis">
            Kembali
          </Link>
        }
      />
      <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">Dokumen ini tampil tanpa angka uang untuk peran Anda. Harga, pajak, dan total dilihat Admin, Pemilik, atau Superadmin.</p>
      {d.baris && (
        <div className="kartu kartu-tabel">
          <div className="kepala-kartu">
            <h2 className="judul-kartu">Rincian barang dan jasa</h2>
          </div>
          <table className="tabel tabel-kartu">
            <thead>
              <tr>
                <th>No</th>
                <th>Kode</th>
                <th>Uraian</th>
                <th className="text-right">Jumlah</th>
                <th>Satuan</th>
              </tr>
            </thead>
            <tbody>
              {d.baris.map((b, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td className="text-slate-500">{b.barang.kode}</td>
                  <td className="text-slate-900">{b.nama || b.barang.nama}</td>
                  <td className="text-right angka">
                    {angka(b.jumlah)}
                    {Number(String(b.frekuensi ?? 1)) > 1 ? ` × ${angka(b.frekuensi)}` : ""}
                  </td>
                  <td>{b.satuan || b.barang.satuan}</td>
                </tr>
              ))}
              {d.baris.length === 0 && (
                <tr>
                  <td colSpan={5} className="kosong">
                    Tidak ada baris.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
