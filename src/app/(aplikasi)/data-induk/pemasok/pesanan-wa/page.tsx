import Link from "next/link";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import KontrolDaftar from "@/komponen/ui/KontrolDaftar";
import { bacaParamDaftar, cocokTeks, loloskanWildcard, normalkanKataCari } from "@/lib/daftar";
import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";

/*
 * Pesanan ke vendor yang dibaca bot dari WhatsApp (skrip/impor-pesanan-wa.ts). Sumbernya chat pribadi, jadi hanya untuk
 * Superadmin dan Pemilik lewat hak grade-event.kelola yang terkunci. Hash chat tidak dibaca dari basis data.
 */
export default async function HalamanPesananWa({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await wajibHak("grade-event.kelola");
  const param = { ...(await bacaParamDaftar(searchParams)), q: normalkanKataCari((await searchParams).q) };
  const kata = param.q.split(/\s+/).filter(Boolean).slice(0, 8).map((k) => cocokTeks(loloskanWildcard(k)));
  const where = { AND: kata.map((k) => ({ OR: [{ vendor: k }, { barang: k }, { acara: k }, { status: k }, { periode: k }] })) };
  const [total, baris] = await Promise.all([
    db.pesananWaPemasok.count({ where }),
    db.pesananWaPemasok.findMany({
      where, skip: param.lewati, take: param.ambil,
      orderBy: [{ periode: "desc" }, { vendor: "asc" }, { chat: "asc" }, { urutan: "asc" }],
      select: { id: true, periode: true, vendor: true, barang: true, jumlah: true, acara: true, status: true, pemasok: { select: { id: true, nama: true } } },
    }),
  ]);

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "Data Induk" }, { label: "Pemasok", href: "/data-induk/pemasok" }]}
        judul="Pesanan WhatsApp"
        subjudul="Pesanan ke vendor yang terbaca dari WhatsApp. Hanya Superadmin dan Pemilik yang bisa membuka halaman ini."
      />
      <div className="kartu kartu-tabel">
        <KontrolDaftar param={param} total={total} placeholder="Cari vendor, barang, acara…" />
        <div className="bungkus-tabel">
          <table className="tabel tabel-kartu min-w-[44rem]">
            <thead><tr><th>Periode</th><th>Vendor</th><th>Barang</th><th>Jumlah</th><th>Acara</th><th>Status</th></tr></thead>
            <tbody>
              {baris.map((b) => (
                <tr key={b.id}>
                  <td className="whitespace-nowrap">{b.periode}</td>
                  <td>{b.pemasok ? <Link href={`/data-induk/pemasok/barang?pemasok=${b.pemasok.id}`} className="tombol-tautan">{b.pemasok.nama}</Link> : <div>{b.vendor}<div className="mt-1"><span className="lencana lencana-amber">Belum ada di data Pemasok</span></div></div>}</td>
                  <td className="break-words">{b.barang ?? "-"}</td>
                  <td>{b.jumlah ?? "-"}</td>
                  <td className="break-words">{b.acara ?? "-"}</td>
                  <td>{b.status ?? "-"}</td>
                </tr>
              ))}
              {baris.length === 0 && <tr><td colSpan={6} className="kosong">{param.q ? "Tidak ada pesanan yang cocok." : "Belum ada pesanan yang diimpor."}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
