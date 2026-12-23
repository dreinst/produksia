import "dotenv/config";
process.env.UJI_TANPA_SESI = "1";
import { createHash, randomBytes } from "node:crypto";
import { db } from "../src/lib/db";
import { ajukanRancangan, batalkanPenerapan, buatRancangan, kembalikanRancangan, revisiRancangan, setujuiRancangan, simpanTabelRancangan, terapkanRancangan } from "../src/lib/aksi/acuanEvent";
import type { DasarHarga } from "../src/lib/acuanEvent";
import { hitungResmi } from "../src/lib/persetujuanAcuan";
import { barisTabel, hitungKaki, type TabelRancangan } from "../src/lib/tabelRab";
import { jalankan, sebagai } from "./bantuan";
import { AWALAN, HARGA_RAHASIA, JENIS_UJI, KUNCI_CONTOH, bersihkanAcuanUji, formTabel, isiAcuanUji, isiContohUji, tanpaId } from "./data-uji-acuan";

/*
 * Uji respons mentah rancangan berbentuk tabel dan catatan anggaran. Butuh server hidup dengan basis data yang sama:
 *   ALAMAT=http://localhost:3000 npx tsx skrip/asap-tabel-rab.ts
 * Di tiap keadaan (tanpa grade, bergrade, diajukan, dikembalikan, disetujui, diterapkan, dibatalkan, revisi) HTML dan
 * muatan RSC halaman yang bisa dibuka Admin diperiksa: tanpa NET, harga jual lama, harga persis sebelum dibulatkan,
 * catatan pemeriksaan, tanda RAB contoh, kelengkapan NET, grade, dan margin. Pemilik dipakai sebagai pembanding supaya
 * pencarian yang tidak menemukan apa pun terbukti memang bisa menemukan.
 */
const ALAMAT = process.env.ALAMAT ?? "http://localhost:3000";
let gagal = 0;
const cek = (ok: boolean, pesan: string) => { console.log(`${ok ? "[ok]" : "[GAGAL]"} ${pesan}`); if (!ok) gagal++; };
const TEKS_RAHASIA = ["Tanda uji rahasia", "NET sel uji", "ber-NET", "Belum ada NET", "tanpa NET"];
const KATA_RAHASIA = ["margin", "Margin", "gradeKode", "marginDisetujui", "dasarHarga", "netIsi", "netSatuan", "totalNet", "median", "jualLama", "barangBerNet"];

