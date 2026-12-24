"use server";

import { wajibHakAksi } from "@/lib/otentikasi";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { pastikanAkunMilik, pastikanAkunRinci } from "@/lib/baganAkun";
import { lingkupPerusahaan, pastikanTerakses, PESAN_DATA_TIDAK_ADA, perusahaanDokumenBaru, PERUSAHAAN_UTAMA, saringPerusahaan } from "@/lib/perusahaan";
import { nomorDokumenBerikutnya } from "@/lib/penomoran";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { D, uang, bacaUang, jumlahkan, format, type Desimal } from "@/lib/uang";
import { catatJurnalPerolehanAset } from "@/lib/akuntansi";
import { pastikanTahunTerbuka } from "@/lib/tutupBuku";
import { dataLangsungDisetujui, persetujuanWajib, dataDraf } from "@/lib/persetujuan";
import { tanggalIso } from "@/lib/waktu";

async function perusahaanAsetBaru(dataFormulir: FormData, akunIds: string[]): Promise<string> {
  const isian = String(dataFormulir.get("perusahaanId") ?? "").trim();
  if (isian || (await lingkupPerusahaan()).perusahaanId) return perusahaanDokumenBaru(dataFormulir);
  const milik = await db.akun.findFirst({ where: { id: { in: akunIds }, perusahaanId: { not: null } }, select: { perusahaanId: true }, orderBy: { kode: "asc" } });
  const dariAkun = new FormData();
  dariAkun.set("perusahaanId", milik?.perusahaanId ?? PERUSAHAAN_UTAMA);
  return perusahaanDokumenBaru(dariAkun);
}

export async function buatAsetTetap(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("aset.buat");
  const kode = String(dataFormulir.get("kode") ?? "").trim();
  const nama = String(dataFormulir.get("nama") ?? "").trim();
  const tanggalPerolehan = String(dataFormulir.get("tanggalPerolehan") ?? "");
  const umurBulan = Number(dataFormulir.get("umurBulan") ?? 0);
  const akunAsetId = String(dataFormulir.get("akunAsetId") ?? "");
  const akunBebanPenyusutanId = String(dataFormulir.get("akunBebanPenyusutanId") ?? "");
  const akunAkumulasiPenyusutanId = String(dataFormulir.get("akunAkumulasiPenyusutanId") ?? "");
  const akunPembayaranId = String(dataFormulir.get("akunPembayaranId") ?? "") || null;

  if (!kode || !nama) throw new Error("Kode dan nama aset wajib diisi");
  const hargaPerolehan = bacaUang(dataFormulir.get("hargaPerolehan"), "Harga perolehan");
  const nilaiSisa = bacaUang(dataFormulir.get("nilaiSisa"), "Nilai sisa", { allowZero: true });
  if (nilaiSisa.gte(hargaPerolehan)) throw new Error("Nilai sisa harus lebih kecil dari harga perolehan");
  if (!Number.isInteger(umurBulan) || umurBulan <= 0) {
    throw new Error("Umur ekonomis harus bilangan bulat > 0 (bulan)");
  }
  if (!akunAsetId || !akunBebanPenyusutanId || !akunAkumulasiPenyusutanId) {
    throw new Error("Semua akun (Aset, Beban Penyusutan, Akumulasi Penyusutan) wajib dipilih");
  }
  if (new Set([akunAsetId, akunBebanPenyusutanId, akunAkumulasiPenyusutanId]).size !== 3) {
    throw new Error("Ketiga akun harus berbeda satu sama lain");
  }

  if (akunPembayaranId && akunPembayaranId === akunAsetId) throw new Error("Akun pembayaran tidak boleh sama dengan akun aset");
  const semuaAkun = [akunAsetId, akunBebanPenyusutanId, akunAkumulasiPenyusutanId, ...(akunPembayaranId ? [akunPembayaranId] : [])];
  await pastikanAkunRinci(db, semuaAkun);
  const perusahaanId = await perusahaanAsetBaru(dataFormulir, semuaAkun);
  await pastikanAkunMilik(db, semuaAkun, perusahaanId);

  const perluPersetujuan = await persetujuanWajib(db);
  const tanggal = tanggalPerolehan ? new Date(tanggalPerolehan) : new Date();

  await db.$transaction(async (tx) => {
    const jurnal = akunPembayaranId && !perluPersetujuan
      ? await catatJurnalPerolehanAset(tx, { kode, nama, hargaPerolehan, akunAsetId, akunPembayaranId, perusahaanId }, { tanggal })
      : null;
    await tx.asetTetap.create({
      data: {
        kode,
        nama,
        tanggalPerolehan: tanggal,
        hargaPerolehan,
        nilaiSisa,
        umurBulan,
        akunAsetId,
        akunBebanPenyusutanId,
        akunAkumulasiPenyusutanId,
        akunPembayaranId,
        perusahaanId,
        jurnalPerolehanId: jurnal?.id ?? null,
        ...(perluPersetujuan ? dataDraf(pengguna) : dataLangsungDisetujui(pengguna)),
      },
    });
  });

  revalidatePath("/aset-tetap");
  if (perluPersetujuan) revalidatePath("/persetujuan");
  redirect("/aset-tetap");
}

