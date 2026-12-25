import type { Prisma, TagBerkas } from "@/prisma-klien/client";
import { peranEfektif, punyaHak, type Hak, type PenggunaSesi } from "@/lib/hakAkses";
import type { KlienDb, RuangTersembunyi } from "@/lib/log";
import { idPerusahaanTerakses } from "@/lib/perusahaan";
import { JENIS_LAMPIRAN, DAFTAR_JENIS, jenisLampiran, type JenisLampiran, type JenisEntitas } from "@/lib/lampiran/jenis";

export const PESAN_BERKAS_TIDAK_ADA = "Berkas tidak ditemukan";

export const idTersimpan = (pengguna: { id: string }) => (pengguna.id === "skrip-uji" ? null : pengguna.id);

export type AksiBerkas = "lihat" | "unduh" | "unggah" | "ubah" | "hapus" | "bagikan";
const HAK_BERKAS: Record<AksiBerkas, Hak> = {
  lihat: "berkas.lihat",
  unduh: "berkas.lihat",
  unggah: "berkas.buat",
  ubah: "berkas.ubah",
  hapus: "berkas.hapus",
  bagikan: "berkas.bagikan",
};

export function bolehAksesBerkas(pengguna: PenggunaSesi, berkas: { jenisEntitas: string | null }, aksi: AksiBerkas): boolean {
  const j = jenisLampiran(berkas.jenisEntitas);
  if (berkas.jenisEntitas && !j) return punyaHak(pengguna, "berkas.akses-penuh");
  if (j && !punyaHak(pengguna, j.hakLihat)) return false;
  if (punyaHak(pengguna, HAK_BERKAS[aksi])) return true;
  if (aksi === "bagikan" || !j) return false;
  if (aksi === "lihat" || aksi === "unduh") return true;
  const daftar = aksi === "unggah" ? j.hakUnggah : aksi === "ubah" ? j.hakUbah : j.hakHapus;
  return daftar.some((h) => punyaHak(pengguna, h));
}

export function jenisLampiranTanpaHakLihat(pengguna: PenggunaSesi): JenisEntitas[] {
  return DAFTAR_JENIS.filter((k) => !punyaHak(pengguna, JENIS_LAMPIRAN[k].hakLihat));
}

export async function ruangTersembunyi(klien: KlienDb, pengguna: PenggunaSesi): Promise<RuangTersembunyi> {
  const perusahaan = (await idPerusahaanTerakses(pengguna)) ?? undefined;
  if (punyaHak(pengguna, "berkas.akses-penuh")) return perusahaan ? { folder: [], proyek: [], perusahaan } : null;
  const peran = peranEfektif(pengguna);
  const id = idTersimpan(pengguna);
  const [folder, proyek] = await Promise.all([
    klien.folderBerkas.findMany({ where: { terbatas: true }, select: { kode: true, peranBoleh: true } }),
    klien.aksesBerkasProyek.findMany({ select: { proyekId: true, peranBoleh: true, pengguna: { where: { penggunaId: id ?? "" }, select: { penggunaId: true } } } }),
  ]);
  return {
    folder: folder.filter((f) => !f.peranBoleh.some((p) => peran.includes(p))).map((f) => f.kode),
    proyek: proyek.filter((a) => !a.peranBoleh.some((p) => peran.includes(p)) && a.pengguna.length === 0).map((a) => a.proyekId),
    ...(perusahaan ? { perusahaan } : {}),
  };
}

export function berkasTersembunyi(b: { folderKode: string; jenisEntitas: string | null; proyekId: string | null; perusahaanId?: string | null }, ruang: RuangTersembunyi): boolean {
  if (!ruang) return false;
  const kunci = jenisLampiran(b.jenisEntitas)?.folderKunci;
  if (ruang.perusahaan && b.perusahaanId && !ruang.perusahaan.includes(b.perusahaanId)) return true;
  return ruang.folder.includes(b.folderKode) || (!!kunci && ruang.folder.includes(kunci)) || (!!b.proyekId && ruang.proyek.includes(b.proyekId));
}

export const SLOT_KOP_TANDA_TANGAN = ["TANDA_TANGAN", "STEMPEL"] as const;
export const slotTandaTangan = (jenis: string): boolean => (SLOT_KOP_TANDA_TANGAN as readonly string[]).includes(jenis);

