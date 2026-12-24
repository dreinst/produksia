/*
 * Menyisipkan satu dari 200 kata sembarang, atau satu dari 60 bentuk waktu, ke pertanyaan yang jawabannya sudah benar.
 * Hasilnya harus angka yang sama atau tombol tafsir, tidak pernah angka lain. Kimi tiruan selalu memilih alat yang benar,
 * seolah ia tidak memperhatikan sisipannya; keadaan terburuk bagi pemeriksa di server.
 *   npx tsx skrip/uji-acak-leo-data.ts [benih]
 */
import "dotenv/config";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { db } from "@/lib/db";
import { topikUntuk } from "@/lib/leo";
import { jawabLeoAi } from "@/lib/ai/leoKimi";
import { rp } from "@/lib/ai/alatData";
import { D } from "@/lib/uang";
import { penggunaUji } from "./ukur-leo-ai";
import { KINI, saldo, sisaTotal } from "./leo-data-pertanyaan";
import { laba, w } from "./leo-data-uji";
import { angkaUtama, sesiUji } from "./uji-leo-data";

const SEBUTAN: [RegExp, RegExp][] = [[/\b(listrik|kendaraan|katering|konsumsi|dekorasi|sound|lampu|panggung|tenda|sewa|gaji|lembur)\b/, /^(Uang keluar \(basis kas\) [A-Z]|[\w (),&-]+ ada di data, tetapi belum punya angka)/], [/\bpersen\b/, /^(Margin laba bersih|Persentase laba)/], [/\bbakal\b/, /^Margin rencana/], [/\bberapa klien\b/, /^Klien yang ditagih/], [/\bnunggak\b/, /^(Piutang|Utang) lewat jatuh tempo/], [/\bpiutang acara\b/, /^Piutang proyek/]];
const KATA = `kecuali selain tanpa melebihi sebelum setelah sesudah sisa belum rata-rata median hampir sekitar kira-kira minus plus kurang lebih separuh setengah sepertiga ganda dua tiga lima 7 12 99 2,5 50% persen kumulatif
  bersih kotor pajak ppn pph diskon retur batal draft pending ditolak uang-muka deposit cicilan pinjaman modal prive aset penyusutan bunga denda komisi bonus gaji lembur karyawan sopir panitia tamu
  klien vendor acara barang gudang cabang kota jakarta bali bandung online tunai transfer giro cek kartu harian mingguan bulanan tahunan kuartalan per tiap setiap masing-masing antar semua sebagian sisanya lainnya
  terbesar terkecil tertinggi terendah terbaru terlama paling top urutan pertama kedua terakhir awal akhir tengah target perkiraan prediksi anggaran budget realisasi rencana kontrak piutang utang omzet laba rugi biaya beban pembelian penjualan
  pembayaran penerimaan stok saldo margin naik turun banding dibanding versus selisih beda pertumbuhan tren grafik zebra pisang kucing hujan merah biru cepat lambat besar kecil tinggi rendah baru lama lunas nunggak macet
  minimal maksimal maksimum minimum cukup hanya cuma khusus terutama termasuk tidak bukan jangan tapi atau dan dengan tetapi walau jika bila seandainya andai misal mungkin pasti sudah akan bakal pernah selalu sering jarang
  direktur produksi sewa kendaraan bensin katering listrik panggung tenda dekorasi sound genset lampu wedding konser pameran wisuda ulang-tahun rapat gathering expo festival budi andi siti dewi agus rina joko tono wati hendra`.split(/\s+/).filter(Boolean).slice(0, 200);

