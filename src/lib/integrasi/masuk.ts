import { db } from "@/lib/db";
import { Prisma } from "@/prisma-klien/client";
import { headerJawaban, lewatProxy, periksaTanda, sha256Hex } from "@/lib/integrasi/tanda";

/*
 * Pembungkus rute masuk /api/integrasi/v1/* (dipanggil dproabsent lewat jaringan Docker `coolify`). Urutan:
 *  1. tolak yang lewat Traefik (403): header x-real-ip atau x-forwarded-server;
 *  2. periksa tanda tangan HMAC dan selisih waktu (401), kunci dan rahasia dari env INTEGRASI_ABSEN_KUNCI dan
 *     INTEGRASI_ABSEN_RAHASIA (rahasia hanya di env; basis data hanya menyimpan hash badan permintaan);
 *  3. PUT dan POST wajib Idempotency-Key. Jawaban disimpan 7 hari di KunciIdempotensi; kunci yang sama untuk
 *     permintaan yang sama dijawab ulang (header Idempotent-Replayed), untuk permintaan lain ditolak 422, dan yang
 *     masih diproses ditolak 409. Kunci yang macet "sedang diproses" (proses mati di tengah jalan) lebih dari 5 menit
 *     dianggap kedaluwarsa dan diklaim ulang (temuan tinjau T2 no. 8);
 *  4. badan lebih dari 1 MB ditolak 413 sebelum dibaca seluruhnya;
 *  5. setiap jawaban, termasuk galat, ditandatangani (X-Waktu, X-Tanda; lihat tanda.ts) supaya dproabsent bisa
 *     memastikan jawaban dari Produksia dan untuk permintaan itu.
 * Rute ada di JALUR_PUBLIK (src/lib/hakAkses.ts) supaya tidak dialihkan ke /masuk; pemeriksaan sesi diganti tanda tangan.
 */

export const KLIEN_ABSEN = "absen";
const SIMPAN_MS = 7 * 86_400_000;
/** Klaim Idempotency-Key berstatus 0 lebih lama dari ini dianggap macet (proses mati sebelum menyimpan jawaban). */
const MACET_MS = 5 * 60_000;
/** Batas badan permintaan; rekap terbesar (sekitar 200 crew) jauh di bawah ini. */
export const BATAS_BADAN = 1_000_000;

export type Jawaban = { status: number; data: unknown };
export const jawab = (status: number, data: unknown): Jawaban => ({ status, data });
export const galat = (status: number, pesan: string): Jawaban => ({ status, data: { galat: pesan } });

/** Jawaban JSON; bila rahasia ada, ditandatangani terhadap X-Tanda permintaan. */
function json(j: Jawaban, tanda: { rahasia: string; tandaPermintaan: string }, header: Record<string, string> = {}) {
  const badan = JSON.stringify(j.data ?? null);
  const ttd = tanda.rahasia ? headerJawaban({ rahasia: tanda.rahasia, status: j.status, tandaPermintaan: tanda.tandaPermintaan, badan }) : {};
  return new Response(badan, { status: j.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...header, ...ttd } });
}

/** Baca badan dengan batas ukuran: null bila melewati batas (Content-Length atau isi sebenarnya). */
async function bacaBadanTerbatas(request: Request, batas = BATAS_BADAN): Promise<string | null> {
  const panjang = Number(request.headers.get("content-length") ?? "");
  if (Number.isFinite(panjang) && panjang > batas) return null;
  if (!request.body) return "";
  const pembaca = request.body.getReader();
  const potongan: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await pembaca.read();
    if (done) break;
    total += value.byteLength;
    if (total > batas) {
      await pembaca.cancel().catch(() => undefined);
      return null;
    }
    potongan.push(value);
  }
  return Buffer.concat(potongan).toString("utf8");
}

export function konfigAbsen() {
  return {
    kunci: process.env.INTEGRASI_ABSEN_KUNCI ?? "",
    rahasia: process.env.INTEGRASI_ABSEN_RAHASIA ?? "",
    url: (process.env.ABSEN_URL_INTERNAL ?? "").replace(/\/+$/, ""),
  };
}

type Penangan<P> = (konteks: { request: Request; params: P; badan: string; data: unknown; url: URL }) => Promise<Jawaban>;

