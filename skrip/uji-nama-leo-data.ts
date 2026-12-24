/*
 * Kisi nama Leo data: tiap perusahaan sendiri x kata jenis x ukuran x perusahaan aktif, tanpa dan dengan klien, vendor, atau
 * acara yang namanya memuat nama perusahaan itu. Angka langsung tidak boleh milik nama yang tidak ditulis, dan kata jenisnya
 * tidak boleh diabaikan. Angka "acara <PT>" dicocokkan ke total halaman Keuangan Proyek.
 *   npx tsx skrip/uji-nama-leo-data.ts            (basis data yang namanya memuat leo_data)
 */
import "./jam-uji";
import "dotenv/config";
import assert from "node:assert/strict";
import { db } from "../src/lib/db";
import { jawabBentuk } from "../src/lib/ai/leoData";
import { daftarKeuanganProyek } from "../src/lib/keuanganProyek";
import { penggunaUji } from "./ukur-leo-ai";

const MIRIP = ["SMARA Night", "Gala Tapussa Akbar", "SMARA Wedding Organizer", "CV Tapussa Jaya", "PT Tapussa Abadi", "Bonanova Sound", "UD Smara Dekor", "Sahara Tenda", "Nawasena Expo"];
const [ACARA, KLIEN, VENDOR] = [MIRIP.filter((_, i) => [0, 1, 8].includes(i)), MIRIP.slice(2, 6), MIRIP.slice(6, 8)];
const NAMA: [tulis: string, id: string, nama: string][] = [["SMARA", "smara", "SMARA"], ["Tapussa", "tapussa", "Tapussa Bhallika"], ["Tapussa Bhallika", "tapussa", "Tapussa Bhallika"], ["Bonanova", "bonanova", "Bonanova Music"], ["Sahara", "sahara", "Sahara Food"], ["Nawasena", "nawasena", "Nawasena Production"], ["D'Production", "utama", "D'Production Event Organizer"], ["dpro", "utama", "D'Production Event Organizer"]];
const JENIS = ["acara", "event", "proyek", "klien", "pelanggan", "vendor", "pemasok"];
const UKURAN = "laba,rugi,untung,biaya,pengeluaran,omzet,pendapatan,penjualan,piutang,utang,tagihan,uang masuk,pembayaran,nilai kontrak,margin,anggaran,sisa anggaran,saldo,sisa tagihan,belum ditagih,sudah ditagih,pembelian,jumlah faktur,sudah dibayar".split(",");
/** Ukuran yang angkanya ada di kolom total halaman Keuangan Proyek. */
const HALAMAN: Record<string, string> = { "nilai kontrak": "pendapatanRencana", anggaran: "anggaran", piutang: "piutang", biaya: "aktual", "sudah ditagih": "ditagih" };
const pemilik = penggunaUji("PEMILIK"), salah: string[] = [], hitung: Record<string, number> = {};

const hapus = async () => { for (const t of ["Proyek", "Pelanggan", "Pemasok"]) await db.$executeRawUnsafe(`DELETE FROM "${t}" WHERE id LIKE 'ujinama-%'`); };
async function pasang() {
  const salin = (t: string, isi: string) => db.$executeRawUnsafe(`INSERT INTO "${t}" SELECT (jsonb_populate_record(p, '${isi}'::jsonb)).* FROM "${t}" p LIMIT 1`);
  for (const [i, nama] of ACARA.entries()) await salin("Proyek", JSON.stringify({ id: `ujinama-a${i}`, kode: `UJN${i}`, nama, perusahaanId: i ? "smara" : "utama", nilaiKontrak: 33333333 }));
  for (const [i, nama] of KLIEN.entries()) await salin("Pelanggan", JSON.stringify({ id: `ujinama-k${i}`, kode: `UJN${i}`, nama }));
  for (const [i, nama] of VENDOR.entries()) await salin("Pemasok", JSON.stringify({ id: `ujinama-v${i}`, kode: `UJN${i}`, nama }));
}

async function periksa(putaran: string, aktif: string | null) {
  const total = new Map<string, Record<string, number>>();
  for (const id of new Set(NAMA.map((x) => x[1]))) {
    const { baris } = await daftarKeuanganProyek(db as never, {}, id);
    total.set(id, Object.fromEntries(Object.values(HALAMAN).map((k) => [k, baris.reduce((n, b) => n + Number(b.ringkasan[k as "piutang"]), 0)])));
  }
  const soal = NAMA.flatMap((n) => JENIS.flatMap((j) => UKURAN.flatMap((u, i) => [[`${u} ${j} ${n[0]}${i % 2 ? " berapa" : ""}`, n, j, u] as const, [`${u} ${j} ${n[0]}${[" 2026", " oktober 2026 berapa", " bulan lalu"][i % 3]}`, n, j, ""] as const])));
  let ke = 0;
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let k = ke++; k < soal.length; k = ke++) {
      const [kalimat, [, id, nama], jenis, ukuran] = soal[k], j = await jawabBentuk({ pengguna: async () => pemilik, aktif: async () => aktif, kunci: async () => `nama-${putaran}-${aktif}-${k}` }, kalimat);
      const macam = !j ? "luar" : j.jalan ? "langsung" : j.pilihan ? "tombol" : "tanpa angka", acara = /acara|event|proyek/.test(jenis), catat = (x: string) => salah.push(`[${putaran}, ${aktif ?? "semua"}] ${x} | ${kalimat} => ${j?.teks}`);
      hitung[macam] = (hitung[macam] ?? 0) + 1;
      if (j && macam === "tombol" && !j.pilihan!.some((x) => x.label.includes(nama)) && !j.pilihan!.some((x) => MIRIP.some((m) => x.label.includes(m)))) catat("tombol tidak menyebut perusahaan atau nama lengkap");
      if (!j || macam !== "langsung") continue;
      if (MIRIP.some((m) => j.teks.includes(m))) catat("angka milik nama yang tidak ditulis");
      if (!j.teks.includes(nama)) catat("perusahaannya tidak ditulis");
      if (!acara) catat("kata klien atau vendor diabaikan");
      if (acara && !/proyek/i.test(j.teks.split(":")[0])) catat("kata acara diabaikan");
      const kolom = HALAMAN[ukuran], angka = j.teks.match(/: (-?)Rp ([\d.]+)(?:,(\d+))?/);
      if (kolom && angka) hitung.dicocokkan = (hitung.dicocokkan ?? 0) + 1;
      if (kolom && angka && Math.abs(Number(`${angka[1]}${angka[2].replace(/\./g, "")}.${angka[3] ?? 0}`) - total.get(id)![kolom]) > 0.011) catat(`beda dari halaman ${total.get(id)![kolom]}`);
    }
  }));
}

async function utama() {
  assert.match(new URL(process.env.DATABASE_URL!).pathname, /leo_data/, "hanya untuk basis data contoh Leo");
  const aktif = process.argv[2] ? [process.argv[2] === "semua" ? null : process.argv[2]] : ["utama", "smara", "tapussa", null];
  await hapus();
  for (const x of aktif) await periksa("tanpa nama mirip", x);
  await pasang();
  try { for (const x of aktif) await periksa("dengan nama mirip", x); } finally { await hapus(); }
  console.log(JSON.stringify(hitung));
  assert.equal(salah.length, 0, `${salah.length} salah\n${salah.slice(0, 20).join("\n")}`);
  console.log("kisi nama lolos");
}
utama().finally(() => db.$disconnect());
