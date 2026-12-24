import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import { db } from "@/lib/db";
import type { JenisAkun } from "@/prisma-klien/enums";
import { BAGAN_AKUN_STANDAR, PEMETAAN_STANDAR, type AkunStandar } from "@/lib/baganAkunStandar";

type Klien = PrismaClient | Prisma.TransactionClient;

export type AkunStandarBerbeda = { kode: string; nama: string; jenis: JenisAkun; kelompok: boolean; namaStandar: string; jenisStandar: JenisAkun; kelompokStandar: boolean };

export type HasilTerapkanBagan = {
  dibuat: number;
  sudahAda: number;
  pemetaanDibuat: boolean;
  berbeda: AkunStandarBerbeda[];
  idDibuat: string[];
};

export function bedaDenganStandar(ada: { kode: string; nama: string; jenis: JenisAkun; kelompok: boolean }, standar: AkunStandar): AkunStandarBerbeda | null {
  const kelompokStandar = standar.kelompok ?? false;
  if (ada.jenis === standar.jenis && ada.kelompok === kelompokStandar) return null;
  return { kode: ada.kode, nama: ada.nama, jenis: ada.jenis, kelompok: ada.kelompok, namaStandar: standar.nama, jenisStandar: standar.jenis, kelompokStandar };
}

export async function terapkanBaganAkunStandar(klien: Klien = db): Promise<HasilTerapkanBagan> {
  const hasil: HasilTerapkanBagan = { dibuat: 0, sudahAda: 0, pemetaanDibuat: false, berbeda: [], idDibuat: [] };
  const idByKode = new Map<string, string>();

  for (const a of BAGAN_AKUN_STANDAR) {
    const indukId = a.induk ? idByKode.get(a.induk) : undefined;
    const ada = await klien.akun.findUnique({ where: { kode: a.kode } });
    if (ada) {
      idByKode.set(a.kode, ada.id);
      hasil.sudahAda++;
      const beda = bedaDenganStandar(ada, a);
      if (beda) hasil.berbeda.push(beda);
      if (!ada.indukId && indukId) await klien.akun.update({ where: { id: ada.id }, data: { indukId } });
      continue;
    }
    const baru = await klien.akun.create({
      data: {
        kode: a.kode,
        nama: a.nama,
        jenis: a.jenis,
        indukId,
        kelompok: a.kelompok ?? false,
        kasBank: a.kasBank ?? false,
        keterangan: a.keterangan,
      },
    });
    idByKode.set(a.kode, baru.id);
    hasil.dibuat++;
    hasil.idDibuat.push(baru.id);
  }

  if (!(await klien.pemetaanAkun.findUnique({ where: { id: "default" } }))) {
    const id = (kode: string) => {
      const v = idByKode.get(kode);
      if (!v) throw new Error(`Akun standar ${kode} tidak ditemukan`);
      return v;
    };
    await klien.pemetaanAkun.create({
      data: {
        id: "default",
        piutangUsahaId: id(PEMETAAN_STANDAR.piutangUsaha),
        persediaanId: id(PEMETAAN_STANDAR.persediaan),
        hppId: id(PEMETAAN_STANDAR.hpp),
        pendapatanPenjualanId: id(PEMETAAN_STANDAR.pendapatanPenjualan),
        utangUsahaId: id(PEMETAAN_STANDAR.utangUsaha),
        bebanJasaId: id(PEMETAAN_STANDAR.bebanJasa),
        barangBelumDitagihId: id(PEMETAAN_STANDAR.barangBelumDitagih),
        selisihPersediaanId: id(PEMETAAN_STANDAR.selisihPersediaan),
        barangTerkirimId: id(PEMETAAN_STANDAR.barangTerkirim),
        uangMukaPelangganId: id(PEMETAAN_STANDAR.uangMukaPelanggan),
        labaDitahanId: id(PEMETAAN_STANDAR.labaDitahan),
        diskonPenjualanId: id(PEMETAAN_STANDAR.diskonPenjualan),
        pendapatanLainId: id(PEMETAAN_STANDAR.pendapatanLain),
      },
    });
    hasil.pemetaanDibuat = true;
  } else {
    const lama = (await klien.pemetaanAkun.findUniqueOrThrow({ where: { id: "default" } })) as unknown as Record<string, unknown>;
    const isi: Record<string, string> = {};
    for (const [peran, kode] of Object.entries(PEMETAAN_STANDAR)) {
      const kolom = `${peran}Id`;
      const akunId = idByKode.get(kode);
      if (!lama[kolom] && akunId) isi[kolom] = akunId;
    }
    if (Object.keys(isi).length > 0) await klien.pemetaanAkun.update({ where: { id: "default" }, data: isi });
  }
  return hasil;
}

