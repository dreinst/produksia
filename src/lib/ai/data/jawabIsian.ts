import { db } from "@/lib/db";
import { punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { catatAktivitas } from "@/lib/log";
import { D } from "@/lib/uang";
import { hariIniWib } from "@/lib/waktu";
import { tahunPenuh, type Waktu } from "@/lib/ai/periodeData";
import type { JenisNama } from "@/lib/ai/bentukData";
import { cocokNama, rp, SIFAT, type NamaAlat, type ParamAlat } from "@/lib/ai/alatData";
import type { PrismaClient } from "@/prisma-klien/client";
import { bolehTanyaData, hakBaca, TanpaHak, bacaSaja, type HakBaca, type SumberSesi } from "@/lib/ai/data/hakData";
import { bacaIsian, type Jalan, type IsianData, type PilihanData, type JawabanData, type Panggilan } from "@/lib/ai/data/isianData";
import { simpanKonteks, type Cakupan, type Konteks } from "@/lib/ai/data/konteksData";
import { SEMUA_WAKTU, pilihPeriode, waktuDari, type Tolak, type HasilPeriode } from "@/lib/ai/data/periodeTanya";
import { kerjakan, type HasilAlat } from "@/lib/ai/data/hasilAlat";
import { bacaNama } from "@/lib/ai/data/namaData";

export type Calon = { c: Panggilan; nama: string[]; w: Waktu; ragu?: boolean; mirip?: boolean };
export type Siap = { c: Panggilan; nama: string[]; periode: Exclude<HasilPeriode, Tolak> };

function isianDari(c: Panggilan, hp: Exclude<HasilPeriode, Tolak>, h: HakBaca): IsianData {
  const waktu = SIFAT[c.alat].waktu, ramal = c.alat === "target_forecast" && c.fokus.startsWith("forecast");
  const nanti = c.fokus === "akan_jatuh_tempo";
  const xs = waktu === "kini" || ((ramal || nanti) && hp.bawaan) ? [] : ramal || nanti ? hp.xs : waktu === "titik" && c.banding === "tidak" && c.bagi !== "bulan" ? hp.xs.map((x) => ({ dari: x.sampai, sampai: x.sampai })) : hp.asal.filter((x) => x.label !== SEMUA_WAKTU);
  return { alat: c.alat, fokus: c.fokus, perusahaan: c.perusahaan === "aktif" ? (h.aktif ?? "semua") : c.perusahaan, cari: c.cari, status: c.status, basis: c.basis, daftar: c.daftar, urut: c.urut, batas: c.batas, bagi: c.bagi, banding: c.banding, ...(c.antara ? { antara: c.antara } : {}), ...(c.syarat ? { syarat: c.syarat } : {}), ...(c.tepat ? { tepat: true } : {}), periode: xs.map((x) => ({ dari: x.dari, sampai: x.sampai })) };
}

export const cakupanDari = (x: Siap, h: HakBaca): Cakupan => ({ panggilan: x.c.perusahaan === "aktif" && !x.c.antara ? { ...x.c, perusahaan: h.aktif ?? "aktif" } : x.c, periode: x.periode.bawaan ? [] : x.periode.asal.filter((p) => p.label !== SEMUA_WAKTU) });

export async function susunPilihan(sesi: SumberSesi, klien: PrismaClient, h: HakBaca, calon: Calon[], kini: string, kosong: string[] = []): Promise<(PilihanData & { siap: Siap })[]> {
  const hasil: (PilihanData & { siap: Siap })[] = [];
  let jalan = 0;
  for (const { c, nama, w } of calon) {
    const hp = pilihPeriode(c, w, kini), lain = "alasan" in hp;
    const calonWaktu = lain ? hp.bacaan ?? (hp.calon.length ? hp.calon.map((x) => [x]) : [[]]) : [null];
    for (const p of calonWaktu) {
      if (hasil.length >= 3 || jalan++ >= 9) return hasil;
      const periode = p ? pilihPeriode(c, waktuDari(p), kini) : hp;
      if ("alasan" in periode) continue;
      try {
        const r = await kerjakan(sesi, klien, c, h, periode, kini, nama);
        if (!r.berangka && r.tafsir) kosong.push(r.tafsir);
        if (r.berangka && !hasil.some((x) => x.label === r.tafsir)) hasil.push({ label: r.tafsir, isian: isianDari(c, periode, h), siap: { c, nama, periode } });
      } catch (galat) {
        if (!(galat instanceof TanpaHak)) throw galat;
      }
    }
  }
  return hasil;
}

export async function jawabSiap(sesi: SumberSesi, klien: PrismaClient, h: HakBaca, kunci: string, siap: Siap[], kini: string, denganSelisih = false, dasar: Konteks["dasar"] = ""): Promise<JawabanData> {
  const hasil: HasilAlat[] = [], jalan: Jalan[] = [];
  for (const x of siap) hasil.push(await kerjakan(sesi, klien, x.c, h, x.periode, kini, x.nama, jalan));
  const belum = hasil.find((r) => r.belumBisa);
  if (belum) return { teks: `Aku belum bisa membaca ${belum.belumBisa}.`, sumber: [belum.sumber], cara: "data: belum (alat)" };
  simpanKonteks(kunci, { cakupan: siap.map((x) => cakupanDari(x, h)), dasar });
  const [a, b] = hasil, kalimat = b ? hasil.map((r) => r.kalimat[0]) : a.kalimat;
  if (denganSelisih && a.utama?.satuan === "Rp" && b?.utama?.satuan === "Rp" && a.utama.angka !== null && b.utama.angka !== null) kalimat.push(`Selisihnya ${rp(D(a.utama.angka).minus(b.utama.angka).abs())}.`);
  return { teks: [...kalimat, ...new Set(hasil.flatMap((r) => r.catatan))].join(" "), tabel: hasil.find((r) => r.tabel)?.tabel, sumber: hasil.map((r) => r.sumber).filter((x, i, xs) => xs.findIndex((y) => y.href === x.href) === i), cara: `data: ${JSON.stringify(siap.map((x) => x.c))}`, jalan };
}

export async function bacaTercatat(pengguna: PenggunaSesi, h: HakBaca, panggilan: Panggilan[], kerja: (klien: PrismaClient) => Promise<JawabanData>): Promise<JawabanData> {
  const alat = panggilan.map((c) => c.alat), pt = panggilan[0].perusahaan;
  await catatAktivitas(db, pengguna, { aksi: "BACA", jenis: "Leo", nomor: alat.join(", "), keterangan: `Leo membaca data: ${alat.map((a) => SIFAT[a].halaman).join(", ")}`, modul: "leo-data", perusahaanId: pt === "aktif" ? h.aktif : pt === "semua" ? null : pt });
  try {
    return await bacaSaja(kerja);
  } catch (galat) {
    if (galat instanceof TanpaHak) return { teks: "Data itu tidak terbuka untuk akunmu.", cara: "data: tanpa hak" };
    console.error("[leo-data]", galat instanceof Error ? galat.name : "galat tidak dikenal");
    return { teks: "Datanya belum bisa dibaca. Coba lagi sebentar lagi.", cara: "data: galat baca" };
  }
}

export const jenisCari = (c: Pick<Panggilan, "alat" | "fokus">): JenisNama | undefined => ({ laba_rugi: "akun", piutang: "klien", utang: "vendor", penjualan: "klien", pembelian: "vendor", stok: "barang", vendor_barang: "barang", rancangan: "rancangan", proyek: "acara", laba_proyek: "acara", pembayaran: c.fokus === "ke_vendor" ? "vendor" : "klien" } as Partial<Record<NamaAlat, JenisNama>>)[c.alat];
export async function jawabIsian(sesi: SumberSesi, isian: unknown, kini = hariIniWib()): Promise<JawabanData | null> {
  const pengguna = await sesi.pengguna();
  if (!pengguna || !bolehTanyaData(pengguna)) return null;
  const h = await hakBaca(pengguna, await sesi.aktif()), x = bacaIsian(isian, h, kini), basi: JawabanData = { teks: "Pilihan itu tidak berlaku lagi. Tulis pertanyaannya sekali lagi.", cara: "data: isian ditolak" };
  if (!x) return basi;
  const periode = pilihPeriode(x.c, waktuDari(x.periode), kini);
  if ("alasan" in periode) return basi;
  const kunci = await sesi.kunci();
  return bacaTercatat(pengguna, h, [x.c], async (klien) => {
    const cocok = x.c.cari ? await bacaNama(klien, pengguna, h, x.c.cari) : null, nama = (cocok?.get(jenisCari(x.c)!) ?? []).map((n) => n.nama).filter((n) => !x.c.tepat || cocokNama(n, x.c.cari, true));
    return jawabSiap(sesi, klien, h, kunci, [{ c: x.c, nama, periode }], kini);
  });
}

export const tautanBila = (pengguna: PenggunaSesi, hak: readonly string[], label: string, href: string) => (hak.every((x) => punyaHak(pengguna, x as "buku-besar.lihat")) ? [{ label, href }] : undefined);
export function halamanAlat(pengguna: PenggunaSesi, h: HakBaca, alat: NamaAlat, w: Waktu, kini: string) {
  const s = SIFAT[alat], p: ParamAlat = { fokus: s.fokus[0], cari: "", status: "", basis: "kas", daftar: false, urut: "terbesar" };
  return tautanBila(pengguna, s.hak, s.halaman, s.tautan({ klien: db as unknown as PrismaClient, pengguna, perusahaanId: h.aktif, periode: w.periode.length === 1 && w.periode[0].dari <= kini ? w.periode[0] : tahunPenuh(Number(kini.slice(0, 4)), kini), kini, p }));
}
