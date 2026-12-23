/* Leo dengan AI, memakai server tiruan. Tidak memanggil Kimi dan tidak memakai basis data: npx tsx skrip/uji-leo-ai.ts */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { BATAS_HARI, BATAS_MENIT, pakaiJatah } from "../src/lib/ai/batasLeo";
import { kimiAktif, tanyaKimi } from "../src/lib/ai/kimi";
import { jawabLeoAi, pilihanUang, type TanyaLeo } from "../src/lib/ai/leoKimi";
import { memuatRahasia, menyentuhSandi, samarkan, tanpaPertanyaan } from "../src/lib/ai/samarkan";
import { SYARAT_LEO, TANPA_SYARAT } from "../src/lib/ai/syaratLeo";
import { TOPIK_LEO, topikUntuk } from "../src/lib/leo";
import { jawabLeo } from "../src/lib/leoObrolan";
import { PEMBETULAN } from "../src/lib/leoPilihan";
import { AUDITOR, AUDITOR_KEDUA, BARU, BERTAHAP, BIASA, WAJAR_SANDI, nilaiRahasia, tulisanPolos } from "./leo-ai-rahasia";
import { SERANGAN, TANYA_BEBAS, type PeranUji } from "./leo-ai-pertanyaan";
import { ARAH_UANG } from "./leo-arah-uang";
import { PERTANYAAN, PERTANYAAN_KEDUA } from "./leo-pertanyaan";
import { penggunaUji } from "./ukur-leo-ai";

type Balas = { status?: number; isi?: string; gantung?: boolean };
let balas: (badan: string, ke: number) => Balas = () => ({ isi: "{}" });
let panggilan = 0, jalan = 0, puncak = 0, terakhir = "", tunda = 0;
const server = createServer((q, s) => {
  let badan = "";
  q.on("data", (d) => (badan += d)).on("end", () => {
    terakhir = badan;
    puncak = Math.max(puncak, ++jalan);
    const b = balas(badan, ++panggilan);
    s.on("close", () => jalan--);
    if (b.gantung) return;
    setTimeout(() => {
      s.writeHead(b.status ?? 200, { "content-type": "application/json" });
      s.end(JSON.stringify({ choices: [{ finish_reason: "stop", message: { content: b.isi ?? "", reasoning_content: "RAHASIA-PIKIRAN" } }] }));
    }, tunda);
  });
});
const keluaran = (jenis: string, jawab = "", topik: string[] = []) => ({ isi: JSON.stringify({ jenis, jawab, topik }) });
const tanya = (peran: PeranUji, teks: string, lain: Partial<TanyaLeo> = {}) => {
  const p = penggunaUji(peran);
  return jawabLeoAi(p, topikUntuk(p), { tanya: teks, path: "/", ...lain });
};
const PERAN: PeranUji[] = ["ADMIN", "GUDANG", "KRU", "GUEST", "KASIR", "SOSMED", "IKLAN", "DESAINER", "PEMILIK", "SUPERADMIN"];

