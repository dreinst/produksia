"use client";

import { useRef } from "react";
import { FILTER_TANPA_PROYEK, opsiFilterProyek, type FilterProyek as NilaiFilterProyek, type ProyekPilihan } from "@/lib/filterProyek";
import { labelStatus } from "@/komponen/ui/Lencana";

export default function FilterProyek({
  nilai,
  daftar,
  tambahan,
  label = "Proyek / Event",
}: {
  nilai: NilaiFilterProyek;
  daftar: ProyekPilihan[];
  tambahan?: Record<string, string | undefined>;
  label?: string;
}) {
  const opsi = opsiFilterProyek(daftar, nilai);
  const dariPapanKetik = useRef(false);
  const ekstra = Object.entries(tambahan ?? {}).filter((pasangan): pasangan is [string, string] => Boolean(pasangan[1]) && pasangan[0] !== "proyek" && pasangan[0] !== "hal");
  const luarDaftar = nilai !== "" && nilai !== FILTER_TANPA_PROYEK && !opsi.some((p) => p.id === nilai);

  return (
    <form method="get" className="flex items-center gap-2">
      {ekstra.map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <label htmlFor="saring-proyek" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
        {label}
      </label>
      <select
        id="saring-proyek"
        name="proyek"
        defaultValue={nilai}
        onKeyDown={(e) => {
          dariPapanKetik.current = true;
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
        onPointerDown={() => {
          dariPapanKetik.current = false;
        }}
        onChange={(e) => {
          if (!dariPapanKetik.current) e.currentTarget.form?.requestSubmit();
        }}
        className="isian isian-kecil w-auto min-w-0 max-w-xs flex-1 sm:flex-none"
      >
        <option value="">Semua proyek</option>
        <option value={FILTER_TANPA_PROYEK}>Tanpa proyek</option>
        {luarDaftar && <option value={nilai}>Proyek di luar lingkup</option>}
        {opsi.map((p) => (
          <option key={p.id} value={p.id}>
            {`${p.kode} - ${p.nama}${p.status !== "BERJALAN" ? ` · ${labelStatus(p.status)}` : ""}`}
          </option>
        ))}
      </select>
      <button type="submit" className="tombol tombol-garis tombol-kecil sr-only focus:not-sr-only">
        Terapkan
      </button>
    </form>
  );
}