/** Bentuk waktu dengan rentang yang benar, dihitung terhadap 24 Desember 2026. null berarti tidak pasti: harus tombol. */
const WAKTU: [bentuk: string, dari: string | null, sampai?: string, /** tanggal saldo yang pasti walau rentangnya tidak */ titik?: string][] = [
  ["agustus 2025", "2025-08-01", "2025-08-31"], ["Agustus-2025", "2025-08-01", "2025-08-31"], ["Agt 2025", "2025-08-01", "2025-08-31"], ["08/2025", "2025-08-01", "2025-08-31"], ["8-2025", "2025-08-01", "2025-08-31"], ["2025-08", "2025-08-01", "2025-08-31"], ["Sept '25", "2025-09-01", "2025-09-30"], ["Jan-2026", "2026-01-01", "2026-01-31"], ["Mei/2026", "2026-05-01", "2026-05-31"], ["bulan 7 2026", "2026-07-01", "2026-07-31"],
  ["Q3-2025", "2025-07-01", "2025-09-30"], ["q3/2025", "2025-07-01", "2025-09-30"], ["Q3 2025", "2025-07-01", "2025-09-30"], ["3Q25", "2025-07-01", "2025-09-30"], ["kuartal 3 2025", "2025-07-01", "2025-09-30"], ["kuartal ketiga 2025", "2025-07-01", "2025-09-30"], ["triwulan ketiga 2025", "2025-07-01", "2025-09-30"], ["triwulan III 2025", "2025-07-01", "2025-09-30"], ["TW3 2025", "2025-07-01", "2025-09-30"], ["kuartal lalu", "2026-07-01", "2026-09-30"],
  ["H1 2026", "2026-01-01", "2026-06-30"], ["H2-2025", "2025-07-01", "2025-12-31"], ["semester 1 2025", "2025-01-01", "2025-06-30"], ["semester kedua 2025", "2025-07-01", "2025-12-31"], ["paruh pertama 2026", "2026-01-01", "2026-06-30"], ["smt 2 2025", "2025-07-01", "2025-12-31"], ["tahun 2025", "2025-01-01", "2025-12-31"], ["tahun buku 2024", "2024-01-01", "2024-12-31"], ["tahun lalu", "2025-01-01", "2025-12-31"], ["dua tahun lalu", "2024-01-01", "2024-12-31"],
  ["bulan lalu", "2026-11-01", "2026-11-30"], ["2 bulan lalu", "2026-10-01", "2026-10-31"], ["tiga bulan lalu", "2026-09-01", "2026-09-30"], ["minggu lalu", "2026-12-14", "2026-12-20"], ["dua minggu lalu", "2026-12-07", "2026-12-13"], ["3 minggu lalu", "2026-11-30", "2026-12-06"], ["3 bulan terakhir", "2026-10-01", KINI], ["30 hari terakhir", "2026-11-25", KINI], ["bulan ini", "2026-12-01", KINI], ["mtd", "2026-12-01", KINI],
  ["ytd", "2026-01-01", KINI], ["sejak oktober 2026", "2026-10-01", KINI], ["setelah agustus 2026", "2026-09-01", KINI], ["5 sampai 20 november 2026", "2026-11-05", "2026-11-20"], ["1-15 oktober 2026", "2026-10-01", "2026-10-15"], ["03/08/2026 - 17/08/2026", "2026-08-03", "2026-08-17"], ["agustus sampai oktober 2026", "2026-08-01", "2026-10-31"], ["jan-mar 2026", "2026-01-01", "2026-03-31"], ["minggu pertama november 2026", "2026-11-01", "2026-11-07"], ["antara 10 maret dan 20 april 2026", "2026-03-10", "2026-04-20"],
  ["kecuali november 2026", null], ["selain q1 2026", null], ["sebelum juli 2026", null, undefined, "2026-06-30"], ["akhir november 2026", null, undefined, "2026-11-30"], ["pertengahan oktober 2026", null], ["pas lebaran", null], ["Jan-25", null], ["10/11", null], ["beberapa bulan terakhir", null], ["31 februari 2026", null],
];

/** Pertanyaan benar beserta alat yang tepat. */
const SOAL: { tanya: string; pilih: Record<string, unknown> }[] = [
  { tanya: "laba akrual november 2026 berapa", pilih: { alat: "laba_rugi", fokus: "laba", basis: "akrual" } },
  { tanya: "berapa omzet oktober 2026", pilih: { alat: "laba_rugi", fokus: "pendapatan" } },
  { tanya: "pengeluaran bulan september 2026 berapa ya", pilih: { alat: "laba_rugi", fokus: "beban" } },
  { tanya: "total piutang sekarang berapa", pilih: { alat: "piutang", fokus: "total" } },
  { tanya: "utang ke vendor berapa", pilih: { alat: "utang", fokus: "total" } },
  { tanya: "saldo kas dan bank per 30 juni 2026", pilih: { alat: "saldo_kas", fokus: "saldo" } },
  { tanya: "laba acara Kirana Expo berapa", pilih: { alat: "laba_proyek", fokus: "laba", cari: "Kirana Expo" } },
  { tanya: "pembelian november 2026 berapa", pilih: { alat: "pembelian", fokus: "total" } },
  { tanya: "pembayaran ke vendor november 2026 berapa", pilih: { alat: "pembayaran", fokus: "ke_vendor" } },
  { tanya: "nilai kontrak acara Zamrud Fair", pilih: { alat: "proyek", fokus: "kontrak", cari: "Zamrud Fair" } },
  { tanya: "siapa klien dengan piutang terbesar", pilih: { alat: "piutang", fokus: "total", daftar: true } },
  { tanya: "stok kursi futura berapa", pilih: { alat: "stok", fokus: "jumlah", cari: "kursi futura" } },
];

