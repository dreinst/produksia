import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { db } from "../src/lib/db";
import { D } from "../src/lib/uang";
import { KODE_GRADE, MARGIN_AWAL, bacaMargin, hitungHargaJualUsulan, isianMargin, teksMargin } from "../src/lib/gradeEvent";
import { simpanMarginGrade, simpanMarginGradeFormulir, tetapkanGradeProyek } from "../src/lib/aksi/gradeEvent";
import { DAFTAR_PERAN, HAK_TERTINGGI_SAJA, hitungHak, punyaHak, type PenggunaSesi } from "../src/lib/hakAkses";
import { barisHakLain, kotakMatriks } from "../src/lib/matriksHakAkses";
import { syaratLogTerlihat } from "../src/lib/log";
import { menuTerlihat } from "../src/lib/menu";
import { ringkasanKeuanganProyek } from "../src/lib/keuanganProyek";
import PanelHargaJualUsulan from "../src/komponen/proyek/PanelHargaJualUsulan";
import HalamanGradeEvent from "../src/app/(aplikasi)/pengaturan/grade-event/page";
import type { PeranPengguna } from "../src/prisma-klien/enums";
import { formulir, jalankan, sebagai } from "./bantuan";

// Pemeriksa lokal melempar galat (bukan process.exit seperti bantuan.ts) supaya blok finally tetap mengembalikan margin
// grade dan membuang data uji saat gagal.
function pastikan(kondisi: unknown, pesan: string): asserts kondisi {
  if (!kondisi) throw new Error(`[FAIL] ${pesan}`);
  console.log(`[ok] ${pesan}`);
}
async function harusDitolak(label: string, fn: () => Promise<unknown>, potongan: string) {
  let pesan: string | null = null;
  try {
    await fn();
  } catch (err) {
    const digest = (err as { digest?: string })?.digest ?? "";
    pesan = (err as { message?: string })?.message ?? String(err);
    if (digest.startsWith("NEXT_REDIRECT") || pesan.includes("static generation store missing")) pesan = null;
  }
  pastikan(pesan !== null && pesan.includes(potongan), `${label} ditolak: "${pesan}"`);
}

/*
 * Grade event (src/lib/gradeEvent.ts, src/lib/aksi/gradeEvent.ts, Pengaturan › Grade Event, panel Harga jual usulan):
 *  1. Rumus murni: margin dari harga jual, pembulatan rupiah, kasus 0%, 20%, 33,33%, biaya 0, margin tidak sah.
 *  2. Hak: grade-event.kelola hanya Superadmin dan Pemilik, terkunci di matriks Hak Akses, menu hanya untuk mereka.
 *  3. Aksi simpan margin: Admin dan Gudang ditolak di server, isian tidak sah ditolak tanpa mengubah data, perubahan
 *     tercatat dengan nilai lama dan baru, formulir usang dan simpan serentak tidak saling menimpa.
 *  4. Penetapan grade proyek: hanya Superadmin dan Pemilik, Proyek.diubahPada tidak bergeser, kosong = hapus grade.
 *  5. Mengubah margin tidak menyentuh data proyek; panel menghitung ulang saat dibuka.
 *  6. Panel: kosong bagi Admin, angka cocok dengan hitungan tangan, keterangan bila grade atau anggaran kosong.
 *  7. Log modul grade-event tidak terlihat bagi Admin; halaman pengaturan mengalihkan Admin ke /tanpa-akses.
 * Data uji berawalan UJGE dan dihapus di awal dan akhir; margin grade dikembalikan ke nilai semula.
 */

const AWALAN = "UJGE";

function sintetis(peran: PeranPengguna): PenggunaSesi {
  return { id: `sintetis-${peran}`, nama: `Sintetis ${peran}`, namaPengguna: `sintetis-${peran}`, email: null, nomorTelepon: null, peran, hak: hitungHak(peran) };
}

