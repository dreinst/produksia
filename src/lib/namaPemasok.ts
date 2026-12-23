/** Kunci pembanding nama pemasok: huruf kecil, spasi dirapikan. Dipakai AliasPemasok.kunci dan skrip impor. */
export const kunciNamaPemasok = (nama: string) => nama.trim().replace(/\s+/g, " ").toLowerCase();

/** Nama lain yang perlu ditampilkan: tanpa yang hanya beda huruf besar kecil atau spasi dari nama pemasoknya. */
export const aliasBeda = (nama: string, alias: readonly { nama: string }[]) => alias.map((a) => a.nama).filter((a) => kunciNamaPemasok(a) !== kunciNamaPemasok(nama));

/**
 * Jumlah acara menurut RAB, atau null bila belum diketahui: belum pernah dihitung, atau tercatat 0 padahal pemasoknya punya
 * barang (acaranya dihitung di tahun lain).
 */
export const teksJumlahAcara = (p: { jumlahAcara: number | null; tahunAcara: number | null }, jumlahBarang: number): string | null =>
  p.jumlahAcara === null || (p.jumlahAcara === 0 && jumlahBarang > 0) ? null : `${p.jumlahAcara} acara${p.tahunAcara ? ` di ${p.tahunAcara}` : ""}`;

/**
 * Baris barang impor per pemasok. Satu baris RAB untuk beberapa vendor ditulis sebagai beberapa baris berkunciSumber sama;
 * sesudah nama kembar disatukan, sebagian jatuh ke pemasok yang sama. Yang kembar dijadikan satu, dan tanda `bersama`
 * tinggal bila masih ada pemasok lain di baris RAB itu.
 */
export function gabungBarisKembar<T extends { pemasokId: string; kunciSumber: string; bersama: boolean }>(baris: readonly T[]): T[] {
  const pemilik = new Map<string, Set<string>>();
  for (const b of baris) pemilik.set(b.kunciSumber, (pemilik.get(b.kunciSumber) ?? new Set()).add(b.pemasokId));
  const hasil = new Map<string, T>();
  for (const b of baris) {
    const kunci = JSON.stringify([b.pemasokId, b.kunciSumber]);
    const ada = hasil.get(kunci);
    hasil.set(kunci, ada ? { ...ada, bersama: pemilik.get(b.kunciSumber)!.size > 1 } : b);
  }
  return [...hasil.values()];
}
