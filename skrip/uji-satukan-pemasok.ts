import "dotenv/config";
process.env.UJI_TANPA_SESI = "1";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { db } from "../src/lib/db";
import { buatDataInduk, ubahDataInduk } from "../src/lib/aksi/dataInduk";
import { DAFTAR_PERAN, hitungHak, type PenggunaSesi } from "../src/lib/hakAkses";
import { menuTerlihat } from "../src/lib/menu";
import { gabungBarisKembar, kunciNamaPemasok, teksJumlahAcara } from "../src/lib/namaPemasok";
import { muatBarangPemasok } from "../src/lib/barangPemasok";
import { PILIH_PEMASOK, muatDaftarPemasok, tandaPemasok } from "../src/lib/pemasok";
import { formulir, harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";
import { AWALAN, NET_RAHASIA, bersihkanPemasokUji, isiPemasokUji } from "./data-uji-pemasok";

/*
 * Penyatuan pemasok (skrip/satukan-pemasok.ts) dan pesanan WhatsApp (skrip/impor-pesanan-wa.ts) dengan data karangan:
 *  1. Fungsi murni.  2. Terapkan: rujukan dari semua tabel pindah, barang kembar digabung.  3. Pencarian dan nama kembar baru.
 *  4. Batal persis, dan ditolak bila data sudah berubah.  5. Berkas salah ditolak utuh.  6. Impor pesanan berulang.  7. Hak.
 */
const folder = mkdtempSync(join(tmpdir(), "uji-pemasok-"));
// --produksi: basis data uji lokal belum tentu ditandai replika, dan yang disentuh hanya nama berawalan UJSP
const skrip = (nama: string, ...a: string[]) => {
  const h = spawnSync("npx", ["tsx", `skrip/${nama}.ts`, ...a, "--produksi"], { encoding: "utf8", env: process.env });
  return { kode: h.status, teks: h.stdout + h.stderr };
};
const daftar = (vendor: unknown[]) => { const f = join(folder, "daftar.json"); writeFileSync(f, JSON.stringify({ tahunAcara: 2026, vendor })); return `--daftar=${f}`; };
const DAFTAR = [{ nama: `${AWALAN} Omega`, bidang: "layarujsp, lampu", jumlahAcara: 5, gabung: [`${AWALAN} Omega`, `${AWALAN} OMEGA + Trans`, `${AWALAN} Panel  Omega`], alias: [`${AWALAN} Omegga`] }];

/** Semua baris yang tersentuh, untuk membandingkan sebelum dan sesudah batal. */
const potret = async () => JSON.stringify([
  await db.pemasok.findMany({ orderBy: { id: "asc" } }), await db.barangPemasok.findMany({ orderBy: { id: "asc" } }), await db.aliasPemasok.findMany({ orderBy: { id: "asc" } }),
  await db.pesananPembelian.findMany({ orderBy: { id: "asc" } }), await db.fakturPembelian.findMany({ orderBy: { id: "asc" } }), await db.pembayaranPembelian.findMany({ orderBy: { id: "asc" } }),
  await db.pesananWaPemasok.findMany({ orderBy: { id: "asc" } }), await db.barisAnggaranProyek.findMany({ orderBy: { id: "asc" } }), await db.penyatuanPemasok.findMany(),
]);

async function main() {
  await bersihkanPemasokUji();
  try {
    console.log("=== 1. Fungsi murni ===");
    pastikan(kunciNamaPemasok("  AB   Contoh ") === "ab contoh", "kunci nama: huruf kecil, spasi dirapikan");
    const g = gabungBarisKembar([{ pemasokId: "a", kunciSumber: "1", bersama: false }, { pemasokId: "a", kunciSumber: "1", bersama: true }, { pemasokId: "a", kunciSumber: "2", bersama: false }, { pemasokId: "a", kunciSumber: "2", bersama: true }, { pemasokId: "b", kunciSumber: "2", bersama: true }, { pemasokId: "b", kunciSumber: "3", bersama: true }]);
    pastikan(g.length === 4 && !g[0].bersama && g[1].bersama && g[2].bersama && g[3].bersama, "baris kembar jadi satu, tanda bersama hilang hanya bila tidak ada pemasok lain");

    const acara = (jumlahAcara: number | null, barang: number) => teksJumlahAcara({ jumlahAcara, tahunAcara: 2026 }, barang);
    pastikan(acara(0, 1) === null && acara(null, 0) === null && acara(0, 0) === "0 acara di 2026" && acara(3, 9) === "3 acara di 2026", "0 acara pada pemasok yang punya barang dianggap belum diketahui");

    console.log("=== 2. Terapkan ===");
    const u = await isiPemasokUji();
    const awal = await potret();
    const rencana = skrip("satukan-pemasok", daftar(DAFTAR));
    pastikan(rencana.kode === 0 && (await potret()) === awal, "mode rencana tidak menulis");
    const terap = skrip("satukan-pemasok", daftar(DAFTAR), "--terapkan");
    pastikan(terap.kode === 0, `terapkan: ${terap.teks.match(/Jumlah: .*/)?.[0] ?? terap.teks}`);
    const sisa = await db.pemasok.findMany({ where: { kode: { startsWith: AWALAN } }, include: { alias: { orderBy: { nama: "asc" } }, barang: true, pesanan: true, faktur: true, pembayaran: true, pesananWa: true }, orderBy: { kode: "asc" } });
    const omega = sisa.find((p) => p.id === u.omega)!;
    pastikan(sisa.length === 2 && omega.nama === `${AWALAN} Omega` && omega.bidang === "layarujsp, lampu" && omega.jumlahAcara === 5 && omega.tahunAcara === 2026 && omega.telepon === "0811", "tiga nama jadi satu, bidang dan jumlah acara terisi, telepon dari nama kembar ikut");
    pastikan(omega.pesanan.length === 1 && omega.faktur.length === 1 && omega.pembayaran.length === 1 && omega.pesananWa.length === 1, "pesanan, faktur, pembayaran, dan pesanan WhatsApp ikut pindah");
    pastikan(omega.barang.length === 3 && omega.barang.find((b) => b.kunciSumber === `${AWALAN}|1`)!.bersama === false && omega.barang.find((b) => b.kunciSumber === `${AWALAN}|2`)!.bersama === true, "barang kembar tinggal satu, tanda bersama tetap bila ada pemasok lain");
    pastikan(omega.alias.map((a) => a.nama).sort().join("|") === ["OMEGA + Trans", "Omegga", "Panel Omega", "omega"].map((x) => `${AWALAN} ${x}`).join("|"), "nama asli tersimpan sebagai nama lain");
    const log = await db.logAktivitas.findMany({ where: { modul: "pemasok", meta: { path: ["penyatuanId"], equals: (await db.penyatuanPemasok.findFirstOrThrow({ orderBy: { dibuatPada: "desc" } })).id } } });
    pastikan(log.length === 2 && !NET_RAHASIA.some((x) => JSON.stringify(log).includes(x)), "log tercatat tanpa NET");
    const sesudah = await potret();
    pastikan(skrip("satukan-pemasok", daftar(DAFTAR), "--terapkan").kode === 0 && (await potret()) === sesudah, "jalan kedua tidak mengubah apa pun");

    console.log("=== 3. Pencarian ===");
    const pemilik: PenggunaSesi = { id: (await db.pengguna.findFirstOrThrow({ where: { peran: "PEMILIK" } })).id, nama: "x", namaPengguna: "x", email: null, nomorTelepon: null, peran: "PEMILIK", hak: hitungHak("PEMILIK") };
    const cari = async (q: string) => (await muatDaftarPemasok(db, pemilik, q)).filter((p) => p.kode.startsWith(AWALAN)).map((p) => p.nama.replace(`${AWALAN} `, "")).join();
    pastikan((await cari("panel omega")) === "Omega" && (await cari("ujsp omegga")) === "Omega", "nama lama dan ejaan lain ketemu");
    pastikan((await cari("layarujsp")) === "Omega,Delta", "bidang cocok di atas, lalu yang hanya punya barangnya");
    pastikan((await cari("megatron ujsp")) === "Omega" && (await cari("tidakadaujsp")) === "", "cari lewat barang, dan yang tidak ada kosong");
    const daftarPemilik = JSON.stringify(await muatDaftarPemasok(db, pemilik, "ujsp"));
    pastikan(!NET_RAHASIA.some((x) => daftarPemilik.includes(x)), "daftar pemasok tanpa NET untuk Pemilik sekalipun");
    pastikan((await muatBarangPemasok(db, pemilik, { pemasokId: u.omega })).some((b) => b.nama === "Baris tim ujsp"), "baris anggaran bernama lama tetap dikenali lewat nama lain");
    await sebagai("admin", () => harusDitolak("pemasok baru bernama kembar", () => buatDataInduk("pemasok", formulir({ kode: `${AWALAN}-9`, nama: `${AWALAN.toLowerCase()}  panel omega` })), "sudah tercatat sebagai nama lain"));
    await sebagai("admin", () => jalankan("pemasok baru bernama lain dibuat", () => buatDataInduk("pemasok", formulir({ kode: `${AWALAN}-9`, nama: `${AWALAN} Baru`, bidang: "tenda" }))));
    pastikan((await db.pemasok.findUniqueOrThrow({ where: { kode: `${AWALAN}-9` } })).bidang === "tenda", "bidang usaha tersimpan dari formulir");
    await db.pemasok.delete({ where: { kode: `${AWALAN}-9` } });

    console.log("=== 4. Batal ===");
    await db.pemasok.update({ where: { id: u.omega }, data: { alamat: "diubah orang" } });
    const tolak = skrip("satukan-pemasok", "--batal", "--terapkan");
    pastikan(tolak.kode === 1 && tolak.teks.includes("sudah diubah"), "batal ditolak bila pemasok sudah diubah");
    await db.pemasok.update({ where: { id: u.omega }, data: { alamat: null } });
    pastikan(skrip("satukan-pemasok", "--batal").kode === 0 && (await potret()) === sesudah, "rencana batal tidak menulis");
    pastikan(skrip("satukan-pemasok", "--batal", "--terapkan").kode === 0 && (await potret()) === awal, "batal mengembalikan semua baris persis");

    console.log("=== 4a. Batal sebagian dan dokumen baru ===");
    const dua = [...DAFTAR, { nama: `${AWALAN} Delta`, bidang: "tenda", gabung: [`${AWALAN} Delta`] }];
    skrip("satukan-pemasok", daftar(dua), "--terapkan");
    await db.pemasok.update({ where: { id: u.delta }, data: { telepon: "0877" } });
    await db.fakturPembelian.create({ data: { nomor: `${AWALAN}-FB2`, pemasokId: u.omega } });
    const sebelumRencana = await potret(), rencanaBatal = skrip("satukan-pemasok", "--batal");
    pastikan(rencanaBatal.kode === 0 && /TERHALANG UJSP-4 .*sudah diubah sesudah penyatuan \(telepon\)/.test(rencanaBatal.teks) && (await potret()) === sebelumRencana, "rencana batal menyebut pemasok yang terhalang dan alasannya");
    pastikan(/PERINGATAN UJSP-2 .*1 FakturPembelian baru \(UJSP-FB2\).*OMEGA \+ Trans/.test(rencanaBatal.teks) && !rencanaBatal.teks.includes("PesananPembelian baru"), "rencana batal memperingatkan faktur baru saja, bukan dokumen lama");
    const sebagian = skrip("satukan-pemasok", "--batal", "--terapkan"), delta = await db.pemasok.findUniqueOrThrow({ where: { id: u.delta } });
    pastikan(sebagian.kode === 0 && (await db.pemasok.count({ where: { kode: { startsWith: AWALAN } } })) === 4 && delta.telepon === "0877" && delta.bidang === "tenda", "yang lain dikembalikan, ubahan orang tidak ditimpa");
    await db.fakturPembelian.delete({ where: { nomor: `${AWALAN}-FB2` } });
    await db.pemasok.update({ where: { id: u.delta }, data: { telepon: null } });
    pastikan(skrip("satukan-pemasok", "--batal", "--terapkan").kode === 0 && (await potret()) === awal, "sisanya bisa dibatalkan sesudah penghalangnya hilang, isinya kembali persis");
    skrip("satukan-pemasok", daftar(DAFTAR), "--terapkan");
    const pemakaiKode = await db.pemasok.create({ data: { kode: `${AWALAN}-3`, nama: `${AWALAN} Pemakai Kode` } }), kodeTerpakai = skrip("satukan-pemasok", "--batal", "--terapkan");
    pastikan(kodeTerpakai.kode === 1 && kodeTerpakai.teks.includes(`kode lama ${AWALAN}-3 sudah dipakai`), "kode lama yang sudah dipakai disebut sebagai penghalang, tanpa galat mentah");
    await db.pemasok.delete({ where: { id: pemakaiKode.id } });
    skrip("satukan-pemasok", "--batal", "--terapkan");
    pastikan((await potret()) === awal, "keadaan awal kembali");

    console.log("=== 4b. Nama kembar lewat formulir dan ganti nama ===");
    const isian = (n: string, nama: string, lain: Record<string, string> = {}) => formulir({ kode: `${AWALAN}-${n}`, nama, ...lain });
    /** Isian ubah seperti yang dikirim halaman: nilai sekarang, nama lain, dan tandanya. */
    const isianUbah = async (id: string, ganti: Record<string, string>) => {
      const p = await db.pemasok.findUniqueOrThrow({ where: { id }, select: PILIH_PEMASOK });
      const f = formulir({ kode: p.kode, nama: p.nama, usaha: p.usaha ?? "", kontak: p.kontak ?? "", bidang: p.bidang ?? "", telepon: p.telepon ?? "", alamat: p.alamat ?? "", mataUangId: p.mataUangId ?? "", tanda: tandaPemasok(p), ...ganti });
      for (const a of p.alias) f.append("namaLain", a.nama);
      return f;
    };
    const namaKembar = async (nama: string) => (await db.pemasok.findMany({ where: { kode: { startsWith: AWALAN } } })).filter((p) => kunciNamaPemasok(p.nama) === kunciNamaPemasok(nama)).length;
    await sebagai("admin", () => harusDitolak("pemasok baru bernama sama dengan nama utama", () => buatDataInduk("pemasok", isian("8", `  ${AWALAN}   DELTA `)), `${AWALAN}-4`));
    await sebagai("admin", () => harusDitolak("ganti nama ke nama utama pemasok lain", async () => ubahDataInduk("pemasok", u.omega, await isianUbah(u.omega, { nama: `${AWALAN} delta` })), `${AWALAN}-4`));
    const serentak = await sebagai("admin", () => Promise.allSettled(["5", "6", "7"].map((n) => buatDataInduk("pemasok", isian(n, `${AWALAN} Serentak`)))));
    pastikan((await namaKembar(`${AWALAN} Serentak`)) === 1 && serentak.filter((x) => x.status === "rejected" && String(x.reason).includes("sudah dipakai pemasok")).length === 2, "tiga simpanan serentak bernama sama: hanya satu yang masuk");
    await db.pemasok.deleteMany({ where: { nama: `${AWALAN} Serentak` } });
    pastikan((await potret()) === awal, "yang ditolak tidak meninggalkan tulisan");

    // data lama yang terlanjur kembar tetap bisa diubah selain namanya
    const kembar = await db.pemasok.create({ data: { kode: `${AWALAN}-0`, nama: `${AWALAN} DELTA` } });
    await sebagai("admin", () => jalankan("telepon pemasok yang terlanjur kembar bisa diubah", async () => ubahDataInduk("pemasok", kembar.id, await isianUbah(kembar.id, { telepon: "0899" }))));
    await db.pemasok.delete({ where: { id: kembar.id } });

    skrip("satukan-pemasok", daftar(DAFTAR), "--terapkan");
    await sebagai("admin", () => jalankan("pemasok hasil penyatuan diganti nama", async () => ubahDataInduk("pemasok", u.omega, await isianUbah(u.omega, { nama: `${AWALAN} Omega Jaya` }))));
    pastikan((await muatBarangPemasok(db, pemilik, { pemasokId: u.omega })).length > 0 && (await cari("ujsp omega")) === "Omega Jaya", "nama utama lama tetap bisa dicari sesudah diganti");
    await sebagai("admin", () => harusDitolak("nama lama tidak bisa dibuat lagi", () => buatDataInduk("pemasok", isian("8", `${AWALAN} OMEGA`)), `${AWALAN}-2`));
    const gantiNama = await potret(), ulangGanti = skrip("satukan-pemasok", daftar(DAFTAR), "--terapkan");
    pastikan(ulangGanti.kode === 0 && (await potret()) === gantiNama, "penyatuan ulang sesudah ganti nama tidak mengubah apa pun");
    // nama kembar yang masuk lewat jalan lain (mis. impor lama): pemasok hasil penyatuan yang dipertahankan, atau vendornya dilewati
    await db.pemasok.create({ data: { kode: "UJSP-1", nama: `${AWALAN} omega` } });
    const terlewat = skrip("satukan-pemasok", daftar([...DAFTAR, { nama: `${AWALAN} Delta`, bidang: "tenda", gabung: [`${AWALAN} Delta`] }]), "--terapkan");
    pastikan(terlewat.kode === 0 && terlewat.teks.includes("PERIKSA") && (await db.pemasok.count({ where: { id: u.omega } })) === 1 && (await db.pemasok.findUniqueOrThrow({ where: { id: u.delta } })).bidang === "tenda", "vendor yang namanya meragukan dilewati dan disebut, vendor lain tetap jalan");
    await bersihkanPemasokUji();
    Object.assign(u, await isiPemasokUji());
    skrip("satukan-pemasok", daftar(DAFTAR), "--terapkan");
    await db.aliasPemasok.deleteMany({ where: { kunci: `${AWALAN.toLowerCase()} omega` } });
    await db.pemasok.create({ data: { kode: `${AWALAN}-1`, nama: `${AWALAN} OMEGA` } });
    await db.aliasPemasok.deleteMany({ where: { pemasokId: u.omega } });
    const baru = skrip("satukan-pemasok", daftar(DAFTAR), "--terapkan");
    pastikan(baru.teks.includes("PERIKSA") && (await db.pemasok.count({ where: { id: u.omega } })) === 1 && (await namaKembar(`${AWALAN} Omega`)) === 2, "pemasok yang dibuat sesudah penyatuan tidak ikut dilebur saat dijalankan ulang");
    await db.pemasok.delete({ where: { kode: `${AWALAN}-1` } });
    await db.pemasok.update({ where: { id: u.omega }, data: { nama: `${AWALAN} OMEGA`, bidang: null } });
    const sesudahLepas = await potret(), ulangLepas = skrip("satukan-pemasok", daftar(DAFTAR), "--terapkan");
    pastikan(ulangLepas.kode === 0 && (await potret()) === sesudahLepas, "nama lain yang dilepas, ejaan nama, dan bidang yang diubah orang tidak dikembalikan penyatuan ulang");
    await bersihkanPemasokUji();
    Object.assign(u, await isiPemasokUji());
    const awalBaru = await potret();

    console.log("=== 5. Berkas salah ===");
    for (const [label, vendor, potongan] of [
      ["satu nama di dua vendor", [DAFTAR[0], { nama: `${AWALAN} Lain`, gabung: [`${AWALAN} omega`] }], "dipakai dua vendor"],
      ["nama lain milik pemasok yang tidak digabung", [{ ...DAFTAR[0], alias: [`${AWALAN} Delta`] }], "masih dipakai pemasok"],
    ] as const) {
      const h = skrip("satukan-pemasok", daftar([...vendor]), "--terapkan");
      pastikan(h.kode === 1 && h.teks.includes(potongan) && (await potret()) === awalBaru, `${label} ditolak dan tidak ada yang tertulis`);
    }
    await db.pemasok.update({ where: { id: u.trans }, data: { telepon: "0822" } });
    await db.pemasok.update({ where: { id: u.omega }, data: { telepon: "0833" } });
    pastikan(skrip("satukan-pemasok", daftar(DAFTAR), "--terapkan").teks.includes("telepon berbeda"), "telepon yang bertentangan tidak dibuang diam-diam");
    pastikan(skrip("satukan-pemasok", daftar(DAFTAR), "--terapkn").teks.includes("Argumen tidak dikenal"), "argumen salah ketik ditolak");

    console.log("=== 6. Pesanan WhatsApp ===");
    const berkas = join(folder, "vendor.db"), s = new DatabaseSync(berkas);
    s.exec("CREATE TABLE pesanan (id INTEGER PRIMARY KEY, periode TEXT, chat TEXT, vendor TEXT, di_sheet INTEGER, barang TEXT, jumlah TEXT, acara TEXT, status TEXT, pesan_terakhir TEXT)");
    const tulis = (periode: string, chat: string, vendor: string, diSheet: number, barang: string) => s.prepare("INSERT INTO pesanan (periode, chat, vendor, di_sheet, barang, jumlah, acara, status, pesan_terakhir) VALUES (?,?,?,?,?,?,?,?,?)").run(periode, chat, vendor, diSheet, barang, 2, `${AWALAN} acara`, "dipesan", null);
    const wa = () => db.pesananWaPemasok.findMany({ where: { chat: { startsWith: AWALAN } }, orderBy: [{ periode: "asc" }, { chat: "asc" }, { urutan: "asc" }] });
    await db.pesananWaPemasok.deleteMany({ where: { chat: { startsWith: AWALAN } } });
    tulis("UJSP-A", `${AWALAN}h1`, `${AWALAN} Delta`, 1, "rahasiaujsp satu"); tulis("UJSP-A", `${AWALAN}h1`, `${AWALAN} Delta`, 1, "rahasiaujsp dua"); tulis("UJSP-A", `${AWALAN}h2`, `${AWALAN} Delta`, 0, "rahasiaujsp kontak"); tulis("UJSP-B", `${AWALAN}h1`, `${AWALAN} Tak Dikenal`, 1, "rahasiaujsp tiga");
    const p1 = skrip("impor-pesanan-wa", `--berkas=${berkas}`);
    pastikan(p1.kode === 0 && (await wa()).length === 0, "rencana impor tidak menulis");
    const p2 = skrip("impor-pesanan-wa", `--berkas=${berkas}`, "--terapkan"), w1 = await wa();
    pastikan(p2.kode === 0 && w1.length === 4 && w1.map((x) => (x.pemasokId === u.delta ? "tertaut" : x.pemasokId)).join() === "tertaut,tertaut,,", "4 baris masuk; nama kontak dan vendor tak dikenal tidak ditautkan");
    skrip("impor-pesanan-wa", `--berkas=${berkas}`, "--terapkan");
    pastikan(JSON.stringify(await wa()) === JSON.stringify(w1), "impor ulang tidak menulis ulang");
    s.exec(`DELETE FROM pesanan WHERE barang = 'rahasiaujsp dua'`); s.exec(`UPDATE pesanan SET barang = 'rahasiaujsp baru' WHERE barang = 'rahasiaujsp satu'`); s.exec(`DELETE FROM pesanan WHERE periode = 'UJSP-B'`);
    const p3 = skrip("impor-pesanan-wa", `--berkas=${berkas}`, "--terapkan"), w3 = await wa();
    pastikan(p3.kode === 0 && w3.map((x) => x.barang).join() === "rahasiaujsp baru,rahasiaujsp kontak,rahasiaujsp tiga" && w3[1].id === w1[2].id, "satu chat satu periode diganti utuh, periode dan chat lain dibiarkan");
    tulis("", `${AWALAN}h3`, "x", 1, "rahasiaujsp rusak");
    const p4 = skrip("impor-pesanan-wa", `--berkas=${berkas}`, "--terapkan");
    pastikan(p4.kode === 1 && JSON.stringify(await wa()) === JSON.stringify(w3), "baris tanpa periode menolak seluruh impor");
    s.close();
    const logWa = await db.logAktivitas.findMany({ where: { modul: "pesanan-wa" } });
    pastikan(logWa.length >= 2 && ![p1.teks, p2.teks, p3.teks, p4.teks, JSON.stringify(logWa)].some((t) => /rahasiaujsp|UJSP/i.test(t)), "keluaran dan log impor hanya jumlah, tanpa isi chat");

    console.log("=== 7. Hak ===");
    const punya = DAFTAR_PERAN.filter((p) => menuTerlihat({ ...pemilik, peran: p, hak: hitungHak(p) }).administrasi.some((m) => m.tautan.some((t) => t.href === "/data-induk/pemasok/pesanan-wa")));
    pastikan([...punya].sort().join() === "PEMILIK,SUPERADMIN", `menu Pesanan WhatsApp hanya untuk ${punya.join(", ")}`);
    console.log("\n=== DONE, penyatuan pemasok lolos ===");
  } finally {
    await bersihkanPemasokUji();
    rmSync(folder, { recursive: true, force: true });
  }
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; }).finally(() => db.$disconnect());
