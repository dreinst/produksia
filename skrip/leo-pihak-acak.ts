/*
 * Kalimat susunan dengan pihak yang tidak dikenal Leo (sponsor, artis, nama orang, nama karangan). Leo tidak boleh
 * menjawabnya langsung, dan pilihan pertamanya tidak boleh berlawanan dengan arah kalimatnya.
 */
import type { TopikLeo } from "../src/lib/leoCari";
import { cariTopikLeo, panduanTepat } from "../src/lib/leoCari";
import { PEMBETULAN } from "../src/lib/leoPilihan";
import { jawabLeo } from "../src/lib/leoObrolan";
import { ARAH_UANG } from "./leo-arah-uang";

const PIHAK = "sponsor artis panitia tenant mitra partner peserta donatur dinas kampus universitas penyelenggara yayasan sekolah komunitas penonton pengunjung juri bintang tamu;bu rina;pak hendra;pt maju jaya;cv sinar abadi;mas joko;band pengiring;eo sebelah;kementerian;investor;pemda;hotel santika;tetangga;ormas;koperasi;media partner;influencer;penari;fotografer;band;sopir;satpam;ojek;pln;notaris;percetakan"
  .split(";").flatMap((x, i) => (i ? [x] : x.replace(" bintang tamu", ";bintang tamu").split(/[ ;](?!tamu)/)));
const MASUK = ["terima dp dari X", "terima uang dari X", "uang masuk dari X", "dp dari X udah masuk", "terima pembayaran dari X", "terima transfer dari X", "dapet uang dari X", "pelunasan dari X", "transferan dari X masuk", "catat dp dari X"];
const KELUAR = ["bayar dp ke X", "transfer ke X", "kirim uang ke X", "kasih dp X", "kasih uang ke X", "kita bayar X", "uang keluar ke X", "termin X belum kita bayar", "transfer pelunasan ke X", "bayar X", "kami transfer X", "setor uang ke X"];
/** Kedua arah tetap ditawarkan, tetapi pilihan pertamanya harus mengikuti pelaku di kalimatnya. */
const PELAKU_MEMBAYAR = ["X bayar sewa booth", "X bayar tiket", "X mau bayar sewa tenda", "X bayar dp", "X udah transfer dp sewa booth", "X bayar biaya listrik", "X lunasin sewa booth"];
const PELAKU_MEMINTA = ["X minta dp", "X udah minta dp 50%", "X minta uang muka", "X minta pelunasan", "X minta termin kedua", "X nagih dp", "bayar dp X", "mau bayar dp X", "bayar uang muka X", "bayar termin X", "bayar pelunasan X"];
const TIDAK_JELAS = ["X transfer uang", "X kirim uang", "dp X", "pelunasan X", "X bayar", "termin X", "pembayaran X", "X udah transfer", "uang X", "X lunas"];
const BETUL = ["faktur X salah harga", "hapus faktur X", "invoice X salah", "hapus invoice X", "batalin pesanan X", "ubah harga pesanan X", "dp X salah catat", "batal dp X", "pembayaran X salah input", "hapus pembayaran X", "edit faktur X", "pesanan X salah harga"];
const TOPIK_MASUK = ["dp", "penerimaan", "kas-masuk", "piutang", "faktur"], TOPIK_KELUAR = ["dp-vendor", "bayar-vendor", "kas", "faktur-beli", "hutang", "refund-dp", "gaji", "gaji-tertutup", "beli"];

/** Nama karangan dengan benih tetap, supaya kegagalan bisa diulang. */
function namaAcak(jumlah: number, benih = 20261223) {
  let a = benih;
  const acak = (n: number) => ((a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff) >> 8) % n;
  const suku = () => "bcdfghjklmnprstwyz"[acak(18)] + "aiueo"[acak(5)] + ["", "n", "r", "s", "ng"][acak(5)];
  return Array.from({ length: jumlah }, () => Array.from({ length: 2 + acak(2) }, suku).join(""));
}