export async function jalankanPenyusutanBulanan(dataFormulir: FormData) {
  await wajibHakAksi("penyusutan.buat");
  const teksPeriode = String(dataFormulir.get("periode") ?? "");
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(teksPeriode)) throw new Error("Periode wajib dipilih (format YYYY-MM)");
  const periode = new Date(`${teksPeriode}-01T00:00:00.000Z`);
  const tanggalJurnal = akhirPeriode(teksPeriode);
  const periodeBerjalan = tanggalIso(new Date()).slice(0, 7);
  if (teksPeriode > periodeBerjalan) throw new Error(`Penyusutan hanya bisa diproses sampai periode berjalan (${periodeBerjalan})`);

  const daftarAset = await db.asetTetap.findMany({
    where: { status: "AKTIF", statusPersetujuan: "DISETUJUI", ...saringPerusahaan((await lingkupPerusahaan()).perusahaanId) },
    include: { penyusutan: true, perusahaan: { select: { kode: true, urutan: true, nama: true } } },
  });

  const sudahDiperoleh = daftarAset.filter((a) => bulanPerolehan(a.tanggalPerolehan) <= teksPeriode);
  if (daftarAset.length > 0 && sudahDiperoleh.length === 0) {
    throw new Error(`Periode ${teksPeriode} sebelum tanggal perolehan semua aset aktif`);
  }
  const akanDiproses = sudahDiperoleh.filter((a) => !a.penyusutan.some((d) => d.periode.getTime() === periode.getTime()));
  if (akanDiproses.length === 0) {
    throw new Error("Semua aset aktif sudah punya jurnal penyusutan untuk periode ini");
  }
  const tertinggal: string[] = [];
  const tidakTertinggal = akanDiproses.filter((a) => {
    const sudah = jumlahkan(a.penyusutan.map((d) => d.jumlah));
    if (D(a.hargaPerolehan).minus(a.nilaiSisa).minus(sudah).lte(0)) return true;
    const terakhir = a.penyusutan.map((d) => d.periode.toISOString().slice(0, 7)).sort().at(-1);
    const harapan = terakhir ? bulanBerikut(terakhir) : bulanPerolehan(a.tanggalPerolehan);
    if (teksPeriode <= harapan) return true;
    tertinggal.push(`${a.kode} - ${a.nama} belum disusutkan untuk periode ${harapan}`);
    return false;
  });
  if (tertinggal.length && !tidakTertinggal.length) throw new Error(`${tertinggal.join("; ")}. Proses periode berurutan mulai dari yang paling lama`);
  const urutBenar = tidakTertinggal.filter((a) => !a.penyusutan.some((d) => d.periode.getTime() > periode.getTime()));

  const zero = D(0);
  type Kelompok = { kode: string; daftarBaris: { akunId: string; debit: Desimal; kredit: Desimal; keterangan: string }[]; catatanPenyusutan: { asetId: string; jumlah: Desimal }[] };
  const kelompok = new Map<string, Kelompok>();
  const urut = [...urutBenar].sort((a, b) => a.perusahaan.urutan - b.perusahaan.urutan || a.perusahaan.nama.localeCompare(b.perusahaan.nama));
  for (const a of urut) if (!kelompok.has(a.perusahaanId)) kelompok.set(a.perusahaanId, { kode: a.perusahaan.kode, daftarBaris: [], catatanPenyusutan: [] });

  for (const aset of urutBenar) {
    const dasarPenyusutan = D(aset.hargaPerolehan).minus(aset.nilaiSisa);
    const jumlahBulanan = uang(dasarPenyusutan.div(aset.umurBulan));
    const sudahDisusutkan = jumlahkan(aset.penyusutan.map((d) => d.jumlah));
    const sisa = dasarPenyusutan.minus(sudahDisusutkan);
    if (sisa.lte(0)) continue;
    const jumlah = jumlahBulanan.lte(sisa) ? jumlahBulanan : uang(sisa);
    if (jumlah.lte(0)) continue;

    const { daftarBaris, catatanPenyusutan } = kelompok.get(aset.perusahaanId)!;
    daftarBaris.push(
      { akunId: aset.akunBebanPenyusutanId, debit: jumlah, kredit: zero, keterangan: `Penyusutan ${aset.nama}` },
      { akunId: aset.akunAkumulasiPenyusutanId, debit: zero, kredit: jumlah, keterangan: `Akumulasi penyusutan ${aset.nama}` },
    );
    catatanPenyusutan.push({ asetId: aset.id, jumlah });
  }

  const berisi = [...kelompok].filter(([, k]) => k.daftarBaris.length > 0);
  if (berisi.length === 0) {
    throw new Error("Tidak ada aset yang perlu disusutkan (semua sudah mencapai nilai sisa)");
  }

  await db.$transaction(async (tx) => {
    await pastikanAkunRinci(tx, berisi.flatMap(([, k]) => k.daftarBaris.map((b) => b.akunId)));
    await pastikanTahunTerbuka(tx, tanggalJurnal);
    for (const [perusahaanId, k] of berisi) {
      const nomor = await nomorDokumenBerikutnya(tx.jurnal, "JU-PNY");
      await pastikanAkunMilik(tx, k.daftarBaris.map((b) => b.akunId), perusahaanId);
      const jurnal = await tx.jurnal.create({
        data: {
          nomor,
          tanggal: tanggalJurnal,
          keterangan: `Penyusutan aset periode ${teksPeriode}${perusahaanId === PERUSAHAAN_UTAMA ? "" : ` ${k.kode}`}`,
          sumber: "PENYUSUTAN",
          perusahaanId,
          baris: { create: k.daftarBaris },
        },
      });

      for (const rec of k.catatanPenyusutan) {
        await tx.penyusutanAset.create({
          data: { asetId: rec.asetId, periode, jumlah: rec.jumlah, jurnalId: jurnal.id },
        });
      }
    }
  });

  revalidatePath("/aset-tetap");
  revalidatePath("/aset-tetap/penyusutan");
  redirect(`/aset-tetap/penyusutan${tertinggal.length ? `?peringatan=${encodeURIComponent(`Dilewati: ${tertinggal.join("; ")}. Proses periode yang tertinggal dulu.`)}` : ""}`);
}