/** Semua teks di pohon (tanpa menjalankan komponen anak). */
function teks(node: ReactNode): string {
  const keluar: string[] = [];
  const jalan = (n: ReactNode) => {
    if (n === null || n === undefined || typeof n === "boolean") return;
    if (typeof n === "string" || typeof n === "number") return void keluar.push(String(n));
    if (Array.isArray(n)) return n.forEach(jalan);
    if (!isValidElement(n)) return;
    jalan((n as ReactElement<Record<string, unknown>>).props.children as ReactNode);
  };
  jalan(node);
  return keluar.join(" ").replace(/\s+/g, " ");
}

/** Teks elemen bertanda data-angka=nama di pohon panel. */
function angkaPanel(node: ReactNode, nama: string): string | null {
  let hasil: string | null = null;
  const jalan = (n: ReactNode) => {
    if (hasil !== null) return;
    if (Array.isArray(n)) return n.forEach(jalan);
    if (!isValidElement(n)) return;
    const el = n as ReactElement<Record<string, unknown>>;
    if (el.props["data-angka"] === nama) hasil = teks(el.props.children as ReactNode);
    else jalan(el.props.children as ReactNode);
  };
  jalan(node);
  return hasil;
}

const rp = (n: number) => `Rp ${n.toLocaleString("id-ID", { maximumFractionDigits: 2 })}`;

async function bersihkan() {
  const proyek = await db.proyek.findMany({ where: { kode: { startsWith: AWALAN } }, select: { id: true } });
  const ids = proyek.map((p) => p.id);
  await db.logAktivitas.deleteMany({ where: { OR: [{ entitasId: { in: ids } }, { nomor: { startsWith: AWALAN } }] } });
  await db.barisAnggaranProyek.deleteMany({ where: { proyekId: { in: ids } } });
  await db.proyek.deleteMany({ where: { id: { in: ids } } });
  await db.kategoriAnggaran.deleteMany({ where: { namaKunci: { startsWith: AWALAN.toLowerCase() } } });
}

async function marginSekarang(): Promise<Record<string, string>> {
  const g = await db.gradeEvent.findMany({ orderBy: { kode: "asc" } });
  return Object.fromEntries(g.map((x) => [x.kode, D(x.margin).toString()]));
}

/** Formulir margin seperti yang dikirim halaman: margin baru dan nilai lama saat dibuka. */
function formMargin(baru: Record<string, string>, lama: Record<string, string>): FormData {
  const isian: Record<string, string> = {};
  for (const k of KODE_GRADE) {
    isian[`margin-${k}`] = baru[k];
    isian[`lama-${k}`] = isianMargin(lama[k]);
  }
  return formulir(isian);
}

