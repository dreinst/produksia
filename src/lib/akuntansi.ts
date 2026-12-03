import type { Prisma } from "@/prisma-klien/client";
import { nomorDokumenBerikutnya } from "@/lib/penomoran";
import { akunPemetaanTambahan, pastikanAkunMilik, pastikanAkunRinci } from "@/lib/baganAkun";
import { akarDari, keturunanDari, type AkunSaldo } from "@/lib/laporan";
import { nilaiBaris } from "@/lib/nilaiBaris";
import { pastikanTahunTerbuka } from "@/lib/tutupBuku";
import { D, kali, uang, jumlahkan, type Desimal } from "@/lib/uang";
import { pesanAkunPajakBelumDiatur } from "@/lib/pengaturanPerusahaan";

/*
 * Aturan posting jurnal otomatis. Semua fungsi dipanggil DI DALAM transaksi dokumen,
 * sehingga dokumen, mutasi stok, dan jurnal selalu tersimpan bersama atau batal bersama.
 *
 * Akun dipilih per baris: akun khusus di Barang (akunPendapatan/akunHpp/akunPersediaan/akunBeban)
 * bila diisi, kalau tidak memakai PemetaanAkun. Baris JASA tidak menyentuh persediaan/HPP.
 * Keterangan jurnal selalu memuat nomor dokumen agar jejaknya bisa ditelusuri dua arah.
 *
 * Satu jurnal = satu perusahaan (D1 §4.1): catatJurnal mewajibkan opsi.perusahaanId dan menolak akun milik perusahaan
 * lain. Pembungkus membaca perusahaan dari dokumen yang diterimanya (baris Prisma utuh sudah memuat kolom itu). Tiga
 * pembungkus yang dipanggil dengan objek literal (retur penjualan, retur pembelian, penyesuaian persediaan) menerima
 * perusahaanId opsional; bila kosong, perusahaan dibaca dari dokumen itu sendiri lewat nomornya (DESAIN.md G5).
 */

type Tx = Prisma.TransactionClient;
/**
 * `proyekId` baris (tahap 3): tidak diisi = ikut proyek kepala (opsi.proyekId), null = tanpa proyek, teks = proyek itu.
 * Laporan proyek membaca baris, jadi satu jurnal boleh membagi biayanya ke beberapa proyek.
 */
export type InputBarisJurnal = { akunId: string; debit: Desimal; kredit: Desimal; keterangan: string; proyekId?: string | null };
/** `frekuensi` hanya dipakai jurnal penjualan (mode event, D2 §3.2); kosong = 1. Jurnal pembelian tidak membacanya. */
export type BarisDokumen = { barangId: string; jumlah: Desimal; harga: Desimal; frekuensi?: Desimal };
export type SumberOtomatis =
  | "PENJUALAN"
  | "PEMBELIAN"
  | "PERSEDIAAN"
  | "ASET_TETAP"
  | "PENYUSUTAN"
  | "PENGGAJIAN"
  | "KAS_MASUK"
  | "KAS_KELUAR"
  | "SELISIH_KURS"
  | "ANTAR_PERUSAHAAN"
  | "MITRA_PROYEK"
  | "ALOKASI_PROYEK";

/** Nilai dokumen dalam mata uang transaksinya, disalin ke setiap baris jurnal sebagai jejak (buku besar tetap IDR). */
export type AsliMataUang = { mataUangId: string; kurs: Desimal };

/**
 * Pilihan saat mencatat jurnal otomatis.
 * `tanggal`: dipakai alur persetujuan supaya jurnal memakai TANGGAL DOKUMEN, bukan tanggal saat disetujui
 * (kalau tidak, laporan bisa bergeser periode hanya karena pemeriksa menyetujui terlambat).
 * `proyekId`: dimensi event, menjadi bawaan setiap baris yang tidak mengisi proyeknya sendiri.
 * `asli`: mata uang & kurs dokumen (lihat AsliMataUang).
 * `perusahaanId`: pemilik jurnal; wajib di catatJurnal (OpsiJurnalPerusahaan), di pembungkus diambil dari dokumen.
 */
export type OpsiJurnal = { tanggal?: Date; proyekId?: string | null; asli?: AsliMataUang | null; perusahaanId?: string };
export type OpsiJurnalPerusahaan = OpsiJurnal & { perusahaanId: string };

/** Dokumen yang jurnalnya dicatat pembungkus: pemiliknya menjadi pemilik jurnal. */
type Berperusahaan = { perusahaanId: string };

const NOL = D(0);

/**
 * Kunci pemetaan akun tambahan untuk management fee (D2 §4.2). Sama persis dengan bacaKunci("Pendapatan Fee
 * Manajemen") di halaman Pemetaan Akun, jadi pemilik cukup menambah peran itu tanpa kode UI baru. Ditaruh di sini,
 * bukan di dokumenPenjualan.ts, supaya akuntansi.ts tidak mengimpor dokumenPenjualan.ts (DESAIN L1).
 */
export const KUNCI_AKUN_FEE = "pendapatan-fee-manajemen";

type AkunPohon = Omit<AkunSaldo, "debit" | "kredit" | "saldo">;
type PemetaanOmzet = { diskonPenjualanId: string | null; pendapatanLainId: string | null };

/**
 * Akun di kelompok Diskon Penjualan dan Pendapatan Lain-lain dari daftar akun yang sudah dimuat: himpunan yang sama
 * dengan `bukanOmzet` di pajak.ts. Fungsi murni, dipakai jurnal faktur dan basis kas.
 */
export function idBukanOmzetDari(daftar: readonly AkunPohon[], m: PemetaanOmzet): Set<string> {
  const dasar: AkunSaldo[] = daftar.filter((a) => a.jenis === "PENDAPATAN").map((a) => ({ ...a, debit: NOL, kredit: NOL, saldo: NOL }));
  return new Set([...keturunanDari(dasar, akarDari(dasar, m.diskonPenjualanId ?? undefined)), ...keturunanDari(dasar, m.pendapatanLainId ?? null)]);
}

