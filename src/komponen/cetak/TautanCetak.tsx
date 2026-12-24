import type { JenisCetakPenjualan } from "@/lib/cetak/tipe";

export default function TautanCetak({ jenis, id, label, className = "tombol-tautan" }: { jenis: JenisCetakPenjualan; id: string; label?: string; className?: string }) {
  return (
    <a href={`/cetak/${jenis}/${encodeURIComponent(id)}`} target="_blank" rel="noopener" className={className}>
      {label ?? "Cetak"}
    </a>
  );
}
