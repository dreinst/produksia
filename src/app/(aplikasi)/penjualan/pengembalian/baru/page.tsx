import FormulirPengembalian from "@/komponen/pengembalian/FormulirPengembalian";

export default function HalamanPengembalianReturPenjualanBaru({ searchParams }: { searchParams: Promise<{ returId?: string | string[] }> }) {
  return <FormulirPengembalian sisi="jual" searchParams={searchParams} />;
}
