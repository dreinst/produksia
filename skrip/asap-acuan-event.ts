import "dotenv/config";
process.env.UJI_TANPA_SESI = "1";
import { createHash, randomBytes } from "node:crypto";
import { db } from "../src/lib/db";
import { ajukanRancangan, buatRancangan, revisiRancangan, setujuiRancangan, simpanRancangan } from "../src/lib/aksi/acuanEvent";
import type { Butir, DasarHarga } from "../src/lib/acuanEvent";
import { hitungResmi } from "../src/lib/persetujuanAcuan";
import type { PeranPengguna } from "../src/prisma-klien/enums";
import { jalankan, sebagai } from "./bantuan";
import { AWALAN, HARGA_RAHASIA, JENIS_UJI, bersihkanAcuanUji, formRancangan, isiAcuanUji, tanpaId } from "./data-uji-acuan";

/*
 * Uji respons mentah per peran untuk acuan event dan barang per pemasok. Butuh server hidup dengan basis data yang sama:
 *   ALAMAT=http://localhost:3000 npx tsx skrip/asap-acuan-event.ts
 * Tiap halaman diambil dua kali: HTML penuh dan muatan RSC (header RSC: 1; Next mengalihkannya ke ?_rsc=... dulu), lalu
 * dicari angka harga karangan. Halaman rancangan, daftar, dan /persetujuan diulang di tiap keadaan: tanpa grade, bergrade,
 * diajukan, disetujui, dan dibuka untuk revisi. Admin hanya boleh menerima harga resmi butir terpilih, tanpa NET, harga
 * persis, dasar harga, kode grade, margin, dan harga versi lama.
 */
const ALAMAT = process.env.ALAMAT ?? "http://localhost:3000";
let gagal = 0;
const cek = (ok: boolean, pesan: string) => { console.log(`${ok ? "[ok]" : "[GAGAL]"} ${pesan}`); if (!ok) gagal++; };

