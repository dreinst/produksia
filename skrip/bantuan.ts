export async function jalankan(label: string, fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (err) {
    const digest = (err as { digest?: string })?.digest ?? "";
    const pesan = (err as { message?: string })?.message ?? "";
    if (!digest.startsWith("NEXT_REDIRECT") && !pesan.includes("static generation store missing") && !pesan.includes("outside a request scope")) throw err;
  }
  console.log(`[ok] ${label}`);
}

export function formulir(isian: Record<string, string | number | boolean | object | null | undefined>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(isian)) {
    if (v === null || v === undefined) continue;
    fd.set(k, typeof v === "object" ? JSON.stringify(v) : String(v));
  }
  return fd;
}

export class PemeriksaanGagal extends Error {}

export function gagal(pesan: string): never {
  console.error(`[FAIL] ${pesan}`);
  process.exitCode = 1;
  throw new PemeriksaanGagal(pesan);
}

export function pastikan(kondisi: unknown, pesan: string): asserts kondisi {
  if (!kondisi) gagal(pesan);
  console.log(`[ok] ${pesan}`);
}

export async function sebagai<T>(namaPengguna: string, fn: () => Promise<T>): Promise<T> {
  const sebelumnya = process.env.UJI_PENGGUNA;
  process.env.UJI_PENGGUNA = namaPengguna;
  try {
    return await fn();
  } finally {
    if (sebelumnya === undefined) delete process.env.UJI_PENGGUNA;
    else process.env.UJI_PENGGUNA = sebelumnya;
  }
}

export function aturPersetujuan(wajib: boolean) {
  if (wajib) process.env.UJI_PERSETUJUAN = "1";
  else delete process.env.UJI_PERSETUJUAN;
}

export async function harusDitolak(label: string, fn: () => Promise<unknown>, potongan: string) {
  try {
    await fn();
  } catch (err) {
    const digest = (err as { digest?: string })?.digest ?? "";
    const pesan = (err as { message?: string })?.message ?? String(err);
    if (err instanceof PemeriksaanGagal) throw err;
    if (digest.startsWith("NEXT_REDIRECT") || pesan.includes("static generation store missing")) gagal(`${label} TIDAK ditolak`);
    pastikan(pesan.includes(potongan), `${label} ditolak: "${pesan}"`);
    return;
  }
  gagal(`${label} TIDAK ditolak`);
}

export async function buangPenggajianUji(id: string) {
  const { db } = await import("../src/lib/db");
  const g = await db.penggajian.findUnique({ where: { id }, select: { jurnalId: true, jurnalPembalikId: true } });
  if (!g) return;
  const jurnal = [g.jurnalId, g.jurnalPembalikId].filter((x): x is string => !!x);
  await db.$transaction([
    db.barisPenggajian.deleteMany({ where: { penggajianId: id } }),
    db.penggajian.delete({ where: { id } }),
    db.barisJurnal.deleteMany({ where: { jurnalId: { in: jurnal } } }),
    db.jurnal.deleteMany({ where: { id: { in: jurnal } } }),
  ]);
}
