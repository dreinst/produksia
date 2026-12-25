"use server";

import { pastikanHak, wajibHakAksi, wajibMasukAksi } from "@/lib/otentikasi";
import { setoranDisetujui } from "@/lib/setoranPph21";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { galatMasihDipakai, jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { D, format, kali, jumlahkan, terkecil, type Desimal } from "@/lib/uang";
import { pastikanTalanganBolehDihapus } from "@/lib/jurnalMitra";
import { kunciBarangUrut, kunciStokUrut, kurangiStok, tambahStok, labelBarang, ubahNilaiStok, sesuaikanHargaRata, urutBarang } from "@/lib/stok";
import type { Hak, PenggunaSesi } from "@/lib/hakAkses";
import { Prisma } from "@/prisma-klien/client";
import { pastikanTahunTerbuka } from "@/lib/tutupBuku";
import { catatJurnal } from "@/lib/akuntansi";
import { jagaTanpaProyek } from "@/lib/alokasiBiaya";
import { BERKAS, type JenisPersetujuan } from "@/lib/persetujuan";
import { catatAktivitas } from "@/lib/log";
import { PESAN_DATA_TIDAK_ADA, pastikanTerakses } from "@/lib/perusahaan";
import { SISI_RETUR, pastikanPengembalianTertutup } from "@/lib/pengembalianRetur";
import { kunciBarisPesananPembelian, kunciFakturPembelian, kunciFakturPenjualan, kunciUangMukaPesanan } from "@/lib/kunciDokumen";
import { kunciBarisPesananPenjualan, kunciBarisSuratJalan, kunciBarisSuratJalanPesanan } from "@/lib/penjualan/barisFaktur";

type Tx = Prisma.TransactionClient;
export type JenisDokumen =
  | "penawaran"
  | "pesanan"
  | "pengiriman"
  | "faktur"
  | "penerimaan"
  | "uangMuka"
  | "returPenjualan"
  | "pesananPembelian"
  | "penerimaanBarang"
  | "fakturPembelian"
  | "pembayaran"
  | "returPembelian"
  | "pengembalianReturPenjualan"
  | "pengembalianReturPembelian"
  | "jurnal"
  | "dokumenKas"
  | "penyesuaian"
  | "pindahBarang"
  | "peminjamanBarang"
  | "laporanKerusakan"
  | "pphFinal"
  | "prive"
  | "aset"
  | "penyusutan"
  | "pelepasanAset"
  | "penggajian"
  | "antarPerusahaan"
  | "talanganMitra"
  | "pembayaranMitra"
  | "setoranPph21"
  | "alokasiBiaya";

const LABEL: Record<JenisDokumen, string> = {
  penawaran: "Penawaran Penjualan",
  pesanan: "Pesanan Penjualan",
  pengiriman: "Surat Jalan",
  faktur: "Faktur Penjualan",
  penerimaan: "Penerimaan Penjualan",
  uangMuka: "Uang Muka Pelanggan",
  returPenjualan: "Retur Penjualan",
  pesananPembelian: "Pesanan Pembelian",
  penerimaanBarang: "Terima Barang",
  fakturPembelian: "Faktur Pembelian",
  pembayaran: "Pembayaran Pembelian",
  returPembelian: "Retur Pembelian",
  pengembalianReturPenjualan: SISI_RETUR.jual.label,
  pengembalianReturPembelian: SISI_RETUR.beli.label,
  jurnal: "Jurnal",
  dokumenKas: "Kas Masuk / Kas Keluar",
  penyesuaian: "Penyesuaian Stok",
  pindahBarang: "Pindah Barang",
  peminjamanBarang: "Peminjaman Barang",
  laporanKerusakan: "Laporan Kerusakan Barang",
  pphFinal: "PPh Final Bulanan",
  prive: "Prive",
  aset: "Aset Tetap",
  penyusutan: "Penyusutan",
  pelepasanAset: "Pelepasan Aset",
  penggajian: "Penggajian",
  antarPerusahaan: "Transaksi Antar Perusahaan",
  talanganMitra: "Talangan Mitra",
  pembayaranMitra: "Pembayaran ke Mitra",
  setoranPph21: "Setoran PPh 21",
  alokasiBiaya: "Alokasi Biaya Proyek",
};

const JALUR: Record<JenisDokumen, string[]> = {
  penawaran: ["/penjualan/penawaran"],
  pesanan: ["/penjualan/pesanan", "/penjualan/penawaran"],
  pengiriman: ["/penjualan/pengiriman", "/penjualan/pesanan", "/persediaan"],
  faktur: ["/penjualan/faktur", "/penjualan/pesanan"],
  penerimaan: ["/penjualan/penerimaan", "/penjualan/faktur"],
  uangMuka: ["/penjualan/uang-muka", "/penjualan/pesanan"],
  returPenjualan: ["/penjualan/retur", "/penjualan/faktur", "/persediaan"],
  pesananPembelian: ["/pembelian/pesanan"],
  penerimaanBarang: ["/pembelian/penerimaan-barang", "/pembelian/pesanan", "/persediaan"],
  fakturPembelian: ["/pembelian/faktur", "/pembelian/pesanan"],
  pembayaran: ["/pembelian/pembayaran", "/pembelian/faktur"],
  returPembelian: ["/pembelian/retur", "/pembelian/faktur", "/persediaan"],
  pengembalianReturPenjualan: ["/penjualan/pengembalian", "/penjualan/retur", "/penjualan/faktur"],
  pengembalianReturPembelian: ["/pembelian/pengembalian", "/pembelian/retur", "/pembelian/faktur"],
  jurnal: ["/buku-besar/jurnal", "/kas-bank/masuk", "/kas-bank/keluar", "/persetujuan"],
  dokumenKas: ["/kas-bank/masuk", "/kas-bank/keluar", "/buku-besar/jurnal", "/persetujuan"],
  penyesuaian: ["/persediaan/penyesuaian", "/persediaan"],
  pindahBarang: ["/persediaan/pindah", "/persediaan"],
  peminjamanBarang: ["/persediaan", "/persediaan/peminjaman"],
  laporanKerusakan: ["/persediaan", "/persediaan/kerusakan"],
  pphFinal: ["/buku-besar/pajak", "/buku-besar/jurnal"],
  prive: ["/kas-bank/prive", "/laporan/prive", "/buku-besar/jurnal"],
  aset: ["/aset-tetap"],
  penyusutan: ["/aset-tetap/penyusutan", "/aset-tetap"],
  pelepasanAset: ["/aset-tetap", "/buku-besar/jurnal"],
  penggajian: ["/sdm/penggajian", "/buku-besar/jurnal"],
  antarPerusahaan: ["/buku-besar/antar-perusahaan", "/buku-besar/jurnal"],
  talanganMitra: ["/proyek", "/proyek/keuangan", "/buku-besar/jurnal", "/persetujuan"],
  pembayaranMitra: ["/proyek", "/proyek/keuangan", "/buku-besar/jurnal", "/persetujuan"],
  setoranPph21: ["/sdm/setoran-pph21", "/sdm/penggajian", "/buku-besar/jurnal", "/persetujuan"],
  alokasiBiaya: ["/buku-besar/alokasi-proyek", "/buku-besar/jurnal", "/proyek", "/proyek/keuangan", "/persetujuan"],
};

function statusFaktur(total: Desimal, dibayar: Desimal, retur: Desimal): "DRAF" | "SEBAGIAN" | "LUNAS" {
  if (dibayar.plus(retur).gte(total)) return "LUNAS";
  return dibayar.gt(0) || retur.gt(0) ? "SEBAGIAN" : "DRAF";
}

async function hapusJurnal(tx: Tx, jurnalId: string | null | undefined) {
  if (!jurnalId) return;
  const jurnal = await tx.jurnal.findUnique({
    where: { id: jurnalId },
    select: { tanggal: true, perusahaanId: true, baris: { select: { akunId: true, debit: true, kredit: true, proyekId: true } } },
  });
  if (jurnal) await pastikanTahunTerbuka(tx, jurnal.tanggal);
  const periksa = jurnal ? await jagaTanpaProyek(tx, jurnal.perusahaanId, jurnal.tanggal, jurnal.baris, "hapus") : null;
  await tx.barisJurnal.deleteMany({ where: { jurnalId } });
  await tx.jurnal.delete({ where: { id: jurnalId } });
  if (periksa) await periksa();
}

const JENIS_LOG_SDM_HAPUS: ReadonlySet<JenisDokumen> = new Set(["penggajian", "setoranPph21"]);

async function catatLog(tx: Tx, pengguna: PenggunaSesi, jenis: JenisDokumen, nomor: string, keterangan: string) {
  await tx.logAktivitas.create({
    data: {
      penggunaId: pengguna.id === "skrip-uji" ? null : pengguna.id,
      penggunaNama: pengguna.nama,
      aksi: "HAPUS",
      jenis: LABEL[jenis],
      nomor,
      keterangan,
      modul: JENIS_LOG_SDM_HAPUS.has(jenis) ? "sdm" : null,
    },
  });
}

async function segarkanStatusFakturPenjualan(tx: Tx, fakturId: string) {
  const f = await tx.fakturPenjualan.findUniqueOrThrow({ where: { id: fakturId }, include: { penerimaan: true, retur: true } });
  const status = statusFaktur(D(f.total), D(f.uangMuka).plus(jumlahkan(f.penerimaan.map((p) => D(p.jumlah).plus(p.potonganPajak)))), jumlahkan(f.retur.map((r) => r.total)));
  await tx.fakturPenjualan.update({ where: { id: fakturId }, data: { status } });
  await pastikanPengembalianTertutup(tx, "jual", fakturId);
}
async function segarkanStatusFakturPembelian(tx: Tx, fakturId: string) {
  const f = await tx.fakturPembelian.findUniqueOrThrow({ where: { id: fakturId }, include: { pembayaran: true, retur: true } });
  const status = statusFaktur(D(f.total), jumlahkan(f.pembayaran.map((p) => D(p.jumlah).plus(p.potonganPajak))), jumlahkan(f.retur.map((r) => r.total)));
  await tx.fakturPembelian.update({ where: { id: fakturId }, data: { status } });
  await pastikanPengembalianTertutup(tx, "beli", fakturId);
}
async function segarkanStatusPesananPenjualan(tx: Tx, pesananId: string) {
  const baris = await tx.barisPesananPenjualan.findMany({ where: { pesananId } });
  const semua = baris.every((l) => D(l.jumlahTerkirim).gte(l.jumlah));
  const ada = baris.some((l) => D(l.jumlahTerkirim).gt(0));
  await tx.pesananPenjualan.update({ where: { id: pesananId }, data: { status: semua ? "DIPROSES" : ada ? "SEBAGIAN" : "DRAF" } });
}
async function segarkanStatusPesananPembelian(tx: Tx, pesananId: string) {
  const baris = await tx.barisPesananPembelian.findMany({ where: { pesananId } });
  const semua = baris.every((l) => D(l.jumlahDiterima).gte(l.jumlah));
  const ada = baris.some((l) => D(l.jumlahDiterima).gt(0));
  await tx.pesananPembelian.update({ where: { id: pesananId }, data: { status: semua ? "DIPROSES" : ada ? "SEBAGIAN" : "DRAF" } });
}
const HAK_HAPUS: Record<Exclude<JenisDokumen, "jurnal" | "dokumenKas">, Hak> = {
  penawaran: "penawaran.hapus",
  pesanan: "pesanan.hapus",
  pengiriman: "pengiriman.hapus",
  faktur: "faktur.hapus",
  penerimaan: "penerimaan.hapus",
  uangMuka: "uang-muka.hapus",
  returPenjualan: "retur-penjualan.hapus",
  pesananPembelian: "pesanan-pembelian.hapus",
  penerimaanBarang: "penerimaan-barang.hapus",
  fakturPembelian: "faktur-pembelian.hapus",
  pembayaran: "pembayaran.hapus",
  returPembelian: "retur-pembelian.hapus",
  pengembalianReturPenjualan: "pengembalian-retur-penjualan.hapus",
  pengembalianReturPembelian: "pengembalian-retur-pembelian.hapus",
  penyesuaian: "penyesuaian.hapus",
  pindahBarang: "pindah-barang.hapus",
  peminjamanBarang: "peminjaman.hapus",
  laporanKerusakan: "kerusakan.hapus",
  pphFinal: "pph-final.hapus",
  prive: "prive.hapus",
  aset: "aset.hapus",
  penyusutan: "penyusutan.hapus",
  pelepasanAset: "pelepasan-aset.hapus",
  penggajian: "penggajian.hapus",
  antarPerusahaan: "antar-perusahaan.hapus",
  talanganMitra: "talangan-mitra.hapus",
  pembayaranMitra: "pembayaran-mitra.hapus",
  setoranPph21: "penggajian.hapus",
  alokasiBiaya: "jurnal.hapus",
};

const daftarNomor = (d: { nomor: string }[]) => d.map((x) => x.nomor).join(", ");

const HAPUS_BERPERSETUJUAN: Record<Exclude<JenisPersetujuan, "pengajuanPerubahan">, JenisDokumen> = {
  faktur: "faktur",
  fakturPembelian: "fakturPembelian",
  dokumenKas: "dokumenKas",
  penyesuaian: "penyesuaian",
  peminjaman: "peminjamanBarang",
  kerusakan: "laporanKerusakan",
  aset: "aset",
  penggajian: "penggajian",
  talanganMitra: "talanganMitra",
  pembayaranMitra: "pembayaranMitra",
  setoranPph21: "setoranPph21",
  alokasiBiaya: "alokasiBiaya",
};
const PERSETUJUAN_DARI_HAPUS = new Map(Object.entries(HAPUS_BERPERSETUJUAN).map(([p, h]) => [h, p as JenisPersetujuan]));

const BATAS_WAKTU_HAPUS = 30_000;

const kunciStokBaris = (tx: Tx, baris: { barangId: string }[], gudangId: string, buatKosong = false) => kunciStokUrut(tx, baris.map((b) => ({ barangId: b.barangId, gudangId, buatKosong })));

async function pemilikDokumen(jenis: JenisDokumen, id: string): Promise<string[] | null> {
  const pilih = { select: { perusahaanId: true }, where: { id } } as const;
  const satu = (d: { perusahaanId: string } | null) => (d ? [d.perusahaanId] : null);
  switch (jenis) {
    case "penawaran": return satu(await db.penawaranPenjualan.findUnique(pilih));
    case "pesanan": return satu(await db.pesananPenjualan.findUnique(pilih));
    case "pengiriman": return satu(await db.pengirimanPesanan.findUnique(pilih));
    case "faktur": return satu(await db.fakturPenjualan.findUnique(pilih));
    case "penerimaan": return satu(await db.penerimaanPenjualan.findUnique(pilih));
    case "uangMuka": return satu(await db.uangMukaPelanggan.findUnique(pilih));
    case "returPenjualan": return satu(await db.returPenjualan.findUnique(pilih));
    case "pesananPembelian": return satu(await db.pesananPembelian.findUnique(pilih));
    case "penerimaanBarang": return satu(await db.penerimaanBarang.findUnique(pilih));
    case "fakturPembelian": return satu(await db.fakturPembelian.findUnique(pilih));
    case "pembayaran": return satu(await db.pembayaranPembelian.findUnique(pilih));
    case "returPembelian": return satu(await db.returPembelian.findUnique(pilih));
    case "pengembalianReturPenjualan": return satu(await db.pengembalianReturPenjualan.findUnique(pilih));
    case "pengembalianReturPembelian": return satu(await db.pengembalianReturPembelian.findUnique(pilih));
    case "jurnal":
    case "penyusutan": return satu(await db.jurnal.findUnique(pilih));
    case "dokumenKas": return satu(await db.dokumenKas.findUnique(pilih));
    case "penyesuaian": return satu(await db.penyesuaianPersediaan.findUnique(pilih));
    case "pindahBarang": return satu(await db.pindahBarang.findUnique(pilih));
    case "peminjamanBarang": return satu(await db.peminjamanBarang.findUnique(pilih));
    case "laporanKerusakan": return satu(await db.laporanKerusakanBarang.findUnique(pilih));
    case "pphFinal": return satu(await db.pphFinalBulanan.findUnique(pilih));
    case "prive": return satu(await db.prive.findUnique(pilih));
    case "aset": return satu(await db.asetTetap.findUnique(pilih));
    case "pelepasanAset": {
      const d = await db.pelepasanAset.findUnique({ where: { id }, select: { aset: { select: { perusahaanId: true } } } });
      return d ? [d.aset.perusahaanId] : null;
    }
    case "penggajian": return satu(await db.penggajian.findUnique(pilih));
    case "antarPerusahaan": {
      const d = await db.transaksiAntarPerusahaan.findUnique({ where: { id }, select: { pemberiId: true, penerimaId: true } });
      return d ? [d.pemberiId, d.penerimaId] : null;
    }
    case "talanganMitra": return satu(await db.talanganMitra.findUnique(pilih));
    case "pembayaranMitra": return satu(await db.pembayaranMitra.findUnique(pilih));
    case "setoranPph21": return satu(await db.setoranPph21.findUnique(pilih));
    case "alokasiBiaya": return satu(await db.alokasiBiayaProyek.findUnique(pilih));
  }
}

export async function hapusDokumen(jenis: JenisDokumen, id: string) {
  const pengguna = jenis === "jurnal" || jenis === "dokumenKas" ? await wajibMasukAksi() : await wajibHakAksi(HAK_HAPUS[jenis]);
  const pemilik = await pemilikDokumen(jenis, id);
  if (pemilik) for (const perusahaanId of pemilik) await pastikanTerakses({ perusahaanId }, PESAN_DATA_TIDAK_ADA, pengguna);

  await db.$transaction(async (tx) => {
    const jenisPersetujuan = PERSETUJUAN_DARI_HAPUS.get(jenis);
    if (jenisPersetujuan) await BERKAS[jenisPersetujuan].kunci(tx, id, "hapus");
    switch (jenis) {
      case "penawaran": {
        const d = await tx.penawaranPenjualan.findUniqueOrThrow({ where: { id }, include: { pesanan: true } });
        if (d.pesanan) throw new Error(`${d.nomor} sudah dikonversi menjadi ${d.pesanan.nomor}; hapus pesanan itu dulu`);
        await tx.rencanaTermin.deleteMany({ where: { penawaranId: id } });
        await tx.barisPenawaranPenjualan.deleteMany({ where: { penawaranId: id } });
        await tx.penawaranPenjualan.delete({ where: { id } });
        await catatLog(tx, pengguna, jenis, d.nomor, "Penawaran draf dihapus");
        return;
      }
      case "pesanan": {
        await kunciBarisPesananPenjualan(tx, id);
        const d = await tx.pesananPenjualan.findUniqueOrThrow({ where: { id }, include: { pengiriman: true, faktur: true, uangMuka: true } });
        if (d.pengiriman.length) throw new Error(`${d.nomor} sudah punya surat jalan ${daftarNomor(d.pengiriman)}; hapus itu dulu`);
        if (d.faktur.length) throw new Error(`${d.nomor} sudah punya faktur ${daftarNomor(d.faktur)}; hapus itu dulu`);
        if (d.uangMuka.length) throw new Error(`${d.nomor} sudah punya uang muka ${daftarNomor(d.uangMuka)}; hapus itu dulu`);
        try {
          await tx.rencanaTermin.deleteMany({ where: { pesananId: id } });
          await tx.barisPesananPenjualan.deleteMany({ where: { pesananId: id } });
          await tx.pesananPenjualan.delete({ where: { id } });
        } catch (e) {
          if (galatMasihDipakai(e)) throw new Error(`${d.nomor} punya uang muka baru; muat ulang halaman lalu coba lagi`);
          throw e;
        }
        if (d.penawaranId) await tx.penawaranPenjualan.update({ where: { id: d.penawaranId }, data: { status: "DRAF" } });
        await catatLog(tx, pengguna, jenis, d.nomor, d.penawaranId ? "Pesanan dihapus; penawaran asal kembali menjadi draf" : "Pesanan dihapus");
        return;
      }
      case "pengiriman": {
        const d = await tx.pengirimanPesanan.findUniqueOrThrow({
          where: { id },
          include: { baris: { include: { barang: { select: { jenis: true, kode: true, nama: true } } } }, pesanan: { select: { nomor: true } }, faktur: true },
        });
        await kunciBarisPesananPenjualan(tx, d.pesananId, d.baris.map((b) => b.barisPesananId));
        await kunciStokBaris(tx, d.baris.filter((b) => b.barang.jenis === "BARANG"), d.gudangId, true);
        const fakturPesanan = await tx.fakturPenjualan.findMany({ where: { pesananId: d.pesananId }, select: { nomor: true, tanggal: true } });
        const fakturSetelah = fakturPesanan.filter((f) => f.tanggal >= d.tanggal);
        if (fakturSetelah.length) {
          throw new Error(`Faktur ${daftarNomor(fakturSetelah)} dibuat setelah ${d.nomor} dan sudah mengakui HPP-nya; hapus faktur itu dulu`);
        }
        const pemakai = await tx.fakturPenjualan.findMany({ where: { baris: { some: { konsumsiSj: { some: { barisPengiriman: { pengirimanId: id } } } } } }, select: { nomor: true } });
        if (pemakai.length) throw new Error(`Faktur ${daftarNomor(pemakai)} sudah mengakui HPP ${d.nomor}; hapus faktur itu dulu`);
        for (const b of urutBarang(d.baris)) {
          if (b.barang.jenis === "BARANG") {
            await tambahStok(tx, b.barangId, d.gudangId, D(b.jumlah));
            await ubahNilaiStok(tx, b.barangId, D(b.jumlah), kali(b.jumlah, b.hargaPokok));
          }
          await tx.barisPesananPenjualan.update({ where: { id: b.barisPesananId }, data: { jumlahTerkirim: { decrement: b.jumlah } } });
        }
        await tx.fakturPenjualan.updateMany({ where: { pengirimanId: id }, data: { pengirimanId: null } });
        await tx.barisPengiriman.deleteMany({ where: { pengirimanId: id } });
        await tx.pengirimanPesanan.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await segarkanStatusPesananPenjualan(tx, d.pesananId);
        await catatLog(tx, pengguna, jenis, d.nomor, `Stok dikembalikan ke gudang, progres pesanan ${d.pesanan.nomor} dikurangi, jurnal SJ dihapus`);
        return;
      }
      case "faktur": {
        const d = await tx.fakturPenjualan.findUniqueOrThrow({
          where: { id },
          include: {
            penerimaan: true,
            retur: true,
            baris: { orderBy: [{ urutan: "asc" }, { id: "asc" }], include: { barang: { select: { jenis: true } } } },
          },
        });
        if (d.penerimaan.length) throw new Error(`${d.nomor} sudah punya penerimaan ${daftarNomor(d.penerimaan)}; hapus itu dulu`);
        if (d.retur.length) throw new Error(`${d.nomor} sudah punya retur ${daftarNomor(d.retur)}; hapus itu dulu`);
        if (d.pesananId) await kunciBarisPesananPenjualan(tx, d.pesananId);
        const [fakturPesanan, sjPesanan, catatan] = await Promise.all([
          d.pesananId ? tx.fakturPenjualan.findMany({ where: { pesananId: d.pesananId }, select: { id: true, nomor: true, tanggal: true } }) : [],
          d.pesananId ? tx.pengirimanPesanan.findMany({ where: { pesananId: d.pesananId }, select: { id: true, nomor: true, tanggal: true } }) : [],
          tx.konsumsiSuratJalan.findMany({ where: { barisFaktur: { fakturId: id } }, orderBy: [{ barisPengirimanId: "asc" }, { id: "asc" }], include: { barisPengiriman: { select: { pengirimanId: true } } } }),
        ]);
        const lebihBaru = fakturPesanan.filter((f) => f.id !== id && f.tanggal > d.tanggal);
        if (lebihBaru.length) throw new Error(`Hapus faktur yang lebih baru dulu (${daftarNomor(lebihBaru)}) agar pengakuan HPP bisa dibalik urut`);
        const sjDikonsumsi = new Set(catatan.map((c) => c.barisPengiriman.pengirimanId));
        const sjSetelah = sjPesanan.filter((s) => s.tanggal > d.tanggal && !sjDikonsumsi.has(s.id));
        if (sjSetelah.length) throw new Error(`Surat jalan ${daftarNomor(sjSetelah)} dibuat setelah ${d.nomor}; hapus itu dulu`);
        for (const b of d.baris) {
          if (!d.pesananId) continue;
          const pesanTidakCocok = `Progres faktur baris pesanan lebih kecil dari jumlah ${d.nomor}; data pesanan tidak cocok, periksa dulu sebelum menghapus`;
          if (b.barisPesananId) {
            const { count } = await tx.barisPesananPenjualan.updateMany({ where: { id: b.barisPesananId, jumlahDifaktur: { gte: b.jumlah } }, data: { jumlahDifaktur: { decrement: b.jumlah } } });
            if (count !== 1) throw new Error(pesanTidakCocok);
            continue;
          }
          const kandidat = await tx.barisPesananPenjualan.findMany({
            where: { pesananId: d.pesananId, barangId: b.barangId },
            orderBy: [{ urutan: "desc" }, { id: "desc" }],
            select: { id: true, jumlahDifaktur: true },
          });
          if (kandidat.length === 0) continue;
          let sisa = D(b.jumlah);
          if (jumlahkan(kandidat.map((k) => k.jumlahDifaktur)).lt(sisa)) throw new Error(pesanTidakCocok);
          for (const k of kandidat) {
            if (sisa.lte(0)) break;
            const ambil = terkecil(D(k.jumlahDifaktur), sisa);
            if (ambil.lte(0)) continue;
            const { count } = await tx.barisPesananPenjualan.updateMany({ where: { id: k.id, jumlahDifaktur: { gte: ambil } }, data: { jumlahDifaktur: { decrement: ambil } } });
            if (count !== 1) throw new Error(pesanTidakCocok);
            sisa = sisa.minus(ambil);
          }
        }
        if (d.konsumsiSjTercatat) {
          await kunciBarisSuratJalan(tx, catatan.map((c) => c.barisPengirimanId));
          for (const c of catatan) {
            const { count } = await tx.barisPengiriman.updateMany({ where: { id: c.barisPengirimanId, jumlahDifaktur: { gte: c.jumlah } }, data: { jumlahDifaktur: { decrement: c.jumlah } } });
            if (count !== 1) throw new Error(`Catatan konsumsi ${d.nomor} tidak cocok dengan surat jalan (jumlah difaktur baris SJ lebih kecil); periksa integritas data sebelum menghapus`);
          }
        } else if (d.pesananId) {
          await kunciBarisSuratJalanPesanan(tx, d.pesananId);
          const adaFakturLain = fakturPesanan.some((f) => f.id !== id);
          const tercatat = new Map(
            (await tx.konsumsiSuratJalan.groupBy({ by: ["barisPengirimanId"], where: { barisPengiriman: { pengiriman: { pesananId: d.pesananId } } }, _sum: { jumlah: true } })).map((g) => [g.barisPengirimanId, D(g._sum.jumlah ?? 0)]),
          );
          for (const b of d.baris) {
            if (b.barang.jenis !== "BARANG") continue;
            let sisa = D(b.jumlah);
            let nilai = D(0);
            const batasNilai = D(b.nilaiTransit);
            const whereSj = b.barisPesananId ? { barisPesananId: b.barisPesananId, pengiriman: { pesananId: d.pesananId } } : { barangId: b.barangId, pengiriman: { pesananId: d.pesananId } };
            const barisSj = await tx.barisPengiriman.findMany({ where: whereSj, orderBy: [{ pengiriman: { tanggal: "desc" } }, { id: "desc" }] });
            for (const sj of barisSj) {
              if (sisa.lte(0)) break;
              if (adaFakturLain && nilai.gte(batasNilai)) break;
              let bisa = terkecil(D(sj.jumlahDifaktur).minus(tercatat.get(sj.id) ?? 0), sisa);
              const hargaPokok = D(sj.hargaPokok);
              if (adaFakturLain && hargaPokok.gt(0)) bisa = terkecil(bisa, batasNilai.minus(nilai).div(hargaPokok).toDecimalPlaces(2, Prisma.Decimal.ROUND_DOWN));
              if (bisa.lte(0)) continue;
              const { count } = await tx.barisPengiriman.updateMany({ where: { id: sj.id, jumlahDifaktur: { gte: bisa } }, data: { jumlahDifaktur: { decrement: bisa } } });
              if (count !== 1) throw new Error(`Surat jalan pesanan ${d.nomor} berubah saat dihapus; muat ulang halaman lalu coba lagi`);
              sisa = sisa.minus(bisa);
              nilai = nilai.plus(kali(bisa, hargaPokok));
            }
          }
        }
        const pemakaian = await tx.pemakaianUangMuka.findMany({ where: { fakturId: id } });
        for (const p of pemakaian) {
          await tx.uangMukaPelanggan.update({ where: { id: p.uangMukaId }, data: { jumlahDipakai: { decrement: p.jumlah } } });
        }
        await tx.pemakaianUangMuka.deleteMany({ where: { fakturId: id } });
        await tx.barisFakturPenjualan.deleteMany({ where: { fakturId: id } });
        await tx.fakturPenjualan.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await catatLog(tx, pengguna, jenis, d.nomor, pemakaian.length ? "Piutang, uang muka dipakai, pendapatan, PPN, dan HPP dibalik; progres faktur pesanan dikurangi" : "Piutang, pendapatan, PPN, dan HPP dibalik; progres faktur pesanan dikurangi");
        return;
      }
      case "penerimaan": {
        const d = await tx.penerimaanPenjualan.findUniqueOrThrow({ where: { id } });
        await kunciFakturPenjualan(tx, d.fakturId);
        await tx.penerimaanPenjualan.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await segarkanStatusFakturPenjualan(tx, d.fakturId);
        await catatLog(tx, pengguna, jenis, d.nomor, "Kas/bank dan piutang dibalik; status faktur dihitung ulang");
        return;
      }
      case "uangMuka": {
        const { pesananId } = await tx.uangMukaPelanggan.findUniqueOrThrow({ where: { id }, select: { pesananId: true } });
        await kunciUangMukaPesanan(tx, pesananId);
        const d = await tx.uangMukaPelanggan.findUniqueOrThrow({ where: { id }, include: { pemakaian: { include: { faktur: { select: { nomor: true } } } } } });
        if (D(d.jumlahDipakai).gt(0)) throw new Error(`${d.nomor} sudah dipakai faktur ${daftarNomor(d.pemakaian.map((p) => p.faktur))}; hapus faktur itu dulu`);
        await tx.uangMukaPelanggan.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await catatLog(tx, pengguna, jenis, d.nomor, "Kas/bank dan uang muka pelanggan dibalik");
        return;
      }
      case "returPenjualan": {
        const d = await tx.returPenjualan.findUniqueOrThrow({ where: { id }, include: { baris: { include: { barang: { select: { jenis: true } } } } } });
        await kunciFakturPenjualan(tx, d.fakturId);
        const pengembalian = await tx.pengembalianReturPenjualan.findMany({ where: { returId: id }, select: { nomor: true }, orderBy: { nomor: "asc" } });
        if (pengembalian.length) throw new Error(`${d.nomor} sudah punya pengembalian uang ${daftarNomor(pengembalian)}; hapus itu dulu`);
        const label = await labelBarang(tx, d.baris.map((b) => b.barangId));
        await kunciStokBaris(tx, d.baris.filter((b) => b.barang.jenis === "BARANG"), d.gudangId);
        for (const b of urutBarang(d.baris)) {
          if (b.barang.jenis === "BARANG") {
            await kurangiStok(tx, b.barangId, d.gudangId, D(b.jumlah), label.get(b.barangId) ?? b.barangId);
            await ubahNilaiStok(tx, b.barangId, D(b.jumlah).neg(), kali(b.jumlah, b.hargaPokok).neg());
          }
        }
        await tx.barisReturPenjualan.deleteMany({ where: { returId: id } });
        await tx.returPenjualan.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await segarkanStatusFakturPenjualan(tx, d.fakturId);
        await catatLog(tx, pengguna, jenis, d.nomor, "Barang retur dikeluarkan lagi dari gudang, jurnal retur dihapus, status faktur dihitung ulang");
        return;
      }
      case "pesananPembelian": {
        const d = await tx.pesananPembelian.findUniqueOrThrow({ where: { id }, include: { penerimaanBarang: true, faktur: true } });
        if (d.penerimaanBarang.length) throw new Error(`${d.nomor} sudah punya terima barang ${daftarNomor(d.penerimaanBarang)}; hapus itu dulu`);
        if (d.faktur.length) throw new Error(`${d.nomor} sudah punya faktur ${daftarNomor(d.faktur)}; hapus itu dulu`);
        await tx.barisPesananPembelian.deleteMany({ where: { pesananId: id } });
        await tx.pesananPembelian.delete({ where: { id } });
        await catatLog(tx, pengguna, jenis, d.nomor, "Pesanan pembelian dihapus");
        return;
      }
      case "penerimaanBarang": {
        const d = await tx.penerimaanBarang.findUniqueOrThrow({ where: { id }, include: { baris: { include: { barang: { select: { jenis: true } } } } } });
        await kunciBarisPesananPembelian(tx, d.pesananId);
        const label = await labelBarang(tx, d.baris.map((b) => b.barangId));
        await kunciStokBaris(tx, d.baris.filter((b) => b.barang.jenis === "BARANG"), d.gudangId);
        for (const b of urutBarang(d.baris)) {
          if (b.barang.jenis === "BARANG") {
            await kurangiStok(tx, b.barangId, d.gudangId, D(b.jumlah), label.get(b.barangId) ?? b.barangId);
            await ubahNilaiStok(tx, b.barangId, D(b.jumlah).neg(), kali(b.jumlah, b.hargaSatuan).neg());
          }
          await tx.barisPesananPembelian.update({ where: { id: b.barisPesananId }, data: { jumlahDiterima: { decrement: b.jumlah } } });
        }
        await tx.fakturPembelian.updateMany({ where: { penerimaanId: id }, data: { penerimaanId: null } });
        await tx.barisPenerimaanBarang.deleteMany({ where: { penerimaanId: id } });
        await tx.penerimaanBarang.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await segarkanStatusPesananPembelian(tx, d.pesananId);
        await catatLog(tx, pengguna, jenis, d.nomor, "Stok dikeluarkan lagi, progres pesanan dikurangi, jurnal TB dihapus");
        return;
      }
      case "fakturPembelian": {
        const d = await tx.fakturPembelian.findUniqueOrThrow({
          where: { id },
          include: { pembayaran: true, retur: true, baris: { include: { barang: { select: { jenis: true } } } }, pesanan: { include: { baris: true } } },
        });
        if (d.pembayaran.length) throw new Error(`${d.nomor} sudah punya pembayaran ${daftarNomor(d.pembayaran)}; hapus itu dulu`);
        if (d.retur.length) throw new Error(`${d.nomor} sudah punya retur ${daftarNomor(d.retur)}; hapus itu dulu`);
        if (d.pesananId) await kunciBarisPesananPembelian(tx, d.pesananId);
        await kunciBarangUrut(tx, d.baris.map((b) => b.barangId));
        for (const b of urutBarang(d.baris)) {
          if (d.pesananId) {
            const bp = d.pesanan?.baris.find((ol) => ol.barangId === b.barangId);
            if (bp) {
              await tx.barisPesananPembelian.update({ where: { id: bp.id }, data: { jumlahDifaktur: { decrement: b.jumlah } } });
              if (b.barang.jenis === "BARANG") await sesuaikanHargaRata(tx, b.barangId, kali(b.jumlah, D(b.harga).minus(bp.harga)).neg());
            }
          }
        }
        await tx.barisFakturPembelian.deleteMany({ where: { fakturId: id } });
        await tx.fakturPembelian.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await catatLog(tx, pengguna, jenis, d.nomor, "Hutang, PPN masukan, beban/persediaan dibalik; progres faktur pesanan dikurangi");
        return;
      }
      case "pembayaran": {
        const d = await tx.pembayaranPembelian.findUniqueOrThrow({ where: { id } });
        await kunciFakturPembelian(tx, d.fakturId);
        await tx.pembayaranPembelian.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await segarkanStatusFakturPembelian(tx, d.fakturId);
        await catatLog(tx, pengguna, jenis, d.nomor, "Kas/bank dan hutang dibalik; status faktur dihitung ulang");
        return;
      }
      case "returPembelian": {
        const d = await tx.returPembelian.findUniqueOrThrow({ where: { id }, include: { baris: { include: { barang: { select: { jenis: true } } } } } });
        await kunciFakturPembelian(tx, d.fakturId);
        const pengembalian = await tx.pengembalianReturPembelian.findMany({ where: { returId: id }, select: { nomor: true }, orderBy: { nomor: "asc" } });
        if (pengembalian.length) throw new Error(`${d.nomor} sudah punya pengembalian uang ${daftarNomor(pengembalian)}; hapus itu dulu`);
        await kunciStokBaris(tx, d.baris.filter((b) => b.barang.jenis === "BARANG"), d.gudangId, true);
        for (const b of urutBarang(d.baris)) {
          if (b.barang.jenis === "BARANG") {
            await tambahStok(tx, b.barangId, d.gudangId, D(b.jumlah));
            await ubahNilaiStok(tx, b.barangId, D(b.jumlah), kali(b.jumlah, b.hargaPokok));
          }
        }
        await tx.barisReturPembelian.deleteMany({ where: { returId: id } });
        await tx.returPembelian.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await segarkanStatusFakturPembelian(tx, d.fakturId);
        await catatLog(tx, pengguna, jenis, d.nomor, "Barang retur dikembalikan ke gudang, jurnal retur dihapus, status faktur dihitung ulang");
        return;
      }
      case "pengembalianReturPenjualan": {
        const { fakturId } = await tx.pengembalianReturPenjualan.findUniqueOrThrow({ where: { id }, select: { fakturId: true } });
        await kunciFakturPenjualan(tx, fakturId);
        const d = await tx.pengembalianReturPenjualan.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await catatLog(tx, pengguna, jenis, d.nomor, "Kas/bank dan piutang dibalik; uang retur kembali tercatat belum dikembalikan");
        return;
      }
      case "pengembalianReturPembelian": {
        const { fakturId } = await tx.pengembalianReturPembelian.findUniqueOrThrow({ where: { id }, select: { fakturId: true } });
        await kunciFakturPembelian(tx, fakturId);
        const d = await tx.pengembalianReturPembelian.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await catatLog(tx, pengguna, jenis, d.nomor, "Kas/bank dan hutang dibalik; uang retur kembali tercatat belum diterima");
        return;
      }
      case "antarPerusahaan": {
        const d = await tx.transaksiAntarPerusahaan.findUniqueOrThrow({ where: { id } });
        await tx.transaksiAntarPerusahaan.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalPemberiId);
        await hapusJurnal(tx, d.jurnalPenerimaId);
        await catatAktivitas(tx, pengguna, {
          aksi: "HAPUS",
          jenis: LABEL[jenis],
          nomor: d.nomor,
          keterangan: "Transaksi antar perusahaan dihapus; dua jurnal dibalik",
          modul: "antar-perusahaan",
          entitasId: id,
          meta: { pemberiId: d.pemberiId, penerimaId: d.penerimaId },
        });
        return;
      }
      case "talanganMitra": {
        const d = await tx.talanganMitra.findUniqueOrThrow({ where: { id }, include: { mitra: { select: { nama: true } } } });
        if (d.statusPersetujuan === "DISETUJUI") await pastikanTalanganBolehDihapus(tx, d);
        await tx.talanganMitra.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await catatAktivitas(tx, pengguna, {
          aksi: "HAPUS",
          jenis: LABEL[jenis],
          nomor: d.nomor,
          keterangan: d.jurnalId ? `Talangan ${format(d.jumlah)} dari ${d.mitra.nama} dibatalkan; beban dan hutang mitra dibalik` : `Draf talangan dihapus (status ${d.statusPersetujuan}); belum ada jurnal`,
          modul: "bagi-hasil",
          entitasId: id,
          meta: { proyekId: d.proyekId, mitraId: d.mitraId, jumlah: d.jumlah.toString() },
          perusahaanId: d.perusahaanId,
        });
        return;
      }
      case "pembayaranMitra": {
        const d = await tx.pembayaranMitra.findUniqueOrThrow({ where: { id }, include: { mitra: { select: { nama: true } } } });
        await tx.pembayaranMitra.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        const modal = d.jenis === "MODAL";
        await catatAktivitas(tx, pengguna, {
          aksi: "HAPUS",
          jenis: LABEL[jenis],
          nomor: d.nomor,
          keterangan: d.jurnalId
            ? `Pembayaran ${modal ? "modal" : "laba"} ${format(d.jumlah)} ke ${d.mitra.nama} dibatalkan; kas dan ${modal ? "hutang mitra" : "bagi hasil"} dibalik`
            : `Draf pembayaran dihapus (status ${d.statusPersetujuan}); belum ada jurnal`,
          modul: "bagi-hasil",
          entitasId: id,
          meta: { proyekId: d.proyekId, mitraId: d.mitraId, jenis: d.jenis, jumlah: d.jumlah.toString() },
          perusahaanId: d.perusahaanId,
        });
        return;
      }
      case "setoranPph21": {
        const d = await tx.setoranPph21.findUniqueOrThrow({ where: { id }, include: { jurnal: { include: { baris: true } } } });
        if (d.dibatalkanPada) throw new Error(`${d.nomor} sudah dibatalkan`);
        if (d.statusPersetujuan !== "DISETUJUI" || !d.jurnal) {
          await tx.setoranPph21.delete({ where: { id } });
          await catatLog(tx, pengguna, jenis, d.nomor, `Draf setoran PPh 21 masa ${d.masaPajak} dihapus (status ${d.statusPersetujuan})`);
          return;
        }
        const pembalik = await catatJurnal(
          tx,
          "SPB",
          `Pembatalan ${d.nomor} (${d.jurnal.nomor}) setoran PPh 21 masa ${d.masaPajak}`,
          "PENGGAJIAN",
          d.jurnal.baris.map((b) => ({ akunId: b.akunId, debit: D(b.kredit), kredit: D(b.debit), keterangan: `Pembalik: ${b.keterangan ?? d.jurnal!.nomor}`, proyekId: b.proyekId })),
          { tanggal: d.jurnal.tanggal, perusahaanId: d.perusahaanId },
        );
        await tx.setoranPph21.update({ where: { id }, data: { dibatalkanPada: new Date(), dibatalkanOlehNama: pengguna.nama, jurnalPembalikId: pembalik?.id ?? null } });
        await catatLog(tx, pengguna, jenis, d.nomor, `Setoran PPh 21 masa ${d.masaPajak} ${format(d.jumlah)} dibatalkan; jurnal ${d.jurnal.nomor} dibalik oleh ${pembalik?.nomor ?? "-"}`);
        return;
      }
      case "alokasiBiaya": {
        const d = await tx.alokasiBiayaProyek.findUniqueOrThrow({ where: { id }, include: { jurnal: { include: { baris: true } } } });
        if (d.dibatalkanPada) throw new Error(`${d.nomor} sudah dibatalkan`);
        if (d.statusPersetujuan !== "DISETUJUI" || !d.jurnal) {
          await tx.alokasiBiayaProyek.delete({ where: { id } });
          await catatLog(tx, pengguna, jenis, d.nomor, `Draf alokasi biaya proyek dihapus (status ${d.statusPersetujuan})`);
          return;
        }
        const pembalik = await catatJurnal(
          tx,
          "JU-ALBB",
          `Pembatalan ${d.nomor} (${d.jurnal.nomor}) alokasi biaya proyek`,
          "ALOKASI_PROYEK",
          d.jurnal.baris.map((b) => ({ akunId: b.akunId, debit: D(b.kredit), kredit: D(b.debit), keterangan: `Pembalik: ${b.keterangan ?? d.jurnal!.nomor}`, proyekId: b.proyekId })),
          { tanggal: d.jurnal.tanggal, perusahaanId: d.perusahaanId },
        );
        await tx.alokasiBiayaProyek.update({ where: { id }, data: { dibatalkanPada: new Date(), dibatalkanOlehNama: pengguna.nama, jurnalPembalikId: pembalik?.id ?? null } });
        await catatLog(tx, pengguna, jenis, d.nomor, `Alokasi biaya proyek ${format(d.jumlah)} dibatalkan; jurnal ${d.jurnal.nomor} dibalik oleh ${pembalik?.nomor ?? "-"}`);
        return;
      }
      case "jurnal": {
        const d = await tx.jurnal.findUniqueOrThrow({ where: { id } });
        pastikanHak(pengguna, d.sumber === "KAS_MASUK" ? "kas-masuk.hapus" : d.sumber === "KAS_KELUAR" ? "kas-keluar.hapus" : "jurnal.hapus");
        if (d.sumber === "PENUTUP") throw new Error(`${d.nomor} adalah jurnal penutup tahun; buka kembali tahun bukunya di Buku Besar › Tutup Buku`);
        if (!["MANUAL", "KAS_MASUK", "KAS_KELUAR"].includes(d.sumber)) {
          throw new Error(`${d.nomor} adalah jurnal otomatis; hapus lewat dokumen sumbernya`);
        }
        if (d.sumber !== "MANUAL") {
          const dokKas = await tx.dokumenKas.findUnique({ where: { jurnalId: id }, select: { id: true } });
          if (dokKas) {
            await BERKAS.dokumenKas.kunci(tx, dokKas.id, "hapus");
            const dk = await tx.dokumenKas.findUniqueOrThrow({ where: { id: dokKas.id } });
            pastikanHak(pengguna, dk.jenis === "MASUK" ? "kas-masuk.hapus" : "kas-keluar.hapus");
            if (dk.jurnalId !== id) throw new Error(`${d.nomor} sudah tidak menjadi jurnal dokumen kas ${dk.nomor}. Muat ulang halaman`);
            await tx.dokumenKas.delete({ where: { id: dk.id } });
            await hapusJurnal(tx, id);
            await catatLog(tx, pengguna, "dokumenKas", dk.nomor, `Dokumen kas dan jurnalnya (${d.nomor}) dihapus lewat menu jurnal`);
            return;
          }
        }
        await hapusJurnal(tx, id);
        await catatLog(tx, pengguna, jenis, d.nomor, `Jurnal ${d.sumber.toLowerCase().replace("_", " ")} dihapus${d.keterangan ? ` (${d.keterangan})` : ""}`);
        return;
      }
      case "dokumenKas": {
        const d = await tx.dokumenKas.findUniqueOrThrow({ where: { id } });
        pastikanHak(pengguna, d.jenis === "MASUK" ? "kas-masuk.hapus" : "kas-keluar.hapus");
        await tx.dokumenKas.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await catatLog(
          tx,
          pengguna,
          jenis,
          d.nomor,
          d.jurnalId ? "Dokumen kas dan jurnalnya dihapus" : `Draf dokumen kas dihapus (status ${d.statusPersetujuan}); belum ada jurnal`,
        );
        return;
      }
      case "penyesuaian": {
        const d = await tx.penyesuaianPersediaan.findUniqueOrThrow({ where: { id }, include: { baris: true } });
        if (d.statusPersetujuan !== "DISETUJUI") {
          await tx.barisPenyesuaianPersediaan.deleteMany({ where: { penyesuaianId: id } });
          await tx.penyesuaianPersediaan.delete({ where: { id } });
          await catatLog(tx, pengguna, jenis, d.nomor, `Draf penyesuaian dihapus (status ${d.statusPersetujuan}); stok dan jurnal tidak tersentuh`);
          return;
        }
        const label = await labelBarang(tx, d.baris.map((b) => b.barangId));
        await kunciStokUrut(tx, d.baris.filter((b) => !D(b.jumlahSesudah).equals(D(b.jumlahSebelum))).map((b) => ({ barangId: b.barangId, gudangId: d.gudangId, buatKosong: D(b.jumlahSesudah).lt(D(b.jumlahSebelum)) })));
        for (const b of d.baris) {
          const selisih = D(b.jumlahSesudah).minus(b.jumlahSebelum);
          if (selisih.gt(0)) await kurangiStok(tx, b.barangId, d.gudangId, selisih, label.get(b.barangId) ?? b.barangId);
          else if (selisih.lt(0)) await tambahStok(tx, b.barangId, d.gudangId, selisih.neg());
          await ubahNilaiStok(tx, b.barangId, selisih.neg(), kali(selisih, b.hargaSatuan).neg());
        }
        await tx.barisPenyesuaianPersediaan.deleteMany({ where: { penyesuaianId: id } });
        await tx.penyesuaianPersediaan.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await catatLog(tx, pengguna, jenis, d.nomor, "Selisih stok dibalik, jurnal penyesuaian dihapus");
        return;
      }
      case "pindahBarang": {
        const d = await tx.pindahBarang.findUniqueOrThrow({ where: { id }, include: { baris: true, gudangTujuan: true } });
        const label = await labelBarang(tx, d.baris.map((b) => b.barangId));
        await kunciStokUrut(tx, d.baris.flatMap((b) => [{ barangId: b.barangId, gudangId: d.gudangTujuanId }, { barangId: b.barangId, gudangId: d.gudangAsalId, buatKosong: true }]));
        for (const b of d.baris) {
          await kurangiStok(tx, b.barangId, d.gudangTujuanId, D(b.jumlah), `${label.get(b.barangId) ?? b.barangId} (gudang ${d.gudangTujuan.nama})`);
          await tambahStok(tx, b.barangId, d.gudangAsalId, D(b.jumlah));
        }
        await tx.barisPindahBarang.deleteMany({ where: { pindahId: id } });
        await tx.pindahBarang.delete({ where: { id } });
        await catatLog(tx, pengguna, jenis, d.nomor, "Stok dikembalikan ke gudang asal");
        return;
      }
      case "peminjamanBarang": {
        const d = await tx.peminjamanBarang.findUniqueOrThrow({ where: { id }, include: { baris: { include: { barang: { select: { kode: true } } } }, penyesuaian: { select: { nomor: true } } } });
        if (d.penyesuaian) throw new Error(`${d.nomor} sudah ditautkan ke ${d.penyesuaian.nomor}; hapus penyesuaian itu dulu bila memang salah`);
        await tx.peminjamanBarang.delete({ where: { id } });
        const ringkasBaris = d.baris.map((b) => `${b.barang.kode} ${b.jumlah} (kembali ${b.jumlahKembali})`).join(", ");
        await catatLog(tx, pengguna, jenis, d.nomor, `Pengambil ${d.namaPengambil}; ${ringkasBaris}${d.statusPersetujuan === "DISETUJUI" ? "; barang yang masih di luar kembali dihitung tersedia" : ""}`);
        return;
      }
      case "laporanKerusakan": {
        const d = await tx.laporanKerusakanBarang.findUniqueOrThrow({ where: { id }, include: { baris: { include: { barang: { select: { kode: true } } } }, penyesuaian: { select: { nomor: true } } } });
        if (d.penyesuaian) throw new Error(`${d.nomor} sudah ditautkan ke ${d.penyesuaian.nomor}; hapus penyesuaian itu dulu bila memang salah`);
        if (d.statusPersetujuan === "DISETUJUI") {
          await kunciStokBaris(tx, d.baris, d.gudangId, true);
          for (const b of d.baris) await tambahStok(tx, b.barangId, d.gudangId, D(b.jumlah));
        }
        await tx.laporanKerusakanBarang.delete({ where: { id } });
        const ringkasBaris = d.baris.map((b) => `${b.barang.kode} ${b.jumlah}`).join(", ");
        await catatLog(tx, pengguna, jenis, d.nomor, `Pelapor ${d.namaPelapor}; ${ringkasBaris}${d.statusPersetujuan === "DISETUJUI" ? "; stok dikembalikan" : ""}`);
        return;
      }
      case "pphFinal": {
        const d = await tx.pphFinalBulanan.findUniqueOrThrow({ where: { id }, include: { jurnal: { select: { nomor: true } } } });
        await tx.pphFinalBulanan.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await catatLog(tx, pengguna, jenis, d.jurnal?.nomor ?? d.periode, `PPh Final periode ${d.periode} dibatalkan; beban & hutang PPh Final dibalik`);
        return;
      }
      case "prive": {
        const d = await tx.prive.findUniqueOrThrow({ where: { id } });
        await tx.prive.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await catatLog(tx, pengguna, jenis, d.nomor, `Prive ${d.pemilikNama} ${d.jumlah} dibatalkan; kas dan akun prive dibalik`);
        return;
      }
      case "penggajian": {
        const d = await tx.penggajian.findUniqueOrThrow({ where: { id }, include: { jurnal: { include: { baris: true } }, jurnalPelunasan: { include: { baris: true } } } });
        if (d.dibatalkanPada) throw new Error(`${d.nomor} sudah dibatalkan`);
        const label = d.jenis === "HONOR_EVENT" ? `Honor Event ${d.nomor}` : `Penggajian periode ${d.bulan}`;
        if (d.jenis === "HONOR_EVENT") {
          const dipakai = await tx.barisPenggajian.findFirst({ where: { penggajianId: id, lunasLewatGaji: { dibatalkanPada: null } }, select: { lunasLewatGaji: { select: { nomor: true } } } });
          if (dipakai?.lunasLewatGaji) throw new Error(`${d.nomor} sudah dibayar lewat gaji ${dipakai.lunasLewatGaji.nomor}; batalkan gaji itu dulu`);
          if (d.jurnalPelunasanId) throw new Error(`${d.nomor} sudah dilunasi lewat ${d.jurnalPelunasan?.nomor ?? "jurnal pelunasan"}; Honor Event yang sudah dibayar tidak bisa dibatalkan`);
        }
        if (d.statusPersetujuan === "DISETUJUI" && d.jurnal) {
          const sekarang = new Date();
          if (D(d.totalPph21).gt(0)) {
            const setor = await setoranDisetujui(tx, d.perusahaanId, d.bulan);
            if (setor) throw new Error(`PPh 21 masa ${d.bulan} sudah disetor (${setor.nomor}); ${d.nomor} tidak bisa dibatalkan. Batalkan setorannya dulu atau koreksi lewat masa berikutnya`);
          }
          const balik = async (j: NonNullable<typeof d.jurnal>, judul: string) => {
            const periksa = await jagaTanpaProyek(tx, d.perusahaanId, j.tanggal, j.baris, "balik");
            const hasil = await catatJurnal(
              tx,
              "GJB",
              `Pembatalan ${d.nomor} (${j.nomor}) ${judul}`,
              "PENGGAJIAN",
              j.baris.map((b) => ({ akunId: b.akunId, debit: D(b.kredit), kredit: D(b.debit), keterangan: `Pembalik: ${b.keterangan ?? j.nomor}`, proyekId: b.proyekId })),
              { tanggal: j.tanggal, perusahaanId: d.perusahaanId },
            );
            await periksa();
            return hasil;
          };
          const pembalik = await balik(d.jurnal, d.jenis === "HONOR_EVENT" ? "honor event" : `penggajian ${d.bulan}`);
          const pembalikLunas = d.jurnalPelunasan ? await balik(d.jurnalPelunasan, "pelunasan honor") : null;
          const batalKe =
            (await tx.penggajian.count({
              where: d.jenis === "HONOR_EVENT" ? { jenis: "HONOR_EVENT", proyekId: d.proyekId, honorKe: d.honorKe, batalKe: { gt: 0 } } : { jenis: "GAJI_BULANAN", perusahaanId: d.perusahaanId, bulan: d.bulan, batalKe: { gt: 0 } },
            })) + 1;
          await tx.penggajian.update({
            where: { id },
            data: { dibatalkanPada: sekarang, dibatalkanOlehNama: pengguna.nama, jurnalPembalikId: pembalik?.id ?? null, batalKe, periode: `${d.periode}#batal${batalKe}` },
          });
          await tx.barisPenggajian.updateMany({ where: { lunasLewatGajiId: id }, data: { lunasLewatGajiId: null } });
          await tx.rekapKehadiranMasuk.updateMany({ where: { penggajianId: id }, data: { penggajianId: null } });
          await catatLog(
            tx,
            pengguna,
            jenis,
            d.nomor,
            `${label} dibatalkan (${d.totalDibayar} dibayar); jurnal ${d.jurnal.nomor} dibalik oleh ${pembalik?.nomor ?? "-"}${d.jurnalPelunasan ? `, pelunasan ${d.jurnalPelunasan.nomor} dibalik oleh ${pembalikLunas?.nomor ?? "-"}` : ""}`,
          );
          return;
        }
        await tx.barisPenggajian.deleteMany({ where: { penggajianId: id } });
        await tx.penggajian.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await catatLog(tx, pengguna, jenis, d.nomor, `${label} dibatalkan (${d.totalDibayar} dibayar); beban dan kas dibalik`);
        return;
      }
      case "aset": {
        const d = await tx.asetTetap.findUniqueOrThrow({ where: { id }, include: { penyusutan: true, pelepasan: true } });
        if (d.pelepasan) throw new Error(`${d.kode} sudah dilepas (${d.status}); hapus pelepasannya dulu`);
        if (d.penyusutan.length) throw new Error(`${d.kode} sudah punya ${d.penyusutan.length} penyusutan; hapus penyusutannya dulu`);
        await tx.asetTetap.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalPerolehanId);
        await catatLog(tx, pengguna, jenis, d.kode, d.jurnalPerolehanId ? "Aset dan jurnal perolehannya dihapus" : "Aset dihapus");
        return;
      }
      case "pelepasanAset": {
        const d = await tx.pelepasanAset.findUniqueOrThrow({ where: { id }, include: { aset: true, jurnal: { select: { nomor: true } } } });
        await tx.pelepasanAset.delete({ where: { id } });
        await hapusJurnal(tx, d.jurnalId);
        await tx.asetTetap.update({ where: { id: d.asetId }, data: { status: "AKTIF" } });
        await catatLog(tx, pengguna, jenis, d.jurnal?.nomor ?? d.aset.kode, `Pelepasan ${d.aset.kode} dibatalkan; aset kembali AKTIF, jurnal pelepasan dihapus`);
        return;
      }
      case "penyusutan": {
        const jurnal = await tx.jurnal.findUniqueOrThrow({ where: { id }, include: { penyusutanAset: { include: { aset: { include: { penyusutan: true } } } } } });
        if (jurnal.sumber !== "PENYUSUTAN") throw new Error(`${jurnal.nomor} bukan jurnal penyusutan`);
        for (const p of jurnal.penyusutanAset) {
          const lebihBaru = p.aset.penyusutan.filter((x) => x.periode > p.periode);
          if (lebihBaru.length) throw new Error(`${p.aset.kode} punya penyusutan periode lebih baru; hapus dari yang terbaru dulu`);
        }
        await tx.penyusutanAset.deleteMany({ where: { jurnalId: id } });
        await hapusJurnal(tx, id);
        await catatLog(tx, pengguna, jenis, jurnal.nomor, `Penyusutan ${jurnal.penyusutanAset.length} aset dibalik`);
        return;
      }
    }
  }, { timeout: BATAS_WAKTU_HAPUS });

  for (const jalur of JALUR[jenis]) revalidatePath(jalur);
  revalidatePath("/");
}

export async function hapusDokumenFormulir(jenis: JenisDokumen, id: string): Promise<StatusFormulir> {
  return jalankanFormulir(() => hapusDokumen(jenis, id));
}

const DAFTAR_SESUDAH_HAPUS: Partial<Record<JenisDokumen, string>> = {
  penawaran: "/penjualan/penawaran",
  pesanan: "/penjualan/pesanan",
  faktur: "/penjualan/faktur",
  uangMuka: "/penjualan/uang-muka",
  penerimaan: "/penjualan/penerimaan",
};

export async function hapusDokumenLaluKembaliFormulir(jenis: JenisDokumen, id: string): Promise<StatusFormulir> {
  const hasil = await jalankanFormulir(() => hapusDokumen(jenis, id));
  const tujuan = DAFTAR_SESUDAH_HAPUS[jenis];
  if (hasil.ok && !hasil.galat && tujuan) redirect(tujuan);
  return hasil;
}