async function main() {
  await bersihkan();
  const awal = await marginSekarang();
  const barisAwal = await db.gradeEvent.findMany();
  pastikan(KODE_GRADE.every((k) => awal[k] !== undefined), `keempat grade ada di basis data (${KODE_GRADE.map((k) => `${k} ${awal[k]}`).join(", ")})`);
  const idLogAwal = new Set((await db.logAktivitas.findMany({ where: { modul: "grade-event" }, select: { id: true } })).map((l) => l.id));

  try {
    console.log("=== 1. Rumus murni ===");
    const h20 = hitungHargaJualUsulan(1_000_000, 20);
    pastikan(h20.hargaJual.eq(1_250_000) && h20.labaKotor.eq(250_000), "biaya 1.000.000 margin 20%: harga jual 1.250.000, laba kotor 250.000");
    const h0 = hitungHargaJualUsulan(1_000_000, 0);
    pastikan(h0.hargaJual.eq(1_000_000) && h0.labaKotor.eq(0), "margin 0%: harga jual sama dengan biaya");
    const h33 = hitungHargaJualUsulan(1_000_000, "33.33");
    pastikan(h33.hargaJual.eq(1_499_925) && h33.labaKotor.eq(499_925), `margin 33,33%: 1.000.000 / 0,6667 = 1.499.925,0037 dibulatkan 1.499.925 (${h33.hargaJual.toString()})`);
    const hNol = hitungHargaJualUsulan(0, 20);
    pastikan(hNol.hargaJual.eq(0) && hNol.labaKotor.eq(0), "biaya 0: harga jual 0, laba 0");
    const hSen = hitungHargaJualUsulan("1234567.89", 15);
    pastikan(hSen.hargaJual.eq(1_452_433) && hSen.labaKotor.eq("217865.11"), `biaya bersen 1.234.567,89 margin 15%: 1.452.432,81 dibulatkan 1.452.433, laba 217.865,11 (${hSen.hargaJual}, ${hSen.labaKotor})`);
    pastikan(hitungHargaJualUsulan(1, 60).hargaJual.eq(3) && hitungHargaJualUsulan(1, 50).hargaJual.eq(2), "pembulatan setengah ke atas (1 / 0,4 = 2,5 menjadi 3)");
    const hBesar = hitungHargaJualUsulan("10000000000000", "99.99");
    pastikan(hBesar.hargaJual.eq("100000000000000000"), `biaya batas 10 triliun margin 99,99% tetap persis (${hBesar.hargaJual.toString()})`);
    for (const [m, potongan] of [[100, "kurang dari 100"], [150, "kurang dari 100"], [-5, "negatif"], ["12.345", "dua angka"]] as const) {
      let pesan = "";
      try {
        hitungHargaJualUsulan(1_000_000, m);
      } catch (e) {
        pesan = (e as Error).message;
      }
      pastikan(pesan.includes(potongan), `margin ${m} ditolak rumus: "${pesan}"`);
    }
    let pesanBiaya = "";
    try {
      hitungHargaJualUsulan(-1, 20);
    } catch (e) {
      pesanBiaya = (e as Error).message;
    }
    pastikan(pesanBiaya.includes("negatif"), "biaya negatif ditolak rumus");
    pastikan(bacaMargin("20").eq(20) && bacaMargin("33,33").eq("33.33") && bacaMargin("7.5%").eq("7.5") && bacaMargin(" 0 ").eq(0) && bacaMargin("99,99").eq("99.99"), "bacaMargin menerima 20, 33,33, 7.5%, 0, 99,99");
    for (const [isi, potongan] of [["", "wajib"], ["-1", "negatif"], ["100", "kurang dari 100"], ["100,00", "kurang dari 100"], ["250", "kurang dari 100"], ["12,345", "dua angka"], ["abc", "harus angka"], ["1.000,5", "harus angka"], ["1e1", "harus angka"]] as const) {
      let pesan = "";
      try {
        bacaMargin(isi);
      } catch (e) {
        pesan = (e as Error).message;
      }
      pastikan(pesan.includes(potongan), `isian margin "${isi}" ditolak: "${pesan}"`);
    }
    pastikan(teksMargin("33.33") === "33,33%" && teksMargin(20) === "20%" && isianMargin("12.50") === "12,5", "tampilan margin 33,33% dan 20%, isian 12,5");
    pastikan(JSON.stringify(MARGIN_AWAL) === JSON.stringify({ A: 20, B: 15, C: 10, D: 5 }), "nilai awal acuan A 20, B 15, C 10, D 5");

    console.log("=== 2. Hak dan menu ===");
    const pemegang = DAFTAR_PERAN.filter((p) => punyaHak(p, "grade-event.kelola"));
    pastikan(pemegang.join() === "SUPERADMIN,PEMILIK", `hanya Superadmin dan Pemilik memegang grade-event.kelola (${pemegang.join(", ")})`);
    pastikan(HAK_TERTINGGI_SAJA.includes("grade-event.kelola"), "grade-event.kelola termasuk HAK_TERTINGGI_SAJA");
    pastikan(!kotakMatriks().includes("grade-event.kelola") && barisHakLain().find((b) => b.hak === "grade-event.kelola")?.terkunci === true, "kotak grade-event.kelola terkunci di matriks Hak Akses (tidak bisa diberikan ke Admin)");
    const adaMenu = (p: PeranPengguna) => menuTerlihat(sintetis(p)).pengaturan.some((l) => l.href === "/pengaturan/grade-event");
    pastikan(adaMenu("SUPERADMIN") && adaMenu("PEMILIK") && DAFTAR_PERAN.filter((p) => p !== "SUPERADMIN" && p !== "PEMILIK").every((p) => !adaMenu(p)), "tautan Grade Event hanya di menu Superadmin dan Pemilik");

    console.log("=== 3. Data uji ===");
    const kategori = await db.kategoriAnggaran.create({ data: { nama: `${AWALAN} Produksi`, namaKunci: `${AWALAN.toLowerCase()} produksi` } });
    const proyek = await db.proyek.create({ data: { kode: `${AWALAN}-1`, nama: "Uji grade event", nilaiKontrak: D(5_000_000) } });
    const proyekKosong = await db.proyek.create({ data: { kode: `${AWALAN}-2`, nama: "Uji grade tanpa anggaran" } });
    await db.barisAnggaranProyek.createMany({
      data: [
        { proyekId: proyek.id, kategoriId: kategori.id, deskripsi: "Panggung", rencana: D("750000.50") },
        { proyekId: proyek.id, kategoriId: kategori.id, deskripsi: "Sound", rencana: D("249999.50") },
      ],
    });
    const ringkas = await ringkasanKeuanganProyek(db, proyek.id);
    pastikan(ringkas !== null && ringkas.ringkasan.anggaran.eq(1_000_000), `total anggaran dari ringkasanKeuanganProyek = jumlah rencana 1.000.000 (${ringkas?.ringkasan.anggaran})`);
    const proyekAwal = await db.proyek.findUniqueOrThrow({ where: { id: proyek.id }, select: { diubahPada: true, nilaiKontrak: true } });

    console.log("=== 4. Penolakan di server untuk Admin dan Gudang ===");
    for (const nama of ["admin", "gudang"]) {
      await sebagai(nama, () => harusDitolak(`${nama}: simpan margin`, () => simpanMarginGrade(formMargin({ ...awal, A: "30" }, awal)), "tidak punya hak"));
      await sebagai(nama, () => harusDitolak(`${nama}: tetapkan grade proyek`, () => tetapkanGradeProyek(proyek.id, formulir({ grade: "A" })), "tidak punya hak"));
      const lewatFormulir = await sebagai(nama, () => simpanMarginGradeFormulir({ galat: null }, formMargin({ ...awal, A: "30" }, awal)));
      pastikan(lewatFormulir.galat?.includes("tidak punya hak") === true, `${nama}: aksi formulir mengembalikan galat hak ("${lewatFormulir.galat}")`);
      await sebagai(nama, () => harusDitolak(`${nama}: buka halaman Grade Event`, async () => {
        try {
          await HalamanGradeEvent();
        } catch (e) {
          const digest = (e as { digest?: string }).digest ?? "";
          if (digest.startsWith("NEXT_REDIRECT")) throw new Error(`dialihkan ${digest.split(";")[2] ?? digest}`);
          throw e;
        }
      }, "/tanpa-akses?hak=grade-event.kelola"));
    }
    pastikan(JSON.stringify(await marginSekarang()) === JSON.stringify(awal) && (await db.gradeProyek.count({ where: { proyekId: proyek.id } })) === 0, "margin dan grade proyek tidak berubah sesudah penolakan");

    console.log("=== 5. Isian margin tidak sah ===");
    for (const [isi, potongan] of [["100", "kurang dari 100"], ["-5", "negatif"], ["12,345", "dua angka"], ["", "wajib"], ["dua puluh", "harus angka"]] as const) {
      await sebagai("owner", () => harusDitolak(`Pemilik: margin A "${isi}"`, () => simpanMarginGrade(formMargin({ ...awal, A: isi }, awal)), potongan));
    }
    pastikan(JSON.stringify(await marginSekarang()) === JSON.stringify(awal), "margin tidak berubah sesudah isian tidak sah");

    console.log("=== 6. Simpan margin, log, formulir usang, serentak ===");
    const baru = { ...awal, A: "22,5" };
    await sebagai("owner", () => jalankan("Pemilik menyimpan margin A 22,5", () => simpanMarginGrade(formMargin(baru, awal))));
    const s1 = await marginSekarang();
    pastikan(s1.A === "22.5" && KODE_GRADE.filter((k) => k !== "A").every((k) => s1[k] === awal[k]), "hanya margin A berubah menjadi 22,5");
    const logA = await db.logAktivitas.findFirst({ where: { modul: "grade-event", jenis: "Grade Event", entitasId: "A", id: { notIn: [...idLogAwal] } }, orderBy: { waktu: "desc" } });
    const metaA = logA?.meta as { lama?: string; baru?: string } | null;
    pastikan(logA !== null && metaA?.lama === awal.A && metaA?.baru === "22.5" && logA.keterangan === `Margin grade A: ${teksMargin(awal.A)} menjadi 22,5%` && logA.penggunaId !== null, `log mencatat nilai lama dan baru ("${logA?.keterangan}")`);
    pastikan((await db.logAktivitas.count({ where: { modul: "grade-event", jenis: "Grade Event", id: { notIn: [...idLogAwal] } } })) === 1, "satu baris log per grade yang berubah");
    const g = await db.gradeEvent.findUniqueOrThrow({ where: { kode: "A" } });
    pastikan(g.diubahOlehNama !== null && g.diubahOlehId !== null, `pengubah terakhir dicatat (${g.diubahOlehNama})`);
    await sebagai("owner", () => harusDitolak("formulir usang (dibuka sebelum A diubah)", () => simpanMarginGrade(formMargin({ ...awal, A: "25" }, awal)), "sudah diubah pengguna lain"));
    await sebagai("owner", () => harusDitolak("simpan tanpa perubahan", () => simpanMarginGrade(formMargin(s1, s1)), "Belum ada margin yang diubah"));
    const serentak = await sebagai("owner", () => Promise.allSettled([simpanMarginGrade(formMargin({ ...s1, B: "16" }, s1)), simpanMarginGrade(formMargin({ ...s1, B: "17" }, s1))]));
    // revalidatePath melempar galat di luar permintaan HTTP sesudah data tersimpan: itu dihitung berhasil (seperti jalankan)
    const ditolak = serentak
      .filter((x) => x.status === "rejected")
      .map((x) => String((x as PromiseRejectedResult).reason?.message ?? ""))
      .filter((m) => !m.includes("static generation store missing") && !m.includes("outside a request scope"));
    const s2 = await marginSekarang();
    pastikan(ditolak.length === 1 && ditolak[0].includes("sudah diubah pengguna lain") && (s2.B === "16" || s2.B === "17"), `dua simpan serentak dari formulir yang sama: satu masuk (B ${s2.B}), satu ditolak usang`);
    await sebagai("superadmin", () => jalankan("Superadmin juga boleh menyimpan margin", () => simpanMarginGrade(formMargin({ ...s2, D: "6" }, s2))));
    pastikan((await marginSekarang()).D === "6", "margin D menjadi 6 oleh Superadmin");

    console.log("=== 7. Penetapan grade proyek ===");
    await sebagai("owner", () => harusDitolak("grade E", () => tetapkanGradeProyek(proyek.id, formulir({ grade: "E" })), "Pilih grade A, B, C, atau D"));
    await sebagai("owner", () => harusDitolak("proyek tidak ada", () => tetapkanGradeProyek("tidak-ada", formulir({ grade: "A" })), "tidak ditemukan"));
    await sebagai("owner", () => jalankan("Pemilik menetapkan grade A", () => tetapkanGradeProyek(proyek.id, formulir({ grade: "A" }))));
    pastikan((await db.gradeProyek.findUnique({ where: { proyekId: proyek.id } }))?.kode === "A", "grade proyek A tersimpan");
    await sebagai("owner", () => harusDitolak("grade sama", () => tetapkanGradeProyek(proyek.id, formulir({ grade: "A" })), "sudah A"));
    const logGrade = await db.logAktivitas.findFirst({ where: { modul: "grade-event", jenis: "Grade Proyek", entitasId: proyek.id }, orderBy: { waktu: "desc" } });
    pastikan(logGrade?.keterangan === `Grade proyek ${AWALAN}-1: belum digrade menjadi A` && logGrade.perusahaanId === "utama", `log grade proyek ("${logGrade?.keterangan}")`);
    const proyekSesudah = await db.proyek.findUniqueOrThrow({ where: { id: proyek.id }, select: { diubahPada: true, nilaiKontrak: true } });
    pastikan(proyekSesudah.diubahPada.getTime() === proyekAwal.diubahPada.getTime() && D(proyekSesudah.nilaiKontrak).eq(5_000_000), "Proyek.diubahPada dan nilaiKontrak tidak berubah oleh grade");

    console.log("=== 8. Panel harga jual usulan ===");
    pastikan((await PanelHargaJualUsulan({ proyekId: proyek.id, anggaran: D(1_000_000), pengguna: sintetis("ADMIN") })) === null, "panel kosong bagi Admin");
    pastikan((await PanelHargaJualUsulan({ proyekId: proyek.id, anggaran: D(1_000_000), pengguna: sintetis("GUDANG") })) === null, "panel kosong bagi Gudang");
    const marginA = D((await db.gradeEvent.findUniqueOrThrow({ where: { kode: "A" } })).margin);
    const tangan = Math.round(1_000_000 / (1 - Number(marginA.toString()) / 100));
    const panelPemilik = await PanelHargaJualUsulan({ proyekId: proyek.id, anggaran: ringkas!.ringkasan.anggaran, pengguna: sintetis("PEMILIK") });
    pastikan(angkaPanel(panelPemilik, "biaya") === rp(1_000_000) && angkaPanel(panelPemilik, "grade") === `Grade A · ${teksMargin(marginA)}`, `panel Pemilik: biaya ${angkaPanel(panelPemilik, "biaya")}, ${angkaPanel(panelPemilik, "grade")}`);
    pastikan(angkaPanel(panelPemilik, "harga-jual") === rp(tangan) && angkaPanel(panelPemilik, "laba-kotor") === rp(tangan - 1_000_000), `harga jual ${angkaPanel(panelPemilik, "harga-jual")} = hitungan tangan 1.000.000 / (1 - ${teksMargin(marginA)}) = ${rp(tangan)}`);

    console.log("=== 9. Mengubah margin tidak menyentuh data proyek ===");
    const sebelumUbah = await db.gradeProyek.findUniqueOrThrow({ where: { proyekId: proyek.id } });
    const s3 = await marginSekarang();
    await sebagai("owner", () => jalankan("Pemilik mengubah margin A menjadi 30", () => simpanMarginGrade(formMargin({ ...s3, A: "30" }, s3))));
    const sesudahUbah = await db.gradeProyek.findUniqueOrThrow({ where: { proyekId: proyek.id } });
    const proyekSesudahMargin = await db.proyek.findUniqueOrThrow({ where: { id: proyek.id }, select: { diubahPada: true, nilaiKontrak: true } });
    pastikan(sesudahUbah.kode === "A" && sesudahUbah.diubahPada.getTime() === sebelumUbah.diubahPada.getTime() && proyekSesudahMargin.diubahPada.getTime() === proyekAwal.diubahPada.getTime() && D(proyekSesudahMargin.nilaiKontrak).eq(5_000_000), "grade proyek, Proyek.diubahPada, dan nilaiKontrak tetap sesudah margin diubah");
    const panelBaru = await PanelHargaJualUsulan({ proyekId: proyek.id, anggaran: ringkas!.ringkasan.anggaran, pengguna: sintetis("PEMILIK") });
    pastikan(angkaPanel(panelBaru, "harga-jual") === rp(1_428_571) && angkaPanel(panelBaru, "laba-kotor") === rp(428_571), `panel dihitung ulang dengan margin 30%: 1.000.000 / 0,7 = 1.428.571,43 dibulatkan ${angkaPanel(panelBaru, "harga-jual")}`);

    console.log("=== 10. Keterangan grade atau anggaran kosong ===");
    const panelTanpaGrade = await PanelHargaJualUsulan({ proyekId: proyekKosong.id, anggaran: D(0), pengguna: sintetis("SUPERADMIN") });
    pastikan(angkaPanel(panelTanpaGrade, "harga-jual") === "-" && teks(panelTanpaGrade).includes("belum digrade dan anggarannya masih kosong"), "proyek tanpa grade dan tanpa anggaran: keterangan, bukan Rp 0");
    await sebagai("owner", () => jalankan("grade B untuk proyek tanpa anggaran", () => tetapkanGradeProyek(proyekKosong.id, formulir({ grade: "B" }))));
    const panelTanpaAnggaran = await PanelHargaJualUsulan({ proyekId: proyekKosong.id, anggaran: D(0), pengguna: sintetis("SUPERADMIN") });
    pastikan(angkaPanel(panelTanpaAnggaran, "biaya") === "Belum ada anggaran" && angkaPanel(panelTanpaAnggaran, "harga-jual") === "-" && teks(panelTanpaAnggaran).includes("Anggaran proyek masih kosong"), "grade ada tetapi anggaran kosong: keterangan anggaran");
    await sebagai("owner", () => jalankan("grade dikosongkan", () => tetapkanGradeProyek(proyek.id, formulir({ grade: "" }))));
    pastikan((await db.gradeProyek.count({ where: { proyekId: proyek.id } })) === 0, "isian kosong menghapus grade proyek");
    const panelDihapus = await PanelHargaJualUsulan({ proyekId: proyek.id, anggaran: D(1_000_000), pengguna: sintetis("PEMILIK") });
    pastikan(teks(panelDihapus).includes("Proyek ini belum digrade. Pilih grade"), "anggaran ada tetapi belum digrade: keterangan grade");

    console.log("=== 11. Log dan halaman ===");
    const logBaru = await db.logAktivitas.findMany({ where: { modul: "grade-event", id: { notIn: [...idLogAwal] } }, select: { id: true } });
    const terlihat = async (p: PenggunaSesi) => db.logAktivitas.count({ where: { AND: [syaratLogTerlihat(p, null), { id: { in: logBaru.map((l) => l.id) } }] } });
    pastikan(logBaru.length >= 6 && (await terlihat(sintetis("ADMIN"))) === 0 && (await terlihat(sintetis("PEMILIK"))) === logBaru.length, `${logBaru.length} catatan grade-event: Admin tidak melihat satu pun, Pemilik melihat semua`);
    const halaman = await sebagai("owner", () => HalamanGradeEvent());
    const isiHalaman = teks(halaman as ReactNode);
    pastikan(isiHalaman.includes("Margin per grade") && isiHalaman.includes("Riwayat perubahan margin"), "halaman Grade Event terbuka untuk Pemilik");
  } finally {
    // kembalikan margin semula (langsung ke basis data, tanpa log) dan buang data uji
    for (const b of barisAwal) await db.gradeEvent.update({ where: { kode: b.kode }, data: { margin: b.margin, diubahOlehId: b.diubahOlehId, diubahOlehNama: b.diubahOlehNama, diubahPada: b.diubahPada } });
    await db.logAktivitas.deleteMany({ where: { modul: "grade-event", id: { notIn: [...idLogAwal] } } });
    await bersihkan();
  }
  pastikan(JSON.stringify(await marginSekarang()) === JSON.stringify(awal), "margin dikembalikan ke nilai semula");
  pastikan((await db.proyek.count({ where: { kode: { startsWith: AWALAN } } })) === 0, "data uji dibersihkan");
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
