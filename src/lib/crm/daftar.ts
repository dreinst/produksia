import { Prisma } from "@/prisma-klien/client";
import type { JenisTahapLead } from "@/prisma-klien/enums";
import { loloskanWildcard, normalkanKataCari } from "@/lib/daftar";
import { JENIS_TAHAP, type KlienDb } from "@/lib/crm/pengaturan";
import { rapikanSpasi } from "@/lib/crm/isian";

export type FilterLead = {
  q?: string | null;
  tahap?: string | null;
  status?: string | null;
  sumber?: string | null;
  pic?: string | null;
  tag?: string | null;
  arsip?: boolean;
};

export function whereLead(f: FilterLead, o: { perusahaanId: string | null; penggunaId: string | null }): Prisma.LeadWhereInput {
  const dan: Prisma.LeadWhereInput[] = [{ dihapusPada: f.arsip ? { not: null } : null }];
  if (o.perusahaanId) dan.push({ perusahaanId: o.perusahaanId });
  const q = f.q?.trim();
  if (q) {
    const ci = { contains: q, mode: "insensitive" as const };
    dan.push({ OR: [{ nama: ci }, { namaUsaha: ci }, { email: ci }, { telepon: ci }, { whatsapp: ci }, { tag: { has: q.toLocaleLowerCase("id-ID") } }] });
  }
  if (f.tahap) dan.push({ tahapId: f.tahap });
  if (f.status && (JENIS_TAHAP as readonly string[]).includes(f.status)) dan.push({ tahap: { jenis: f.status as JenisTahapLead } });
  if (f.sumber) dan.push({ sumber: f.sumber });
  if (f.pic === "tanpa") dan.push({ picId: null });
  else if (f.pic === "saya") dan.push({ picId: o.penggunaId ?? "__tanpa-pengguna" });
  else if (f.pic) dan.push({ picId: f.pic });
  const tag = f.tag?.trim();
  if (tag) dan.push({ tag: { has: rapikanSpasi(tag).toLocaleLowerCase("id-ID") } });
  return { AND: dan };
}

export const URUTAN_LEAD = {
  terbaru: [{ dibuatPada: "desc" }, { id: "desc" }],
  terlama: [{ dibuatPada: "asc" }, { id: "asc" }],
  nilai: [{ nilaiEstimasi: "desc" }, { dibuatPada: "desc" }, { id: "desc" }],
  nama: [{ nama: "asc" }, { dibuatPada: "desc" }, { id: "desc" }],
} as const satisfies Record<string, Prisma.LeadOrderByWithRelationInput[]>;
export type UrutanLead = keyof typeof URUTAN_LEAD;
export function urutanLead(nilai: string | null | undefined): Prisma.LeadOrderByWithRelationInput[] {
  return [...URUTAN_LEAD[nilai && Object.prototype.hasOwnProperty.call(URUTAN_LEAD, nilai) ? (nilai as UrutanLead) : "terbaru"]];
}

export type HasilCariLead = { id: string; nama: string; namaUsaha: string; perusahaanId: string; tahap: { nama: string; jenis: JenisTahapLead } };

export async function cariLead(klien: KlienDb, q: string, perusahaanId: string | null = null): Promise<HasilCariLead[]> {
  const term = normalkanKataCari(q);
  if (term.length < 2) return [];
  const ci = { contains: loloskanWildcard(term), mode: "insensitive" as const };
  return klien.lead.findMany({
    where: { dihapusPada: null, ...(perusahaanId ? { perusahaanId } : {}), OR: [{ nama: ci }, { namaUsaha: ci }, { email: ci }, { telepon: ci }, { whatsapp: ci }] },
    select: { id: true, nama: true, namaUsaha: true, perusahaanId: true, tahap: { select: { nama: true, jenis: true } } },
    orderBy: [{ dibuatPada: "desc" }, { id: "desc" }],
    take: 10,
  });
}

export function tautanLeadTahap(tahapId: string, saringan: { q?: string; sumber?: string; pic?: string }): string {
  const u = new URLSearchParams({ tahap: tahapId });
  for (const k of ["q", "sumber", "pic"] as const) {
    const v = saringan[k];
    if (v) u.set(k, v);
  }
  return `/crm/lead?${u}`;
}
