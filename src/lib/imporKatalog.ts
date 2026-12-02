import type { Prisma } from "@/prisma-klien/client";
import { D, jumlahkan, kali, type Desimal } from "@/lib/uang";
import { catatAktivitas, type PelakuLog } from "@/lib/log";
import { catatPerubahanHarga, hitungUlangHargaPaket, kunciKatalog } from "@/lib/katalog";

/*
 * Impor katalog harga dari berkas JSON hasil ekstrak proposal (skrip/impor-katalog.ts, data di skrip/data/). Berkas
 * JSON menyalin proposal apa adanya (termasuk baris kembar), lalu fungsi di sini:
 * - periksaTotal: mencocokkan qty x harga tiap baris, subtotal subkategori, total kategori, dan grand total dengan
 *   angka PDF, tanpa menyentuh basis data;
 * - rencanaKatalog: menggabungkan baris kembar (nama, satuan, dan harga sama) jadi satu item di kategori terdekat
 *   yang memuat semua kemunculannya;
 * - imporKatalog: menulis kategori dan item secara idempoten (kategori dicari dari nama dan induk, item dari kode
 *   P<nomor>-<no baris>). Item yang sudah ada tidak diubah, supaya harga yang sudah dikoreksi admin tidak tertimpa.
 */

export type ItemJson = {
  no: string;
  nama: string;
  deskripsi?: string | null;
  qty: number;
  satuan: string;
  durasi?: string | null;
  harga: number;
  jumlahPdf?: number | null;
  hargaBelumDitetapkan?: boolean;
  catatan?: string;
  kategoriKomponen?: string;
  komponen?: (ItemJson & { jumlahPerPaket: number })[];
};
export type SubkategoriJson = { nama: string; judulPdf?: string; subtotalPdf?: number | null; item: ItemJson[] };
export type KategoriJson = { kode: string; nama: string; totalPdf: number; pengali?: { jumlah: number; satuan: string; catatan?: string }; item?: ItemJson[]; subkategori?: SubkategoriJson[] };
export type KatalogJson = { sumber: string; judul?: string; perusahaan: string; grandTotalPdf: number; kategori: KategoriJson[] };

export type HasilPeriksa = {
  kategori: { kode: string; nama: string; totalPdf: number; hitung: number; selisih: number }[];
  subkategori: { kategori: string; nama: string; subtotalPdf: number; hitung: number; selisih: number }[];
  baris: { no: string; nama: string; hitung: number; jumlahPdf: number; selisih: number }[];
  paket: { no: string; nama: string; harga: number; jumlahKomponen: number; selisih: number }[];
  grandTotalPdf: number;
  jumlahTotalKategoriPdf: number;
  grandTotalHitung: number;
};

const n = (d: Desimal) => d.toNumber();
const nilaiBaris = (i: ItemJson) => kali(i.qty, i.harga);

/** Cocokkan angka JSON dengan angka PDF. Selisih = hitung - PDF. */
export function periksaTotal(data: KatalogJson): HasilPeriksa {
  const hasil: HasilPeriksa = { kategori: [], subkategori: [], baris: [], paket: [], grandTotalPdf: data.grandTotalPdf, jumlahTotalKategoriPdf: 0, grandTotalHitung: 0 };
  const cekBaris = (i: ItemJson) => {
    if (i.jumlahPdf !== undefined && i.jumlahPdf !== null) {
      const h = nilaiBaris(i);
      if (!h.eq(i.jumlahPdf)) hasil.baris.push({ no: i.no, nama: i.nama, hitung: n(h), jumlahPdf: i.jumlahPdf, selisih: n(h.minus(i.jumlahPdf)) });
    }
    if (i.komponen?.length) {
      const k = jumlahkan(i.komponen.map((x) => kali(x.harga, x.jumlahPerPaket)));
      hasil.paket.push({ no: i.no, nama: i.nama, harga: i.harga, jumlahKomponen: n(k), selisih: n(k.minus(i.harga)) });
    }
  };
  let grand = D(0);
  for (const k of data.kategori) {
    const langsung = k.item ?? [];
    langsung.forEach(cekBaris);
    let total = jumlahkan(langsung.map(nilaiBaris));
    for (const s of k.subkategori ?? []) {
      s.item.forEach(cekBaris);
      const sub = jumlahkan(s.item.map(nilaiBaris));
      if (s.subtotalPdf !== undefined && s.subtotalPdf !== null) {
        hasil.subkategori.push({ kategori: k.nama, nama: s.nama, subtotalPdf: s.subtotalPdf, hitung: n(sub), selisih: n(sub.minus(s.subtotalPdf)) });
      }
      total = total.plus(sub);
    }
    if (k.pengali) total = kali(total, k.pengali.jumlah);
    hasil.kategori.push({ kode: k.kode, nama: k.nama, totalPdf: k.totalPdf, hitung: n(total), selisih: n(total.minus(k.totalPdf)) });
    hasil.jumlahTotalKategoriPdf += k.totalPdf;
    grand = grand.plus(total);
  }
  hasil.grandTotalHitung = n(grand);
  return hasil;
}

