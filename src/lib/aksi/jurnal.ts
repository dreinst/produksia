"use server";

import { wajibHakAksi } from "@/lib/otentikasi";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { nomorDokumenBerikutnya } from "@/lib/penomoran";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { D, format, uang, bacaUang, jumlahkan, type Desimal } from "@/lib/uang";
import { pastikanAkunRinci } from "@/lib/baganAkun";
import { pastikanTahunTerbuka } from "@/lib/tutupBuku";
import type { SumberJurnal } from "@/prisma-klien/enums";
import { bacaProyekId } from "@/lib/proyek";
import { BERKAS, dataLangsungDisetujui, persetujuanWajib, dataDraf } from "@/lib/persetujuan";
import { pastikanAkunMilik, pastikanKaryawanMilik, perusahaanDokumenBaru } from "@/lib/perusahaan";
import { akunGajiBawaan } from "@/lib/sdm";
import { pastikanProyekMilik, proyekSeragam } from "@/lib/akuntansi";
import { FILTER_TANPA_PROYEK } from "@/lib/filterProyek";

/** `proyekId`: tidak diisi = ikut proyek kepala formulir, null = tanpa proyek, teks = proyek baris itu (tahap 3). */
type InputBarisJurnal = { akunId: string; debit: Desimal; kredit: Desimal; keterangan?: string; proyekId?: string | null };

function bacaBarisJurnal(raw: FormDataEntryValue | null): InputBarisJurnal[] {
  if (typeof raw !== "string" || !raw) throw new Error("Minimal 2 baris jurnal wajib diisi");
  let hasilBaca: unknown;
  try {
    hasilBaca = JSON.parse(raw);
  } catch {
    throw new Error("Format baris jurnal tidak valid");
  }
  if (!Array.isArray(hasilBaca)) throw new Error("Minimal 2 baris jurnal wajib diisi");
  return (hasilBaca as { akunId?: string; debit?: unknown; kredit?: unknown; keterangan?: string; proyekId?: unknown }[])
    .map((l) => {
      const proyek = typeof l.proyekId === "string" ? l.proyekId.trim() : "";
      return {
        akunId: String(l.akunId ?? ""),
        debit: uang(l.debit as string | number | undefined),
        kredit: uang(l.kredit as string | number | undefined),
        keterangan: l.keterangan ? String(l.keterangan) : undefined,
        // isian proyek baris: kosong = ikut kepala, "tanpa" = tanpa proyek, selain itu id proyek
        ...(proyek ? { proyekId: proyek === FILTER_TANPA_PROYEK ? null : proyek } : {}),
      };
    })
    .filter((l) => l.debit.gt(0) || l.kredit.gt(0));
}

/**
 * Jurnal manual dan kas langsung (D1 §4.1): jalur jurnal.create tanpa catatJurnal, jadi perusahaan dan pemeriksaan
 * pemilik akun diisi di sini. `perusahaanId` disisipkan sebelum `proyekId` karena fungsi ini privat.
 */
