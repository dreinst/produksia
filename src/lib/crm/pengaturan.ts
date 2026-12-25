import { Prisma, type PrismaClient } from "@/prisma-klien/client";
import type { JenisTahapLead, StatusTindakLanjut } from "@/prisma-klien/enums";
import { hitungHakPengguna, type PenggunaSesi } from "@/lib/hakAkses";
import { penggunaDenganHak, type PenerimaHak } from "@/lib/notifikasi";
import { panjang, rapikanSpasi, kunciNama, type IsianLead } from "@/lib/crm/isian";

export type KlienDb = PrismaClient | Prisma.TransactionClient;

export const LABEL_JENIS_TAHAP: Record<JenisTahapLead, string> = { BERJALAN: "Berjalan", MENANG: "Menang", KALAH: "Kalah" };

const ID_SKRIP_UJI = "skrip-uji";
export const idTersimpan = (pengguna: { id: string }) => (pengguna.id === ID_SKRIP_UJI ? null : pengguna.id);

export const TAHAP_BAWAAN: readonly { nama: string; jenis: JenisTahapLead }[] = [
  { nama: "Lead Baru", jenis: "BERJALAN" },
  { nama: "Terkualifikasi", jenis: "BERJALAN" },
  { nama: "Dihubungi", jenis: "BERJALAN" },
  { nama: "Pertemuan", jenis: "BERJALAN" },
  { nama: "Proposal", jenis: "BERJALAN" },
  { nama: "Negosiasi", jenis: "BERJALAN" },
  { nama: "Closing", jenis: "BERJALAN" },
  { nama: "Menang", jenis: "MENANG" },
  { nama: "Kalah", jenis: "KALAH" },
];

export const SUMBER_BAWAAN: readonly string[] = ["Instagram", "Website", "Referensi", "WhatsApp", "Meta Ads", "Event", "Lainnya"];

export const MAKS_TAHAP = 20;
export const MAKS_SUMBER = 50;

export const STATUS_TINDAK_LANJUT: readonly StatusTindakLanjut[] = ["MENUNGGU", "SELESAI", "DIBATALKAN"];
export const JENIS_TAHAP: readonly JenisTahapLead[] = ["BERJALAN", "MENANG", "KALAH"];

export async function daftarPenggunaCrm(klien: KlienDb): Promise<PenerimaHak[]> {
  return penggunaDenganHak(klien, "lead.lihat");
}

export async function pastikanPenggunaCrm(klien: KlienDb, id: string, label: string): Promise<{ id: string; nama: string }> {
  const p = await klien.pengguna.findUnique({ where: { id }, select: { id: true, nama: true, aktif: true, peran: true, peranTambahan: true } });
  if (!p || !p.aktif) throw new Error(`${label} tidak ditemukan atau sudah nonaktif`);
  const penyesuaian = await klien.hakAksesPeran.findMany({ where: { peran: { in: [p.peran, ...p.peranTambahan] } }, select: { peran: true, hak: true, boleh: true } });
  if (!hitungHakPengguna(p.peran, p.peranTambahan, penyesuaian).includes("lead.lihat")) throw new Error(`${label} ${p.nama} belum punya hak melihat lead`);
  return { id: p.id, nama: p.nama };
}

async function penggunaBawaan(klien: KlienDb, pengguna: PenggunaSesi): Promise<string | null> {
  const id = idTersimpan(pengguna);
  if (!id) return null;
  try {
    return (await pastikanPenggunaCrm(klien, id, "Pengguna")).id;
  } catch {
    return null;
  }
}

export async function pastikanBawaanCrm(klien: KlienDb, perusahaanId: string): Promise<void> {
  const [tahap, sumber] = await Promise.all([klien.tahapLead.count({ where: { perusahaanId } }), klien.sumberLead.count({ where: { perusahaanId } })]);
  if (tahap === 0) {
    await klien.tahapLead.createMany({ data: TAHAP_BAWAAN.map((t, i) => ({ perusahaanId, nama: t.nama, jenis: t.jenis, urutan: i + 1 })), skipDuplicates: true });
  }
  if (sumber === 0) {
    await klien.sumberLead.createMany({ data: SUMBER_BAWAAN.map((nama, i) => ({ perusahaanId, nama, urutan: i + 1 })), skipDuplicates: true });
  }
}

