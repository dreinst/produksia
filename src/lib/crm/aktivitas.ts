import { Prisma } from "@/prisma-klien/client";
import type { JenisAktivitasLead, JenisNotifikasi, StatusTindakLanjut } from "@/prisma-klien/enums";
import { D, type Desimal } from "@/lib/uang";
import { formatWaktu } from "@/lib/waktu";
import { kirimNotifikasi } from "@/lib/notifikasi";
import { catatAktivitas } from "@/lib/log";
import { idTersimpan, type KlienDb } from "@/lib/crm/pengaturan";
import { pasanganFieldTambahan } from "@/lib/crm/isian";

export const LABEL_JENIS_AKTIVITAS: Record<JenisAktivitasLead, { label: string; cls: string }> = {
  DIBUAT: { label: "Dibuat", cls: "lencana lencana-slate" },
  DIUBAH: { label: "Diubah", cls: "lencana lencana-slate" },
  TAHAP_DIUBAH: { label: "Tahap", cls: "lencana lencana-blue" },
  MENANG: { label: "Menang", cls: "lencana lencana-emerald" },
  KALAH: { label: "Kalah", cls: "lencana lencana-rose" },
  CATATAN: { label: "Catatan", cls: "lencana lencana-indigo" },
  TINDAK_LANJUT_DIJADWALKAN: { label: "Tindak lanjut", cls: "lencana lencana-amber" },
  TINDAK_LANJUT_STATUS: { label: "Tindak lanjut", cls: "lencana lencana-amber" },
  DIKONVERSI: { label: "Konversi", cls: "lencana lencana-cyan" },
  PENAWARAN_DIBUAT: { label: "Penawaran", cls: "lencana lencana-blue" },
  DIARSIPKAN: { label: "Arsip", cls: "lencana lencana-rose" },
  DIPULIHKAN: { label: "Arsip", cls: "lencana lencana-emerald" },
};

export const LABEL_BIDANG_LEAD = {
  nama: "Nama kontak",
  namaUsaha: "Perusahaan/usaha",
  telepon: "Telepon",
  whatsapp: "WhatsApp",
  email: "Email",
  instagram: "Instagram",
  website: "Situs web",
  industri: "Industri",
  lokasi: "Lokasi",
  sumber: "Sumber lead",
  picId: "PIC",
  nilaiEstimasi: "Perkiraan nilai",
  catatan: "Catatan",
  tag: "Tag",
  fieldTambahan: "Field tambahan",
} as const;
export type BidangLead = keyof typeof LABEL_BIDANG_LEAD;
const BIDANG_LEAD = Object.keys(LABEL_BIDANG_LEAD) as BidangLead[];

type LeadBanding = {
  nama: string;
  namaUsaha: string;
  telepon: string;
  whatsapp: string;
  email: string | null;
  instagram: string | null;
  website: string | null;
  industri: string | null;
  lokasi: string | null;
  sumber: string;
  picId: string | null;
  nilaiEstimasi: Desimal | number | string;
  catatan: string | null;
  tag: readonly string[];
  fieldTambahan: unknown;
};

export function bedaLead(lama: LeadBanding, baru: LeadBanding): BidangLead[] {
  const tk = (v: string | null) => (v == null || v.trim() === "" ? null : v);
  const himpunanTag = (t: readonly string[]) => [...new Set(t)].sort().join("\u0000");
  const himpunanField = (j: unknown) => pasanganFieldTambahan(j).map(([k, v]) => `${k}\u0001${v}`).sort().join("\u0000");
  return BIDANG_LEAD.filter((b) => {
    if (b === "nilaiEstimasi") return !D(lama.nilaiEstimasi).equals(D(baru.nilaiEstimasi));
    if (b === "tag") return himpunanTag(lama.tag) !== himpunanTag(baru.tag);
    if (b === "fieldTambahan") return himpunanField(lama.fieldTambahan) !== himpunanField(baru.fieldTambahan);
    return tk(lama[b]) !== tk(baru[b]);
  });
}

export async function catatAktivitasLead(
  klien: KlienDb,
  a: { leadId: string; jenis: JenisAktivitasLead; meta?: Prisma.InputJsonValue; isi?: string | null; pengguna: { id: string; nama: string } },
): Promise<void> {
  await klien.aktivitasLead.create({
    data: { leadId: a.leadId, jenis: a.jenis, meta: a.meta ?? {}, isi: a.isi ?? null, penggunaId: idTersimpan(a.pengguna), penggunaNama: a.pengguna.nama },
  });
}

