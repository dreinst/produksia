import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/*
 * Tanda tangan HMAC API internal v1 Produksia dan dproabsent. Sama persis dengan src/lib/integrasi/tanda.js di
 * dproabsent (berkas itu sumber kontraknya):
 *   X-Kunci = kunci klien · X-Waktu = epoch detik ·
 *   X-Tanda = hex HMAC-SHA256(rahasia, `${waktu}\n${METODE}\n${path?query}\n${sha256hex(badan)}`)
 * path?query ditulis persis seperti di baris permintaan HTTP (sudah ter-encode, tanpa "?" bila tanpa query). Badan
 * kosong memakai sha256 string kosong. Selisih waktu lebih dari 300 detik ditolak. Murni, tanpa env dan basis data.
 */

export const BATAS_SELISIH_DETIK = 300;

export const sha256Hex = (teks: string) => createHash("sha256").update(teks ?? "", "utf8").digest("hex");

type Bagian = { waktu: string | number; metode: string; pathQuery: string; badan: string };

export function teksKanonik({ waktu, metode, pathQuery, badan }: Bagian) {
  return `${waktu}\n${String(metode).toUpperCase()}\n${pathQuery}\n${sha256Hex(badan ?? "")}`;
}

export function buatTanda(rahasia: string, bagian: Bagian) {
  return createHmac("sha256", rahasia).update(teksKanonik(bagian), "utf8").digest("hex");
}

export function headerTanda(o: { kunci: string; rahasia: string; metode: string; pathQuery: string; badan: string; waktu?: number }) {
  const waktu = o.waktu ?? Math.floor(Date.now() / 1000);
  return { "X-Kunci": o.kunci, "X-Waktu": String(waktu), "X-Tanda": buatTanda(o.rahasia, { waktu, metode: o.metode, pathQuery: o.pathQuery, badan: o.badan }) };
}

/** Perbandingan waktu tetap; panjang berbeda langsung gagal. */
export function samaAman(a: string | null | undefined, b: string | null | undefined) {
  const x = Buffer.from(String(a ?? ""), "utf8");
  const y = Buffer.from(String(b ?? ""), "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
}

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
  if (!/^\d{1,12}$/.test(waktuMasuk)) return { status: 401, galat: "X-Waktu tidak sah." };
  const sekarang = o.sekarangDetik ?? Math.floor(Date.now() / 1000);
  if (Math.abs(sekarang - Number(waktuMasuk)) > BATAS_SELISIH_DETIK) return { status: 401, galat: "Permintaan kedaluwarsa." };
  if (!samaAman(kunciMasuk, o.kunci)) return { status: 401, galat: "Tanda tangan tidak sah." };
  const harus = buatTanda(o.rahasia, { waktu: waktuMasuk, metode: o.metode, pathQuery: o.pathQuery, badan: o.badan });
  if (!samaAman(String(tandaMasuk).toLowerCase(), harus)) return { status: 401, galat: "Tanda tangan tidak sah." };
  return null;
}

/**
 * Permintaan lewat Traefik (proxy publik Coolify). Next mengisi sendiri x-forwarded-for dan x-forwarded-host di setiap
 * permintaan, jadi keduanya TIDAK dipakai. Traefik selalu mengirim x-real-ip dan x-forwarded-server, yang tidak
 * ditambahkan Next.
 */
export function lewatProxy(header: (nama: string) => string | null) {
  return Boolean(header("x-real-ip") || header("x-forwarded-server"));
}