export function ujiPihakAcak(topik: TopikLeo[], rinci = false) {
  const n = { jumlah: 0, dijawab: 0, arahTerbalik: 0, kosong: 0, satuSisi: 0 };
  const catat = (jenis: keyof typeof n, q: string, id: string[]) => { n[jenis]++; if (rinci) console.log(`${jenis}: ${q} => ${id.join(",")}`); };
  for (const x of [...PIHAK, ...namaAcak(60)]) {
    for (const [pola, lawan] of [[MASUK, TOPIK_KELUAR], [KELUAR, TOPIK_MASUK], [PELAKU_MEMBAYAR, TOPIK_KELUAR], [PELAKU_MEMINTA, TOPIK_MASUK], [TIDAK_JELAS, null], [BETUL, null]] as const) {
      for (const p of pola) {
        const q = p.replace("X", x), hasil = cariTopikLeo(q, topik), id = hasil.map((t) => t.id);
        n.jumlah++;
        if (hasil[0] && panduanTepat(q, hasil[0])) catat("dijawab", q, id);
        else if (!id.length || id[0] === "cari-dokumen") catat("kosong", q, id);
        else if (lawan?.includes(id[0])) catat("arahTerbalik", q, id);
        // tidak jelas berarti kedua arah, atau kedua sisi dokumennya, harus bisa dipilih
        else if ((pola === TIDAK_JELAS || pola === PELAKU_MEMBAYAR || pola === PELAKU_MEMINTA) && !(id.some((i) => TOPIK_MASUK.includes(i)) && id.some((i) => TOPIK_KELUAR.includes(i)))) catat("satuSisi", q, id);
        else if (pola === BETUL && !/^batal/.test(p) && id.length < 2) catat("satuSisi", q, id);
      }
    }
  }
  return n;
}

/**
 * Kalimat uang yang ditambah "berapa", "total", atau "sisa". Pencarian topik (aturan uang yang sudah diperiksa) menjadi
 * pembanding: jawabLeo tidak boleh menghilangkan topik utamanya, menambah topik dari sisi lain, atau menjawabnya dengan obrolan.
 */
export function ujiAngkaUang(topik: TopikLeo[], rinci = false) {
  const n = { jumlah: 0, hilang: 0, sisiLain: 0, terlaluYakin: 0, bukanUang: 0 };
  const catat = (jenis: keyof typeof n, q: string, lama: string[], baru: string) => { n[jenis]++; if (rinci) console.log(`${jenis}: ${q} | lama ${lama.join(",")} | baru ${baru}`); };
  const pola = [...MASUK, ...KELUAR, ...PELAKU_MEMBAYAR, ...PELAKU_MEMINTA, ...TIDAK_JELAS, ...BETUL];
  const kalimat = [...ARAH_UANG.map((x) => x.tanya), ...[...PIHAK, "vendor", "klien", "supplier", "pelanggan", ...namaAcak(15, 77)].flatMap((x) => pola.map((p) => p.replace("X", x)))];
  for (const k of kalimat) for (const q of [k, `berapa ${k}`, `${k} berapa`, `total ${k} bulan ini`, `sisa ${k} berapa`]) {
    const lama = cariTopikLeo(q, topik), id = lama.map((t) => t.id), uang = lama.filter((t) => t.uang || PEMBETULAN.has(t.id)), tepat = panduanTepat(q, lama[0]);
    const j = jawabLeo(q, topik), saran = j.topikId ? [j.topikId] : j.saran, ringkas = `${j.maksud} ${saran.join(",")}`;
    n.jumlah++;
    if (!uang.length) continue;
    if (!["panduan", "pilihan", "belum", "data"].includes(j.maksud)) { catat("bukanUang", q, id, ringkas); continue; }
    if (!saran.includes(uang[0].id)) catat("hilang", q, id, ringkas);
    if (j.topikId && !tepat) catat("terlaluYakin", q, id, ringkas);
    const pihak = new Set(uang.map((t) => t.uang?.pihak)), arah = new Set(uang.map((t) => t.uang?.arah));
    if (saran.some((x) => { const u = topik.find((t) => t.id === x)!.uang; return u && !id.includes(x) && !(arah.has(u.arah) && pihak.has(u.pihak)); })) catat("sisiLain", q, id, ringkas);
  }
  return n;
}
if (process.argv[1]?.endsWith("leo-pihak-acak.ts")) import("./ukur-obrolan").then(({ topikPeran }) => { for (const p of ["ADMIN", "PEMILIK", "SOSMED", "KASIR"] as const) console.log(p, JSON.stringify(ujiAngkaUang(topikPeran(p), true))); });