async function idBukanOmzet(tx: Tx, m: PemetaanOmzet): Promise<Set<string>> {
  const daftar = await tx.akun.findMany({ where: { jenis: "PENDAPATAN" }, select: { id: true, kode: true, nama: true, jenis: true, kelompok: true, indukId: true } });
  return idBukanOmzetDari(daftar, m);
}

export const PESAN_AKUN_FEE_BUKAN_RINCI = "Akun 'Pendapatan Fee Manajemen' di Pemetaan Akun harus akun rinci jenis Pendapatan";
export const PESAN_AKUN_FEE_BUKAN_OMZET = "Akun fee manajemen tidak boleh berada di kelompok Diskon Penjualan atau Pendapatan Lain-lain";

/**
 * Satu aturan akun fee untuk jurnal faktur (akunFeeManajemen) dan basis kas (tinjauan perbaikan P21 butir 3): akun
 * rinci jenis Pendapatan di luar kelompok Diskon Penjualan dan Pendapatan Lain-lain. Mengembalikan null bila sah,
 * selain itu pesan penolakannya.
 */
export function alasanAkunFeeTidakSah(akun: { id: string; jenis: string; kelompok: boolean }, bukanOmzet: ReadonlySet<string>): string | null {
  if (akun.jenis !== "PENDAPATAN" || akun.kelompok) return PESAN_AKUN_FEE_BUKAN_RINCI;
  if (bukanOmzet.has(akun.id)) return PESAN_AKUN_FEE_BUKAN_OMZET;
  return null;
}

/**
 * Akun pendapatan management fee (D2 §4.2): pemetaan tambahan KUNCI_AKUN_FEE, kalau tidak ada akun Pendapatan
 * Penjualan pemetaan (faktur ber-fee tidak terblokir). Akun pemetaan wajib lolos alasanAkunFeeTidakSah, supaya fee
 * selalu ikut omzet PPh Final.
 */
export async function akunFeeManajemen(tx: Tx, m: { pendapatanPenjualanId: string } & PemetaanOmzet): Promise<string> {
  const akun = await akunPemetaanTambahan(tx, KUNCI_AKUN_FEE);
  if (!akun) return m.pendapatanPenjualanId;
  // akun bukan rinci Pendapatan ditolak tanpa memuat daftar akun (urutan pemeriksaan sama dengan sebelumnya)
  const alasan = alasanAkunFeeTidakSah(akun, akun.jenis === "PENDAPATAN" && !akun.kelompok ? await idBukanOmzet(tx, m) : new Set());
  if (alasan) throw new Error(alasan);
  return akun.id;
}

export async function ambilPemetaanAkun(tx: Tx) {
  const pemetaan = await tx.pemetaanAkun.findUnique({ where: { id: "default" } });
  if (!pemetaan) {
    throw new Error(
      "Pemetaan akun belum diatur. Buka menu Pengaturan > Bagan Akun Standar (terapkan) atau Pemetaan Akun sebelum membuat transaksi ini.",
    );
  }
  return pemetaan;
}

type InfoBarang = {
  id: string;
  kode: string;
  nama: string;
  jenis: "BARANG" | "JASA";
  hargaBeli: Desimal;
  akunPendapatanId: string | null;
  akunHppId: string | null;
  akunPersediaanId: string | null;
  akunBebanId: string | null;
};

async function infoBarang(tx: Tx, daftarId: string[]): Promise<Map<string, InfoBarang>> {
  const daftar = await tx.barang.findMany({
    where: { id: { in: [...new Set(daftarId)] } },
    select: { id: true, kode: true, nama: true, jenis: true, hargaBeli: true, akunPendapatanId: true, akunHppId: true, akunPersediaanId: true, akunBebanId: true },
  });
  return new Map(daftar.map((b) => [b.id, { ...b, hargaBeli: D(b.hargaBeli) }]));
}

function ambilInfo(peta: Map<string, InfoBarang>, barangId: string): InfoBarang {
  const info = peta.get(barangId);
  if (!info) throw new Error("Barang tidak ditemukan");
  return info;
}

/** Galat akun pajak yang belum diatur, dengan nama perusahaan dokumen supaya pengguna tahu baris pengaturan mana yang diubah. */
async function galatAkunPajak(tx: Tx, label: string, perusahaanId: string): Promise<Error> {
  const p = await tx.perusahaan.findUnique({ where: { id: perusahaanId }, select: { nama: true } });
  return new Error(pesanAkunPajakBelumDiatur(label, p?.nama ?? perusahaanId));
}

/** Penjumlahan per akun (urutan sisip dipertahankan agar jurnal mudah dibaca). */
function pengumpul() {
  const peta = new Map<string, Desimal>();
  return {
    tambah(akunId: string, jumlah: Desimal) {
      if (jumlah.isZero()) return;
      peta.set(akunId, (peta.get(akunId) ?? NOL).plus(jumlah));
    },
    daftar(): [string, Desimal][] {
      return [...peta.entries()].filter(([, v]) => !v.isZero());
    },
  };
}

/**
 * Perusahaan dokumen untuk pembungkus G5: perusahaanId yang dikirim pemanggil, atau dibaca dari dokumen itu sendiri
 * lewat nomornya yang unik di transaksi yang sama.
 */
async function perusahaanDokumen(prefix: string, perusahaanId: string | undefined, baca: () => Promise<{ perusahaanId: string } | null>): Promise<string> {
  if (perusahaanId) return perusahaanId;
  const d = await baca();
  if (!d) throw new Error(`Jurnal otomatis ${prefix} tanpa perusahaan. Laporkan ke pengembang`);
  return d.perusahaanId;
}