export type ItemRencana = {
  kode: string;
  nama: string;
  deskripsi: string | null;
  satuan: string;
  satuanDurasi: string | null;
  harga: number;
  hargaBelumDitetapkan: boolean;
  /** [kategori, subkategori atau null] */
  tempat: [string, string | null];
  kemunculan: string[];
  komponen: { kunci: string; jumlah: number }[];
  kunci: string;
};
export type Duplikat = { nama: string; kemunculan: { no: string; tempat: string }[]; tempatKatalog: string; deskripsiBerbeda: boolean };

const rapikan = (t: string) => t.trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");
const kunciItem = (i: ItemJson) => `${rapikan(i.nama)}|${rapikan(i.satuan)}|${D(i.harga).toFixed(2)}`;
const labelTempat = (t: [string, string | null]) => (t[1] ? `${t[0]} › ${t[1]}` : t[0]);

/** Rencana item katalog: baris kembar digabung, kode stabil dari nomor baris kemunculan pertama. */
export function rencanaKatalog(data: KatalogJson): { item: ItemRencana[]; duplikat: Duplikat[]; kategori: { nama: string; sub: string[] }[] } {
  const nomor = /^(\d+)/.exec(data.sumber)?.[1] ?? "X";
  const peta = new Map<string, { contoh: ItemJson; tempat: [string, string | null][]; no: string[]; deskripsi: (string | null)[]; komponen: { kunci: string; jumlah: number }[] }>();
  const urutanKunci: string[] = [];
  const kategori: { nama: string; sub: string[] }[] = [];
  const tambahSub = (k: { nama: string; sub: string[] }, nama: string) => {
    if (!k.sub.includes(nama)) k.sub.push(nama);
  };
  const catat = (i: ItemJson, tempat: [string, string | null]) => {
    const kunci = kunciItem(i);
    let e = peta.get(kunci);
    if (!e) {
      e = { contoh: i, tempat: [], no: [], deskripsi: [], komponen: [] };
      peta.set(kunci, e);
      urutanKunci.push(kunci);
    }
    e.tempat.push(tempat);
    e.no.push(i.no);
    e.deskripsi.push(i.deskripsi?.trim() || null);
    return { kunci, e };
  };
  for (const k of data.kategori) {
    const kat = { nama: k.nama, sub: [] as string[] };
    kategori.push(kat);
    const kunjungi = (i: ItemJson, sub: string | null) => {
      const { e } = catat(i, [k.nama, sub]);
      if (i.komponen?.length) {
        const tempatKomponen = i.kategoriKomponen ?? sub;
        if (i.kategoriKomponen) tambahSub(kat, i.kategoriKomponen);
        e.komponen = i.komponen.map((x) => ({ kunci: catat(x, [k.nama, tempatKomponen]).kunci, jumlah: x.jumlahPerPaket }));
      }
    };
    for (const i of k.item ?? []) kunjungi(i, null);
    for (const s of k.subkategori ?? []) {
      tambahSub(kat, s.nama);
      for (const i of s.item) kunjungi(i, s.nama);
    }
  }
  // komponen paket ditempatkan sesudah subkategori induknya di urutan kategori
  const item: ItemRencana[] = [];
  const duplikat: Duplikat[] = [];
  for (const kunci of urutanKunci) {
    const e = peta.get(kunci)!;
    const samaKategori = e.tempat.every((t) => t[0] === e.tempat[0][0]);
    const samaSub = samaKategori && e.tempat.every((t) => t[1] === e.tempat[0][1]);
    const tempat: [string, string | null] = samaSub ? e.tempat[0] : samaKategori ? [e.tempat[0][0], null] : e.tempat[0];
    const deskripsiSama = e.deskripsi.every((d) => d === e.deskripsi[0]);
    if (e.no.length > 1) {
      duplikat.push({ nama: e.contoh.nama, kemunculan: e.no.map((no, i) => ({ no, tempat: labelTempat(e.tempat[i]) })), tempatKatalog: labelTempat(tempat), deskripsiBerbeda: !deskripsiSama });
    }
    item.push({
      kode: `P${nomor}-${e.no[0]}`,
      nama: e.contoh.nama.trim(),
      deskripsi: deskripsiSama ? e.deskripsi[0] : null,
      satuan: e.contoh.satuan,
      satuanDurasi: e.contoh.durasi ?? null,
      harga: e.contoh.harga,
      hargaBelumDitetapkan: !!e.contoh.hargaBelumDitetapkan,
      tempat,
      kemunculan: e.no,
      komponen: e.komponen,
      kunci,
    });
  }
  return { item, duplikat, kategori };
}

