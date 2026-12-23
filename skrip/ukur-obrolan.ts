/* Mengukur jawaban obrolan Leo: npx tsx skrip/ukur-obrolan.ts [setel|kedua|ketiga] */
import { hitungHak, type PenggunaSesi } from "../src/lib/hakAkses";
import { topikUntuk } from "../src/lib/leo";
import { jawabLeo } from "../src/lib/leoObrolan";
import { OBROLAN_UJI } from "./leo-obrolan";

export const topikPeran = (peran: PenggunaSesi["peran"]) => topikUntuk({ id: "uji", nama: "Uji", namaPengguna: "uji", email: null, nomorTelepon: null, peran, hak: hitungHak(peran, []) });
export function ukurObrolan(bagian: keyof typeof OBROLAN_UJI, rinci = false) {
  const topik = topikPeran("ADMIN"), n = { jumlah: 0, benar: 0 };
  for (const [maksud, kalimat] of Object.entries(OBROLAN_UJI[bagian])) for (const q of kalimat.split("|")) {
    const j = jawabLeo(q, topik), benar = maksud.split(",").includes(j.maksud);
    n.jumlah++;
    if (benar) n.benar++; else if (rinci) console.log(`${q} => ${j.maksud} (harusnya ${maksud}) ${j.topikId ?? j.saran.join(",")}`);
  }
  return n;
}
if (process.argv[1]?.endsWith("ukur-obrolan.ts")) for (const b of ["setel", "kedua", "ketiga"] as const) if (!process.argv[2] || process.argv[2] === b) console.log(b, JSON.stringify(ukurObrolan(b, true)));