/**
 * Proyek yang disimpan di kepala jurnal (Jurnal.proyekId, dipertahankan selama transisi): proyek bersama semua baris,
 * null bila baris memakai proyek berbeda atau ada baris tanpa proyek.
 */
export function proyekSeragam(daftar: readonly (string | null)[]): string | null {
  const pertama = daftar[0] ?? null;
  return pertama && daftar.every((p) => p === pertama) ? pertama : null;
}

/**
 * Proyek dimensi jurnal wajib ada dan milik perusahaan jurnal (keputusan user sesudah tahap 2 no. 1: aturan kepemilikan
 * proyek per perusahaan). Trigger DB baris_jurnal_proyek_sah dan jurnal_proyek_sah menjaga aturan yang sama.
 */
export async function pastikanProyekMilik(tx: Tx, proyekIds: readonly (string | null | undefined)[], perusahaanId: string): Promise<void> {
  const ids = [...new Set(proyekIds.filter((x): x is string => !!x))];
  if (ids.length === 0) return;
  const daftar = await tx.proyek.findMany({ where: { id: { in: ids } }, select: { id: true, kode: true, perusahaanId: true, perusahaan: { select: { nama: true } } } });
  if (daftar.length !== ids.length) throw new Error("Proyek/event tidak ditemukan");
  const salah = daftar.find((p) => p.perusahaanId !== perusahaanId);
  if (salah) {
    const pemilik = await tx.perusahaan.findUnique({ where: { id: perusahaanId }, select: { nama: true } });
    throw new Error(`Proyek ${salah.kode} milik ${salah.perusahaan.nama}; jurnal ${pemilik?.nama ?? perusahaanId} hanya boleh memakai proyek perusahaannya sendiri`);
  }
}

/** Membuat satu jurnal seimbang milik satu perusahaan; baris bernilai nol dibuang; akun kelompok dan akun milik perusahaan lain ditolak. */
export async function catatJurnal(
  tx: Tx,
  prefix: string,
  keterangan: string,
  sumber: SumberOtomatis,
  daftarBaris: InputBarisJurnal[],
  opsi: OpsiJurnalPerusahaan,
) {
  if (!opsi?.perusahaanId) throw new Error(`Jurnal otomatis ${prefix} tanpa perusahaan. Laporkan ke pengembang`);
  const baris = daftarBaris.filter((b) => !b.debit.isZero() || !b.kredit.isZero());
  if (baris.length === 0) return null;
  const totalDebit = jumlahkan(baris.map((b) => b.debit));
  const totalKredit = jumlahkan(baris.map((b) => b.kredit));
  if (!totalDebit.equals(totalKredit)) {
    throw new Error(`Jurnal otomatis ${prefix} tidak seimbang (debit ${totalDebit.toFixed(2)} vs kredit ${totalKredit.toFixed(2)}). Laporkan ke pengembang`);
  }
  await pastikanAkunRinci(tx, baris.map((b) => b.akunId));
  await pastikanAkunMilik(tx, baris.map((b) => b.akunId), opsi.perusahaanId);
  // dimensi proyek per baris: bawaan proyek kepala, baris boleh menimpanya (tahap 3)
  const proyekBaris = baris.map((b) => (b.proyekId === undefined ? (opsi.proyekId ?? null) : b.proyekId));
  await pastikanProyekMilik(tx, proyekBaris, opsi.perusahaanId);
  const proyekKepala = proyekSeragam(proyekBaris);
  const tanggal = opsi.tanggal ?? new Date();
  await pastikanTahunTerbuka(tx, tanggal);
  const nomor = await nomorDokumenBerikutnya(tx.jurnal, prefix);
  // Jejak mata uang asal: nilai baris (IDR) dibagi kurs = nilai dalam mata uang transaksi
  const asli = opsi.asli && opsi.asli.kurs.gt(0) ? opsi.asli : null;
  const jejak = (b: InputBarisJurnal) =>
    asli
      ? {
          mataUangAsliId: asli.mataUangId,
          kursAsli: asli.kurs,
          nilaiAsli: uang((b.debit.isZero() ? b.kredit : b.debit).div(asli.kurs)),
        }
      : {};
  return tx.jurnal.create({
    data: {
      nomor,
      tanggal,
      keterangan,
      sumber,
      perusahaanId: opsi.perusahaanId,
      // Satu baris Jurnal = sudah masuk buku besar; statusnya selalu DISETUJUI (lihat schema.prisma)
      statusPersetujuan: "DISETUJUI",
      ...(proyekKepala ? { proyekId: proyekKepala } : {}),
      baris: {
        create: baris.map((b, i) => ({ akunId: b.akunId, debit: b.debit, kredit: b.kredit, keterangan: b.keterangan, proyekId: proyekBaris[i], ...jejak(b) })),
      },
    },
  });
}

/**
 * Menandai jurnal dengan proyek/event asal dokumennya (dimensi Laba Rugi per event & LPJ). Baris yang belum berproyek
 * diberi proyek ini; baris yang sudah berproyek tidak diubah. Kepala jurnal mengikuti aturan proyekSeragam atas proyek
 * SEMUA baris (tinjauan akhir no. 8: jurnal berproyek X yang ditandai Y tetap X, bukan dikosongkan). Trigger
 * jurnal_proyek_ke_baris tidak menyalin kepala kosong ke baris.
 */
export async function tandaiProyek(tx: Tx, jurnal: { id: string } | null | undefined, proyekId: string | null | undefined) {
  if (!jurnal || !proyekId) return;
  const j = await tx.jurnal.findUniqueOrThrow({ where: { id: jurnal.id }, select: { perusahaanId: true, proyekId: true } });
  await pastikanProyekMilik(tx, [proyekId], j.perusahaanId);
  await tx.barisJurnal.updateMany({ where: { jurnalId: jurnal.id, proyekId: null }, data: { proyekId } });
  const baris = await tx.barisJurnal.findMany({ where: { jurnalId: jurnal.id }, select: { proyekId: true } });
  const kepala = proyekSeragam(baris.map((b) => b.proyekId));
  if (kepala !== j.proyekId) await tx.jurnal.update({ where: { id: jurnal.id }, data: { proyekId: kepala } });
}

