import { db } from "../src/lib/db";
import type { Prisma } from "../src/prisma-klien/client";

/** Komentar basis data replika (COMMENT ON DATABASE), sama dengan yang dipakai skrip impor RAB. */
export const KOMENTAR_REPLIKA = "REPLIKA-IMPOR-RAB";

/** Nilai argumen `--nama=isi`; undefined bila tidak ada. */
export const argumen = (nama: string) => process.argv.find((a) => a.startsWith(`${nama}=`))?.slice(nama.length + 1);

/** Menolak argumen yang salah ketik, supaya mis. "--terapkn" tidak diam-diam menjadi mode rencana. */
export function pastikanArgumen(dikenal: readonly string[]): void {
  const asing = process.argv.slice(2).filter((a) => !dikenal.some((d) => (d.endsWith("=") ? a.startsWith(d) : a === d)));
  if (asing.length) throw new Error(`Argumen tidak dikenal: ${asing.join(" ")}`);
}

/**
 * Menjalankan `kerja` dalam satu transaksi. Tanpa `terapkan` transaksinya baca saja. Basis data yang tidak ditandai
 * replika ditolak kecuali ada --produksi.
 */
export async function dalamTransaksi(terapkan: boolean, kerja: (tx: Prisma.TransactionClient) => Promise<void>): Promise<void> {
  await db.$transaction(async (tx) => {
    if (!terapkan) await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");
    const [t] = await tx.$queryRaw<{ nama: string; komentar: string | null }[]>`SELECT current_database()::text AS nama, shobj_description(oid, 'pg_database') AS komentar FROM pg_database WHERE datname = current_database()`;
    const replika = t.komentar === KOMENTAR_REPLIKA;
    console.log(`Basis data ${t.nama}: ${replika ? "REPLIKA" : "BUKAN REPLIKA (dianggap produksi)"}, mode ${terapkan ? "TERAPKAN" : "rencana (baca saja)"}`);
    if (terapkan && !replika && !process.argv.includes("--produksi")) throw new Error("Basis data ini bukan replika. Tambahkan --produksi bila memang disengaja");
    await kerja(tx);
  }, { timeout: 120_000, maxWait: 10_000 });
}
