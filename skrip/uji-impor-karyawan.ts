import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { bacaCsv, bacaLembarKerja, buatCsv, buatXlsx, buatZip, tanggalDariSerialExcel } from "../src/lib/lembarKerja";
import { KOLOM_IMPOR, lembarTemplat, periksaImporKaryawan } from "../src/lib/imporKaryawan";
import { imporKaryawanFormulir } from "../src/lib/aksi/imporKaryawan";
import { pastikan } from "./bantuan";

/* Impor karyawan CSV dan XLSX: pembaca lembar kerja, templat, pratinjau galat per baris, simpan atomik. Kode UJIIMP. */
const AW = "UJIIMP";

const berkas = (nama: string, isi: Buffer | string) => {
  const fd = new FormData();
  fd.set("berkas", new File([typeof isi === "string" ? Buffer.from(isi, "utf8") : new Uint8Array(isi)], nama));
  return fd;
};
const jalan = (fd: FormData, langkah: "pratinjau" | "simpan") => {
  fd.set("langkah", langkah);
  return imporKaryawanFormulir({}, fd);
};

async function bersihkan() {
  await db.komponenGaji.deleteMany({ where: { karyawan: { kode: { startsWith: AW } } } });
  await db.karyawan.deleteMany({ where: { kode: { startsWith: AW } } });
  await db.departemen.deleteMany({ where: { nama: `${AW} Keuangan` } });
  await db.logAktivitas.deleteMany({ where: { jenis: "Karyawan", aksi: "IMPOR" } });
}