function bulanPerolehan(t: Date): string {
  return tanggalIso(t).slice(0, 7);
}

function bulanBerikut(p: string): string {
  const [th, bl] = p.split("-").map(Number);
  return bl === 12 ? `${th + 1}-01` : `${th}-${String(bl + 1).padStart(2, "0")}`;
}

function akhirPeriode(p: string): Date {
  const [th, bl] = p.split("-").map(Number);
  return new Date(th, bl, 0, 12, 0, 0, 0);
}

export async function buatAsetTetapFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatAsetTetap(dataFormulir));
}
export async function jalankanPenyusutanBulananFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => jalankanPenyusutanBulanan(dataFormulir));
}

export async function lepasAset(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("pelepasan-aset.buat");
  const asetId = String(dataFormulir.get("asetId") ?? "");
  const jenis = String(dataFormulir.get("jenis") ?? "DIJUAL");
  const tanggalTeks = String(dataFormulir.get("tanggal") ?? "");
  const akunPenerimaanId = String(dataFormulir.get("akunPenerimaanId") ?? "") || null;
  const akunLabaRugiId = String(dataFormulir.get("akunLabaRugiId") ?? "");
  const keterangan = String(dataFormulir.get("keterangan") ?? "").trim() || null;
  if (!asetId) throw new Error("Aset wajib dipilih");
  if (jenis !== "DIJUAL" && jenis !== "DIHAPUS") throw new Error("Jenis pelepasan harus DIJUAL atau DIHAPUS");
  if (!akunLabaRugiId) throw new Error("Akun laba/rugi pelepasan wajib dipilih");
  const hargaJual = jenis === "DIJUAL" ? bacaUang(dataFormulir.get("hargaJual"), "Harga jual", { allowZero: true }) : D(0);
  if (jenis === "DIJUAL" && hargaJual.gt(0) && !akunPenerimaanId) throw new Error("Akun Kas/Bank penerima hasil penjualan wajib dipilih");
  const tanggal = tanggalTeks ? new Date(`${tanggalTeks}T12:00:00`) : new Date();
  if (Number.isNaN(tanggal.getTime())) throw new Error("Tanggal pelepasan tidak valid");
  const akhirHariIni = new Date();
  akhirHariIni.setHours(23, 59, 59, 999);
  if (tanggal > akhirHariIni) throw new Error("Tanggal pelepasan tidak boleh di masa depan");
  await pastikanAkunRinci(db, [akunLabaRugiId, ...(akunPenerimaanId ? [akunPenerimaanId] : [])]);

  await db.$transaction(async (tx) => {
    const aset = await tx.asetTetap.findUniqueOrThrow({ where: { id: asetId }, include: { penyusutan: true, pelepasan: true } });
    await pastikanTerakses(aset, PESAN_DATA_TIDAK_ADA);
    if (aset.status !== "AKTIF" || aset.pelepasan) throw new Error(`${aset.kode} sudah dilepas (${aset.status})`);
    if (aset.statusPersetujuan !== "DISETUJUI") throw new Error(`${aset.kode} belum disetujui, jadi belum masuk buku besar dan belum bisa dilepas`);
    if (tanggal < aset.tanggalPerolehan) throw new Error("Tanggal pelepasan tidak boleh sebelum tanggal perolehan");
    await pastikanTahunTerbuka(tx, tanggal);
    const akumulasi = jumlahkan(aset.penyusutan.map((p) => p.jumlah));
    const nilaiBuku = D(aset.hargaPerolehan).minus(akumulasi);
    const labaRugi = hargaJual.minus(nilaiBuku);
    const zero = D(0);
    const baris = [
      ...(hargaJual.gt(0) && akunPenerimaanId ? [{ akunId: akunPenerimaanId, debit: hargaJual, kredit: zero, keterangan: `Hasil penjualan ${aset.kode}` }] : []),
      ...(akumulasi.gt(0) ? [{ akunId: aset.akunAkumulasiPenyusutanId, debit: akumulasi, kredit: zero, keterangan: `Akumulasi penyusutan ${aset.kode} dikeluarkan` }] : []),
      ...(labaRugi.lt(0) ? [{ akunId: akunLabaRugiId, debit: labaRugi.neg(), kredit: zero, keterangan: `Rugi pelepasan ${aset.kode}` }] : []),
      { akunId: aset.akunAsetId, debit: zero, kredit: D(aset.hargaPerolehan), keterangan: `Pelepasan ${aset.kode} ${aset.nama}` },
      ...(labaRugi.gt(0) ? [{ akunId: akunLabaRugiId, debit: zero, kredit: labaRugi, keterangan: `Laba pelepasan ${aset.kode}` }] : []),
    ];
    await pastikanAkunRinci(tx, baris.map((b) => b.akunId));
    await pastikanAkunMilik(tx, baris.map((b) => b.akunId), aset.perusahaanId);
    const nomor = await nomorDokumenBerikutnya(tx.jurnal, "JU-LPS");
    const jurnal = await tx.jurnal.create({
      data: { nomor, tanggal, perusahaanId: aset.perusahaanId, keterangan: `${jenis === "DIJUAL" ? "Penjualan" : "Penghapusbukuan"} aset ${aset.kode} ${aset.nama} (nilai buku ${format(nilaiBuku)}, ${labaRugi.gte(0) ? "laba" : "rugi"} ${format(labaRugi.abs())})`, sumber: "ASET_TETAP", baris: { create: baris } },
    });
    await tx.pelepasanAset.create({
      data: { asetId, tanggal, jenis, hargaJual, akunPenerimaanId: hargaJual.gt(0) ? akunPenerimaanId : null, akunLabaRugiId, nilaiBuku, labaRugi, keterangan, jurnalId: jurnal.id, penggunaNama: pengguna.nama, ...dataLangsungDisetujui(pengguna) },
    });
    await tx.asetTetap.update({ where: { id: asetId }, data: { status: jenis } });
    await tx.logAktivitas.create({
      data: { penggunaId: pengguna.id === "skrip-uji" ? null : pengguna.id, penggunaNama: pengguna.nama, aksi: "LEPAS", jenis: "Pelepasan Aset", nomor: jurnal.nomor, perusahaanId: aset.perusahaanId, keterangan: `${aset.kode} ${jenis === "DIJUAL" ? `dijual ${format(hargaJual)}` : "dihapusbukukan"}; nilai buku ${format(nilaiBuku)}, ${labaRugi.gte(0) ? "laba" : "rugi"} ${format(labaRugi.abs())}` },
    });
  });

  revalidatePath("/aset-tetap");
  revalidatePath("/buku-besar/jurnal");
  redirect("/aset-tetap");
}

export async function lepasAsetFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => lepasAset(dataFormulir));
}
