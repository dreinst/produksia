import { Prisma, type PrismaClient } from "@/prisma-klien/client";
import { postingSetoranPph21 } from "@/lib/setoranPph21";
import { postingAlokasiBiayaProyek } from "@/lib/alokasiBiaya";
import { pastikanRekeningTerverifikasi } from "@/lib/rekening";
import type { StatusPersetujuan } from "@/prisma-klien/enums";
import { peranTertinggi, type Hak, type KodeDokumen, type PenggunaSesi } from "@/lib/hakAkses";
import { D, format, type Desimal } from "@/lib/uang";
import { pastikanPeminjamanSendiri } from "@/lib/peminjaman";
import { bandingId, kunciStokUrut, kurangiStok, labelBarang, pastikanStokTersedia, perbaruiHargaRata } from "@/lib/stok";
import { catatJurnalPenggajian, ringkasanPenggajian } from "@/lib/sdm";
import type { ModulLog } from "@/lib/log";
import { LABEL_PENGAJUAN_PERUBAHAN, pastikanPenyetujuPengajuan, ringkasPengajuanPerubahan, terapkanPengajuanPerubahan, tolakPengajuanPerubahan } from "@/lib/pengajuanPerubahan";
import { OPSI_TRANSAKSI_TUTUP_BUKU } from "@/lib/tutupBukuInti";
import { wajibDokumenRupiah } from "@/lib/mataUang";
import { ambilPengaturanPerusahaan } from "@/lib/pengaturanPerusahaan";
import { alokasiNomorCetak, simpanNomorCetak } from "@/lib/nomorCetak";
import { postingPembayaranMitra, postingTalanganMitra } from "@/lib/jurnalMitra";
import {
  catatJurnal,
  catatJurnalFakturPembelian,
  catatJurnalFakturPenjualan,
  catatJurnalPenyesuaianPersediaan,
  catatJurnalPerolehanAset,
  type KonsumsiTransit,
} from "@/lib/akuntansi";

type Klien = PrismaClient | Prisma.TransactionClient;
type Tx = Prisma.TransactionClient;

export const LABEL_STATUS_PERSETUJUAN: Record<StatusPersetujuan, string> = {
  DRAFT: "Draf",
  MENUNGGU: "Menunggu persetujuan",
  DISETUJUI: "Disetujui",
  DITOLAK: "Ditolak",
};

export type DokumenPersetujuan = {
  id: string;
  nomor: string;
  tanggal: Date;
  statusPersetujuan: StatusPersetujuan;
  diajukanOlehId: string | null;
  dibuatOlehId?: string | null;
  perusahaanId: string;
};

export type DataTransisi = {
  statusPersetujuan: StatusPersetujuan;
  diajukanOlehId?: string | null;
  diajukanPada?: Date | null;
  disetujuiOlehId?: string | null;
  disetujuiPada?: Date | null;
  ditolakOlehId?: string | null;
  ditolakPada?: Date | null;
  catatanPenolakan?: string | null;
};

const ASAL_SAH: Record<Exclude<StatusPersetujuan, "DRAFT">, readonly StatusPersetujuan[]> = {
  MENUNGGU: ["DRAFT", "DITOLAK"],
  DISETUJUI: ["MENUNGGU"],
  DITOLAK: ["DRAFT", "MENUNGGU"],
};

export function pastikanTransisi(dok: DokumenPersetujuan, ke: Exclude<StatusPersetujuan, "DRAFT">, label: string) {
  if (ASAL_SAH[ke].includes(dok.statusPersetujuan)) return;
  const sekarang = LABEL_STATUS_PERSETUJUAN[dok.statusPersetujuan];
  const tujuan = LABEL_STATUS_PERSETUJUAN[ke];
  if (dok.statusPersetujuan === "DISETUJUI") {
    if (label === LABEL_PENGAJUAN_PERUBAHAN) throw new Error(`${label} ${dok.nomor} sudah disetujui dan perubahannya sudah berlaku. Muat ulang halaman untuk melihat status terbarunya`);
    throw new Error(`${label} ${dok.nomor} sudah disetujui dan jurnalnya sudah masuk buku besar; koreksi dilakukan dengan menghapus dokumen, bukan mengubah statusnya`);
  }
  if (dok.statusPersetujuan === ke) throw new Error(`${label} ${dok.nomor} sudah berstatus "${sekarang}". Muat ulang halaman untuk melihat status terbarunya`);
  throw new Error(`${label} ${dok.nomor} berstatus "${sekarang}", tidak bisa diubah menjadi "${tujuan}"`);
}

