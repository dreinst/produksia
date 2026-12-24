import { readFileSync } from "node:fs";
import { pastikan } from "./bantuan";

const ci = readFileSync(".github/workflows/ci.yml", "utf8");
for (const perintah of ["npx tsc --noEmit -p .", "npx eslint", "node skrip/pindah-komentar.mjs --cek", "node skrip/cek-peta-audit.mjs", "npm run uji", "npm run siapkan-leo", "npm run uji-leo", "npx next build", "docker build --target runner -t produksia-app:ci .", "docker build --target migrasi -t produksia-migrasi:ci ."]) {
  pastikan(ci.split("\n").some((b) => b.trim() === `run: ${perintah}`), `CI menjalankan ${perintah}`);
}

const versi = readFileSync(".nvmrc", "utf8").trim();
const gambar = [...readFileSync("Dockerfile", "utf8").matchAll(/^FROM (\S+)/gm)].map((m) => m[1]);
pastikan(gambar.length > 0 && gambar.every((g) => g.startsWith(`node:${versi}-`)), `Dockerfile memakai Node ${versi} seperti .nvmrc (${[...new Set(gambar)].join(", ")})`);
pastikan((JSON.parse(readFileSync("package.json", "utf8")) as { engines: { node: string } }).engines.node === `${versi}.x`, `engines di package.json Node ${versi}`);
pastikan(ci.includes("node-version-file: .nvmrc") && !/node-version: /.test(ci), "CI membaca versi Node dari .nvmrc");
