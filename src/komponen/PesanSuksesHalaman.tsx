"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";

type Pesan = { teks: string; alamat: string; saluran: string } | null;

let pesanSaatIni: Pesan = null;

const KonteksSaluran = createContext("");

export function SaluranPesanSukses({ saluran, children }: { saluran: string; children: ReactNode }) {
  return <KonteksSaluran.Provider value={saluran}>{children}</KonteksSaluran.Provider>;
}

export function useSaluranPesanSukses(): string {
  return useContext(KonteksSaluran);
}
const pendengar = new Set<() => void>();

function kabari() {
  for (const f of pendengar) f();
}

const alamat = (jalur: string, cari: string) => `${jalur}?${cari}`;
const alamatSaatIni = () => alamat(window.location.pathname, new URLSearchParams(window.location.search).toString());

function ganti(baru: Pesan) {
  if (baru?.teks === pesanSaatIni?.teks && baru?.alamat === pesanSaatIni?.alamat && baru?.saluran === pesanSaatIni?.saluran) return;
  pesanSaatIni = baru;
  kabari();
}

export function umumkanPesanSukses(teks: string | null, alamatAwal?: string, saluran = ""): string {
  const kini = alamatSaatIni();
  if (!teks) ganti(null);
  else if (alamatAwal === undefined || alamatAwal === kini) ganti({ teks, alamat: kini, saluran });
  return kini;
}

let titipan: Pesan = null;

export function titipPesanSukses(teks: string, tujuan: string) {
  titipan = { teks, alamat: alamat(tujuan, ""), saluran: "" };
}

function langgan(f: () => void) {
  pendengar.add(f);
  return () => {
    pendengar.delete(f);
  };
}

export default function PesanSuksesHalaman({ className = "" }: { className?: string }) {
  const saluran = useSaluranPesanSukses();
  const pesan = useSyncExternalStore(
    langgan,
    () => pesanSaatIni,
    () => null,
  );
  const jalur = usePathname();
  const cari = useSearchParams().toString();
  const alamatKini = alamat(jalur, cari);
  useEffect(() => {
    if (pesan && pesan.alamat !== alamatKini) ganti(null);
  }, [pesan, alamatKini]);
  useEffect(() => () => ganti(null), []);
  useEffect(() => {
    const pesanTitipan = titipan;
    titipan = null;
    if (pesanTitipan?.alamat === alamatKini) ganti(pesanTitipan);
  }, [alamatKini]);
  if (!pesan || pesan.alamat !== alamatKini || pesan.saluran !== saluran) return null;
  return (
    <div role="status" className={`muncul rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ${className}`}>
      {pesan.teks}
    </div>
  );
}
