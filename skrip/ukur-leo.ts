/* Mengukur jawaban Leo untuk pertanyaan Admin: npx tsx skrip/ukur-leo.ts [setel|akhir|kedua] [rinci] */
import { hitungHak, type Hak, type PenggunaSesi } from "../src/lib/hakAkses";
import { topikUntuk } from "../src/lib/leo";
import { cariTopikLeo, panduanTepat } from "../src/lib/leoCari";
import { ARAH_UANG } from "./leo-arah-uang";
import { PERTANYAAN, PERTANYAAN_KEDUA } from "./leo-pertanyaan";

const cabut = (["anggaran-proyek.buat", "anggaran-proyek.hapus", "anggaran-proyek.lihat", "anggaran-proyek.ubah", "bagi-hasil.lihat", "katalog-biaya.kelola"] as Hak[]).map((hak) => ({ hak, boleh: false }));
const topikPeran = (peran: PenggunaSesi["peran"]) => topikUntuk({ id: "uji", nama: "Uji", namaPengguna: "uji", email: null, nomorTelepon: null, peran, hak: hitungHak(peran, peran === "ADMIN" ? cabut : []) });
const topik = topikPeran("ADMIN");
export function ukur(bagian: "akhir" | "setel" | "semua" | "kedua", rinci = false) {
  const n = { jumlah: 0, benar: 0, salah: 0, tidakDijawab: 0, tapiDitawari: 0 };
  for (const p of bagian === "kedua" ? PERTANYAAN_KEDUA : PERTANYAAN) {
    if (bagian !== "semua" && bagian !== "kedua" && p.akhir !== (bagian === "akhir")) continue;
    n.jumlah++;
    // Sama dengan kirim() di Leo.tsx: hasil teratas dijawab bila tepat, selain itu Leo mengaku dan menawarkan topik.
    const hasil = cariTopikLeo(p.tanya, topik), tepat = !!hasil[0] && panduanTepat(p.tanya, hasil[0]);
    // "?topik": pihaknya tidak disebut, jadi yang benar adalah menawarkan pilihan yang memuat topik itu
    const pilihan = p.benar[0]?.startsWith("?") ? p.benar[0].slice(1) : null;
    const h = pilihan ? (tepat ? "salah" : hasil.some((t) => t.id === pilihan) ? "benar" : "tidakDijawab") : !tepat ? (p.benar.length ? "tidakDijawab" : "benar") : p.benar.includes(hasil[0].id) ? "benar" : "salah";
    n[h]++;
    const ditawari = h === "tidakDijawab" && hasil.some((t) => p.benar.includes(t.id));
    if (ditawari) n.tapiDitawari++;
    if (rinci && h !== "benar") console.log(`${h}${ditawari ? " (ditawari)" : ""}: ${p.tanya} | harusnya ${p.benar.join(",") || "mengaku"} | ${hasil.map((t) => t.id).join(",")}`);
  }
  return n;
}
/** Salah arah = topik yang dijawab langsung di luar yang boleh, atau pertanyaan tidak jelas yang tetap dijawab. */
export function ukurArah(rinci = false, peran: PenggunaSesi["peran"] = "ADMIN") {
  const topik = topikPeran(peran);
  const n = { jumlah: 0, dijawab: 0, ditawari: 0, salahArah: 0, tawaranKurang: 0 };
  const masuk = ["dp", "penerimaan", "faktur", "piutang"], keluar = ["dp-vendor", "bayar-vendor", "faktur-beli", "hutang", "refund-dp"];
  for (const { tanya, boleh } of ARAH_UANG) {
    n.jumlah++;
    const id = cariTopikLeo(tanya, topik).map((t) => t.id.replace(/^gaji$/, "gaji-tertutup")), tepat = panduanTepat(tanya, cariTopikLeo(tanya, topik)[0]);
    const salah = tepat ? !boleh?.includes(id[0]) : false;
    const kurang = !tepat && (boleh ? boleh.length > 0 && !id.some((x) => boleh.includes(x)) : !(id.some((x) => masuk.includes(x)) && id.some((x) => keluar.includes(x))));
    if (salah) n.salahArah++; else if (tepat) n.dijawab++; else n.ditawari++;
    if (kurang) n.tawaranKurang++;
    if (rinci && (salah || kurang)) console.log(`${salah ? "SALAH" : "kurang"}: ${tanya} => ${id.join(",")} | boleh ${boleh?.join(",") ?? "kedua arah"}`);
  }
  return n;
}
if (process.argv[1]?.endsWith("ukur-leo.ts")) {
  const b = process.argv.slice(2).find((x) => ["akhir", "setel", "kedua"].includes(x));
  for (const x of b ? [b as "akhir" | "setel" | "kedua"] : (["setel", "akhir", "semua", "kedua"] as const)) console.log(x, JSON.stringify(ukur(x, process.argv.includes("rinci"))));
  if (!b) console.log("arah uang", JSON.stringify(ukurArah(process.argv.includes("rinci"))));
}
