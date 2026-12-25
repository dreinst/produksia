import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { UnrecognizedActionError } from "next/dist/client/components/unrecognized-action-error";
import PesanGalat from "../src/komponen/ui/PesanGalat";
import { galatVersiLama } from "../src/lib/galatVersi";
import { pastikan } from "./bantuan";

const ISTILAH = /npm|server|skema|migrasi|basis data|database|stack|prisma|action/i;
const lingkungan = process.env as Record<string, string | undefined>;
const tampil = (galat: Error & { digest?: string }, mode: string) => {
  const lama = lingkungan.NODE_ENV;
  lingkungan.NODE_ENV = mode;
  try {
    return renderToStaticMarkup(createElement(PesanGalat, { galat, cobaLagi: () => {} }));
  } finally {
    if (lama === undefined) delete lingkungan.NODE_ENV;
    else lingkungan.NODE_ENV = lama;
  }
};

const biasa = Object.assign(new Error("Can't reach database server"), { digest: "123456789" });
const basi = new UnrecognizedActionError('Server Action "abc" was not found on the server.');
const potongan = Object.assign(new Error("Failed to load chunk"), { name: "ChunkLoadError" });

const produksi = tampil(biasa, "production");
pastikan(!ISTILAH.test(produksi), "galat biasa di produksi tidak memakai istilah programmer");
pastikan(produksi.includes("123456789") && produksi.includes("Coba lagi"), "kode galat dan tombol Coba lagi tetap ada");
pastikan(tampil(biasa, "development").includes("reach database server"), "rincian teknis hanya tampil di mode pengembangan");
for (const [nama, galat] of [["aksi server versi lama", basi], ["potongan halaman versi lama", potongan]] as const) {
  const isi = tampil(galat, "production");
  pastikan(galatVersiLama(galat) && isi.includes("Aplikasi baru saja diperbarui") && isi.includes("Muat ulang") && !isi.includes("Coba lagi") && !ISTILAH.test(isi), `${nama}: dijelaskan dan diberi tombol Muat ulang`);
}
pastikan(!galatVersiLama(biasa) && !galatVersiLama("teks") && !galatVersiLama(null), "galat lain tidak dianggap versi lama");
for (const p of ["src/app/(aplikasi)/error.tsx", "src/app/global-error.tsx"]) pastikan(readFileSync(p, "utf8").includes("<PesanGalat"), `${p} memakai pesan yang sama`);
console.log("=== DONE, all pesan-galat checks passed ===");
