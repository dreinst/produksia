import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import { cariAtauBuatKategori, kunciNama } from "@/lib/kategoriAnggaran";
import { JENIS_LOG_KATALOG_BIAYA, PANJANG_CATATAN_ITEM, bacaHargaItem, bacaNamaItem, bacaSatuanItem, catatRiwayatHargaItem, hargaNol, sinkronTandaHargaNol } from "@/lib/katalogBiaya";
import { catatAktivitas } from "@/lib/log";
import { D, format, type Desimal } from "@/lib/uang";

/*
 * Impor Katalog Biaya dari berkas usulan hasil ekstraksi kwitansi dan proposal (kontrak di
 * /Users/mcdonny/ndru/produksia-katalog/KONTRAK-KATALOG.md), dipakai skrip/impor-katalog-biaya.ts. Bukan "use server".
 *
 * Idempoten: item dicocokkan lewat kunci nama (huruf kecil, spasi tunggal). Item yang sudah ada TIDAK diubah harga,
 * nama, satuan, maupun statusnya (harga hanya berubah lewat Pemilik atau pengajuan); yang ditambahkan hanya kategori
 * yang belum tertaut. Beda harga dilaporkan supaya bisa diajukan dari halaman Katalog Biaya. Item `perluDicek` masuk
 * MENUNGGU (belum muncul di pilihan baris anggaran sampai Pemilik memverifikasi), sisanya TERVERIFIKASI dengan harga
 * pertama tercatat di riwayat.
 *
 * Kategori usulan dicocokkan dulu dengan kategori yang ada (tanpa beda huruf besar), lalu lewat peta kategori (nama
 * usulan ke nama kategori yang ada, mis. "Sound, Lighting & LED" ke Produksi; bawaan di skrip/peta-kategori-katalog.json).
 * Yang tetap tidak cocok dilaporkan di belumTerpetakan dan hanya dibuat (urutan 1000) bila `buatKategori`, yang dipakai
 * sesudah user menyetujui daftar itu; tanpa itu kategori tersebut dilewati, dan item tanpa satu pun kategori dikenal
 * dilewati. Item berharga 0 boleh masuk, ditandai "Perlu dicek", dan memicu notifikasi ke Pemilik (sinkronTandaHargaNol).
 */

type Klien = PrismaClient | Prisma.TransactionClient;

export type BarisUsulan = {
  item: unknown;
  satuan: unknown;
  kategori: unknown;
  harga: unknown;
  hargaMin?: unknown;
  hargaMaks?: unknown;
  jumlahKemunculan?: unknown;
  kepercayaan?: unknown;
  perluDicek?: unknown;
  catatan?: unknown;
};

export type RencanaItem = {
  nama: string;
  namaKunci: string;
  satuan: string;
  harga: Desimal;
  perluDicek: boolean;
  catatan: string | null;
  kategori: string[];
  /** isi untuk item yang sudah ada */
  adaId: string | null;
  kategoriBaruTertaut: string[];
  bedaHarga: { sekarang: Desimal; usulan: Desimal } | null;
};

/** Peta kategori: nama kategori usulan ke nama kategori yang sudah ada. */
export type PetaKategori = Record<string, string>;

export type RencanaImpor = {
  baru: RencanaItem[];
  sudahAda: RencanaItem[];
  kategoriDibuat: string[];
  /** kategori usulan yang diarahkan peta ke kategori yang ada, dengan jumlah barisnya */
  dipetakan: { asal: string; ke: string; baris: number }[];
  /** kategori usulan yang tidak ada dan tidak ada di peta, dengan jumlah barisnya (dibuat hanya dengan buatKategori) */
  belumTerpetakan: { nama: string; baris: number }[];
  dilewati: { baris: number; nama: string; alasan: string }[];
  peringatan: string[];
};

const teks = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const angka = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Catatan asal harga untuk item impor: kepercayaan, jumlah kemunculan, kisaran, dan catatan ekstraksi, ≤500 karakter. */
function susunCatatan(b: BarisUsulan): string | null {
  const bagian: string[] = [];
  const n = angka(b.jumlahKemunculan);
  const min = angka(b.hargaMin);
  const maks = angka(b.hargaMaks);
  const kepercayaan = teks(b.kepercayaan);
  const asal = [n ? `${n} kemunculan` : "", min !== null && maks !== null && min !== maks ? `kisaran ${format(min)} s.d. ${format(maks)}` : "", kepercayaan ? `kepercayaan ${kepercayaan}` : ""].filter(Boolean);
  if (asal.length) bagian.push(`Impor kwitansi: ${asal.join(", ")}`);
  const c = teks(b.catatan);
  if (c) bagian.push(c);
  const hasil = bagian.join(". ");
  return hasil ? [...hasil].slice(0, PANJANG_CATATAN_ITEM).join("") : null;
}

