import FormulirPengembalian from "@/komponen/pengembalian/FormulirPengembalian";

export default function HalamanPengembalianReturPembelianBaru({ searchParams }: { searchParams: Promise<{ returId?: string | string[] }> }) {
  return <FormulirPengembalian sisi="beli" searchParams={searchParams} />;
}