/** Nilai pokok satu baris: hanya BARANG (jasa tidak punya persediaan). */
export function hargaPokokBaris(info: InfoBarang, jumlah: Desimal): Desimal {
  return info.jenis === "BARANG" ? kali(jumlah, info.hargaBeli) : NOL;
}

// ---------- Penjualan ----------

/**
 * Porsi "Barang Terkirim Belum Ditagih" yang dikonsumsi sebuah faktur, sudah dalam NILAI (rupiah),
 * bukan jumlah × harga pokok. Nilainya dihitung saat faktur dibuat (dari baris surat jalan yang
 * dikonsumsi) lalu disimpan di BarisFakturPenjualan.nilaiTransit, supaya jurnal HPP bisa dicatat
 * belakangan saat faktur disetujui tanpa perlu menghitung ulang harga pokok yang mungkin sudah berubah.
 */
export type KonsumsiTransit = { barangId: string; nilai: Desimal };

/** Baris surat jalan yang dinilai: harga pokok saat kirim dan porsi yang sudah lebih dulu difaktur. */
export type BarisKirim = { barangId: string; jumlah: Desimal; hargaPokok: Desimal; sudahDifaktur: Desimal };

/**
 * Surat Jalan: Cr Persediaan (qty × harga pokok saat kirim), nilai stok turun bersamaan dengan fisiknya.
 * Debitnya: HPP untuk porsi yang sudah difaktur lebih dulu, Barang Terkirim Belum Ditagih untuk sisanya
 * (diakui sebagai HPP nanti saat Faktur Penjualan mengonsumsinya).
 */
export async function catatJurnalPengiriman(tx: Tx, pengiriman: { nomor: string } & Berperusahaan, daftarBaris: BarisKirim[]) {
  const m = await ambilPemetaanAkun(tx);
  const peta = await infoBarang(tx, daftarBaris.map((b) => b.barangId));
  const persediaan = pengumpul(), hpp = pengumpul();
  let transit = NOL;
  for (const b of daftarBaris) {
    const info = ambilInfo(peta, b.barangId);
    if (info.jenis !== "BARANG") continue;
    const nilai = kali(b.jumlah, b.hargaPokok);
    const nilaiHpp = kali(b.sudahDifaktur, b.hargaPokok);
    persediaan.tambah(info.akunPersediaanId ?? m.persediaanId, nilai);
    hpp.tambah(info.akunHppId ?? m.hppId, nilaiHpp);
    transit = transit.plus(nilai.minus(nilaiHpp));
  }
  if (persediaan.daftar().length === 0) return null;
  if (transit.gt(0) && !m.barangTerkirimId) {
    throw new Error("Pemetaan akun 'Barang Terkirim Belum Ditagih' belum diatur (Pengaturan > Pemetaan Akun)");
  }
  const baris: InputBarisJurnal[] = [
    ...hpp.daftar().map(([akunId, v]) => ({ akunId, debit: v, kredit: NOL, keterangan: `HPP (sudah difaktur) ${pengiriman.nomor}` })),
    ...(transit.gt(0) && m.barangTerkirimId ? [{ akunId: m.barangTerkirimId, debit: transit, kredit: NOL, keterangan: `Barang terkirim ${pengiriman.nomor}` }] : []),
    ...persediaan.daftar().map(([akunId, v]) => ({ akunId, debit: NOL, kredit: v, keterangan: `Persediaan keluar ${pengiriman.nomor}` })),
  ];
  return catatJurnal(tx, "JU-SJ", `Surat Jalan ${pengiriman.nomor}`, "PENJUALAN", baris, { perusahaanId: pengiriman.perusahaanId });
}

/**
 * Faktur Penjualan: Dr Piutang (total − uang muka) / Cr Pendapatan per akun (bruto, Σ baris) (+ Cr PPN Keluaran).
 * Diskon faktur: Dr Diskon Penjualan (kontra-pendapatan) sehingga pendapatan bruto tetap terlihat; total = (Σ baris − diskon + fee) + PPN.
 * Nilai baris = nilaiBaris (jumlah × frekuensi × harga). Management fee > 0: Cr akun fee (akunFeeManajemen), masuk DPP.
 * HPP diakui untuk barang yang sudah dikirim: Dr HPP / Cr Barang Terkirim Belum Ditagih (nilai dari baris SJ).
 * Barang yang difaktur sebelum dikirim: HPP-nya diakui nanti saat Surat Jalan.
 */