async function main() {
  await bersihkanAcuanUji();
  const sesi: string[] = [];
  try {
    const { vendorSatu } = await isiAcuanUji();
    await sebagai("admin", () => jalankan("rancangan uji dibuat", () => buatRancangan(formRancangan())));
    const { id } = await db.rancanganEvent.findFirstOrThrow({ where: { jenis: JENIS_UJI } });
    const bolehSemua: PeranPengguna[] = ["SUPERADMIN", "PEMILIK"];
    const PERAN = ["SUPERADMIN", "PEMILIK", "ADMIN", "KASIR", "GUDANG", "KRU", "GUEST"] as const;
    const token = {} as Record<(typeof PERAN)[number], string>;
    for (const peran of PERAN) {
      const pengguna = await db.pengguna.findFirstOrThrow({ where: { peran, aktif: true } });
      token[peran] = randomBytes(32).toString("base64url");
      sesi.push((await db.sesi.create({ data: { tokenHash: createHash("sha256").update(token[peran]).digest("hex"), penggunaId: pengguna.id, kedaluwarsa: new Date(Date.now() + 3_600_000) } })).id);
    }
    const ambilTeks = async (peran: (typeof PERAN)[number], jalur: string, rsc: boolean) => {
      const res = await fetch(`${ALAMAT}${jalur}`, { headers: { cookie: `sesi_ac=${token[peran]}`, ...(rsc ? { RSC: "1" } : {}) }, redirect: rsc ? "follow" : "manual" });
      return { status: res.status, teks: await res.text() };
    };
    const angka = (...n: number[]) => n.flatMap((a) => [String(a), a.toLocaleString("id-ID"), a.toLocaleString("en-US")]);
    const memuat = (teks: string, cari: string[]) => cari.filter((a) => new RegExp(`(?<![\\d.,])${a.replace(/\./g, "\\.")}(?!\\d|[.,]\\d)`).test(teks));
    const jalurR = `/proyek/acuan-event/${id}`;
    const HALAMAN: { jalur: string; boleh: PeranPengguna[]; adaNet: boolean; penanda: string }[] = [
      { jalur: "/proyek/acuan-event", boleh: [...bolehSemua, "ADMIN"], adaNet: false, penanda: `${AWALAN} Lari` },
      { jalur: jalurR, boleh: [...bolehSemua, "ADMIN"], adaNet: true, penanda: "Barikade uji" },
      { jalur: "/data-induk/pemasok/barang?q=ledujae", boleh: [...bolehSemua, "ADMIN", "KASIR"], adaNet: true, penanda: "Layar ledujae isian tim" },
      { jalur: `/data-induk/pemasok/barang?pemasok=${vendorSatu}`, boleh: [...bolehSemua, "ADMIN", "KASIR"], adaNet: true, penanda: "Tenda uji" },
      { jalur: `/data-induk/pemasok/${vendorSatu}`, boleh: [...bolehSemua, "ADMIN", "KASIR"], adaNet: true, penanda: "Tenda uji" },
    ];
    const periksa = async (keadaan: string, halaman: typeof HALAMAN) => {
      for (const peran of PERAN) for (const h of halaman) for (const rsc of [false, true]) {
        const { status, teks } = await ambilTeks(peran, h.jalur, rsc);
        const bocor = HARGA_RAHASIA.filter((a) => tanpaId(teks).includes(a));
        const tampil = teks.includes(h.penanda);
        const label = `${keadaan}: ${peran} ${h.jalur.replace(id, "[id]").replace(vendorSatu, "[pemasok]")} ${rsc ? "RSC" : "HTML"} ${status}`;
        if (!h.boleh.includes(peran)) cek(!tampil && bocor.length === 0, `${label}: isi tidak dikirim`);
        else if (bolehSemua.includes(peran)) cek(tampil && bocor.length > 0 === h.adaNet, `${label}: tampil${h.adaNet ? " dengan NET" : ""}`);
        else cek(tampil && bocor.length === 0, `${label}: tampil tanpa NET${bocor.length ? `, BOCOR ${bocor.join(" ")}` : ""}`);
      }
    };
    /** Yang diterima Admin: `ada` harus tampil, `terlarang` tidak boleh ada di HTML maupun RSC. */
    const periksaAdmin = async (keadaan: string, ada: string[], terlarang: string[]) => {
      for (const jalur of [jalurR, "/proyek/acuan-event", "/persetujuan", "/notifikasi", "/pengaturan/log-aktivitas"]) for (const rsc of [false, true]) {
        const { teks, status } = await ambilTeks("ADMIN", jalur, rsc);
        const label = `${keadaan}: ADMIN ${jalur.replace(id, "[id]")} ${rsc ? "RSC" : "HTML"} ${status}`;
        const angkaBocor = memuat(teks, terlarang);
        // kata kunci hanya diperiksa di halaman rancangan; halaman lain memuat menu dan modul yang tidak terkait
        const kataBocor = jalur === jalurR ? ["margin", "Margin", "gradeKode", "marginDisetujui", "dasarHarga", "netIsi", "netSatuan", "totalNet", "median"].filter((k) => teks.includes(k)) : [];
        cek(status === 200 && angkaBocor.length === 0 && kataBocor.length === 0, `${label}: tanpa NET, harga persis, dan margin${[...angkaBocor, ...kataBocor].length ? `, BOCOR ${[...angkaBocor, ...kataBocor].join(" ")}` : ""}`);
        // teks jadi hanya ada di HTML; RSC membawa props mentah komponen klien
        if (jalur === jalurR && !rsc) for (const x of ada) cek(teks.includes(x), `${label}: memuat ${x}`);
      }
    };
    const ambil = () => db.rancanganEvent.findUniqueOrThrow({ where: { id } });
    const simpanPemilik = async (gradeKode: string) => {
      const x = await ambil();
      const butir = (x.butir as unknown as Butir[]).map((b) => ({ kunci: b.kunci, pilih: b.pilih, jumlah: b.jumlah, vendor: b.vendor, catatan: b.catatan, ...(b.kunci === "medis uji" || b.kunci === "medali uji" ? { netIsi: b.kunci === "medis uji" ? 616161 : 626262 } : {}) }));
      await sebagai("owner", () => jalankan(`Pemilik memilih grade ${gradeKode}`, () => simpanRancangan(id, { versi: x.versi, nama: x.nama, peserta: x.peserta, hari: x.hari, titik: x.titik, tanggalAcara: "", dasarHarga: "median", gradeKode, butir })));
    };
    const hitung = async () => { const x = await ambil(); const { margin } = await db.gradeEvent.findUniqueOrThrow({ where: { kode: x.gradeKode! } }); return { h: hitungResmi(x.butir as unknown as Butir[], x.dasarHarga as DasarHarga, margin), m: Number(margin) }; };
    /** Harga persis sebelum dibulatkan (satuan, jumlah, total) dan total NET. */
    const persis = ({ h, m }: Awaited<ReturnType<typeof hitung>>) => {
      const f = 1 - m / 100;
      return angka(...h.butir.flatMap((b) => [b.netSatuan / f, (b.netSatuan * b.jumlah) / f, Math.round(b.netSatuan / f), Math.round((b.netSatuan * b.jumlah) / f), b.netSatuan * b.jumlah]), Math.round(h.totalNet.toNumber() / f), h.totalNet.toNumber()).filter((a) => !angka(...h.butir.flatMap((b) => [b.hargaSatuan, b.hargaJumlah]), h.totalHarga.toNumber()).includes(a));
    };
    const resmi = ({ h }: Awaited<ReturnType<typeof hitung>>) => [h.totalHarga.toNumber().toLocaleString("id-ID"), h.butir[0].hargaSatuan.toLocaleString("id-ID")];

    await periksa("tanpa grade", HALAMAN);
    await periksaAdmin("tanpa grade", ["Harga jual belum ada", "Ajukan ke owner"], []);
    await simpanPemilik("A");
    let k = await hitung();
    const balon = angka(110000, 112508.75, 112509);
    await periksa("bergrade", HALAMAN.slice(0, 2));
    await periksaAdmin("bergrade", ["Belum disetujui", ...resmi(k)], [...persis(k), ...balon]);
    await sebagai("admin", () => jalankan("Admin mengajukan", async () => ajukanRancangan(id, (await ambil()).versi)));
    await periksa("diajukan", [...HALAMAN.slice(0, 2), { jalur: "/persetujuan", boleh: [...bolehSemua, "ADMIN"], adaNet: false, penanda: `${AWALAN} Rancangan` }]);
    await periksaAdmin("diajukan", ["Belum disetujui", "Tarik kembali", ...resmi(k)], [...persis(k), ...balon]);
    await sebagai("owner", () => jalankan("Pemilik menyetujui", async () => setujuiRancangan(id, (await ambil()).versi, k.h.totalHarga.toNumber())));
    await periksa("disetujui", HALAMAN.slice(0, 2));
    await periksaAdmin("disetujui", ["Harga resmi", ...resmi(k)], [...persis(k), ...balon]);
    const lama = k;
    await sebagai("owner", () => jalankan("Pemilik membuka revisi", async () => revisiRancangan(id, (await ambil()).versi)));
    await simpanPemilik("D");
    k = await hitung();
    await periksa("revisi", HALAMAN.slice(0, 2));
    const baru = angka(...k.h.butir.flatMap((b) => [b.hargaSatuan, b.hargaJumlah]), k.h.totalHarga.toNumber());
    await periksaAdmin("revisi", ["Belum disetujui", ...resmi(k)], [...persis(k), ...angka(...lama.h.butir.flatMap((b) => [b.hargaSatuan, b.hargaJumlah]), lama.h.totalHarga.toNumber()).filter((a) => !baru.includes(a))]);
  } finally {
    await db.sesi.deleteMany({ where: { id: { in: sesi } } });
    await bersihkanAcuanUji();
  }
  console.log(gagal ? `\n=== ${gagal} pemeriksaan GAGAL ===` : "\n=== DONE, respons mentah per peran lolos ===");
  if (gagal) process.exitCode = 1;
}
main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => db.$disconnect());
