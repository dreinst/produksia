import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { D } from "../src/lib/uang";
import { hitungHargaJualUsulan } from "../src/lib/gradeEvent";
import { DAFTAR_PERAN, hitungHak, type PenggunaSesi } from "../src/lib/hakAkses";
import { butirUntukTim, gabungKiriman, hargaJualPratinjau, jualUntukTim, netButir, ringkasRancangan, susunButir, tanggalDariHariH, teksHari, type Butir, type KirimanButir } from "../src/lib/acuanEvent";
import { buatRancangan, hapusRancangan, simpanRancangan, terapkanRancangan, type KirimanRancangan } from "../src/lib/aksi/acuanEvent";
import { muatBarangPemasok, totalNetPasti } from "../src/lib/barangPemasok";
import { menuTerlihat } from "../src/lib/menu";
import type { PeranPengguna } from "../src/prisma-klien/enums";
import { jalankan, sebagai } from "./bantuan";
import { ACUAN_UJI, AWALAN, HARGA_RAHASIA, JENIS_UJI, bersihkanAcuanUji, formRancangan, isiAcuanUji } from "./data-uji-acuan";

/*
 * Acuan RAB event dan barang per pemasok:
 *  1. Hitungan murni: jumlah dan harga menurut skala, total, kebutuhan tanpa harga, pratinjau harga jual, tanggal.
 *  2. Hak dan menu per peran; butir untuk tim tanpa satu pun angka harga.
 *  3. Aksi: Admin menyusun tanpa bisa mengubah NET, formulir usang ditolak, skala berubah menghitung ulang jumlah.
 *  4. Terapkan: hanya Superadmin dan Pemilik, isi baris anggaran, klik ganda serentak tidak menggandakan.
 *  5. Barang per pemasok: gabungan impor dan baris anggaran tanpa ganda, NET per peran, baris bersama tidak dijumlahkan.
 */

function pastikan(kondisi: unknown, pesan: string): asserts kondisi {
  if (!kondisi) throw new Error(`[FAIL] ${pesan}`);
  console.log(`[ok] ${pesan}`);
}
async function harusDitolak(label: string, fn: () => Promise<unknown>, potongan: string) {
  let pesan: string | null = null;
  try { await fn(); } catch (e) { pesan = (e as Error).message; }
  pastikan(pesan !== null && pesan.includes(potongan), `${label}: "${pesan}"`);
}
const sintetis = (peran: PeranPengguna): PenggunaSesi => ({ id: `sintetis-${peran}`, nama: peran, namaPengguna: `sintetis-${peran}`, email: null, nomorTelepon: null, peran, hak: hitungHak(peran) });
const tanpaHarga = (v: unknown) => { const t = JSON.stringify(v); return HARGA_RAHASIA.filter((h) => t.includes(h)); };

