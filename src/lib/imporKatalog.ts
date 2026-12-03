import type { Prisma } from "@/prisma-klien/client";
import { D, jumlahkan, kali, type Desimal } from "@/lib/uang";
import { catatAktivitas, type PelakuLog } from "@/lib/log";
import { catatPerubahanHarga, hitungUlangHargaPaket, kunciKatalog } from "@/lib/katalog";

/*
 * Impor katalog harga dari berkas JSON hasil ekstrak proposal (skrip/impor-katalog.ts, data di skrip/data/). Berkas
 * JSON menyalin proposal apa adanya (termasuk baris kembar), lalu fungsi di sini:
 * - periksaTotal: mencocokkan qty x harga tiap baris, subtotal subkategori, total kategori, dan grand total dengan
 *   angka PDF, tanpa menyentuh basis data;
 * - rencanaKatalog: menyusun item dari bagian `katalog` (kurasi: nama generik, kategori per lini layanan DPRO, baris
 *   kembar digabung, titipan klien dipisah) dan memastikan setiap baris proposal terpakai tepat sekali;
 * - imporKatalog: menulis kategori dan item secara idempoten (kategori dicari dari nama dan induk, item dari kode
 *   P<nomor>-<no baris>), termasuk peralihan dari impor versi pertama yang mengikuti susunan proposal.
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
export type KategoriJson = {
  kode: string;
  nama: string;
  totalPdf: number;
  pengali?: { jumlah: number; satuan: string; catatan?: string };
  /** selisih total PDF terhadap rincian yang sudah diketahui sebabnya */
  selisihDijelaskan?: { jumlah: number; catatan: string };
  item?: ItemJson[];
  subkategori?: SubkategoriJson[];
};
/** Item katalog hasil kurasi: merujuk baris proposal di `asal`; isian yang tidak ditulis diambil dari baris pertama. */
export type ItemKurasiJson = {
  asal: string[];
  kode?: string;
  nama?: string;
  deskripsi?: string | null;
  satuan?: string;
  durasi?: string | null;
  harga?: number;
  hargaBelumDitetapkan?: boolean;
  hargaPdf?: number;
  catatan?: string;
  komponen?: { asal: string; jumlah: number }[];
};
export type KurasiJson = {
  kategori: { nama: string; item?: ItemKurasiJson[]; sub?: { nama: string; item: ItemKurasiJson[] }[] }[];
  titipan: { kategori: string; catatan: string; asal: string[] };
};
export type KatalogJson = { sumber: string; judul?: string; perusahaan: string; grandTotalPdf: number; kategori: KategoriJson[]; katalog: KurasiJson };

export type HasilPeriksa = {
  kategori: { kode: string; nama: string; totalPdf: number; hitung: number; selisih: number; dijelaskan: string | null }[];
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
    const selisih = n(total.minus(k.totalPdf));
    hasil.kategori.push({ kode: k.kode, nama: k.nama, totalPdf: k.totalPdf, hitung: n(total), selisih, dijelaskan: k.selisihDijelaskan?.jumlah === selisih ? k.selisihDijelaskan.catatan : null });
    hasil.jumlahTotalKategoriPdf += k.totalPdf;
    grand = grand.plus(total);
  }
  hasil.grandTotalHitung = n(grand);
  return hasil;
}

export type ItemRencana = {
  kode: string;
  nama: string;
  /** nama baris asal di proposal (tanpa kembar) */
  namaAsli: string[];
  deskripsi: string | null;
  satuan: string;
  satuanDurasi: string | null;
  harga: number;
  hargaBelumDitetapkan: boolean;
  /** [kategori, subkategori atau null] */
  tempat: [string, string | null];
  asal: string[];
  komponen: { kode: string; jumlah: number }[];
  titipan: boolean;
  keteranganSumber: string;
  hargaPdf?: number;
};
export type Rencana = {
  item: ItemRencana[];
  kategori: { nama: string; sub: string[] }[];
  kategoriTitipan: string;
  /** baris kembar yang digabung ke item lain: kode lama (hasil impor versi pertama) -> kode item */
  digabung: { kode: string; keKode: string; nama: string }[];
  digenerikkan: { kode: string; dari: string[]; ke: string }[];
  /** kategori bentukan impor versi pertama (menurut susunan proposal), dibersihkan saat peralihan */
  kategoriLama: { nama: string; induk: string | null }[];
};

