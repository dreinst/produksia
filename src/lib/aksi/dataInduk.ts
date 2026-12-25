"use server";

import { revalidatePath } from "next/cache";
import { catatPerubahanRekening, type Rekening } from "@/lib/rekening";
import { redirect } from "next/navigation";
import type { Prisma } from "@/prisma-klien/client";
import { hapusPemasok, simpanPemasok } from "@/lib/pemasok";
import { db } from "@/lib/db";
import { wajibRupiah } from "@/lib/mataUang";
import { galatMasihDipakai, jalankanFormulir, kodeSqlState, type StatusFormulir } from "@/lib/statusFormulir";
import { BIDANG_HARGA_BARANG, BIDANG_PERUSAHAAN, ambilKonfigurasiEntitas, type KonfigurasiEntitas } from "@/lib/konfigurasiDataInduk";
import { wajibHakAksi } from "@/lib/otentikasi";
import { PESAN_AKUN_BARANG_DITOLAK, PESAN_BARANG_HANYA_TAMBAH, PESAN_HARGA_DITOLAK, PESAN_JASA_DITOLAK, bolehLihatHarga, hakDataInduk, hanyaTambahBarang, labelHak, punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { D, bacaUang, format, uang, type Desimal } from "@/lib/uang";
import { pastikanAkunRinci } from "@/lib/baganAkun";
import { catatJurnalPenyesuaianPersediaan } from "@/lib/akuntansi";
import { kunciBarangUrut, perbaruiHargaRata } from "@/lib/stok";
import { nomorDokumenTerkunci } from "@/lib/penomoran";
import { dataLangsungDisetujui, persetujuanWajib, dataDraf } from "@/lib/persetujuan";
import { NILAI_BERSAMA, PERUSAHAAN_UTAMA, pastikanAkunMilik, pastikanGudangMilik, pastikanTerakses, PESAN_DATA_TIDAK_ADA } from "@/lib/perusahaan";
import { LABEL_STATUS_PROYEK, statusProyekSah, validasiProyek } from "@/lib/proyek";
import { catatAktivitas } from "@/lib/log";
import { catatPerubahanHarga, kunciKatalog, perbaruiPaketPemakai } from "@/lib/katalog";
import { wajibPengajuan } from "@/lib/pengajuanPerubahan";
import { buatPengajuanPerubahan } from "@/lib/ajukanPerubahan";
import { DAFTAR_JENIS_KARYAWAN, rapikanNik, rapikanNpwp, rapikanPtkp, rapikanRekening, rapikanTelepon } from "@/lib/karyawan";
import { ENTITAS_BERPEMILIK, KOLOM_AKUN_BARANG, pemakaianBarang, periksaPemilik, type DataLama } from "@/lib/pemilikDataInduk";

const BATAS_NILAI = uang("9999999999999999.99");

type DelegasiPrisma = {
  create: (args: { data: Record<string, unknown> }) => Promise<unknown>;
  update: (args: { where: { id: string }; data: Record<string, unknown> }) => Promise<unknown>;
  delete: (args: { where: { id: string } }) => Promise<unknown>;
};

function delegasi(model: string): DelegasiPrisma {
  return (db as unknown as Record<string, DelegasiPrisma>)[model];
}

type DelegasiValidasi = {
  count: (args: { where: Record<string, unknown> }) => Promise<number>;
};

function delegasiValidasi(model: string): DelegasiValidasi {
  return (db as unknown as Record<string, DelegasiValidasi>)[model];
}

type DelegasiBacaSatu = { findUnique: (args: { where: { id: string } }) => Promise<Record<string, unknown> | null> };

function delegasiBacaSatu(model: string): DelegasiBacaSatu {
  return (db as unknown as Record<string, DelegasiBacaSatu>)[model];
}

async function konfigurasiDenganHak(slug: string): Promise<{ config: KonfigurasiEntitas; pengguna: PenggunaSesi }> {
  const config = ambilKonfigurasiEntitas(slug);
  if (!config) throw new Error(`Entitas tidak dikenal: ${slug}`);
  const pengguna = await wajibHakAksi(hakDataInduk(slug).tulis);
  return { config, pengguna };
}

async function catatBaganAkun(pengguna: PenggunaSesi, aksi: string, nomor: string, keterangan: string) {
  await db.logAktivitas.create({
    data: { penggunaId: pengguna.id === "skrip-uji" ? null : pengguna.id, penggunaNama: pengguna.nama, aksi, jenis: "Bagan Akun", nomor, keterangan },
  });
}

async function bacaData(config: KonfigurasiEntitas, dataFormulir: FormData, untukUbah: boolean) {
  const data: Record<string, unknown> = {};
  for (const bidang of config.bidang) {
    if (bidang.virtual) continue;
    const mentah = dataFormulir.get(bidang.nama);
    const nilai = typeof mentah === "string" ? mentah.trim() : "";
    if (bidang.nama === BIDANG_PERUSAHAAN) {
      if (!dataFormulir.has(bidang.nama)) continue;
      if (nilai === NILAI_BERSAMA) {
        if (!bidang.pilihanBersama) throw new Error(`${bidang.label} tidak valid`);
        data[bidang.nama] = null;
        continue;
      }
      if (nilai) {
        data[bidang.nama] = nilai;
        continue;
      }
    }
    if (bidang.jenis === "boolean") {
      data[bidang.nama] = mentah === "on";
      continue;
    }

    if (!nilai) {
      if (bidang.wajib) throw new Error(`${bidang.label} wajib diisi`);
      if (untukUbah) data[bidang.nama] = bidang.nilaiBawaan ?? null;
      continue;
    }
    if (bidang.jenis === "number") {
      if (Number.isNaN(Number(nilai))) throw new Error(`${bidang.label} harus berupa angka`);
      const angka = uang(nilai);
      if (angka.isNegative()) throw new Error(`${bidang.label} tidak boleh negatif`);
      if (angka.gt(BATAS_NILAI)) throw new Error(`${bidang.label} melebihi batas nilai yang wajar`);
      data[bidang.nama] = angka;
      continue;
    }
    if (bidang.jenis === "date") {
      const tanggal = new Date(`${nilai}T00:00:00`);
      if (Number.isNaN(tanggal.getTime())) throw new Error(`${bidang.label} harus berupa tanggal`);
      data[bidang.nama] = tanggal;
      continue;
    }
    if (bidang.jenis === "select" && bidang.opsi) {
      const { model, bidangNilai, where } = bidang.opsi;
      const cocok = await delegasiValidasi(model).count({ where: { [bidangNilai]: nilai, ...where } });
      if (cocok === 0) throw new Error(`${bidang.label} tidak valid`);
    }
    data[bidang.nama] = nilai;
  }
  return data;
}

const PANJANG_DESKRIPSI_BARANG = 3000;

function validasiKhusus(slug: string, data: Record<string, unknown>): void {
  if (slug === "proyek") validasiProyek(data);
  if (slug === "karyawan") rapikanDataKaryawan(data);
  if (slug === "barang" && typeof data.deskripsi === "string" && data.deskripsi.length > PANJANG_DESKRIPSI_BARANG) {
    throw new Error(`Deskripsi katalog maksimal ${PANJANG_DESKRIPSI_BARANG} karakter`);
  }
}

function pastikanKolomAbsenTetap(lama: Record<string, unknown>, data: Record<string, unknown>): void {
  if (lama.absenUserId == null) return;
  const berubah = ["nama", "telepon", "bankRekening", "bankAtasNama"].filter((k) => k in data && (data[k] ?? null) !== (lama[k] ?? null));
  if (berubah.length) throw new Error(`Nama, nomor HP, dan rekening crew ini dikelola aplikasi absen; ubah di sana (${berubah.join(", ")})`);
}

function rapikanDataKaryawan(data: Record<string, unknown>): void {
  const atur = (k: string, f: (v: string | null) => string | null) => {
    if (k in data) data[k] = f(typeof data[k] === "string" ? (data[k] as string) : null);
  };
  atur("telepon", rapikanTelepon);
  atur("nik", rapikanNik);
  atur("npwp", rapikanNpwp);
  atur("statusPtkp", rapikanPtkp);
  atur("bankRekening", rapikanRekening);
  if ("jenis" in data && data.jenis !== null && !(DAFTAR_JENIS_KARYAWAN as readonly unknown[]).includes(data.jenis)) throw new Error("Jenis karyawan harus INHOUSE atau FREELANCE");
  if ("jenis" in data && data.jenis === null) data.jenis = "INHOUSE";
}

async function buatBarangDenganJumlahAwal(pengguna: PenggunaSesi, data: Record<string, unknown>, dataFormulir: FormData, setelahBuat: SetelahBuatBarang | null): Promise<boolean> {
  const jumlahAwalMentah = dataFormulir.get("jumlahAwal");
  if (typeof jumlahAwalMentah !== "string" || !jumlahAwalMentah.trim()) return false;
  const jumlahAwal = bacaUang(jumlahAwalMentah, "Jumlah Awal", { allowZero: true });
  if (jumlahAwal.isZero()) return false;
  if (data.jenis === "JASA") throw new Error("Jasa tidak punya stok; kosongkan Jumlah Awal");

  const gudangAwalId = String(dataFormulir.get("gudangAwalId") ?? "");
  const akunLawanAwalId = String(dataFormulir.get("akunLawanAwalId") ?? "");
  if (!gudangAwalId) throw new Error("Gudang untuk Jumlah Awal wajib dipilih");
  if (!akunLawanAwalId) throw new Error("Akun Lawan Jumlah Awal wajib dipilih (mis. Modal)");
  await pastikanAkunRinci(db, [akunLawanAwalId]);

  const hargaSatuan = (data.hargaBeli as Desimal | undefined) ?? D(0);
  if (hargaSatuan.lte(0)) throw new Error("Isi Harga Beli lebih dulu untuk menghitung nilai Jumlah Awal");

  const perluPersetujuan = await persetujuanWajib(db);

  await db.$transaction(async (tx) => {
    await isiKodeOtomatis(tx, data);
    const barang = await tx.barang.create({ data: data as Prisma.BarangCreateInput });
    if (setelahBuat) await setelahBuat(tx, barang);
    const perusahaanId = barang.perusahaanId ?? PERUSAHAAN_UTAMA;
    await pastikanGudangMilik(tx, [gudangAwalId], perusahaanId);
    await pastikanAkunMilik(tx, [akunLawanAwalId], perusahaanId);
    if (!perluPersetujuan) {
      await tx.stokBarang.upsert({
        where: { barangId_gudangId: { barangId: barang.id, gudangId: gudangAwalId } },
        create: { barangId: barang.id, gudangId: gudangAwalId, jumlah: jumlahAwal },
        update: { jumlah: jumlahAwal },
      });
      await perbaruiHargaRata(tx, barang.id, jumlahAwal, hargaSatuan, true);
    }
    const nomor = await nomorDokumenTerkunci(tx, tx.penyesuaianPersediaan, "PS");
    const keterangan = `Jumlah awal saat barang ${barang.kode} dibuat`;
    const penyesuaian = await tx.penyesuaianPersediaan.create({
      data: {
        nomor,
        gudangId: gudangAwalId,
        akunLawanId: akunLawanAwalId,
        keterangan,
        perusahaanId,
        ...(perluPersetujuan ? dataDraf(pengguna) : dataLangsungDisetujui(pengguna)),
        baris: { create: [{ barangId: barang.id, jumlahSebelum: D(0), jumlahSesudah: jumlahAwal, hargaSatuan }] },
      },
    });
    if (perluPersetujuan) return;
    const jurnal = await catatJurnalPenyesuaianPersediaan(tx, { nomor, akunLawanId: akunLawanAwalId, keterangan, perusahaanId }, [{ barangId: barang.id, selisih: jumlahAwal, hargaSatuan }]);
    if (jurnal) await tx.penyesuaianPersediaan.update({ where: { id: penyesuaian.id }, data: { jurnalId: jurnal.id } });
  });

  revalidatePath("/persediaan");
  revalidatePath("/persediaan/penyesuaian");
  if (perluPersetujuan) revalidatePath("/persetujuan");
  return true;
}

const KODE_OTOMATIS = "\u0000otomatis";

async function isiKodeOtomatis(tx: Prisma.TransactionClient, data: Record<string, unknown>): Promise<void> {
  if (data.kode !== KODE_OTOMATIS) return;
  await kunciKatalog(tx);
  const awalan = data.jenis === "JASA" ? "JSA-" : "BRG-";
  const ada = await tx.barang.findMany({ where: { kode: { startsWith: awalan } }, select: { kode: true } });
  const terbesar = ada.reduce((m, b) => {
    const sisa = b.kode.slice(awalan.length);
    return /^\d{1,9}$/.test(sisa) ? Math.max(m, Number(sisa)) : m;
  }, 0);
  data.kode = `${awalan}${String(terbesar + 1).padStart(3, "0")}`;
}

type BarangRingkas = { id: string; kode: string; nama: string; perusahaanId: string | null };
type SetelahBuatBarang = (tx: Prisma.TransactionClient, barang: BarangRingkas) => Promise<unknown>;

function pisahkanHargaMinimum(pengguna: PenggunaSesi, data: Record<string, unknown>, sekarang: Desimal): Desimal | null {
  if (!wajibPengajuan(pengguna) || data.hargaMinimum === undefined) return null;
  const diminta = D(data.hargaMinimum as Desimal);
  delete data.hargaMinimum;
  return diminta.eq(sekarang) ? null : diminta;
}

async function jagaBidangBerhak(config: KonfigurasiEntitas, pengguna: PenggunaSesi, dataFormulir: FormData, data: Record<string, unknown>, id: string | null) {
  const terkunci = config.bidang.filter((b) => b.hakUbah && !punyaHak(pengguna, b.hakUbah));
  if (terkunci.length === 0) return;
  const lama = id ? ((await delegasiBacaSatu(config.model).findUnique({ where: { id } })) as Record<string, unknown> | null) : null;
  for (const b of terkunci) {
    if (!dataFormulir.has(b.nama) || data[b.nama] === undefined) {
      delete data[b.nama];
      continue;
    }
    const asal = id ? lama?.[b.nama] : (b.nilaiBawaan ?? null);
    const baru = data[b.nama];
    const sama = b.jenis === "number" ? D((baru ?? 0) as Desimal).eq(D((asal ?? 0) as Desimal)) : String(baru ?? "") === String(asal ?? "");
    if (!sama) throw new Error(`${b.label} hanya bisa diisi pengguna dengan hak "${labelHak(b.hakUbah!)}"`);
    delete data[b.nama];
  }
}

function jagaHargaPeranTanpaHarga(slug: string, pengguna: PenggunaSesi, dataFormulir: FormData, data: Record<string, unknown>): void {
  if (slug !== "barang" || bolehLihatHarga(pengguna)) return;
  if (BIDANG_HARGA_BARANG.some((nama) => dataFormulir.has(nama))) throw new Error(PESAN_HARGA_DITOLAK);
  const jumlahAwal = dataFormulir.get("jumlahAwal");
  if (typeof jumlahAwal === "string" && jumlahAwal.trim() && Number(jumlahAwal) !== 0) {
    throw new Error("Jumlah Awal dinilai dengan harga pokok yang diisi Admin atau Pemilik. Simpan barangnya dulu, lalu catat stoknya lewat Penyesuaian Stok setelah harga pokoknya ditetapkan.");
  }
  for (const nama of BIDANG_HARGA_BARANG) delete data[nama];
}

function jagaTambahBarangTerbatas(slug: string, pengguna: PenggunaSesi, dataFormulir: FormData, data: Record<string, unknown> | null): void {
  if (slug !== "barang" || !hanyaTambahBarang(pengguna)) return;
  if (KOLOM_AKUN_BARANG.some((k) => dataFormulir.has(k))) throw new Error(PESAN_AKUN_BARANG_DITOLAK);
  if (!data) return;
  if (data.jenis !== undefined && data.jenis !== "BARANG") throw new Error(PESAN_JASA_DITOLAK);
  data.jenis = "BARANG";
  data.hargaBelumDitetapkan = true;
}

async function jagaGantiJenisBarang(id: string, data: Record<string, unknown>, lama: DataLama | null): Promise<void> {
  if (!lama || data.jenis === undefined || data.jenis === lama.jenis) return;
  const dipakai = await pemakaianBarang(id);
  if (dipakai.length === 0) return;
  const dari = lama.jenis === "JASA" ? "Jasa" : "Barang";
  throw new Error(`Jenis ${lama.kode} tidak bisa diganti dari ${dari} karena sudah dipakai (${dipakai.join(", ")}). Buat item baru dengan jenis yang benar.`);
}

export async function buatDataInduk(slug: string, dataFormulir: FormData) {
  const { config, pengguna } = await konfigurasiDenganHak(slug);
  await wajibRupiah(db, dataFormulir);
  if (slug === "pemasok") {
    await simpanPemasok(db, pengguna, null, dataFormulir);
    revalidatePath("/data-induk/pemasok");
    return;
  }
  jagaTambahBarangTerbatas(slug, pengguna, dataFormulir, null);
  const kodeOtomatis = slug === "barang" && !String(dataFormulir.get("kode") ?? "").trim();
  if (kodeOtomatis) dataFormulir.set("kode", "-");
  const data = await bacaData(config, dataFormulir, false);
  if (kodeOtomatis) data.kode = KODE_OTOMATIS;
  jagaHargaPeranTanpaHarga(slug, pengguna, dataFormulir, data);
  jagaTambahBarangTerbatas(slug, pengguna, dataFormulir, data);
  await jagaBidangBerhak(config, pengguna, dataFormulir, data, null);
  validasiKhusus(slug, data);
  await periksaPemilik(slug, null, data, null);
  if (slug === "karyawan") {
    await db.$transaction(async (tx) => {
      const k = await tx.karyawan.create({ data: data as Prisma.KaryawanUncheckedCreateInput, select: { id: true } });
      const tanda = await catatPerubahanRekening(tx, { karyawanId: k.id, lama: null, baru: data as Rekening, sumber: "FORMULIR", pengguna });
      if (tanda.rekeningPerluVerifikasi) await tx.karyawan.update({ where: { id: k.id }, data: tanda });
    });
  } else if (slug === "barang") {
    const diminta = pisahkanHargaMinimum(pengguna, data, D(0));
    const ajukan: SetelahBuatBarang | null = diminta
      ? (tx, barang) => buatPengajuanPerubahan(tx, pengguna, { jenis: "HARGA_MINIMUM", barang, nilaiLama: D(0), nilaiBaru: diminta })
      : null;
    if (!(await buatBarangDenganJumlahAwal(pengguna, data, dataFormulir, ajukan))) {
      await db.$transaction(async (tx) => {
        await isiKodeOtomatis(tx, data);
        const barang = await tx.barang.create({ data: data as Prisma.BarangUncheckedCreateInput, select: { id: true, kode: true, nama: true, perusahaanId: true } });
        if (ajukan) await ajukan(tx, barang);
      });
    }
    if (diminta) revalidatePath("/persetujuan");
  } else {
    await delegasi(config.model).create({ data });
  }
  if (slug === "akun") await catatBaganAkun(pengguna, "BUAT", String(data.kode ?? ""), `Akun ${String(data.kode ?? "")} — ${String(data.nama ?? "")} dibuat`);
  revalidatePath(`/data-induk/${slug}`);
}

export async function ubahDataInduk(slug: string, id: string, dataFormulir: FormData) {
  const { config, pengguna } = await konfigurasiDenganHak(slug);
  await wajibRupiah(db, dataFormulir);
  if (slug === "pemasok") {
    await simpanPemasok(db, pengguna, String(id ?? ""), dataFormulir);
    revalidatePath("/data-induk/pemasok");
    return;
  }
  const lama = ENTITAS_BERPEMILIK.has(slug) ? ((await delegasiBacaSatu(config.model).findUnique({ where: { id } })) as DataLama | null) : null;
  if (ENTITAS_BERPEMILIK.has(slug)) await pastikanTerakses(lama, PESAN_DATA_TIDAK_ADA);
  const data = await bacaData(config, dataFormulir, true);
  jagaHargaPeranTanpaHarga(slug, pengguna, dataFormulir, data);
  if (slug === "barang" && hanyaTambahBarang(pengguna)) throw new Error(PESAN_BARANG_HANYA_TAMBAH);
  await jagaBidangBerhak(config, pengguna, dataFormulir, data, id);
  if (slug === "barang") await jagaGantiJenisBarang(id, data, lama);
  if ("indukId" in data && data.indukId === id) throw new Error("Data tidak bisa menjadi induk dirinya sendiri");
  validasiKhusus(slug, data);
  await periksaPemilik(slug, id, data, lama);
  if (slug === "karyawan" && lama) pastikanKolomAbsenTetap(lama as Record<string, unknown>, data);
  if (slug === "proyek" && lama && typeof data.status === "string" && data.status !== lama.status) {
    const dari = lama.status ?? "", ke = data.status;
    const label = (x: string) => (statusProyekSah(x) ? LABEL_STATUS_PROYEK[x] : x);
    await db.$transaction(async (tx) => {
      await tx.proyek.update({ where: { id }, data: data as Prisma.ProyekUncheckedUpdateInput });
      await catatAktivitas(tx, pengguna, {
        aksi: "UBAH_STATUS",
        jenis: "Proyek",
        nomor: String(data.kode ?? lama.kode),
        keterangan: `Status ${label(dari)} menjadi ${label(ke)}`,
        modul: "proyek",
        entitasId: id,
        meta: { dari, ke },
        perusahaanId: (data[BIDANG_PERUSAHAAN] as string | undefined) ?? lama.perusahaanId,
      });
    });
  } else if (slug === "karyawan" && lama) {
    await db.$transaction(async (tx) => {
      const tanda = await catatPerubahanRekening(tx, { karyawanId: id, lama: lama as Rekening, baru: data as Rekening, sumber: "FORMULIR", pengguna });
      await tx.karyawan.update({ where: { id }, data: { ...(data as Prisma.KaryawanUncheckedUpdateInput), ...tanda } });
    });
  } else if (slug === "barang") {
    const terbaca = dataFormulir.get("hargaBeliTerbaca");
    if (typeof terbaca === "string" && terbaca.trim() !== "" && data.hargaBeli !== undefined && D(data.hargaBeli as Desimal).eq(uang(terbaca))) delete data.hargaBeli;
    await ubahBarangDenganRiwayatHarga(pengguna, id, data);
  } else {
    await delegasi(config.model).update({ where: { id }, data });
  }
  if (slug === "akun") await catatBaganAkun(pengguna, "UBAH", String(data.kode ?? ""), `Akun ${String(data.kode ?? "")} — ${String(data.nama ?? "")} diubah`);
  revalidatePath(`/data-induk/${slug}`);
  redirect(`/data-induk/${slug}`);
}

async function ubahBarangDenganRiwayatHarga(pengguna: PenggunaSesi, id: string, data: Record<string, unknown>) {
  let diajukan = false;
  await db.$transaction(async (tx) => {
    await kunciKatalog(tx);
    await kunciBarangUrut(tx, [id]);
    const sebelum = await tx.barang.findUnique({
      where: { id },
      select: { hargaJual: true, hargaBeli: true, hargaMinimum: true, hargaBelumDitetapkan: true, _count: { select: { komponenPaket: true } } },
    });
    if (!sebelum) throw new Error(PESAN_DATA_TIDAK_ADA);
    const minimumLama = D(sebelum.hargaMinimum);
    const minimumDiminta = pisahkanHargaMinimum(pengguna, data, minimumLama);
    const hargaBaru = data.hargaJual === undefined ? null : D(data.hargaJual as Desimal);
    if (hargaBaru && sebelum._count.komponenPaket > 0 && !hargaBaru.eq(sebelum.hargaJual)) {
      throw new Error("Harga jual paket dihitung dari komponennya; ubah komponen atau harganya di Katalog Harga");
    }
    const beliBaru = data.hargaBeli === undefined ? null : D(data.hargaBeli as Desimal);
    const ditetapkan = [
      [hargaBaru, sebelum.hargaJual],
      [beliBaru, sebelum.hargaBeli],
    ].some(([baru, lama]) => baru !== null && D(baru as Desimal).gt(0) && !D(baru as Desimal).eq(D(lama as Desimal)));
    if (sebelum.hargaBelumDitetapkan && sebelum._count.komponenPaket === 0 && ditetapkan) data.hargaBelumDitetapkan = false;
    const b = await tx.barang.update({ where: { id }, data: data as Prisma.BarangUncheckedUpdateInput, select: { id: true, kode: true, nama: true, perusahaanId: true, hargaJual: true, hargaMinimum: true } });
    if (hargaBaru && !hargaBaru.eq(sebelum.hargaJual)) {
      await catatPerubahanHarga(tx, pengguna, b, D(sebelum.hargaJual), D(b.hargaJual), "data induk");
      await perbaruiPaketPemakai(tx, pengguna, b.id, b.nama);
    }
    if (minimumDiminta) {
      await buatPengajuanPerubahan(tx, pengguna, { jenis: "HARGA_MINIMUM", barang: b, nilaiLama: minimumLama, nilaiBaru: minimumDiminta });
      diajukan = true;
    } else if (!D(b.hargaMinimum).eq(minimumLama)) {
      await catatAktivitas(tx, pengguna, {
        aksi: "UBAH",
        jenis: "Harga Minimum",
        nomor: b.kode,
        keterangan: `Harga Minimum ${b.nama}: ${format(minimumLama)} menjadi ${format(D(b.hargaMinimum))}`,
        modul: "penjualan",
        entitasId: b.id,
        perusahaanId: b.perusahaanId,
      });
    }
  });
  if (diajukan) revalidatePath("/persetujuan");
}

const SQLSTATE_PROYEK_DIPAKAI = new Set(["40P01", "40001", "55P03"]);

function galatProyekDipakai(e: unknown): boolean {
  const g = (e ?? {}) as { code?: unknown; meta?: unknown };
  return g.code === "P2034" || g.code === "P2028" || SQLSTATE_PROYEK_DIPAKAI.has(kodeSqlState(g) ?? "") || galatMasihDipakai(e);
}

const BATAS_WAKTU_HAPUS_PROYEK = 5_000;

async function hapusProyek(id: string) {
  try {
    await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM "PesananPenjualan" WHERE "proyekId" = ${id} ORDER BY "id" FOR UPDATE`;
      await tx.$queryRaw`SELECT 1 FROM "PenawaranPenjualan" WHERE "proyekId" = ${id} ORDER BY "id" FOR UPDATE`;
      const [p] = await tx.$queryRaw<{ kode: string }[]>`SELECT "kode" FROM "Proyek" WHERE "id" = ${id} FOR UPDATE`;
      if (!p) throw new Error("Data tidak ditemukan (mungkin sudah dihapus).");
      const anak: [string, number][] = [
        ["talangan mitra", await tx.talanganMitra.count({ where: { proyekId: id } })],
        ["pembayaran ke mitra", await tx.pembayaranMitra.count({ where: { proyekId: id } })],
        ["berkas", await tx.berkas.count({ where: { proyekId: id } })],
        ["alokasi biaya proyek", await tx.barisAlokasiBiayaProyek.count({ where: { proyekId: id } })],
      ];
      const ada = anak.filter(([, n]) => n > 0);
      if (ada.length) throw new Error(`Proyek ${p.kode} masih punya ${ada.map(([nama, n]) => `${n} ${nama}`).join(", ")}; hapus atau pindahkan data itu dulu`);
      const jumlahMitra = await tx.mitraProyek.count({ where: { proyekId: id } });
      if (jumlahMitra > 0) {
        const terkunci = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "MitraProyek" WHERE "proyekId" = ${id} FOR UPDATE SKIP LOCKED`;
        if (terkunci.length !== jumlahMitra) throw new Error("Proyek masih dipakai; muat ulang lalu coba lagi");
      }
      await tx.proyek.delete({ where: { id } });
    }, { timeout: BATAS_WAKTU_HAPUS_PROYEK });
  } catch (e) {
    if (galatProyekDipakai(e)) throw new Error("Proyek masih dipakai; muat ulang lalu coba lagi");
    throw e;
  }
}

