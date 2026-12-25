import { bolehLihatHarga, punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { JENIS_CETAK_KE_LAMPIRAN } from "@/lib/lampiran/jenis";
import { bolehAksesBerkas } from "@/lib/lampiran/akses";
import { HAK_CETAK_PENJUALAN, infoPanelCetak, type JenisCetakPenjualan } from "@/lib/dataCetakPenjualan";
import { simpanPdfDokumenFormulir } from "@/lib/aksi/pdfPenjualan";
import PanelCetak from "@/komponen/cetak/PanelCetak";
import Ikon from "@/komponen/ui/Ikon";

export default async function TombolCetakDokumen({ jenis, id, pengguna, label = "Cetak" }: { jenis: JenisCetakPenjualan; id: string; pengguna: PenggunaSesi; label?: string }) {
  if (!punyaHak(pengguna, HAK_CETAK_PENJUALAN[jenis]) || !bolehLihatHarga(pengguna)) return null;
  const data = await infoPanelCetak(jenis, id);
  if (!data) return null;
  const bolehSimpan = bolehAksesBerkas(pengguna, { jenisEntitas: JENIS_CETAK_KE_LAMPIRAN[jenis] }, "unggah");
  return (
    <>
    <a href={`/cetak/${jenis}/${encodeURIComponent(id)}?unduh=1`} download className="tombol tombol-garis" data-uji="unduh-pdf">
      <Ikon nama="download" className="!text-[18px]" />
      Unduh PDF
    </a>
    <details className="relative open:max-lg:w-full">
      <summary className="tombol tombol-garis cursor-pointer list-none">
        <Ikon nama="print" className="!text-[18px]" />
        {label}
      </summary>
      <div className="z-30 mt-2 rounded-lg border border-slate-200 bg-white p-3 shadow-lg lg:absolute lg:right-0 lg:w-[36rem]">
        <PanelCetak
          jenis={jenis}
          id={id}
          perusahaanId={data.perusahaanId}
          kopSuratId={data.kopSuratId}
          draf={data.draf}
          modeEvent={data.modeEvent}
          tampilan={data.tampilan}
          pengguna={pengguna}
          aksiSimpan={bolehSimpan ? simpanPdfDokumenFormulir.bind(null, jenis, id) : undefined}
        />
      </div>
    </details>
    </>
  );
}
