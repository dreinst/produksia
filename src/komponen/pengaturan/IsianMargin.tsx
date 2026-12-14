"use client";

import { useEffect, useRef } from "react";

/**
 * Isian margin satu grade di Pengaturan › Grade Event. React mereset formulir aksi server setiap selesai, juga saat
 * gagal, sehingga ketikan pengguna hilang di samping pesan galatnya. Nilai yang dikirim dicatat saat submit dan
 * ditulis ulang sesudah reset bawaan berjalan (microtask), pola yang sama dengan PemilihFoto. Bila simpan berhasil,
 * FormulirAksi memasang ulang isian, jadi nilainya kembali mengikuti `awal` yang baru dari server.
 */
export default function IsianMargin({ kode, awal, nonaktif }: { kode: string; awal: string; nonaktif: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const input = ref.current;
    const form = input?.form;
    if (!input || !form) return;
    let terkirim = input.value;
    const catat = () => {
      terkirim = input.value;
    };
    const pulihkan = () => queueMicrotask(() => {
      input.value = terkirim;
    });
    form.addEventListener("submit", catat);
    form.addEventListener("reset", pulihkan);
    return () => {
      form.removeEventListener("submit", catat);
      form.removeEventListener("reset", pulihkan);
    };
  }, []);
  return (
    <input
      ref={ref}
      id={`margin-${kode}`}
      name={`margin-${kode}`}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      className="isian w-24 text-right angka"
      defaultValue={awal}
      required
      disabled={nonaktif}
    />
  );
}
