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

/** Satu bulan kalender yang sudah selesai. `transaksi` = jumlah baris jurnal laba rugi pada bulan itu. */
export type BulanRiwayat = { tahun: number; bulan: number; laba: Desimal; transaksi: number };
export type BulanProyeksi = { tahun: number; bulan: number; nilai: Desimal; bawah: Desimal; atas: Desimal };
export const MINIMAL_BULAN_FORECAST = 3;
const geser = (tahun: number, bulan: number, n: number) => { const i = tahun * 12 + bulan - 1 + n; return { tahun: Math.floor(i / 12), bulan: i % 12 + 1 }; };

/** Mengurutkan bulan dari transaksi pertama sampai sebelum bulan berjalan. Bulan kosong di tengah tetap nol,
 * sedangkan bulan sebelum transaksi pertama tidak ada datanya sehingga tidak ikut. */
export function susunRiwayat(baris: BulanRiwayat[], kini: { tahun: number; bulan: number }): BulanRiwayat[] {
  const urutan = (b: { tahun: number; bulan: number }) => b.tahun * 12 + b.bulan;
  const isi = new Map(baris.filter(b => b.transaksi > 0 && urutan(b) < urutan(kini)).map(b => [urutan(b), b]));
  if (!isi.size) return [];
  const hasil: BulanRiwayat[] = [];
  for (let t = Math.min(...isi.keys()); t < urutan(kini); t++) {
    const { tahun, bulan } = geser(0, 1, t - 1);
    hasil.push(isi.get(t) ?? { tahun, bulan, laba: D(0), transaksi: 0 });
  }
  return hasil;
}

/** Forecast enam bulan mulai bulan berjalan. `riwayat` berasal dari susunRiwayat dan boleh melewati pergantian tahun.
 * Tanpa tiga bulan bertransaksi, atau bila tiga bulan terakhir kosong semua, tidak ada angka yang dikembalikan. */
export function proyeksiBulanan(riwayat: BulanRiwayat[], kini: { tahun: number; bulan: number }) {
  const bertransaksi = riwayat.filter(b => b.transaksi > 0).length, sampel = riwayat.slice(-3);
  const dasar = { bertransaksi, kurang: Math.max(0, MINIMAL_BULAN_FORECAST - bertransaksi), sampel, musiman: false };
  if (dasar.kurang || sampel.every(b => !b.transaksi)) return { ...dasar, cukup: false as const, rata: D(0), simpangan: D(0), bulan: [] as BulanProyeksi[] };
  const rata = jumlahkan(sampel.map(b => b.laba)).div(sampel.length);
  const simpangan = jumlahkan(sampel.map(b => b.laba.minus(rata).abs())).div(sampel.length);
  // Musiman hanya bila dua belas bulan terakhir lengkap sebagai pembanding, dan dibatasi agar tidak meledak.
  const setahun = riwayat.length >= 12 ? riwayat.slice(-12) : [];
  const rataMusim = setahun.length ? jumlahkan(setahun.map(b => b.laba)).div(12) : D(0), musiman = rataMusim.gt(0);
  const bulan = Array.from({ length: 6 }, (_, i): BulanProyeksi => {
    const tuju = geser(kini.tahun, kini.bulan, i);
    const faktor = musiman ? D(Math.max(0.5, Math.min(1.5, Number(setahun.find(b => b.bulan === tuju.bulan)!.laba.div(rataMusim))))) : D(1);
    const nilai = rata.mul(faktor).toDecimalPlaces(2);
    return { ...tuju, nilai, bawah: nilai.minus(simpangan.mul(2)), atas: nilai.plus(simpangan.mul(2)) };
  });
  return { ...dasar, cukup: true as const, musiman, rata, simpangan, bulan };
}