/** Membaca dan memeriksa larik usulan, lalu menyusun rencana terhadap isi basis data sekarang (tanpa menulis). */
export async function susunRencanaImpor(
  klien: Klien,
  data: unknown,
  opsi: { buatKategori: boolean; kategoriTambahan?: readonly string[]; petaKategori?: PetaKategori },
): Promise<RencanaImpor> {
  if (!Array.isArray(data)) throw new Error("Berkas usulan harus berisi larik objek");
  const kategoriAda = new Map((await klien.kategoriAnggaran.findMany({ select: { nama: true, namaKunci: true } })).map((k) => [k.namaKunci, k.nama]));
  // kategori yang pasti ada saat diterapkan (kategori bawaan yang disiapkan skrip bila tabel masih kosong)
  for (const k of opsi.kategoriTambahan ?? []) if (!kategoriAda.has(kunciNama(k))) kategoriAda.set(kunciNama(k), k);
  const rencana: RencanaImpor = { baru: [], sudahAda: [], kategoriDibuat: [], dipetakan: [], belumTerpetakan: [], dilewati: [], peringatan: [] };
  // peta: kunci nama usulan ke nama kategori yang ada; tujuan yang tidak ada diabaikan dengan peringatan
  const peta = new Map<string, string>();
  for (const [asal, ke] of Object.entries(opsi.petaKategori ?? {})) {
    if (typeof ke !== "string" || !kategoriAda.has(kunciNama(ke))) {
      rencana.peringatan.push(`Peta kategori: "${asal}" diarahkan ke "${String(ke)}" yang tidak ada di Produksia, diabaikan`);
      continue;
    }
    peta.set(kunciNama(asal), kategoriAda.get(kunciNama(ke))!);
  }
  const dipetakan = new Map<string, { asal: string; ke: string; baris: number }>();
  const belum = new Map<string, { nama: string; baris: number }>();
  const perKunci = new Map<string, RencanaItem>();
  const kategoriDibuat = new Map<string, string>();

  data.forEach((mentah: BarisUsulan, i) => {
    const baris = i + 1;
    let nama = "";
    try {
      if (!mentah || typeof mentah !== "object") throw new Error("bukan objek");
      nama = bacaNamaItem(teks(mentah.item));
      const satuan = bacaSatuanItem(teks(mentah.satuan));
      if (typeof mentah.harga !== "number") throw new Error("harga harus angka");
      const harga = bacaHargaItem(mentah.harga);
      const daftarKategori = Array.isArray(mentah.kategori) ? mentah.kategori.map(teks).filter(Boolean) : [];
      if (daftarKategori.length === 0) throw new Error("tanpa kategori");
      const kategori: string[] = [];
      for (const k of daftarKategori) {
        const kunci = kunciNama(k);
        if (kategoriAda.has(kunci)) kategori.push(kategoriAda.get(kunci)!);
        else if (peta.has(kunci)) {
          const ke = peta.get(kunci)!;
          if (!kategori.includes(ke)) kategori.push(ke);
          const d = dipetakan.get(kunci) ?? { asal: k, ke, baris: 0 };
          d.baris++;
          dipetakan.set(kunci, d);
        } else {
          belum.set(kunci, { nama: k, baris: (belum.get(kunci)?.baris ?? 0) + 1 });
          if (!opsi.buatKategori) {
            rencana.peringatan.push(`Baris ${baris} ${nama}: kategori "${k}" belum ada dan belum terpetakan, dilewati`);
            continue;
          }
          if ([...k].length > 60) {
            rencana.peringatan.push(`Baris ${baris} ${nama}: kategori "${k}" lebih dari 60 karakter, dilewati`);
            continue;
          }
          if (!kategoriDibuat.has(kunci)) kategoriDibuat.set(kunci, k.split(/\s+/).filter(Boolean).join(" "));
          kategori.push(kategoriDibuat.get(kunci)!);
        }
      }
      if (kategori.length === 0) throw new Error("tidak ada kategori yang dikenal");
      const namaKunci = kunciNama(nama);
      const ganda = perKunci.get(namaKunci);
      if (ganda) {
        for (const k of kategori) if (!ganda.kategori.includes(k)) ganda.kategori.push(k);
        if (!ganda.harga.eq(harga)) rencana.peringatan.push(`Baris ${baris} ${nama}: nama sama dengan baris sebelumnya, harga ${format(harga)} diabaikan (dipakai ${format(ganda.harga)})`);
        return;
      }
      perKunci.set(namaKunci, { nama, namaKunci, satuan, harga, perluDicek: mentah.perluDicek === true, catatan: susunCatatan(mentah), kategori, adaId: null, kategoriBaruTertaut: [], bedaHarga: null });
    } catch (e) {
      rencana.dilewati.push({ baris, nama: nama || teks((mentah as BarisUsulan | null)?.item) || "-", alasan: (e as Error).message });
    }
  });

  const ada = await klien.itemBiaya.findMany({
    where: { namaKunci: { in: [...perKunci.keys()] } },
    select: { id: true, namaKunci: true, satuan: true, harga: true, kategori: { select: { kategori: { select: { nama: true } } } } },
  });
  const adaPerKunci = new Map(ada.map((a) => [a.namaKunci, a]));
  for (const r of perKunci.values()) {
    const a = adaPerKunci.get(r.namaKunci);
    if (!a) {
      rencana.baru.push(r);
      continue;
    }
    const tertaut = new Set(a.kategori.map((k) => k.kategori.nama));
    r.adaId = a.id;
    r.kategoriBaruTertaut = r.kategori.filter((k) => !tertaut.has(k));
    if (!D(a.harga).eq(r.harga) || a.satuan !== r.satuan) r.bedaHarga = { sekarang: D(a.harga), usulan: r.harga };
    if (a.satuan !== r.satuan) rencana.peringatan.push(`${r.nama}: satuan di katalog ${a.satuan}, usulan ${r.satuan} (tidak diubah)`);
    rencana.sudahAda.push(r);
  }
  // kategori yang benar-benar dibutuhkan item yang akan ditulis
  const dipakai = new Set([...rencana.baru.flatMap((r) => r.kategori), ...rencana.sudahAda.flatMap((r) => r.kategoriBaruTertaut)]);
  rencana.kategoriDibuat = [...kategoriDibuat.values()].filter((k) => dipakai.has(k));
  rencana.dipetakan = [...dipetakan.values()];
  rencana.belumTerpetakan = [...belum.values()];
  return rencana;
}

