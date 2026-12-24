import "dotenv/config";
import { readFileSync } from "node:fs";
import { transform } from "lightningcss";
import { pastikan } from "./bantuan";

const css = readFileSync("src/app/globals.css", "utf8");
const TARGET_NEXT = { chrome: 111 << 16, edge: 111 << 16, firefox: 111 << 16, safari: (16 << 16) | (4 << 8) };

const blok = [...css.matchAll(/([^{}]+)\{([^{}]*backdrop-filter[^{}]*)\}/g)].map((m) => ({ selector: m[1].trim().split("\n").pop()!.trim(), isi: m[2] }));
pastikan(blok.length >= 1, `globals.css memuat aturan ber-backdrop-filter (${blok.map((b) => b.selector).join(", ")})`);
pastikan(blok.some((b) => b.selector === ".kaca"), "aturan .kaca ada");

const tanpaAwalan = /(^|[;{])backdrop-filter:/;
for (const b of blok) {
  for (const [nama, target] of [["target bawaan Next", TARGET_NEXT], ["tanpa target", undefined]] as const) {
    const keluar = transform({ filename: "globals.css", code: Buffer.from(`${b.selector}{${b.isi}}`), minify: true, targets: target }).code.toString();
    pastikan(tanpaAwalan.test(keluar), `${b.selector} (${nama}): backdrop-filter tanpa awalan bertahan setelah dikecilkan`);
  }
}

const pola = transform({ filename: "x.css", code: Buffer.from(".x{backdrop-filter:blur(1px);-webkit-backdrop-filter:blur(1px)}"), minify: true, targets: TARGET_NEXT }).code.toString();
pastikan(!tanpaAwalan.test(pola), "kontrol: penulisan berawalan di belakang memang menghilangkan versi tanpa awalan (penyebab bug)");
console.log("=== DONE, all css kaca checks passed ===");
