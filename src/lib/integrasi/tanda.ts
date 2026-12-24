import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const BATAS_SELISIH_DETIK = 300;

export const sha256Hex = (teks: string) => createHash("sha256").update(teks ?? "", "utf8").digest("hex");

type Bagian = { waktu: string | number; metode: string; pathQuery: string; badan: string; idempotencyKey?: string };

export function teksKanonik({ waktu, metode, pathQuery, badan, idempotencyKey }: Bagian) {
  return `${waktu}\n${String(metode).toUpperCase()}\n${pathQuery}\n${sha256Hex(badan ?? "")}\n${idempotencyKey ?? ""}`;
}

export function buatTanda(rahasia: string, bagian: Bagian) {
  return createHmac("sha256", rahasia).update(teksKanonik(bagian), "utf8").digest("hex");
}

export function headerTanda(o: { kunci: string; rahasia: string; metode: string; pathQuery: string; badan: string; idempotencyKey?: string; waktu?: number }) {
  const waktu = o.waktu ?? Math.floor(Date.now() / 1000);
  return {
    "X-Kunci": o.kunci,
    "X-Waktu": String(waktu),
    "X-Tanda": buatTanda(o.rahasia, { waktu, metode: o.metode, pathQuery: o.pathQuery, badan: o.badan, idempotencyKey: o.idempotencyKey }),
  };
}

export function samaAman(a: string | null | undefined, b: string | null | undefined) {
  const x = Buffer.from(String(a ?? ""), "utf8");
  const y = Buffer.from(String(b ?? ""), "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
}

const waktuSah = (w: string | null | undefined) => /^\d{1,12}$/.test(String(w ?? ""));

export function periksaTanda(o: {
  header: (nama: string) => string | null;
  kunci: string;
  rahasia: string;
  metode: string;
  pathQuery: string;
  badan: string;
  sekarangDetik?: number;
}): { status: number; galat: string } | null {
  if (!o.kunci || !o.rahasia) return { status: 503, galat: "Integrasi belum dikonfigurasi." };
  const kunciMasuk = o.header("x-kunci");
  const waktuMasuk = o.header("x-waktu");
  const tandaMasuk = o.header("x-tanda");
  if (!kunciMasuk || !waktuMasuk || !tandaMasuk) return { status: 401, galat: "Tanda tangan tidak lengkap." };
  if (!waktuSah(waktuMasuk)) return { status: 401, galat: "X-Waktu tidak sah." };
  const sekarang = o.sekarangDetik ?? Math.floor(Date.now() / 1000);
  if (Math.abs(sekarang - Number(waktuMasuk)) > BATAS_SELISIH_DETIK) return { status: 401, galat: "Permintaan kedaluwarsa." };
  if (!samaAman(kunciMasuk, o.kunci)) return { status: 401, galat: "Tanda tangan tidak sah." };
  const idempotencyKey = (o.header("idempotency-key") ?? "").trim();
  const harus = buatTanda(o.rahasia, { waktu: waktuMasuk, metode: o.metode, pathQuery: o.pathQuery, badan: o.badan, idempotencyKey });
  if (!samaAman(String(tandaMasuk).toLowerCase(), harus)) return { status: 401, galat: "Tanda tangan tidak sah." };
  return null;
}

type BagianJawaban = { waktu: string | number; status: number; tandaPermintaan: string; badan: string };

export function teksKanonikJawaban({ waktu, status, tandaPermintaan, badan }: BagianJawaban) {
  return `${waktu}\nJAWABAN\n${Number(status)}\n${String(tandaPermintaan ?? "").toLowerCase()}\n${sha256Hex(badan ?? "")}`;
}

export function buatTandaJawaban(rahasia: string, bagian: BagianJawaban) {
  return createHmac("sha256", rahasia).update(teksKanonikJawaban(bagian), "utf8").digest("hex");
}

export function headerJawaban(o: { rahasia: string; status: number; tandaPermintaan: string; badan: string; waktu?: number }) {
  const waktu = o.waktu ?? Math.floor(Date.now() / 1000);
  return { "X-Waktu": String(waktu), "X-Tanda": buatTandaJawaban(o.rahasia, { waktu, status: o.status, tandaPermintaan: o.tandaPermintaan, badan: o.badan }) };
}

export function jawabanSah(o: { header: (nama: string) => string | null; rahasia: string; status: number; tandaPermintaan: string; badan: string; sekarangDetik?: number }) {
  const waktu = o.header("x-waktu");
  const tanda = o.header("x-tanda");
  if (!o.rahasia || !waktu || !tanda || !waktuSah(waktu)) return false;
  const sekarang = o.sekarangDetik ?? Math.floor(Date.now() / 1000);
  if (Math.abs(sekarang - Number(waktu)) > BATAS_SELISIH_DETIK) return false;
  return samaAman(String(tanda).toLowerCase(), buatTandaJawaban(o.rahasia, { waktu, status: o.status, tandaPermintaan: o.tandaPermintaan, badan: o.badan }));
}

export function lewatProxy(header: (nama: string) => string | null) {
  return Boolean(header("x-real-ip") || header("x-forwarded-server"));
}