const labelTempat = (t: [string, string | null]) => (t[1] ? `${t[0]} › ${t[1]}` : t[0]);
const unik = <T>(xs: T[]) => [...new Set(xs)];

/**
 * Rencana katalog dari bagian `katalog` berkas JSON: item kurasi (nama generik, kategori per lini layanan) dan baris
 * titipan klien. Setiap baris proposal harus dipakai tepat sekali, entah sebagai asal item atau sebagai titipan.
 * Kode item = P<nomor>-<baris asal pertama>, sama dengan kode impor versi pertama, supaya peralihan bisa mengenalinya.
 */
export function rencanaKatalog(data: KatalogJson): Rencana {
  const nomor = /^(\d+)/.exec(data.sumber)?.[1] ?? "X";
  const kodeDari = (no: string) => `P${nomor}-${no}`;
  const baris = new Map<string, ItemJson>();
  const kategoriLama: Rencana["kategoriLama"] = [];
  for (const k of data.kategori) {
    kategoriLama.push({ nama: k.nama, induk: null });
    const daftar = [...(k.item ?? []), ...(k.subkategori ?? []).flatMap((s) => s.item)];
    for (const s of k.subkategori ?? []) kategoriLama.push({ nama: s.nama, induk: k.nama });
    for (const i of daftar) {
      baris.set(i.no, i);
      if (i.kategoriKomponen && !kategoriLama.some((x) => x.nama === i.kategoriKomponen && x.induk === k.nama)) kategoriLama.push({ nama: i.kategoriKomponen, induk: k.nama });
      for (const c of i.komponen ?? []) baris.set(c.no, c);
    }
  }
  const kur = data.katalog;
  const dipakai = new Set<string>();
  const ambil = (no: string) => {
    const b = baris.get(no);
    if (!b) throw new Error(`Baris ${no} tidak ada di proposal`);
    if (dipakai.has(no)) throw new Error(`Baris ${no} dipakai dua kali di katalog`);
    dipakai.add(no);
    return b;
  };
  // kode per baris asal, untuk merujuk komponen paket
  const kodePerAsal = new Map<string, string>();
  const tempatItem: { i: ItemKurasiJson; tempat: [string, string | null] }[] = [];
  const kategori: Rencana["kategori"] = [];
  for (const k of kur.kategori) {
    kategori.push({ nama: k.nama, sub: (k.sub ?? []).map((s) => s.nama) });
    for (const i of k.item ?? []) tempatItem.push({ i, tempat: [k.nama, null] });
    for (const s of k.sub ?? []) for (const i of s.item) tempatItem.push({ i, tempat: [k.nama, s.nama] });
  }
  for (const { i } of tempatItem) {
    const kode = i.kode ?? (i.asal[0] ? kodeDari(i.asal[0]) : null);
    if (!kode) throw new Error(`Item ${i.nama ?? "?"} tanpa baris asal harus punya kode`);
    for (const a of i.asal) kodePerAsal.set(a, kode);
  }
  for (const a of kur.titipan.asal) kodePerAsal.set(a, kodeDari(a));
  const kodeKomponen = (no: string) => {
    const k = kodePerAsal.get(no);
    if (!k) throw new Error(`Komponen ${no} tidak ada di katalog`);
    return k;
  };

  const item: ItemRencana[] = [];
  const digabung: Rencana["digabung"] = [];
  for (const { i, tempat } of tempatItem) {
    const src = i.asal.map(ambil);
    const kode = i.kode ?? kodeDari(i.asal[0]);
    const nama = (i.nama ?? src[0]?.nama ?? "").trim();
    if (!nama) throw new Error(`Item ${kode} tanpa nama`);
    const hargaSrc = unik(src.map((b) => b.harga));
    if (i.harga === undefined && hargaSrc.length > 1) throw new Error(`Baris ${i.asal.join(", ")} berbeda harga; tulis harga item ${nama}`);
    const deskSrc = unik(src.map((b) => b.deskripsi?.trim() || null));
    const namaAsli = unik(src.map((b) => b.nama.trim()));
    const komponen = i.komponen
      ? i.komponen.map((c) => ({ kode: kodeKomponen(c.asal), jumlah: c.jumlah }))
      : (src[0]?.komponen ?? []).map((c) => ({ kode: kodeKomponen(c.no), jumlah: c.jumlahPerPaket }));
    const sumberBaris = i.asal.length ? `Baris ${i.asal.join(", ")} ${data.sumber}: ${namaAsli.join("; ")}.` : `Disusun dari ${data.sumber}.`;
    item.push({
      kode,
      nama,
      namaAsli,
      deskripsi: "deskripsi" in i ? (i.deskripsi ?? null) : deskSrc.length === 1 ? deskSrc[0] : null,
      satuan: i.satuan ?? src[0]?.satuan ?? "Paket",
      satuanDurasi: "durasi" in i ? (i.durasi ?? null) : (src[0]?.durasi ?? null),
      harga: i.harga ?? hargaSrc[0] ?? 0,
      hargaBelumDitetapkan: i.hargaBelumDitetapkan ?? src.some((b) => !!b.hargaBelumDitetapkan),
      tempat,
      asal: i.asal,
      komponen,
      titipan: false,
      keteranganSumber: i.catatan ? `${sumberBaris} ${i.catatan}` : sumberBaris,
      hargaPdf: i.hargaPdf,
    });
    for (const a of i.asal.slice(1)) digabung.push({ kode: kodeDari(a), keKode: kode, nama });
  }
  for (const no of kur.titipan.asal) {
    const b = ambil(no);
    item.push({
      kode: kodeDari(no),
      nama: b.nama.trim(),
      namaAsli: [b.nama.trim()],
      deskripsi: b.deskripsi?.trim() || null,
      satuan: b.satuan,
      satuanDurasi: b.durasi ?? null,
      harga: b.harga,
      hargaBelumDitetapkan: !!b.hargaBelumDitetapkan,
      tempat: [kur.titipan.kategori, null],
      asal: [no],
      komponen: (b.komponen ?? []).map((c) => ({ kode: kodeDari(c.no), jumlah: c.jumlahPerPaket })),
      titipan: true,
      keteranganSumber: `Titipan klien di ${data.sumber}, baris ${no}. ${kur.titipan.catatan}`,
    });
  }
  const lupa = [...baris.keys()].filter((no) => !dipakai.has(no));
  if (lupa.length) throw new Error(`Baris proposal belum masuk katalog maupun titipan: ${lupa.join(", ")}`);
  // harga paket = jumlah komponen
  const perKode = new Map(item.map((x) => [x.kode, x]));
  for (const x of item) {
    if (!x.komponen.length) continue;
    const ks = x.komponen.map((c) => {
      const k = perKode.get(c.kode);
      if (!k) throw new Error(`Komponen ${c.kode} paket ${x.nama} tidak ada`);
      if (k.komponen.length) throw new Error(`Komponen ${k.nama} di paket ${x.nama} adalah paket`);
      // paket yang ditawarkan tidak boleh memuat titipan klien (tinjauan akhir no. 4)
      if (!x.titipan && k.titipan) throw new Error(`Komponen ${k.nama} di paket ${x.nama} adalah titipan klien`);
      return k;
    });
    x.harga = n(jumlahkan(x.komponen.map((c, j) => kali(ks[j].harga, c.jumlah))));
    x.hargaBelumDitetapkan = ks.some((k) => k.hargaBelumDitetapkan);
  }
  const digenerikkan = item.filter((x) => !x.titipan && x.namaAsli.length && (x.namaAsli.length > 1 || x.namaAsli[0] !== x.nama)).map((x) => ({ kode: x.kode, dari: x.namaAsli, ke: x.nama }));
  return { item, kategori, kategoriTitipan: kur.titipan.kategori, digabung, digenerikkan, kategoriLama };
}