export async function hapusDataInduk(slug: string, id: string, dataFormulir?: FormData) {
  const { config, pengguna } = await konfigurasiDenganHak(slug);
  if (slug === "pemasok") {
    await wajibHakAksi("pemasok.hapus");
    await hapusPemasok(db, pengguna, String(id ?? ""), dataFormulir ?? new FormData());
    revalidatePath("/data-induk/pemasok");
    return;
  }
  if (slug === "barang" && hanyaTambahBarang(pengguna)) throw new Error(PESAN_BARANG_HANYA_TAMBAH);
  if (ENTITAS_BERPEMILIK.has(slug)) await pastikanTerakses((await delegasiBacaSatu(config.model).findUnique({ where: { id: String(id ?? "") } })) as DataLama | null, PESAN_DATA_TIDAK_ADA);
  const jejakAkun = slug === "akun" ? await db.akun.findUnique({ where: { id }, select: { kode: true, nama: true } }) : null;
  if (slug === "proyek") await hapusProyek(String(id ?? ""));
  else await delegasi(config.model).delete({ where: { id } });
  if (slug === "akun") await catatBaganAkun(pengguna, "HAPUS", jejakAkun?.kode ?? id, jejakAkun ? `Akun ${jejakAkun.kode} — ${jejakAkun.nama} dihapus` : `Akun ${id} dihapus`);
  revalidatePath(`/data-induk/${slug}`);
}

export async function buatDataIndukFormulir(slug: string, _sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatDataInduk(slug, dataFormulir));
}
export async function ubahDataIndukFormulir(slug: string, id: string, _sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => ubahDataInduk(slug, id, dataFormulir));
}
export async function hapusDataIndukFormulir(slug: string, id: string, _sebelumnya?: StatusFormulir, dataFormulir?: FormData) {
  return jalankanFormulir(() => hapusDataInduk(slug, id, dataFormulir));
}
