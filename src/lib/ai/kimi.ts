/*
 * Sambungan ke Kimi lewat jembatan bergaya OpenAI. Hanya untuk server: alamat dan kuncinya dibaca dari KIMI_URL dan
 * KIMI_KUNCI, dan tanpa keduanya Leo berjalan tanpa AI. Isi percakapan dan isi balasan tidak pernah ditulis ke log.
 */
const BATAS_WAKTU_MS = 20_000, BATAS_KELUARAN = 700, SERENTAK = 3, TUNGGU_GILIRAN_MS = 4_000;
const GAGAL_BERUNTUN = 3, JEDA_GAGAL_MS = 60_000;

export type GagalKimi = "mati" | "penuh" | "waktu" | "gagal" | "batal";
export type HasilKimi = { ok: true; isi: string } | { ok: false; sebab: GagalKimi };
export type PermintaanKimi = { sistem: string; pengguna: string; nama: string; skema: object; /** Dibatalkan penanya, misalnya halamannya ditutup. */ batal?: AbortSignal };

export const kimiAktif = (): boolean => !!process.env.KIMI_URL?.trim() && !!process.env.KIMI_KUNCI?.trim();

// Disimpan di globalThis supaya berkas yang dimuat di beberapa bundel tetap memakai satu hitungan.
type Keadaan = { jalan: number; antre: (() => void)[]; gagal: number; jedaSampai: number };
const wadah = globalThis as typeof globalThis & { __kimi?: Keadaan };
const keadaan = (wadah.__kimi ??= { jalan: 0, antre: [], gagal: 0, jedaSampai: 0 });

/** Mengambil satu dari tiga tempat. false bila sampai batas tunggu belum ada yang kosong. */
function ambilTempat(batal?: AbortSignal): Promise<boolean> {
  if (keadaan.jalan < SERENTAK) {
    keadaan.jalan++;
    return Promise.resolve(true);
  }
  return new Promise((selesai) => {
    const maju = () => {
      clearTimeout(habis);
      batal?.removeEventListener("abort", mundur);
      selesai(true); // tempatnya diserahkan langsung oleh lepasTempat
    };
    const mundur = () => {
      clearTimeout(habis);
      batal?.removeEventListener("abort", mundur);
      keadaan.antre = keadaan.antre.filter((x) => x !== maju);
      selesai(false);
    };
    const habis = setTimeout(mundur, TUNGGU_GILIRAN_MS);
    batal?.addEventListener("abort", mundur);
    keadaan.antre.push(maju);
  });
}
function lepasTempat() {
  const berikut = keadaan.antre.shift();
  if (berikut) berikut();
  else keadaan.jalan--;
}

async function sekali(p: PermintaanKimi, sinyal: AbortSignal): Promise<{ isi: string } | { galat: string; sementara: boolean }> {
  const balasan = await fetch(`${process.env.KIMI_URL!.trim().replace(/\/+$/, "")}/v1/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.KIMI_KUNCI!.trim()}` },
    body: JSON.stringify({
      model: "kimi-for-coding",
      messages: [{ role: "system", content: p.sistem }, { role: "user", content: p.pengguna }],
      thinking: { type: "disabled" },
      max_tokens: BATAS_KELUARAN,
      response_format: { type: "json_schema", json_schema: { name: p.nama, strict: true, schema: p.skema } },
    }),
    signal: sinyal,
    cache: "no-store",
    redirect: "error",
  });
  if (!balasan.ok) {
    await balasan.body?.cancel();
    return { galat: `HTTP ${balasan.status}`, sementara: balasan.status === 429 || balasan.status >= 500 };
  }
  // reasoning_content sengaja tidak dibaca
  const data = (await balasan.json()) as { choices?: { finish_reason?: string; message?: { content?: unknown } }[] };
  const pilihan = data.choices?.[0], isi = pilihan?.message?.content;
  if (typeof isi !== "string" || !isi.trim() || pilihan?.finish_reason === "length") return { galat: "balasan kosong atau terpotong", sementara: false };
  return { isi };
}

/** Satu panggilan, paling lama 20 detik termasuk satu kali coba ulang untuk galat sementara. */
export async function tanyaKimi(p: PermintaanKimi): Promise<HasilKimi> {
  // Sesudah tiga kegagalan beruntun Kimi tidak dipanggil semenit, supaya orang tidak menunggu 20 detik setiap bertanya.
  if (!kimiAktif() || Date.now() < keadaan.jedaSampai) return { ok: false, sebab: "mati" };
  if (p.batal?.aborted) return { ok: false, sebab: "batal" };
  if (!(await ambilTempat(p.batal))) return { ok: false, sebab: p.batal?.aborted ? "batal" : "penuh" };
  const waktu = AbortSignal.timeout(BATAS_WAKTU_MS), sinyal = p.batal ? AbortSignal.any([waktu, p.batal]) : waktu;
  let sebab = "";
  try {
    for (let ke = 0; ke < 2; ke++) {
      if (ke) await new Promise((r) => setTimeout(r, 500));
      if (sinyal.aborted) break;
      let sementara = true;
      try {
        const h = await sekali(p, sinyal);
        if ("isi" in h) {
          keadaan.gagal = 0;
          return { ok: true, isi: h.isi };
        }
        ({ galat: sebab, sementara } = h);
      } catch (galat) {
        sebab = galat instanceof Error ? galat.name : "tidak dikenal";
      }
      if (!sementara || sinyal.aborted) break;
    }
  } finally {
    lepasTempat();
  }
  // pembatalan oleh penanya bukan kegagalan Kimi
  if (p.batal?.aborted) return { ok: false, sebab: "batal" };
  if (++keadaan.gagal >= GAGAL_BERUNTUN) {
    keadaan.jedaSampai = Date.now() + JEDA_GAGAL_MS;
    keadaan.gagal = 0;
  }
  console.error(`[kimi] gagal: ${sinyal.aborted ? "lewat batas waktu" : sebab}`);
  return { ok: false, sebab: sinyal.aborted ? "waktu" : "gagal" };
}
