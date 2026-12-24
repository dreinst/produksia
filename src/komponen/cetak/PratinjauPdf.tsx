"use client";

import { useSyncExternalStore } from "react";
import Ikon from "@/komponen/ui/Ikon";

const KUERI_LEBAR = "(min-width: 1024px)";

function langganan(ubah: () => void) {
  const mq = window.matchMedia(KUERI_LEBAR);
  mq.addEventListener("change", ubah);
  return () => mq.removeEventListener("change", ubah);
}

const bisaSemat = () => window.matchMedia(KUERI_LEBAR).matches && navigator.pdfViewerEnabled !== false;

export default function PratinjauPdf({ src, judul }: { src: string; judul: string }) {
  const semat = useSyncExternalStore(langganan, bisaSemat, () => false);
  if (!semat) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4" data-uji="pratinjau-tombol">
        <p className="text-sm text-slate-600 flex-1 min-w-[12rem]">Pratinjau PDF dibuka di tab baru supaya mudah dibaca di layar ini.</p>
        <a href={src} target="_blank" rel="noopener" className="tombol tombol-garis">
          <Ikon nama="picture_as_pdf" className="!text-[18px]" />
          Buka pratinjau
        </a>
      </div>
    );
  }
  return (
    <iframe
      key={src}
      src={`${src}#toolbar=0&navpanes=0&view=FitH`}
      title={judul}
      loading="lazy"
      className="block w-full h-[min(85vh,1100px)] rounded-lg border border-slate-200 bg-slate-100"
      data-uji="pratinjau-iframe"
    />
  );
}
