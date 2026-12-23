import "dotenv/config";
import { createHash, randomBytes } from "node:crypto";
import { db } from "../src/lib/db";
import { DAFTAR_PERAN } from "../src/lib/hakAkses";
import type { PeranPengguna } from "../src/prisma-klien/enums";
import { AWALAN, NET_RAHASIA, bersihkanPemasokUji, isiPemasokUji } from "./data-uji-pemasok";

/*
 * Uji respons mentah halaman pemasok untuk semua peran. Butuh server hidup dengan basis data yang sama:
 *   ALAMAT=http://localhost:3000 npx tsx skrip/asap-pemasok.ts
 * Tiap halaman diambil sebagai HTML dan RSC. Yang dicari: NET karangan, semua NET di BarangPemasok (jadi bisa dijalankan
 * di salinan data asli), dan isi pesanan WhatsApp. Peran yang belum punya pengguna dibuatkan sementara.
 */
const ALAMAT = process.env.ALAMAT ?? "http://localhost:3000";
/** Kata kuncinya hanya potongan belakangnya, karena kotak cari memantulkan kata kunci ke respons. */
const PESANAN = "pesananrahasiaujsp";
const TINGGI: PeranPengguna[] = ["SUPERADMIN", "PEMILIK"], DATA_INDUK: PeranPengguna[] = [...TINGGI, "ADMIN", "KASIR"];
let gagal = 0, lolos = 0;
const cek = (ok: boolean, pesan: string) => { if (ok) lolos++; else { gagal++; console.log(`[GAGAL] ${pesan}`); } };

