import { readFileSync } from "node:fs";
import { pastikan } from "./bantuan";

const ci = readFileSync(".github/workflows/ci.yml", "utf8");
for (const perintah of ["npx tsc --noEmit -p .", "npx eslint", "node skrip/pindah-komentar.mjs --cek", "node skrip/cek-peta-audit.mjs", "npm run uji", "npx next build"]) {
  pastikan(ci.split("\n").some((b) => b.trim() === `run: ${perintah}`), `CI menjalankan ${perintah}`);
}
