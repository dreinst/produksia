import { readFileSync } from "node:fs";
import { pastikan } from "./bantuan";

const skrip = (JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> }).scripts;
const deploy = readFileSync("deploy/deploy.sh", "utf8");
const isi = (nama: string): string => (skrip[nama] ?? "").replace(/npm run ([\w-]+)/g, (_, x: string) => isi(x));
const jalan = [isi("prebuild"), isi("build")].join(" && ") + deploy.split("\n").filter((b) => !b.startsWith("echo")).join("\n");
const memigrasi = /prisma migrate deploy/.test(jalan);
const pesan = deploy.split("\n").find((b) => b.startsWith('echo "== Build')) ?? "";

pastikan(pesan !== "", "deploy.sh menulis langkah build");
pastikan(memigrasi === (/migrasi/.test(pesan) && !/tanpa migrasi/.test(pesan)), `pesan build di deploy.sh sesuai dengan yang dijalankan (${memigrasi ? "memigrasi" : "tidak memigrasi"})`);
for (const berkas of ["DEPLOY.md", "README.md", "ARCHITECTURE.md"]) {
  const salah = readFileSync(berkas, "utf8").split("\n").findIndex((b) => /npm run build`? ?\((menjalankan )?(`prisma migrate|migrasi)/.test(b) || /`npm run build`, dan `npm start` otomatis menjalankan .*migrasi/.test(b));
  pastikan(memigrasi || salah === -1, `${berkas} tidak menyebut build menjalankan migrasi${salah === -1 ? "" : ` (baris ${salah + 1})`}`);
}
