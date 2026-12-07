/*
 * Proses Gaji lama (gaji pokok, tunjangan, dan potongan diketik per baris). Keputusan user sesudah tahap 2 no. 2:
 * semua perubahan gaji wajib lewat Komponen Gaji berversi yang disetujui Owner, jadi fungsi ini BUKAN lagi aksi server
 * (berkas ini tanpa "use server", tidak diimpor halaman mana pun) dan menolak berjalan di produksi. Yang tersisa hanya
 * pemakaian seed data contoh dan uji lama (aturan perusahaan, jurnal, persetujuan). Penggajian di aplikasi memakai
 * buatGajiBulananBerincian (src/lib/aksi/penggajian.ts) yang membaca Komponen Gaji berlaku.
 */
import { wajibHakAksi } from "@/lib/otentikasi";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { nomorDokumenBerikutnya } from "@/lib/penomoran";
import { D, jumlahkan, type Desimal } from "@/lib/uang";
import { pastikanAkunMilik, pastikanAkunRinci } from "@/lib/baganAkun";
import { kunciPeriodeGaji, lingkupPerusahaan, pastikanKaryawanMilik, perusahaanDokumenBaru } from "@/lib/perusahaan";
import { pastikanTahunTerbuka } from "@/lib/tutupBuku";
import { bacaProyekId } from "@/lib/proyek";
import { akunGajiBawaan, catatJurnalPenggajian, ringkasanPenggajian } from "@/lib/sdm";
import { dataLangsungDisetujui, persetujuanWajib, dataDraf } from "@/lib/persetujuan";

const NOL = D(0);

type BarisInput = { karyawanId: string; gajiPokok: Desimal; tunjangan: Desimal; potongan: Desimal; keteranganPotongan: string | null };

function bacaBaris(dataFormulir: FormData): BarisInput[] {
  const mentah = dataFormulir.get("baris");
  if (typeof mentah !== "string" || !mentah) throw new Error("Minimal 1 karyawan wajib diisi");
  let hasilBaca: unknown;
  try {
    hasilBaca = JSON.parse(mentah);
  } catch {
    throw new Error("Format baris karyawan tidak valid");
  }
  if (!Array.isArray(hasilBaca)) throw new Error("Format baris karyawan tidak valid");
  const daftar = (hasilBaca as { karyawanId?: string; gajiPokok?: string | number; tunjangan?: string | number; potongan?: string | number; keteranganPotongan?: string }[])
    .filter((b) => b.karyawanId)
    .map((b) => ({
      karyawanId: String(b.karyawanId),
      gajiPokok: D(b.gajiPokok ?? 0),
      tunjangan: D(b.tunjangan ?? 0),
      potongan: D(b.potongan ?? 0),
      keteranganPotongan: b.keteranganPotongan ? String(b.keteranganPotongan).trim() || null : null,
    }))
    .filter((b) => b.gajiPokok.gt(0) || b.tunjangan.gt(0));
  if (daftar.length === 0) throw new Error("Minimal 1 karyawan dengan gaji pokok atau tunjangan lebih dari 0 wajib diisi");
  if (daftar.some((b) => b.gajiPokok.isNegative() || b.tunjangan.isNegative() || b.potongan.isNegative())) {
    throw new Error("Gaji pokok, tunjangan, dan potongan tidak boleh negatif");
  }
  return daftar;
}

/**
 * Perusahaan penggajian: isian perusahaanId, kalau kosong lingkup aktif. Di lingkup gabungan tanpa isian, perusahaan
 * diambil dari karyawan yang diikutkan (semuanya harus satu perusahaan), supaya formulir lama yang belum mengirim
 * perusahaan tetap bisa dipakai pemegang lingkup gabungan.
 */
async function perusahaanPenggajian(dataFormulir: FormData, karyawanIds: string[]): Promise<string> {
  const isian = String(dataFormulir.get("perusahaanId") ?? "").trim();
  if (isian || (await lingkupPerusahaan()).perusahaanId) return perusahaanDokumenBaru(dataFormulir);
  const pemilik = await db.karyawan.findMany({ where: { id: { in: karyawanIds } }, distinct: ["perusahaanId"], select: { perusahaanId: true, perusahaan: { select: { kode: true } } }, orderBy: { perusahaanId: "asc" } });
  if (pemilik.length > 1) throw new Error(`Satu penggajian hanya untuk karyawan satu perusahaan (${pemilik.map((p) => p.perusahaan.kode).join(", ")})`);
  if (pemilik.length === 0) throw new Error("Karyawan tidak ditemukan"); // pesan sama dengan lingkup satu perusahaan
  const dariKaryawan = new FormData();
  dariKaryawan.set("perusahaanId", pemilik[0].perusahaanId);
  return perusahaanDokumenBaru(dariKaryawan); // memeriksa perusahaan ada dan aktif
}

