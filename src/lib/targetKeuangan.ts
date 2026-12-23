import { D, jumlahkan, type Desimal } from "@/lib/uang";

export type DasarTarget = "PROYEK" | "BERSIH";
export type PeriodeTarget = "BULAN" | "KUARTAL" | "TAHUN";
export function bacaPilihanTarget(p: Record<string, string | undefined>, tahunBawaan: number) {
  const tahun = Number(p.tahun ?? tahunBawaan);
  const periode = (p.periode ?? "TAHUN") as PeriodeTarget;
  const nomorPeriode = Number(p.nomor ?? 1);
  const dasar = (p.dasar ?? "PROYEK") as DasarTarget;
  if (!Number.isInteger(tahun) || tahun < 2000 || tahun > 2200) throw new Error("Tahun harus 2000 sampai 2200");
  if (!["BULAN", "KUARTAL", "TAHUN"].includes(periode) || !Number.isInteger(nomorPeriode) || nomorPeriode < 1 || nomorPeriode > ({ BULAN: 12, KUARTAL: 4, TAHUN: 1 }[periode] ?? 0)) throw new Error("Periode target tidak sah");
  if (dasar !== "PROYEK" && dasar !== "BERSIH") throw new Error("Dasar target tidak sah");
  const awal = periode === "BULAN" ? nomorPeriode : periode === "KUARTAL" ? (nomorPeriode - 1) * 3 + 1 : 1;
  const akhir = awal + (periode === "TAHUN" ? 11 : periode === "KUARTAL" ? 2 : 0);
  return { tahun, periode, nomorPeriode, dasar, awal, akhir };
}
export function angkaTarget(s: FormDataEntryValue | null, label: string, persen = false): Desimal {
  const teks = typeof s === "string" ? s.trim().replace(",", ".") : "";
  if (!/^\d+(\.\d{1,2})?$/.test(teks)) throw new Error(`${label}: isi angka positif, maksimal dua desimal, tanpa pemisah ribuan`);
  const n = D(teks);
  if (n.gt(persen ? "99.99" : "9999999999999999.99")) throw new Error(`${label} terlalu besar`);
  return n;
}

/** Hanya bulan yang sudah selesai. Bulan tanpa transaksi tetap nol, agar rata-rata tidak bias. */
export function proyeksiBulanan(riwayat: Desimal[], musiman: Desimal[]) {
  const sampel = riwayat.slice(-3);
  if (!sampel.length) return { rata: D(0), simpangan: D(0), bulan: [] as { nilai: Desimal; bawah: Desimal; atas: Desimal }[] };
  const rata = jumlahkan(sampel).div(sampel.length);
  const simpangan = jumlahkan(sampel.map(n => n.minus(rata).abs())).div(sampel.length);
  // Musiman hanya saat tersedia satu tahun penuh sebagai pembanding, dan dibatasi agar tidak meledak.
  const rataMusim = musiman.length === 12 ? jumlahkan(musiman).div(12) : D(0);
  const bulan = Array.from({ length: 6 }, (_, i) => {
    const faktor = rataMusim.gt(0) ? D(Math.max(0.5, Math.min(1.5, Number(musiman[(riwayat.length + i) % 12].div(rataMusim))))) : D(1);
    const nilai = rata.mul(faktor).toDecimalPlaces(2);
    return { nilai, bawah: nilai.minus(simpangan.mul(2)), atas: nilai.plus(simpangan.mul(2)) };
  });
  return { rata, simpangan, bulan };
}

export function peringatanTarget(realisasi: Desimal, target: Desimal, kemajuan: number, bulan: Desimal[], kas: Desimal, batasKas: Desimal) {
  const hasil: string[] = [];
  if (kemajuan >= 0.5 && target.gt(0) && realisasi.lt(target.mul(kemajuan).mul("0.8"))) hasil.push("Realisasi di bawah 80% target berjalan.");
  if (bulan.length >= 3) {
    const [a,b,c] = bulan.slice(-3);
    if (c.lt(b) && b.lt(a)) hasil.push("Laba turun dua bulan berturut-turut.");
  }
  if (kas.lt(batasKas)) hasil.push("Saldo kas di bawah batas aman.");
  return hasil;
}
