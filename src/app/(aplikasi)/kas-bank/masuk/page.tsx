import HalamanKas from "@/komponen/kas-bank/HalamanKas";
import { wajibHak } from "@/lib/otentikasi";

export default async function HalamanKasMasuk({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const pengguna = await wajibHak("kas-masuk.lihat");
  return <HalamanKas jenis="MASUK" pengguna={pengguna} searchParams={searchParams} />;
}
