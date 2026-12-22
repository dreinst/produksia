"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Prisma } from "@/prisma-klien/client";
import { db } from "@/lib/db";
import { pastikanHak, wajibHakAksi } from "@/lib/otentikasi";
import { punyaHak } from "@/lib/hakAkses";
import { catatAktivitas } from "@/lib/log";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { PERUSAHAAN_UTAMA, lingkupPerusahaan, pastikanAksesPerusahaan, pastikanTerakses } from "@/lib/perusahaan";
import { BATAS_UANG_D5, kunciBarisProyek } from "@/lib/keuanganProyek";
import { cariAtauBuatKategori, kunciNama } from "@/lib/kategoriAnggaran";
import { kodeGradeSah } from "@/lib/gradeEvent";
import { D, format, kali } from "@/lib/uang";
import { dasarHargaSah, gabungKiriman, netSatuan, susunButir, type Butir, type DasarHarga, type IsiAcuan, type KirimanButir, type Skala } from "@/lib/acuanEvent";

/*
 * Aksi rancangan RAB dari acuan event (src/lib/acuanEvent.ts). Menyusun rancangan cukup dengan acuan-event.kelola.
 * NET, dasar harga, grade, dan penerapan ke anggaran proyek menuntut grade-event.kelola (Superadmin dan Pemilik), dan
 * diperiksa di sini, bukan hanya dengan menyembunyikan isian. Keterangan log tidak memuat harga.
 */

const MODUL = "acuan-event" as const;
const JENIS = "Rancangan RAB";
const RUTE = "/proyek/acuan-event";
const TIDAK_ADA = "Rancangan tidak ditemukan (mungkin sudah dihapus).";

function bacaBulat(v: unknown, label: string, min: number, maks: number): number {
  const n = Number(typeof v === "string" ? v.trim() || NaN : v);
  if (!Number.isInteger(n) || n < min || n > maks) throw new Error(`${label} harus bilangan bulat ${min} sampai ${maks.toLocaleString("id-ID")}`);
  return n;
}
function bacaKepala(m: { nama?: unknown; peserta?: unknown; hari?: unknown; titik?: unknown; tanggalAcara?: unknown }): { nama: string; skala: Skala; tanggalAcara: Date | null } {
  const nama = typeof m.nama === "string" ? m.nama.replace(/\u0000/g, "").trim() : "";
  if (!nama) throw new Error("Nama rancangan wajib diisi");
  if ([...nama].length > 120) throw new Error("Nama rancangan maksimal 120 karakter");
  const skala = { peserta: bacaBulat(m.peserta, "Peserta", 1, 1_000_000), hari: bacaBulat(m.hari, "Hari", 1, 60), titik: bacaBulat(m.titik, "Titik", 1, 10_000) };
  const t = typeof m.tanggalAcara === "string" ? m.tanggalAcara.trim() : "";
  const tanggalAcara = t ? new Date(`${t}T00:00:00Z`) : null;
  if (tanggalAcara && (!/^20\d\d-\d\d-\d\d$/.test(t) || Number.isNaN(tanggalAcara.getTime()) || tanggalAcara.toISOString().slice(0, 10) !== t)) throw new Error("Tanggal hari H tidak sah");
  return { nama, skala, tanggalAcara };
}
const json = (b: Butir[]) => b as unknown as Prisma.InputJsonValue;

export async function buatRancangan(fd: FormData) {
  const pengguna = await wajibHakAksi("acuan-event.kelola");
  const { nama, skala, tanggalAcara } = bacaKepala(Object.fromEntries(fd));
  const acuan = await db.acuanEvent.findUnique({ where: { jenis: String(fd.get("jenis") ?? "") } });
  if (!acuan) throw new Error("Pilih jenis event");
  const perusahaanId = (await lingkupPerusahaan()).perusahaanId ?? PERUSAHAAN_UTAMA;
  await pastikanAksesPerusahaan(pengguna, perusahaanId);
  const butir = susunButir(acuan.isi as unknown as IsiAcuan, skala);
  const { id } = await db.$transaction(async (tx) => {
    const r = await tx.rancanganEvent.create({
      data: { nama, jenis: acuan.jenis, ...skala, tanggalAcara, butir: json(butir), perusahaanId, dibuatOlehId: pengguna.id === "skrip-uji" ? null : pengguna.id, dibuatOlehNama: pengguna.nama },
      select: { id: true },
    });
    await catatAktivitas(tx, pengguna, { aksi: "BUAT", jenis: JENIS, nomor: nama, keterangan: `Rancangan ${acuan.nama} dibuat: ${skala.peserta} peserta, ${skala.hari} hari, ${skala.titik} titik`, modul: MODUL, entitasId: r.id, perusahaanId });
    return r;
  });
  revalidatePath(RUTE);
  redirect(`${RUTE}/${id}`);
}
export async function buatRancanganFormulir(_s: StatusFormulir, fd: FormData) {
  return jalankanFormulir(() => buatRancangan(fd));
}

