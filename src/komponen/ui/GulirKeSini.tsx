"use client";

import { useEffect, useRef } from "react";

/**
 * Penanda kosong yang menggulir dirinya ke layar saat dipasang. Dipakai panel yang muncul di atas daftar sesudah
 * tautan di bawahnya diklik (mis. panel ubah item Katalog Biaya), karena navigasi ke alamat yang sama dengan parameter
 * baru tidak selalu menggulir ke jangkar dan panelnya tidak terlihat di HP. Beri `key` per isi panel supaya tiap
 * panel baru ikut digulir.
 */
export default function GulirKeSini() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "start" });
  }, []);
  return <span ref={ref} aria-hidden className="block scroll-mt-24" />;
}
