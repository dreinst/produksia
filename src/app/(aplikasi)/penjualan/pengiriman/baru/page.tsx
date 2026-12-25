import Link from "next/link";
import { wajibHak } from "@/lib/otentikasi";
import { db } from "@/lib/db";
import FormulirAksi from "@/komponen/FormulirAksi";
import { buatPengirimanFormulir } from "@/lib/aksi/penjualan/pengirimanFaktur";
import PemilihBarisSisa from "@/komponen/PemilihBarisSisa";
import { saringMilikAtauBersama, bolehAksesPerusahaan } from "@/lib/perusahaan";

export default async function HalamanPengirimanBaru({
  searchParams,
}: {
  searchParams: Promise<{ pesananId?: string }>;
}) {
  await wajibHak("pengiriman.buat");
  const { pesananId } = await searchParams;

  const pesananMentah = pesananId
    ? await db.pesananPenjualan.findUnique({
        where: { id: pesananId },
        include: { pelanggan: true, baris: { include: { barang: true }, orderBy: [{ urutan: "asc" }, { id: "asc" }] } },
      })
    : null;
  const pesanan = pesananMentah && (await bolehAksesPerusahaan(pesananMentah.perusahaanId)) ? pesananMentah : null;
  const daftarGudang = await db.gudang.findMany({ where: saringMilikAtauBersama(pesanan?.perusahaanId), orderBy: { nama: "asc" } });

  if (!pesananId || !pesanan) {
    return (
      <div className="max-w-3xl space-y-4">
        <h1 className="judul-halaman">Pengiriman Pesanan Baru</h1>
        <p className="redup">
          Pilih pesanan di daftar &quot;Menunggu dikirim&quot; pada halaman{" "}
          <Link href="/penjualan/pengiriman" className="font-semibold text-blue-600 hover:underline">
            Pengiriman Pesanan
          </Link>{" "}
          lalu klik &quot;Kirim&quot;.
        </p>
      </div>
    );
  }

  const barisUntukPemilih = pesanan.baris.map((l) => ({
    id: l.id,
    barangId: l.barangId,
    labelBarang: `${l.barang.kode} - ${l.nama ?? l.barang.nama}${l.bagian ? ` · ${l.bagian}` : ""}`,
    jumlah: Number(l.jumlah),
    jumlahSudah: Number(l.jumlahTerkirim),
  }));

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="judul-halaman">Pengiriman untuk Pesanan {pesanan.nomor}</h1>
      <p className="redup">Pelanggan: {pesanan.pelanggan.nama}</p>

      <FormulirAksi aksi={buatPengirimanFormulir} className="kartu grid grid-cols-1 md:grid-cols-2 gap-4">
        <input type="hidden" name="pesananId" value={pesanan.id} />

        <div className="bidang">
          <label className="label" htmlFor="gudangId">Gudang *</label>
          <select id="gudangId" name="gudangId" required className="isian">
            <option value="">-</option>
            {daftarGudang.map((w) => (
              <option key={w.id} value={w.id}>
                {w.kode} - {w.nama}
              </option>
            ))}
          </select>
        </div>

        <div />

        <PemilihBarisSisa daftarBaris={barisUntukPemilih} label="Kuantitas Kirim" awalanId="kirim" />

        <div className="md:col-span-2">
          <button type="submit" className="tombol tombol-utama">
            Proses Pengiriman
          </button>
        </div>
      </FormulirAksi>
    </div>
  );
}