export async function catatJurnalFakturPenjualan(
  tx: Tx,
  faktur: { nomor: string; total: Desimal | number | string; ppn?: Desimal | number | string; uangMuka?: Desimal | number | string; diskon?: Desimal | number | string; fee?: Desimal | number | string } & Berperusahaan,
  daftarBaris: BarisDokumen[],
  akunPpnKeluaranId?: string | null,
  konsumsiTransit: KonsumsiTransit[] = [],
  opsi: OpsiJurnal = {},
) {
  const m = await ambilPemetaanAkun(tx);
  const ppn = D(faktur.ppn ?? 0);
  if (ppn.gt(0) && !akunPpnKeluaranId) throw await galatAkunPajak(tx, "Akun PPN Keluaran", faktur.perusahaanId);
  // Uang muka pesanan yang dipakai: mengurangi piutang, membalik kewajiban Uang Muka Pelanggan
  const uangMuka = D(faktur.uangMuka ?? 0);
  if (uangMuka.gt(0) && !m.uangMukaPelangganId) throw new Error("Pemetaan akun 'Uang Muka Pelanggan' belum diatur (Pengaturan > Pemetaan Akun)");
  const diskon = D(faktur.diskon ?? 0);
  if (diskon.gt(0) && !m.diskonPenjualanId) throw new Error("Pemetaan akun 'Diskon Penjualan' belum diatur (Pengaturan > Pemetaan Akun)");
  // management fee (D2 §4.1): satu baris kredit akun fee bila fee > 0; fee 0 = larik baris identik dengan sebelumnya
  const fee = D(faktur.fee ?? 0);
  const akunFee = fee.gt(0) ? await akunFeeManajemen(tx, m) : null;
  const peta = await infoBarang(tx, [...daftarBaris.map((b) => b.barangId), ...konsumsiTransit.map((k) => k.barangId)]);
  const pendapatan = pengumpul(), hpp = pengumpul();
  for (const b of daftarBaris) {
    const info = ambilInfo(peta, b.barangId);
    // nilaiBaris = kali(jumlah, harga) bila frekuensi kosong atau 1
    pendapatan.tambah(info.akunPendapatanId ?? m.pendapatanPenjualanId, nilaiBaris(b));
  }
  let transit = NOL;
  for (const k of konsumsiTransit) {
    const info = ambilInfo(peta, k.barangId);
    hpp.tambah(info.akunHppId ?? m.hppId, k.nilai);
    transit = transit.plus(k.nilai);
  }
  if (transit.gt(0) && !m.barangTerkirimId) {
    throw new Error("Pemetaan akun 'Barang Terkirim Belum Ditagih' belum diatur (Pengaturan > Pemetaan Akun)");
  }
  const baris: InputBarisJurnal[] = [
    { akunId: m.piutangUsahaId, debit: D(faktur.total).minus(uangMuka), kredit: NOL, keterangan: `Piutang ${faktur.nomor}` },
    ...(uangMuka.gt(0) && m.uangMukaPelangganId ? [{ akunId: m.uangMukaPelangganId, debit: uangMuka, kredit: NOL, keterangan: `Uang muka dipakai ${faktur.nomor}` }] : []),
    ...(diskon.gt(0) && m.diskonPenjualanId ? [{ akunId: m.diskonPenjualanId, debit: diskon, kredit: NOL, keterangan: `Diskon ${faktur.nomor}` }] : []),
    ...pendapatan.daftar().map(([akunId, v]) => ({ akunId, debit: NOL, kredit: v, keterangan: `Pendapatan ${faktur.nomor}` })),
    ...(fee.gt(0) && akunFee ? [{ akunId: akunFee, debit: NOL, kredit: fee, keterangan: `Management fee ${faktur.nomor}` }] : []),
    ...(ppn.gt(0) && akunPpnKeluaranId ? [{ akunId: akunPpnKeluaranId, debit: NOL, kredit: ppn, keterangan: `PPN keluaran ${faktur.nomor}` }] : []),
    ...hpp.daftar().map(([akunId, v]) => ({ akunId, debit: v, kredit: NOL, keterangan: `HPP ${faktur.nomor}` })),
    ...(transit.gt(0) && m.barangTerkirimId ? [{ akunId: m.barangTerkirimId, debit: NOL, kredit: transit, keterangan: `Barang terkirim ditagih ${faktur.nomor}` }] : []),
  ];
  return catatJurnal(tx, "JU-FJ", `Faktur Penjualan ${faktur.nomor}`, "PENJUALAN", baris, { ...opsi, perusahaanId: faktur.perusahaanId });
}

/** Penerimaan Penjualan: Dr Kas/Bank pilihan / Cr Piutang. */
export async function catatJurnalPenerimaanPenjualan(
  tx: Tx,
  penerimaan: { nomor: string; akunId: string; jumlah: Desimal | number | string; potonganPajak?: Desimal | number | string } & Berperusahaan,
  nomorFaktur?: string,
  akunPph23DimukaId?: string | null,
) {
  const m = await ambilPemetaanAkun(tx);
  const jumlah = D(penerimaan.jumlah);
  const potongan = D(penerimaan.potonganPajak ?? 0);
  if (potongan.gt(0) && !akunPph23DimukaId) throw await galatAkunPajak(tx, "Akun Pajak Dibayar Dimuka (PPh 23)", penerimaan.perusahaanId);
  return catatJurnal(tx, "JU-TRM", `Penerimaan ${penerimaan.nomor}${nomorFaktur ? ` untuk ${nomorFaktur}` : ""}`, "PENJUALAN", [
    { akunId: penerimaan.akunId, debit: jumlah, kredit: NOL, keterangan: `Terima ${penerimaan.nomor}` },
    ...(potongan.gt(0) && akunPph23DimukaId ? [{ akunId: akunPph23DimukaId, debit: potongan, kredit: NOL, keterangan: `PPh 23 dipotong pelanggan ${penerimaan.nomor}` }] : []),
    { akunId: m.piutangUsahaId, debit: NOL, kredit: jumlah.plus(potongan), keterangan: `Pelunasan piutang ${nomorFaktur ?? penerimaan.nomor}` },
  ], { perusahaanId: penerimaan.perusahaanId });
}

/** Uang Muka Pelanggan (JU-UM): Dr Kas/Bank / Cr Uang Muka Pelanggan, kewajiban sampai dipakai faktur. */
export async function catatJurnalUangMuka(tx: Tx, uangMuka: { nomor: string; akunId: string; jumlah: Desimal | number | string } & Berperusahaan, nomorPesanan?: string) {
  const m = await ambilPemetaanAkun(tx);
  if (!m.uangMukaPelangganId) throw new Error("Pemetaan akun 'Uang Muka Pelanggan' belum diatur (Pengaturan > Pemetaan Akun)");
  const jumlah = D(uangMuka.jumlah);
  return catatJurnal(tx, "JU-UM", `Uang Muka ${uangMuka.nomor}${nomorPesanan ? ` untuk ${nomorPesanan}` : ""}`, "PENJUALAN", [
    { akunId: uangMuka.akunId, debit: jumlah, kredit: NOL, keterangan: `Terima DP ${uangMuka.nomor}` },
    { akunId: m.uangMukaPelangganId, debit: NOL, kredit: jumlah, keterangan: `Uang muka pelanggan ${uangMuka.nomor}` },
  ], { perusahaanId: uangMuka.perusahaanId });
}