async function main() {
  await bersihkan();
  try {
    console.log("=== 1. Pembaca dan penulis lembar kerja ===");
    const contoh = [["Kode", "Nama", "Catatan"], ["A-1", 'Budi "Bud" Santoso', "baris; titik koma, koma"], ["A-2", "Siti Ñúñez", ""]];
    const xlsx = buatXlsx(contoh);
    pastikan(JSON.stringify(bacaLembarKerja(xlsx)) === JSON.stringify(contoh), "XLSX buatan sendiri terbaca sama persis (kutip, koma, huruf non ASCII)");
    pastikan(JSON.stringify(bacaLembarKerja(Buffer.from(buatCsv(contoh), "utf8"))) === JSON.stringify(contoh), "CSV dengan BOM dan kutip terbaca sama persis");
    // zip bomb (temuan tinjau T1 no. 5): bagian lain tidak diurai, bagian yang dibaca dibatasi total ukuran terurai
    const lembarXml = Buffer.from('<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Kode</t></is></c></row></sheetData></worksheet>');
    const bomLain = buatZip([{ nama: "xl/worksheets/sheet1.xml", isi: lembarXml }, { nama: "xl/media/bom.bin", isi: Buffer.alloc(200 * 1024 * 1024) }]);
    pastikan(bomLain.length < 5 * 1024 * 1024 && bacaLembarKerja(bomLain)[0][0] === "Kode", "bagian zip yang tidak diperlukan (200 MB terurai) tidak dibuka");
    const bomString = buatZip([{ nama: "xl/worksheets/sheet1.xml", isi: lembarXml }, { nama: "xl/sharedStrings.xml", isi: Buffer.alloc(30 * 1024 * 1024, 32) }]);
    let galatBom = "";
    try {
      bacaLembarKerja(bomString);
    } catch (e) {
      galatBom = e instanceof Error ? e.message : String(e);
    }
    pastikan(galatBom.includes("terlalu besar setelah diurai"), `sharedStrings 30 MB terurai ditolak (${galatBom})`);
    pastikan(JSON.stringify(bacaCsv("Kode;Nama\r\nB-1;\"Ani; Wati\"\r\n")) === JSON.stringify([["Kode", "Nama"], ["B-1", "Ani; Wati"]]), "CSV titik koma (ekspor Excel Indonesia) dikenali");
    pastikan(tanggalDariSerialExcel("45306") === "2024-01-15" && tanggalDariSerialExcel("abc") === null, "angka seri tanggal Excel 45306 = 2024-01-15");
    pastikan(lembarTemplat()[0].length === KOLOM_IMPOR.length && bacaLembarKerja(buatXlsx(lembarTemplat()))[1][0] === "KRY-001", "templat memuat semua kolom dan baris contoh");

    console.log("=== 2. Pratinjau dengan galat per baris ===");
    await db.departemen.create({ data: { nama: `${AW} Keuangan` } });
    await db.karyawan.create({ data: { kode: `${AW}-CRW`, nama: "Crew Absen", absenUserId: 990001 } });
    const kepala = ["Kode", "Nama", "Jenis", "Perusahaan", "Departemen", "Tanggal bergabung", "Nomor HP", "NIK", "Status PTKP", "Nomor rekening", "Gaji pokok", "Kolom Aneh"];
    const isiSalah = [
      kepala,
      [`${AW}-1`, "Budi Impor", "INHOUSE", "DPRO", `${AW} Keuangan`, "2024-01-15", "081234567890", "3573010101900001", "K/1", "1234567890", "5.000.000", "x"],
      [`${AW}-2`, "", "TETAP", "TIDAKADA", "Gudang Bulan", "15/01/2024", "abc", "123", "X/9", "12", "-5", ""],
      [`${AW}-1`, "Budi Ganda", "", "", "", "", "", "", "", "", "", ""],
      [`${AW}-CRW`, "Crew Absen", "", "", "", "", "", "", "", "", "", ""],
      ["", "", "", "", "", "", "", "", "", "", "", ""],
    ];
    const p1 = await jalan(berkas("salah.csv", buatCsv(isiSalah)), "pratinjau");
    const b = new Map((p1.baris ?? []).map((x) => [x.nomor, x]));
    pastikan(!p1.galat && p1.baris?.length === 4, `pratinjau 4 baris (baris kosong dilewati), tanpa galat berkas (${p1.galat ?? "-"})`);
    pastikan(p1.peringatan?.includes("Kolom Aneh") === true, "kolom asing dilaporkan sebagai peringatan");
    pastikan(b.get(2)?.galat.length === 0 && b.get(2)?.aksi === "BARU", "baris 2 sah dan baru");
    const g3 = b.get(3)?.galat.join(" | ") ?? "";
    pastikan(["Nama wajib", "TETAP", "TIDAKADA", "Gudang Bulan", "Tanggal bergabung", "Nomor HP", "NIK", "PTKP", "rekening", "Gaji pokok"].every((k) => g3.includes(k)), `baris 3 memuat semua galatnya (${g3})`);
    pastikan(b.get(4)?.galat.some((x) => x.includes("ganda dengan baris 2")) === true, "kode ganda di berkas ditandai");
    pastikan(b.get(5)?.galat.some((x) => x.includes("crew dproabsent")) === true, "crew dproabsent tidak boleh diubah lewat impor");
    const s1 = await jalan(berkas("salah.csv", buatCsv(isiSalah)), "simpan");
    pastikan(s1.galat?.includes("Tidak ada yang disimpan") === true && (await db.karyawan.count({ where: { kode: `${AW}-1` } })) === 0, "simpan ditolak seluruhnya bila ada baris bergalat");

    console.log("=== 3. Simpan XLSX lalu perbarui lewat CSV ===");
    const isiBenar = [kepala.slice(0, 11), isiSalah[1].slice(0, 11), [`${AW}-3`, "Sari Impor", "FREELANCE", "", "", "45306", "+62 812-0000-1111", "", "", "", ""]];
    const s2 = await jalan(berkas("benar.xlsx", buatXlsx(isiBenar)), "simpan");
    pastikan(s2.tersimpan?.baru === 2 && s2.tersimpan.ubah === 0, `XLSX tersimpan 2 baru (${JSON.stringify(s2.tersimpan ?? s2.galat)})`);
    const budi = await db.karyawan.findUniqueOrThrow({ where: { kode: `${AW}-1` }, include: { departemen: true } });
    pastikan(budi.perusahaanId === "utama" && budi.departemen?.nama === `${AW} Keuangan` && Number(budi.gajiPokok) === 0 && budi.telepon === "6281234567890" && budi.statusPtkp === "K/1", "isian Budi tersimpan dan dirapikan (gaji 5.000.000, HP 62..., departemen)");
    const sari = await db.karyawan.findUniqueOrThrow({ where: { kode: `${AW}-3` } });
    pastikan(sari.jenis === "FREELANCE" && sari.telepon === "6281200001111" && sari.tanggalBergabung?.getDate() === 15, "tanggal seri Excel dan HP +62 dengan tanda hubung dibaca");
    const versiBudi = await db.komponenGaji.findMany({ where: { karyawanId: budi.id } });
    pastikan(versiBudi.length === 1 && versiBudi[0].status === "MENUNGGU" && Number(versiBudi[0].gajiPokok) === 5_000_000 && versiBudi[0].alasan.startsWith("Gaji awal dari impor"), "gaji awal karyawan baru dicatat sebagai versi Komponen Gaji MENUNGGU Owner (gaji karyawan tetap 0)");
    const ubahGaji = await jalan(berkas("ubah-gaji.csv", buatCsv([["kode", "nama", "gajiPokok"], [`${AW}-1`, "Budi Impor", "7000000"]])), "pratinjau");
    pastikan(ubahGaji.baris?.[0]?.galat.some((x) => x.includes("Komponen Gaji")) === true, "gaji karyawan lama yang berbeda ditolak impor");
    const s3 = await jalan(berkas("ubah.csv", buatCsv([["kode", "nama", "jabatan"], [`${AW}-1`, "Budi Impor Baru", "Kepala Keuangan"]])), "simpan");
    const budi2 = await db.karyawan.findUniqueOrThrow({ where: { kode: `${AW}-1` } });
    pastikan(s3.tersimpan?.ubah === 1 && budi2.nama === "Budi Impor Baru" && budi2.jabatan === "Kepala Keuangan", "kode yang ada diperbarui (kepala kolom berupa kunci juga dikenali)");
    pastikan(budi2.telepon === "6281234567890" && Number(budi2.gajiPokok) === 0 && budi2.statusPtkp === "K/1" && budi2.departemenId === budi.departemenId && budi2.perusahaanId === "utama", "kolom yang tidak ada di berkas tidak terhapus (HP, gaji, PTKP, departemen tetap)");
    const s3b = await jalan(berkas("ubah-kosong.csv", buatCsv([["kode", "nama", "telepon", "statusPtkp"], [`${AW}-1`, "Budi Impor Baru", "", "TK/1"]])), "simpan");
    const budi3 = await db.karyawan.findUniqueOrThrow({ where: { kode: `${AW}-1` } });
    pastikan(s3b.tersimpan?.ubah === 1 && budi3.telepon === "6281234567890" && budi3.statusPtkp === "TK/1", "sel kosong tidak menghapus data lama; sel terisi memperbarui");
    pastikan((await db.logAktivitas.count({ where: { jenis: "Karyawan", aksi: "IMPOR" } })) === 3, "tiga impor tercatat di log aktivitas");

    console.log("=== 3b. Ganti pemilik dan akses perusahaan lama (temuan tinjau T1 no. 3) ===");
    const kas = await db.akun.findFirstOrThrow({ where: { kasBank: true, kelompok: false, perusahaanId: null } });
    const gajiUji = await db.penggajian.create({ data: { nomor: `GJ-${AW}`, periode: `${AW}-P`, bulan: "2019-01", akunKasId: kas.id, penggunaNama: "uji", perusahaanId: "utama", baris: { create: [{ karyawanId: budi.id, gajiPokok: 1, tunjangan: 0, diterima: 1 }] } } });
    try {
      const pindah = await periksaImporKaryawan(db, [["kode", "nama", "perusahaan"], [`${AW}-1`, "Budi Impor Baru", "TAPUSSA"]], null);
      pastikan(pindah.baris[0].galat.some((x) => x.includes("sudah masuk penggajian")), "impor tidak bisa memindah karyawan yang sudah masuk penggajian perusahaan lain");
      const tanpaAkses = await periksaImporKaryawan(db, [["kode", "nama", "jabatan"], [`${AW}-1`, "Budi Impor Baru", "Staf"]], new Set(["tapussa"]));
      pastikan(tanpaAkses.baris[0].galat.some((x) => x.includes("tidak bisa Anda akses")), "impor ditolak bila karyawan lama milik perusahaan yang tidak bisa diakses");
      const tetap = await periksaImporKaryawan(db, [["kode", "nama", "jabatan"], [`${AW}-1`, "Budi Impor Baru", "Staf"]], new Set(["utama"]));
      pastikan(tetap.baris[0].galat.length === 0 && tetap.baris[0].data?.perusahaanId === undefined, "tanpa kolom perusahaan, pemilik lama tetap dan akses dicek ke pemilik lama");
    } finally {
      await db.barisPenggajian.deleteMany({ where: { penggajianId: gajiUji.id } });
      await db.penggajian.delete({ where: { id: gajiUji.id } });
    }

    console.log("=== 4. Hak ===");
    process.env.UJI_PERAN = "ADMIN";
    try {
      const h = await jalan(berkas("benar.xlsx", buatXlsx(isiBenar)), "pratinjau");
      pastikan(h.galat?.includes("SDM") === true, `Admin tanpa sdm.tulis ditolak (${h.galat})`);
    } finally {
      delete process.env.UJI_PERAN;
    }
    console.log("=== DONE, all impor karyawan checks passed ===");
  } finally {
    await bersihkan();
  }
}

main().then(() => process.exit(0)).catch((err) => { console.error("TEST FAILED", err); process.exit(1); });
