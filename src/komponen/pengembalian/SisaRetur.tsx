import Link from "next/link";
import { Rp } from "@/komponen/ui/Lencana";
import { SISI_RETUR, type SisaRetur, type SisiRetur } from "@/lib/pengembalianRetur";

export function SelSisaRetur({ hitung }: { hitung: SisaRetur | undefined }) {
  if (!hitung || (hitung.sisa.isZero() && hitung.dikembalikan.isZero())) return <>-</>;
  return (
    <span className="inline-block text-right">
      <Rp nilai={hitung.sisa} />
      {hitung.dikembalikan.gt(0) && <span className="block text-xs text-slate-500">sudah <Rp nilai={hitung.dikembalikan} /></span>}
    </span>
  );
}

export function TautanPengembalian({ sisi, returId, hitung, boleh }: { sisi: SisiRetur; returId: string; hitung: SisaRetur | undefined; boleh: boolean }) {
  if (!boleh || !hitung?.sisa.gt(0)) return null;
  return <Link href={`${SISI_RETUR[sisi].daftar}/baru?returId=${returId}`} className="tombol-tautan whitespace-nowrap">{sisi === "jual" ? "Kembalikan Uang" : "Terima Uang"}</Link>;
}