export async function kunciPengaturanCrm(tx: KlienDb, perusahaanId: string, eksklusif: boolean): Promise<void> {
  if (eksklusif) await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('crm-pengaturan'), hashtext(${perusahaanId}))`;
  else await tx.$executeRaw`SELECT pg_advisory_xact_lock_shared(hashtext('crm-pengaturan'), hashtext(${perusahaanId}))`;
}

export async function rapikanUrutanTahap(tx: KlienDb, perusahaanId: string): Promise<void> {
  const daftar = await tx.tahapLead.findMany({ where: { perusahaanId }, orderBy: [{ urutan: "asc" }, { dibuatPada: "asc" }, { id: "asc" }], select: { id: true, urutan: true } });
  for (const [i, t] of daftar.entries()) {
    if (t.urutan !== i + 1) await tx.tahapLead.update({ where: { id: t.id }, data: { urutan: i + 1 } });
  }
}

export async function periksaInvarianTahap(tx: KlienDb, perusahaanId: string): Promise<void> {
  const daftar = await tx.tahapLead.findMany({ where: { perusahaanId }, orderBy: [{ urutan: "asc" }, { id: "asc" }], select: { nama: true, jenis: true, urutan: true } });
  if (daftar.length > MAKS_TAHAP) throw new Error(`Pipeline maksimal ${MAKS_TAHAP} tahap`);
  if (!daftar.some((t) => t.jenis === "MENANG") || !daftar.some((t) => t.jenis === "KALAH")) throw new Error("Pipeline wajib punya minimal satu tahap Menang dan satu tahap Kalah");
  if (daftar[0].jenis !== "BERJALAN") throw new Error("Tahap pertama harus berjenis Berjalan karena menjadi tahap awal lead baru");
  const terlihat = new Set<string>();
  for (const t of daftar) {
    const k = kunciNama(t.nama);
    if (terlihat.has(k)) throw new Error(`Nama tahap "${t.nama}" sudah dipakai`);
    terlihat.add(k);
  }
  if (daftar.some((t, i) => t.urutan !== i + 1)) throw new Error("Urutan tahap tidak rapat. Muat ulang halaman lalu coba lagi");
}

export function bacaNamaPengaturan(v: FormDataEntryValue | null, apa: "tahap" | "sumber"): string {
  const s = rapikanSpasi(typeof v === "string" ? v : "");
  if (!s) throw new Error(`Nama ${apa} wajib diisi`);
  if (panjang(s) > 60) throw new Error(`Nama ${apa} maksimal 60 karakter`);
  return s;
}

export function bacaJenisTahap(v: FormDataEntryValue | null): JenisTahapLead {
  const s = typeof v === "string" ? v.trim() : "";
  if (!(JENIS_TAHAP as readonly string[]).includes(s)) throw new Error("Jenis tahap tidak dikenal");
  return s as JenisTahapLead;
}

export type RujukanLead = { sumber: string; picId: string | null; tahap: { id: string; nama: string; jenis: JenisTahapLead } | null };

export async function validasiRujukanLead(
  klien: KlienDb,
  isian: IsianLead,
  o: { perusahaanId: string; leadLama?: { sumber: string; picId: string | null } | null; pengguna: PenggunaSesi },
): Promise<RujukanLead> {
  let sumber: string;
  if (o.leadLama && isian.sumber === o.leadLama.sumber) sumber = o.leadLama.sumber;
  else {
    const daftar = await klien.sumberLead.findMany({ where: { perusahaanId: o.perusahaanId }, select: { nama: true } });
    const cocok = daftar.find((x) => kunciNama(x.nama) === kunciNama(isian.sumber));
    if (!cocok) throw new Error(`Sumber lead "${isian.sumber}" tidak ada di daftar sumber perusahaan ini`);
    sumber = cocok.nama;
  }
  let picId: string | null;
  if (isian.picId === "-") picId = null;
  else if (isian.picId === "") picId = o.leadLama ? o.leadLama.picId : await penggunaBawaan(klien, o.pengguna);
  else picId = (await pastikanPenggunaCrm(klien, isian.picId, "PIC")).id;
  let tahap: RujukanLead["tahap"] = null;
  if (!o.leadLama) {
    const t = isian.tahapId
      ? await klien.tahapLead.findFirst({ where: { id: isian.tahapId, perusahaanId: o.perusahaanId }, select: { id: true, nama: true, jenis: true } })
      : await klien.tahapLead.findFirst({ where: { perusahaanId: o.perusahaanId }, orderBy: [{ urutan: "asc" }, { id: "asc" }], select: { id: true, nama: true, jenis: true } });
    if (!t) throw new Error("Tahap tidak ditemukan di pipeline perusahaan ini");
    if (t.jenis !== "BERJALAN") throw new Error("Lead baru hanya boleh di tahap berjenis Berjalan");
    tahap = t;
  }
  return { sumber, picId, tahap };
}