export async function pastikanAkunRinci(klien: Klien, daftarAkunId: string[]): Promise<void> {
  const unik = [...new Set(daftarAkunId.filter(Boolean))];
  if (unik.length === 0) return;
  const kelompok = await klien.akun.findMany({ where: { id: { in: unik }, kelompok: true }, select: { kode: true, nama: true } });
  if (kelompok.length > 0) {
    const daftar = kelompok.map((a) => `${a.kode} ${a.nama}`).join(", ");
    throw new Error(`Akun kelompok tidak bisa dijurnal: ${daftar}. Pilih akun rinci di bawahnya.`);
  }
}

export async function pastikanAkunMilik(klien: Klien, akunIds: string[], perusahaanId: string): Promise<void> {
  const unik = [...new Set(akunIds.filter(Boolean))];
  if (unik.length === 0) return;
  const lain = await klien.akun.findFirst({
    where: { id: { in: unik }, perusahaanId: { not: null }, NOT: { perusahaanId } },
    select: { kode: true, nama: true, perusahaanId: true },
    orderBy: { kode: "asc" },
  });
  if (!lain) return;
  const nama = new Map((await klien.perusahaan.findMany({ where: { id: { in: [lain.perusahaanId!, perusahaanId] } }, select: { id: true, nama: true } })).map((p) => [p.id, p.nama]));
  throw new Error(`Akun ${lain.kode} ${lain.nama} milik ${nama.get(lain.perusahaanId!) ?? lain.perusahaanId}, tidak bisa dipakai di pembukuan ${nama.get(perusahaanId) ?? perusahaanId}`);
}

export async function daftarAkunKasBank(klien: Klien = db, perusahaanId?: string | null) {
  const milik = perusahaanId ? { OR: [{ perusahaanId }, { perusahaanId: null }] } : {};
  const ditandai = await klien.akun.findMany({ where: { kasBank: true, kelompok: false, ...milik }, orderBy: { kode: "asc" } });
  if (ditandai.length > 0) return ditandai;
  if (perusahaanId && (await klien.akun.count({ where: { kasBank: true, kelompok: false } })) > 0) return ditandai;
  return klien.akun.findMany({ where: { jenis: "ASET", kelompok: false, ...milik }, orderBy: { kode: "asc" } });
}

export async function pastikanAkunKasBank(klien: Klien, akunId: string, perusahaanId: string): Promise<void> {
  await pastikanAkunRinci(klien, [akunId]);
  await pastikanAkunMilik(klien, [akunId], perusahaanId);
  if ((await daftarAkunKasBank(klien, perusahaanId)).some((a) => a.id === akunId)) return;
  const akun = await klien.akun.findUnique({ where: { id: akunId }, select: { kode: true, nama: true } });
  throw new Error(akun ? `Akun ${akun.kode} ${akun.nama} bukan akun kas atau bank. Pilih akun kas/bank dari daftar` : "Akun kas/bank tidak ditemukan");
}

export async function akunPemetaanTambahan(klien: Klien, kunci: string) {
  const p = await klien.pemetaanAkunTambahan.findUnique({ where: { kunci }, include: { akun: true } });
  return p?.akun ?? null;
}
