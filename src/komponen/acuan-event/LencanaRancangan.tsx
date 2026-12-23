import type { StatusPersetujuan } from "@/prisma-klien/enums";

const GAYA: Record<StatusPersetujuan, [string, string]> = {
  DRAFT: ["lencana-slate", "Draf"],
  MENUNGGU: ["lencana-amber", "Menunggu persetujuan"],
  DISETUJUI: ["lencana-emerald", "Disetujui"],
  DITOLAK: ["lencana-rose", "Dikembalikan"],
};

/** Status satu rancangan acuan event di daftar dan di kepala halamannya. */
export default function LencanaRancangan({ status, diterapkan, proyek }: { status: StatusPersetujuan; diterapkan: boolean; proyek?: string }) {
  if (diterapkan) return <span className="lencana lencana-blue">Diterapkan{proyek ? ` ke ${proyek}` : ""}</span>;
  return <span className={`lencana ${GAYA[status][0]}`}>{GAYA[status][1]}</span>;
}
