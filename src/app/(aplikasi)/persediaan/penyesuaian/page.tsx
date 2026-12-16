import TombolHapusDokumen from "@/komponen/TombolHapusDokumen";
import Link from "next/link";
import { db } from "@/lib/db";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import { lingkupPerusahaan } from "@/lib/perusahaan";
import { wajibHak } from "@/lib/otentikasi";
import { bolehLihatHarga, punyaHak } from "@/lib/hakAkses";
import { bacaParamDaftar, cocokTeks } from "@/lib/daftar";
import KontrolDaftar from "@/komponen/ui/KontrolDaftar";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import { NomorDokumen } from "@/komponen/ui/Lencana";
import { SelPersetujuan } from "@/komponen/KontrolPersetujuan";

export default async function HalamanPenyesuaianPersediaan({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const pengguna = await wajibHak("penyesuaian.lihat");
  const bolehHapus = punyaHak(pengguna, "penyesuaian.hapus");
  // Gudang tidak menerima nilai rupiah penyesuaian (src/lib/hakAkses.ts, bolehLihatHarga)
  const lihatHarga = bolehLihatHarga(pengguna);
  const param = await bacaParamDaftar(searchParams);
  // Lingkup perusahaan (D1 §7.4): satu perusahaan = dokumen miliknya saja; gabungan = kueri lama + kolom Perusahaan
  const { perusahaanId } = await lingkupPerusahaan();
  const cari = param.q ? { OR: [{ nomor: cocokTeks(param.q) }, { keterangan: cocokTeks(param.q) }, { gudang: { nama: cocokTeks(param.q) } }] } : undefined;
  const where = perusahaanId ? { AND: [cari ?? {}, { perusahaanId }] } : cari;
  const [total, daftar] = await Promise.all([
    db.penyesuaianPersediaan.count({ where }),
    db.penyesuaianPersediaan.findMany({
      where,
      include: { perusahaan: { select: { kode: true, nama: true, warna: true } }, gudang: true, akunLawan: true, jurnal: { select: { nomor: true } }, baris: true },
      orderBy: { tanggal: "desc" },
      skip: param.lewati,
      take: param.ambil,
    }),
  ]);

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "Persediaan" }, { label: "Stok per Gudang", href: "/persediaan" }]}
        judul="Penyesuaian Stok"
        subjudul="Saldo awal, hasil opname, dan koreksi stok. Selama alur persetujuan menyala, stok fisik dan jurnal JU-PS baru berubah setelah penyesuaian disetujui pengguna lain."
        aksi={
          punyaHak(pengguna, "penyesuaian.buat") ? (
            <Link href="/persediaan/penyesuaian/baru" className="tombol tombol-utama">
              + Penyesuaian Baru
            </Link>
          ) : undefined
        }
      />

      <div className="kartu kartu-tabel">
        <KontrolDaftar param={param} total={total} placeholder="Cari nomor / keterangan / gudang…" />
        <div className="bungkus-tabel">
          <table className="tabel tabel-kartu min-w-[40rem]">
            <thead>
              <tr>
                <th>No</th>
                {!perusahaanId && <th>Perusahaan</th>}
                <th>Tanggal</th>
                <th>Gudang</th>
                <th>Keterangan</th>
                <th>Akun lawan</th>
                <th className="text-right">Baris</th>
                {lihatHarga && <th className="text-right">Nilai</th>}
                <th>Jurnal</th>
                <th>Persetujuan</th>
                <th className="th-lekat" />
              </tr>
            </thead>
            <tbody>
              {daftar.map((p) => {
                const nilai = p.baris.reduce((s, b) => s + (Number(b.jumlahSesudah) - Number(b.jumlahSebelum)) * Number(b.hargaSatuan), 0);
                return (
                  <tr key={p.id}>
                    <td><NomorDokumen nomor={p.nomor} /></td>
                    {!perusahaanId && <td><LencanaPerusahaan kode={p.perusahaan.kode} warna={p.perusahaan.warna} nama={p.perusahaan.nama} /></td>}
                    <td className="text-slate-500 whitespace-nowrap">{p.tanggal.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}</td>
                    <td>{p.gudang.nama}</td>
                    <td className="text-slate-600">{p.keterangan ?? "-"}</td>
                    <td className="text-slate-500">{p.akunLawan.kode} - {p.akunLawan.nama}</td>
                    <td className="text-right angka">{p.baris.length}</td>
                    {lihatHarga && <td className={`text-right angka font-semibold ${nilai < 0 ? "text-rose-700" : "text-emerald-700"}`}>{nilai.toLocaleString("id-ID")}</td>}
                    <td className="mono text-slate-500">{p.jurnal?.nomor ?? "-"}</td>
                    <td>
                      <SelPersetujuan
                        jenis="penyesuaian"
                        kode="penyesuaian"
                        id={p.id}
                        nomor={p.nomor}
                        status={p.statusPersetujuan}
                        diajukanOlehId={p.diajukanOlehId}
                        pengguna={pengguna}
                        catatanPenolakan={p.catatanPenolakan}
                      />
                    </td>
                    <td className="text-right td-lekat"><TombolHapusDokumen jenis="penyesuaian" id={p.id} nomor={p.nomor} boleh={bolehHapus} /></td>
                  </tr>
                );
              })}
              {daftar.length === 0 && (
                <tr>
                  <td colSpan={(perusahaanId ? 10 : 11) - (lihatHarga ? 0 : 1)} className="kosong">
                    {param.q ? "Tidak ada yang cocok dengan pencarian." : "Belum ada penyesuaian."}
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
