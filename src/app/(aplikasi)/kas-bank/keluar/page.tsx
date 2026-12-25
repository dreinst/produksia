import HalamanKas from "@/komponen/kas-bank/HalamanKas";
import { wajibHak } from "@/lib/otentikasi";

export default async function HalamanKasKeluar({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const pengguna = await wajibHak("kas-keluar.lihat");
  return <HalamanKas jenis="KELUAR" pengguna={pengguna} searchParams={searchParams} />;
}