export type HasilImpor = {
  kategoriBaru: number;
  itemBaru: number;
  itemSudahAda: number;
  itemDikurasi: number;
  itemDigabung: number;
  kategoriLamaDihapus: number;
  komponenBaru: number;
  perKategori: { kategori: string; item: number }[];
};

/**
 * Tulis rencana ke basis data dalam satu transaksi (pemanggil membuka transaksinya). Idempoten: menjalankan ulang
 * tidak membuat kategori, item, maupun komponen ganda dan tidak mengubah item yang sudah dikurasi (harga dan nama yang
 * sudah diubah admin tidak tertimpa).
 *
 * Peralihan dari impor versi pertama (item bersumber sama dengan keteranganSumber kosong): item diberi nama generik
 * (nama lama dicatat di riwayat), dipindah ke kategori lini layanan, titipan dinonaktifkan, baris kembar yang digabung
 * dinonaktifkan, lalu kategori susunan proposal yang sudah kosong dihapus. Harga hanya diisi bila sebelumnya belum
 * ditetapkan.
 */
export async function imporKatalog(tx: Prisma.TransactionClient, data: KatalogJson, pelaku: PelakuLog): Promise<HasilImpor> {
  await kunciKatalog(tx);
  const r = rencanaKatalog(data);
  if (!(await tx.perusahaan.findUnique({ where: { id: data.perusahaan }, select: { id: true } }))) throw new Error(`Perusahaan ${data.perusahaan} tidak ada`);
  const hasil: HasilImpor = { kategoriBaru: 0, itemBaru: 0, itemSudahAda: 0, itemDikurasi: 0, itemDigabung: 0, kategoriLamaDihapus: 0, komponenBaru: 0, perKategori: [] };
  const adaImporLama = (await tx.barang.count({ where: { sumber: data.sumber, keteranganSumber: null } })) > 0;

  const pastikanKategori = async (nama: string, indukId: string | null, aktif = true): Promise<string> => {
    const ada = await tx.kelompokBarang.findFirst({ where: { nama, indukId }, orderBy: { id: "asc" }, select: { id: true } });
    if (ada) return ada.id;
    const maks = await tx.kelompokBarang.aggregate({ where: { indukId }, _max: { urutan: true } });
    const k = await tx.kelompokBarang.create({ data: { nama, indukId, aktif, urutan: (maks._max.urutan ?? 0) + 1 } });
    hasil.kategoriBaru++;
    return k.id;
  };
  const idTempat = new Map<string, string>();
  for (const k of r.kategori) {
    const idK = await pastikanKategori(k.nama, null);
    idTempat.set(labelTempat([k.nama, null]), idK);
    for (const s of k.sub) idTempat.set(labelTempat([k.nama, s]), await pastikanKategori(s, idK));
  }
  idTempat.set(labelTempat([r.kategoriTitipan, null]), await pastikanKategori(r.kategoriTitipan, null, false));

  // urutan di kategori mengikuti urutan berkas; dasar = urutan terbesar yang sudah ada saat item pertama masuk
  const posisi = new Map<ItemRencana, number>();
  const hitung = new Map<string, number>();
  for (const i of r.item) {
    const t = labelTempat(i.tempat);
    posisi.set(i, hitung.get(t) ?? 0);
    hitung.set(t, (hitung.get(t) ?? 0) + 1);
  }
  const dasar = new Map<string, number>();
  const urutanUntuk = async (kelompokId: string, i: ItemRencana) => {
    if (!dasar.has(kelompokId)) dasar.set(kelompokId, (await tx.barang.aggregate({ where: { kelompokId }, _max: { urutan: true } }))._max.urutan ?? 0);
    return dasar.get(kelompokId)! + posisi.get(i)! + 1;
  };

  const pilih = { id: true, kode: true, nama: true, perusahaanId: true, hargaJual: true, hargaBelumDitetapkan: true, keteranganSumber: true, sumber: true, aktif: true, kelompokId: true } as const;
  const idPerKode = new Map<string, string>();
  // komponen lebih dulu supaya paket bisa merujuknya
  for (const i of [...r.item.filter((x) => !x.komponen.length), ...r.item.filter((x) => x.komponen.length)]) {
    const kelompokId = idTempat.get(labelTempat(i.tempat))!;
    const ada = await tx.barang.findUnique({ where: { kode: i.kode }, select: pilih });
    let id: string;
    if (!ada) {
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
          keteranganSumber: i.keteranganSumber,
          titipanKlien: i.titipan,
          aktif: !i.titipan,
          kelompokId,
          perusahaanId: data.perusahaan,
          urutan: await urutanUntuk(kelompokId, i),
        },
        select: pilih,
      });
      id = b.id;
      hasil.itemBaru++;
      const ganti = i.namaAsli.length > 0 && (i.namaAsli.length > 1 || i.namaAsli[0] !== i.nama);
      await catatPerubahanHarga(tx, pelaku, b, null, D(i.harga), `impor ${data.sumber}${ganti ? `; nama di proposal: ${i.namaAsli.join("; ")}` : ""}`);
    } else if (ada.sumber === data.sumber && ada.keteranganSumber === null) {
      id = ada.id;
      const isiHarga = ada.hargaBelumDitetapkan && !i.hargaBelumDitetapkan && !i.komponen.length;
      const hargaBaru = isiHarga ? D(i.harga) : D(ada.hargaJual);
      await tx.barang.update({
        where: { id },
        data: {
          nama: i.nama,
          deskripsi: i.deskripsi,
          satuan: i.satuan,
          satuanDurasi: i.satuanDurasi,
          keteranganSumber: i.keteranganSumber,
          titipanKlien: i.titipan,
          aktif: i.titipan ? false : ada.aktif,
          hargaJual: hargaBaru,
          hargaBelumDitetapkan: isiHarga ? false : ada.hargaBelumDitetapkan,
          ...(ada.kelompokId !== kelompokId ? { kelompokId, urutan: await urutanUntuk(kelompokId, i) } : {}),
        },
      });
      if (ada.nama !== i.nama) {
        await tx.riwayatHargaBarang.create({
          data: {
            barangId: id,
            hargaLama: ada.hargaJual,
            hargaBaru: ada.hargaJual,
            penggunaId: null,
            penggunaNama: pelaku.nama,
            keterangan: `nama diganti dari "${ada.nama}" menjadi "${i.nama}" (kurasi katalog ${data.sumber})`,
          },
        });
      }
      await catatAktivitas(tx, pelaku, {
        aksi: "UBAH",
        jenis: "Katalog Harga",
        nomor: ada.kode,
        keterangan: `Kurasi katalog ${data.sumber}: ${ada.nama}${ada.nama !== i.nama ? ` menjadi ${i.nama}` : ""}${i.titipan ? " (titipan klien, dinonaktifkan)" : ""}`,
        modul: "penjualan",
        entitasId: id,
        meta: { namaLama: ada.nama, namaBaru: i.nama, titipan: i.titipan },
        perusahaanId: ada.perusahaanId,
      });
      await catatPerubahanHarga(tx, pelaku, ada, D(ada.hargaJual), hargaBaru, `kurasi katalog ${data.sumber}`);
      hasil.itemDikurasi++;
    } else {
      id = ada.id;
      hasil.itemSudahAda++;
    }
    idPerKode.set(i.kode, id);
    if (i.komponen.length && (await tx.komponenPaketBarang.count({ where: { paketId: id } })) === 0) {
      await tx.komponenPaketBarang.createMany({ data: i.komponen.map((k, j) => ({ paketId: id, komponenId: idPerKode.get(k.kode)!, jumlah: k.jumlah, urutan: j + 1 })) });
      hasil.komponenBaru += i.komponen.length;
      await hitungUlangHargaPaket(tx, pelaku, id, `komponen paket impor ${data.sumber}`);
    }
  }

  // baris kembar yang dulu tercatat sendiri: nonaktif, keluar dari kategori, dan menunjuk ke item gabungannya
  for (const g of r.digabung) {
    const b = await tx.barang.findUnique({ where: { kode: g.kode }, select: pilih });
    if (!b || b.sumber !== data.sumber || b.keteranganSumber !== null) continue;
    await tx.barang.update({ where: { id: b.id }, data: { aktif: false, kelompokId: null, keteranganSumber: `Digabung ke ${g.keKode} (${g.nama}) saat kurasi katalog ${data.sumber}.` } });
    await catatAktivitas(tx, pelaku, {
      aksi: "NONAKTIFKAN",
      jenis: "Katalog Harga",
      nomor: b.kode,
      keterangan: `${b.nama} digabung ke ${g.nama}`,
      modul: "penjualan",
      entitasId: b.id,
      perusahaanId: b.perusahaanId,
    });
    hasil.itemDigabung++;
  }

  // paket aktif hasil impor (termasuk komponen lama yang kini digabung dan dinonaktifkan) tidak boleh memuat komponen
  // titipan atau nonaktif; impor dibatalkan supaya datanya dibetulkan dulu (tinjauan akhir no. 4)
  const kotor = await tx.komponenPaketBarang.findMany({
    where: { paket: { sumber: data.sumber, aktif: true, titipanKlien: false }, komponen: { OR: [{ titipanKlien: true }, { aktif: false }] } },
    select: { paket: { select: { kode: true } }, komponen: { select: { kode: true } } },
    orderBy: [{ paketId: "asc" }, { urutan: "asc" }],
  });
  if (kotor.length) throw new Error(`Paket aktif berisi komponen titipan atau nonaktif: ${kotor.map((x) => `${x.paket.kode} memuat ${x.komponen.kode}`).join(", ")}`);

  // kategori susunan proposal dari impor versi pertama yang sudah kosong dihapus (subkategori dulu)
  if (adaImporLama) {
    const dipakai = new Set(idTempat.values());
    for (const k of [...r.kategoriLama.filter((x) => x.induk), ...r.kategoriLama.filter((x) => !x.induk)]) {
      const induk = k.induk ? await tx.kelompokBarang.findFirst({ where: { nama: k.induk, indukId: null }, select: { id: true } }) : null;
      if (k.induk && !induk) continue;
      const kat = await tx.kelompokBarang.findFirst({ where: { nama: k.nama, indukId: induk?.id ?? null }, select: { id: true, _count: { select: { barang: true, anak: true } } } });
      if (!kat || dipakai.has(kat.id) || kat._count.barang > 0 || kat._count.anak > 0) continue;
      await tx.kelompokBarang.delete({ where: { id: kat.id } });
      hasil.kategoriLamaDihapus++;
    }
  }

  for (const k of [...r.kategori.map((x) => x.nama), r.kategoriTitipan]) hasil.perKategori.push({ kategori: k, item: r.item.filter((i) => i.tempat[0] === k).length });
  if (hasil.itemBaru || hasil.kategoriBaru || hasil.itemDikurasi || hasil.itemDigabung) {
    await catatAktivitas(tx, pelaku, {
      aksi: "IMPOR",
      jenis: "Katalog Harga",
      nomor: data.sumber,
      keterangan: `Impor katalog dari ${data.sumber}: ${hasil.kategoriBaru} kategori dan ${hasil.itemBaru} item baru, ${hasil.itemDikurasi} item dikurasi, ${hasil.itemDigabung} digabung`,
      modul: "penjualan",
      perusahaanId: data.perusahaan,
      meta: { ...hasil, perKategori: undefined },
    });
  }
  return hasil;
}

/** Baca dan periksa bentuk berkas JSON katalog. */
export function bacaKatalogJson(teks: string): KatalogJson {
  const d = JSON.parse(teks) as KatalogJson;
  if (!d || typeof d.sumber !== "string" || !Array.isArray(d.kategori) || typeof d.perusahaan !== "string" || !Array.isArray(d.katalog?.kategori) || !Array.isArray(d.katalog?.titipan?.asal))
    throw new Error("Berkas katalog tidak berbentuk { sumber, perusahaan, kategori[], katalog: { kategori[], titipan } }");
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
