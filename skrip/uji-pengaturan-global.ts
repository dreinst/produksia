import "dotenv/config";
process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { hashKataSandi } from "../src/lib/kataSandi";
import { berAksesPenuh } from "../src/lib/perusahaan";
import { bacaTabelPph } from "../src/lib/penggajianTarif";
import { simpanParameterPph, simpanVersiTabelPph } from "../src/lib/aksi/tarifPph";
import { gantiTahunBuku, simpanPemetaanAkun, simpanPengaturanUmum, terapkanBaganAkun } from "../src/lib/aksi/pengaturan";
import { tambahMataUang } from "../src/lib/aksi/mataUang";
import { pulihkanHakBawaan } from "../src/lib/aksi/hakAkses";
import { formulir, harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";

/*
 * Uji regresi pengaturan global dan tarif PPh 21 (keputusan user sesudah tahap 2 no. 3 dan 5). Pengaturan yang
 * berlaku untuk semua perusahaan (tahun buku, alur persetujuan, pemetaan akun, bagan akun, mata uang, hak akses,
 * tarif PPh 21) ditolak bagi pengguna yang aksesnya dibatasi ke sebagian perusahaan, walaupun perannya Owner.
 * Tarif PPh 21 berversi: versi baru dibaca untuk tanggal sesudah berlaku mulai, versi lama untuk sebelumnya, dan
 * versi yang berlaku mundur sebelum dokumen gaji yang sudah disetujui ditolak. Data uji berawalan UJIPG.
 */

const AWALAN = "UJIPG";
const TERBATAS = "ujipg-terbatas";
const BERLAKU = new Date("2098-01-01T00:00:00Z");

async function bersihkan() {
  await db.penggajian.deleteMany({ where: { nomor: { startsWith: AWALAN } } });
  await db.parameterPph21.deleteMany({ where: { berlakuMulai: { gte: BERLAKU } } });
  await db.lapisanTarifPph.deleteMany({ where: { berlakuMulai: { gte: BERLAKU } } });
  await db.logAktivitas.deleteMany({ where: { jenis: "Tarif PPh 21", keterangan: { contains: "2098-" } } });
  await db.pengguna.deleteMany({ where: { namaPengguna: TERBATAS } });
}

async function main() {
  await bersihkan();
  try {
    await db.pengguna.create({
      data: { namaPengguna: TERBATAS, nama: "Uji Owner Terbatas", kataSandiHash: await hashKataSandi("UjiTerbatas123"), peran: "PEMILIK", aksesPerusahaan: { create: [{ perusahaanId: "bonanova" }] } },
    });
    const terbatas = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: TERBATAS } });
    const owner = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: "owner" } });
    pastikan(!(await berAksesPenuh(terbatas)), "Owner berakses Bonanova saja bukan berakses penuh");
    pastikan(await berAksesPenuh(owner), "Owner tanpa batas akses berakses penuh");

    // ---------- pengaturan global ditolak bagi akses terbatas ----------
    const pengaturanAwal = await db.pengaturanPerusahaan.findUnique({ where: { id: "default" }, select: { tahunBuku: true, wajibPersetujuan: true } });
    await sebagai(TERBATAS, async () => {
      await harusDitolak("ganti tahun buku", () => gantiTahunBuku(formulir({ tahunBuku: "2030" })), "semua perusahaan");
      await harusDitolak("simpan pengaturan umum", () => simpanPengaturanUmum(formulir({ tahunBuku: "" })), "semua perusahaan");
      await harusDitolak("simpan pemetaan akun", () => simpanPemetaanAkun(formulir({})), "semua perusahaan");
      await harusDitolak("terapkan bagan akun", () => terapkanBaganAkun(), "semua perusahaan");
      await harusDitolak("tambah mata uang", () => tambahMataUang(formulir({ kode: "XUJ", nama: "Uji", simbol: "X" })), "semua perusahaan");
      await harusDitolak("pulihkan hak bawaan", () => pulihkanHakBawaan(), "semua perusahaan");
      await harusDitolak("ubah tarif PPh 21", () => simpanParameterPph(formulir({ kunci: "PTKP_DIRI", nilai: "1", berlakuMulai: "2098-01-01" })), "semua perusahaan");
    });
    const pengaturanAkhir = await db.pengaturanPerusahaan.findUnique({ where: { id: "default" }, select: { tahunBuku: true, wajibPersetujuan: true } });
    pastikan(JSON.stringify(pengaturanAwal) === JSON.stringify(pengaturanAkhir), "pengaturan umum tidak berubah");
    pastikan((await db.mataUang.count({ where: { kode: "XUJ" } })) === 0, "mata uang uji tidak tersimpan");

    // ---------- tarif PPh 21 berversi ----------
    await sebagai("admin", () => harusDitolak("Admin tidak boleh mengubah tarif", () => simpanParameterPph(formulir({ kunci: "PTKP_DIRI", nilai: "1", berlakuMulai: "2098-01-01" })), ""));
    const lama = await bacaTabelPph(new Date("2097-12-31T12:00:00Z"));
    await sebagai("owner", async () => {
      await jalankan("Owner menyimpan PTKP_DIRI baru berlaku 2098-01-01", () => simpanParameterPph(formulir({ kunci: "PTKP_DIRI", nilai: "60000000", berlakuMulai: "2098-01-01" })));
      await harusDitolak("persen di atas 100 ditolak", () => simpanVersiTabelPph(formulir({ tabel: "TER_A", berlakuMulai: "2098-01-01", lapisanTeks: "5.400.000 0\n- 101" })), "0 sampai 100");
      await harusDitolak("lapisan terakhir wajib tanpa batas", () => simpanVersiTabelPph(formulir({ tabel: "TER_A", berlakuMulai: "2098-01-01", lapisanTeks: "5.400.000 0\n6.000.000 1" })), "tanpa batas atas");
      await harusDitolak("batas atas wajib naik", () => simpanVersiTabelPph(formulir({ tabel: "TER_A", berlakuMulai: "2098-01-01", lapisanTeks: "6.000.000 0\n5.400.000 1\n- 2" })), "harus naik");
      await jalankan("Owner menyimpan TER_A baru (titik ribuan, koma desimal)", () => simpanVersiTabelPph(formulir({ tabel: "TER_A", berlakuMulai: "2098-01-01", lapisanTeks: "6.000.000 0\n10.000.000 1,5\n- 30" })));
    });
    const baru = await bacaTabelPph(new Date("2098-01-15T12:00:00Z"));
    pastikan(baru.param.PTKP_DIRI.toNumber() === 60_000_000, "versi baru PTKP_DIRI 60.000.000 terbaca sesudah berlaku");
    pastikan(lama.param.PTKP_DIRI.toNumber() === 54_000_000 && (await bacaTabelPph(new Date("2097-12-31T12:00:00Z"))).param.PTKP_DIRI.toNumber() === 54_000_000, "versi lama 54.000.000 tetap untuk tanggal sebelumnya");
    pastikan(baru.terA.length === 3 && baru.terA[1].persen.toNumber() === 1.5 && baru.terA[1].batasAtas?.toNumber() === 10_000_000 && baru.terA[2].batasAtas === null, "TER_A baru 3 lapisan, 1,5% sampai 10 juta");
    pastikan(baru.terB.length === lama.terB.length, "tabel lain (TER_B) tetap versi lama");
    const log = await db.logAktivitas.findMany({ where: { jenis: "Tarif PPh 21", keterangan: { contains: "2098-01-01" } }, select: { keterangan: true } });
    pastikan(log.some((l) => l.keterangan?.includes("54000000 menjadi 60000000")) && log.some((l) => l.keterangan?.includes("TER_A")), "perubahan tercatat di log aktivitas");

    // versi mundur sebelum dokumen gaji yang sudah disetujui ditolak
    const kas = await db.akun.findFirstOrThrow({ where: { kode: "1-1100" }, select: { id: true } });
    await db.penggajian.create({ data: { nomor: `${AWALAN}-GJ`, periode: `${AWALAN}-2098-06`, bulan: "2098-06", tanggal: new Date("2098-06-30T12:00:00Z"), akunKasId: kas.id, penggunaNama: "Skrip Uji", perusahaanId: "utama", statusPersetujuan: "DISETUJUI" } });
    await sebagai("owner", async () => {
      await harusDitolak("versi berlaku 2098-03-01 ditolak karena gaji 2098-06 sudah disetujui", () => simpanParameterPph(formulir({ kunci: "PTKP_DIRI", nilai: "61000000", berlakuMulai: "2098-03-01" })), "dokumen disetujui");
      await harusDitolak("versi tabel berlaku di bulan gaji itu juga ditolak", () => simpanVersiTabelPph(formulir({ tabel: "TER_B", berlakuMulai: "2098-06-15", lapisanTeks: "- 1" })), "dokumen disetujui");
      await jalankan("versi berlaku 2098-07-01 (sesudah gaji) boleh", () => simpanParameterPph(formulir({ kunci: "PTKP_DIRI", nilai: "61000000", berlakuMulai: "2098-07-01" })));
    });
    pastikan((await bacaTabelPph(new Date("2098-06-30T12:00:00Z"))).param.PTKP_DIRI.toNumber() === 60_000_000, "gaji 2098-06 tetap membaca 60.000.000");
  } finally {
    await bersihkan();
  }
  console.log("\nSemua uji pengaturan global dan tarif PPh 21 lulus.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