/** Mengunci baris rancangan, lalu menolak yang tidak terakses, formulir usang, dan rancangan yang sudah diterapkan. */
async function kunciRancangan(tx: Prisma.TransactionClient, id: string, versi: number, pengguna: { id: string }) {
  await tx.$queryRaw`SELECT 1 FROM "RancanganEvent" WHERE "id" = ${id} FOR UPDATE`;
  const r = await pastikanTerakses(await tx.rancanganEvent.findUnique({ where: { id }, include: { acuan: true } }), TIDAK_ADA, pengguna);
  if (r.diterapkanPada) throw new Error("Rancangan ini sudah diterapkan ke anggaran proyek, jadi tidak bisa diubah lagi");
  if (r.versi !== versi) throw new Error("Rancangan sudah diubah pengguna lain. Muat ulang halaman lalu ulangi perubahan");
  return r;
}

export type KirimanRancangan = {
  versi: number; nama: string; peserta: number | string; hari: number | string; titik: number | string; tanggalAcara: string; butir: KirimanButir[];
  dasarHarga?: string; gradeKode?: string;
};

export async function simpanRancangan(id: string, k: KirimanRancangan) {
  const pengguna = await wajibHakAksi("acuan-event.kelola");
  const bolehNet = punyaHak(pengguna, "grade-event.kelola");
  const { nama, skala, tanggalAcara } = bacaKepala(k);
  if (!Array.isArray(k.butir)) throw new Error("Isi rancangan tidak terbaca");
  const harga: { dasarHarga?: DasarHarga; gradeKode?: string | null } = {};
  if (bolehNet) {
    if (!dasarHargaSah(k.dasarHarga)) throw new Error("Pilih dasar harga");
    if (k.gradeKode && !kodeGradeSah(k.gradeKode)) throw new Error("Grade tidak dikenal");
    harga.dasarHarga = k.dasarHarga;
    harga.gradeKode = k.gradeKode || null;
  }
  await db.$transaction(async (tx) => {
    const r = await kunciRancangan(tx, id, k.versi, pengguna);
    const isi = r.acuan.isi as unknown as IsiAcuan;
    const skalaBerubah = r.peserta !== skala.peserta || r.hari !== skala.hari || r.titik !== skala.titik;
    const butir = gabungKiriman(r.butir as unknown as Butir[], k.butir, {
      bolehNet,
      ...(skalaBerubah ? { hitunganLama: susunButir(isi, r), hitunganBaru: susunButir(isi, skala) } : {}),
    });
    await tx.rancanganEvent.update({ where: { id }, data: { nama, ...skala, tanggalAcara, ...harga, butir: json(butir), versi: { increment: 1 } } });
    await catatAktivitas(tx, pengguna, { aksi: "UBAH", jenis: JENIS, nomor: nama, keterangan: `Rancangan disimpan: ${butir.filter((b) => b.pilih).length} dari ${butir.length} kebutuhan dipilih`, modul: MODUL, entitasId: id, perusahaanId: r.perusahaanId });
  });
  revalidatePath(`${RUTE}/${id}`);
  revalidatePath(RUTE);
}
export async function simpanRancanganFormulir(id: string, k: KirimanRancangan): Promise<StatusFormulir> {
  return jalankanFormulir(() => simpanRancangan(id, k));
}

/** Proyek yang boleh menerima rancangan: masih berjalan atau ditunda. */
const STATUS_PENERIMA = ["BERJALAN", "DITUNDA"];

/**
 * Tiap butir terpilih menjadi satu baris anggaran proyek. Satuan, jumlah, dan harga satuan ditulis di catatan karena
 * CHECK BarisAnggaranProyek_item_check hanya mengizinkan kolomnya untuk baris item Katalog Biaya. Urutan kunci:
 * rancangan, lalu proyek. Rancangan yang sudah diterapkan ditolak, jadi klik ganda tidak menggandakan baris.
 */
