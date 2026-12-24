const PEMISAH = /(\s*\|\s*|,\s+|;\s*|\.\s+|\s*\n\s*)/;
const KATA_HARGA = /\b(rp|idr|net|netto|jual|margin|hpp|laba|modal|harga|biaya|nilai|bayar|dibayar|fee|grade|juta|jt|ribu|rb)\b|\d(?:jt|rb|k)\b/i;
const RUMUS = /=\s*\(?\d|\)\s*\+\s*\d/;
const ANGKA_UANG = /\d{5,}|\d{1,3}(?:[.,]\d{3})+(?!\d)/;
const VOLUME = /^(volume|ukuran|hitungan rab)\b/i;

function pilah(catatan: string): { tampil: string; tersembunyi: string } {
  const potongan = catatan.split(PEMISAH);
  let tampil = "";
  const sembunyi: string[] = [];
  for (let i = 0; i < potongan.length; i += 2) {
    const t = potongan[i];
    if (!t.trim()) continue;
    if (KATA_HARGA.test(t) || RUMUS.test(t) || /kosong\)$/.test(t) || (!VOLUME.test(t.trim()) && ANGKA_UANG.test(t))) sembunyi.push(t.trim());
    else tampil += (tampil ? potongan[i - 1] ?? "" : "") + t;
  }
  return { tampil: tampil.trim(), tersembunyi: sembunyi.join(", ") };
}

export const catatanTanpaHarga = (catatan: string | null): string | null => (catatan ? pilah(catatan).tampil || null : null);

export function gabungCatatan(lama: string | null, baru: string | null): string | null {
  if (!lama) return baru;
  const { tampil, tersembunyi } = pilah(lama);
  if ((baru ?? "") === tampil || !tersembunyi) return tersembunyi ? lama : baru;
  return [baru, tersembunyi].filter(Boolean).join(" | ");
}
