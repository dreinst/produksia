import DaftarPengembalian from "@/komponen/pengembalian/DaftarPengembalian";

export default function HalamanPengembalianReturPenjualan({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <DaftarPengembalian sisi="jual" searchParams={searchParams} />;
}