/**
 * Retur Penjualan: kebalikan faktur, Dr Pendapatan per akun (bruto) / Cr Piutang; Dr Persediaan / Cr HPP untuk BARANG (nilai pokok saat ini).
 * Diskon faktur yang prorata ikut dibalik: Cr Diskon Penjualan. Fee faktur yang prorata ikut dibalik: Dr akun fee.
 */
export async function catatJurnalReturPenjualan(
  tx: Tx,
  retur: { nomor: string; total: Desimal; ppn?: Desimal; diskon?: Desimal; fee?: Desimal; perusahaanId?: string },
  daftarBaris: BarisDokumen[],
  akunPpnKeluaranId?: string | null,
) {
  const perusahaanId = await perusahaanDokumen("JU-RJ", retur.perusahaanId, () => tx.returPenjualan.findUnique({ where: { nomor: retur.nomor }, select: { perusahaanId: true } }));
  const m = await ambilPemetaanAkun(tx);
  const ppn = retur.ppn ?? NOL;
  if (ppn.gt(0) && !akunPpnKeluaranId) throw await galatAkunPajak(tx, "Akun PPN Keluaran", perusahaanId);
  const diskon = retur.diskon ?? NOL;
  if (diskon.gt(0) && !m.diskonPenjualanId) throw new Error("Pemetaan akun 'Diskon Penjualan' belum diatur (Pengaturan > Pemetaan Akun)");
  // fee faktur yang ikut dibalik prorata (D2 §4.1); akun fee yang berlaku saat retur dibuat
  const fee = retur.fee ?? NOL;
  const akunFee = fee.gt(0) ? await akunFeeManajemen(tx, m) : null;
  const peta = await infoBarang(tx, daftarBaris.map((b) => b.barangId));
  const pendapatan = pengumpul(), hpp = pengumpul(), persediaan = pengumpul();
  for (const b of daftarBaris) {
    const info = ambilInfo(peta, b.barangId);
    pendapatan.tambah(info.akunPendapatanId ?? m.pendapatanPenjualanId, nilaiBaris(b));
    const pokok = hargaPokokBaris(info, b.jumlah);
    persediaan.tambah(info.akunPersediaanId ?? m.persediaanId, pokok);
    hpp.tambah(info.akunHppId ?? m.hppId, pokok);
  }
  const baris: InputBarisJurnal[] = [
    ...pendapatan.daftar().map(([akunId, v]) => ({ akunId, debit: v, kredit: NOL, keterangan: `Retur ${retur.nomor}` })),
    ...(fee.gt(0) && akunFee ? [{ akunId: akunFee, debit: fee, kredit: NOL, keterangan: `Management fee dibalik ${retur.nomor}` }] : []),
    ...(ppn.gt(0) && akunPpnKeluaranId ? [{ akunId: akunPpnKeluaranId, debit: ppn, kredit: NOL, keterangan: `PPN keluaran dibalik ${retur.nomor}` }] : []),
    ...(diskon.gt(0) && m.diskonPenjualanId ? [{ akunId: m.diskonPenjualanId, debit: NOL, kredit: diskon, keterangan: `Diskon dibalik ${retur.nomor}` }] : []),
    { akunId: m.piutangUsahaId, debit: NOL, kredit: retur.total, keterangan: `Pengurangan piutang ${retur.nomor}` },
    ...persediaan.daftar().map(([akunId, v]) => ({ akunId, debit: v, kredit: NOL, keterangan: `Barang retur masuk ${retur.nomor}` })),
    ...hpp.daftar().map(([akunId, v]) => ({ akunId, debit: NOL, kredit: v, keterangan: `Koreksi HPP ${retur.nomor}` })),
  ];
  return catatJurnal(tx, "JU-RJ", `Retur Penjualan ${retur.nomor}`, "PENJUALAN", baris, { perusahaanId });
}

// ---------- Pembelian ----------

/**
 * Terima Barang: Dr Persediaan per akun (harga pesanan) / Cr Barang Diterima Belum Ditagih.
 * Dengan ini nilai persediaan di buku besar naik bersamaan dengan stok fisik, bukan menunggu faktur.
 * Baris JASA tidak dijurnal di sini (bebannya diakui saat Faktur Pembelian).
 */
export async function catatJurnalPenerimaanBarang(tx: Tx, penerimaan: { nomor: string } & Berperusahaan, daftarBaris: BarisDokumen[]) {
  const m = await ambilPemetaanAkun(tx);
  const peta = await infoBarang(tx, daftarBaris.map((b) => b.barangId));
  const persediaan = pengumpul();
  for (const b of daftarBaris) {
    const info = ambilInfo(peta, b.barangId);
    if (info.jenis !== "BARANG") continue;
    persediaan.tambah(info.akunPersediaanId ?? m.persediaanId, kali(b.jumlah, b.harga));
  }
  const daftar = persediaan.daftar();
  if (daftar.length === 0) return null;
  if (!m.barangBelumDitagihId) {
    throw new Error("Pemetaan akun 'Barang Diterima Belum Ditagih' belum diatur (Pengaturan > Pemetaan Akun)");
  }
  const total = jumlahkan(daftar.map(([, v]) => v));
  return catatJurnal(tx, "JU-TB", `Terima Barang ${penerimaan.nomor}`, "PEMBELIAN", [
    ...daftar.map(([akunId, v]) => ({ akunId, debit: v, kredit: NOL, keterangan: `Persediaan masuk ${penerimaan.nomor}` })),
    { akunId: m.barangBelumDitagihId, debit: NOL, kredit: total, keterangan: `Belum ditagih ${penerimaan.nomor}` },
  ], { perusahaanId: penerimaan.perusahaanId });
}

