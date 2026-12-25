import DaftarPengembalian from "@/komponen/pengembalian/DaftarPengembalian";

export default function HalamanPengembalianReturPembelian({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <DaftarPengembalian sisi="beli" searchParams={searchParams} />;
}
