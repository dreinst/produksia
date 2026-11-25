import { db } from "@/lib/db";
import { Prisma } from "@/prisma-klien/client";
import { lewatProxy, periksaTanda, sha256Hex } from "@/lib/integrasi/tanda";

/*
 * Pembungkus rute masuk /api/integrasi/v1/* (dipanggil dproabsent lewat jaringan Docker `coolify`). Urutan:
 *  1. tolak yang lewat Traefik (403): header x-real-ip atau x-forwarded-server;
 *  2. periksa tanda tangan HMAC dan selisih waktu (401), kunci dan rahasia dari env INTEGRASI_ABSEN_KUNCI dan
 *     INTEGRASI_ABSEN_RAHASIA (rahasia hanya di env; basis data hanya menyimpan hash badan permintaan);
 *  3. PUT dan POST wajib Idempotency-Key. Jawaban disimpan 7 hari di KunciIdempotensi; kunci yang sama untuk
 *     permintaan yang sama dijawab ulang (header Idempotent-Replayed), untuk permintaan lain ditolak 422, dan yang
 *     masih diproses ditolak 409.
 * Rute ada di JALUR_PUBLIK (src/lib/hakAkses.ts) supaya tidak dialihkan ke /masuk; pemeriksaan sesi diganti tanda tangan.
 */

export const KLIEN_ABSEN = "absen";
const SIMPAN_MS = 7 * 86_400_000;

export type Jawaban = { status: number; data: unknown };
export const jawab = (status: number, data: unknown): Jawaban => ({ status, data });
export const galat = (status: number, pesan: string): Jawaban => ({ status, data: { galat: pesan } });

const json = (j: Jawaban, header: Record<string, string> = {}) =>
  Response.json(j.data, { status: j.status, headers: { "Cache-Control": "no-store", ...header } });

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
    if (lewatProxy(header)) return json(galat(403, "API integrasi hanya untuk jaringan internal."));
    const url = new URL(request.url);
    const pathQuery = url.pathname + url.search;
    const metode = request.method.toUpperCase();
    const badan = metode === "GET" || metode === "HEAD" ? "" : await request.text();
    const k = konfigAbsen();
    const tolak = periksaTanda({ header, kunci: k.kunci, rahasia: k.rahasia, metode, pathQuery, badan });
    if (tolak) return json(galat(tolak.status, tolak.galat));

    let data: unknown = null;
    if (badan) {
      try {
        data = JSON.parse(badan);
      } catch {
        return json(galat(400, "Badan bukan JSON."));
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
    if (metode === "GET") return json(await jalankan());

    const kunci = (header("idempotency-key") ?? "").trim();
    if (!kunci || kunci.length > 200) return json(galat(400, "Idempotency-Key wajib untuk PUT dan POST."));
    const hash = sha256Hex(`${metode}\n${pathQuery}\n${badan}`);
    const batas = new Date(Date.now() - SIMPAN_MS);
    await db.kunciIdempotensi.deleteMany({ where: { kunci, dibuatPada: { lt: batas } } });
    const baru = await db.$executeRaw`
      INSERT INTO "KunciIdempotensi" ("kunci", "klien", "metode", "jalur", "hashPermintaan", "status", "dibuatPada")
      VALUES (${kunci}, ${KLIEN_ABSEN}, ${metode}, ${url.pathname}, ${hash}, 0, CURRENT_TIMESTAMP)
      ON CONFLICT ("kunci") DO NOTHING`;
    if (baru === 0) {
      const lama = await db.kunciIdempotensi.findUnique({ where: { kunci } });
      if (!lama) return json(galat(409, "Permintaan dengan Idempotency-Key ini sedang diproses."));
      if (lama.hashPermintaan !== hash) return json(galat(422, "Idempotency-Key sudah dipakai untuk permintaan lain."));
      if (lama.status === 0) return json(galat(409, "Permintaan dengan Idempotency-Key ini sedang diproses."));
      return json({ status: lama.status, data: lama.jawaban }, { "Idempotent-Replayed": "true" });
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
    return json(hasil);
  };
}
