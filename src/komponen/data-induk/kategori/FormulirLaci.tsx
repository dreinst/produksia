"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { StatusFormulir } from "@/lib/statusFormulir";
import { useTutupLaci } from "@/komponen/ui/Laci";
import { tampilkanToast } from "@/komponen/ui/Toast";

/**
 * Formulir di dalam laci (Tambah kategori, Gabung kategori). Dikirim lewat onSubmit, bukan prop action, supaya isian
 * tidak direset React saat server menolak. Berhasil: toast, lalu laci ditutup lewat tutupHref.
 */
export default function FormulirLaci({
  aksi,
  tutupHref,
  pesanSukses,
  labelTombol = "Simpan",
  children,
}: {
  aksi: (s: StatusFormulir, d: FormData) => Promise<StatusFormulir>;
  tutupHref: string;
  pesanSukses: string;
  labelTombol?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const tutupLaci = useTutupLaci();
  const [galat, setGalat] = useState<string | null>(null);
  const [mengirim, mulai] = useTransition();
  return (
    <form
      className="flex min-h-[calc(100dvh-7.75rem)] flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setGalat(null);
        mulai(async () => {
          const hasil = await aksi({ galat: null }, data);
          if (hasil.galat) {
            setGalat(hasil.galat);
            return;
          }
          tampilkanToast(pesanSukses);
          router.replace(tutupHref, { scroll: false });
        });
      }}
    >
      {/* fieldset sebagai display:contents supaya kaki laci (mt-auto) benar-benar turun ke dasar; disabled tetap berlaku */}
      <fieldset disabled={mengirim} className="contents">
        {galat && (
          <div role="alert" className="muncul rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {galat}
          </div>
        )}
        {children}
        <div className="sticky bottom-0 -mx-5 -mb-5 mt-auto flex gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:justify-end">
          <button type="button" className="tombol tombol-garis h-10 flex-1 sm:flex-none" onClick={() => (tutupLaci ? tutupLaci() : router.replace(tutupHref, { scroll: false }))}>
            Batal
          </button>
          <button type="submit" className="tombol tombol-utama h-10 flex-1 sm:flex-none">
            {mengirim ? "Menyimpan…" : labelTombol}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