async function main() {
  await bersihkanAcuanUji();
  try {
    console.log("=== 1. Hitungan murni ===");
    const skala = { peserta: 1000, hari: 2, titik: 5 };
    const butir = susunButir(ACUAN_UJI, skala);
    const per = new Map(butir.map((b) => [b.nama, b]));
    const barikade = per.get("Barikade uji")!, izin = per.get("Izin uji")!, medis = per.get("Medis uji")!, balon = per.get("Balon uji")!;
    pastikan(barikade.jumlah === 50 && netButir(barikade, "median") === 50 * 71027, "per satuan: 10 per titik x 5 titik = 50 unit x median");
    pastikan(izin.jumlah === 1 && izin.harga!.median === 1400062 && izin.harga!.terendah === 700031 && izin.harga!.tertinggi === 4200186, "per acara: 700.031 per hari x 2 hari, rentang ikut skala");
    pastikan(medis.harga === null && netButir(medis, "median") === null, "tanpa NET: belum ada harga, bukan nol");
    pastikan(per.get("Medali uji")!.jumlah === 1000 && per.get("Medali uji")!.satuan === "pcs" && per.get("Medali uji")!.harga === null, "tanpa NET tetapi jumlah diketahui: 1.000 medali, belum ada harga");
    pastikan(balon.pilih === false && barikade.pilih && izin.pilih, "opsional tidak terpilih, wajib dan sering terpilih");
    pastikan(susunButir(ACUAN_UJI, { peserta: 1, hari: 1, titik: 0 })[0].jumlah === 1, "jumlah paling sedikit 1");
    const r = ringkasRancangan(butir, "median");
    pastikan(r.total === 50 * 71027 + 1400062 && r.dipilih === 4 && r.tanpaHarga.join() === "Medis uji,Medali uji", `total ${r.total}, kebutuhan tanpa harga disebut`);
    pastikan(ringkasRancangan(butir, "terendah").total < r.total && r.total < ringkasRancangan(butir, "tertinggi").total, "terendah < median < tertinggi");
    let beda = 0;
    for (let i = 0; i < 20000; i++) {
      const biaya = Math.round(Math.random() * 2e11) / 100, m = Math.round(Math.random() * 9000) / 100;
      if (!hitungHargaJualUsulan(String(biaya), String(m)).hargaJual.eq(hargaJualPratinjau(biaya, m))) beda++;
    }
    pastikan(beda === 0, "pratinjau harga jual sama dengan hitungHargaJualUsulan di 20.000 pasangan acak");
    pastikan(tanggalDariHariH("2027-03-01", -1) === "2027-02-28" && tanggalDariHariH("2026-12-30", 3) === "2027-01-02", "tanggal mundur dan maju melewati bulan dan tahun");
    pastikan(teksHari(-30) === "H-30" && teksHari(0) === "Hari H" && teksHari(2) === "H+2", "label H-30, Hari H, H+2");

    console.log("=== 2. Hak, menu, dan penyaring ===");
    const punya = DAFTAR_PERAN.filter((p) => hitungHak(p).includes("acuan-event.kelola"));
    pastikan([...punya].sort().join() === "ADMIN,PEMILIK,SUPERADMIN", `acuan-event.kelola: ${punya.join(", ")}`);
    const adaMenu = (p: PeranPengguna, href: string) => menuTerlihat(sintetis(p)).administrasi.some((g) => g.tautan.some((t) => t.href === href));
    pastikan(adaMenu("ADMIN", "/proyek/acuan-event") && !adaMenu("KASIR", "/proyek/acuan-event") && adaMenu("KASIR", "/data-induk/pemasok/barang") && !adaMenu("GUDANG", "/data-induk/pemasok/barang"), "menu sesuai hak");
    pastikan(tanpaHarga(butir).length > 0 && tanpaHarga(butir.map(butirUntukTim)).length === 0, "butir untuk tim tidak memuat harga");
    const jt = jualUntukTim(butir, "median", 20, true);
    pastikan(Object.keys(jt).sort().join() === "satuan,sementara,total" && jt.total === hargaJualPratinjau(ringkasRancangan(butir, "median").total, 20), "harga jual tim: total sama dengan hitungan Pemilik, tanpa NET dan margin");
    pastikan(butir.every((b) => (b.harga === null ? jt.satuan[b.kunci] === null : Math.abs(jt.satuan[b.kunci]! * 0.8 - b.harga.median) < 0.01)), "harga jual satuan per butir, kosong tetap kosong");

    console.log("=== 3. Menyusun rancangan ===");
    const { proyekId, proyekBatalId, vendorSatu, vendorDua } = await isiAcuanUji();
    await sebagai("admin", () => jalankan("Admin membuat rancangan", () => buatRancangan(formRancangan())));
    const ambil = () => db.rancanganEvent.findFirstOrThrow({ where: { jenis: JENIS_UJI, nama: { startsWith: AWALAN } } });
    const id = (await ambil()).id;
    const kirim = async (ubah: (b: KirimanButir[]) => KirimanButir[], lain: Partial<KirimanRancangan> = {}): Promise<KirimanRancangan> => {
      const x = await ambil();
      return { versi: x.versi, nama: x.nama, peserta: x.peserta, hari: x.hari, titik: x.titik, tanggalAcara: "2027-05-09", butir: ubah((x.butir as unknown as Butir[]).map((b) => ({ kunci: b.kunci, pilih: b.pilih, jumlah: b.jumlah, vendor: b.vendor, catatan: b.catatan }))), ...lain };
    };
    const isi = async () => new Map(((await ambil()).butir as unknown as Butir[]).map((b) => [b.kunci, b]));
    await harusDitolak("Kasir membuat", () => sebagai("kasir", () => buatRancangan(formRancangan())), "hak");
    pastikan((await db.rancanganEvent.count({ where: { jenis: JENIS_UJI } })) === 1, "rancangan Kasir tidak tersimpan");
    const usang = await kirim((b) => b);
    const pemilik = await kirim((b) => b.map((x) => (x.kunci === "medis uji" ? { ...x, netIsi: 250000 } : x)), { dasarHarga: "median", gradeKode: "A" });
    await sebagai("owner", () => jalankan("Pemilik mengisi NET medis dan grade A", () => simpanRancangan(id, pemilik)));
    pastikan((await isi()).get("medis uji")!.netIsi === 250000 && (await ambil()).gradeKode === "A", "NET isian dan grade tersimpan");
    await harusDitolak("formulir usang", () => sebagai("admin", () => simpanRancangan(id, usang)), "sudah diubah pengguna lain");
    const admin = await kirim((b) => [...b.map((x) => ({ ...x, netIsi: 1, vendor: x.kunci === "barikade uji" ? `${AWALAN} Vendor Satu` : x.vendor })), { kunci: "tambahan-x1", pilih: true, jumlah: 2, vendor: "", catatan: "", nama: "Baris tim", kategori: `${AWALAN} Produksi`, satuan: "unit", netIsi: 5 }], { dasarHarga: "terendah", gradeKode: "D" });
    await sebagai("admin", () => jalankan("Admin menyimpan sambil mengirim NET dan grade palsu", () => simpanRancangan(id, admin)));
    const s = await isi(), x = await ambil();
    pastikan(s.get("medis uji")!.netIsi === 250000 && s.get("barikade uji")!.netIsi === null && s.get("tambahan-x1")!.netIsi === null && x.gradeKode === "A" && x.dasarHarga === "median", "NET, dasar harga, dan grade dari Admin diabaikan, NET Pemilik utuh");
    pastikan(s.get("barikade uji")!.vendor === `${AWALAN} Vendor Satu`, "vendor dari Admin tersimpan");
    const skalaBaru = await kirim((b) => b.map((y) => (y.kunci === "balon uji" ? { ...y, jumlah: 7 } : y)), { titik: 8 });
    await sebagai("admin", () => jalankan("Admin mengubah titik 5 ke 8", () => simpanRancangan(id, skalaBaru)));
    const t = await isi();
    pastikan(t.get("barikade uji")!.jumlah === 80 && t.get("balon uji")!.jumlah === 7 && t.get("barikade uji")!.harga!.median === 71027, "jumlah dihitung ulang, jumlah yang diubah tangan dibiarkan");
    for (const [label, ubah, potongan] of [
      ["jumlah nol", { jumlah: 0 }, "lebih dari 0"], ["jumlah bukan angka", { jumlah: "abc" as unknown as number }, "lebih dari 0"], ["vendor terlalu panjang", { vendor: "x".repeat(121) }, "maksimal 120"],
    ] as const) {
      const k = await kirim((b) => b.map((y, i) => (i === 0 ? { ...y, ...ubah } : y)));
      await harusDitolak(label, () => sebagai("admin", () => simpanRancangan(id, k)), potongan);
    }
    await harusDitolak("kunci asing", async () => gabungKiriman([], [{ kunci: "palsu", pilih: true, jumlah: 1, vendor: "", catatan: "" }], { bolehNet: true }), "tidak terbaca");
    await harusDitolak("tanggal mustahil", async () => simpanRancangan(id, await kirim((b) => b, { tanggalAcara: "2027-02-30" })), "tidak sah");

    console.log("=== 4. Terapkan ke anggaran ===");
    const versi = (await ambil()).versi;
    const jumlahBaris = () => db.barisAnggaranProyek.count({ where: { proyekId, kunciSumber: { startsWith: `acuan:${id}:` } } });
    await harusDitolak("Admin menerapkan", () => sebagai("admin", () => terapkanRancangan(id, versi, proyekId, true)), "hak");
    pastikan((await jumlahBaris()) === 0, "Admin tidak menulis anggaran");
    await harusDitolak("proyek batal", () => sebagai("owner", () => terapkanRancangan(id, versi, proyekBatalId, true)), "tidak berjalan");
    const hasil = await sebagai("owner", () => Promise.allSettled([1, 2, 3].map(() => terapkanRancangan(id, versi, proyekId, true))));
    const ditolak = hasil.filter((h) => h.status === "rejected" && String((h.reason as Error).message).includes("sudah diterapkan")).length;
    pastikan(ditolak === 2 && (await jumlahBaris()) === 5, `tiga penerapan serentak: ${ditolak} ditolak, 5 baris anggaran`);
    const baris = new Map((await db.barisAnggaranProyek.findMany({ where: { proyekId, kunciSumber: { startsWith: "acuan:" } }, include: { kategori: true } })).map((b) => [b.deskripsi, b]));
    pastikan(D(baris.get("Barikade uji")!.rencana).eq(80 * 71027) && baris.get("Barikade uji")!.vendor === `${AWALAN} Vendor Satu` && baris.get("Barikade uji")!.kategori?.nama === `${AWALAN} Produksi`, "barikade: 80 x 71.027, vendor dan kategori benar");
    pastikan(baris.get("Barikade uji")!.catatan!.includes("median dari 2 data") && baris.get("Medis uji")!.catatan!.includes("diisi manual") && D(baris.get("Medis uji")!.rencana).eq(250000), "catatan menyebut asal harga dan jumlah data");
    pastikan(D(baris.get("Baris tim")!.rencana).eq(0) && baris.get("Baris tim")!.catatan!.includes("NET belum ada"), "baris tanpa harga masuk 0 dengan catatan");
    pastikan((await db.gradeProyek.findUnique({ where: { proyekId } }))?.kode === "A", "grade proyek ditetapkan");
    const akhir = await kirim((b) => b);
    await harusDitolak("ubah sesudah diterapkan", () => sebagai("owner", () => simpanRancangan(id, { ...akhir, dasarHarga: "median" })), "sudah diterapkan");
    await harusDitolak("hapus sesudah diterapkan", () => sebagai("owner", () => hapusRancangan(id, akhir.versi)), "sudah diterapkan");
    const log = await db.logAktivitas.findMany({ where: { modul: "acuan-event", entitasId: id } });
    pastikan(log.length >= 5 && tanpaHarga(log.map((l) => [l.keterangan, l.meta])).length === 0, `${log.length} catatan log tanpa harga`);

    console.log("=== 5. Barang per pemasok ===");
    const lihat = (p: PeranPengguna, f: { q?: string; pemasokId?: string }) => sebagai(p === "PEMILIK" ? "owner" : p.toLowerCase(), async () => muatBarangPemasok(db, { ...sintetis(p), id: (await db.pengguna.findFirstOrThrow({ where: { peran: p } })).id }, f));
    const led = await lihat("PEMILIK", { q: "ledujae" });
    pastikan(led.length === 3 && new Set(led.map((b) => b.pemasokId)).size === 2, "cari ledujae: 3 barang dari 2 pemasok, baris anggaran impor tidak ganda");
    pastikan(led.some((b) => b.nama === "Layar ledujae isian tim" && b.harga?.net === 626262), "baris anggaran isian tim ikut muncul walau huruf besar kecil nama vendor beda");
    pastikan((await lihat("PEMILIK", { q: "layar impor" })).length === 1 && (await lihat("PEMILIK", { q: "ledujae 100%" })).length === 1 && (await lihat("PEMILIK", { q: "ujae%impor" })).length === 0, "tiap kata wajib cocok, % dibaca sebagai huruf biasa");
    const satu = totalNetPasti((await lihat("PEMILIK", { pemasokId: vendorSatu })).filter((b) => b.nama !== "Barikade uji"));
    pastikan(satu.total === 616161 + 626262 && satu.dilewati === 1, "total pemasok tanpa baris bersama");
    pastikan(totalNetPasti(await lihat("PEMILIK", { pemasokId: vendorDua })).dihitung === 0, "baris bersama dan perlu dicek tidak dijumlahkan");
    for (const p of ["ADMIN", "KASIR"] as const) {
      const b = await lihat(p, {});
      pastikan(b.length > 0 && b.every((y) => !("harga" in y)) && tanpaHarga(b).length === 0, `${p}: ${b.length} barang tanpa NET`);
    }
    console.log("\n=== DONE, acuan event dan barang per pemasok lolos ===");
  } finally {
    await bersihkanAcuanUji();
  }
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; }).finally(() => db.$disconnect());