export async function terapkanRancangan(id: string, versi: number, proyekId: string, pasangGrade: boolean) {
  const pengguna = await wajibHakAksi("acuan-event.kelola");
  pastikanHak(pengguna, "grade-event.kelola");
  pastikanHak(pengguna, "anggaran-proyek.buat");
  await db.$transaction(async (tx) => {
    const r = await kunciRancangan(tx, id, versi, pengguna);
    await kunciBarisProyek(tx, proyekId);
    const proyek = await pastikanTerakses(await tx.proyek.findUnique({ where: { id: proyekId }, select: { id: true, kode: true, status: true, perusahaanId: true } }), "Pilih proyek tujuan", pengguna);
    if (!STATUS_PENERIMA.includes(proyek.status)) throw new Error(`Proyek ${proyek.kode} sudah tidak berjalan`);
    const dasar = r.dasarHarga as DasarHarga;
    const terpilih = (r.butir as unknown as Butir[]).filter((b) => b.pilih);
    if (terpilih.length === 0) throw new Error("Belum ada kebutuhan yang dipilih");
    const kategori = new Map<string, string>();
    for (const [kunci, nama] of [...new Map(terpilih.map((b) => [kunciNama(b.kategori), b.kategori]))].sort(([a], [b]) => (a < b ? -1 : 1))) kategori.set(kunci, (await cariAtauBuatKategori(tx, nama)).id);
    const kosong = terpilih.filter((b) => netSatuan(b, dasar) === null).length;
    await tx.barisAnggaranProyek.createMany({
      data: terpilih.map((b) => {
        const s = netSatuan(b, dasar);
        const rencana = s === null ? D(0) : kali(b.jumlah, s);
        if (rencana.gt(BATAS_UANG_D5)) throw new Error(`Biaya ${b.nama} melebihi batas Rp 10 triliun`);
        const asal = s === null ? "NET belum ada di acuan, isi manual" : `NET satuan Rp ${format(s)} (${b.netIsi !== null ? "diisi manual" : `${dasar} dari ${b.harga!.jumlahData} data`})`;
        return {
          proyekId, kategoriId: kategori.get(kunciNama(b.kategori))!, deskripsi: [...b.nama].slice(0, 200).join(""), vendor: b.vendor || null, rencana,
          catatan: [b.catatan, `Volume ${b.jumlah.toLocaleString("id-ID")} ${b.satuan}, ${asal}`].filter(Boolean).join(" | "), kunciSumber: `acuan:${id}:${b.kunci}`.slice(0, 250),
        };
      }),
    });
    if (pasangGrade && r.gradeKode) {
      const isi = { kode: r.gradeKode, diubahOlehId: pengguna.id === "skrip-uji" ? null : pengguna.id, diubahOlehNama: pengguna.nama };
      const lama = await tx.gradeProyek.findUnique({ where: { proyekId }, select: { kode: true } });
      if (lama?.kode !== r.gradeKode) {
        await tx.gradeProyek.upsert({ where: { proyekId }, create: { proyekId, ...isi }, update: isi });
        await catatAktivitas(tx, pengguna, { aksi: "UBAH", jenis: "Grade Proyek", nomor: proyek.kode, keterangan: `Grade proyek ${lama ? `diubah dari ${lama.kode} ke` : "ditetapkan"} ${r.gradeKode} dari rancangan RAB`, modul: "grade-event", entitasId: proyekId, perusahaanId: proyek.perusahaanId });
      }
    }
    await tx.rancanganEvent.update({ where: { id }, data: { proyekId, diterapkanPada: new Date(), diterapkanOlehNama: pengguna.nama, versi: { increment: 1 } } });
    await catatAktivitas(tx, pengguna, { aksi: "TERAPKAN", jenis: JENIS, nomor: r.nama, keterangan: `Rancangan diterapkan ke ${proyek.kode}: ${terpilih.length} baris anggaran, ${kosong} belum ada harga`, modul: MODUL, entitasId: id, perusahaanId: proyek.perusahaanId });
  });
  revalidatePath(`${RUTE}/${id}`);
  revalidatePath(RUTE);
  revalidatePath(`/proyek/${proyekId}/keuangan`);
  revalidatePath("/proyek/keuangan");
}
export async function terapkanRancanganFormulir(id: string, versi: number, _s: StatusFormulir, fd: FormData) {
  return jalankanFormulir(() => terapkanRancangan(id, versi, String(fd.get("proyekId") ?? ""), fd.get("pasangGrade") === "on"));
}

export async function hapusRancangan(id: string, versi: number) {
  const pengguna = await wajibHakAksi("acuan-event.kelola");
  await db.$transaction(async (tx) => {
    const r = await kunciRancangan(tx, id, versi, pengguna);
    await tx.rancanganEvent.delete({ where: { id } });
    await catatAktivitas(tx, pengguna, { aksi: "HAPUS", jenis: JENIS, nomor: r.nama, keterangan: "Rancangan dihapus", modul: MODUL, entitasId: id, perusahaanId: r.perusahaanId });
  });
  revalidatePath(RUTE);
  redirect(RUTE);
}
export async function hapusRancanganFormulir(id: string, versi: number) {
  return jalankanFormulir(() => hapusRancangan(id, versi));
}
