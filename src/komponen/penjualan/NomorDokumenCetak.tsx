import { NomorDokumen } from "@/komponen/ui/Lencana";

export default function NomorDokumenCetak({ nomor, nomorCetak }: { nomor: string; nomorCetak?: string | null }) {
  return (
    <span className="inline-flex flex-col gap-0.5">
      <NomorDokumen nomor={nomor} />
      {nomorCetak && <span className="mono text-[11px] text-slate-500">{nomorCetak}</span>}
    </span>
  );
}