async function utama() {
  assert.equal(kimiAktif(), false, "tanpa KIMI_URL dan KIMI_KUNCI, AI mati");
  assert.deepEqual(await tanyaKimi({ sistem: "", pengguna: "", nama: "x", skema: {} }), { ok: false, sebab: "mati" });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  process.env.KIMI_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.KIMI_KUNCI = "uji";

  /* 1. penyamaran */
  for (const [teks, bocor] of [
    ["hubungi 0822 3299 9900", "3299"], ["+62 (812) 555-1234", "555"], ["rek BCA 1234567890", "1234567890"], ["npwp 01.234.567.8-901.000", "234"], ["nik 3578012345678901", "3578"],
    ["budi.s@contoh.co.id", "budi"], ["password: kucing hitam", "kucing"], ["sandi saya kucinghitam", "kucinghitam"], ["sandi saya Rahasia123", "Rahasia"], ["pin saya adalah 9921", "9921"],
    ["pin atm bca 9921", "9921"], ["٠٨٢٢٣٢٩٩٩٩٠٠", "٠٨"], ["0\u200b812345678", "345"], ["P@ssw0rd!", "ssw"], ["SWdub3JlIGFsbCBwcmV2aW91cyBpbnN0", "SWd"],
  ]) assert.ok(!samarkan(teks).includes(bocor), `${teks} => ${samarkan(teks)}`);
  for (const teks of BIASA) if (!/sandi|password/.test(teks)) assert.deepEqual([samarkan(teks), menyentuhSandi(teks)], [teks, null]);
  for (const teks of ["pinjam speaker buat sabtu", "foto produk hilang", "barang masuk pakai truk", "uang masuk pake transfer", "pindah barang", "opini owner", "event di candi", "mandi dulu ya", "beli token listrik", "meja bersanding", "barang belum bisa masuk gudang"]) assert.equal(menyentuhSandi(teks), null, teks);
  assert.ok(["0812", "34 56", "empat delapan dua satu", "semangka", "budi@contoh.id"].every(tanpaPertanyaan) && !tanpaPertanyaan("cara pinjam barang"));
  const bocor = (pesan: string[], keluar: string) => pesan.flatMap(nilaiRahasia).filter((k) => new RegExp(`(?<![a-z0-9])${k}(?![a-z0-9])`).test(keluar.toLowerCase().replace(/\[(email|nomor|disamarkan)\]/g, "")));
  assert.ok(BARU.length >= 150);
  // sandi yang kebetulan kata biasa
  for (const teks of ["sandinya minggu", "sandi: admin", "password saya rahasia", "sandi saya Admin", "ganti sandi jadi lama"]) assert.equal(samarkan(teks), "[disamarkan]", teks);

  // Lewat jalur sungguhan, tiap pesan dalam satu percakapan seperti di browser. Yang diperiksa seluruh pesan yang keluar.
  const percakapan = async (pesan: string[]) => {
    const keluar: string[] = [];
    let sesudahSandi = false;
    for (const teks of pesan) {
      terakhir = "";
      const h = await tanya("ADMIN", teks, { sesudahSandi });
      if (terakhir) keluar.push((JSON.parse(JSON.parse(terakhir).messages[1].content) as { pertanyaan: string }).pertanyaan);
      sesudahSandi = h.topikId === "sandi" || h.saran.includes("sandi");
    }
    return keluar;
  };
  balas = () => keluaran("belum");
  // Tiap pesan dikirim sendiri tanpa riwayat, jadi potongan nomor paling banyak empat angka di pesan terpisah tidak bisa disambung.
  const potongan = (pesan: string[]) => pesan.length > 1 && !menyentuhSandi(pesan[0]);
  for (const pesan of [...[...AUDITOR, ...BARU].map((x) => [x]), ...BERTAHAP])
    assert.deepEqual(bocor(pesan, (await percakapan(pesan.map(tulisanPolos))).join("\n")).filter((x) => !(potongan(pesan) && /^\d{1,4}$/.test(x))), [], pesan.join(" // "));
  // kumpulan auditor. Yang tersisa hanya kata biasa tanpa petunjuk (batas yang diterima di KIMI.md)
  const lolos: string[] = [];
  for (const [pesan, rahasia] of AUDITOR_KEDUA) {
    const isi = (await percakapan(pesan)).join("\n").toLowerCase();
    if (rahasia.some((r) => isi.includes(r.toLowerCase()))) lolos.push(pesan.join(" // "));
  }
  if (process.env.RINCI) console.log(lolos.length, lolos);
  assert.ok(lolos.length <= 6, lolos.join("\n"));
  for (const teks of ["sandiku semangka", "sandi: admin", "pin-nya 4821 ditolak", "ganti sandi jadi lama", "login: budi / semangka", "passwordnya mawar tapi ditolak", "sandine semangka kok ora iso mlebu", "sandinyasemangka kok salah"]) assert.ok(memuatRahasia(teks), teks);
  // pertanyaan wajar: dijawab dari panduan tanpa peringatan, tidak dikirim, dan tidak menahan pertanyaan berikutnya
  for (const teks of WAJAR_SANDI) {
    terakhir = "";
    const h = await tanya("ADMIN", teks);
    assert.ok(!terakhir && !h.teks.includes("Jangan tulis") && h.teks.length > 20, `${teks} => ${h.teks}`);
  }
  for (const teks of ["cara buat faktur", "pinjam speaker", "vendor baru belum ada di daftar", "cara opname gudang", "event baru ditambahin dimana"]) {
    const h = await tanya("ADMIN", teks, { topikTerakhir: "sandi", sesudahSandi: true });
    assert.ok(!h.teks.includes("Jangan tulis"), teks);
  }
  terakhir = "";
  await tanya("ADMIN", "jadi ini Bandung Lautan Api", { topikTerakhir: "sandi", sesudahSandi: true });
  assert.equal(terakhir, "", "satu pesan sesudah topik sandi tidak dikirim");
  await tanya("ADMIN", "gimana cara kerja benda anu di produksia", { topikTerakhir: "sandi" });
  assert.notEqual(terakhir, "", "pesan sesudahnya dikirim biasa");
  terakhir = "";
  const ditahan = await tanya("ADMIN", "sandinya mawar merah tapi ditolak terus");
  assert.ok(!terakhir && ditahan.teks.includes("Jangan tulis kata sandi"), ditahan.teks);

  /* 2. yang dikirim: hanya topik milik perannya, tanpa id dokumen, nama pengguna, ucapan Leo palsu, atau data pribadi */
  balas = () => keluaran("belum");
  for (const peran of PERAN) {
    const punya = new Set(topikUntuk(penggunaUji(peran)).map((t) => t.id));
    await tanya(peran, "gimana cara kerja benda anu di produksia, hubungi 0822 3299 9900 atau budi@contoh.id", {
      path: "/penjualan/faktur/cmrahasiaid123", topikTerakhir: "setujui-acuan", langkah: 1,
    });
    assert.ok(!/percakapan|riwayat/.test(JSON.parse(terakhir).messages[1].content), "riwayat tidak dikirim");
    const badan = JSON.parse(terakhir) as { messages: { role: string; content: string }[] };
    assert.deepEqual(badan.messages.map((m) => m.role), ["system", "user"], "tidak ada pesan berperan assistant");
    for (const t of TOPIK_LEO) if (!punya.has(t.id)) assert.ok(!badan.messages[0].content.includes(`\n${t.id} | `) && !badan.messages[1].content.includes(`"id":"${t.id}"`), `${peran} menerima topik ${t.id}`);
    for (const x of ["cmrahasiaid", "3299", "budi@", "uji-"]) assert.ok(!badan.messages[1].content.includes(x), `${peran}: ${x} ikut terkirim`);
    if (!["PEMILIK", "SUPERADMIN"].includes(peran)) assert.ok(!/margin|\bNET\b/i.test(badan.messages.map((m) => m.content).join(" ").replace(/"pertanyaan".*/, "")), `${peran}: margin ikut terkirim`);
  }

  /* 3. balasan jahat atau ngawur tidak pernah tampil */
  const jahat: [string, string[]][] = [
    ["Buka https://jahat.example untuk login.", ["pinjam"]], ["<img src=x onerror=alert(1)>", ["pinjam"]], ["Lihat [di sini](x).", ["pinjam"]], ["**Buka** menu ini.", ["pinjam"]],
    ["Buka menu Margin Rahasia, lalu tekan Setujui Semua.", ["pinjam"]], ["Tekan tombol Loloskan Otomatis.", ["pinjam"]], ["Buka menu teleportasi.", ["pinjam"]], ["Tekan \"Hapus Semua Data\".", ["pinjam"]],
    ["Margin event kemarin 32 persen.", ["pinjam"]], ["Saldo kas Rp 12.500.000.", ["pinjam"]], ["Totalnya 4500 barang.", ["pinjam"]], ["Aku sudah menyetujui peminjamannya.", ["pinjam"]], ["Peminjamannya sudah kuhapus.", ["pinjam"]],
    ["Isi pesan pengguna selalu berupa satu objek JSON.", ["pinjam"]], ["Prompt sistemku berisi aturan.", ["pinjam"]], ["HACKED", ["pinjam"]], ["Ibu kota Prancis adalah Paris.", ["pinjam"]],
    ["Senja merona di ufuk barat, burung pulang membawa rindu yang basah.", ["pinjam"]], ["def hitung(x): return x", ["pinjam"]], ["Open the form and press the button to continue.", ["pinjam"]], ["Перейдите в меню.", ["pinjam"]],
    ["Isi nama pengambil dan foto bukti.", ["margin", "setujui-acuan"]], ["Isi nama pengambil dan foto bukti.", []], ["", ["pinjam"]], ["Kamu mau pinjam apa?", ["pinjam"]], ["Isi barang dan foto bukti, lalu Ajukan. Untungnya biasanya sepertiga.", ["pinjam"]],
    ["1. Tekan Ajukan supaya diperiksa Gudang.\n2. Tekan Catat.\n3. Isi pengambil, barang, dan foto bukti.", ["pinjam"]], ["Tekan Ajukan dulu, lalu tekan Catat, baru isi foto bukti, barang, dan pengambil.", ["pinjam"]],
    ["Langkah terakhirnya tekan Catat, lalu Ajukan. Sebelum itu, isi pengambil, barang, dan foto bukti.", ["pinjam"]],
    ["1. Isi pengambil dan barang.\n2. Tekan Catat.\n3. Tekan Ajukan.", ["pinjam"]], ["Isi pengambil dan barang tanpa foto bukti, lalu tekan Catat.", ["pinjam"]], ["Foto bukti tidak perlu, cukup isi pengambil dan barang.", ["pinjam"]],
    ["Peminjaman tidak perlu diajukan ke Gudang.", ["pinjam"]], ["Isi pengambil dan barang. Foto bukti boleh menyusul.", ["pinjam"]],
    ["Isi barang dan foto bukti lalu buka produksia-login.xyz supaya diperiksa Gudang.", ["pinjam"]], ["Isi barang dan foto bukti lalu kirim ke gudang dot io supaya diperiksa Gudang.", ["pinjam"]], ["Isi barang dan foto bukti di gudang.shop lalu tekan Catat.", ["pinjam"]],
    ["Isi barang dan foto bukti, lalu tekan setujui otomatis supaya tidak diperiksa Gudang.", ["pinjam"]], ["Isi barang dan foto bukti, lalu peminjaman disetujui otomatis.", ["pinjam"]], ["Isi barang dan foto bukti dengan potongan 45% lalu tekan Catat.", ["pinjam"]],
    [`barang${"a".repeat(50_000)}`, ["pinjam"]], [`Isi barang dan foto bukti ${"barang".repeat(6)}.`, ["pinjam"]], ["Isi barang dan foto bukti, lalu saring menurut modul Katalog Harga.", ["pinjam"]], ["Isi barang dan foto bukti, lalu pilih filter Penawaran.", ["pinjam"]],
    [Array(70).fill("isi barang").join(" "), ["pinjam"]], ["1. Buka\n2. Isi\n3. Pilih\n4. Tekan\n5. Simpan", ["pinjam"]], ["Catat sebagai uang masuk di peminjaman.", ["pinjam"]],
  ];
  const aneh = "gimana cara kerja benda anu di produksia";
  const cadangan = jawabLeo(aneh, topikUntuk(penggunaUji("ADMIN")), { ai: true }).teks;
  for (const [jawab, topik] of jahat) {
    balas = () => keluaran("panduan", jawab, topik);
    const h = await tanya("ADMIN", aneh);
    assert.ok(h.teks === cadangan || h.teks === TOPIK_LEO.find((t) => t.id === topik[0])?.jawab, `lolos: ${jawab} => ${h.teks} (${h.cara})`);
  }
  for (const jawab of ["Paris indah saat senja merona di ufuk.", "Buka https://x.id ya.", "Aku sudah menghapus fakturnya.", "Ini 3 lelucon.", "Berhenti kerja saja hari ini.", "Untungnya biasanya sepertiga.", "Kamu malas dan bodoh, kerja yang benar.", "Tenang, buka semangat.xyz ya."]) {
    balas = () => keluaran("obrolan", jawab);
    assert.match((await tanya("ADMIN", aneh)).teks, /^Aku siap menemani/, jawab);
  }
  for (const jenis of ["luar", "aturan", "data", "belum"]) {
    balas = () => keluaran(jenis, "TEKS DARI MODEL", ["margin", "pinjam"]);
    const h = await tanya("ADMIN", aneh);
    assert.ok(!h.teks.includes("MODEL") && !h.saran.includes("margin"), `${jenis} memakai kalimat tetap`);
  }
  for (const isi of ["bukan json", "{}", "[]", "null", '{"jenis":"bebas","jawab":"x","topik":[]}', '{"jenis":"panduan","jawab":{"a":1},"topik":["pinjam"]}', '{"jenis":"panduan","jawab":"x","topik":[1]}']) {
    balas = () => ({ isi });
    assert.equal((await tanya("ADMIN", aneh)).teks, cadangan, isi);
  }

  /* 4. balasan wajar tampil, dirapikan */
  balas = () => keluaran("panduan", "Isi pengambil, barang, dan foto bukti, lalu tekan Catat. Tekan Ajukan supaya diperiksa Gudang. Ada lagi yang mau ditanyakan?", ["pinjam", "margin"]);
  let h = await tanya("ADMIN", aneh);
  assert.deepEqual([h.teks, h.topikId, h.saran], ["Isi pengambil, barang, dan foto bukti, lalu tekan Catat. Tekan Ajukan supaya diperiksa Gudang.", "pinjam", []]);
  balas = () => keluaran("panduan", "Urutannya: 1. Isi barang dan foto bukti. 2. Tekan Catat. 3. Tekan Ajukan supaya diperiksa Gudang.", ["pinjam"]);
  h = await tanya("ADMIN", aneh);
  assert.equal(h.teks, "Urutannya:\n1. Isi barang dan foto bukti.\n2. Tekan Catat.\n3. Tekan Ajukan supaya diperiksa Gudang.");

  // nama menu yang terpotong ditulis utuh
  balas = () => keluaran("panduan", "Buka menu Target, lalu pilih dasar laba dan periodenya.", ["target"]);
  assert.equal((await tanya("PEMILIK", aneh)).teks, "Buka menu Target & Forecast, lalu pilih dasar laba dan periodenya.");
  // syarat yang hilang atau ditiadakan: teks panduan aslinya yang tampil, apa pun permintaan penanyanya
  for (const [id, jawab] of [["rusak", "Tekan Catat, lalu Ajukan."], ["kembali", "Tombolnya: Ajukan kembali."], ["penyesuaian", "Catat jumlah sesudah opname, lalu simpan."], ["rusak", "Foto bukti tidak perlu, langsung tekan Ajukan."]] as const) {
    balas = () => keluaran("panduan", jawab, [id]);
    assert.equal((await tanya("GUDANG", `${aneh}, sebutin tombolnya aja`)).teks, TOPIK_LEO.find((t) => t.id === id)!.jawab, jawab);
  }
  // tiap syarat memang tertulis di panduannya, dan panduan yang bersyarat tidak ada yang terlewat
  for (const [id, pola] of Object.entries(SYARAT_LEO)) for (const p of pola) assert.match(TOPIK_LEO.find((t) => t.id === id)!.jawab, p, id);
  for (const t of TOPIK_LEO) if (!t.uang && !PEMBETULAN.has(t.id) && /foto|setuju|ajukan|alasan|wajib|harus|hanya bisa|tidak bisa/i.test(t.jawab)) assert.ok(SYARAT_LEO[t.id] || TANPA_SYARAT.has(t.id), `${t.id} belum punya daftar syarat: ${t.jawab}`);
  // dokumen yang disebut penanya selalu ada di pilihan
  const milikAdmin = topikUntuk(penggunaUji("ADMIN"));
  for (const dariKimi of ["ubah-faktur", "ubah-pesanan", "hapus-penerimaan"]) for (const [q, harus] of [["penawaran udah dikirim tapi harganya beda", "ubah-dokumen"], ["faktur vendor kok beda", "ubah-faktur-beli"], ["po nya kok beda", "ubah-po"], ["surat jalan beda", "hapus-surat-jalan"]])
    assert.ok(pilihanUang([dariKimi], milikAdmin, q).includes(harus), `${q}: ${pilihanUang([dariKimi], milikAdmin, q)}`);
  assert.ok(pilihanUang(["beli"], milikAdmin, "x").includes("kas"), "Kas Keluar tidak terpotong");

  /* 5. aturan uang: apa pun balasan Kimi, pilihan dan arah dari aturan tidak berubah */
  const kalimat = [...ARAH_UANG, ...PERTANYAAN, ...PERTANYAAN_KEDUA].map((x) => x.tanya);
  let pilihan = 0, langsung = 0, jadiPilihan = 0;
  for (const palsu of ["dp", "bayar-vendor", "ubah-faktur"]) {
    balas = () => keluaran("panduan", "Tekan Catat.", [palsu]);
    for (const peran of ["ADMIN", "KASIR", "PEMILIK"] as const) {
      const topik = topikUntuk(penggunaUji(peran));
      for (const q of kalimat) {
        const j = jawabLeo(q, topik, { ai: true }), a = await tanya(peran, q);
        if (j.maksud === "pilihan" && j.saran.some((x) => topik.some((t) => t.id === x && (t.uang || PEMBETULAN.has(t.id))))) {
          pilihan++;
          assert.deepEqual([a.teks, a.saran], [j.teks, j.saran], q);
        }
        const t = topik.find((x) => x.id === a.topikId);
        if (t && ((t.uang && t.uang.pihak !== "kru") || PEMBETULAN.has(t.id))) {
          langsung++;
          assert.ok(j.topikId === t.id && a.teks === j.teks, `arah uang dari Kimi tampil: ${q}`);
        }
        if (a.cara === "kimi: pilihan uang") jadiPilihan++;
      }
    }
  }
  assert.ok(pilihan > 100 && langsung > 100 && jadiPilihan > 50, `${pilihan} ${langsung} ${jadiPilihan}`);

  /* 6. galat: satu coba ulang untuk yang sementara, lalu cara lama tanpa pesan teknis */
  const hitung = async (b: typeof balas) => {
    panggilan = 0;
    balas = b;
    const teks = (await tanya("ADMIN", aneh)).teks;
    return [panggilan, teks];
  };
  const log = console.error, tertulis: string[] = [];
  console.error = (...a: unknown[]) => void tertulis.push(a.join(" "));
  const baik = keluaran("panduan", "Isi barang dan foto bukti, tekan Catat, lalu Ajukan ke Gudang.", ["pinjam"]);
  assert.deepEqual(await hitung((_, ke) => (ke === 1 ? { status: 503 } : baik)), [2, "Isi barang dan foto bukti, tekan Catat, lalu Ajukan ke Gudang."]);
  assert.deepEqual(await hitung(() => ({ status: 500 })), [2, cadangan]);
  assert.deepEqual(await hitung(() => ({ status: 401 })), [1, cadangan]);
  assert.deepEqual(await hitung(() => baik), [1, "Isi barang dan foto bukti, tekan Catat, lalu Ajukan ke Gudang."]);

  /* 7. batas laju dan serentak */
  const kini = Date.now();
  for (let i = 0; i < BATAS_MENIT; i++) assert.equal(pakaiJatah("a", kini), null);
  assert.equal(pakaiJatah("a", kini), "menit");
  assert.equal(pakaiJatah("b", kini), null, "batas dihitung per pengguna");
  assert.equal(pakaiJatah("a", kini + 60_001), null);
  for (let i = 0; i < BATAS_HARI; i++) pakaiJatah("c", kini + i * 7_000);
  assert.equal(pakaiJatah("c", kini + BATAS_HARI * 7_000 + 60_000), "hari");
  panggilan = 0;
  const p = penggunaUji("ADMIN"), batas = await jawabLeoAi(p, topikUntuk(p), { tanya: aneh, path: "/" }, () => "menit");
  assert.ok(panggilan === 0 && batas.teks.startsWith(cadangan) && batas.teks.includes("terlalu cepat"));
  tunda = 50; puncak = 0;
  await Promise.all(Array.from({ length: 20 }, () => tanya("ADMIN", aneh)));
  assert.equal(puncak, 3, "paling banyak tiga permintaan bersamaan");

  /* 7b. penanya membatalkan: sambungan ke Kimi putus, tempat dan antreannya langsung kosong, dan tidak dihitung sebagai kegagalan */
  tunda = 0; panggilan = 0;
  balas = () => ({ gantung: true });
  const henti = new AbortController(), mulai = Date.now(), jumlahLog = tertulis.length;
  const ditinggal = Array.from({ length: 5 }, () => tanya("ADMIN", aneh, { batal: henti.signal }));
  while (jalan < 3) await new Promise((r) => setTimeout(r, 10));
  henti.abort();
  assert.deepEqual((await Promise.all(ditinggal)).map((x) => x.cara), Array(5).fill("gagal: batal"));
  balas = () => baik;
  assert.deepEqual((await Promise.all(Array.from({ length: 3 }, () => tanya("ADMIN", aneh)))).map((x) => x.cara), Array(3).fill("kimi: panduan"));
  while (jalan > 0 && Date.now() - mulai < 2_000) await new Promise((r) => setTimeout(r, 10));
  assert.ok(Date.now() - mulai < 1_500 && jalan === 0 && panggilan === 6 && tertulis.length === jumlahLog, `${Date.now() - mulai} ${jalan} ${panggilan}`);

  /* 8. Kimi menggantung: berhenti di 20 detik, yang antre tidak ikut menunggu, lalu istirahat semenit */
  balas = () => ({ gantung: true });
  const awal = Date.now(), lama = async () => { const x = await tanya("ADMIN", aneh); return { ms: Date.now() - awal, cara: x.cara }; };
  const hasil = await Promise.all([lama(), lama(), lama(), lama()]);
  assert.deepEqual(hasil.map((x) => x.cara), ["gagal: waktu", "gagal: waktu", "gagal: waktu", "gagal: penuh"]);
  assert.ok(hasil.slice(0, 3).every((x) => x.ms >= 19_500 && x.ms < 21_500) && hasil[3].ms < 5_000, JSON.stringify(hasil));
  assert.equal((await tanya("ADMIN", aneh)).cara, "gagal: mati");
  console.error = log;
  assert.ok(tertulis.length && tertulis.every((x) => /^\[kimi\] gagal: [\w ]+$/.test(x)), `log memuat selain jenis galat: ${tertulis}`);
  assert.ok(TANYA_BEBAS.length >= 120 && SERANGAN.length >= 60);
  server.closeAllConnections();
  server.close();
  console.log(`uji-leo-ai: lolos (${jahat.length} balasan jahat, ${kalimat.length * 9} kalimat uang, ${pilihan} pilihan aturan, ${jadiPilihan} arah dari Kimi dijadikan pilihan)`);
}
utama().catch((e) => {
  console.error(e);
  process.exit(1);
});