/**
 * Faktur Pembelian: BARANG → Dr Barang Diterima Belum Ditagih (harga pesanan) ± selisih harga ke Persediaan;
 * JASA → Dr Beban (akun barang / pemetaan bebanJasa / HPP); Cr Hutang Usaha (total faktur).
 */
export async function catatJurnalFakturPembelian(
  tx: Tx,
  faktur: { nomor: string; total: Desimal | number | string; ppn?: Desimal | number | string } & Berperusahaan,
  daftarBaris: BarisDokumen[],
  hargaPesanan: Map<string, Desimal>,
  akunPpnMasukanId?: string | null,
  opsi: OpsiJurnal = {},
) {
  const m = await ambilPemetaanAkun(tx);
  const ppn = D(faktur.ppn ?? 0);
  if (ppn.gt(0) && !akunPpnMasukanId) throw await galatAkunPajak(tx, "Akun PPN Masukan", faktur.perusahaanId);
  const peta = await infoBarang(tx, daftarBaris.map((b) => b.barangId));
  const belumDitagih = pengumpul(), selisihPersediaan = pengumpul(), beban = pengumpul();
  for (const b of daftarBaris) {
    const info = ambilInfo(peta, b.barangId);
    if (info.jenis === "BARANG") {
      const hargaDasar = hargaPesanan.get(b.barangId) ?? b.harga;
      belumDitagih.tambah("_", kali(b.jumlah, hargaDasar));
      selisihPersediaan.tambah(info.akunPersediaanId ?? m.persediaanId, kali(b.jumlah, b.harga.minus(hargaDasar)));
    } else {
      beban.tambah(info.akunBebanId ?? m.bebanJasaId ?? m.hppId, kali(b.jumlah, b.harga));
    }
  }
  const nilaiBelumDitagih = jumlahkan(belumDitagih.daftar().map(([, v]) => v));
  if (nilaiBelumDitagih.gt(0) && !m.barangBelumDitagihId) {
    throw new Error("Pemetaan akun 'Barang Diterima Belum Ditagih' belum diatur (Pengaturan > Pemetaan Akun)");
  }
  const baris: InputBarisJurnal[] = [
    ...(nilaiBelumDitagih.gt(0) && m.barangBelumDitagihId
      ? [{ akunId: m.barangBelumDitagihId, debit: nilaiBelumDitagih, kredit: NOL, keterangan: `Tagihan barang ${faktur.nomor}` }]
      : []),
    ...selisihPersediaan.daftar().map(([akunId, v]) => ({
      akunId,
      debit: v.gt(0) ? v : NOL,
      kredit: v.lt(0) ? v.neg() : NOL,
      keterangan: `Selisih harga faktur vs pesanan ${faktur.nomor}`,
    })),
    ...beban.daftar().map(([akunId, v]) => ({ akunId, debit: v, kredit: NOL, keterangan: `Jasa/beban ${faktur.nomor}` })),
    ...(ppn.gt(0) && akunPpnMasukanId ? [{ akunId: akunPpnMasukanId, debit: ppn, kredit: NOL, keterangan: `PPN masukan ${faktur.nomor}` }] : []),
    { akunId: m.utangUsahaId, debit: NOL, kredit: D(faktur.total), keterangan: `Hutang ${faktur.nomor}` },
  ];
  return catatJurnal(tx, "JU-FB", `Faktur Pembelian ${faktur.nomor}`, "PEMBELIAN", baris, { ...opsi, perusahaanId: faktur.perusahaanId });
}

/** Pembayaran Pembelian: Dr Hutang / Cr Kas/Bank pilihan. */
export async function catatJurnalPembayaranPembelian(
  tx: Tx,
  pembayaran: { nomor: string; akunId: string; jumlah: Desimal | number | string; potonganPajak?: Desimal | number | string } & Berperusahaan,
  nomorFaktur?: string,
  akunPph23DipotongId?: string | null,
) {
  const m = await ambilPemetaanAkun(tx);
  const jumlah = D(pembayaran.jumlah);
  const potongan = D(pembayaran.potonganPajak ?? 0);
  if (potongan.gt(0) && !akunPph23DipotongId) throw await galatAkunPajak(tx, "Akun Hutang PPh 23", pembayaran.perusahaanId);
  return catatJurnal(tx, "JU-BYR", `Pembayaran ${pembayaran.nomor}${nomorFaktur ? ` untuk ${nomorFaktur}` : ""}`, "PEMBELIAN", [
    { akunId: m.utangUsahaId, debit: jumlah.plus(potongan), kredit: NOL, keterangan: `Pelunasan hutang ${nomorFaktur ?? pembayaran.nomor}` },
    { akunId: pembayaran.akunId, debit: NOL, kredit: jumlah, keterangan: `Bayar ${pembayaran.nomor}` },
    ...(potongan.gt(0) && akunPph23DipotongId ? [{ akunId: akunPph23DipotongId, debit: NOL, kredit: potongan, keterangan: `PPh 23 dipotong ${pembayaran.nomor}` }] : []),
  ], { perusahaanId: pembayaran.perusahaanId });
}

/**
 * Retur Pembelian: Dr Hutang (harga faktur); BARANG → Cr Persediaan (harga pokok rata-rata saat ini),
 * selisih harga faktur vs pokok → Selisih Persediaan; JASA → Cr Beban.
 */
