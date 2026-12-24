/*
 * Alat baca data untuk Leo. Tiap alat bernama tetap, parameternya sudah divalidasi pemanggil, dan angkanya berasal dari
 * fungsi yang sama dengan halaman laporannya. Semua dijalankan di dalam transaksi hanya baca (lihat leoData.ts).
 * Kolom yang keluar ditulis satu per satu di sini. Catatan, keterangan, alamat, telepon, dan rekening tidak pernah
 * dibaca, dan nama (klien, vendor, barang, proyek, akun) dilewatkan bersihNama.
 */
import { Prisma, type PrismaClient } from "@/prisma-klien/client";
import type { Hak, PenggunaSesi } from "@/lib/hakAkses";
import { punyaHak } from "@/lib/hakAkses";
import { D, format, jumlahkan, type Desimal } from "@/lib/uang";
import { labelTanggal, type PeriodeData } from "@/lib/ai/periodeData";
import { bacaPeriode, hitungLabaRugi } from "@/lib/laporan";
import { labaRugiKas } from "@/lib/basisKas";
import { hitungArusKas } from "@/lib/arusKas";
import { laporanHutang, laporanPiutang } from "@/lib/laporanRekanan";
import { ringkasanPendapatan } from "@/lib/laporanPendapatan";
import { akunKeuanganProyek, daftarKeuanganProyek } from "@/lib/keuanganProyek";
import { LABEL_STATUS_PROYEK, STATUS_PROYEK } from "@/lib/proyek";
import { muatBarangPemasok } from "@/lib/barangPemasok";
import { muatTargetKeuangan } from "@/lib/dataTargetKeuangan";
import { saringPerusahaan } from "@/lib/perusahaan";

export const ALAT = ["laba_rugi", "arus_kas", "saldo_kas", "piutang", "utang", "penjualan", "pembelian", "stok", "proyek", "laba_proyek", "pembayaran", "rancangan", "vendor_barang", "target_forecast", "menunggu_persetujuan"] as const;
export type NamaAlat = (typeof ALAT)[number];
export const URUT = ["terbesar", "terkecil", "terbaru", "terlama"] as const;
export type ParamAlat = { fokus: string; cari: string; status: string; basis: "kas" | "akrual"; daftar: boolean; urut: (typeof URUT)[number]; /** ada nama yang memuat kata carinya persis berurutan, jadi nama lain yang hanya sekata tidak ikut */ tepat?: boolean };
export type KonteksAlat = { klien: PrismaClient; pengguna: PenggunaSesi; perusahaanId: string | null; periode: PeriodeData; kini: string; p: ParamAlat };

/** `satuan` "Rp" boleh dibandingkan antarperiode; selain itu hanya ditampilkan. `angka` null berarti belum bisa dihitung. */
export type Fakta = { label: string; satuan: "Rp" | "%" | ""; angka: number | null; teks: string };
export type Baris = { nama: string; nilai: number; teks: string; waktu?: number };
export type IsiAlat = {
  fakta: Record<string, Fakta>;
  /** kunci fakta yang ikut disebut di kalimat kedua */
  pendamping: string[];
  daftar?: { judul: string; kepala: [string, string]; baris: Baris[]; /** sekadar daftar, tidak ada yang perlu disebut terbesar */ polos?: boolean };
  catatan?: string;
  /** pengganti label periode, bila angkanya bukan untuk periode yang ditanya */
  waktu?: string;
  /** diisi bila tidak ada datanya; menggantikan seluruh jawaban */
  kosong?: string;
  /** diisi bila alatnya tidak punya angka yang diminta; tidak ada angka lain yang boleh ditulis sebagai gantinya */
  belumBisa?: string;
  /** halaman sumber, bila bukan halaman bawaan alatnya */
  sumber?: { label: string; href: string };
};
export type SifatAlat = {
  hak: Hak[];
  halaman: string;
  /** "rentang" dari sampai, "titik" per tanggal, "kini" keadaan sekarang, "tahun" satu tahun */
  waktu: "rentang" | "titik" | "kini" | "tahun";
  perPerusahaan: boolean;
  fokus: readonly string[];
  /** dasar angkanya, ditulis bila namanya sendiri belum menyebut kas atau akrual */
  dasar: (fokus: string) => string;
  tautan: (k: KonteksAlat) => string;
  jalan: (k: KonteksAlat) => Promise<IsiAlat>;
};

export const rp = (v: Desimal | number): string => (D(v).lt(0) ? `-Rp ${format(D(v).abs())}` : `Rp ${format(v)}`);
const uangnya = (label: string, v: Desimal | number): Fakta => ({ label, satuan: "Rp", angka: D(v).toNumber(), teks: rp(v) });
const banyak = (label: string, n: number, satuan: string): Fakta => ({ label, satuan: "", angka: n, teks: `${format(n)} ${satuan}` });
const persen = (label: string, v: Desimal | null, kosong = "belum bisa dihitung"): Fakta => ({ label, satuan: "%", angka: v ? v.toNumber() : null, teks: v ? `${format(v.toDecimalPlaces(2))}%` : kosong });
const TANGGAL = /^(?:\d{4}[-./ ]\d{1,2}[-./ ]\d{1,2}|\d{1,2}[-./ ]\d{1,2}[-./ ]\d{4})$/;
/**
 * Nama dari basis data untuk ditampilkan ke penanya. Nama tidak pernah dikirim ke Kimi (lihat leoData.ts), jadi di sini
 * cukup menutup nomor telepon atau rekening, email, dan alamat web. samarkan() tidak dipakai karena menutup seluruh nama
 * seperti "Pin enamel" atau "Rigging 12000 x 6000".
 */