async function buatJurnalSeimbang(keterangan: string, daftarBaris: InputBarisJurnal[], sumber: SumberJurnal, prefix: string, perusahaanId: string, proyekId: string | null = null) {
  if (daftarBaris.length < 2) throw new Error("Jurnal minimal punya 2 baris (debit & kredit) dengan nominal > 0");
  if (daftarBaris.some((l) => !l.akunId)) throw new Error("Setiap baris jurnal harus memilih akun");
  if (daftarBaris.some((l) => l.debit.isNegative() || l.kredit.isNegative())) throw new Error("Nominal tidak boleh negatif");
  if (daftarBaris.some((l) => l.debit.gt(0) && l.kredit.gt(0))) {
    throw new Error("Satu baris hanya boleh debit ATAU kredit, bukan keduanya");
  }

  const totalDebit = jumlahkan(daftarBaris.map((l) => l.debit));
  const totalKredit = jumlahkan(daftarBaris.map((l) => l.kredit));
  if (!totalDebit.equals(totalKredit)) {
    throw new Error(`Jurnal tidak seimbang: total debit ${format(totalDebit)} vs kredit ${format(totalKredit)}`);
  }
  if (totalDebit.isZero()) throw new Error("Jumlah jurnal tidak boleh nol");
  await pastikanAkunRinci(db, daftarBaris.map((l) => l.akunId));
  await pastikanAkunMilik(db, daftarBaris.map((l) => l.akunId), perusahaanId);
  // dimensi proyek per baris (tahap 3): bawaan proyek kepala, baris boleh menimpanya; proyek wajib milik perusahaan jurnal
  const proyekBaris = daftarBaris.map((l) => (l.proyekId === undefined ? proyekId : l.proyekId));
  await pastikanProyekMilik(db, proyekBaris, perusahaanId);
  // Pemeriksaan tahun dan pencatatan di satu transaksi supaya kunci tahun (tinjauan P12 R3) dipegang sampai jurnal tersimpan
  return db.$transaction(async (tx) => {
    await pastikanTahunTerbuka(tx, new Date());

    const nomor = await nomorDokumenBerikutnya(tx.jurnal, prefix);

    await tx.jurnal.create({
      data: {
        nomor,
        keterangan,
        sumber,
        perusahaanId,
        proyekId: proyekSeragam(proyekBaris),
        // Satu baris Jurnal = sudah masuk buku besar, jadi statusnya selalu DISETUJUI (lihat schema.prisma)
        statusPersetujuan: "DISETUJUI",
        baris: {
          create: daftarBaris.map((l, i) => ({
            akunId: l.akunId,
            debit: l.debit,
            kredit: l.kredit,
            keterangan: l.keterangan || null,
            proyekId: proyekBaris[i],
          })),
        },
      },
    });

    return nomor;
  });
}

// ---------- Jurnal Umum (manual) ----------

export async function buatJurnalManual(dataFormulir: FormData) {
  await wajibHakAksi("jurnal.buat");
  const keterangan = String(dataFormulir.get("keterangan") ?? "");
  const daftarBaris = bacaBarisJurnal(dataFormulir.get("baris"));
  const perusahaanId = await perusahaanDokumenBaru(dataFormulir);

  await buatJurnalSeimbang(keterangan, daftarBaris, "MANUAL", "JU", perusahaanId, await bacaProyekId(dataFormulir, db, perusahaanId));

  revalidatePath("/buku-besar/jurnal");
  redirect("/buku-besar/jurnal");
}

// ---------- Kas Masuk / Kas Keluar ----------

function bacaFormulirKas(dataFormulir: FormData) {
  const akunKasId = String(dataFormulir.get("akunKasId") ?? "");
  const akunLawanId = String(dataFormulir.get("akunLawanId") ?? "");
  const keterangan = String(dataFormulir.get("keterangan") ?? "").trim();
  if (!akunKasId) throw new Error("Akun Kas/Bank wajib dipilih");
  if (!akunLawanId) throw new Error("Akun lawan wajib dipilih");
  if (akunKasId === akunLawanId) throw new Error("Akun Kas/Bank dan akun lawan tidak boleh sama");
  const jumlah = bacaUang(dataFormulir.get("jumlah"), "Jumlah");
  const karyawanId = String(dataFormulir.get("karyawanId") ?? "").trim() || null;
  return { akunKasId, akunLawanId, keterangan, jumlah, karyawanId };
}

/**
 * Kasbon: akun lawan = akun kasbon (pemetaan "piutangKasbon", bawaan 1-1700 Piutang Lain-lain) wajib menyebut
 * karyawan, supaya subledger kasbon per karyawan selalu cocok dengan saldo akunnya. Karyawan hanya boleh diisi untuk
 * akun itu.
 */