export async function catatJurnalReturPembelian(
  tx: Tx,
  retur: { nomor: string; total: Desimal; ppn?: Desimal; perusahaanId?: string },
  daftarBaris: BarisDokumen[],
  akunPpnMasukanId?: string | null,
) {
  const perusahaanId = await perusahaanDokumen("JU-RB", retur.perusahaanId, () => tx.returPembelian.findUnique({ where: { nomor: retur.nomor }, select: { perusahaanId: true } }));
  const m = await ambilPemetaanAkun(tx);
  const ppn = retur.ppn ?? NOL;
  if (ppn.gt(0) && !akunPpnMasukanId) throw await galatAkunPajak(tx, "Akun PPN Masukan", perusahaanId);
  const peta = await infoBarang(tx, daftarBaris.map((b) => b.barangId));
  const persediaan = pengumpul(), beban = pengumpul();
  let selisih = NOL;
  for (const b of daftarBaris) {
    const info = ambilInfo(peta, b.barangId);
    const nilaiFaktur = kali(b.jumlah, b.harga);
    if (info.jenis === "BARANG") {
      const pokok = hargaPokokBaris(info, b.jumlah);
      persediaan.tambah(info.akunPersediaanId ?? m.persediaanId, pokok);
      selisih = selisih.plus(nilaiFaktur.minus(pokok));
    } else {
      beban.tambah(info.akunBebanId ?? m.bebanJasaId ?? m.hppId, nilaiFaktur);
    }
  }
  if (!selisih.isZero() && !m.selisihPersediaanId) {
    throw new Error("Pemetaan akun 'Selisih Persediaan' belum diatur (Pengaturan > Pemetaan Akun)");
  }
  const baris: InputBarisJurnal[] = [
    { akunId: m.utangUsahaId, debit: retur.total, kredit: NOL, keterangan: `Pengurangan hutang ${retur.nomor}` },
    ...persediaan.daftar().map(([akunId, v]) => ({ akunId, debit: NOL, kredit: v, keterangan: `Barang keluar retur ${retur.nomor}` })),
    ...beban.daftar().map(([akunId, v]) => ({ akunId, debit: NOL, kredit: v, keterangan: `Koreksi beban ${retur.nomor}` })),
    ...(ppn.gt(0) && akunPpnMasukanId ? [{ akunId: akunPpnMasukanId, debit: NOL, kredit: ppn, keterangan: `PPN masukan dibalik ${retur.nomor}` }] : []),
    ...(!selisih.isZero() && m.selisihPersediaanId
      ? [{ akunId: m.selisihPersediaanId, debit: selisih.lt(0) ? selisih.neg() : NOL, kredit: selisih.gt(0) ? selisih : NOL, keterangan: `Selisih harga retur ${retur.nomor}` }]
      : []),
  ];
  return catatJurnal(tx, "JU-RB", `Retur Pembelian ${retur.nomor}`, "PEMBELIAN", baris, { perusahaanId });
}

// ---------- Persediaan & Aset Tetap ----------

/** Penyesuaian stok: naik → Dr Persediaan / Cr akun lawan; turun → Dr akun lawan / Cr Persediaan (nilai = selisih × harga satuan). */
export async function catatJurnalPenyesuaianPersediaan(
  tx: Tx,
  penyesuaian: { nomor: string; akunLawanId: string; keterangan?: string | null; perusahaanId?: string },
  daftarBaris: { barangId: string; selisih: Desimal; hargaSatuan: Desimal }[],
  opsi: OpsiJurnal = {},
) {
  const perusahaanId = await perusahaanDokumen("JU-PS", penyesuaian.perusahaanId ?? opsi.perusahaanId, () =>
    tx.penyesuaianPersediaan.findUnique({ where: { nomor: penyesuaian.nomor }, select: { perusahaanId: true } }),
  );
  const m = await ambilPemetaanAkun(tx);
  const peta = await infoBarang(tx, daftarBaris.map((b) => b.barangId));
  const persediaan = pengumpul();
  for (const b of daftarBaris) {
    const info = ambilInfo(peta, b.barangId);
    persediaan.tambah(info.akunPersediaanId ?? m.persediaanId, kali(b.selisih, b.hargaSatuan));
  }
  const daftar = persediaan.daftar();
  const total = jumlahkan(daftar.map(([, v]) => v));
  const baris: InputBarisJurnal[] = [
    ...daftar.map(([akunId, v]) => ({
      akunId,
      debit: v.gt(0) ? v : NOL,
      kredit: v.lt(0) ? v.neg() : NOL,
      keterangan: `Penyesuaian persediaan ${penyesuaian.nomor}`,
    })),
    { akunId: penyesuaian.akunLawanId, debit: total.lt(0) ? total.neg() : NOL, kredit: total.gt(0) ? total : NOL, keterangan: `Lawan penyesuaian ${penyesuaian.nomor}` },
  ];
  return catatJurnal(tx, "JU-PS", `Penyesuaian Persediaan ${penyesuaian.nomor}${penyesuaian.keterangan ? `: ${penyesuaian.keterangan}` : ""}`, "PERSEDIAAN", baris, { ...opsi, perusahaanId });
}

/** Perolehan aset tetap: Dr Akun Aset / Cr Kas-Bank atau Hutang. */
export async function catatJurnalPerolehanAset(
  tx: Tx,
  aset: { kode: string; nama: string; hargaPerolehan: Desimal; akunAsetId: string; akunPembayaranId: string } & Berperusahaan,
  opsi: OpsiJurnal = {},
) {
  return catatJurnal(
    tx,
    "JU-AT",
    `Perolehan aset ${aset.kode} ${aset.nama}`,
    "ASET_TETAP",
    [
      { akunId: aset.akunAsetId, debit: aset.hargaPerolehan, kredit: NOL, keterangan: `Perolehan ${aset.kode}` },
      { akunId: aset.akunPembayaranId, debit: NOL, kredit: aset.hargaPerolehan, keterangan: `Pembayaran aset ${aset.kode}` },
    ],
    { ...opsi, perusahaanId: aset.perusahaanId },
  );
}