/** Delapan minggu kas mulai hari ini. Utang lewat tempo dianggap dibayar di minggu pertama; piutang lewat tempo tidak dihitung masuk. */
export function forecastKas(kasAwal: Desimal, hariMulai: Date, piutang: { jatuhTempo: Date | null; sisa: Desimal }[], hutang: { jatuhTempo: Date | null; sisa: Desimal }[]) {
  const antara = (xs: typeof piutang, dari: Date | null, sampai: Date) => jumlahkan(xs.filter(f => f.jatuhTempo && (!dari || f.jatuhTempo >= dari) && f.jatuhTempo < sampai).map(f => f.sisa));
  const utangLewatTempo = antara(hutang, null, hariMulai);
  let kas = kasAwal.minus(utangLewatTempo);
  const saldoSesudahLewatTempo = kas;
  const minggu = Array.from({ length: 8 }, (_, i) => {
    const dari = new Date(hariMulai.getTime() + i * 7 * 86400000), sampai = new Date(dari.getTime() + 7 * 86400000);
    const masuk = antara(piutang, dari, sampai), keluar = antara(hutang, dari, sampai);
    kas = kas.plus(masuk).minus(keluar);
    return { dari, masuk, keluar, saldo: kas };
  });
  return { minggu, utangLewatTempo, saldoSesudahLewatTempo, piutangLewatTempo: antara(piutang, null, hariMulai) };
}

type AngkaProyek = { anggaran: Desimal; pendapatanRencana: Desimal; ditagih: Desimal; marginPerkiraan: Desimal; sumberPendapatan: string };
/** Tanpa anggaran biaya, margin rencana selalu tampak 100%, jadi labanya tidak dihitung. */
export const adaAnggaran = (r: { anggaran: Desimal }) => r.anggaran.gt(0);
/** Potensi laba dari sisa yang belum ditagih, memakai marginPerkiraan: tiap kategori memakai yang lebih besar antara
 * anggaran dan biaya tercatat, jadi biaya yang melewati anggaran menurunkan potensi sampai minus. null = anggaran biaya belum diisi, jadi belum bisa dihitung. */
export function potensiProyek(r: AngkaProyek) {
  const peluang = r.sumberPendapatan === "PENAWARAN" ? D("0.3") : r.sumberPendapatan === "TIDAK_ADA" ? D(0) : D(1);
  if (!adaAnggaran(r)) return { peluang, laba: null };
  const sisa = r.pendapatanRencana.minus(r.ditagih);
  return { peluang, laba: r.pendapatanRencana.gt(0) && sisa.gt(0) ? sisa.mul(r.marginPerkiraan.div(r.pendapatanRencana)).mul(peluang) : D(0) };
}
/** Ringkasan sekelompok proyek: yang tanpa anggaran dikeluarkan dari laba dan margin, lalu disebut jumlah dan nilainya. */
export function ringkasProyek(proyek: AngkaProyek[]) {
  const dihitung = proyek.filter(adaAnggaran), tanpa = proyek.filter(r => !adaAnggaran(r));
  const pendapatan = jumlahkan(dihitung.map(r => r.pendapatanRencana));
  return {
    dihitung: dihitung.length,
    potensi: jumlahkan(dihitung.map(r => potensiProyek(r).laba ?? D(0))),
    margin: pendapatan.gt(0) ? jumlahkan(dihitung.map(r => r.marginPerkiraan)).div(pendapatan).mul(100) : null,
    tanpaAnggaran: tanpa.length,
    nilaiTanpaAnggaran: jumlahkan(tanpa.map(r => r.pendapatanRencana)),
  };
}

export function peringatanTarget(realisasi: Desimal, target: Desimal, kemajuan: number, bulan: Desimal[], kas: Desimal, batasKas: Desimal | null) {
  const hasil: string[] = [];
  if (kemajuan >= 0.5 && target.gt(0) && realisasi.lt(target.mul(kemajuan).mul("0.8"))) hasil.push("Realisasi di bawah 80% target berjalan.");
  if (bulan.length >= 3) {
    const [a,b,c] = bulan.slice(-3);
    if (c.lt(b) && b.lt(a)) hasil.push("Laba turun dua bulan berturut-turut.");
  }
  if (batasKas && kas.lt(batasKas)) hasil.push("Saldo kas di bawah batas aman.");
  return hasil;
}