async function periksaKasbon(akunLawanId: string, karyawanId: string | null, perusahaanId: string) {
  const gaji = await akunGajiBawaan(db);
  // setoran PPh 21 wajib lewat dokumen Setoran PPh 21 (keputusan user sesudah tahap 2 no. 4), supaya penjaga pembatalan
  // penggajian membaca masa yang benar-benar disetor
  if (gaji.hutangPph21?.id === akunLawanId) throw new Error(`Akun ${gaji.hutangPph21.kode} ${gaji.hutangPph21.nama} hanya disetor lewat SDM › Setoran PPh 21`);
  const akunKasbon = gaji.piutangKasbon;
  const kasbon = akunKasbon?.id === akunLawanId;
  if (kasbon && !karyawanId) throw new Error(`Akun ${akunKasbon!.kode} ${akunKasbon!.nama} dipakai untuk kasbon; pilih karyawannya`);
  if (!kasbon && karyawanId) throw new Error(`Karyawan hanya diisi untuk kasbon (akun lawan ${akunKasbon?.kode ?? "1-1700"})`);
  if (karyawanId) await pastikanKaryawanMilik(db, [karyawanId], perusahaanId);
}

/**
 * Rincian Kas Keluar per proyek (tahap 3) dari isian JSON `rincianProyek`. Kosong = tidak dibagi. Bila diisi: minimal
 * dua rincian, jumlah tiap rincian positif, totalnya sama dengan jumlah dokumen, proyek tidak berulang, tidak bersama
 * proyek kepala atau kasbon, dan proyeknya milik perusahaan dokumen.
 */
async function bacaRincianProyek(
  dataFormulir: FormData,
  ctx: { jenis: "MASUK" | "KELUAR"; jumlah: Desimal; proyekId: string | null; karyawanId: string | null; perusahaanId: string },
): Promise<{ proyekId: string | null; jumlah: Desimal; keterangan: string | null; urutan: number }[]> {
  const raw = dataFormulir.get("rincianProyek");
  if (typeof raw !== "string" || !raw.trim()) return [];
  let isi: unknown;
  try {
    isi = JSON.parse(raw);
  } catch {
    throw new Error("Format rincian proyek tidak valid");
  }
  if (!Array.isArray(isi)) throw new Error("Format rincian proyek tidak valid");
  const rincian = (isi as { proyekId?: unknown; jumlah?: unknown; keterangan?: unknown }[])
    .map((r, urutan) => ({
      proyekId: typeof r.proyekId === "string" && r.proyekId.trim() ? r.proyekId.trim() : null,
      jumlah: uang(r.jumlah as string | number | undefined),
      keterangan: typeof r.keterangan === "string" && r.keterangan.trim() ? r.keterangan.trim() : null,
      urutan,
    }))
    .filter((r) => !r.jumlah.isZero() || r.proyekId);
  if (rincian.length === 0) return [];
  if (ctx.jenis !== "KELUAR") throw new Error("Rincian per proyek hanya untuk Kas Keluar");
  if (ctx.karyawanId) throw new Error("Kasbon tidak bisa dibagi ke beberapa proyek");
  if (ctx.proyekId) throw new Error("Pilih salah satu: Proyek / Event untuk seluruh jumlah, atau rincian per proyek");
  if (rincian.length < 2) throw new Error("Rincian per proyek minimal dua baris; untuk satu proyek pakai isian Proyek / Event");
  if (rincian.some((r) => !r.jumlah.gt(0))) throw new Error("Jumlah setiap rincian proyek wajib lebih dari nol");
  const kunci = rincian.map((r) => r.proyekId ?? "");
  if (new Set(kunci).size !== kunci.length) throw new Error("Satu proyek hanya boleh muncul sekali di rincian (termasuk Tanpa proyek)");
  const total = jumlahkan(rincian.map((r) => r.jumlah));
  if (!total.equals(ctx.jumlah)) throw new Error(`Total rincian proyek ${format(total)} belum sama dengan jumlah ${format(ctx.jumlah)}`);
  // proyek perusahaan yang tidak boleh diakses diperlakukan seperti tidak ada (sama dengan bacaProyekId)
  for (const r of rincian) if (r.proyekId) await bacaProyekId(formulirProyek(r.proyekId), db, ctx.perusahaanId);
  return rincian;
}

function formulirProyek(proyekId: string): FormData {
  const f = new FormData();
  f.set("proyekId", proyekId);
  return f;
}

/**
 * Kas Masuk / Kas Keluar.
 *
 * Dengan alur persetujuan menyala, dokumennya disimpan lebih dulu di DokumenKas (DRAFT) dan BELUM
 * menjadi baris Jurnal: di Produksia keberadaan satu baris Jurnal berarti sudah masuk buku besar,
 * jadi draf kas tidak boleh berupa Jurnal. Jurnal KM/KK dibuat saat dokumen disetujui.
 * Dengan alur persetujuan mati, perilakunya sama seperti sebelumnya: langsung menjadi jurnal.
 */
