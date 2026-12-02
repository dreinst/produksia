import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/*
 * Tanda tangan HMAC API internal v1 Produksia dan dproabsent. Sama persis dengan src/lib/integrasi/tanda.js di
 * dproabsent (berkas itu sumber kontraknya). Revisi 2 Des 2026 (temuan tinjau T2 no. 4, 8, dan 12):
 *   X-Kunci = kunci klien · X-Waktu = epoch detik ·
 *   X-Tanda = hex HMAC-SHA256(rahasia, `${waktu}\n${METODE}\n${path?query}\n${sha256hex(badan)}\n${Idempotency-Key}`)
 * path?query ditulis persis seperti di baris permintaan HTTP (sudah ter-encode, tanpa "?" bila tanpa query). Badan
 * kosong memakai sha256 string kosong; Idempotency-Key kosong untuk GET. Selisih waktu lebih dari 300 detik ditolak.
 * Jawaban: setiap jawaban rute integrasi membawa X-Waktu dan
 *   X-Tanda = hex HMAC-SHA256(rahasia, `${waktu}\nJAWABAN\n${status}\n${X-Tanda permintaan}\n${sha256hex(badan jawaban)}`)
 * supaya klien tahu jawaban itu dari pemilik rahasia dan untuk permintaan itu (bukan kontainer lain yang memakai alias
 * host yang sama, bukan jawaban lama yang diputar ulang). Murni, tanpa env dan basis data.
 */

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

/** Perbandingan waktu tetap; panjang berbeda langsung gagal. */
export function samaAman(a: string | null | undefined, b: string | null | undefined) {
  const x = Buffer.from(String(a ?? ""), "utf8");
  const y = Buffer.from(String(b ?? ""), "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
}

const waktuSah = (w: string | null | undefined) => /^\d{1,12}$/.test(String(w ?? ""));

/** null = sah; selain itu { status, galat } dengan pesan umum (tidak menyebut bagian yang salah). */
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

// ---------- jawaban ----------

type BagianJawaban = { waktu: string | number; status: number; tandaPermintaan: string; badan: string };

export function teksKanonikJawaban({ waktu, status, tandaPermintaan, badan }: BagianJawaban) {
  return `${waktu}\nJAWABAN\n${Number(status)}\n${String(tandaPermintaan ?? "").toLowerCase()}\n${sha256Hex(badan ?? "")}`;
}

export function buatTandaJawaban(rahasia: string, bagian: BagianJawaban) {
  return createHmac("sha256", rahasia).update(teksKanonikJawaban(bagian), "utf8").digest("hex");
}

/** Header tanda tangan satu jawaban keluar. */
export function headerJawaban(o: { rahasia: string; status: number; tandaPermintaan: string; badan: string; waktu?: number }) {
  const waktu = o.waktu ?? Math.floor(Date.now() / 1000);
  return { "X-Waktu": String(waktu), "X-Tanda": buatTandaJawaban(o.rahasia, { waktu, status: o.status, tandaPermintaan: o.tandaPermintaan, badan: o.badan }) };
}

/** true bila jawaban yang diterima klien bertanda tangan sah dan waktunya dalam 300 detik. */
export function jawabanSah(o: { header: (nama: string) => string | null; rahasia: string; status: number; tandaPermintaan: string; badan: string; sekarangDetik?: number }) {
  const waktu = o.header("x-waktu");
  const tanda = o.header("x-tanda");
  if (!o.rahasia || !waktu || !tanda || !waktuSah(waktu)) return false;
  const sekarang = o.sekarangDetik ?? Math.floor(Date.now() / 1000);
  if (Math.abs(sekarang - Number(waktu)) > BATAS_SELISIH_DETIK) return false;
  return samaAman(String(tanda).toLowerCase(), buatTandaJawaban(o.rahasia, { waktu, status: o.status, tandaPermintaan: o.tandaPermintaan, badan: o.badan }));
}

/**
 * Permintaan lewat Traefik (proxy publik Coolify). Next mengisi sendiri x-forwarded-for dan x-forwarded-host di setiap
 * permintaan, jadi keduanya TIDAK dipakai. Traefik selalu mengirim x-real-ip dan x-forwarded-server, yang tidak
 * ditambahkan Next.
 */
export function lewatProxy(header: (nama: string) => string | null) {
  return Boolean(header("x-real-ip") || header("x-forwarded-server"));
}