export type HasilImpor = { kategoriBaru: number; itemBaru: number; itemSudahAda: number; komponenBaru: number; perKategori: { kategori: string; item: number }[] };

/**
 * Tulis rencana ke basis data dalam satu transaksi (pemanggil membuka transaksinya). Idempoten: menjalankan ulang
 * tidak membuat kategori, item, maupun komponen ganda dan tidak mengubah item yang sudah ada.
 */
export async function imporKatalog(tx: Prisma.TransactionClient, data: KatalogJson, pelaku: PelakuLog): Promise<HasilImpor> {
  await kunciKatalog(tx);
  const rencana = rencanaKatalog(data);
  if (!(await tx.perusahaan.findUnique({ where: { id: data.perusahaan }, select: { id: true } }))) throw new Error(`Perusahaan ${data.perusahaan} tidak ada`);
  const hasil: HasilImpor = { kategoriBaru: 0, itemBaru: 0, itemSudahAda: 0, komponenBaru: 0, perKategori: [] };

  const pastikanKategori = async (nama: string, indukId: string | null): Promise<string> => {
    const ada = await tx.kelompokBarang.findFirst({ where: { nama, indukId }, orderBy: { id: "asc" }, select: { id: true } });
    if (ada) return ada.id;
    const maks = await tx.kelompokBarang.aggregate({ where: { indukId }, _max: { urutan: true } });
    const k = await tx.kelompokBarang.create({ data: { nama, indukId, urutan: (maks._max.urutan ?? 0) + 1 } });
    hasil.kategoriBaru++;
    return k.id;
  };
  const idTempat = new Map<string, string>();
  for (const k of rencana.kategori) {
    const idK = await pastikanKategori(k.nama, null);
    idTempat.set(labelTempat([k.nama, null]), idK);
    for (const s of k.sub) idTempat.set(labelTempat([k.nama, s]), await pastikanKategori(s, idK));
  }

  const idPerKunci = new Map<string, string>();
  const paketBaru: ItemRencana[] = [];
  const urutanTempat = new Map<string, number>();
  for (const i of rencana.item) {
    const kelompokId = idTempat.get(labelTempat(i.tempat))!;
    const ada = await tx.barang.findUnique({ where: { kode: i.kode }, select: { id: true } });
    if (ada) {
      idPerKunci.set(i.kunci, ada.id);
      hasil.itemSudahAda++;
      continue;
    }
    if (urutanTempat.get(kelompokId) === undefined) {
      const maks = await tx.barang.aggregate({ where: { kelompokId }, _max: { urutan: true } });
      urutanTempat.set(kelompokId, maks._max.urutan ?? 0);
    }
    const urutan = urutanTempat.get(kelompokId)! + 1;
    urutanTempat.set(kelompokId, urutan);
    const b = await tx.barang.create({
      data: {
        kode: i.kode,
        nama: i.nama,
        deskripsi: i.deskripsi,
        jenis: "JASA",
        satuan: i.satuan,
        satuanDurasi: i.satuanDurasi,
        hargaJual: i.harga,
        hargaBelumDitetapkan: i.hargaBelumDitetapkan,
        sumber: data.sumber,
        kelompokId,
        perusahaanId: data.perusahaan,
        urutan,
      },
      select: { id: true, kode: true, nama: true, perusahaanId: true },
    });
    idPerKunci.set(i.kunci, b.id);
    hasil.itemBaru++;
    await catatPerubahanHarga(tx, pelaku, b, null, D(i.harga), `impor ${data.sumber}`);
    if (i.komponen.length) paketBaru.push(i);
  }
  for (const p of paketBaru) {
    const paketId = idPerKunci.get(p.kunci)!;
    if ((await tx.komponenPaketBarang.count({ where: { paketId } })) > 0) continue;
    await tx.komponenPaketBarang.createMany({ data: p.komponen.map((k, i) => ({ paketId, komponenId: idPerKunci.get(k.kunci)!, jumlah: k.jumlah, urutan: i + 1 })) });
    hasil.komponenBaru += p.komponen.length;
    await hitungUlangHargaPaket(tx, pelaku, paketId, `komponen paket impor ${data.sumber}`);
  }
  for (const k of rencana.kategori) {
    const tempat = [labelTempat([k.nama, null]), ...k.sub.map((s) => labelTempat([k.nama, s]))];
    hasil.perKategori.push({ kategori: k.nama, item: rencana.item.filter((i) => tempat.includes(labelTempat(i.tempat))).length });
  }
  if (hasil.itemBaru > 0 || hasil.kategoriBaru > 0) {
    await catatAktivitas(tx, pelaku, {
      aksi: "IMPOR",
      jenis: "Katalog Harga",
      nomor: data.sumber,
      keterangan: `Impor katalog dari ${data.sumber}: ${hasil.kategoriBaru} kategori dan ${hasil.itemBaru} item baru`,
      modul: "penjualan",
      perusahaanId: data.perusahaan,
      meta: { kategoriBaru: hasil.kategoriBaru, itemBaru: hasil.itemBaru, itemSudahAda: hasil.itemSudahAda },
    });
  }
  return hasil;
}

