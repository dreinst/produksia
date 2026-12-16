"use client";

import { useEffect, useSyncExternalStore } from "react";
import Ikon from "@/komponen/ui/Ikon";

/*
 * Toast sukses di bawah tengah layar (Figma 10:777 dan 10:783), mis. "Barang tersimpan" sesudah laci tambah ditutup.
 * Disimpan di luar React supaya tetap tampil walau komponen pengirimnya (isi laci) sudah dilepas. <PenampilToast />
 * dipasang sekali di halaman yang memakainya; pesan hilang sendiri sesudah beberapa detik.
 */

type Pesan = { teks: string; id: number } | null;
let pesanSaatIni: Pesan = null;
let urutan = 0;
const pendengar = new Set<() => void>();

export function tampilkanToast(teks: string) {
  pesanSaatIni = { teks, id: ++urutan };
  for (const f of pendengar) f();
}

function hapus(id: number) {
  if (pesanSaatIni?.id !== id) return;
  pesanSaatIni = null;
  for (const f of pendengar) f();
}

function langganan(f: () => void) {
  pendengar.add(f);
  return () => pendengar.delete(f);
}

export default function PenampilToast({ lama = 3500 }: { lama?: number }) {
  const pesan = useSyncExternalStore(
    langganan,
    () => pesanSaatIni,
    () => null,
  );
  useEffect(() => {
    if (!pesan) return;
    const t = window.setTimeout(() => hapus(pesan.id), lama);
    return () => window.clearTimeout(t);
  }, [pesan, lama]);
  // pesan lama dibuang saat penampilnya dilepas (pindah halaman)
  useEffect(() => () => void (pesanSaatIni = null), []);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4">
      {pesan && (
        <div key={pesan.id} role="status" className="muncul pointer-events-auto inline-flex items-center gap-2.5 rounded-xl bg-navy px-4 py-3 text-sm font-medium text-white shadow-lg">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600">
            <Ikon nama="check_circle" className="!text-[14px] text-white" />
          </span>
          {pesan.teks}
        </div>
      )}
    </div>
  );
}
