import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { muatPilihanFormulirKatalog } from "@/lib/katalog";
import { simpanItemKatalogFormulir } from "@/lib/aksi/katalog";
import { KODE_BARANG_LAIN } from "@/lib/barangLainLain";
import { saringAksesAtauBersama, wajibTerakses } from "@/lib/perusahaan";
import { notFound } from "next/navigation";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import FormulirItemKatalog from "@/komponen/penjualan/FormulirItemKatalog";

const rupiah = (n: unknown) => Number(n).toLocaleString("id-ID");
const waktu = (d: Date) => d.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

/** Ubah item katalog, dengan riwayat harga dan paket yang memakai item ini. */
export default async function HalamanItemKatalog({ params }: { params: Promise<{ id: string }> }) {
  await wajibHak("katalog.kelola");
  const { id } = await params;
  const b = await wajibTerakses(
    await db.barang.findUnique({
      where: { id },
      include: {
        perusahaan: { select: { kode: true, warna: true, nama: true } },
        komponenPaket: { orderBy: { urutan: "asc" }, select: { komponenId: true, jumlah: true } },
        dipakaiPaket: { select: { paket: { select: { id: true, nama: true } } } },
        riwayatHarga: { orderBy: { waktu: "desc" }, take: 50 },
      },
    }),
  );
  if (b.kode === KODE_BARANG_LAIN) notFound();
  const pilihan = await muatPilihanFormulirKatalog(db, await saringAksesAtauBersama(), b.id, b.kelompokId);
  // komponen lama yang kini nonaktif tetap bisa dipertahankan
  const ada = new Set(pilihan.pilihanKomponen.map((p) => p.id));
  const hilang = b.komponenPaket.filter((k) => !ada.has(k.komponenId)).map((k) => k.komponenId);
  if (hilang.length) {
    const lain = await db.barang.findMany({ where: { id: { in: hilang } }, select: { id: true, nama: true, kode: true, hargaJual: true, satuan: true, perusahaanId: true } });
    pilihan.pilihanKomponen.push(...lain.map((c) => ({ id: c.id, nama: `${c.nama} (nonaktif)`, kode: c.kode, harga: Number(c.hargaJual), satuan: c.satuan, perusahaanId: c.perusahaanId })));
  }
  return (
    <div className="space-y-6 max-w-4xl">
      <KepalaHalaman
        jejak={[{ label: "Penjualan" }, { label: "Katalog Harga", href: "/penjualan/katalog" }]}
        judul={b.nama}
        subjudul={`${b.kode}${b.jenis === "BARANG" ? " · barang stok" : ""}${b.sumber ? ` · sumber ${b.sumber}` : ""}${b.titipanKlien ? " · titipan klien" : b.aktif ? "" : " · nonaktif"}`}
        lencana={b.perusahaan ? <LencanaPerusahaan kode={b.perusahaan.kode} warna={b.perusahaan.warna} nama={b.perusahaan.nama} /> : <span className="lencana lencana-slate">Bersama</span>}
      />
      <FormulirItemKatalog
        aksi={simpanItemKatalogFormulir.bind(null, b.id)}
        nilaiAwal={{
          nama: b.nama,
          deskripsi: b.deskripsi ?? "",
          satuan: b.satuan,
          satuanDurasi: b.satuanDurasi ?? "",
          harga: b.hargaJual.toFixed(2),
          hargaBelumDitetapkan: b.hargaBelumDitetapkan,
          kelompokId: b.kelompokId ?? "",
          sumber: b.sumber ?? "",
          keteranganSumber: b.keteranganSumber ?? "",
          titipanKlien: b.titipanKlien,
          komponen: b.komponenPaket.map((k) => ({ komponenId: k.komponenId, jumlah: k.jumlah.toString() })),
        }}
        daftarKategori={pilihan.daftarKategori}
        daftarPerusahaan={null}
        pilihanKomponen={pilihan.pilihanKomponen}
        bolehJadiPaket={b.dipakaiPaket.length === 0}
      />
      {b.dipakaiPaket.length > 0 && (
        <section className="kartu space-y-2" aria-labelledby="judul-pemakai">
          <h2 id="judul-pemakai" className="judul-kartu">
            Dipakai di paket
          </h2>
          <p className="text-sm text-slate-600">{b.dipakaiPaket.map((p) => p.paket.nama).join(", ")}. Harga paket itu ikut dihitung ulang saat harga item ini diubah.</p>
        </section>
      )}
      <section className="kartu kartu-tabel" aria-labelledby="judul-riwayat">
        <h2 id="judul-riwayat" className="judul-kartu px-4 pt-4">
          Riwayat harga dan nama
        </h2>
        <div className="bungkus-tabel">
          <table className="tabel-polos min-w-[36rem]">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Oleh</th>
                <th className="text-right">Harga lama</th>
                <th className="text-right">Harga baru</th>
                <th>Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {b.riwayatHarga.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 text-center text-sm text-slate-500">
                    Belum ada perubahan harga tercatat.
                  </td>
                </tr>
              ) : (
                b.riwayatHarga.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap">{waktu(r.waktu)}</td>
                    <td>{r.penggunaNama}</td>
                    <td className="text-right angka">{r.hargaLama === null ? "-" : rupiah(r.hargaLama)}</td>
                    <td className="text-right angka">{rupiah(r.hargaBaru)}</td>
                    <td className="text-sm text-slate-600">{r.keterangan}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
