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
  placeholder = "Cari kode atau nama",
  satuanHasil = "hasil",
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
  /** Dipakai juga halaman Kategori (opsiJenis dan opsiKelompok kosong). */
  placeholder?: string;
  satuanHasil?: string;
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

  // Pil saringan: teks yang terlihat ditulis sendiri supaya di HP cukup "Jenis" (Figma 17:3742) dan di layar lebar
  // "Jenis: Semua" (Figma 17:2415). Select aslinya tetap menutupi pil sehingga papan ketik dan pembaca layar normal.
  const pilihan = (nama: keyof NilaiSaringan, label: string, opsi: OpsiSaringan[]) => {
    const terpilih = opsi.find((o) => o.nilai === saring[nama])?.label.replace(/^\u00a0+/, "");
    return (
      <label className="relative flex h-8 min-w-0 max-w-[13rem] shrink-0 items-center rounded-full border border-slate-200 bg-white pl-3 pr-7 text-[13px] text-slate-800 focus-within:border-slate-400 focus-within:ring-2 focus-within:ring-slate-200 md:h-10 md:rounded-lg md:pl-3.5 md:pr-8 md:text-sm">
        <span className="truncate" aria-hidden>
          <span className={terpilih ? "hidden md:inline" : "md:hidden"}>{terpilih ? `${label}: ` : label}</span>
          {terpilih ?? <span className="hidden md:inline">{label}: Semua</span>}
        </span>
        <select
          name={nama}
          aria-label={label}
          value={saring[nama]}
          onChange={(e) => arahkan({ [nama]: e.target.value })}
          className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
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
  };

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
            placeholder={placeholder}
            aria-label={placeholder}
            className="isian h-10 pl-10"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 md:gap-3">
          {opsiJenis.length > 0 && pilihan("jenis", "Jenis", opsiJenis)}
          {opsiKelompok.length > 0 && pilihan("kelompok", "Kelompok", opsiKelompok)}
          {pilihan("status", "Status", opsiStatus)}
          <span className="ml-auto whitespace-nowrap text-xs text-slate-500 md:ml-1" aria-live="polite">
            {memuat ? "Memuat…" : `${total.toLocaleString("id-ID")} ${satuanHasil}`}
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
