import "dotenv/config";
process.env.UJI_TANPA_SESI = "1";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { db } from "../src/lib/db";
import { buatDataInduk, hapusDataInduk, ubahDataInduk } from "../src/lib/aksi/dataInduk";
import { kunciNamaPemasok } from "../src/lib/namaPemasok";
import { DAFTAR_PERAN, hakDataInduk, hitungHak, type PenggunaSesi } from "../src/lib/hakAkses";
import { PILIH_PEMASOK, muatDaftarPemasok, tandaPemasok } from "../src/lib/pemasok";
import { formulir, harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";
import { AWALAN, NET_RAHASIA, bersihkanPemasokUji, isiPemasokUji } from "./data-uji-pemasok";

/*
 * Tambah, ubah, dan hapus pemasok lewat aksi server, lalu langkah --hanya di skrip/satukan-pemasok.ts, dengan data karangan:
 *  1. Tambah.  2. Ubah dan nama lain.  3. Dua orang bersamaan.  4. Hapus.  5. Hak tiap peran.  6. Daftar dikurangi dan dibatalkan.
 */
const folder = mkdtempSync(join(tmpdir(), "uji-kelola-pemasok-"));
const skrip = (nama: string, ...a: string[]) => {
  const h = spawnSync("npx", ["tsx", `skrip/${nama}.ts`, ...a, "--produksi"], { encoding: "utf8", env: process.env });
  return { kode: h.status, teks: h.stdout + h.stderr };
};
const berkas = (nama: string, isi: unknown) => { const f = join(folder, nama); writeFileSync(f, JSON.stringify(isi)); return f; };
const muat = (id: string) => db.pemasok.findUniqueOrThrow({ where: { id }, select: PILIH_PEMASOK });
/** Isian seperti yang dikirim halaman, dari data `p` yang sedang dilihat. */
function isian(p: Awaited<ReturnType<typeof muat>>, ganti: Record<string, string> = {}, alias = p.alias.map((a) => a.nama)) {
  const f = formulir({ kode: p.kode, nama: p.nama, usaha: p.usaha ?? "", kontak: p.kontak ?? "", bidang: p.bidang ?? "", telepon: p.telepon ?? "", alamat: p.alamat ?? "", mataUangId: p.mataUangId ?? "", tanda: tandaPemasok(p), ...ganti });
  for (const a of alias) f.append("namaLain", a);
  return f;
}
const baru = (nama: string, alias: string[] = [], lain: Record<string, string> = {}) => { const f = formulir({ nama, ...lain }); for (const a of alias) f.append("namaLain", a); return f; };
const isianHapus = async (id: string, jumlah?: number) => formulir({ tanda: tandaPemasok(await muat(id)), jumlahBarang: String(jumlah ?? (await db.barangPemasok.count({ where: { pemasokId: id } }))) });
const potret = async () => JSON.stringify([
  await db.pemasok.findMany({ orderBy: { id: "asc" } }), await db.aliasPemasok.findMany({ orderBy: { id: "asc" } }), await db.barangPemasok.findMany({ orderBy: { id: "asc" } }),
  await db.pesananWaPemasok.findMany({ orderBy: { id: "asc" } }), await db.barisAnggaranProyek.findMany({ orderBy: { id: "asc" } }), await db.penyatuanPemasok.findMany(),
]);

async function main() {
  await bersihkanPemasokUji();
  try {
    const u = await isiPemasokUji();
    const log = async (aksi: string) => db.logAktivitas.findMany({ where: { modul: "pemasok", aksi, keterangan: { contains: AWALAN } } });

    console.log("=== 1. Tambah ===");
    const kodeMaks = Math.max(0, ...(await db.pemasok.findMany()).map((p) => Number(/^VND-(\d+)$/.exec(p.kode)?.[1] ?? 0)));
    await db.penyatuanPemasok.create({ data: { isi: [{ targetId: "x", sesudah: "{}", aliasKunci: [], catatan: AWALAN, sumber: [`{"kode": "VND-${kodeMaks + 5}"}`] }] } });
    await sebagai("admin", () => jalankan("tambah tanpa kode", () => buatDataInduk("pemasok", baru(`${AWALAN}  Baru `, [`${AWALAN} Lama`, `${AWALAN} lama`, " ", `${AWALAN} BARU`], { usaha: "Usahaujsp", kontak: "Kontakujsp", bidang: "tenda", telepon: "0812", alamat: "Jalan" }))));
    const b = await db.pemasok.findFirstOrThrow({ where: { nama: `${AWALAN} Baru` }, include: { alias: true } });
    pastikan(b.kode === `VND-${String(kodeMaks + 6).padStart(4, "0")}`, "kode otomatis melewati kode yang tersimpan di catatan penyatuan");
    pastikan(b.usaha === "Usahaujsp" && b.kontak === "Kontakujsp" && b.bidang === "tenda" && b.telepon === "0812" && b.alamat === "Jalan" && b.alias.length === 1, "semua isian tersimpan, nama lain kembar dan kosong dibuang");
    const pemilik: PenggunaSesi = { id: (await db.pengguna.findFirstOrThrow({ where: { peran: "PEMILIK" } })).id, nama: "x", namaPengguna: "x", email: null, nomorTelepon: null, peran: "PEMILIK", hak: hitungHak("PEMILIK") };
    pastikan((await muatDaftarPemasok(db, pemilik, "usahaujsp")).map((p) => p.id).join() === b.id && (await muatDaftarPemasok(db, pemilik, "kontakujsp")).map((p) => p.id).join() === b.id, "usaha dan nama kontak bisa dicari");
    for (const [label, f, pesan] of [
      ["tanpa nama", baru("  "), "Nama wajib diisi"], ["nama utama pemasok lain", baru(`${AWALAN} DELTA`), `${AWALAN}-4`], ["nama lain pemasok lain", baru(`${AWALAN} LAMA`), b.kode],
      ["nama lain = nama utama pemasok lain", baru(`${AWALAN} X`, [`${AWALAN} delta`]), `${AWALAN}-4`], ["nama lain = nama lain pemasok lain", baru(`${AWALAN} X`, [`${AWALAN} lama`]), b.kode],
      ["kode terpakai", baru(`${AWALAN} X`, [], { kode: b.kode.toLowerCase() }), "sudah dipakai"], ["nama terlalu panjang", baru(AWALAN.repeat(60)), "paling panjang"],
    ] as const) await sebagai("admin", () => harusDitolak(label, () => buatDataInduk("pemasok", f), pesan));

    // karakter tak terlihat, huruf lebar penuh, spasi khusus, dan aksen terurai tidak membuat pemasok kedua
    for (const nama of [`${AWALAN} De\u200Blta`, `\uFEFF${AWALAN}\u00A0Delta\u200D`, `${AWALAN} De\u00ADlta`, `${AWALAN} \uFF24elta`, `\u202A${AWALAN} Delta\u202C`]) await sebagai("admin", () => harusDitolak(`nama tersamar ${JSON.stringify(nama).replace(/[^ -~]/g, "?")}`, () => buatDataInduk("pemasok", baru(nama)), `${AWALAN}-4`));
    await sebagai("admin", () => harusDitolak("nama lain tersamar", () => buatDataInduk("pemasok", baru(`${AWALAN} X`, [`${AWALAN} de\u200Blta`])), `${AWALAN}-4`));
    await sebagai("admin", () => harusDitolak("nama hanya karakter tak terlihat", () => buatDataInduk("pemasok", baru("\u200B\u2060")), "Nama wajib diisi"));
    pastikan(kunciNamaPemasok("Cafe\u0301 A") === kunciNamaPemasok("CAF\u00C9  a") && kunciNamaPemasok(" CC+jasa  Pasang ") === "cc+jasa pasang", "aksen terurai disamakan, nama biasa tidak berubah");
    const kunciLama = (n: string) => n.trim().replace(/\s+/g, " ").toLowerCase();
    const nama = [...(await db.pemasok.findMany()).map((p) => p.nama), ...(await db.aliasPemasok.findMany()).map((a) => a.nama)];
    pastikan(nama.every((n) => kunciNamaPemasok(n) === kunciLama(n)) && (await db.aliasPemasok.findMany()).every((a) => kunciNamaPemasok(a.nama) === a.kunci), `kunci ${nama.length} nama yang sudah tersimpan tidak berubah`);

    console.log("=== 2. Ubah ===");
    await sebagai("admin", async () => jalankan("ganti nama", async () => ubahDataInduk("pemasok", b.id, isian(await muat(b.id), { nama: `${AWALAN} Ganti` }))));
    pastikan((await muat(b.id)).alias.map((a) => a.nama).join("|") === `${AWALAN} Baru|${AWALAN} Lama`, "nama utama lama menjadi nama lain");
    await sebagai("admin", () => harusDitolak("nama lama belum dilepas", () => buatDataInduk("pemasok", baru(`${AWALAN} baru`)), b.kode));
    await sebagai("admin", async () => jalankan("lepas nama lain", async () => ubahDataInduk("pemasok", b.id, isian(await muat(b.id), {}, [`${AWALAN} Lama`]))));
    await sebagai("admin", () => jalankan("nama yang dilepas bisa dipakai lagi", () => buatDataInduk("pemasok", baru(`${AWALAN} baru`))));
    const n = await log("UBAH");
    await sebagai("admin", async () => jalankan("simpan tanpa perubahan", async () => ubahDataInduk("pemasok", b.id, isian(await muat(b.id)))));
    pastikan((await log("UBAH")).length === n.length && n.some((l) => l.keterangan!.includes(`Nama lain dilepas: ${AWALAN} Baru`)), "simpan tanpa perubahan tidak menambah log, pelepasan tercatat");

    console.log("=== 3. Dua orang bersamaan ===");
    const dilihat = await muat(b.id);
    await sebagai("admin", () => jalankan("simpanan pertama", () => ubahDataInduk("pemasok", b.id, isian(dilihat, { bidang: "pertama" }))));
    await sebagai("owner", () => harusDitolak("simpanan kedua dari halaman lama", () => ubahDataInduk("pemasok", b.id, isian(dilihat, { bidang: "kedua" })), "sudah diubah orang lain"));
    const kini = await muat(b.id), balapan = await sebagai("admin", () => Promise.allSettled(["a", "b", "c"].map((x) => ubahDataInduk("pemasok", b.id, isian(kini, { bidang: x })))));
    pastikan(kini.bidang === "pertama" && balapan.filter((x) => x.status === "rejected" && String(x.reason).includes("sudah diubah orang lain")).length === 2, "tiga simpanan serentak: satu masuk, dua ditolak");
    await sebagai("admin", () => harusDitolak("ubah tanpa tanda halaman", async () => ubahDataInduk("pemasok", b.id, isian(await muat(b.id), { tanda: "" })), "sudah diubah orang lain"));
    await sebagai("owner", () => harusDitolak("hapus dari halaman lama", () => hapusDataInduk("pemasok", b.id, formulir({ tanda: tandaPemasok(dilihat), jumlahBarang: "0" })), "sudah diubah orang lain"));

    console.log("=== 4. Hapus ===");
    await sebagai("owner", () => harusDitolak("dipakai faktur dan pembayaran", async () => hapusDataInduk("pemasok", u.panel, await isianHapus(u.panel)), "1 faktur pembelian, 1 pembayaran pembelian"));
    await sebagai("owner", () => harusDitolak("dipakai pesanan", async () => hapusDataInduk("pemasok", u.trans, await isianHapus(u.trans)), "1 pesanan pembelian"));
    await sebagai("owner", () => harusDitolak("jumlah barang berbeda dari dialog", async () => hapusDataInduk("pemasok", u.delta, await isianHapus(u.delta, 1)), "sudah diubah orang lain"));
    await db.pesananWaPemasok.updateMany({ where: { chat: `${AWALAN}h0` }, data: { pemasokId: u.delta } });
    const anggaran = JSON.stringify(await db.barisAnggaranProyek.findMany({ orderBy: { id: "asc" } }));
    await sebagai("owner", () => jalankan("hapus pemasok berbarang", async () => hapusDataInduk("pemasok", u.delta, await isianHapus(u.delta))));
    const wa = await db.pesananWaPemasok.findFirstOrThrow({ where: { chat: `${AWALAN}h0` } });
    pastikan((await db.barangPemasok.count({ where: { pemasokId: u.delta } })) === 0 && wa.pemasokId === null && wa.barang === "pesananrahasiaujsp" && JSON.stringify(await db.barisAnggaranProyek.findMany({ orderBy: { id: "asc" } })) === anggaran, "barang ikut terhapus, pesanan WhatsApp dan anggaran tetap ada");
    await sebagai("owner", () => harusDitolak("hapus dua kali", () => hapusDataInduk("pemasok", u.delta, formulir({})), "sudah dihapus orang lain"));
    const semuaLog = JSON.stringify([await log("BUAT"), await log("UBAH"), await log("HAPUS")]);
    pastikan((await log("BUAT")).length === 2 && (await log("HAPUS")).length === 1 && semuaLog.includes("bersama 2 barang") && !NET_RAHASIA.some((x) => semuaLog.includes(x)) && !semuaLog.includes("pesananrahasia"), "tambah, ubah, dan hapus tercatat tanpa NET dan tanpa isi pesanan");

    console.log("=== 5. Hak ===");
    const target = await muat(b.id);
    for (const peran of DAFTAR_PERAN) {
      if (hitungHak(peran).includes(hakDataInduk("pemasok").tulis)) continue;
      const p = (await db.pengguna.findFirst({ where: { peran, aktif: true }, select: { namaPengguna: true } }))
        ?? (await db.pengguna.create({ data: { nama: `${AWALAN} ${peran}`, namaPengguna: `ujsp-${peran.toLowerCase()}`, kataSandiHash: "-", peran } }));
      await sebagai(p.namaPengguna, async () => {
        await harusDitolak(`${peran} menambah`, () => buatDataInduk("pemasok", baru(`${AWALAN} Peran`)), "hak");
        await harusDitolak(`${peran} mengubah`, () => ubahDataInduk("pemasok", b.id, isian(target, { nama: `${AWALAN} Peran` })), "hak");
        await harusDitolak(`${peran} menghapus`, async () => hapusDataInduk("pemasok", b.id, await isianHapus(b.id)), "hak");
      });
    }
    pastikan(JSON.stringify(await muat(b.id)) === JSON.stringify(target) && (await db.pemasok.count({ where: { nama: `${AWALAN} Peran` } })) === 0, "tidak ada yang tertulis oleh peran tanpa hak");

    console.log("=== 6. Daftar dikurangi ===");
    await bersihkanPemasokUji();
    // hanya pemasok dari impor (id berawalan cimprab) yang boleh dikeluarkan; pemasok seed di basis data uji harus tetap
    const imp = (k: string, nama: string, lain = {}) => db.pemasok.create({ data: { id: `cimprabujsp${k}`, kode: `${AWALAN}-I${k}`, nama: `${AWALAN} ${nama}`, ...lain } });
    const pilih = await imp("1", "Pilihan", { bidang: "lama" }), keluar = await imp("2", "Keluar"), berdok = await imp("3", "Berdokumen"), lengkap = await imp("4", "Lengkap", { telepon: "08" }), berkontak = await imp("5", "Berkontak", { kontak: "x" });
    await db.aliasPemasok.create({ data: { pemasokId: keluar.id, nama: `${AWALAN} Kluar`, kunci: `${AWALAN.toLowerCase()} kluar` } });
    await db.barangPemasok.create({ data: { pemasokId: keluar.id, nama: "Barang ujsp", kategori: "Produksi", net: 717171, netSatuan: "717171.50", jumlah: 1, namaAcara: "x", kunciSumber: `${AWALAN}|k` } });
    await db.pesananWaPemasok.create({ data: { periode: "UJSP-0", chat: `${AWALAN}h0`, urutan: 1, vendor: keluar.nama, diSheet: true, pemasokId: keluar.id, barang: "pesananrahasiaujsp" } });
    await db.pesananPembelian.create({ data: { nomor: `${AWALAN}-PO`, pemasokId: berdok.id } });
    const lainnya = (await db.pemasok.findMany({ where: { id: { startsWith: "cimprab" }, NOT: { kode: { startsWith: AWALAN } } } })).map((p) => ({ kode: p.kode, nama: p.nama, usaha: p.usaha, bidang: p.bidang, kontak: p.kontak }));
    const arg = (lain: object = {}) => `--hanya=${berkas("hanya.json", [...lainnya, { kode: pilih.kode, nama: pilih.nama, usaha: "Asal", bidang: "baru", kontak: "Orang", namaLain: [], ...lain }])}`;
    const awal = await potret();
    const tahan = skrip("satukan-pemasok", arg({ namaLain: [keluar.nama] }), "--terapkan");
    pastikan(tahan.kode === 1 && tahan.teks.includes("Jalankan penyatuan") && (await potret()) === awal, "ditolak bila nama yang harus dilebur masih berdiri sendiri");
    const rencana = skrip("satukan-pemasok", arg());
    pastikan(rencana.kode === 0 && (await potret()) === awal && /TETAP .*Berdokumen.*dipakai 1 PesananPembelian/.test(rencana.teks) && /TETAP .*Lengkap.*dilengkapi pengguna/.test(rencana.teks) && rencana.teks.includes("1 pemasok dikeluarkan bersama 1 barang"), "rencana tidak menulis dan menyebut yang tetap beserta alasannya");
    pastikan(skrip("satukan-pemasok", arg(), "--terapkan").kode === 0, "terapkan");
    const p1 = await db.pemasok.findUniqueOrThrow({ where: { id: pilih.id } });
    pastikan(p1.usaha === "Asal" && p1.kontak === "Orang" && p1.bidang === "baru" && !(await db.pemasok.findUnique({ where: { id: keluar.id } })) && (await db.pemasok.count({ where: { id: { in: [berdok.id, lengkap.id, berkontak.id] } } })) === 3, "usaha dan bidang terisi, hanya yang boleh keluar yang keluar");
    const sesudah = await potret();
    pastikan(skrip("satukan-pemasok", arg(), "--terapkan").kode === 0 && (await potret()) === sesudah, "jalan kedua tidak mengubah apa pun");
    const acuan = berkas("barang.json", [{ vendor: keluar.nama, barang: "Barang ujsp", kategori: "Produksi", satuan: null, jumlah: 1, netSatuan: 717171, net: 717171, proyek: "x", kunciSumber: `${AWALAN}|k`, bersamaVendorLain: false, tertulisDiRab: null }]);
    const impor = skrip("impor-acuan-event", `--barang=${acuan}`, "--perlu-dicek=", "--terapkan");
    pastikan((await potret()) === sesudah && impor.teks.includes(keluar.nama), `impor barang ulang tidak menghidupkan pemasok yang keluar (${impor.teks.match(/LEWAT.*/)?.[0] ?? impor.teks.slice(-160)})`);
    const logKeluar = JSON.stringify(await db.logAktivitas.findMany({ where: { aksi: "KELUARKAN" } }));
    pastikan(![rencana.teks, logKeluar].some((t) => /717[.,]?171|pesananrahasia/.test(t)), "keluaran dan log tanpa NET dan isi pesanan");
    await db.pemasok.update({ where: { id: pilih.id }, data: { bidang: "ubahan orang" } });
    await db.pemasok.create({ data: { kode: `${AWALAN}-9`, nama: `${AWALAN} KLUAR` } });
    const halang = skrip("satukan-pemasok", "--batal");
    pastikan(/TERHALANG UJSP-I1: sudah diubah/.test(halang.teks) && /TERHALANG UJSP-I2 .*sudah dipakai UJSP-9/.test(halang.teks), "rencana batal menyebut penghalangnya");
    pastikan(skrip("satukan-pemasok", arg(), "--terapkan").kode === 0 && (await db.pemasok.findUniqueOrThrow({ where: { id: pilih.id } })).bidang === "ubahan orang", "ubahan orang tidak ditimpa jalan ulang, pemasok buatan pengguna tetap");
    await db.pemasok.delete({ where: { kode: `${AWALAN}-9` } });
    pastikan(skrip("satukan-pemasok", "--batal", "--terapkan").kode === 0 && (await db.barangPemasok.count({ where: { pemasokId: keluar.id } })) === 1 && (await db.pemasok.findUniqueOrThrow({ where: { id: pilih.id } })).bidang === "ubahan orang", "batal mengembalikan yang keluar dan membiarkan ubahan orang");
    await db.pemasok.update({ where: { id: pilih.id }, data: { bidang: "baru" } });
    pastikan(skrip("satukan-pemasok", "--batal", "--terapkan").kode === 0 && (await potret()) === awal, "batal mengembalikan pemasok, nama lain, barang, dan tautan pesanan persis");
    console.log("\n=== DONE, kelola pemasok lolos ===");
  } finally {
    await db.pengguna.deleteMany({ where: { namaPengguna: { startsWith: "ujsp-" } } });
    await db.logAktivitas.deleteMany({ where: { aksi: { in: ["KELUARKAN", "BATAL_KELUARKAN"] } } });
    await bersihkanPemasokUji();
    rmSync(folder, { recursive: true, force: true });
  }
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; }).finally(() => db.$disconnect());