async function buatDokumenKas(jenis: "MASUK" | "KELUAR", dataFormulir: FormData) {
  const pengguna = await wajibHakAksi(jenis === "MASUK" ? "kas-masuk.buat" : "kas-keluar.buat");
  const { akunKasId, akunLawanId, keterangan, jumlah, karyawanId } = bacaFormulirKas(dataFormulir);
  const perusahaanId = await perusahaanDokumenBaru(dataFormulir);
  const proyekId = await bacaProyekId(dataFormulir, db, perusahaanId);
  await periksaKasbon(akunLawanId, karyawanId, perusahaanId);
  const rincianProyek = await bacaRincianProyek(dataFormulir, { jenis, jumlah, proyekId, karyawanId, perusahaanId });
  const zero = D(0);
  const halaman = jenis === "MASUK" ? "/kas-bank/masuk" : "/kas-bank/keluar";
  const label = jenis === "MASUK" ? "Kas Masuk" : "Kas Keluar";

  const langsung = !(await persetujuanWajib(db));
  // kasbon dan Kas Keluar berincian proyek selalu lewat DokumenKas: dokumen itulah subledger kasbon dan tempat rinciannya
  if (langsung && !karyawanId && rincianProyek.length === 0) {
    await buatJurnalSeimbang(
      keterangan || label,
      jenis === "MASUK"
        ? [
            { akunId: akunKasId, debit: jumlah, kredit: zero, keterangan },
            { akunId: akunLawanId, debit: zero, kredit: jumlah, keterangan },
          ]
        : [
            { akunId: akunLawanId, debit: jumlah, kredit: zero, keterangan },
            { akunId: akunKasId, debit: zero, kredit: jumlah, keterangan },
          ],
      jenis === "MASUK" ? "KAS_MASUK" : "KAS_KELUAR",
      jenis === "MASUK" ? "KM" : "KK",
      perusahaanId,
      proyekId,
    );
    revalidatePath(halaman);
    redirect(halaman);
  }

  await pastikanAkunRinci(db, [akunKasId, akunLawanId]);
  // draf dengan akun milik perusahaan lain ditolak sekarang, sama dengan mode langsung, tidak menunggu disetujui
  await pastikanAkunMilik(db, [akunKasId, akunLawanId], perusahaanId);
  const nomor = await nomorDokumenBerikutnya(db.dokumenKas, jenis === "MASUK" ? "KM" : "KK");
  // Kasbon tanpa alur persetujuan tetap disimpan sebagai DokumenKas (langsung disetujui dan dijurnal), karena
  // dokumen inilah subledger kasbon per karyawan.
  await db.$transaction(async (tx) => {
    const d = await tx.dokumenKas.create({
      data: {
        nomor, perusahaanId, jenis, akunKasId, akunLawanId, jumlah, keterangan: keterangan || null, proyekId, karyawanId, dibuatOleh: pengguna.nama,
        ...(langsung ? dataLangsungDisetujui(pengguna) : dataDraf(pengguna)),
        ...(rincianProyek.length > 0 ? { rincianProyek: { create: rincianProyek } } : {}),
      },
    });
    if (langsung) await BERKAS.dokumenKas.posting(tx, d.id);
  });

  revalidatePath(halaman);
  revalidatePath("/persetujuan");
  redirect(halaman);
}

export async function buatKasMasuk(dataFormulir: FormData) {
  return buatDokumenKas("MASUK", dataFormulir);
}

export async function buatKasKeluar(dataFormulir: FormData) {
  return buatDokumenKas("KELUAR", dataFormulir);
}

// ---------- Varian untuk <FormulirAksi> (mengembalikan pesan error, bukan throw) ----------

export async function buatJurnalManualFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatJurnalManual(dataFormulir));
}
export async function buatKasMasukFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatKasMasuk(dataFormulir));
}
export async function buatKasKeluarFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatKasKeluar(dataFormulir));
}
