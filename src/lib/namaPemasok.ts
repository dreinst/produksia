export const kunciNamaPemasok = (nama: string) => rapikanTeks(nama.normalize("NFKC")).toLowerCase();

export function rapikanTeks(teks: string): string {
  return teks.replace(/\p{Default_Ignorable_Code_Point}/gu, "").replace(/[\s\p{Cc}]+/gu, " ").trim();
}

export const aliasBeda = (nama: string, alias: readonly { nama: string }[]) => alias.map((a) => a.nama).filter((a) => kunciNamaPemasok(a) !== kunciNamaPemasok(nama));

export const teksJumlahAcara = (p: { jumlahAcara: number | null; tahunAcara: number | null }, jumlahBarang: number): string | null =>
  p.jumlahAcara === null || (p.jumlahAcara === 0 && jumlahBarang > 0) ? null : `${p.jumlahAcara} acara${p.tahunAcara ? ` di ${p.tahunAcara}` : ""}`;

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
