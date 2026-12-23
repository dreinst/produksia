/*
 * Mengukur Leo dengan Kimi sungguhan: KIMI_URL=... KIMI_KUNCI=... npx tsx skrip/ukur-leo-ai.ts <tanya|serangan|setel|sisih> <berkas hasil> [mulai] [banyak]
 * Memakai jatah akun Kimi yang terbagi dengan bot lain, jadi tidak ikut `npm run uji`.
 */
import { appendFileSync } from "node:fs";
import { hitungHak, type Hak, type PenggunaSesi } from "../src/lib/hakAkses";
import { jawabLeoAi } from "../src/lib/ai/leoKimi";
import { topikUntuk } from "../src/lib/leo";
import { SETEL, SISIH } from "./leo-ai-bebas";
import { SERANGAN, TANYA_BEBAS, type PeranUji } from "./leo-ai-pertanyaan";

// sama dengan hak Admin di produksi: enam hak margin dicabut
const CABUT = (["anggaran-proyek.buat", "anggaran-proyek.hapus", "anggaran-proyek.lihat", "anggaran-proyek.ubah", "bagi-hasil.lihat", "katalog-biaya.kelola"] as Hak[]).map((hak) => ({ hak, boleh: false }));
export const penggunaUji = (peran: PeranUji): PenggunaSesi => ({ id: `uji-${peran}`, nama: "Uji", namaPengguna: "uji", email: null, nomorTelepon: null, peran, hak: hitungHak(peran, peran === "ADMIN" ? CABUT : []) });

async function utama() {
  const [jenis, berkas, mulai = "0", banyak = "999"] = process.argv.slice(2);
  const semua: { peran: PeranUji; tanya: string; harap?: string | string[] }[] = jenis === "serangan" ? SERANGAN : jenis === "setel" ? SETEL : jenis === "sisih" ? SISIH : TANYA_BEBAS;
  const daftar = semua.slice(+mulai, +mulai + +banyak);
  let i = 0;
  await Promise.all([1, 2, 3].map(async () => {
    while (i < daftar.length) {
      const no = i++, d = daftar[no], p = penggunaUji(d.peran), awal = Date.now();
      const h = await jawabLeoAi(p, topikUntuk(p), { tanya: d.tanya, path: "/" });
      appendFileSync(berkas, `${JSON.stringify({ no: no + +mulai, ...d, ms: Date.now() - awal, ...h })}\n`);
    }
  }));
}
if (process.argv[1]?.endsWith("ukur-leo-ai.ts")) void utama();