const LABEL_STATUS_TINDAK_LANJUT_KECIL: Record<StatusTindakLanjut, string> = { MENUNGGU: "menunggu", SELESAI: "selesai", DIBATALKAN: "dibatalkan" };

export function teksAktivitas(a: { jenis: JenisAktivitasLead; meta: unknown; isi?: string | null }): string {
  const m = a.meta && typeof a.meta === "object" && !Array.isArray(a.meta) ? (a.meta as Record<string, unknown>) : {};
  const s = (k: string) => {
    const v = m[k];
    return typeof v === "string" && v !== "" ? v : typeof v === "number" ? String(v) : "?";
  };
  const alasan = typeof m.alasan === "string" && m.alasan.trim() ? m.alasan.trim() : null;
  const waktu = (k: string) => {
    const v = m[k];
    const d = typeof v === "string" || typeof v === "number" ? new Date(v) : null;
    return d && !Number.isNaN(d.getTime()) ? formatWaktu(d) : "?";
  };
  switch (a.jenis) {
    case "DIBUAT":
      return `Lead dibuat di tahap ${s("tahapNama")}`;
    case "DIUBAH": {
      const bidang = Array.isArray(m.bidang) ? m.bidang.map((b) => (typeof b === "string" && b in LABEL_BIDANG_LEAD ? LABEL_BIDANG_LEAD[b as BidangLead] : String(b))) : [];
      return `Lead diubah: ${bidang.length ? bidang.join(", ") : "?"}`;
    }
    case "TAHAP_DIUBAH":
      return `Tahap diubah: ${s("dariNama")} → ${s("keNama")}${alasan ? ` (alasan: ${alasan})` : ""}`;
    case "MENANG":
      return `Deal menang: ${s("dariNama")} → ${s("keNama")}${alasan ? ` (alasan: ${alasan})` : ""}`;
    case "KALAH":
      return `Deal kalah: ${s("dariNama")} → ${s("keNama")} (alasan: ${alasan ?? "?"})`;
    case "CATATAN":
      return a.isi?.trim() ? a.isi : "?";
    case "TINDAK_LANJUT_DIJADWALKAN":
      return `Tindak lanjut dijadwalkan: ${s("judul")}, jatuh tempo ${waktu("jatuhTempo")}`;
    case "TINDAK_LANJUT_STATUS": {
      const ke = typeof m.ke === "string" && m.ke in LABEL_STATUS_TINDAK_LANJUT_KECIL ? LABEL_STATUS_TINDAK_LANJUT_KECIL[m.ke as StatusTindakLanjut] : "?";
      return `Tindak lanjut "${s("judul")}" ditandai ${ke}`;
    }
    case "DIKONVERSI":
      return m.baru === false ? `Ditautkan ke pelanggan ${s("kode")} ${s("nama")}` : `Dijadikan pelanggan baru ${s("kode")} ${s("nama")}`;
    case "PENAWARAN_DIBUAT":
      return `Penawaran ${s("nomor")} dibuat`;
    case "DIARSIPKAN":
      return "Lead diarsipkan";
    case "DIPULIHKAN":
      return "Lead dipulihkan";
    default:
      return "?";
  }
}

export function tautanLeadNotifikasi(leadId: string): string | null {
  return `/crm/lead/${leadId}`;
}

export function tautanTindakLanjutNotifikasi(leadId: string | null): string | null {
  return leadId ? tautanLeadNotifikasi(leadId) : "/crm/tindak-lanjut";
}

export async function beritahu(
  tx: KlienDb,
  pengguna: { id: string },
  n: { penerima: readonly (string | null | undefined)[]; judul: string; isi?: string | null; tautan?: string | null; jenis: JenisNotifikasi; perusahaanId: string | null },
): Promise<number> {
  return kirimNotifikasi(tx, { penggunaIds: n.penerima, judul: n.judul, isi: n.isi, tautan: n.tautan, jenis: n.jenis, perusahaanId: n.perusahaanId, kecuali: pengguna.id });
}

export async function catatLogCrm(
  tx: KlienDb,
  pengguna: { id: string; nama: string },
  l: { aksi: string; jenis: string; nomor: string; keterangan?: string | null; entitasId?: string | null; meta?: Prisma.InputJsonValue; perusahaanId?: string | null },
): Promise<void> {
  await catatAktivitas(tx, pengguna, { ...l, modul: "crm" });
}
