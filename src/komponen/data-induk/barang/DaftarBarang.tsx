"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Ikon from "@/komponen/ui/Ikon";

export type NilaiSaringan = { q: string; jenis: string; kelompok: string; status: string };
export type OpsiSaringan = { nilai: string; label: string };

/**
 * Bilah cari dan saringan halaman Barang & Jasa, sekaligus pembungkus tabelnya. Perubahan saringan dan ketikan (jeda
 * 300 ms) mengganti query string lewat router.replace di dalam transisi: server merender ulang tabel untuk URL baru
 * tanpa memuat ulang halaman, isian cari tetap fokus, dan tabel lama diredupkan selama menunggu. Tanpa JavaScript,
 * formulirnya tetap terkirim sebagai GET biasa.
 */
export default function DaftarBarang({
  nilai,
  opsiJenis,
  opsiKelompok,
  opsiStatus,
  total,
  aksi,
  children,
}: {
  nilai: NilaiSaringan;
  /** Kosong = saringan Jenis tidak tampil (Gudang hanya melihat barang fisik). */
  opsiJenis: OpsiSaringan[];
  opsiKelompok: OpsiSaringan[];
  opsiStatus: OpsiSaringan[];
  total: number;
  /** Tombol aksi di ujung kanan bilah (layar lebar). */
  aksi?: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const jalur = usePathname();
  const [cari, setCari] = useState(nilai.q);
  // saringan disimpan lokal supaya dua perubahan beruntun tidak saling menimpa sebelum server menjawab
  const [saring, setSaring] = useState(nilai);
  const [memuat, mulai] = useTransition();
  const jeda = useRef<number | undefined>(undefined);

  function arahkan(ubah: Partial<NilaiSaringan>) {
    window.clearTimeout(jeda.current);
    const isi: NilaiSaringan = { ...saring, q: cari, ...ubah };
    setSaring(isi);
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(isi)) if (v.trim()) sp.set(k, v.trim());
    const s = sp.toString();
    // saringan baru selalu mulai dari halaman 1 (hal tidak ikut)
    mulai(() => router.replace(s ? `${jalur}?${s}` : jalur, { scroll: false }));
  }

  const pilihan = (nama: keyof NilaiSaringan, label: string, opsi: OpsiSaringan[]) => (
    <label className="relative shrink-0">
      <span className="sr-only">{label}</span>
      <select
        name={nama}
        value={saring[nama]}
        onChange={(e) => arahkan({ [nama]: e.target.value })}
        className="h-9 max-w-[13rem] appearance-none truncate rounded-full border border-slate-200 bg-white pl-3 pr-8 text-[13px] text-slate-800 md:h-10 md:rounded-lg md:pl-3.5 md:text-sm"
      >
        <option value="">{label}: Semua</option>
        {opsi.map((o) => (
          <option key={o.nilai} value={o.nilai}>
            {o.label}
          </option>
        ))}
      </select>
      <Ikon nama="expand_more" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 !text-[18px] text-slate-500" />
    </label>
  );

  return (
    <div className="space-y-4">
      <form
        method="get"
        role="search"
        className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center"
        onSubmit={(e) => {
          e.preventDefault();
          arahkan({ q: cari });
        }}
      >
        <div className="relative w-full md:w-[16.25rem]">
          <Ikon nama="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 !text-[20px] text-slate-400" />
          <input
            type="search"
            name="q"
            value={cari}
            onChange={(e) => {
              const v = e.target.value;
              setCari(v);
              window.clearTimeout(jeda.current);
              jeda.current = window.setTimeout(() => arahkan({ q: v }), 300);
            }}
            placeholder="Cari kode atau nama"
            aria-label="Cari kode atau nama"
            className="isian h-10 pl-10"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 md:gap-3">
          {opsiJenis.length > 0 && pilihan("jenis", "Jenis", opsiJenis)}
          {pilihan("kelompok", "Kelompok", opsiKelompok)}
          {pilihan("status", "Status", opsiStatus)}
          <span className="ml-auto whitespace-nowrap text-xs text-slate-500 md:ml-1" aria-live="polite">
            {memuat ? "Memuat…" : `${total.toLocaleString("id-ID")} hasil`}
          </span>
        </div>
        <noscript>
          <button type="submit" className="tombol tombol-garis">
            Terapkan
          </button>
        </noscript>
        {aksi && <div className="hidden md:ml-auto md:block">{aksi}</div>}
      </form>
      <div aria-busy={memuat} className={`transition-opacity ${memuat ? "opacity-60" : ""}`}>
        {children}
      </div>
    </div>
  );
}
