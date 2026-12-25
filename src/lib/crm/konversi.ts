import { Prisma } from "@/prisma-klien/client";
import { tanggalIso } from "@/lib/waktu";
import type { KlienDb } from "@/lib/crm/pengaturan";

export async function kunciLeadAktif(tx: KlienDb, leadId: string) {
  await tx.$queryRaw`SELECT 1 FROM "Lead" WHERE "id" = ${leadId} FOR SHARE`;
  const lead = await tx.lead.findUnique({ where: { id: leadId }, select: { id: true, nama: true, namaUsaha: true, perusahaanId: true, picId: true, dihapusPada: true, pelangganId: true } });
  if (!lead) throw new Error("Lead tidak ditemukan");
  if (lead.dihapusPada) throw new Error("Lead sudah diarsipkan; pulihkan dulu");
  return lead;
}

export async function pastikanLeadUntukPenawaran(klien: KlienDb, leadId: string, perusahaanId: string | null) {
  await klien.$queryRaw`SELECT 1 FROM "Lead" WHERE "id" = ${leadId} FOR SHARE`;
  const lead = await klien.lead.findUnique({ where: { id: leadId }, select: { id: true, nama: true, perusahaanId: true, pelangganId: true, dihapusPada: true, perusahaan: { select: { nama: true } } } });
  if (!lead || lead.dihapusPada) throw new Error("Lead tidak ditemukan atau sudah diarsipkan");
  if (perusahaanId && lead.perusahaanId !== perusahaanId) throw new Error(`Lead milik ${lead.perusahaan.nama}; penawaran harus atas nama perusahaan yang sama`);
  return lead;
}

export function halanganPenawaranLead(perusahaanLead: { id: string; nama: string; aktif: boolean }, perusahaanFormulirId: string | null): string | null {
  if (!perusahaanLead.aktif) return `Perusahaan ${perusahaanLead.nama} sudah diarsipkan, jadi penawaran dari lead ini tidak bisa dibuat`;
  if (perusahaanFormulirId && perusahaanFormulirId !== perusahaanLead.id) return `Ganti perusahaan aktif ke ${perusahaanLead.nama} untuk membuat penawaran`;
  return null;
}

export async function rutePenawaranLead(klien: KlienDb, leadId: string, perusahaanFormulirId: string | null): Promise<string | null> {
  const lead = await klien.lead.findUnique({ where: { id: leadId }, select: { perusahaan: { select: { id: true, nama: true, aktif: true } } } });
  if (!lead || halanganPenawaranLead(lead.perusahaan, perusahaanFormulirId)) return null;
  return `/penjualan/penawaran/baru?leadId=${encodeURIComponent(leadId)}`;
}

export const POLA_KODE_PELANGGAN_MANUAL = /^\S{1,30}$/;
export const POLA_KODE_PELANGGAN_OTOMATIS = /^PLG-\d{4}-\d+$/;
export const PESAN_KODE_POLA_OTOMATIS = "Kode berpola PLG-tahun-nomor dipakai penomoran otomatis. Kosongkan kode untuk memakai nomor otomatis, atau pakai kode lain";
export const MAKS_NOMOR_PELANGGAN_OTOMATIS = 999_999_999;

export async function kodePelangganBerikutnya(tx: KlienDb, sekarang: Date = new Date()): Promise<string> {
  const awalan = `PLG-${tanggalIso(sekarang).slice(0, 4)}-`;
  const mulai = awalan.length + 1;
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('nomor-dokumen:PLG'))`;
  const [baris] = await tx.$queryRaw<{ maks: number | null }[]>`
    SELECT MAX(CAST(substring("kode" FROM ${mulai}::int) AS INTEGER)) AS "maks"
    FROM "Pelanggan" WHERE "kode" LIKE ${`${awalan}%`} AND substring("kode" FROM ${mulai}::int) ~ '^[0-9]{1,9}$'`;
  const maks = baris?.maks ?? 0;
  if (maks >= MAKS_NOMOR_PELANGGAN_OTOMATIS) {
    throw new Error(`Nomor kode pelanggan otomatis ${awalan} sudah habis karena ada pelanggan berkode ${awalan}${maks}. Isi kode pelanggan lain secara manual, atau ganti kode pelanggan itu di Data Induk`);
  }
  return `${awalan}${String(maks + 1).padStart(4, "0")}`;
}

export function angkaTelepon(t: string | null | undefined): string {
  return (t ?? "").replace(/\D/g, "").replace(/^62/, "0");
}

export type PelangganMirip = { id: string; kode: string; nama: string };

export async function cariPelangganMirip(
  klien: KlienDb,
  lead: { namaUsaha: string; telepon: string | null; whatsapp: string | null; email: string | null },
): Promise<PelangganMirip[]> {
  const nama = lead.namaUsaha.trim().replace(/\s+/g, " ").toLowerCase();
  const angka = [angkaTelepon(lead.telepon), angkaTelepon(lead.whatsapp)].filter((x) => x.length >= 7);
  const email = lead.email?.trim().toLowerCase() || null;
  const syaratTelepon = angka.length
    ? Prisma.sql`OR regexp_replace(regexp_replace(coalesce("telepon", ''), '\\D', '', 'g'), '^62', '0') IN (${Prisma.join(angka)})`
    : Prisma.empty;
  const syaratEmail = email ? Prisma.sql`OR lower(btrim(coalesce("email", ''))) = ${email}` : Prisma.empty;
  return klien.$queryRaw<PelangganMirip[]>`
    SELECT "id", "kode", "nama" FROM "Pelanggan"
    WHERE lower(regexp_replace(btrim("nama"), '\\s+', ' ', 'g')) = ${nama} ${syaratTelepon} ${syaratEmail}
    ORDER BY "kode" ASC
    LIMIT 5`;
}
