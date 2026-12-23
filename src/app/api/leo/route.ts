import { penggunaSaatIni } from "@/lib/otentikasi";
import { topikUntuk } from "@/lib/leo";
import { kimiAktif } from "@/lib/ai/kimi";
import { pakaiJatah } from "@/lib/ai/batasLeo";
import { jawabLeoAi, type PesanLalu } from "@/lib/ai/leoKimi";
import { sesiPermintaan } from "@/lib/ai/leoData";

/*
 * Pertanyaan untuk Leo yang memakai AI. Hak dan daftar topik selalu dihitung ulang dari sesi, tidak pernah dari badan
 * permintaan. Isi percakapan tidak disimpan dan tidak dicatat.
 */
const TANPA_SIMPAN = { "Cache-Control": "private, no-store" };
const galat = (status: number, pesan: string) => Response.json({ ok: false, galat: pesan }, { status, headers: TANPA_SIMPAN });
const PANJANG_BADAN = 32 * 1024, PANJANG_TANYA = 500;

/** Asal halaman yang sah, sama dengan rute unggah berkas: kepala proxy bila ada, selain itu host permintaan. */
function asalSah(h: Headers): string {
  const satu = (nilai: string | null) => (nilai ?? "").split(",")[0].trim();
  return `${satu(h.get("x-forwarded-proto")) || "http"}://${satu(h.get("x-forwarded-host") ?? h.get("host"))}`;
}

function bacaRiwayat(x: unknown): PesanLalu[] {
  if (!Array.isArray(x)) return [];
  return x.slice(-8).flatMap((p: Partial<PesanLalu> | null) =>
    p && (p.dari === "kamu" || p.dari === "leo") && typeof p.teks === "string" ? [{ dari: p.dari, teks: p.teks.slice(0, PANJANG_TANYA), ...(typeof p.topikId === "string" ? { topikId: p.topikId } : {}) }] : []);
}

export async function POST(request: Request) {
  try {
    const pengguna = await penggunaSaatIni();
    if (!pengguna) return galat(401, "Belum masuk");
    if (request.headers.get("origin") !== asalSah(request.headers)) return galat(403, "Permintaan ditolak karena asal halaman tidak cocok");
    if (!kimiAktif()) return galat(503, "AI tidak dipasang");
    if (!request.headers.get("content-type")?.startsWith("application/json")) return galat(415, "Bentuk permintaan tidak dikenal");
    const panjang = request.headers.get("content-length");
    if (!panjang || !/^\d+$/.test(panjang)) return galat(411, "Ukuran permintaan tidak diketahui");
    if (Number(panjang) > PANJANG_BADAN) return galat(413, "Pertanyaannya terlalu panjang");

    const isi = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const tanya = typeof isi?.tanya === "string" ? isi.tanya.trim() : "";
    if (!tanya) return galat(400, "Pertanyaannya kosong");
    if (tanya.length > PANJANG_TANYA) return galat(413, "Pertanyaannya paling panjang 500 huruf");
    const hasil = await jawabLeoAi(
      pengguna,
      topikUntuk(pengguna),
      {
        tanya,
        riwayat: bacaRiwayat(isi?.riwayat),
        path: typeof isi?.path === "string" ? isi.path.slice(0, 200) : "",
        topikTerakhir: typeof isi?.topikTerakhir === "string" ? isi.topikTerakhir : null,
        langkah: Number.isInteger(isi?.langkah) ? Math.max(0, Number(isi!.langkah)) : 0,
        // halaman ditutup atau permintaannya dibatalkan: panggilan ke Kimi ikut berhenti dan tempatnya langsung kosong
        batal: request.signal,
        sesi: sesiPermintaan(penggunaSaatIni),
      },
      () => pakaiJatah(pengguna.id),
    );
    return Response.json({ ok: true, teks: hasil.teks, topikId: hasil.topikId, langkah: hasil.langkah, saran: hasil.saran, tabel: hasil.tabel, sumber: hasil.sumber }, { headers: TANPA_SIMPAN });
  } catch (kesalahan) {
    // hanya jenis galatnya, supaya isi pertanyaan tidak ikut tertulis
    console.error("[leo]", kesalahan instanceof Error ? kesalahan.name : "galat tidak dikenal");
    return galat(500, "Terjadi kesalahan. Coba lagi.");
  }
}
