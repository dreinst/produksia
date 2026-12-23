/* Mengukur jawaban Leo untuk pertanyaan Admin: npx tsx skrip/ukur-leo.ts [setel|akhir|kedua] [rinci] */
import { hitungHak, type Hak } from "../src/lib/hakAkses";
import { topikUntuk } from "../src/lib/leo";
import { cariTopikLeo, panduanTepat } from "../src/lib/leoCari";
import { PERTANYAAN, PERTANYAAN_KEDUA } from "./leo-pertanyaan";

const cabut = (["anggaran-proyek.buat", "anggaran-proyek.hapus", "anggaran-proyek.lihat", "anggaran-proyek.ubah", "bagi-hasil.lihat", "katalog-biaya.kelola"] as Hak[]).map((hak) => ({ hak, boleh: false }));
const topik = topikUntuk({ id: "uji", nama: "Uji", namaPengguna: "uji", email: null, nomorTelepon: null, peran: "ADMIN", hak: hitungHak("ADMIN", cabut) });
export function ukur(bagian: "akhir" | "setel" | "semua" | "kedua", rinci = false) {
  const n = { jumlah: 0, benar: 0, salah: 0, tidakDijawab: 0, tapiDitawari: 0 };
  for (const p of bagian === "kedua" ? PERTANYAAN_KEDUA : PERTANYAAN) {
    if (bagian !== "semua" && bagian !== "kedua" && p.akhir !== (bagian === "akhir")) continue;
    n.jumlah++;
    // Sama dengan kirim() di Leo.tsx: hasil teratas dijawab bila tepat, selain itu Leo mengaku dan menawarkan topik.
    const hasil = cariTopikLeo(p.tanya, topik), tepat = !!hasil[0] && panduanTepat(p.tanya, hasil[0]);
    const h = !tepat ? (p.benar.length ? "tidakDijawab" : "benar") : p.benar.includes(hasil[0].id) ? "benar" : "salah";
    n[h]++;
    const ditawari = h === "tidakDijawab" && hasil.some((t) => p.benar.includes(t.id));
    if (ditawari) n.tapiDitawari++;
    if (rinci && h !== "benar") console.log(`${h}${ditawari ? " (ditawari)" : ""}: ${p.tanya} | harusnya ${p.benar.join(",") || "mengaku"} | ${hasil.map((t) => t.id).join(",")}`);
  }
  return n;
}
if (process.argv[1]?.endsWith("ukur-leo.ts")) {
  const b = process.argv.slice(2).find((x) => ["akhir", "setel", "kedua"].includes(x));
  for (const x of b ? [b as "akhir" | "setel" | "kedua"] : (["setel", "akhir", "semua", "kedua"] as const)) console.log(x, JSON.stringify(ukur(x, process.argv.includes("rinci"))));
}
