import { SEKSI_BAWAAN } from "@/lib/penjualan/isianDokumen";
import { simpanPengaturanDokumenPenjualanFormulir } from "@/lib/aksi/dokumenPenjualan";
import FormulirAksi from "@/komponen/FormulirAksi";

export type BawaanDokumen = {
  syaratPembayaran: string | null;
  tampilanEvent: "RINCI" | "RINGKAS";
  daftarSeksi: string[];
  teksPembukaPenawaran: string | null;
  teksPenutupPenawaran: string | null;
} | null;

export default function EditorSeksiDokumen({ perusahaan, dokumen }: { perusahaan: { id: string; nama: string }; dokumen: BawaanDokumen }) {
  const id = `seksi-${perusahaan.id}`;
  return (
    <FormulirAksi key={`seksi-${perusahaan.id}`} aksi={simpanPengaturanDokumenPenjualanFormulir} pesanSukses="Daftar seksi tersimpan." className="space-y-3">
      <input type="hidden" name="perusahaanId" value={perusahaan.id} />
      <input type="hidden" name="syaratPembayaran" value={dokumen?.syaratPembayaran ?? ""} />
      <input type="hidden" name="tampilanEvent" value={dokumen?.tampilanEvent ?? "RINCI"} />
      <input type="hidden" name="teksPembukaPenawaran" value={dokumen?.teksPembukaPenawaran ?? ""} />
      <input type="hidden" name="teksPenutupPenawaran" value={dokumen?.teksPenutupPenawaran ?? ""} />
      <div className="bidang">
        <label className="label" htmlFor={id}>
          Daftar seksi (satu per baris)
        </label>
        <textarea id={id} name="daftarSeksi" rows={6} defaultValue={dokumen?.daftarSeksi.join("\n") ?? ""} placeholder={SEKSI_BAWAAN.join("\n")} className="isian" />
        <span className="petunjuk">Kosong = daftar bawaan. Mengubah daftar tidak mengubah dokumen yang sudah ada.</span>
      </div>
      <button type="submit" className="tombol tombol-utama min-h-11 w-full sm:w-auto">
        Simpan seksi
      </button>
    </FormulirAksi>
  );
}