async function main() {
  await bersihkanAcuanUji();
  const sesi: string[] = [];
  try {
    const { proyekId } = await isiAcuanUji();
    await isiContohUji();
    const token: Record<string, string> = {};
    for (const nama of ["admin", "owner", "gudang", "kasir", "kru"]) {
      const { id } = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: nama } });
      token[nama] = randomBytes(32).toString("base64url");
      sesi.push((await db.sesi.create({ data: { tokenHash: createHash("sha256").update(token[nama]).digest("hex"), penggunaId: id, kedaluwarsa: new Date(Date.now() + 3_600_000) } })).id);
    }
    const ambilTeks = async (nama: string, jalur: string, rsc: boolean) => {
      const res = await fetch(`${ALAMAT}${jalur}`, { headers: { cookie: `sesi_ac=${token[nama]}`, ...(rsc ? { RSC: "1" } : {}) }, redirect: rsc ? "follow" : "manual" });
      return { status: res.status, teks: await res.text() };
    };
    const angka = (...n: number[]) => n.flatMap((a) => [String(a), a.toLocaleString("id-ID"), a.toLocaleString("en-US")]);
    const memuat = (teks: string, daftar: string[]) => [...new Set(daftar)].filter((a) => new RegExp(`(?<![\\d.,])${a.replace(/\./g, "\\.")}(?!\\d|[.,]\\d)`).test(teks));

    await sebagai("admin", () => jalankan("rancangan tabel dibuat", () => buatRancangan(formTabel(KUNCI_CONTOH))));
    const { id } = await db.rancanganEvent.findFirstOrThrow({ where: { jenis: JENIS_UJI } });
    const ambil = () => db.rancanganEvent.findUniqueOrThrow({ where: { id } });
    const versi = async () => (await ambil()).versi;
    const jalurR = `/proyek/acuan-event/${id}`;
    const simpanPemilik = async (gradeKode: string) => {
      const x = await ambil();
      const barang = barisTabel(x.butir).map((b) => ({ kunci: b.kunci, bagian: b.bagian, nama: b.nama, ukuran: b.ukuran, qty: b.qty, satuan: b.satuan, freq: b.freq, satuanFreq: b.satuanFreq, vendor: b.vendor, kategori: b.kategori, catatan: b.catatan, netIsi: b.kunci === "rab-4" ? 636363 : b.netIsi }));
      await sebagai("owner", () => jalankan(`Pemilik memilih grade ${gradeKode}`, () => simpanTabelRancangan(id, { versi: x.versi, nama: x.nama, peserta: x.peserta, hari: x.hari, titik: x.titik, tanggalAcara: "", dasarHarga: "median", gradeKode, feePersen: 10, ppnPersen: 11, bagian: (x.tabel as unknown as TabelRancangan).bagian, barang })));
    };
    /** Harga resmi yang boleh tampil dan angka turunannya yang tidak boleh. */
    const hitung = async () => {
      const x = await ambil();
      if (!x.gradeKode) return { boleh: [] as string[], terlarang: [] as string[], grandTotal: null };
      const m = Number((await db.gradeEvent.findUniqueOrThrow({ where: { kode: x.gradeKode } })).margin);
      const h = hitungResmi(barisTabel(x.butir), x.dasarHarga as DasarHarga, m);
      const kaki = hitungKaki(h.totalHarga.toNumber(), Number(x.feePersen), Number(x.ppnPersen));
      const boleh = angka(...h.butir.flatMap((b) => [b.hargaSatuan, b.hargaJumlah]), ...Object.values(kaki));
      const f = 1 - m / 100;
      const terlarang = angka(...h.butir.flatMap((b) => [b.netSatuan * b.jumlah, b.netSatuan / f, Math.round(b.netSatuan / f), Math.round((b.netSatuan * b.jumlah) / f)]), h.totalNet.toNumber(), Math.round(h.totalNet.toNumber() / f)).filter((a) => !boleh.includes(a));
      return { boleh, terlarang, grandTotal: kaki.grandTotal, total: h.totalHarga.toNumber() };
    };
    const periksa = async (keadaan: string, ada: string[]) => {
      const h = await hitung();
      for (const jalur of [jalurR, "/proyek/acuan-event", "/persetujuan", "/notifikasi", "/pengaturan/log-aktivitas"]) for (const rsc of [false, true]) {
        const { teks, status } = await ambilTeks("admin", jalur, rsc);
        const bocor = [...HARGA_RAHASIA.filter((a) => tanpaId(teks).includes(a)), ...memuat(tanpaId(teks), h.terlarang), ...(jalur === "/pengaturan/log-aktivitas" ? [] : TEKS_RAHASIA.filter((t) => teks.includes(t))), ...(jalur === jalurR ? KATA_RAHASIA.filter((k) => teks.includes(k)) : [])];
        cek(status === 200 && bocor.length === 0, `${keadaan}: ADMIN ${jalur.replace(id, "[id]")} ${rsc ? "RSC" : "HTML"}${bocor.length ? `, BOCOR ${bocor.join(" ")}` : ""}`);
        if (jalur === jalurR && !rsc) for (const x of [...ada, ...(h.grandTotal ? [h.grandTotal.toLocaleString("id-ID")] : [])]) cek(teks.includes(x), `${keadaan}: ADMIN melihat ${x}`);
      }
      const { teks } = await ambilTeks("owner", jalurR, true);
      cek(teks.includes("616161") && teks.includes("646464") && teks.includes("NET sel uji") && teks.includes("Tanda uji rahasia"), `${keadaan}: PEMILIK menerima NET, harga jual lama, dan catatan pemeriksaan`);
      for (const nama of ["gudang", "kasir", "kru"]) {
        const { teks: t } = await ambilTeks(nama, jalurR, true);
        cek(!t.includes("Gerbang rigging uji") && !HARGA_RAHASIA.some((a) => tanpaId(t).includes(a)), `${keadaan}: ${nama} tidak menerima isi rancangan`);
      }
      return h;
    };

    await periksa("tanpa grade", ["Harga jual belum ada", "Gerbang rigging uji", "Area start uji", "Management Fee"]);
    const pemilikDaftar = await ambilTeks("owner", "/proyek/acuan-event", true);
    cek(pemilikDaftar.teks.includes("Tanda uji rahasia"), "Kartu contoh Pemilik memuat tanda sumber");
    await simpanPemilik("A");
    await periksa("bergrade", ["Belum disetujui"]);
    await sebagai("admin", () => jalankan("diajukan", async () => ajukanRancangan(id, await versi())));
    await periksa("diajukan", ["Belum disetujui", "Tarik kembali"]);
    await sebagai("owner", () => jalankan("dikembalikan", async () => kembalikanRancangan(id, await versi(), "Tambah medis")));
    await periksa("dikembalikan", ["Tambah medis"]);
    const h = await hitung();
    await sebagai("owner", () => jalankan("disetujui", async () => setujuiRancangan(id, await versi(), h.total!)));
    await periksa("disetujui", ["Harga resmi"]);
    await sebagai("owner", () => jalankan("diterapkan", async () => terapkanRancangan(id, await versi(), proyekId, true)));
    await periksa("diterapkan", [`${AWALAN}-01`]);

    // catatan baris anggaran: hak anggaran-proyek.lihat saja tidak cukup untuk membaca harganya
    const baris = await db.barisAnggaranProyek.findFirstOrThrow({ where: { proyekId, kunciSumber: `acuan:${id}:rab-1` } });
    for (const jalur of [`/proyek/${proyekId}/keuangan?tab=anggaran`, `/proyek/${proyekId}/keuangan?tab=anggaran&ubahBaris=${baris.id}`]) for (const rsc of [false, true]) {
      const [a, o] = [await ambilTeks("admin", jalur, rsc), await ambilTeks("owner", jalur, rsc)];
      const label = `${jalur.includes("ubahBaris") ? "formulir ubah" : "tab anggaran"} ${rsc ? "RSC" : "HTML"}`;
      cek(o.teks.includes("NET satuan Rp"), `${label}: PEMILIK membaca NET di catatan`);
      cek(!a.teks.includes("NET satuan") && !a.teks.includes("(RAB contoh)") && !a.teks.includes("(isian Pemilik)"), `${label}: ADMIN (${a.status}) tidak menerima NET di catatan`);
    }
    await sebagai("owner", () => jalankan("dibatalkan", async () => batalkanPenerapan(id, await versi())));
    await sebagai("owner", () => jalankan("dibuka untuk revisi", async () => revisiRancangan(id, await versi())));
    await simpanPemilik("D");
    await periksa("revisi", ["Belum disetujui"]);
  } finally {
    await db.sesi.deleteMany({ where: { id: { in: sesi } } });
    await bersihkanAcuanUji();
  }
  console.log(gagal ? `\n=== ${gagal} pemeriksaan GAGAL ===` : "\n=== DONE, respons mentah tabel RAB lolos ===");
  if (gagal) process.exitCode = 1;
}
main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => db.$disconnect());