export function pastikanBukanPengaju(dok: DokumenPersetujuan, pengguna: PenggunaSesi, label: string) {
  if (dok.dibuatOlehId && dok.dibuatOlehId === pengguna.id && dok.diajukanOlehId !== pengguna.id) {
    throw new Error(`${label} ${dok.nomor} dibuat oleh Anda sendiri. Pemisahan tugas: pembuat draf tidak boleh menyetujui dokumennya, minta pengguna lain yang berhak menyetujui`);
  }
  if (dok.diajukanOlehId && dok.diajukanOlehId === pengguna.id) {
    throw new Error(
      `${label} ${dok.nomor} diajukan oleh Anda sendiri. Pemisahan tugas: pembuat dokumen tidak boleh menyetujui dokumennya sendiri, minta pengguna lain yang berhak menyetujui`,
    );
  }
}

export function idPenggunaTersimpan(pengguna: PenggunaSesi): string | null {
  return pengguna.id === "skrip-uji" ? null : pengguna.id;
}

export function dataAjukan(pengguna: PenggunaSesi): DataTransisi {
  return {
    statusPersetujuan: "MENUNGGU",
    diajukanOlehId: idPenggunaTersimpan(pengguna),
    diajukanPada: new Date(),
    ditolakOlehId: null,
    ditolakPada: null,
    catatanPenolakan: null,
  };
}
export function dataSetujui(pengguna: PenggunaSesi): DataTransisi {
  return { statusPersetujuan: "DISETUJUI", disetujuiOlehId: idPenggunaTersimpan(pengguna), disetujuiPada: new Date() };
}
export function dataTolak(pengguna: PenggunaSesi, catatan: string): DataTransisi {
  return { statusPersetujuan: "DITOLAK", ditolakOlehId: idPenggunaTersimpan(pengguna), ditolakPada: new Date(), catatanPenolakan: catatan };
}

export function dataDraf(pengguna: PenggunaSesi): { statusPersetujuan: "DRAFT"; dibuatOlehId: string | null } {
  return { statusPersetujuan: "DRAFT", dibuatOlehId: idPenggunaTersimpan(pengguna) };
}

export function dataLangsungDisetujui(pengguna: PenggunaSesi): DataTransisi {
  const waktu = new Date();
  const id = idPenggunaTersimpan(pengguna);
  return { statusPersetujuan: "DISETUJUI", diajukanOlehId: id, diajukanPada: waktu, disetujuiOlehId: id, disetujuiPada: waktu };
}

export async function persetujuanWajib(klien: Klien): Promise<boolean> {
  if (process.env.NODE_ENV !== "production" && process.env.UJI_TANPA_SESI === "1") {
    return process.env.UJI_PERSETUJUAN === "1";
  }
  const p = await klien.pengaturanPerusahaan.findUnique({ where: { id: "default" }, select: { wajibPersetujuan: true } });
  return p?.wajibPersetujuan ?? true;
}

export type AksiPersetujuan = "AJUKAN" | "SETUJUI" | "TOLAK";

export async function catatLogPersetujuan(
  tx: Tx,
  pengguna: PenggunaSesi,
  aksi: AksiPersetujuan,
  label: string,
  nomor: string,
  keterangan: string,
  modul: ModulLog | null = null,
) {
  await tx.logAktivitas.create({
    data: { penggunaId: idPenggunaTersimpan(pengguna), penggunaNama: pengguna.nama, aksi, jenis: label, nomor, keterangan, modul },
  });
}

type Berkas = {
  label: string;
  kode: KodeDokumen;
  jalur: readonly string[];
  kunci: (tx: Tx, id: string, mode?: ModeKunci) => Promise<void>;
  baca: (tx: Tx, id: string) => Promise<DokumenPersetujuan | null>;
  simpan: (tx: Tx, id: string, data: DataTransisi) => Promise<void>;
  posting: (tx: Tx, id: string, penyetuju?: PenggunaSesi) => Promise<void>;
  periksaTahunBuku?: false;
  opsiTransaksi?: { timeout?: number; isolationLevel?: Prisma.TransactionIsolationLevel };
  pesanSetujui?: string;
  ringkas?: (tx: Tx, id: string) => Promise<string>;
  modulLog?: ModulLog;
  pastikanBolehSetujui?: (tx: Tx, id: string, pengguna: PenggunaSesi) => Promise<void>;
  pastikanBolehAjukan?: (tx: Tx, id: string, pengguna: PenggunaSesi) => Promise<void>;
  setelahTolak?: (tx: Tx, id: string) => Promise<void>;
};