export const bersihNama = (n: string): string =>
  n.normalize("NFKC").replace(/\b(?:https?:\/\/|www\.)\S+/gi, "[tautan]").replace(/[^\s@]+@[^\s@]+/g, "[email]").replace(/\+?\(?\d(?:[ .()/-]{0,2}\d){7,}/g, (x) => (TANGGAL.test(x) ? x : "[nomor]")).replace(/[\s\p{Cc}\p{Cf}]+/gu, " ").trim().slice(0, 80);
const kata = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** Tiap kata yang dicari harus menjadi kata, atau awal kata, di namanya. "opal" tidak cocok dengan "Kopal". */
export const cocokNama = (nama: string, cari: string, tepat = false): boolean => {
  const n = kata(nama.normalize("NFKC"));
  // tepat: seluruh nama, bentuk badan usaha dibandingkan hanya bila ditulis
  if (tepat) { const c = kata(cari).sort().join(" "); return c !== "" && (n.slice().sort().join(" ") === c || n.filter((k) => !/^(?:pt|cv|ud)$/.test(k)).sort().join(" ") === c); }
  return kata(cari).every((k) => n.some((x) => x === k || (k.length >= 3 && x.startsWith(k))));
};
const cocok = cocokNama;
const tanggalPeriode = (p: PeriodeData) => bacaPeriode({ dari: p.dari, sampai: p.sampai });
const q = (o: Record<string, string>) => {
  const s = new URLSearchParams(Object.entries(o).filter(([, v]) => v)).toString();
  return s && `?${s}`;
};
const rentangTautan = (k: KonteksAlat) => ({ dari: k.periode.dari, sampai: k.periode.sampai });
const baris = <T,>(xs: T[], nama: (x: T) => string, nilai: (x: T) => Desimal | number, teks?: (x: T) => string, waktu?: (x: T) => Date | null): Baris[] =>
  xs.map((x) => ({ nama: bersihNama(nama(x)), nilai: D(nilai(x)).toNumber(), teks: teks ? teks(x) : rp(nilai(x)), waktu: waktu?.(x)?.getTime() }));

/** Kata sehari-hari untuk akun biaya yang namanya lain. */
export const SINONIM: Record<string, string> = { bensin: "bbm", solar: "bbm", pertalite: "bbm", tol: "toll", makan: "konsumsi", makanan: "konsumsi", snack: "konsumsi", internet: "internet", hotel: "akomodasi", transportasi: "transport", transport: "transport", ongkir: "ongkos", penginapan: "akomodasi", izin: "perizinan", artis: "talent" };

/** Satu akun atau lebih yang namanya dicari, misalnya "bensin" untuk BBM. */
function akunDicari(k: KonteksAlat, keluar: { nama: string; jumlah: Desimal }[], masuk: { nama: string; jumlah: Desimal }[]): IsiAlat {
  const cari = kata(k.p.cari).map((x) => SINONIM[x] ?? x).join(" "), kas = k.p.basis === "kas";
  const a = keluar.filter((x) => cocok(x.nama, cari)), xs = a.length ? a : masuk.filter((x) => cocok(x.nama, cari));
  const jenis = a.length ? (kas ? "Uang keluar (basis kas)" : "Beban akrual") : kas ? "Uang masuk (basis kas)" : "Pendapatan akrual";
  const f = uangnya(`${jenis} ${xs.length === 1 ? bersihNama(xs[0].nama) : "akun yang cocok"}`, jumlahkan(xs.map((x) => x.jumlah)));
  return { fakta: { laba: f, beban: f, pendapatan: f }, pendamping: [], daftar: { judul: jenis, kepala: ["Akun", "Jumlah"], baris: baris(xs, (x) => x.nama, (x) => x.jumlah) }, kosong: xs.length ? undefined : "Tidak ada transaksi di akun yang cocok dengan nama itu" };
}

async function labaRugi(k: KonteksAlat): Promise<IsiAlat> {
  const periode = tanggalPeriode(k.periode), opsi = { perusahaanId: k.perusahaanId };
  const l = await hitungLabaRugi(k.klien, periode, opsi);
  const beban = l.totalBebanPokok.plus(l.totalBebanLain), margin = l.totalPendapatan.gt(0) ? l.labaBersih.div(l.totalPendapatan).mul(100) : null;
  const pilihPendapatan = k.p.fokus === "pendapatan";
  if (k.p.basis === "kas") {
    const s = await labaRugiKas(k.klien, periode, opsi);
    if (k.p.cari) return akunDicari(k, s.pengeluaran, [...s.pendapatan.filter((b) => !b.kelompok), ...s.penerimaanLain]);
    const masuk = s.surplus.plus(s.totalPengeluaran); // termasuk PPN titipan, sama dengan "diterima" di halamannya
    return {
      fakta: {
        laba: uangnya(s.surplus.lt(0) ? "Defisit basis kas" : "Laba basis kas", s.surplus),
        pendapatan: uangnya("Uang masuk (basis kas)", masuk),
        beban: uangnya("Uang keluar (basis kas)", s.totalPengeluaran),
        laba_kotor: uangnya("Laba kotor akrual", l.labaKotor),
        margin: persen("Margin laba bersih akrual", margin, "belum bisa dihitung karena belum ada pendapatan"),
        akrual: uangnya(l.labaBersih.lt(0) ? "Rugi bersih akrual" : "Laba bersih akrual", l.labaBersih),
      },
      pendamping: ["pendapatan", "beban", "akrual"],
      daftar: pilihPendapatan
        ? { judul: "Uang masuk (basis kas)", kepala: ["Akun", "Uang masuk"], baris: baris(s.pendapatan.filter((b) => !b.kelompok), (b) => b.nama, (b) => b.jumlah) }
        : { judul: "Pengeluaran (basis kas)", kepala: ["Akun", "Uang keluar"], baris: baris(s.pengeluaran, (b) => b.nama, (b) => b.jumlah) },
      kosong: masuk.isZero() && s.totalPengeluaran.isZero() && l.totalPendapatan.isZero() && beban.isZero() ? "Belum ada transaksi yang tercatat" : undefined,
    };
  }
  if (k.p.cari) return akunDicari(k, [...l.bebanPokok, ...l.bebanLain].filter((b) => !b.kelompok), l.pendapatan.filter((b) => !b.kelompok));
  return {
    fakta: {
      laba: uangnya(l.labaBersih.lt(0) ? "Rugi bersih akrual" : "Laba bersih akrual", l.labaBersih),
      pendapatan: uangnya("Pendapatan akrual", l.totalPendapatan),
      beban: uangnya("Beban akrual", beban),
      laba_kotor: uangnya("Laba kotor akrual", l.labaKotor),
      margin: persen("Margin laba bersih akrual", margin, "belum bisa dihitung karena belum ada pendapatan"),
    },
    pendamping: ["pendapatan", "beban", "margin"],
    daftar: pilihPendapatan
      ? { judul: "Pendapatan akrual", kepala: ["Akun", "Jumlah"], baris: baris(l.pendapatan.filter((b) => !b.kelompok), (b) => b.nama, (b) => b.jumlah) }
      : { judul: "Beban akrual", kepala: ["Akun", "Jumlah"], baris: baris([...l.bebanPokok, ...l.bebanLain].filter((b) => !b.kelompok), (b) => b.nama, (b) => b.jumlah) },
    kosong: l.totalPendapatan.isZero() && beban.isZero() ? "Belum ada transaksi yang tercatat" : undefined,
  };
}

async function arusKas(k: KonteksAlat): Promise<IsiAlat> {
  const a = await hitungArusKas(k.klien, tanggalPeriode(k.periode), { perusahaanId: k.perusahaanId });
  return {
    fakta: {
      kenaikan: uangnya(a.kenaikan.lt(0) ? "Penurunan kas bersih" : "Kenaikan kas bersih", a.kenaikan),
      kas_awal: uangnya("Kas awal", a.kasAwal),
      kas_akhir: uangnya("Kas akhir", a.kasAkhir),
      operasi: uangnya("Arus kas operasi", a.totalOperasi),
      investasi: uangnya("Arus kas investasi", a.totalInvestasi),
      pendanaan: uangnya("Arus kas pendanaan", a.totalPendanaan),
    },
    pendamping: ["kas_awal", "kas_akhir"],
    kosong: a.jumlahJurnal === 0 && a.kasAwal.isZero() ? "Belum ada transaksi kas yang tercatat" : undefined,
  };
}

async function saldoKas(k: KonteksAlat): Promise<IsiAlat> {
  const a = await hitungArusKas(k.klien, tanggalPeriode(k.periode), { perusahaanId: k.perusahaanId });
  const akun = a.daftarKas.filter((x) => cocok(x.nama, k.p.cari, k.p.tepat));
  if (!akun.length) return { fakta: {}, pendamping: [], kosong: "Tidak ada akun kas atau bank yang cocok" };
  return {
    fakta: { saldo: uangnya(k.p.cari ? (akun.length === 1 ? `Saldo ${bersihNama(akun[0].nama)}` : "Saldo akun yang cocok") : "Saldo kas dan bank", k.p.cari ? jumlahkan(akun.map((x) => x.saldoAkhir)) : a.kasAkhir) },
    pendamping: [],
    daftar: { judul: "Saldo", kepala: ["Akun", "Saldo"], baris: baris(akun, (x) => x.nama, (x) => x.saldoAkhir) },
  };
}

function rekanan(arah: "piutang" | "utang") {
  return async (k: KonteksAlat): Promise<IsiAlat> => {
    // yang jatuh tempo di satu rentang tetap dihitung dari sisanya hari ini
    const nanti = k.p.fokus === "akan_jatuh_tempo", rentang = tanggalPeriode(k.periode);
    const l = await (arah === "piutang" ? laporanPiutang : laporanHutang)(k.klien, nanti ? tanggalPeriode({ dari: k.kini, sampai: k.kini, label: "" }).sampai : rentang.sampai, k.perusahaanId);
    const siapa = arah === "piutang" ? "klien" : "vendor", judul = arah === "piutang" ? "Piutang" : "Utang";
    const pilih = l.kelompok.filter((x) => cocok(x.nama, k.p.cari, k.p.tepat)), faktur = pilih.flatMap((x) => x.faktur), lewat = faktur.filter((f) => f.umurHari > 0);
    const SARING: Record<string, [string, string, (f: (typeof faktur)[number]) => boolean]> = {
      jatuh_tempo: ["lewat jatuh tempo", "Lewat jatuh tempo", (f) => f.umurHari > 0], belum_jatuh_tempo: ["yang belum jatuh tempo", "Belum jatuh tempo", (f) => f.umurHari <= 0],
      akan_jatuh_tempo: ["belum lunas", "Jatuh tempo", (f) => !!f.jatuhTempo && f.jatuhTempo >= rentang.dari && f.jatuhTempo <= rentang.sampai],
    };
    const saring = SARING[k.p.fokus];
    const nama = k.p.cari && pilih.length === 1 ? `${judul} ${bersihNama(pilih[0].nama)}` : k.p.cari ? `${judul} ${siapa} yang cocok` : judul;
    const saringannya = (x: (typeof pilih)[number]) => jumlahkan(x.faktur.filter(saring[2]).map((f) => f.sisa));
    return {
      fakta: {
        total: uangnya(nama, jumlahkan(pilih.map((x) => x.sisa))),
        jatuh_tempo: uangnya(`${nama} lewat jatuh tempo`, jumlahkan(lewat.map((f) => f.sisa))),
        ...(saring && k.p.fokus !== "jatuh_tempo" ? { [k.p.fokus]: uangnya(`${nama} ${saring[0]}`, jumlahkan(faktur.filter(saring[2]).map((f) => f.sisa))) } : {}),
        jumlah_faktur: banyak("Faktur belum lunas", faktur.length, "faktur"),
        jumlah_pihak: banyak(`${siapa === "klien" ? "Klien" : "Vendor"} dengan sisa tagihan`, pilih.length, siapa),
        jumlah_telat: banyak(arah === "piutang" ? "Klien yang telat bayar" : "Vendor yang telat dibayar", pilih.filter((x) => x.faktur.some((f) => f.umurHari > 0)).length, siapa),
      },
      pendamping: nanti ? [] : saring ? ["total"] : k.p.fokus === "jumlah_telat" ? ["jatuh_tempo"] : ["jatuh_tempo", "jumlah_faktur"],
      daftar: { judul: saring ? `${judul} ${saring[0]}` : judul, kepala: [siapa === "klien" ? "Klien" : "Vendor", saring ? saring[1] : "Sisa"], baris: baris(saring ? pilih.filter((x) => saringannya(x).gt(0)) : pilih, (x) => x.nama, saring ? saringannya : (x) => x.sisa) },
      // tanggalnya adalah tanggal jatuh tempo, bukan tanggal faktur atau posisi
      waktu: nanti ? `jatuh tempo ${k.periode.label}` : undefined,
      kosong: faktur.length ? undefined : k.p.cari ? `Tidak ada ${arah} yang cocok dengan nama itu` : `Tidak ada ${arah} yang tercatat`,
    };
  };
}

async function penjualan(k: KonteksAlat): Promise<IsiAlat> {
  const r = await ringkasanPendapatan(k.klien, tanggalPeriode(k.periode), { perusahaanId: k.perusahaanId });
  const pilih = r.perPelanggan.filter((x) => cocok(x.nama, k.p.cari, k.p.tepat) && (!k.p.cari || x.id !== null)), jumlahFaktur = pilih.reduce((n, x) => n + x.jumlahFaktur, 0);
  return {
    fakta: {
      total: uangnya(k.p.cari && pilih.length === 1 ? `Pendapatan dari ${bersihNama(pilih[0].nama)}` : k.p.cari ? "Pendapatan dari klien yang cocok" : "Pendapatan menurut faktur", k.p.cari ? jumlahkan(pilih.map((x) => x.bersih)) : r.total),
      jumlah_faktur: banyak("Faktur penjualan", k.p.cari ? jumlahFaktur : r.jumlahFaktur, "faktur"),
      jumlah_pihak: banyak("Klien yang ditagih", pilih.filter((x) => x.id !== null && x.jumlahFaktur > 0).length, "klien"),
    },
    pendamping: ["jumlah_faktur", "jumlah_pihak"],
    daftar: { judul: "Pendapatan menurut faktur", kepala: ["Klien", "Pendapatan"], baris: baris(pilih.filter((x) => x.id !== null), (x) => x.nama, (x) => x.bersih) },
    kosong: pilih.length ? undefined : k.p.cari ? "Tidak ada penjualan ke klien yang cocok" : "Belum ada penjualan yang tercatat",
  };
}

async function pembelian(k: KonteksAlat): Promise<IsiAlat> {
  const { dari, sampai } = tanggalPeriode(k.periode);
  const faktur = await k.klien.fakturPembelian.findMany({
    where: { ...saringPerusahaan(k.perusahaanId), statusPersetujuan: "DISETUJUI", status: { not: "DIBATALKAN" }, tanggal: { gte: dari, lte: sampai } },
    select: { total: true, pemasokId: true, pemasok: { select: { nama: true } } },
  });
  const pilih = faktur.filter((f) => cocok(f.pemasok.nama, k.p.cari, k.p.tepat)), per = new Map<string, { nama: string; total: Desimal }>();
  for (const f of pilih) per.set(f.pemasokId, { nama: f.pemasok.nama, total: (per.get(f.pemasokId)?.total ?? D(0)).plus(f.total) });
  const pihak = [...per.values()];
  return {
    fakta: {
      total: uangnya(k.p.cari && pihak.length === 1 ? `Pembelian dari ${bersihNama(pihak[0].nama)}` : k.p.cari ? "Pembelian dari vendor yang cocok" : "Pembelian", jumlahkan(pilih.map((f) => f.total))),
      jumlah_faktur: banyak("Faktur pembelian", pilih.length, "faktur"),
      jumlah_pihak: banyak("Vendor yang menagih", pihak.length, "vendor"),
    },
    pendamping: ["jumlah_faktur", "jumlah_pihak"],
    daftar: { judul: "Pembelian", kepala: ["Vendor", "Pembelian"], baris: baris(pihak, (x) => x.nama, (x) => x.total) },
    catatan: "Dihitung dari faktur pembelian yang sudah disetujui.",
    kosong: pilih.length ? undefined : k.p.cari ? "Tidak ada pembelian dari vendor yang cocok" : "Belum ada pembelian yang disetujui",
  };
}

async function stok(k: KonteksAlat): Promise<IsiAlat> {
  const semua = await k.klien.stokBarang.findMany({
    where: k.perusahaanId ? { barang: { perusahaanId: k.perusahaanId } } : {},
    select: { jumlah: true, barang: { select: { id: true, nama: true, satuan: true, jenis: true, hargaBeli: true, stokMinimum: true } } },
  });
  type Isi = { nama: string; satuan: string; jumlah: Desimal; nilai: Desimal; minimum: Desimal };
  const per = new Map<string, Isi>();
  for (const s of semua) {
    if (!cocok(s.barang.nama, k.p.cari, k.p.tepat)) continue;
    const b = per.get(s.barang.id) ?? { nama: s.barang.nama, satuan: s.barang.satuan, jumlah: D(0), nilai: D(0), minimum: D(s.barang.stokMinimum) };
    b.jumlah = b.jumlah.plus(s.jumlah);
    if (s.barang.jenis === "BARANG") b.nilai = b.nilai.plus(D(s.jumlah).mul(s.barang.hargaBeli));
    per.set(s.barang.id, b);
  }
  const barang = [...per.values()], menipis = barang.filter((b) => b.minimum.gt(0) && b.jumlah.lte(b.minimum)), satu = barang.length === 1 ? barang[0] : null;
  const qty = (b: Isi) => `${format(b.jumlah)} ${bersihNama(b.satuan)}`, pakaiNilai = k.p.fokus === "nilai", tampil = k.p.fokus === "menipis" ? menipis : barang;
  const satuan = new Set(barang.map((b) => b.satuan)).size === 1 ? bersihNama(barang[0].satuan) : "";
  return {
    fakta: {
      jumlah: satu ? { label: `Stok ${bersihNama(satu.nama)}`, satuan: "", angka: satu.jumlah.toNumber(), teks: qty(satu) } : satuan ? banyak(k.p.cari ? "Stok barang yang cocok" : "Stok semua barang", jumlahkan(barang.map((b) => b.jumlah)).toNumber(), satuan) : banyak("Barang di stok", barang.length, "jenis barang"),
      nilai: uangnya(satu ? `Nilai stok ${bersihNama(satu.nama)}` : "Nilai persediaan", jumlahkan(barang.map((b) => b.nilai))),
      menipis: banyak("Barang di batas minimum atau di bawahnya", menipis.length, "jenis"),
      jenis: banyak("Jenis barang", barang.length, "jenis"),
    },
    pendamping: satu ? ["nilai"] : ["jenis", "nilai"],
    daftar: { judul: pakaiNilai ? "Nilai stok" : "Stok", kepala: ["Barang", pakaiNilai ? "Nilai" : "Jumlah"], baris: baris(tampil, (b) => b.nama, (b) => (pakaiNilai ? b.nilai : b.jumlah), pakaiNilai ? undefined : qty) },
    kosong: barang.length ? undefined : k.p.cari ? "Tidak ada stok barang yang cocok" : "Belum ada stok yang tercatat",
  };
}

type GerakProyek = { id: string; nama: string; pendapatan: Desimal; biaya: Desimal };
/**
 * Pendapatan dan biaya tiap proyek dari jurnal yang bertanda proyek, menurut tanggal transaksinya. Syaratnya sama dengan
 * laba proyek di Target & Forecast dan laba rugi yang disaring per proyek; `tanpaBagiHasil` mengikuti biaya aktual di
 * Keuangan Proyek, yang memisahkan bagi hasil mitra.
 */
export async function gerakProyek(k: Pick<KonteksAlat, "klien" | "perusahaanId" | "periode">, cari: string, status?: string, tanpaBagiHasil = false): Promise<GerakProyek[]> {
  const { dari, sampai } = tanggalPeriode(k.periode), bagiHasil = tanpaBagiHasil ? (await akunKeuanganProyek(k.klien)).bebanBagiHasil?.id : undefined;
  const xs = await k.klien.$queryRaw<{ id: string; nama: string; status: string; pendapatan: Desimal; biaya: Desimal }[]>`
    SELECT p."id", p."nama", p."status",
      SUM(CASE WHEN a."jenis" = 'PENDAPATAN' THEN b."kredit" - b."debit" ELSE 0 END) AS pendapatan,
      SUM(CASE WHEN a."jenis" = 'BEBAN' THEN b."debit" - b."kredit" ELSE 0 END) AS biaya
    FROM "BarisJurnal" b JOIN "Jurnal" j ON j."id" = b."jurnalId" JOIN "Akun" a ON a."id" = b."akunId" JOIN "Proyek" p ON p."id" = b."proyekId"
    WHERE a."jenis" IN ('PENDAPATAN', 'BEBAN') AND j."sumber" <> 'PENUTUP' AND j."tanggal" >= ${dari} AND j."tanggal" <= ${sampai}
      ${k.perusahaanId ? Prisma.sql`AND j."perusahaanId" = ${k.perusahaanId}` : Prisma.empty}
      ${bagiHasil ? Prisma.sql`AND a."id" <> ${bagiHasil}` : Prisma.empty}
    GROUP BY p."id", p."nama", p."status"`;
  return xs.filter((x) => cocok(x.nama, cari) && (!status || x.status === status)).map((x) => ({ id: x.id, nama: x.nama, pendapatan: D(x.pendapatan), biaya: D(x.biaya) }));
}
const semuaWaktu = (k: KonteksAlat) => k.periode.dari === "2000-01-01";
const statusProyek = (k: KonteksAlat) => ((STATUS_PROYEK as readonly string[]).includes(k.p.status) ? k.p.status : undefined);
export const sebutNama = (xs: string[]) => `${xs.slice(0, 3).map(bersihNama).join(", ")}${xs.length > 3 ? `, dan ${xs.length - 3} lainnya` : ""}`;

/**
 * Laba tiap acara. Tanpa periode: nilai kontrak dikurangi biaya aktual, keduanya kolom di halaman Keuangan Proyek. Dengan
 * periode: laba akrual dari jurnal bertanda proyek pada periode itu. Proyek yang salah satu sisinya kosong tidak diberi
 * laba, karena akan tampak untung seluruhnya atau rugi seluruhnya.
 */
async function labaProyek(k: KonteksAlat): Promise<IsiAlat> {
  type P = { nama: string; masuk: Desimal; biaya: Desimal };
  // "akrual" dan pendapatan selalu dibaca dari jurnal, juga untuk semua waktu
  const pendapatanSaja = k.p.fokus === "pendapatan", per = !semuaWaktu(k) || k.p.basis === "akrual", catatan: string[] = [], persenDari = (x: P) => x.masuk.minus(x.biaya).div(x.masuk).mul(100);
  let xs: P[], kas: Desimal | null = null, sumber: IsiAlat["sumber"];
  if (pendapatanSaja && !per) return proyek({ ...k, p: { ...k.p, fokus: "ditagih" } });
  if (per) {
    const g = await gerakProyek(k, k.p.cari, statusProyek(k));
    xs = g.map((x) => ({ nama: x.nama, masuk: x.pendapatan, biaya: x.biaya }));
    sumber = { label: "Laba Rugi", href: `/buku-besar/laba-rugi${q({ ...rentangTautan(k), basis: "akrual", proyek: g.length === 1 ? g[0].id : "" })}` };
  } else {
    const d = await daftarKeuanganProyek(k.klien, { status: statusProyek(k), q: k.p.cari || undefined }, k.perusahaanId);
    // sama dengan nilai kontrak di alat proyek dan kolom Kontrak / penawaran; yang masih penawaran disebut di catatan
    const tawar = d.baris.filter((b) => b.ringkasan.sumberPendapatan === "PENAWARAN" && (d.baris.length === 1 || b.ringkasan.aktual.gt(0)) && cocok(b.nama, k.p.cari, k.p.tepat));
    if (tawar.length) catatan.push(tawar.length === 1 && d.baris.length === 1 ? "Nilai kontraknya dari penawaran yang belum disepakati." : `Termasuk ${rp(jumlahkan(tawar.map((b) => b.ringkasan.pendapatanRencana)))} dari ${tawar.length} penawaran yang belum disepakati.`);
    xs = d.baris.map((b) => ({ nama: b.nama, masuk: b.ringkasan.pendapatanRencana, biaya: b.ringkasan.aktual }));
    if (d.jumlahTotal > d.baris.length) catatan.push("Dihitung dari 500 proyek terbaru.");
    if (d.baris.length === 1) {
      const b = d.baris[0];
      kas = b.ringkasan.marginKas;
      if (b.status !== "SELESAI") catatan.push("Proyeknya belum selesai, jadi biayanya masih bisa bertambah.");
      if (b.ringkasan.anggaran.lte(0)) catatan.push("Anggaran biayanya belum diisi, jadi kelengkapan biayanya belum bisa dicek.");
    }
    const rencanaRugi = d.baris.filter((b) => b.ringkasan.anggaran.gt(0) && b.ringkasan.pendapatanRencana.gt(0) && b.ringkasan.marginRencana.lt(0));
    if (rencanaRugi.length && (k.p.fokus === "rugi" || d.baris.length === 1)) catatan.push(`Menurut anggarannya, ${sebutNama(rencanaRugi.map((b) => b.nama))} akan rugi karena biaya rencananya melebihi nilai kontrak.`);
  }
  xs = xs.filter((x) => cocok(x.nama, k.p.cari, k.p.tepat));
  if (k.p.fokus === "rugi" && !per) {
    const g = (await gerakProyek(k, k.p.cari, statusProyek(k))).filter((x) => x.pendapatan.gt(0) && x.pendapatan.lt(x.biaya));
    if (g.length) catatan.push(`Menurut jurnal (akrual), ${g.length} proyek biayanya sudah melebihi pendapatannya: ${sebutNama(g.map((x) => x.nama))}.`);
  }
  if (pendapatanSaja) {
    const ada = xs.filter((x) => !x.masuk.isZero()), satunya = k.p.cari && ada.length === 1 ? ` proyek ${bersihNama(ada[0].nama)}` : k.p.cari ? " proyek yang cocok" : " proyek";
    return {
      fakta: { pendapatan: uangnya(`Pendapatan akrual${satunya}`, jumlahkan(ada.map((x) => x.masuk))), jumlah: banyak("Proyek yang punya pendapatan", ada.length, "proyek") },
      pendamping: ada.length > 1 ? ["jumlah"] : [], sumber, catatan: "Dihitung dari jurnal bertanda proyek, menurut tanggal transaksinya.",
      daftar: { judul: "Pendapatan akrual proyek", kepala: ["Proyek", "Pendapatan"], baris: baris(ada, (x) => x.nama, (x) => x.masuk) },
      kosong: ada.length ? undefined : "Belum ada pendapatan proyek yang tercatat",
    };
  }
  const lengkap = xs.filter((x) => x.masuk.gt(0) && x.biaya.gt(0)), kurang = xs.length - lengkap.length, satu = xs.length === 1 ? xs[0] : null;
  const rugi = lengkap.filter((x) => x.masuk.lt(x.biaya)), sisi = per ? "pendapatan" : "nilai kontrak";
  if (!satu && kurang) catatan.push(per ? `${kurang} proyek baru punya pendapatan atau biayanya saja pada periode itu, jadi datanya belum lengkap dan tidak diurutkan.` : `${kurang} proyek tidak ikut karena ${sisi} atau biaya aktualnya belum tercatat, jadi datanya belum lengkap.`);
  const siapa = satu ? ` proyek ${bersihNama(satu.nama)}` : k.p.cari ? " proyek yang cocok" : " proyek", rumus = per ? "akrual, menurut tanggal transaksinya" : "nilai kontrak dikurangi biaya aktual";
  // laba satu periode memakai semua jurnal proyek seperti di Target & Forecast; hanya urutannya yang butuh data lengkap
  const dihitung = per && !satu ? xs : lengkap, masuk = jumlahkan(dihitung.map((x) => x.masuk)), biaya = jumlahkan(dihitung.map((x) => x.biaya)), untung = masuk.minus(biaya);
  const belum = satu ? `belum bisa dihitung karena ${satu.biaya.lte(0) ? "biaya aktualnya" : sisi === "pendapatan" ? "pendapatannya" : "nilai kontraknya"} belum tercatat` : "belum bisa dihitung karena datanya belum lengkap";
  const ada = satu ? lengkap.length > 0 : dihitung.length > 0, tampil = k.p.fokus === "rugi" ? rugi : lengkap, persennya = k.p.fokus === "margin_persen";
  const fLaba: Fakta = ada ? uangnya(`${untung.lt(0) ? "Rugi" : "Laba"}${siapa} (${rumus})`, untung) : { label: `Laba${siapa}`, satuan: "Rp", angka: null, teks: belum };
  return {
    fakta: {
      laba: fLaba,
      rugi: satu ? fLaba : banyak(`Proyek yang rugi (${rumus})`, rugi.length, "proyek"),
      margin_persen: persen(`Persentase laba${siapa} dari ${sisi} (${rumus})`, ada && masuk.gt(0) ? persenDari({ nama: "", masuk, biaya }) : null, belum),
      masuk: uangnya(per ? "Pendapatan" : "Nilai kontrak", satu ? satu.masuk : masuk),
      biaya: uangnya("Biaya aktual", satu ? satu.biaya : biaya),
      ...(kas ? { kas: uangnya("Margin kas (uang diterima dikurangi biaya aktual)", kas) } : {}),
      jumlah: banyak("Proyek yang datanya lengkap", lengkap.length, "proyek"),
    },
    pendamping: satu ? ["masuk", "biaya", "kas"] : ["masuk", "biaya", "jumlah"],
    daftar: tampil.length || !satu ? { judul: persennya ? `Persentase laba proyek (${rumus})` : k.p.fokus === "rugi" ? `Rugi proyek (${rumus})` : `Laba proyek (${rumus})`, kepala: ["Proyek", persennya ? "Laba dari kontrak" : "Laba"], baris: baris(tampil, (x) => x.nama, (x) => (persennya ? persenDari(x) : x.masuk.minus(x.biaya)), persennya ? (x) => `${format(persenDari(x).toDecimalPlaces(2))}%` : undefined) } : undefined,
    catatan: catatan.join(" ") || undefined,
    sumber,
    kosong: xs.length ? undefined : k.p.cari ? "Tidak ada proyek yang cocok" : "Belum ada transaksi proyek yang tercatat",
  };
}

/** Uang yang benar-benar dibayarkan ke vendor atau diterima dari klien, dari dokumen pembayaran yang sudah dijurnal. */
async function pembayaran(k: KonteksAlat): Promise<IsiAlat> {
  const { dari, sampai } = tanggalPeriode(k.periode), keluar = k.p.fokus === "ke_vendor", where = { ...saringPerusahaan(k.perusahaanId), jurnalId: { not: null }, tanggal: { gte: dari, lte: sampai } };
  type B = { pihak: string; jumlah: Desimal };
  let xs: B[], muka: B[] = [];
  if (keluar) xs = (await k.klien.pembayaranPembelian.findMany({ where, select: { jumlah: true, pemasok: { select: { nama: true } } } })).map((x) => ({ pihak: x.pemasok.nama, jumlah: D(x.jumlah) }));
  else {
    xs = (await k.klien.penerimaanPenjualan.findMany({ where, select: { jumlah: true, pelanggan: { select: { nama: true } } } })).map((x) => ({ pihak: x.pelanggan.nama, jumlah: D(x.jumlah) }));
    muka = (await k.klien.uangMukaPelanggan.findMany({ where, select: { jumlah: true, pelanggan: { select: { nama: true } } } })).map((x) => ({ pihak: x.pelanggan.nama, jumlah: D(x.jumlah) })).filter((x) => cocok(x.pihak, k.p.cari, k.p.tepat));
  }
  xs = xs.filter((x) => cocok(x.pihak, k.p.cari, k.p.tepat));
  const pihak = new Map<string, Desimal>();
  for (const x of xs) pihak.set(x.pihak, (pihak.get(x.pihak) ?? D(0)).plus(x.jumlah));
  const siapa = keluar ? "vendor" : "klien", satu = k.p.cari && pihak.size === 1 ? bersihNama([...pihak.keys()][0]) : k.p.cari ? `${siapa} yang cocok` : siapa;
  const f = uangnya(keluar ? `Uang yang sudah dibayarkan ke ${satu}` : `Uang yang diterima dari ${satu} untuk faktur`, jumlahkan(xs.map((x) => x.jumlah)));
  return {
    fakta: { ke_vendor: f, dari_klien: f, jumlah: banyak("Pembayaran", xs.length, "pembayaran"), muka: uangnya("Uang muka klien yang diterima terpisah", jumlahkan(muka.map((x) => x.jumlah))) },
    pendamping: muka.length ? ["jumlah", "muka"] : ["jumlah"],
    daftar: { judul: keluar ? "Pembayaran ke vendor" : "Penerimaan dari klien", kepala: [keluar ? "Vendor" : "Klien", keluar ? "Dibayar" : "Diterima"], baris: baris([...pihak], (x) => x[0], (x) => x[1]) },
    sumber: keluar ? { label: "Pembayaran Pembelian", href: `/pembelian/pembayaran${q({ q: k.p.cari })}` } : { label: "Penerimaan", href: `/penjualan/penerimaan${q({ q: k.p.cari })}` },
    kosong: xs.length || muka.length ? undefined : keluar ? `Belum ada pembayaran ke ${k.p.cari ? "vendor yang cocok" : "vendor"} yang tercatat` : `Belum ada penerimaan dari ${k.p.cari ? "klien yang cocok" : "klien"} yang tercatat`,
  };
}

/** Biaya aktual proyek pada satu periode, menurut tanggal transaksinya. */
async function biayaProyek(k: KonteksAlat): Promise<IsiAlat> {
  const xs = (await gerakProyek(k, k.p.cari, statusProyek(k), true)).filter((x) => !x.biaya.isZero()), satu = k.p.cari && xs.length === 1 ? xs[0] : null;
  return {
    fakta: { aktual: uangnya(`Biaya aktual ${satu ? `proyek ${bersihNama(satu.nama)}` : k.p.cari ? "proyek yang cocok" : "proyek"}`, jumlahkan(xs.map((x) => x.biaya))), jumlah: banyak("Proyek yang punya biaya", xs.length, "proyek") },
    pendamping: satu ? [] : ["jumlah"],
    daftar: { judul: "Biaya aktual", kepala: ["Proyek", "Biaya aktual"], baris: baris(xs, (x) => x.nama, (x) => x.biaya) },
    catatan: "Dihitung dari tanggal transaksi biayanya.",
    sumber: { label: "Laba Rugi", href: `/buku-besar/laba-rugi${q({ ...rentangTautan(k), basis: "akrual", proyek: satu ? satu.id : "" })}` },
    kosong: xs.length ? undefined : "Tidak ada biaya proyek yang cocok",
  };
}

async function proyek(k: KonteksAlat): Promise<IsiAlat> {
  if (k.p.fokus === "aktual" && !semuaWaktu(k)) return biayaProyek(k);
  if (/^(ditagih|diterima|piutang|belum_ditagih|sisa_anggaran|melebihi_anggaran)$/.test(k.p.fokus) && !semuaWaktu(k)) return { fakta: {}, pendamping: [], belumBisa: /anggaran/.test(k.p.fokus) ? "sisa anggaran proyek untuk satu periode" : "angka tagihan dan penerimaan proyek untuk satu periode" };
  const status = statusProyek(k);
  const d = await daftarKeuanganProyek(k.klien, { status, q: k.p.cari || undefined }, k.perusahaanId);
  const { dari, sampai } = tanggalPeriode(k.periode), semua = semuaWaktu(k);
  const bernama = d.baris.filter((b) => cocok(b.nama, k.p.cari, k.p.tepat)), xs = semua ? bernama : bernama.filter((b) => b.tanggalMulai && b.tanggalMulai >= dari && b.tanggalMulai <= sampai), satu = xs.length === 1 ? xs[0] : null;
  const berAnggaran = xs.filter((b) => b.ringkasan.anggaran.gt(0)), tanpa = xs.length - berAnggaran.length, lebih = berAnggaran.filter((b) => b.ringkasan.aktual.gt(b.ringkasan.anggaran));
  type R = (typeof xs)[number];
  // nilai kontraknya sama dengan kolom "Kontrak / penawaran" di halaman Keuangan Proyek, dan sumbernya disebut seperti di sana
  const dariSumber = (s: "MANUAL" | "PENAWARAN") => xs.filter((b) => b.ringkasan.sumberPendapatan === s), manual = dariSumber("MANUAL"), tawar = dariSumber("PENAWARAN");
  const NILAI: Record<string, [string, (b: R) => Desimal, R[]]> = {
    kontrak: ["Nilai kontrak", (b) => b.ringkasan.pendapatanRencana, xs],
    anggaran: ["Anggaran biaya (NET)", (b) => b.ringkasan.anggaran, berAnggaran],
    aktual: ["Biaya aktual", (b) => b.ringkasan.aktual, xs],
    margin: ["Margin rencana", (b) => b.ringkasan.marginRencana, berAnggaran],
    margin_persen: ["Margin rencana", (b) => b.ringkasan.persenMarginRencana ?? D(0), berAnggaran.filter((b) => b.ringkasan.persenMarginRencana)],
    ditagih: ["Sudah ditagih", (b) => b.ringkasan.ditagih, xs],
    diterima: ["Sudah diterima", (b) => b.ringkasan.diterima, xs],
    piutang: ["Piutang", (b) => b.ringkasan.piutang, xs],
    // kontrak isian manual berarti belum ada pesanan maupun faktur, jadi seluruhnya belum ditagih
    belum_ditagih: ["Kontrak yang belum ditagih", (b) => (b.ringkasan.sumberPendapatan === "MANUAL" ? b.ringkasan.pendapatanRencana : b.ringkasan.belumDitagih), xs],
    sisa_anggaran: ["Sisa anggaran biaya", (b) => b.ringkasan.sisaAnggaran, berAnggaran],
    melebihi_anggaran: ["Biaya aktual di atas anggaran", (b) => b.ringkasan.sisaAnggaran.neg(), lebih],
  };
  const pilih = NILAI[k.p.fokus] ?? NILAI.kontrak, untuk = satu && k.p.cari ? ` proyek ${bersihNama(satu.nama)}` : k.p.cari ? " proyek yang cocok" : " proyek";
  const jumlahDari = (kunci: string) => jumlahkan(NILAI[kunci][2].map(NILAI[kunci][1]));
  const dasar = jumlahkan(berAnggaran.map((b) => b.ringkasan.pendapatanRencana)), marginnya = jumlahDari("margin");
  const nama = LABEL_STATUS_PROYEK as Record<string, string>;
  const fakta: Record<string, Fakta> = { jumlah: banyak(status ? `Proyek berstatus ${nama[status]}` : "Jumlah proyek", semua && !k.p.cari ? d.jumlahTotal : xs.length, "proyek") };
  for (const kunci of ["kontrak", "aktual", "ditagih", "diterima", "piutang", "belum_ditagih"]) fakta[kunci] = uangnya(`${NILAI[kunci][0]}${untuk}`, jumlahDari(kunci));
  // tanpa anggaran, margin rencana selalu tampak 100%, jadi tidak pernah disebut sebagai angka
  const belum = "belum bisa dihitung karena belum ada anggaran biaya";
  for (const kunci of ["anggaran", "margin"]) fakta[kunci] = berAnggaran.length ? uangnya(`${NILAI[kunci][0]}${untuk}`, jumlahDari(kunci)) : { label: `${NILAI[kunci][0]}${untuk}`, satuan: "Rp", angka: null, teks: kunci === "anggaran" ? "belum diisi" : belum };
  fakta.margin_persen = persen(`Persentase margin rencana${untuk}`, berAnggaran.length && dasar.gt(0) ? marginnya.div(dasar).mul(100) : null, belum);
  const sisanya = jumlahDari("sisa_anggaran");
  fakta.sisa_anggaran = !berAnggaran.length ? { label: `Sisa anggaran biaya${untuk}`, satuan: "Rp", angka: null, teks: "belum bisa dihitung karena anggarannya belum diisi" } : sisanya.lt(0) ? { ...uangnya(`Sisa anggaran biaya${untuk}`, sisanya), teks: `${rp(sisanya)} (melebihi anggaran)` } : uangnya(`Sisa anggaran biaya${untuk}`, sisanya);
  // satu acara ditanya nominal lebihnya; banyak acara ditanya berapa yang lewat, dengan nominalnya di daftar
  fakta.melebihi_anggaran = !satu || !k.p.cari ? banyak("Proyek yang biaya aktualnya melebihi anggaran", lebih.length, "proyek") : lebih.length ? uangnya(`Kelebihan biaya aktual dari anggaran${untuk}`, sisanya.neg()) : { ...fakta.sisa_anggaran, label: `Biaya aktual belum melebihi anggaran, sisa anggaran${untuk}` };
  // pendapatan acara tanpa periode sama dengan yang sudah ditagih
  fakta.pendapatan = fakta.ditagih;
  const persennya = k.p.fokus === "margin_persen";
  return {
    fakta,
    pendamping: /_anggaran$/.test(k.p.fokus) ? (satu ? ["anggaran", "aktual"] : []) : k.p.fokus === "belum_ditagih" ? ["kontrak", "ditagih"] : satu ? ["kontrak", "anggaran", "aktual", "margin"] : k.p.fokus === "jumlah" ? ["kontrak"] : ["jumlah"],
    daftar: { judul: pilih[0], kepala: ["Proyek", pilih[0]], baris: baris(pilih[2], (b) => b.nama, pilih[1], persennya ? (b) => `${format(b.ringkasan.persenMarginRencana!.toDecimalPlaces(2))}%` : undefined, (b) => b.tanggalMulai) },
    catatan: [
      semua ? "" : "Dihitung dari proyek yang mulai pada periode itu.",
      /margin/.test(k.p.fokus) ? "Margin rencana memakai anggaran, belum biaya aktualnya." : "",
      !/^(?:kontrak|belum_ditagih)$/.test(k.p.fokus) ? "" : satu ? (manual.length ? "Nilai kontraknya isian manual di data proyek." : tawar.length && k.p.fokus === "kontrak" ? "Nilainya dari penawaran yang belum disepakati." : "") : [manual.length ? `${manual.length} proyek memakai nilai kontrak isian manual.` : "", tawar.length && k.p.fokus === "kontrak" ? `Termasuk ${rp(jumlahkan(tawar.map((b) => b.ringkasan.pendapatanRencana)))} dari ${tawar.length} penawaran yang belum disepakati.` : ""].filter(Boolean).join(" "),
      tanpa && !satu && /anggaran|margin/.test(k.p.fokus) ? `${tanpa} proyek tanpa anggaran biaya tidak ikut dihitung.` : "",
      d.jumlahTotal > d.baris.length ? "Dihitung dari 500 proyek terbaru." : "",
    ].filter(Boolean).join(" ") || undefined,
    kosong: xs.length ? undefined : "Tidak ada proyek yang cocok",
  };
}

const LABEL_SETUJU: Record<string, string> = { DRAFT: "draf", MENUNGGU: "menunggu persetujuan", DISETUJUI: "disetujui", DITOLAK: "ditolak" };
async function rancangan(k: KonteksAlat): Promise<IsiAlat> {
  const semua = await k.klien.rancanganEvent.findMany({
    where: { ...saringPerusahaan(k.perusahaanId), ...(k.p.status in LABEL_SETUJU ? { statusPersetujuan: k.p.status as "DRAFT" } : {}) },
    select: { nama: true, statusPersetujuan: true, diubahPada: true, persetujuan: { orderBy: { versi: "desc" }, take: 1, select: { totalNet: true, totalHarga: true } } },
    orderBy: { diubahPada: "desc" },
    take: 500,
  });
  const xs = semua.filter((r) => cocok(r.nama, k.p.cari, k.p.tepat)), sah = xs.filter((r) => r.statusPersetujuan === "DISETUJUI" && r.persetujuan[0]);
  const fokusUang = k.p.fokus === "net" || k.p.fokus === "harga", ambil = (r: (typeof xs)[number]) => (k.p.fokus === "net" ? r.persetujuan[0].totalNet : r.persetujuan[0].totalHarga);
  const label = xs.length === 1 ? ` rancangan ${bersihNama(xs[0].nama)}` : " rancangan yang disetujui", belum = "belum ada karena rancangannya belum disetujui";
  const jumlahUang = (l: string, f: "totalNet" | "totalHarga"): Fakta => (sah.length ? uangnya(l + label, jumlahkan(sah.map((r) => r.persetujuan[0][f]))) : { label: l + label, satuan: "Rp", angka: null, teks: belum });
  return {
    fakta: {
      jumlah: banyak(k.p.status in LABEL_SETUJU ? `Rancangan ${LABEL_SETUJU[k.p.status]}` : "Rancangan", xs.length, "rancangan"),
      menunggu: banyak("Rancangan menunggu persetujuan", xs.filter((r) => r.statusPersetujuan === "MENUNGGU").length, "rancangan"),
      net: jumlahUang("Total NET", "totalNet"),
      harga: jumlahUang("Harga jual", "totalHarga"),
    },
    pendamping: fokusUang ? [k.p.fokus === "net" ? "harga" : "net"] : k.p.status ? [] : ["menunggu"],
    daftar: fokusUang
      ? { judul: "Rancangan", kepala: ["Rancangan", k.p.fokus === "net" ? "Total NET" : "Harga jual"], baris: baris(sah, (r) => r.nama, ambil, undefined, (r) => r.diubahPada) }
      : { judul: "Rancangan", kepala: ["Rancangan", "Status"], baris: baris(xs, (r) => r.nama, () => 0, (r) => LABEL_SETUJU[r.statusPersetujuan], (r) => r.diubahPada), polos: true },
    kosong: xs.length ? undefined : "Tidak ada rancangan yang cocok",
  };
}

async function vendorBarang(k: KonteksAlat): Promise<IsiAlat> {
  const xs = await muatBarangPemasok(k.klien, k.pengguna, { q: k.p.cari || undefined });
  const vendor = new Map<string, { nama: string; n: number }>();
  for (const b of xs) vendor.set(b.pemasokId, { nama: b.pemasok, n: (vendor.get(b.pemasokId)?.n ?? 0) + 1 });
  // harga yang dipakai bersama vendor lain atau perlu dicek tidak dibandingkan, sama dengan total di halamannya
  const berharga = xs.filter((b) => b.harga?.netSatuan && !b.bersama && !b.perluDicek).sort((a, b) => a.harga!.netSatuan! - b.harga!.netSatuan!);
  const satuHarga = (label: string, b: (typeof xs)[number] | undefined): Fakta => (b ? uangnya(`${label} (${bersihNama(b.nama)} dari ${bersihNama(b.pemasok)})`, b.harga!.netSatuan!) : { label, satuan: "Rp", angka: null, teks: "belum tercatat" });
  const soalHarga = k.p.fokus === "termurah" || k.p.fokus === "termahal";
  return {
    fakta: {
      jumlah_vendor: banyak(k.p.cari ? "Vendor yang pernah menyediakannya" : "Vendor dengan barang tercatat", vendor.size, "vendor"),
      jumlah_barang: banyak("Barang vendor", xs.length, "baris"),
      termurah: satuHarga("NET satuan termurah", berharga[0]),
      termahal: satuHarga("NET satuan termahal", berharga.at(-1)),
    },
    pendamping: soalHarga ? ["jumlah_vendor"] : ["termurah", "termahal"],
    daftar: soalHarga
      ? { judul: "NET satuan", kepala: ["Barang dan vendor", "NET satuan"], baris: baris(k.p.fokus === "termahal" ? [...berharga].reverse() : berharga, (b) => `${bersihNama(b.nama)}, ${bersihNama(b.pemasok)}`, (b) => b.harga!.netSatuan!), polos: true }
      : { judul: "Vendor", kepala: ["Vendor", "Baris barang"], baris: baris([...vendor.values()].sort((a, b) => b.n - a.n), (v) => v.nama, (v) => v.n, (v) => `${v.n} baris`), polos: !!k.p.cari },
    kosong: xs.length ? undefined : "Tidak ada barang vendor yang cocok",
  };
}

async function target(k: KonteksAlat): Promise<IsiAlat> {
  // perkiraan selalu dihitung dari hari ini, target dan realisasinya menurut tahun yang ditanya
  const ramal = k.p.fokus.startsWith("forecast"), tahun = Number((ramal ? k.kini : k.periode.dari).slice(0, 4)), dasar = "PROYEK" as const;
  const [data, t] = await Promise.all([
    muatTargetKeuangan(k.perusahaanId, tahun, dasar, new Date(), k.klien),
    k.klien.targetKeuangan.findUnique({ where: { lingkup_tahun_periode_nomorPeriode_dasar: { lingkup: k.perusahaanId ?? "semua", tahun, periode: "TAHUN", nomorPeriode: 1, dasar } }, select: { laba: true, margin: true, batasKas: true } }),
  ]);
  const laba = jumlahkan(data.bulan.map((b) => b.laba)), pr = data.proyeksi, akhir = data.minggu.at(-1)!;
  const tiada = (label: string, teks: string): Fakta => ({ label, satuan: "Rp", angka: null, teks });
  const namaBulan = (b: { tahun: number; bulan: number }) => labelTanggal(`${b.tahun}-${String(b.bulan).padStart(2, "0")}-01`).replace(/^1 /, "");
  // bulan yang ditanya, atau bulan depan bila tidak disebut
  const nanti = ramal && k.periode.dari !== k.periode.sampai, sebulan = nanti && k.periode.dari.slice(0, 7) === k.periode.sampai.slice(0, 7) && k.periode.dari.endsWith("-01");
  const bulannya = nanti ? (sebulan ? pr.bulan.find((b) => k.periode.dari.startsWith(`${b.tahun}-${String(b.bulan).padStart(2, "0")}`)) : undefined) : pr.bulan[1];
  if (ramal && nanti && (k.p.fokus === "forecast_kas" || (pr.cukup && !bulannya))) return { fakta: {}, pendamping: [], belumBisa: k.p.fokus === "forecast_kas" ? "perkiraan kas selain untuk delapan minggu lagi" : `perkiraan laba untuk ${k.periode.label}. Perkiraan yang ada hanya per bulan, sampai ${namaBulan(pr.bulan.at(-1)!)}` };
  return {
    fakta: {
      realisasi: uangnya("Realisasi laba proyek", laba),
      target: t ? uangnya("Target laba proyek", t.laba) : tiada("Target laba proyek", "belum diatur"),
      capaian: persen("Capaian target laba proyek", t?.laba.gt(0) ? laba.div(t.laba).mul(100) : null, "belum bisa dihitung karena targetnya belum diatur"),
      sisa: t ? uangnya(laba.gte(t.laba) ? "Kelebihan dari target laba proyek" : "Kekurangan dari target laba proyek", t.laba.minus(laba).abs()) : tiada("Kekurangan dari target", "belum bisa dihitung karena targetnya belum diatur"),
      forecast: pr.cukup && bulannya ? uangnya(`Perkiraan laba proyek ${namaBulan(bulannya)}`, bulannya.nilai) : tiada("Perkiraan laba proyek", "belum bisa dihitung karena riwayatnya kurang"),
      forecast_kas: uangnya("Perkiraan saldo kas delapan minggu lagi", akhir.saldo),
    },
    pendamping: k.p.fokus.startsWith("forecast") ? [] : k.p.fokus === "target" ? ["realisasi", "capaian"] : ["target", "capaian"],
    ...(k.p.fokus === "forecast" && pr.cukup ? { daftar: { judul: "Perkiraan laba proyek", kepala: ["Bulan", "Perkiraan"] as [string, string], baris: pr.bulan.map((b, i) => ({ nama: namaBulan(b), nilai: b.nilai.toNumber(), teks: rp(b.nilai), waktu: -i })) } } : {}),
    waktu: k.p.fokus.startsWith("forecast") ? `dihitung per ${labelTanggal(k.kini)}` : undefined,
    catatan: k.p.fokus.startsWith("forecast") ? "Ini perkiraan, bukan catatan transaksi." : undefined,
  };
}

/** Jenis dokumen di halaman Persetujuan, dengan hak yang sama. */
async function menunggu(k: KonteksAlat): Promise<IsiAlat> {
  const where = { statusPersetujuan: "MENUNGGU" as const, ...saringPerusahaan(k.perusahaanId) };
  const boleh = (kode: string) => punyaHak(k.pengguna, `${kode}.lihat` as Hak) || punyaHak(k.pengguna, `${kode}.setujui` as Hak);
  const c = k.klien;
  const jenis: [string, string, () => Promise<number>][] = [
    ["faktur", "Faktur penjualan", () => c.fakturPenjualan.count({ where })],
    ["faktur-pembelian", "Faktur pembelian", () => c.fakturPembelian.count({ where })],
    ["kas-masuk", "Kas masuk", () => c.dokumenKas.count({ where: { ...where, jenis: "MASUK" } })],
    ["kas-keluar", "Kas keluar", () => c.dokumenKas.count({ where: { ...where, jenis: "KELUAR" } })],
    ["penyesuaian", "Penyesuaian stok", () => c.penyesuaianPersediaan.count({ where })],
    ["peminjaman", "Peminjaman barang", () => c.peminjamanBarang.count({ where })],
    ["kerusakan", "Laporan kerusakan", () => c.laporanKerusakanBarang.count({ where })],
    ["aset", "Aset tetap", () => c.asetTetap.count({ where })],
    ["penggajian", "Penggajian", () => c.penggajian.count({ where })],
    ["talangan-mitra", "Talangan mitra", () => c.talanganMitra.count({ where })],
    ["pembayaran-mitra", "Pembayaran mitra", () => c.pembayaranMitra.count({ where })],
    ["penggajian", "Setoran PPh 21", () => c.setoranPph21.count({ where })],
    ["jurnal", "Alokasi biaya proyek", () => c.alokasiBiayaProyek.count({ where })],
  ];
  const isi: { nama: string; n: number }[] = [];
  for (const [kode, nama, hitung] of jenis) if (boleh(kode)) isi.push({ nama, n: await hitung() });
  const ada = isi.filter((x) => x.n > 0 && cocok(x.nama, k.p.cari, k.p.tepat)), total = ada.reduce((n, x) => n + x.n, 0);
  const satu = k.p.cari && ada.length === 1 ? `${ada[0].nama} menunggu persetujuan` : "Dokumen menunggu persetujuan";
  return {
    fakta: { jumlah: banyak(satu, total, "dokumen") },
    pendamping: [],
    daftar: { judul: "Menunggu persetujuan", kepala: ["Dokumen", "Jumlah"], baris: baris([...ada].sort((a, b) => b.n - a.n), (x) => x.nama, (x) => x.n, (x) => String(x.n)), polos: true },
    kosong: total ? undefined : "Tidak ada dokumen yang menunggu persetujuan",
  };
}

const HAK_BUKU: Hak[] = ["buku-besar.lihat"];
export const SIFAT: Record<NamaAlat, SifatAlat> = {
  laba_rugi: { hak: HAK_BUKU, halaman: "Laba Rugi", waktu: "rentang", perPerusahaan: true, fokus: ["laba", "pendapatan", "beban", "laba_kotor", "margin"], dasar: () => "", tautan: (k) => `/buku-besar/laba-rugi${q({ ...rentangTautan(k), basis: k.p.basis === "akrual" ? "akrual" : "" })}`, jalan: labaRugi },
  arus_kas: { hak: HAK_BUKU, halaman: "Arus Kas", waktu: "rentang", perPerusahaan: true, fokus: ["kenaikan", "kas_awal", "kas_akhir", "operasi", "investasi", "pendanaan"], dasar: () => "basis kas", tautan: (k) => `/buku-besar/arus-kas${q(rentangTautan(k))}`, jalan: arusKas },
  saldo_kas: { hak: HAK_BUKU, halaman: "Arus Kas", waktu: "titik", perPerusahaan: true, fokus: ["saldo"], dasar: () => "basis kas", tautan: (k) => `/buku-besar/arus-kas${q(rentangTautan(k))}`, jalan: saldoKas },
  piutang: { hak: HAK_BUKU, halaman: "Laporan Piutang", waktu: "titik", perPerusahaan: true, fokus: ["total", "jatuh_tempo", "belum_jatuh_tempo", "akan_jatuh_tempo", "jumlah_faktur", "jumlah_pihak", "jumlah_telat"], dasar: () => "akrual, dari faktur penjualan yang disetujui", tautan: (k) => `/laporan/piutang${q({ sampai: k.p.fokus === "akan_jatuh_tempo" ? k.kini : k.periode.sampai })}`, jalan: rekanan("piutang") },
  utang: { hak: HAK_BUKU, halaman: "Laporan Hutang", waktu: "titik", perPerusahaan: true, fokus: ["total", "jatuh_tempo", "belum_jatuh_tempo", "akan_jatuh_tempo", "jumlah_faktur", "jumlah_pihak", "jumlah_telat"], dasar: () => "akrual, dari faktur pembelian yang disetujui", tautan: (k) => `/laporan/hutang${q({ sampai: k.p.fokus === "akan_jatuh_tempo" ? k.kini : k.periode.sampai })}`, jalan: rekanan("utang") },
  penjualan: { hak: HAK_BUKU, halaman: "Ringkasan Pendapatan", waktu: "rentang", perPerusahaan: true, fokus: ["total", "jumlah_faktur", "jumlah_pihak"], dasar: () => "akrual, dari faktur penjualan", tautan: (k) => `/laporan/pendapatan${q({ ...rentangTautan(k), basis: "akrual" })}`, jalan: penjualan },
  pembelian: { hak: ["faktur-pembelian.lihat"], halaman: "Faktur Pembelian", waktu: "rentang", perPerusahaan: true, fokus: ["total", "jumlah_faktur", "jumlah_pihak"], dasar: () => "akrual, menurut tanggal faktur pembelian", tautan: () => "/pembelian/faktur", jalan: pembelian },
  stok: { hak: ["persediaan.lihat", "buku-besar.lihat"], halaman: "Stok per Gudang", waktu: "kini", perPerusahaan: true, fokus: ["jumlah", "nilai", "menipis", "jenis"], dasar: (f) => (f === "nilai" ? "jumlah stok dikali harga beli" : ""), tautan: (k) => `/persediaan${q({ q: k.p.cari })}`, jalan: stok },
  proyek: { hak: ["anggaran-proyek.lihat"], halaman: "Keuangan Proyek", waktu: "rentang", perPerusahaan: true, fokus: ["jumlah", "kontrak", "anggaran", "aktual", "margin", "margin_persen", "ditagih", "diterima", "piutang", "belum_ditagih", "sisa_anggaran", "melebihi_anggaran"], dasar: (f) => (/^(anggaran|margin|margin_persen)$/.test(f) ? "rencana, dari anggaran proyek" : f === "kontrak" ? "nilai kontrak" : f === "diterima" ? "basis kas" : f === "jumlah" ? "" : /_anggaran$/.test(f) ? "anggaran dikurangi biaya aktual, akrual" : "akrual"), tautan: (k) => `/proyek/keuangan${q({ q: k.p.cari, status: k.p.status })}`, jalan: proyek },
  rancangan: { hak: ["acuan-event.kelola", "grade-event.kelola"], halaman: "Acuan RAB Event", waktu: "kini", perPerusahaan: true, fokus: ["jumlah", "menunggu", "net", "harga"], dasar: (f) => (/^(net|harga)$/.test(f) ? "rencana di RAB" : ""), tautan: () => "/proyek/acuan-event", jalan: rancangan },
  vendor_barang: { hak: ["data-induk.lihat", "grade-event.kelola"], halaman: "Barang per Pemasok", waktu: "kini", perPerusahaan: false, fokus: ["jumlah_vendor", "jumlah_barang", "termurah", "termahal"], dasar: () => "", tautan: (k) => `/data-induk/pemasok/barang${q({ q: k.p.cari })}`, jalan: vendorBarang },
  laba_proyek: { hak: ["anggaran-proyek.lihat", ...HAK_BUKU], halaman: "Keuangan Proyek", waktu: "rentang", perPerusahaan: true, fokus: ["laba", "margin_persen", "rugi", "pendapatan"], dasar: () => "akrual", tautan: (k) => `/proyek/keuangan${q({ q: k.p.cari, status: k.p.status })}`, jalan: labaProyek },
  pembayaran: { hak: ["pembayaran.lihat", "penerimaan.lihat"], halaman: "Pembayaran Pembelian", waktu: "rentang", perPerusahaan: true, fokus: ["ke_vendor", "dari_klien"], dasar: () => "basis kas", tautan: () => "/pembelian/pembayaran", jalan: pembayaran },
  target_forecast: { hak: ["target-keuangan.kelola"], halaman: "Target & Forecast", waktu: "tahun", perPerusahaan: true, fokus: ["realisasi", "target", "capaian", "sisa", "forecast", "forecast_kas"], dasar: (f) => (f === "forecast_kas" ? "basis kas" : "akrual"), tautan: (k) => `/target-forecast${q({ tahun: k.periode.dari.slice(0, 4), periode: "TAHUN", nomor: "1", dasar: "PROYEK" })}`, jalan: target },
  menunggu_persetujuan: { hak: [], halaman: "Persetujuan", waktu: "kini", perPerusahaan: true, fokus: ["jumlah"], dasar: () => "", tautan: () => "/persetujuan", jalan: menunggu },
};