/**
 * Proses Gaji: satu dokumen per periode (bulan) per perusahaan, mencakup semua karyawan yang diikutkan.
 * Jurnal GJ: Dr Beban Gaji Pokok (per akun, karyawan bisa punya akun sendiri, mis. Upah Harian/Honor Volunteer)
 * + Dr Beban Tunjangan (per akun) / Cr Hutang Potongan Gaji (bila ada potongan) / Cr Kas-Bank (gaji bersih).
 * Koreksi = batalkan (dokumen disetujui dibalik dengan jurnal GJB, draf dihapus) lalu proses ulang periode itu.
 */
export async function buatPenggajian(dataFormulir: FormData) {
  if (process.env.NODE_ENV === "production") throw new Error("Proses Gaji lama sudah dihapus. Ubah gaji lewat Komponen Gaji, lalu pakai Proses Gaji");
  const pengguna = await wajibHakAksi("penggajian.buat");
  const periode = String(dataFormulir.get("periode") ?? "").trim();
  if (!/^\d{4}-\d{2}$/.test(periode)) throw new Error("Periode harus dipilih (bulan dan tahun)");
  const akunKasId = String(dataFormulir.get("akunKasId") ?? "");
  if (!akunKasId) throw new Error("Akun kas/bank wajib dipilih");
  const keterangan = String(dataFormulir.get("keterangan") ?? "").trim() || null;
  const tanggalTeks = String(dataFormulir.get("tanggal") ?? "");
  const tanggal = tanggalTeks ? new Date(`${tanggalTeks}T12:00:00`) : new Date();
  if (Number.isNaN(tanggal.getTime())) throw new Error("Tanggal tidak valid");
  const akhirHariIni = new Date();
  akhirHariIni.setHours(23, 59, 59, 999);
  if (tanggal > akhirHariIni) throw new Error("Tanggal tidak boleh di masa depan");
  const proyekId = await bacaProyekId(dataFormulir);
  const daftarBaris = bacaBaris(dataFormulir);
  const perusahaanId = await perusahaanPenggajian(dataFormulir, daftarBaris.map((b) => b.karyawanId));
  // urutan galat lama dipertahankan: keberadaan proyek dicek di atas, kepemilikannya sesudah perusahaan diketahui
  if (proyekId) await bacaProyekId(dataFormulir, db, perusahaanId);

  // D1 §2.4.3: satu penggajian per (perusahaan, bulan); pesan lama tetap
  if (await db.penggajian.findFirst({ where: { jenis: "GAJI_BULANAN", perusahaanId, bulan: periode, batalKe: 0 } })) throw new Error(`Penggajian periode ${periode} sudah diproses. Batalkan dulu bila ingin mengoreksi`);
  const akunKas = await db.akun.findUnique({ where: { id: akunKasId } });
  if (!akunKas?.kasBank) throw new Error("Akun kas/bank tidak valid");
  await pastikanAkunMilik(db, [akunKasId], perusahaanId);
  const gaji = await akunGajiBawaan(db);
  if (!gaji.bebanGaji) throw new Error('Akun Beban Gaji belum ada. Terapkan Bagan Akun Standar (5-2100) atau atur Pemetaan Akun > Pemetaan tambahan "bebanGaji"');
  const totalPotonganDicek = jumlahkan(daftarBaris.map((b) => b.potongan));
  if (totalPotonganDicek.gt(0) && !gaji.hutangPotongan) {
    throw new Error('Ada potongan, tapi akun Hutang Potongan Gaji belum ada. Terapkan Bagan Akun Standar (2-1310) atau atur Pemetaan Akun > Pemetaan tambahan "hutangPotonganGaji"');
  }
  await pastikanAkunRinci(db, [akunKasId, gaji.bebanGaji.id, ...(gaji.bebanTunjangan ? [gaji.bebanTunjangan.id] : []), ...(gaji.hutangPotongan ? [gaji.hutangPotongan.id] : [])]);

  const daftarKaryawan = await db.karyawan.findMany({ where: { id: { in: daftarBaris.map((b) => b.karyawanId) } }, select: { id: true, kode: true, nama: true, akunBebanId: true } });
  const petaKaryawan = new Map(daftarKaryawan.map((k) => [k.id, k]));
  await pastikanKaryawanMilik(db, daftarKaryawan.map((k) => k.id), perusahaanId);

  let totalGajiPokok = NOL, totalTunjangan = NOL, totalPotongan = NOL, totalDibayar = NOL;
  const barisTersimpan: { karyawanId: string; gajiPokok: Desimal; tunjangan: Desimal; potongan: Desimal; keteranganPotongan: string | null; diterima: Desimal }[] = [];
  for (const b of daftarBaris) {
    const k = petaKaryawan.get(b.karyawanId);
    if (!k) throw new Error("Karyawan tidak ditemukan");
    const diterima = b.gajiPokok.plus(b.tunjangan).minus(b.potongan);
    if (diterima.isNegative()) throw new Error(`${k.kode} - ${k.nama}: potongan melebihi gaji pokok + tunjangan`);
    totalGajiPokok = totalGajiPokok.plus(b.gajiPokok);
    totalTunjangan = totalTunjangan.plus(b.tunjangan);
    totalPotongan = totalPotongan.plus(b.potongan);
    totalDibayar = totalDibayar.plus(diterima);
    barisTersimpan.push({ karyawanId: b.karyawanId, gajiPokok: b.gajiPokok, tunjangan: b.tunjangan, potongan: b.potongan, keteranganPotongan: b.keteranganPotongan, diterima });
  }
  // D1 §3.4: semua akun jurnal GJ (beban per karyawan, tunjangan, potongan, kas) milik perusahaan penggajian atau
  // bersama, diperiksa sebelum dokumen dibuat supaya draf tidak lolos lalu gagal saat disetujui. Akunnya sama dengan
  // yang dipakai catatJurnalPenggajian.
  const akunJurnal = new Set<string>([akunKasId]);
  for (const b of daftarBaris) {
    const akunKaryawan = petaKaryawan.get(b.karyawanId)!.akunBebanId ?? gaji.bebanGaji.id;
    if (b.gajiPokok.gt(0)) akunJurnal.add(akunKaryawan);
    if (b.tunjangan.gt(0)) akunJurnal.add(gaji.bebanTunjangan?.id ?? akunKaryawan);
  }
  if (totalPotongan.gt(0)) akunJurnal.add(gaji.hutangPotongan!.id);
  await pastikanAkunMilik(db, [...akunJurnal], perusahaanId);

  // Alur persetujuan: dokumen gaji dibuat sebagai DRAFT, jurnalnya (beban gaji & kas keluar)
  // baru dicatat saat disetujui pengguna lain — kontrol paling penting di siklus penggajian.
  const perluPersetujuan = await persetujuanWajib(db);
  const nomor = await nomorDokumenBerikutnya(db.penggajian, "GJ");

  await db.$transaction(async (tx) => {
    await pastikanTahunTerbuka(tx, tanggal);
    const penggajian = await tx.penggajian.create({
      data: {
        nomor,
        // D1 §2.4.3: periode = kunci unik (utama: sama dengan bulan), bulan = bulan gaji untuk semua perusahaan
        periode: kunciPeriodeGaji(perusahaanId, periode),
        bulan: periode,
        perusahaanId,
        tanggal,
        akunKasId,
        proyekId,
        totalGajiPokok,
        totalTunjangan,
        totalPotongan,
        totalDibayar,
        keterangan,
        penggunaNama: pengguna.nama,
        ...(perluPersetujuan ? dataDraf(pengguna) : dataLangsungDisetujui(pengguna)),
        baris: { create: barisTersimpan },
      },
    });
    if (!perluPersetujuan) await catatJurnalPenggajian(tx, penggajian.id);
    await tx.logAktivitas.create({
      data: {
        penggunaId: pengguna.id === "skrip-uji" ? null : pengguna.id,
        penggunaNama: pengguna.nama,
        aksi: "BUAT",
        jenis: "Penggajian",
        nomor,
        keterangan: `${ringkasanPenggajian({ periode, totalGajiPokok, totalTunjangan, totalPotongan, totalDibayar, baris: barisTersimpan })}${perluPersetujuan ? "; masih draf, jurnal dicatat setelah disetujui" : ""}`,
        modul: "sdm",
      },
    });
  });

  revalidatePath("/sdm/penggajian");
  revalidatePath("/buku-besar/jurnal");
  if (perluPersetujuan) revalidatePath("/persetujuan");
  redirect("/sdm/penggajian");
}
