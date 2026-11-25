import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { tambahMitraProyek, ubahMitraProyek } from "../src/lib/aksi/bagiHasil";
import { hapusPenugasan, tambahPenugasan } from "../src/lib/aksi/penugasan";
import { aturAksesPerusahaan } from "../src/lib/aksi/pengguna";
import { aksesPerusahaan, lingkupPerusahaan, perusahaanDokumenBaru, simpanLingkupSesi, PERUSAHAAN_UTAMA } from "../src/lib/perusahaan";
import { kunciNamaMitra } from "../src/lib/mitra";
import { buatDataInduk, ubahDataInduk } from "../src/lib/aksi/dataInduk";
import { samarkanRekening } from "../src/lib/karyawan";
import { penggunaSaatIni } from "../src/lib/otentikasi";
import { formulir, harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";

/*
 * Relasi baru brief integrasi absen: data induk Mitra (7.2), PenugasanProyek (7.1), AksesPerusahaan (7.3), dan
 * Karyawan per perusahaan (7.4). Data uji berawalan UJIREL dan dibersihkan di akhir.
 */
const AW = "UJIREL";

async function bersihkan() {
  const proyek = await db.proyek.findMany({ where: { kode: { startsWith: AW } }, select: { id: true } });
  await db.penugasanProyek.deleteMany({ where: { proyekId: { in: proyek.map((p) => p.id) } } });
  await db.mitraProyek.deleteMany({ where: { proyekId: { in: proyek.map((p) => p.id) } } });
  await db.proyek.deleteMany({ where: { id: { in: proyek.map((p) => p.id) } } });
  await db.mitra.deleteMany({ where: { namaKunci: { startsWith: AW.toLowerCase() } } });
  await db.karyawan.deleteMany({ where: { kode: { startsWith: AW } } });
  await db.logAktivitas.deleteMany({ where: { nomor: { startsWith: AW } } });
  await db.pengguna.deleteMany({ where: { namaPengguna: { startsWith: AW.toLowerCase() } } });
  await db.perusahaan.deleteMany({ where: { kode: { startsWith: AW } } });
}

async function main() {
  await bersihkan();
  const pt = await db.perusahaan.create({ data: { kode: `${AW}PT`, nama: "PT Uji Relasi", urutan: 93 } });
  const prjUtama = await db.proyek.create({ data: { kode: `${AW}-PRJ1`, nama: "Proyek Uji Relasi Utama", perusahaanId: PERUSAHAAN_UTAMA } });
  const prjLain = await db.proyek.create({ data: { kode: `${AW}-PRJ2`, nama: "Proyek Uji Relasi PT Lain", perusahaanId: pt.id } });

  try {
    console.log("=== 1. Data induk Mitra ===");
    pastikan(kunciNamaMitra("  PT  Uji   Relasi ") === "pt uji relasi", "kunci nama mitra: huruf kecil, spasi dirapikan");
    await jalankan("mitra di proyek 1", () => tambahMitraProyek(prjUtama.id, formulir({ nama: `${AW} Mitra  Sejahtera`, mode: "PERSEN", nilai: 10 })));
    await jalankan("nama sama beda huruf dan spasi di proyek 2", () => tambahMitraProyek(prjLain.id, formulir({ nama: `${AW.toLowerCase()}   mitra sejahtera`, mode: "NOMINAL", nilai: 500000 })));
    const mp = await db.mitraProyek.findMany({ where: { proyekId: { in: [prjUtama.id, prjLain.id] } }, include: { mitraInduk: true } });
    pastikan(mp.length === 2 && mp[0].mitraIndukId === mp[1].mitraIndukId, "dua proyek menaut ke satu data induk Mitra");
    pastikan(mp.every((m) => m.nama === `${AW} Mitra Sejahtera`), `nama mitra proyek memakai ejaan data induk (${mp.map((m) => m.nama).join(" | ")})`);
    await jalankan("ubah nama ke mitra lain", () => ubahMitraProyek(prjLain.id, mp.find((m) => m.proyekId === prjLain.id)!.id, formulir({ nama: `${AW} Mitra Baru`, mode: "NOMINAL", nilai: 500000 })));
    const ubah = await db.mitraProyek.findFirstOrThrow({ where: { proyekId: prjLain.id }, include: { mitraInduk: true } });
    pastikan(ubah.mitraIndukId !== mp[0].mitraIndukId && ubah.mitraInduk.namaKunci === `${AW.toLowerCase()} mitra baru`, "ubah nama membuat atau memakai data induk lain");
    pastikan((await db.mitra.count({ where: { namaKunci: { startsWith: AW.toLowerCase() } } })) === 2, "dua data induk Mitra uji");

    console.log("=== 2. Penugasan crew lintas perusahaan ===");
    const crew = await db.karyawan.create({ data: { kode: `${AW}-CRW1`, nama: "Crew Uji Relasi", jabatan: "Crew", perusahaanId: PERUSAHAAN_UTAMA } });
    await jalankan("crew utama ditugaskan ke proyek PT lain", () => tambahPenugasan(prjLain.id, formulir({ karyawanId: crew.id, peran: "Crew", mulai: "2026-11-01", selesai: "2026-11-02", honor: "350000" })));
    const tugas = await db.penugasanProyek.findFirstOrThrow({ where: { proyekId: prjLain.id, karyawanId: crew.id } });
    pastikan(tugas.peran === "Crew" && Number(tugas.honor) === 350000, "penugasan tersimpan dengan honor");
    const logTugas = await db.logAktivitas.findFirstOrThrow({ where: { jenis: "Penugasan Proyek", nomor: prjLain.kode }, orderBy: { waktu: "desc" } });
    pastikan(!/350|Rp/.test(logTugas.keterangan ?? "") && (logTugas.keterangan ?? "").includes("dengan honor"), "log modul proyek tidak memuat nominal honor");
    await harusDitolak("penugasan ganda peran sama", () => tambahPenugasan(prjLain.id, formulir({ karyawanId: crew.id, peran: "Crew" })), "sudah ditugaskan sebagai Crew");
    await jalankan("peran lain di proyek sama boleh", () => tambahPenugasan(prjLain.id, formulir({ karyawanId: crew.id, peran: "Kapten" })));
    await harusDitolak("selesai sebelum mulai", () => tambahPenugasan(prjUtama.id, formulir({ karyawanId: crew.id, peran: "Crew", mulai: "2026-11-05", selesai: "2026-11-01" })), "tidak boleh sebelum");
    process.env.UJI_PERAN = "ADMIN";
    try {
      await harusDitolak("Admin mengisi honor ditolak (butuh sdm.tulis)", () => tambahPenugasan(prjUtama.id, formulir({ karyawanId: crew.id, peran: "Crew", honor: "100000" })), "SDM");
      await jalankan("Admin menugaskan tanpa honor", () => tambahPenugasan(prjUtama.id, formulir({ karyawanId: crew.id, peran: "Crew" })));
    } finally {
      delete process.env.UJI_PERAN;
    }
    await harusDitolak("hapus penugasan lewat proyek lain", () => hapusPenugasan(prjUtama.id, tugas.id), "tidak ditemukan di proyek ini");
    await jalankan("lepas penugasan", () => hapusPenugasan(prjLain.id, tugas.id));
    pastikan((await db.penugasanProyek.count({ where: { karyawanId: crew.id } })) === 2, "tersisa dua penugasan (Kapten dan Crew utama)");

    console.log("=== 3. Karyawan per perusahaan ===");
    const akun = await db.pengguna.create({ data: { namaPengguna: `${AW.toLowerCase()}-staf`, nama: "Staf Uji Relasi", kataSandiHash: "x", peran: "ADMIN", nomorTelepon: "+628990000001" } });
    await db.karyawan.create({ data: { kode: `${AW}-K1`, nama: "Staf Uji Relasi", penggunaId: akun.id, perusahaanId: PERUSAHAAN_UTAMA } });
    await jalankan("pengguna yang sama jadi karyawan perusahaan lain", () => db.karyawan.create({ data: { kode: `${AW}-K2`, nama: "Staf Uji Relasi", penggunaId: akun.id, perusahaanId: pt.id } }));
    await harusDitolak("dua karyawan satu pengguna di perusahaan yang sama", () => db.karyawan.create({ data: { kode: `${AW}-K3`, nama: "Staf Uji Relasi", penggunaId: akun.id, perusahaanId: pt.id } }), "Unique constraint");

    console.log("=== 4. Akses perusahaan ===");
    pastikan((await aksesPerusahaan(akun.id)) === null, "pengguna tanpa baris akses boleh semua perusahaan");
    await sebagai(akun.namaPengguna, async () => {
      pastikan((await lingkupPerusahaan()).bolehGabungan === true, "admin berakses penuh boleh lingkup gabungan");
    });
    await sebagai("owner", () => harusDitolak("akses kosong ditolak", () => aturAksesPerusahaan(akun.id, formulir({})), "minimal satu"));
    await sebagai("owner", () => jalankan("batasi akses ke PT uji saja", () => aturAksesPerusahaan(akun.id, formulir({ perusahaanId: pt.id }))));
    const akses = await aksesPerusahaan(akun.id);
    pastikan(akses?.size === 1 && akses.has(pt.id), "akses tersimpan satu perusahaan");
    const owner = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: "owner" } });
    await sebagai("owner", () => harusDitolak("ubah akses akun sendiri ditolak", () => aturAksesPerusahaan(owner.id, formulir({ perusahaanId: pt.id })), "akun sendiri"));
    await sebagai(akun.namaPengguna, async () => {
      process.env.UJI_PERUSAHAAN = PERUSAHAAN_UTAMA;
      try {
        const l = await lingkupPerusahaan();
        pastikan(l.bolehGabungan === false && l.perusahaanId === pt.id, `lingkup terbatas: pilihan utama jatuh ke perusahaan yang boleh (${l.perusahaanId})`);
      } finally {
        delete process.env.UJI_PERUSAHAAN;
      }
      await harusDitolak("dokumen baru untuk perusahaan tanpa akses", () => perusahaanDokumenBaru(formulir({ perusahaanId: PERUSAHAAN_UTAMA })), "tidak punya akses");
      pastikan((await perusahaanDokumenBaru(formulir({ perusahaanId: pt.id }))) === pt.id, "dokumen baru untuk perusahaan yang boleh diterima");
      const saya = (await penggunaSaatIni())!;
      const sesi = await db.sesi.create({ data: { id: `${AW}-sesi`, tokenHash: `${AW}-sesi-hash`, penggunaId: akun.id, kedaluwarsa: new Date(Date.now() + 3600_000) } });
      try {
        await harusDitolak("simpan lingkup gabungan tanpa akses semua", () => simpanLingkupSesi(db, sesi.id, "semua", saya), "akses ke semua perusahaan");
        await harusDitolak("simpan lingkup perusahaan tanpa akses", () => simpanLingkupSesi(db, sesi.id, PERUSAHAAN_UTAMA, saya), "tidak punya akses");
        pastikan((await simpanLingkupSesi(db, sesi.id, pt.id, saya)) === pt.id, "simpan lingkup perusahaan yang boleh");
      } finally {
        await db.sesi.delete({ where: { id: sesi.id } });
      }
    });
    console.log("=== 5. Kolom karyawan baru lewat data induk ===");
    const isianKaryawan = (lain: Record<string, string>) => formulir({ kode: `${AW}-K9`, nama: "Crew Formulir", perusahaanId: PERUSAHAAN_UTAMA, status: "AKTIF", ...lain });
    await harusDitolak("NIK bukan 16 digit", () => buatDataInduk("karyawan", isianKaryawan({ nik: "12345" })), "NIK harus 16 digit");
    await harusDitolak("PTKP tak dikenal", () => buatDataInduk("karyawan", isianKaryawan({ statusPtkp: "X/9" })), "tidak dikenal (pilih");
    await harusDitolak("jenis tak dikenal", () => buatDataInduk("karyawan", isianKaryawan({ jenis: "TETAP" })), "INHOUSE atau FREELANCE");
    await jalankan("karyawan freelance dengan identitas dan rekening", () => buatDataInduk("karyawan", isianKaryawan({ jenis: "FREELANCE", telepon: "0812-3456-7890", nik: "3573010101900001", npwp: "12.345.678.9-012.345", statusPtkp: "K/1", bankNama: "BCA", bankRekening: "123 456 7890", bankAtasNama: "Crew Formulir" })));
    const kf = await db.karyawan.findUniqueOrThrow({ where: { kode: `${AW}-K9` } });
    pastikan(kf.jenis === "FREELANCE" && kf.telepon === "6281234567890" && kf.npwp === "123456789012345" && kf.statusPtkp === "K/1" && kf.bankRekening === "1234567890", "isian dirapikan: HP 62..., NPWP tanpa tanda baca, rekening angka saja");
    pastikan(samarkanRekening(kf.bankRekening) === "••••7890", "rekening disamarkan 4 angka terakhir");
    console.log("=== 6. Kolom milik dproabsent tidak diubah dari formulir ===");
    const crewAbsen = await db.karyawan.create({ data: { kode: `${AW}-CRW9`, nama: "Crew Absen Uji", telepon: "6281111111111", absenUserId: 990002, perusahaanId: PERUSAHAAN_UTAMA } });
    const isianCrew = (lain: Record<string, string>) => formulir({ kode: crewAbsen.kode, nama: "Crew Absen Uji", telepon: "6281111111111", perusahaanId: PERUSAHAAN_UTAMA, status: "AKTIF", jenis: "FREELANCE", gajiPokok: "0", tunjangan: "0", ...lain });
    await harusDitolak("ubah nama crew absen", () => ubahDataInduk("karyawan", crewAbsen.id, isianCrew({ nama: "Nama Lain" })), "dikelola aplikasi absen");
    await jalankan("ubah jabatan crew absen boleh", () => ubahDataInduk("karyawan", crewAbsen.id, isianCrew({ jabatan: "Kapten" })));
    pastikan((await db.karyawan.findUniqueOrThrow({ where: { id: crewAbsen.id } })).jabatan === "Kapten", "jabatan crew absen berubah, nama tetap");
    console.log("=== DONE, all relasi integrasi checks passed ===");
  } finally {
    await bersihkan();
  }
}

main().then(() => process.exit(0)).catch((err) => { console.error("TEST FAILED", err); process.exit(1); });
