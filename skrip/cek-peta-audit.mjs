import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const akar = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const berkasPeta = process.argv[2] ?? "docs/PETA-AUDIT.md";
const BATAS_BARIS = 260;
const TIDAK_DI_GIT = new Set(["src/prisma-klien/"]);
const baca = (rel) => readFileSync(path.resolve(akar, rel), "utf8");
const ada = (rel) => existsSync(path.resolve(akar, rel));

function telusuri(folder, cocok) {
  return readdirSync(path.join(akar, folder), { withFileTypes: true }).flatMap((e) => {
    const rel = `${folder}/${e.name}`;
    if (TIDAK_DI_GIT.has(`${rel}/`)) return [];
    if (e.isDirectory()) return telusuri(rel, cocok);
    return cocok.test(e.name) ? [rel] : [];
  });
}

const kode = [...telusuri("src", /\.tsx?$/), ...telusuri("skrip", /\.(ts|mjs)$/)].filter((f) => f !== "skrip/cek-peta-audit.mjs");
const isiKode = new Map(kode.map((f) => [f, baca(f)]));
const migrasi = telusuri("prisma/migrations", /\.sql$/).sort().map(baca).join("\n");
const perintah = JSON.parse(baca("package.json")).scripts;

const aman = (s) => s.replace(/[$]/g, "\\$&");
const dideklarasikan = (isi, nama) =>
  new RegExp(`(?:^|\\n)\\s*(?:export\\s+)?(?:default\\s+)?(?:async\\s+)?(?:function|const|let|class|type|interface|enum)\\s+${aman(nama)}\\b`).test(isi);

function masihAdaDiDatabase(nama) {
  const sebutan = [...migrasi.matchAll(new RegExp(`\\b${nama}\\b`, "g"))];
  if (!sebutan.length) return false;
  const terakhir = migrasi.slice(0, sebutan.at(-1).index);
  return !/DROP\s+(?:CONSTRAINT|TRIGGER|INDEX)\s+(?:IF\s+EXISTS\s+)?"?$/i.test(terakhir);
}

const galat = [];
let diperiksa = 0;
const catat = (no, ok, pesan) => {
  diperiksa++;
  if (!ok) galat.push(`${berkasPeta}:${no} ${pesan}`);
};

function periksaUji(no, nama) {
  catat(no, ada(`skrip/${nama}.ts`), `skrip uji tidak ada: skrip/${nama}.ts`);
}

function periksaPerintah(no, teks) {
  for (const [, daftar] of teks.matchAll(/for u in ([^;]+);/g)) for (const u of daftar.trim().split(/\s+/)) periksaUji(no, `uji-${u}`);
  for (const [, nama] of teks.matchAll(/npm run ([\w-]+)/g)) catat(no, Boolean(perintah[nama]), `perintah npm tidak ada: ${nama}`);
  for (const [, rel] of teks.matchAll(/(?:node|tsx) (skrip\/[\w./-]+\.(?:ts|mjs))/g)) catat(no, ada(rel), `berkas tidak ada: ${rel}`);
}

function periksaBerkas(no, rel) {
  if (TIDAK_DI_GIT.has(rel)) return catat(no, baca(".gitignore").includes(rel), `${rel} tidak lagi diabaikan git`);
  if (rel.includes("*")) {
    const pola = new RegExp(`^${path.basename(rel).replace(/[.]/g, "\\.").replace("*", ".*")}$`);
    return catat(no, readdirSync(path.join(akar, path.dirname(rel))).some((n) => pola.test(n)), `tidak ada berkas yang cocok: ${rel}`);
  }
  const sesuai = ada(rel) && statSync(path.join(akar, rel)).isDirectory() === rel.endsWith("/");
  catat(no, sesuai, `berkas atau folder tidak ada: ${rel}`);
}

const semuaBaris = baca(berkasPeta).split("\n");
let dalamBlok = false;
semuaBaris.forEach((teks, i) => {
  const no = i + 1;
  if (teks.startsWith("```")) return void (dalamBlok = !dalamBlok);
  if (dalamBlok) return periksaPerintah(no, teks);
  for (const [, rel] of teks.matchAll(/(?<![\w./`-])((?:[\w-]+\/)*[A-Z][\w-]*\.md)\b/g)) catat(no, ada(rel), `dokumen tidak ada: ${rel}`);
  let berkas = null;
  let sebelum = 0;
  for (const m of teks.matchAll(/`([^`]+)`/g)) {
    const isi = m[1];
    const antara = teks.slice(sebelum, m.index);
    sebelum = m.index + m[0].length;
    if (/^for u in |^npm run /.test(isi)) periksaPerintah(no, isi);
    else if (/^uji-[\w-]+$/.test(isi)) periksaUji(no, isi);
    else if (isi.includes("/")) {
      periksaBerkas(no, isi);
      berkas = isi;
      continue;
    } else if (/^[A-Za-z_$][\w$]*$/.test(isi)) {
      const dalamKurung = berkas && /^ \($|^, $/.test(antara);
      if (dalamKurung && isiKode.has(berkas)) {
        catat(no, dideklarasikan(isiKode.get(berkas), isi), `${isi} tidak dideklarasikan di ${berkas}`);
        continue;
      }
      const dikenal = isi.includes("_") && !/^[A-Z_]+$/.test(isi) ? masihAdaDiDatabase(isi) : kode.some((f) => dideklarasikan(isiKode.get(f), isi)) || (/^[A-Z_]+$/.test(isi) && [...isiKode.values()].some((t) => t.includes(isi)));
      catat(no, dikenal, `nama tidak ditemukan di kode atau migrasi: ${isi}`);
    } else catat(no, false, `rujukan tidak dikenal: ${isi}`);
    berkas = null;
  }
});
if (semuaBaris.length > BATAS_BARIS) galat.push(`${berkasPeta} ${semuaBaris.length} baris, batasnya ${BATAS_BARIS}`);

if (galat.length) {
  console.error(galat.join("\n"));
  console.error(`${galat.length} rujukan di ${berkasPeta} tidak cocok dengan repo.`);
  process.exit(1);
}
console.log(`${berkasPeta} cocok: ${diperiksa} rujukan diperiksa, ${semuaBaris.length} baris.`);