/** Baca dan periksa bentuk berkas JSON katalog. */
export function bacaKatalogJson(teks: string): KatalogJson {
  const d = JSON.parse(teks) as KatalogJson;
  if (!d || typeof d.sumber !== "string" || !Array.isArray(d.kategori) || typeof d.perusahaan !== "string") throw new Error("Berkas katalog tidak berbentuk { sumber, perusahaan, kategori[] }");
  const no = new Set<string>();
  const cek = (i: ItemJson) => {
    if (!i.no || !i.nama?.trim() || !i.satuan?.trim() || typeof i.harga !== "number" || i.harga < 0 || typeof i.qty !== "number") throw new Error(`Baris ${i.no ?? "?"} ${i.nama ?? ""} tidak lengkap`);
    if (no.has(i.no)) throw new Error(`Nomor baris ${i.no} dipakai dua kali`);
    no.add(i.no);
    for (const k of i.komponen ?? []) {
      if (!(k.jumlahPerPaket > 0)) throw new Error(`Komponen ${k.no} tanpa jumlahPerPaket`);
      cek(k);
    }
  };
  for (const k of d.kategori) {
    for (const i of k.item ?? []) cek(i);
    for (const s of k.subkategori ?? []) s.item.forEach(cek);
  }
  return d;
}
