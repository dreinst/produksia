import { db } from "@/lib/db";
import type { Prisma } from "@/prisma-klien/client";
import { hitungHakPengguna, punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { kirimNotifikasi } from "@/lib/notifikasi";
import { formatTanggal, tanggalIso } from "@/lib/waktu";
import { pengingatTarget } from "@/lib/pengingatTarget";

const ID_SKRIP_UJI = "skrip-uji";
export const JEDA_PENGINGAT_MS = 60_000;
export const BATAS_PENGINGAT = 50;
export const AWALAN_KUNCI_FAKTUR = "jatuh-tempo:faktur:";

type OpsiPengingat = { paksa?: boolean; sekarang?: Date };

const terakhirPengingat = new Map<string, number>();
const terakhirTindakLanjut = new Map<string, number>();

function lewatPembatas(peta: Map<string, number>, penggunaId: string, paksa: boolean): boolean {
  const kini = Date.now();
  const lalu = peta.get(penggunaId);
  if (!paksa && lalu !== undefined && kini - lalu < JEDA_PENGINGAT_MS) return false;
  peta.set(penggunaId, kini);
  return true;
}

async function pengingatFaktur(pengguna: PenggunaSesi, sekarang: Date): Promise<number> {
  if (!punyaHak(pengguna, "faktur.lihat")) return 0;
  const batasAtas = new Date(sekarang.getTime() + 86_400_000);
  const calon = await db.$queryRaw<{ id: string }[]>`
    SELECT f."id" FROM "FakturPenjualan" f
    WHERE f."diajukanOlehId" = ${pengguna.id}
      AND f."statusPersetujuan" = 'DISETUJUI'
      AND f."status" NOT IN ('LUNAS', 'DIBATALKAN')
      AND f."jatuhTempo" <= ${batasAtas}
      AND NOT EXISTS (SELECT 1 FROM "Notifikasi" n WHERE n."penggunaId" = ${pengguna.id} AND n."kunci" = ${AWALAN_KUNCI_FAKTUR} || f."id")
    ORDER BY f."jatuhTempo" ASC, f."id" ASC
    LIMIT ${BATAS_PENGINGAT}`;
  if (calon.length === 0) return 0;
  const daftar = await db.fakturPenjualan.findMany({
    where: { id: { in: calon.map((c) => c.id) } },
    select: { id: true, nomor: true, jatuhTempo: true, perusahaanId: true, pelanggan: { select: { nama: true } } },
    orderBy: [{ jatuhTempo: "asc" }, { id: "asc" }],
  });
  const hariIni = tanggalIso(sekarang);
  let jumlah = 0;
  for (const f of daftar) {
    if (!f.jatuhTempo || tanggalIso(f.jatuhTempo) > hariIni) continue;
    jumlah += await kirimNotifikasi(db, {
      penggunaIds: [pengguna.id],
      judul: "Faktur jatuh tempo",
      isi: `${f.nomor} · ${f.pelanggan.nama} · jatuh tempo ${formatTanggal(f.jatuhTempo)}`,
      tautan: "/penjualan/faktur",
      jenis: "JATUH_TEMPO",
      perusahaanId: f.perusahaanId,
      kunci: `${AWALAN_KUNCI_FAKTUR}${f.id}`,
    });
  }
  return jumlah;
}

async function penerimaBolehLihatLead(penggunaId: string): Promise<boolean> {
  const p = await db.pengguna.findUnique({ where: { id: penggunaId }, select: { aktif: true, peran: true, peranTambahan: true } });
  if (!p?.aktif) return false;
  const penyesuaian = await db.hakAksesPeran.findMany({ where: { peran: { in: [p.peran, ...p.peranTambahan] } }, select: { peran: true, hak: true, boleh: true } });
  return hitungHakPengguna(p.peran, p.peranTambahan, penyesuaian).includes("lead.lihat");
}

export async function periksaPengingatTindakLanjut(penggunaId: string | null | undefined, sekarang = new Date(), opsi: { paksa?: boolean } = {}): Promise<number> {
  if (!penggunaId || penggunaId === ID_SKRIP_UJI) return 0;
  if (!lewatPembatas(terakhirTindakLanjut, penggunaId, !!opsi.paksa)) return 0;
  if (!(await penerimaBolehLihatLead(penggunaId))) return 0;
  const syarat = {
    ditugaskanKeId: penggunaId,
    status: "MENUNGGU",
    diingatkanPada: null,
    jatuhTempo: { lte: sekarang },
    OR: [{ leadId: null }, { lead: { dihapusPada: null } }],
  } satisfies Prisma.TindakLanjutWhereInput;
  const daftar = await db.tindakLanjut.findMany({
    where: syarat,
    select: { id: true, judul: true, perusahaanId: true, leadId: true, lead: { select: { nama: true } } },
    orderBy: [{ jatuhTempo: "asc" }, { id: "asc" }],
    take: BATAS_PENGINGAT,
  });
  let jumlah = 0;
  for (const t of daftar) {
    jumlah += await db.$transaction(async (tx) => {
      const klaim = await tx.tindakLanjut.updateMany({ where: { id: t.id, ...syarat }, data: { diingatkanPada: sekarang } });
      if (klaim.count !== 1) return 0;
      return kirimNotifikasi(tx, {
        penggunaIds: [penggunaId],
        judul: "Tindak lanjut jatuh tempo",
        isi: t.lead ? `${t.judul} · ${t.lead.nama}` : t.judul,
        tautan: t.leadId ? `/crm/lead/${t.leadId}` : "/crm/tindak-lanjut",
        jenis: "TINDAK_LANJUT",
        perusahaanId: t.perusahaanId,
      });
    });
  }
  return jumlah;
}

export async function periksaPengingat(pengguna: PenggunaSesi, opsi: OpsiPengingat = {}): Promise<number> {
  if (!pengguna.id || pengguna.id === ID_SKRIP_UJI) return 0;
  const paksa = !!opsi.paksa;
  if (!lewatPembatas(terakhirPengingat, pengguna.id, paksa)) return 0;
  const sekarang = opsi.sekarang ?? new Date();
  let jumlah = 0;
  try {
    jumlah += await pengingatTarget(pengguna, sekarang);
  } catch (galat) {
    console.error("[pengingat-target]", galat);
  }
  try {
    jumlah += await pengingatFaktur(pengguna, sekarang);
  } catch (galat) {
    console.error("[pengingat]", galat);
  }
  if (punyaHak(pengguna, "lead.lihat")) {
    try {
      jumlah += await periksaPengingatTindakLanjut(pengguna.id, sekarang, { paksa });
    } catch (galat) {
      console.error("[pengingat]", galat);
    }
  }
  return jumlah;
}
