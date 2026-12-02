import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { muatPilihanFormulirKatalog } from "@/lib/katalog";
import { simpanItemKatalogFormulir } from "@/lib/aksi/katalog";
import { daftarPerusahaan, idPerusahaanTerakses, lingkupPerusahaan, saringAksesAtauBersama } from "@/lib/perusahaan";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import FormulirItemKatalog from "@/komponen/penjualan/FormulirItemKatalog";

/** Tambah item katalog. ?kategori=<id> memilih kategori awal (tombol "+ Item" di halaman katalog). */
export default async function HalamanItemKatalogBaru({ searchParams }: { searchParams: Promise<{ kategori?: string | string[] }> }) {
  await wajibHak("katalog.kelola");
  const q = await searchParams;
  const kategoriAwal = typeof q.kategori === "string" ? q.kategori : "";
  const [pilihan, perusahaan, terakses, lingkup] = await Promise.all([
    muatPilihanFormulirKatalog(db, await saringAksesAtauBersama(), null, null),
    daftarPerusahaan(),
    idPerusahaanTerakses(),
    lingkupPerusahaan(),
  ]);
  // perusahaan lingkup aktif di urutan pertama, sisanya perusahaan aktif yang boleh diakses
  const boleh = perusahaan.filter((p) => !terakses || terakses.includes(p.id));
  const urut = [...boleh.filter((p) => p.id === lingkup.perusahaanId), ...boleh.filter((p) => p.id !== lingkup.perusahaanId)];
  return (
    <div className="space-y-6 max-w-4xl">
      <KepalaHalaman jejak={[{ label: "Penjualan" }, { label: "Katalog Harga", href: "/penjualan/katalog" }]} judul="Tambah item katalog" />
      <FormulirItemKatalog
        aksi={simpanItemKatalogFormulir.bind(null, null)}
        nilaiAwal={{
          nama: "",
          deskripsi: "",
          satuan: "Paket",
          satuanDurasi: "Event",
          harga: "0",
          hargaBelumDitetapkan: false,
          kelompokId: pilihan.daftarKategori.some((k) => k.id === kategoriAwal) ? kategoriAwal : "",
          sumber: "",
          keteranganSumber: "",
          titipanKlien: false,
          komponen: [],
        }}
        daftarKategori={pilihan.daftarKategori}
        daftarPerusahaan={urut.map((p) => ({ id: p.id, nama: p.nama }))}
        pilihanKomponen={pilihan.pilihanKomponen}
        bolehJadiPaket
      />
    </div>
  );
}