export function ruteIntegrasi<P = Record<string, never>>(penangan: Penangan<P>) {
  return async function (request: Request, ctx: { params: Promise<P> }): Promise<Response> {
    const header = (n: string) => request.headers.get(n);
    const k = konfigAbsen();
    const ttd = { rahasia: k.rahasia, tandaPermintaan: header("x-tanda") ?? "" };
    const kirim = (j: Jawaban, h: Record<string, string> = {}) => json(j, ttd, h);
    if (lewatProxy(header)) return kirim(galat(403, "API integrasi hanya untuk jaringan internal."));
    const url = new URL(request.url);
    const pathQuery = url.pathname + url.search;
    const metode = request.method.toUpperCase();
    const badan = metode === "GET" || metode === "HEAD" ? "" : await bacaBadanTerbatas(request);
    if (badan === null) return kirim(galat(413, "Badan permintaan terlalu besar."));
    const tolak = periksaTanda({ header, kunci: k.kunci, rahasia: k.rahasia, metode, pathQuery, badan });
    if (tolak) return kirim(galat(tolak.status, tolak.galat));

    let data: unknown = null;
    if (badan) {
      try {
        data = JSON.parse(badan);
      } catch {
        return kirim(galat(400, "Badan bukan JSON."));
      }
    }
    const params = (await ctx.params) as P;
    const jalankan = async () => {
      try {
        return await penangan({ request, params, badan, data, url });
      } catch (e) {
        console.error(`[integrasi] galat rute ${url.pathname}: ${e instanceof Error ? e.message : String(e)}`);
        return galat(500, "Galat server.");
      }
    };
    if (metode === "GET") return kirim(await jalankan());

    const kunci = (header("idempotency-key") ?? "").trim();
    if (!kunci || kunci.length > 200) return kirim(galat(400, "Idempotency-Key wajib untuk PUT dan POST."));
    const hash = sha256Hex(`${metode}\n${pathQuery}\n${badan}`);
    const batas = new Date(Date.now() - SIMPAN_MS);
    // kunci kedaluwarsa, dan klaim "sedang diproses" yang macet lebih dari MACET_MS, dilepas dulu
    await db.kunciIdempotensi.deleteMany({ where: { kunci, OR: [{ dibuatPada: { lt: batas } }, { status: 0, dibuatPada: { lt: new Date(Date.now() - MACET_MS) } }] } });
    const baru = await db.$executeRaw`
      INSERT INTO "KunciIdempotensi" ("kunci", "klien", "metode", "jalur", "hashPermintaan", "status", "dibuatPada")
      VALUES (${kunci}, ${KLIEN_ABSEN}, ${metode}, ${url.pathname}, ${hash}, 0, CURRENT_TIMESTAMP)
      ON CONFLICT ("kunci") DO NOTHING`;
    if (baru === 0) {
      const lama = await db.kunciIdempotensi.findUnique({ where: { kunci } });
      if (!lama) return kirim(galat(409, "Permintaan dengan Idempotency-Key ini sedang diproses."));
      if (lama.hashPermintaan !== hash) return kirim(galat(422, "Idempotency-Key sudah dipakai untuk permintaan lain."));
      if (lama.status === 0) return kirim(galat(409, "Permintaan dengan Idempotency-Key ini sedang diproses."));
      return kirim({ status: lama.status, data: lama.jawaban }, { "Idempotent-Replayed": "true" });
    }
    const hasil = await jalankan();
    if (hasil.status >= 500) {
      // galat server tidak disimpan, supaya kiriman ulang dengan kunci yang sama dicoba lagi
      await db.kunciIdempotensi.delete({ where: { kunci } }).catch(() => undefined);
    } else {
      await db.kunciIdempotensi.update({ where: { kunci }, data: { status: hasil.status, jawaban: (hasil.data ?? Prisma.JsonNull) as Prisma.InputJsonValue } });
    }
    // bersih-bersih kunci kedaluwarsa sesekali (indeks dibuatPada)
    if (Math.random() < 0.05) await db.kunciIdempotensi.deleteMany({ where: { dibuatPada: { lt: batas } } }).catch(() => undefined);
    return kirim(hasil);
  };
}