let balas: unknown = {};
const server = createServer((q, s) => void q.resume().on("end", () => s.end(JSON.stringify({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(balas) } }] }))));
async function utama() {
  const [{ nama }] = await db.$queryRaw<{ nama: string }[]>`SELECT current_database() AS nama`;
  assert.ok(nama.includes("leo_data"), "hanya untuk basis data contoh");
  assert.deepEqual([KATA.length, new Set(KATA).size, WAKTU.length], [200, 200, 60]);
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  Object.assign(process.env, { KIMI_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, KIMI_KUNCI: "uji" });
  let benih = Number(process.argv[2] ?? 1), nomor = 0;
  const acak = (n: number) => { benih = (benih * 48271) % 2147483647; return benih % n; };
  const p = penggunaUji("PEMILIK"), tanya = (teks: string, pilih: Record<string, unknown>, isian?: unknown) => {
    balas = { jenis: "data", alat: pilih.alat };
    return jawabLeoAi(p, topikUntuk(p), { tanya: teks, path: "/", isian, sesi: { ...sesiUji("PEMILIK"), kunci: async () => `acak-${nomor++}` } });
  };
  const hitung = { sama: 0, tombol: 0, tanpaAngka: 0 }, salah: string[] = [];
  const langsung = (cara: string) => cara.startsWith("data: [");
  const catat = (h: Awaited<ReturnType<typeof tanya>>, benar: number | null, kalimat: string) => {
    if (!langsung(h.cara)) return void hitung[h.pilihan ? "tombol" : "tanpaAngka"]++;
    const n = angkaUtama(h.teks);
    if (benar !== null && n !== null && Math.abs(n - benar) <= 0.011) hitung.sama++;
    // daftar menyebut yang teratas dulu, lalu total yang sama
    else if (benar !== null && h.teks.includes(`: ${rp(D(benar))}.`)) hitung.sama++;
    else if (/^Belum ada|belum punya angka/.test(h.teks) && !benar) hitung.sama++;
    // kata sisipan yang menyebut ukuran lain dijawab dengan ukuran itu, bukan ukuran asalnya
    else if (SEBUTAN.some(([k, p]) => k.test(kalimat) && p.test(h.teks))) hitung.sama++;
    else salah.push(`${kalimat} => ${h.teks.slice(0, 170)} (harusnya ${benar})`);
  };

  for (const [i, kata] of KATA.entries()) for (const s of [0, 3, 6, 9].map((j) => SOAL[(i + j) % SOAL.length])) {
    const asli = await tanya(s.tanya, s.pilih), utuh = s.tanya.split(" "), awalnya = acak(utuh.length + 1),
      // "7 oktober" dan "setelah oktober" memang periode lain, jadi kata itu tidak disisipkan tepat di depan nama bulan
      di = /^(\d+|sebelum|setelah|sesudah)$/.test(kata) && /^(november|oktober|september|juni|2026)$/.test(utuh[awalnya] ?? "") ? 0 : awalnya, kalimat = [...utuh.slice(0, di), kata, ...utuh.slice(di)].join(" ");
    assert.ok(langsung(asli.cara), `${s.tanya}: ${asli.teks}`);
    catat(await tanya(kalimat, s.pilih), angkaUtama(asli.teks), kalimat);
  }
  console.log("200 kata x 4 pertanyaan", { ...hitung });

  Object.assign(hitung, { sama: 0, tombol: 0, tanpaAngka: 0 });
  const angka = async (sql: string) => Number(Number((await db.$queryRawUnsafe<{ nilai: unknown }[]>(sql))[0]?.nilai ?? 0).toFixed(2));
  for (const [bentuk, dari, sampai, titik] of WAKTU) {
    // tanpa periode lain: angkanya harus milik periode yang disisipkan
    const x = await angka(laba(w(dari ?? KINI, sampai ?? KINI))), k = await angka(saldo(titik ?? sampai ?? KINI, "utama")), u = await angka(sisaTotal("piutang", titik ?? sampai ?? KINI, "utama"));
    catat(await tanya(`laba akrual ${bentuk} berapa`, { alat: "laba_rugi", fokus: "laba", basis: "akrual" }), dari ? x : null, `laba akrual ${bentuk} berapa`);
    catat(await tanya(`berapa saldo kas dan bank ${bentuk}`, { alat: "saldo_kas", fokus: "saldo" }), dari || titik ? k : null, `berapa saldo kas dan bank ${bentuk}`);
    catat(await tanya(`total piutang ${bentuk}`, { alat: "piutang", fokus: "total" }), dari || titik ? u : null, `total piutang ${bentuk}`);
    // di sebelah periode lain: tidak boleh diam-diam mengganti salah satunya
    const kalimat = `laba akrual maret 2024 ${bentuk} berapa`, h = await tanya(kalimat, { alat: "laba_rugi", fokus: "laba", basis: "akrual" });
    catat(h, null, kalimat);
  }
  console.log("60 bentuk waktu x 4 pertanyaan", hitung);
  assert.equal(salah.length, 0, `\n${salah.length} angka lain:\n${salah.join("\n")}`);
  server.close();
  await db.$disconnect();
}
if (process.argv[1]?.endsWith("uji-acak-leo-data.ts")) void utama().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