async function main() {
  await bersihkanPemasokUji();
  const sesi: string[] = [], sementara: string[] = [];
  try {
    const u = await isiPemasokUji();
    await db.aliasPemasok.create({ data: { pemasokId: u.delta, nama: `${AWALAN} Aliasnya`, kunci: "ujsp aliasnya" } });
    await db.logAktivitas.create({ data: { penggunaNama: "uji", aksi: "IMPOR", jenis: "Pesanan WhatsApp", modul: "pesanan-wa", nomor: "UJSPLOGWA" } });
    const nilai = new Set<string>(NET_RAHASIA);
    for (const b of await db.barangPemasok.findMany({ select: { net: true, netSatuan: true } })) for (const x of [b.net, b.netSatuan]) {
      const n = Number(x ?? 0);
      if (n >= 100_000) for (const t of [String(n), n.toLocaleString("id-ID", { maximumFractionDigits: 2 }), n.toLocaleString("en-US")]) nilai.add(t);
    }
    // angka utuh saja, supaya potongan nomor lain (mis. nama berkas aset) tidak dianggap NET
    const cariNet = (teks: string) => [...new Set(teks.match(/\d[\d.,]*\d/g) ?? [])].filter((a) => nilai.has(a.replace(/[.,]$/, "")));
    const HALAMAN: { jalur: string; boleh: PeranPengguna[]; net: boolean; penanda: string }[] = [
      { jalur: "/data-induk/pemasok?q=ujsp", boleh: DATA_INDUK, net: false, penanda: `${AWALAN} Delta` },
      { jalur: "/data-induk/pemasok?q=aliasnya", boleh: DATA_INDUK, net: false, penanda: `${AWALAN} Delta` },
      { jalur: "/data-induk/pemasok", boleh: DATA_INDUK, net: false, penanda: "Acara di RAB" },
      { jalur: `/data-induk/pemasok/${u.delta}`, boleh: DATA_INDUK, net: true, penanda: "Pasang layarujsp" },
      { jalur: "/data-induk/pemasok/barang?q=layarujsp", boleh: DATA_INDUK, net: true, penanda: "Pasang layarujsp" },
      { jalur: "/data-induk/pemasok/pesanan-wa", boleh: TINGGI, net: false, penanda: PESANAN },
      { jalur: `/data-induk/pemasok/pesanan-wa?q=${PESANAN.slice(7)}`, boleh: TINGGI, net: false, penanda: PESANAN },
      { jalur: "/cari?q=aliasnya", boleh: DATA_INDUK, net: false, penanda: `${AWALAN} Delta` },
      { jalur: `/cari?q=${PESANAN.slice(7)}`, boleh: [], net: false, penanda: PESANAN },
      { jalur: "/pengaturan/log-aktivitas", boleh: TINGGI, net: false, penanda: "UJSPLOGWA" },
    ];
    for (const peran of DAFTAR_PERAN) {
      let pengguna = await db.pengguna.findFirst({ where: { peran, aktif: true } });
      if (!pengguna) { pengguna = await db.pengguna.create({ data: { nama: `${AWALAN} ${peran}`, namaPengguna: `ujsp-${peran.toLowerCase()}`, kataSandiHash: "-", peran } }); sementara.push(pengguna.id); }
      const token = randomBytes(32).toString("base64url");
      sesi.push((await db.sesi.create({ data: { tokenHash: createHash("sha256").update(token).digest("hex"), penggunaId: pengguna.id, kedaluwarsa: new Date(Date.now() + 3_600_000) } })).id);
      const sebelum = [lolos, gagal];
      for (const h of HALAMAN) for (const rsc of [false, true]) {
        const res = await fetch(`${ALAMAT}${h.jalur}`, { headers: { cookie: `sesi_ac=${token}`, ...(rsc ? { RSC: "1" } : {}) }, redirect: rsc ? "follow" : "manual" });
        const teks = await res.text();
        // log memuat harga katalog dan faktur yang bisa kebetulan sama dengan NET, jadi di sana hanya NET karangan yang dicari
        const net = h.jalur.includes("log-aktivitas") ? cariNet(teks).filter((a) => NET_RAHASIA.includes(a)) : cariNet(teks);
        const tampil = teks.includes(h.penanda);
        const label = `${peran} ${h.jalur.replace(u.delta, "[id]")} ${rsc ? "RSC" : "HTML"} ${res.status}`;
        if (h.boleh.includes(peran)) cek(res.status === 200 && tampil, `${label}: seharusnya tampil`);
        else cek(!tampil, `${label}: seharusnya tidak dikirim`);
        if (h.jalur.includes(u.delta) || h.jalur.endsWith("?q=ujsp")) {
          const ada = teks.includes("barangTercatat") && (rsc || teks.includes(`Hapus ${AWALAN} Delta`)), sisa = teks.includes("barangTercatat") || teks.includes(`Hapus ${AWALAN} Delta`);
          cek(TINGGI.includes(peran) ? ada : !sisa, `${label}: tombol Hapus ${TINGGI.includes(peran) ? "seharusnya ada" : "terkirim"}`);
        }
        if (TINGGI.includes(peran) && h.net) cek(net.length > 0, `${label}: NET seharusnya ada`);
        else cek(net.length === 0, `${label}: NET BOCOR ${net.slice(0, 3).join(" ")}`);
        if (!TINGGI.includes(peran)) cek(!teks.includes(PESANAN), `${label}: isi pesanan bocor`);
      }
      console.log(`[${gagal > sebelum[1] ? "GAGAL" : "ok"}] ${peran}: ${lolos - sebelum[0]} cek lolos, ${gagal - sebelum[1]} gagal`);
    }
    console.log(`${nilai.size} teks NET dicari`);
  } finally {
    await db.sesi.deleteMany({ where: { id: { in: sesi } } });
    await db.pengguna.deleteMany({ where: { id: { in: sementara } } });
    await db.logAktivitas.deleteMany({ where: { nomor: "UJSPLOGWA" } });
    await bersihkanPemasokUji();
  }
  console.log(gagal ? `\n=== ${gagal} pemeriksaan GAGAL, ${lolos} lolos ===` : `\n=== DONE, ${lolos} pemeriksaan respons mentah lolos ===`);
  if (gagal) process.exitCode = 1;
}
main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => db.$disconnect());