export function syaratBerkasTerlihat(pengguna: PenggunaSesi, ruang: RuangTersembunyi, opsi: { sampah?: boolean } = {}): Prisma.BerkasWhereInput {
  const jenisBoleh = DAFTAR_JENIS.filter((k) => punyaHak(pengguna, JENIS_LAMPIRAN[k].hakLihat));
  const jenisKunciTersembunyi = ruang
    ? DAFTAR_JENIS.filter((k) => {
        const f = (JENIS_LAMPIRAN[k] as JenisLampiran).folderKunci;
        return !!f && ruang.folder.includes(f);
      })
    : [];
  return {
    AND: [
      opsi.sampah ? { dihapusPada: { not: null }, isiDihapusPada: null } : { dihapusPada: null },
      punyaHak(pengguna, "berkas.lihat") ? { OR: [{ jenisEntitas: null }, { jenisEntitas: { in: jenisBoleh } }] } : { jenisEntitas: { in: jenisBoleh } },
      ...(ruang
        ? [
            { folderKode: { notIn: ruang.folder } },
            { OR: [{ jenisEntitas: null }, { jenisEntitas: { notIn: jenisKunciTersembunyi } }] },
            { OR: [{ proyekId: null }, { proyekId: { notIn: ruang.proyek } }] },
            ...(ruang.perusahaan ? [{ perusahaanId: { in: ruang.perusahaan } }] : []),
          ]
        : []),
      ...(punyaHak(pengguna, "tanda-tangan-cetak.buat")
        ? []
        : [
            {
              OR: [
                { jenisEntitas: null },
                { jenisEntitas: { not: "kop-surat" } },
                { asetKopSurat: { is: { jenis: { notIn: [...SLOT_KOP_TANDA_TANGAN] } } } },
                { slotKop: { notIn: [...SLOT_KOP_TANDA_TANGAN] } },
              ],
            },
          ]),
    ],
  };
}

export const PILIH_META = {
  id: true,
  perusahaanId: true,
  folderKode: true,
  namaBerkas: true,
  tipeMime: true,
  ukuran: true,
  sha256: true,
  jenisEntitas: true,
  entitasId: true,
  tag: true,
  proyekId: true,
  diunggahOlehId: true,
  diunggahOlehNama: true,
  dibuatPada: true,
  diubahPada: true,
  dihapusPada: true,
  dihapusOlehNama: true,
  isiDihapusPada: true,
} as const satisfies Prisma.BerkasSelect;

export type MetaBerkas = Prisma.BerkasGetPayload<{ select: typeof PILIH_META }>;

export async function ambilBerkasTerlihat(klien: KlienDb, pengguna: PenggunaSesi, id: string, opsi: { sampah?: boolean } = {}): Promise<MetaBerkas | null> {
  if (!id) return null;
  const b = await klien.berkas.findUnique({ where: { id }, select: PILIH_META });
  if (!b || b.isiDihapusPada) return null;
  if (opsi.sampah ? !b.dihapusPada : !!b.dihapusPada) return null;
  if (!bolehAksesBerkas(pengguna, b, "lihat")) return null;
  if (berkasTersembunyi(b, await ruangTersembunyi(klien, pengguna))) return null;
  if (b.jenisEntitas === "kop-surat" && !punyaHak(pengguna, "tanda-tangan-cetak.buat")) {
    const [aset, catatan] = await Promise.all([
      klien.asetKopSurat.findUnique({ where: { berkasId: b.id }, select: { jenis: true } }),
      klien.berkas.findUnique({ where: { id: b.id }, select: { slotKop: true } }),
    ]);
    const slot = aset?.jenis ?? catatan?.slotKop ?? null;
    if (!slot || slotTandaTangan(slot)) return null;
  }
  return b;
}

export function bolehUnggahSesuatu(pengguna: PenggunaSesi): boolean {
  return bolehAksesBerkas(pengguna, { jenisEntitas: null }, "unggah") || DAFTAR_JENIS.some((k) => bolehAksesBerkas(pengguna, { jenisEntitas: k }, "unggah"));
}

export const teks = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export const syaratTag = (tag: TagBerkas): Prisma.BerkasWhereInput => (tag === "REFERENSI" ? { OR: [{ tag: "REFERENSI" }, { tag: null }] } : { tag });