const PELAKU = { id: "skrip-uji", nama: "Impor Katalog Biaya" };

/** Menulis rencana dalam satu transaksi. Hasil: jumlah yang benar-benar ditulis (dijalankan ulang = semua nol). */
export async function terapkanRencanaImpor(
  tx: Prisma.TransactionClient,
  rencana: RencanaImpor,
): Promise<{ itemDibuat: number; menunggu: number; hargaNol: number; tautanDitambah: number; kategoriDibuat: number }> {
  const idKategori = new Map<string, string>();
  let kategoriDibuat = 0;
  const pastikanKategori = async (nama: string) => {
    const kunci = kunciNama(nama);
    if (!idKategori.has(kunci)) {
      const k = await cariAtauBuatKategori(tx, nama);
      if (k.baru) kategoriDibuat++;
      idKategori.set(kunci, k.id);
    }
    return idKategori.get(kunci)!;
  };
  let itemDibuat = 0;
  let menunggu = 0;
  let tautanDitambah = 0;
  let jumlahHargaNol = 0;
  for (const r of rencana.baru) {
    const kategoriIds = [];
    for (const k of r.kategori) kategoriIds.push(await pastikanKategori(k));
    // createMany + skipDuplicates: impor serentak atau item yang ditambah di sela rencana tidak digandakan
    const { count } = await tx.itemBiaya.createMany({
      data: [{ nama: r.nama, namaKunci: r.namaKunci, satuan: r.satuan, harga: r.harga, status: r.perluDicek ? "MENUNGGU" : "TERVERIFIKASI", catatan: r.catatan, dibuatOleh: PELAKU.nama }],
      skipDuplicates: true,
    });
    const item = await tx.itemBiaya.findUniqueOrThrow({ where: { namaKunci: r.namaKunci }, select: { id: true } });
    const t = await tx.kategoriItemBiaya.createMany({ data: kategoriIds.map((kategoriId) => ({ kategoriId, itemBiayaId: item.id })), skipDuplicates: true });
    if (count === 1) {
      itemDibuat++;
      if (r.perluDicek) menunggu++;
      else await catatRiwayatHargaItem(tx, PELAKU, { itemBiayaId: item.id, hargaLama: null, hargaBaru: r.harga, keterangan: "Harga pertama dari impor kwitansi" });
      if (hargaNol(r.harga)) {
        jumlahHargaNol++;
        await sinkronTandaHargaNol(tx, item.id);
      }
    } else tautanDitambah += t.count;
  }
  for (const r of rencana.sudahAda) {
    if (!r.adaId || r.kategoriBaruTertaut.length === 0) continue;
    const ids = [];
    for (const k of r.kategoriBaruTertaut) ids.push(await pastikanKategori(k));
    const t = await tx.kategoriItemBiaya.createMany({ data: ids.map((kategoriId) => ({ kategoriId, itemBiayaId: r.adaId! })), skipDuplicates: true });
    tautanDitambah += t.count;
  }
  if (itemDibuat + tautanDitambah + kategoriDibuat > 0) {
    await catatAktivitas(tx, PELAKU, {
      aksi: "IMPOR",
      jenis: JENIS_LOG_KATALOG_BIAYA,
      nomor: "Impor Katalog Biaya",
      keterangan: `${itemDibuat} item dibuat (${menunggu} menunggu verifikasi, ${jumlahHargaNol} berharga 0 perlu dicek), ${tautanDitambah} tautan kategori ditambah, ${kategoriDibuat} kategori dibuat`,
      modul: "anggaran-proyek",
      meta: { itemDibuat, menunggu, hargaNol: jumlahHargaNol, tautanDitambah, kategoriDibuat },
    });
  }
  return { itemDibuat, menunggu, hargaNol: jumlahHargaNol, tautanDitambah, kategoriDibuat };
}