export type ModeKunci = "transisi" | "hapus";
const KLAUSA_KUNCI: Record<ModeKunci, Prisma.Sql> = { transisi: Prisma.raw("FOR NO KEY UPDATE"), hapus: Prisma.raw("FOR UPDATE") };

function kunciBaris(tabel: string): Berkas["kunci"] {
  const namaTabel = Prisma.raw(`"${tabel}"`);
  return async (tx, id, mode = "transisi") => void (await tx.$queryRaw`SELECT 1 FROM ${namaTabel} WHERE "id" = ${id} ${KLAUSA_KUNCI[mode]}`);
}

export type JenisPersetujuan =
  | "faktur"
  | "fakturPembelian"
  | "dokumenKas"
  | "penyesuaian"
  | "peminjaman"
  | "kerusakan"
  | "aset"
  | "penggajian"
  | "talanganMitra"
  | "pembayaranMitra"
  | "setoranPph21"
  | "alokasiBiaya"
  | "pengajuanPerubahan";

const pilihPersetujuan = { id: true, nomor: true, tanggal: true, statusPersetujuan: true, diajukanOlehId: true, dibuatOlehId: true, perusahaanId: true } as const;

export const BERKAS: Record<JenisPersetujuan, Berkas> = {
  faktur: {
    label: "Faktur Penjualan",
    kode: "faktur",
    jalur: ["/penjualan/faktur", "/penjualan/pesanan", "/buku-besar/jurnal"],
    kunci: kunciBaris("FakturPenjualan"),
    baca: (tx, id) => tx.fakturPenjualan.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.fakturPenjualan.update({ where: { id }, data })),
    posting: async (tx, id) => {
      const f = await tx.fakturPenjualan.findUniqueOrThrow({
        where: { id },
        include: { baris: true, pesanan: { select: { proyekId: true } } },
      });
      await wajibDokumenRupiah(tx, f);
      const pengaturan = await ambilPengaturanPerusahaan(tx, f.perusahaanId);
      if (!f.nomorCetak) {
        const nomorCetak = await alokasiNomorCetak(tx, { perusahaanId: f.perusahaanId, jenis: "faktur", tanggal: f.tanggal });
        if (nomorCetak) {
          const { count } = await simpanNomorCetak(nomorCetak, () => tx.fakturPenjualan.updateMany({ where: { id, nomorCetak: null }, data: { nomorCetak } }));
          if (count !== 1) throw new Error(`Faktur Penjualan ${f.nomor} sudah diproses orang lain. Muat ulang halaman lalu periksa statusnya`);
        }
      }
      const konsumsiTransit: KonsumsiTransit[] = f.baris
        .filter((b) => D(b.nilaiTransit).gt(0))
        .map((b) => ({ barangId: b.barangId, nilai: D(b.nilaiTransit) }));
      const jurnal = await catatJurnalFakturPenjualan(
        tx,
        f,
        f.baris.map((b) => ({ barangId: b.barangId, jumlah: D(b.jumlah), harga: D(b.harga), frekuensi: D(b.frekuensi) })),
        pengaturan.akunPpnKeluaranId,
        konsumsiTransit,
        { tanggal: f.tanggal, proyekId: f.pesanan?.proyekId ?? null },
      );
      if (jurnal) await tx.fakturPenjualan.update({ where: { id }, data: { jurnalId: jurnal.id } });
    },
    ringkas: async (tx, id) => {
      const f = await tx.fakturPenjualan.findUniqueOrThrow({ where: { id }, include: { pelanggan: { select: { nama: true } } } });
      return `${f.pelanggan.nama}, total ${format(f.total)}`;
    },
  },

  fakturPembelian: {
    label: "Faktur Pembelian",
    kode: "faktur-pembelian",
    jalur: ["/pembelian/faktur", "/pembelian/pesanan", "/buku-besar/jurnal"],
    kunci: kunciBaris("FakturPembelian"),
    baca: (tx, id) => tx.fakturPembelian.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.fakturPembelian.update({ where: { id }, data })),
    posting: async (tx, id) => {
      const f = await tx.fakturPembelian.findUniqueOrThrow({
        where: { id },
        include: { baris: true, pesanan: { include: { baris: true } } },
      });
      await wajibDokumenRupiah(tx, f);
      const pengaturan = await ambilPengaturanPerusahaan(tx, f.perusahaanId);
      const hargaPesanan = new Map((f.pesanan?.baris ?? []).map((ol) => [ol.barangId, D(ol.harga)]));
      const jurnal = await catatJurnalFakturPembelian(
        tx,
        f,
        f.baris.map((b) => ({ barangId: b.barangId, jumlah: D(b.jumlah), harga: D(b.harga) })),
        hargaPesanan,
        pengaturan.akunPpnMasukanId,
        { tanggal: f.tanggal, proyekId: f.pesanan?.proyekId ?? null },
      );
      if (jurnal) await tx.fakturPembelian.update({ where: { id }, data: { jurnalId: jurnal.id } });
    },
    ringkas: async (tx, id) => {
      const f = await tx.fakturPembelian.findUniqueOrThrow({ where: { id }, include: { pemasok: { select: { nama: true } } } });
      return `${f.pemasok.nama}, total ${format(f.total)}`;
    },
  },

  dokumenKas: {
    label: "Kas Masuk / Kas Keluar",
    kode: "kas-keluar",
    jalur: ["/kas-bank/masuk", "/kas-bank/keluar", "/buku-besar/jurnal"],
    kunci: kunciBaris("DokumenKas"),
    baca: (tx, id) => tx.dokumenKas.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.dokumenKas.update({ where: { id }, data })),
    posting: async (tx, id) => {
      const d = await tx.dokumenKas.findUniqueOrThrow({ where: { id }, include: { akunKas: { select: { kode: true } }, rincianProyek: { orderBy: { urutan: "asc" } } } });
      const jumlah = D(d.jumlah);
      const NOL = D(0);
      const ket = d.keterangan || (d.jenis === "MASUK" ? "Kas Masuk" : "Kas Keluar");
      const baris =
        d.rincianProyek.length > 0
          ? [
              ...d.rincianProyek.map((r) => ({ akunId: d.akunLawanId, debit: D(r.jumlah), kredit: NOL, keterangan: r.keterangan || ket, proyekId: r.proyekId })),
              { akunId: d.akunKasId, debit: NOL, kredit: jumlah, keterangan: ket, proyekId: null },
            ]
          : d.jenis === "MASUK"
          ? [
              { akunId: d.akunKasId, debit: jumlah, kredit: NOL, keterangan: ket },
              { akunId: d.akunLawanId, debit: NOL, kredit: jumlah, keterangan: ket },
            ]
          : [
              { akunId: d.akunLawanId, debit: jumlah, kredit: NOL, keterangan: ket },
              { akunId: d.akunKasId, debit: NOL, kredit: jumlah, keterangan: ket },
            ];
      const jurnal = await catatJurnal(tx, d.jenis === "MASUK" ? "KM" : "KK", ket, d.jenis === "MASUK" ? "KAS_MASUK" : "KAS_KELUAR", baris, {
        tanggal: d.tanggal,
        proyekId: d.proyekId,
        perusahaanId: d.perusahaanId,
      });
      if (jurnal) await tx.dokumenKas.update({ where: { id }, data: { jurnalId: jurnal.id } });
    },
    ringkas: async (tx, id) => {
      const d = await tx.dokumenKas.findUniqueOrThrow({ where: { id }, include: { akunKas: true, akunLawan: true, _count: { select: { rincianProyek: true } } } });
      const bagi = d._count.rincianProyek > 0 ? `, dibagi ke ${d._count.rincianProyek} rincian proyek` : "";
      return `${d.jenis === "MASUK" ? "Kas masuk" : "Kas keluar"} ${format(d.jumlah)}, ${d.akunKas.kode} ${d.akunKas.nama} ↔ ${d.akunLawan.kode} ${d.akunLawan.nama}${bagi}`;
    },
  },

  penyesuaian: {
    label: "Penyesuaian Stok",
    kode: "penyesuaian",
    jalur: ["/persediaan/penyesuaian", "/persediaan", "/buku-besar/jurnal"],
    kunci: kunciBaris("PenyesuaianPersediaan"),
    baca: (tx, id) => tx.penyesuaianPersediaan.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.penyesuaianPersediaan.update({ where: { id }, data })),
    posting: async (tx, id) => {
      const p = await tx.penyesuaianPersediaan.findUniqueOrThrow({
        where: { id },
        include: { baris: { include: { barang: { select: { kode: true, nama: true } } } }, perusahaan: { select: { nama: true, aktif: true } } },
      });
      if (!p.perusahaan.aktif) throw new Error(`Perusahaan ${p.perusahaan.nama} sudah diarsipkan; aktifkan dulu`);
      await kunciStokUrut(tx, p.baris.map((b) => ({ barangId: b.barangId, gudangId: p.gudangId, buatKosong: !D(b.jumlahSesudah).equals(D(b.jumlahSebelum)) })));
      const barisJurnal: { barangId: string; selisih: Desimal; hargaSatuan: Desimal }[] = [];
      for (const b of [...p.baris].sort((x, y) => bandingId(x.barangId, y.barangId))) {
        const stok = await tx.stokBarang.findUnique({ where: { barangId_gudangId: { barangId: b.barangId, gudangId: p.gudangId } } });
        const sekarang = D(stok?.jumlah ?? 0);
        if (!sekarang.equals(D(b.jumlahSebelum))) {
          throw new Error(
            `Stok ${b.barang.kode} - ${b.barang.nama} sudah berubah sejak ${p.nomor} diajukan (saat itu ${format(b.jumlahSebelum)}, sekarang ${format(sekarang)}). Tolak dokumen ini lalu buat penyesuaian baru`,
          );
        }
        const selisih = D(b.jumlahSesudah).minus(b.jumlahSebelum);
        if (selisih.isZero()) continue;
        await tx.stokBarang.upsert({
          where: { barangId_gudangId: { barangId: b.barangId, gudangId: p.gudangId } },
          create: { barangId: b.barangId, gudangId: p.gudangId, jumlah: D(b.jumlahSesudah) },
          update: { jumlah: D(b.jumlahSesudah) },
        });
        let hargaSatuan = D(b.hargaSatuan);
        if (selisih.gt(0)) {
          await perbaruiHargaRata(tx, b.barangId, selisih, hargaSatuan, true);
        } else {
          hargaSatuan = D((await tx.barang.findUniqueOrThrow({ where: { id: b.barangId }, select: { hargaBeli: true } })).hargaBeli);
          if (!hargaSatuan.equals(D(b.hargaSatuan))) await tx.barisPenyesuaianPersediaan.update({ where: { id: b.id }, data: { hargaSatuan } });
        }
        barisJurnal.push({ barangId: b.barangId, selisih, hargaSatuan });
      }
      const jurnal = await catatJurnalPenyesuaianPersediaan(
        tx,
        p,
        barisJurnal,
        { tanggal: p.tanggal },
      );
      if (jurnal) await tx.penyesuaianPersediaan.update({ where: { id }, data: { jurnalId: jurnal.id } });
    },
    ringkas: async (tx, id) => {
      const p = await tx.penyesuaianPersediaan.findUniqueOrThrow({ where: { id }, include: { baris: true, gudang: { select: { nama: true } } } });
      return `${p.baris.length} baris di gudang ${p.gudang.nama}`;
    },
  },

  peminjaman: {
    label: "Peminjaman Barang",
    kode: "peminjaman",
    jalur: ["/persediaan/peminjaman", "/persediaan"],
    kunci: kunciBaris("PeminjamanBarang"),
    baca: async (tx, id) => {
      const p = await tx.peminjamanBarang.findUnique({
        where: { id },
        select: { id: true, nomor: true, waktuKeluar: true, statusPersetujuan: true, diajukanOlehId: true, dibuatOlehId: true, perusahaanId: true },
      });
      return p ? { id: p.id, nomor: p.nomor, tanggal: p.waktuKeluar, statusPersetujuan: p.statusPersetujuan, diajukanOlehId: p.diajukanOlehId, dibuatOlehId: p.dibuatOlehId, perusahaanId: p.perusahaanId } : null;
    },
    simpan: async (tx, id, data) => void (await tx.peminjamanBarang.update({ where: { id }, data })),
    posting: async (tx, id) => {
      const p = await tx.peminjamanBarang.findUniqueOrThrow({ where: { id }, include: { baris: true, perusahaan: { select: { nama: true, aktif: true } } } });
      if (!p.perusahaan.aktif) throw new Error(`Perusahaan ${p.perusahaan.nama} sudah diarsipkan; aktifkan dulu`);
      const label = await labelBarang(tx, p.baris.map((b) => b.barangId));
      await kunciStokUrut(tx, p.baris.map((b) => ({ barangId: b.barangId, gudangId: p.gudangId })));
      for (const b of p.baris) {
        await pastikanStokTersedia(tx, b.barangId, p.gudangId, D(b.jumlah), label.get(b.barangId) ?? b.barangId, p.id);
      }
    },
    ringkas: async (tx, id) => {
      const p = await tx.peminjamanBarang.findUniqueOrThrow({ where: { id }, include: { baris: true, gudang: { select: { nama: true } } } });
      return `${p.namaPengambil}, ${p.baris.length} barang di ${p.gudang.nama}`;
    },
    pastikanBolehAjukan: async (tx, id, pengguna) => {
      const p = await tx.peminjamanBarang.findUnique({ where: { id }, select: { dicatatOlehId: true } });
      if (p) pastikanPeminjamanSendiri(pengguna, p, "Peminjaman Barang tidak ditemukan (mungkin sudah dihapus)");
    },
    pastikanBolehSetujui: async (tx, id, pengguna) => {
      if (peranTertinggi(pengguna.peran)) return;
      const p = await tx.peminjamanBarang.findUnique({ where: { id }, select: { diajukanOleh: { select: { peran: true } } } });
      if (p?.diajukanOleh?.peran === "GUDANG") {
        throw new Error("Peminjaman yang diajukan Gudang hanya boleh disetujui Pemilik atau Superadmin");
      }
    },
  },

  kerusakan: {
    label: "Laporan Kerusakan Barang",
    kode: "kerusakan",
    jalur: ["/persediaan/kerusakan", "/persediaan"],
    kunci: kunciBaris("LaporanKerusakanBarang"),
    baca: async (tx, id) => {
      const k = await tx.laporanKerusakanBarang.findUnique({
        where: { id },
        select: { id: true, nomor: true, waktuLapor: true, statusPersetujuan: true, diajukanOlehId: true, dibuatOlehId: true, perusahaanId: true },
      });
      return k ? { id: k.id, nomor: k.nomor, tanggal: k.waktuLapor, statusPersetujuan: k.statusPersetujuan, diajukanOlehId: k.diajukanOlehId, dibuatOlehId: k.dibuatOlehId, perusahaanId: k.perusahaanId } : null;
    },
    simpan: async (tx, id, data) => void (await tx.laporanKerusakanBarang.update({ where: { id }, data })),
    posting: async (tx, id) => {
      const k = await tx.laporanKerusakanBarang.findUniqueOrThrow({ where: { id }, include: { baris: true, perusahaan: { select: { nama: true, aktif: true } } } });
      if (!k.perusahaan.aktif) throw new Error(`Perusahaan ${k.perusahaan.nama} sudah diarsipkan; aktifkan dulu`);
      const label = await labelBarang(tx, k.baris.map((b) => b.barangId));
      await kunciStokUrut(tx, k.baris.map((b) => ({ barangId: b.barangId, gudangId: k.gudangId })));
      for (const b of k.baris) {
        await kurangiStok(tx, b.barangId, k.gudangId, D(b.jumlah), label.get(b.barangId) ?? b.barangId);
      }
    },
    ringkas: async (tx, id) => {
      const k = await tx.laporanKerusakanBarang.findUniqueOrThrow({ where: { id }, include: { baris: true, gudang: { select: { nama: true } } } });
      return `${k.namaPelapor}, ${k.baris.length} barang di ${k.gudang.nama}`;
    },
  },

  aset: {
    label: "Aset Tetap",
    kode: "aset",
    jalur: ["/aset-tetap", "/buku-besar/jurnal"],
    kunci: kunciBaris("AsetTetap"),
    baca: async (tx, id) => {
      const a = await tx.asetTetap.findUnique({
        where: { id },
        select: { id: true, kode: true, tanggalPerolehan: true, statusPersetujuan: true, diajukanOlehId: true, dibuatOlehId: true, perusahaanId: true },
      });
      return a ? { id: a.id, nomor: a.kode, tanggal: a.tanggalPerolehan, statusPersetujuan: a.statusPersetujuan, diajukanOlehId: a.diajukanOlehId, dibuatOlehId: a.dibuatOlehId, perusahaanId: a.perusahaanId } : null;
    },
    simpan: async (tx, id, data) => void (await tx.asetTetap.update({ where: { id }, data })),
    posting: async (tx, id) => {
      const a = await tx.asetTetap.findUniqueOrThrow({ where: { id } });
      if (!a.akunPembayaranId) return;
      const jurnal = await catatJurnalPerolehanAset(
        tx,
        { kode: a.kode, nama: a.nama, hargaPerolehan: D(a.hargaPerolehan), akunAsetId: a.akunAsetId, akunPembayaranId: a.akunPembayaranId, perusahaanId: a.perusahaanId },
        { tanggal: a.tanggalPerolehan },
      );
      if (jurnal) await tx.asetTetap.update({ where: { id }, data: { jurnalPerolehanId: jurnal.id } });
    },
    ringkas: async (tx, id) => {
      const a = await tx.asetTetap.findUniqueOrThrow({ where: { id } });
      return `${a.nama}, harga perolehan ${format(a.hargaPerolehan)}, umur ${a.umurBulan} bulan`;
    },
  },

  penggajian: {
    label: "Penggajian",
    kode: "penggajian",
    modulLog: "sdm",
    jalur: ["/sdm/penggajian", "/buku-besar/jurnal"],
    kunci: kunciBaris("Penggajian"),
    baca: (tx, id) => tx.penggajian.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.penggajian.update({ where: { id }, data })),
    posting: async (tx, id) => {
      const g = await tx.penggajian.findUniqueOrThrow({ where: { id }, select: { jenis: true, bulan: true, baris: { select: { karyawanId: true } } } });
      if (g.jenis === "GAJI_BULANAN") await pastikanRekeningTerverifikasi(tx, g.baris.map((b) => b.karyawanId), `Persetujuan gaji ${g.bulan}`);
      await catatJurnalPenggajian(tx, id);
    },
    ringkas: async (tx, id) => {
      const g = await tx.penggajian.findUniqueOrThrow({ where: { id }, include: { baris: true } });
      return ringkasanPenggajian({ ...g, periode: g.bulan, totalGajiPokok: D(g.totalGajiPokok), totalTunjangan: D(g.totalTunjangan), totalPotongan: D(g.totalPotongan), totalDibayar: D(g.totalDibayar) });
    },
  },
  talanganMitra: {
    label: "Talangan Mitra",
    kode: "talangan-mitra",
    jalur: ["/proyek", "/proyek/keuangan", "/buku-besar/jurnal"],
    kunci: kunciBaris("TalanganMitra"),
    baca: (tx, id) => tx.talanganMitra.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.talanganMitra.update({ where: { id }, data })),
    posting: (tx, id) => postingTalanganMitra(tx, id),
    ringkas: async (tx, id) => {
      const d = await tx.talanganMitra.findUniqueOrThrow({ where: { id }, include: { mitra: { select: { nama: true } }, proyek: { select: { kode: true } } } });
      return `${d.mitra.nama}, ${format(d.jumlah)}, proyek ${d.proyek.kode}`;
    },
  },

  pembayaranMitra: {
    label: "Pembayaran ke Mitra",
    kode: "pembayaran-mitra",
    jalur: ["/proyek", "/proyek/keuangan", "/buku-besar/jurnal"],
    kunci: kunciBaris("PembayaranMitra"),
    baca: (tx, id) => tx.pembayaranMitra.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.pembayaranMitra.update({ where: { id }, data })),
    posting: (tx, id) => postingPembayaranMitra(tx, id),
    ringkas: async (tx, id) => {
      const d = await tx.pembayaranMitra.findUniqueOrThrow({ where: { id }, include: { mitra: { select: { nama: true } }, proyek: { select: { kode: true } } } });
      return `${d.jenis === "MODAL" ? "Pengembalian modal" : "Bagi laba"}, ${d.mitra.nama}, ${format(d.jumlah)}, proyek ${d.proyek.kode}`;
    },
  },

  setoranPph21: {
    label: "Setoran PPh 21",
    kode: "penggajian",
    modulLog: "sdm",
    jalur: ["/sdm/setoran-pph21", "/sdm/penggajian", "/buku-besar/jurnal"],
    kunci: kunciBaris("SetoranPph21"),
    baca: (tx, id) => tx.setoranPph21.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.setoranPph21.update({ where: { id }, data })),
    posting: (tx, id) => postingSetoranPph21(tx, id),
    ringkas: async (tx, id) => {
      const d = await tx.setoranPph21.findUniqueOrThrow({ where: { id } });
      return `masa ${d.masaPajak}, ${format(d.jumlah)}${d.ntpn ? `, NTPN ${d.ntpn}` : ""}`;
    },
  },

  alokasiBiaya: {
    label: "Alokasi Biaya Proyek",
    kode: "jurnal",
    jalur: ["/buku-besar/alokasi-proyek", "/buku-besar/jurnal", "/proyek", "/proyek/keuangan"],
    kunci: kunciBaris("AlokasiBiayaProyek"),
    baca: (tx, id) => tx.alokasiBiayaProyek.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.alokasiBiayaProyek.update({ where: { id }, data })),
    posting: (tx, id) => postingAlokasiBiayaProyek(tx, id),
    ringkas: async (tx, id) => {
      const d = await tx.alokasiBiayaProyek.findUniqueOrThrow({ where: { id }, include: { akunBeban: { select: { kode: true } }, _count: { select: { baris: true } } } });
      return `akun ${d.akunBeban.kode}, ${format(d.jumlah)} ke ${d._count.baris} proyek`;
    },
  },

  pengajuanPerubahan: {
    label: LABEL_PENGAJUAN_PERUBAHAN,
    kode: "perubahan-owner",
    jalur: ["/persetujuan", "/data-induk/barang", "/data-induk/katalog-biaya", "/buku-besar/tutup-buku", "/buku-besar/jurnal", "/penjualan/penawaran", "/penjualan/pesanan"],
    kunci: kunciBaris("PengajuanPerubahan"),
    baca: (tx, id) => tx.pengajuanPerubahan.findUnique({ where: { id }, select: pilihPersetujuan }),
    simpan: async (tx, id, data) => void (await tx.pengajuanPerubahan.update({ where: { id }, data })),
    posting: (tx, id, penyetuju) => {
      if (!penyetuju) throw new Error("Pengajuan ke Pemilik hanya diterapkan lewat persetujuan");
      return terapkanPengajuanPerubahan(tx, id, penyetuju);
    },
    ringkas: (tx, id) => ringkasPengajuanPerubahan(tx, id),
    periksaTahunBuku: false,
    opsiTransaksi: OPSI_TRANSAKSI_TUTUP_BUKU,
    pesanSetujui: "Disetujui Pemilik, perubahan diterapkan",
    pastikanBolehSetujui: (tx, id, pengguna) => pastikanPenyetujuPengajuan(tx, id, pengguna),
    pastikanBolehAjukan: async () => {
      throw new Error("Pengajuan ke Pemilik yang ditolak sudah selesai. Ajukan perubahan baru dari formulir asalnya (Data Induk Barang, Tutup Buku, atau Katalog Biaya)");
    },
    setelahTolak: (tx, id) => tolakPengajuanPerubahan(tx, id),
  },
};

export async function hakAjukan(jenis: JenisPersetujuan, klien: Klien, id: string): Promise<Hak> {
  return `${await kodeDokumen(jenis, klien, id)}.buat` as Hak;
}
export async function hakSetujui(jenis: JenisPersetujuan, klien: Klien, id: string): Promise<Hak> {
  return `${await kodeDokumen(jenis, klien, id)}.setujui` as Hak;
}

async function kodeDokumen(jenis: JenisPersetujuan, klien: Klien, id: string): Promise<KodeDokumen> {
  if (jenis !== "dokumenKas") return BERKAS[jenis].kode;
  const d = await klien.dokumenKas.findUnique({ where: { id }, select: { jenis: true } });
  return d?.jenis === "MASUK" ? "kas-masuk" : "kas-keluar";
}
