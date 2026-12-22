import "dotenv/config";
process.env.UJI_TANPA_SESI = "1";
import { createHash, randomBytes } from "node:crypto";
import { db } from "../src/lib/db";
import { buatRancangan } from "../src/lib/aksi/acuanEvent";
import type { PeranPengguna } from "../src/prisma-klien/enums";
import { jalankan, sebagai } from "./bantuan";
import { AWALAN, HARGA_RAHASIA, JENIS_UJI, bersihkanAcuanUji, formRancangan, isiAcuanUji } from "./data-uji-acuan";

/*
 * Uji respons mentah per peran untuk acuan event dan barang per pemasok. Butuh server hidup dengan basis data yang sama:
 *   ALAMAT=http://localhost:3000 npx tsx skrip/asap-acuan-event.ts
 * Tiap halaman diambil dua kali: HTML penuh dan muatan RSC (header RSC: 1; Next mengalihkannya ke ?_rsc=... dulu), lalu
 * dicari angka harga karangan.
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
    const HALAMAN: { jalur: string; boleh: PeranPengguna[]; adaNet: boolean; penanda: string }[] = [
      { jalur: "/proyek/acuan-event", boleh: [...bolehSemua, "ADMIN"], adaNet: false, penanda: `${AWALAN} Lari` },
      { jalur: `/proyek/acuan-event/${id}`, boleh: [...bolehSemua, "ADMIN"], adaNet: true, penanda: "Barikade uji" },
      { jalur: "/data-induk/pemasok/barang?q=ledujae", boleh: [...bolehSemua, "ADMIN", "KASIR"], adaNet: true, penanda: "Layar ledujae isian tim" },
      { jalur: `/data-induk/pemasok/barang?pemasok=${vendorSatu}`, boleh: [...bolehSemua, "ADMIN", "KASIR"], adaNet: true, penanda: "Tenda uji" },
      { jalur: `/data-induk/pemasok/${vendorSatu}`, boleh: [...bolehSemua, "ADMIN", "KASIR"], adaNet: true, penanda: "Tenda uji" },
    ];
    for (const peran of ["SUPERADMIN", "PEMILIK", "ADMIN", "KASIR", "GUDANG", "KRU", "GUEST"] as const) {
      const pengguna = await db.pengguna.findFirstOrThrow({ where: { peran, aktif: true } });
      const token = randomBytes(32).toString("base64url");
      sesi.push((await db.sesi.create({ data: { tokenHash: createHash("sha256").update(token).digest("hex"), penggunaId: pengguna.id, kedaluwarsa: new Date(Date.now() + 3_600_000) } })).id);
      for (const h of HALAMAN) {
        for (const rsc of [false, true]) {
          const res = await fetch(`${ALAMAT}${h.jalur}`, { headers: { cookie: `sesi_ac=${token}`, ...(rsc ? { RSC: "1" } : {}) }, redirect: rsc ? "follow" : "manual" });
          const teks = await res.text();
          const bocor = HARGA_RAHASIA.filter((a) => teks.includes(a));
          const tampil = teks.includes(h.penanda);
          const label = `${peran} ${h.jalur.replace(id, "[id]").replace(vendorSatu, "[pemasok]")} ${rsc ? "RSC" : "HTML"} ${res.status}`;
          if (!h.boleh.includes(peran)) cek(!tampil && bocor.length === 0, `${label}: isi tidak dikirim`);
          else if (bolehSemua.includes(peran)) cek(tampil && bocor.length > 0 === h.adaNet, `${label}: tampil${h.adaNet ? " dengan NET" : ""}`);
          else cek(tampil && bocor.length === 0, `${label}: tampil tanpa NET${bocor.length ? `, BOCOR ${bocor.join(" ")}` : ""}`);
        }
      }
    }
  } finally {
    await db.sesi.deleteMany({ where: { id: { in: sesi } } });
    await bersihkanAcuanUji();
  }
  console.log(gagal ? `\n=== ${gagal} pemeriksaan GAGAL ===` : "\n=== DONE, respons mentah per peran lolos ===");
  if (gagal) process.exitCode = 1;
}
main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => db.$disconnect());
