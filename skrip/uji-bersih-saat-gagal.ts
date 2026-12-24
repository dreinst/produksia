import { harusDitolak, pastikan } from "./bantuan";

async function coba(fn: () => Promise<unknown>) {
  let bersih = false;
  try {
    await fn();
  } catch {
  } finally {
    bersih = true;
  }
  const kode = process.exitCode;
  process.exitCode = 1;
  return { bersih, kode };
}

async function main() {
  process.exitCode = 1;
  const keluar = process.exit;
  const tulisGalat = console.error;
  console.error = () => {};
  let dipaksa = 0;
  process.exit = ((kode?: number) => {
    dipaksa++;
    throw new Error(`process.exit(${kode})`);
  }) as typeof process.exit;
  const periksaGagal: [string, () => Promise<unknown>][] = [
    ["pemeriksaan yang gagal", async () => pastikan(false, "contoh gagal yang disengaja")],
    ["penolakan yang tidak terjadi", () => harusDitolak("contoh lolos yang disengaja", async () => {}, "ditolak")],
    ["pemeriksaan gagal di dalam harusDitolak", () => harusDitolak("contoh", async () => pastikan(false, "ditolak"), "ditolak")],
  ];
  const hasil = [];
  for (const [nama, fn] of periksaGagal) {
    process.exitCode = undefined;
    hasil.push({ nama, ...(await coba(fn)) });
  }
  process.exit = keluar;
  console.error = tulisGalat;
  pastikan(dipaksa === 0, "pemeriksaan yang gagal tidak menghentikan proses sebelum pembersihan");
  for (const h of hasil) pastikan(h.bersih && h.kode === 1, `${h.nama}: pembersihan jalan dan kode keluar tetap 1`);
  process.exitCode = 0;
}

main().catch(() => process.exit(1));
