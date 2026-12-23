import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { D } from "../src/lib/uang";
import { ambilPengaturanPerusahaan } from "../src/lib/pengaturanPerusahaan";
import { catatanTanpaHarga, gabungCatatan } from "../src/lib/catatanAnggaran";
import { saranBarang } from "../src/lib/contohRab";
import { hitungResmi, type ButirPotret } from "../src/lib/persetujuanAcuan";
import { barangUntukTim, barisTabel, hitungKaki, hurufBagian, usulanSkala, type Barang, type TabelRancangan } from "../src/lib/tabelRab";
import {
  ajukanRancangan, batalkanPenerapan, buatRancangan, hapusRancangan, kembalikanRancangan, revisiRancangan, setujuiRancangan, simpanRancangan, simpanTabelRancangan, tarikRancangan, terapkanRancangan, type KirimanTabelRancangan,
} from "../src/lib/aksi/acuanEvent";
import { ubahBarisAnggaran } from "../src/lib/aksi/anggaranProyek";
import { formulir, harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";
import { AWALAN, HARGA_RAHASIA, JENIS_UJI, KUNCI_CONTOH, bersihkanAcuanUji, formRancangan, formTabel, isiAcuanUji, isiContohUji } from "./data-uji-acuan";

/*
 * Rancangan berbentuk tabel RAB:
 *  1. Hitungan murni: Management Fee, PPN, huruf bagian, qty x freq, usulan qty.
 *  2. Membuat dari RAB contoh dan dari tabel kosong, dan yang boleh diterima Admin.
 *  3. Menyimpan: tambah, gandakan, pindah, hapus; kiriman harga dari Admin diabaikan di tiap status.
 *  4. Dua pengguna menyimpan atau menyetujui bersamaan.
 *  5. Potret, penerapan, pembatalan, revisi. Fee dan PPN tidak menjadi baris biaya dan nilai kontrak tidak berubah.
 *  6. Catatan anggaran tanpa harga untuk peran tanpa grade-event.kelola.
 */
async function main() {
  // 1. hitungan murni
  const k1 = hitungKaki(1_000_000, 10, 11);
  pastikan(k1.fee === 100_000 && k1.subTotal === 1_100_000 && k1.ppn === 121_000 && k1.grandTotal === 1_221_000, "Fee 10% dan PPN 11% dari Rp 1.000.000 menjadi Rp 1.221.000");
  let beda = 0;
  for (let i = 0; i < 100_000; i++) {
    const total = Math.round(Math.random() * 10 ** (3 + (i % 9)) * 100) / 100, fee = Math.round(Math.random() * 3000) / 100, ppn = [0, 1.1, 2.5, 11, 12][i % 5];
    const h = hitungKaki(total, fee, ppn);
    const f = D(total).times(fee).div(100).toDecimalPlaces(0, 4), sub = D(total).plus(f), p = sub.times(ppn).div(100).toDecimalPlaces(0, 4);
    if (!f.eq(h.fee) || !sub.eq(D(h.subTotal)) || !p.eq(h.ppn) || !sub.plus(p).eq(D(h.grandTotal))) beda++;
  }
  pastikan(beda === 0, "100.000 hitungan fee dan PPN acak sama dengan hitungan desimal");
  pastikan(hitungKaki(0, 10, 11).grandTotal === 0 && hitungKaki(500, 0, 0).grandTotal === 500, "Persentase 0 dan total 0 tetap terhitung");
  pastikan(hurufBagian(0) === "A" && hurufBagian(25) === "Z" && hurufBagian(26) === "AA" && hurufBagian(39) === "AN", "Huruf bagian berlanjut ke AA sesudah Z");

  await bersihkanAcuanUji();
  const marginAwal = (await db.gradeEvent.findUniqueOrThrow({ where: { kode: "A" } })).margin;
  try {
    const { proyekId } = await isiAcuanUji();
    await isiContohUji();
    const terbaru = () => db.rancanganEvent.findFirstOrThrow({ where: { jenis: JENIS_UJI }, orderBy: { dibuatPada: "desc" } });

    // 2. membuat
    await sebagai("gudang", () => harusDitolak("Gudang tidak bisa membuat rancangan", () => buatRancangan(formTabel(KUNCI_CONTOH)), ""));
    await sebagai("admin", () => harusDitolak("RAB contoh yang tidak ada ditolak", () => buatRancangan(formTabel("tidak-ada")), "Pilih RAB contoh"));
    await sebagai("admin", () => jalankan("Admin mulai dari tabel kosong", () => buatRancangan(formTabel(""))));
    const kosong = await terbaru();
    pastikan((kosong.butir as unknown[]).length === 0 && (kosong.tabel as unknown as TabelRancangan).bagian.length === 1, "Tabel kosong punya satu bagian tanpa barang");
    await sebagai("admin", () => harusDitolak("Tabel kosong belum bisa diajukan", () => ajukanRancangan(kosong.id, kosong.versi), "Belum ada"));
    await sebagai("admin", () => jalankan("Tabel kosong dihapus", () => hapusRancangan(kosong.id, kosong.versi)));
    await sebagai("admin", () => jalankan("Admin mulai dari RAB contoh", () => buatRancangan(formTabel(KUNCI_CONTOH))));
    const { id } = await terbaru();
    const ambil = () => db.rancanganEvent.findUniqueOrThrow({ where: { id } });
    const isi = async () => barisTabel((await ambil()).butir);
    const awal = await ambil();
    const pengaturan = await ambilPengaturanPerusahaan(db, awal.perusahaanId);
    pastikan(Number(awal.feePersen) === 10 && awal.ppnPersen.equals(pengaturan.tarifPpnPersen), "Fee bawaan 10% dan PPN mengikuti tarif perusahaan");
    let b = await isi();
    pastikan(b.length === 4 && b[0].jumlah === 6 && b[2].jumlah === 30 && b.every((x) => x.jumlah === x.qty * x.freq), "Empat barang contoh tersalin, jumlah = qty x freq, skala rancangan tidak mengubah qty");
    pastikan(b[0].harga?.median === 616161 && b[3].harga === null, "NET contoh tersimpan di server, barang tanpa NET tetap kosong");
    const usul = usulanSkala(b, (awal.tabel as unknown as TabelRancangan).contoh, { peserta: 500, hari: 2, titik: 5 });
    pastikan(usul.some((u) => u.nama.startsWith("Medali") && u.kolom === "qty" && u.sesudah === 500) && usul.some((u) => u.nama.startsWith("Gerbang") && u.kolom === "freq" && u.sesudah === 2) && !usul.some((u) => u.nama.startsWith("Medis")), "Usulan qty: medali ikut peserta, gerbang ikut hari, medis tidak diusulkan");
    const teksTim = JSON.stringify(b.map(barangUntukTim));
    pastikan(!HARGA_RAHASIA.some((a) => teksTim.includes(a)) && !/harga|net|jualLama|cek/i.test(Object.keys(barangUntukTim(b[0])).join()), "Barang untuk Admin tidak memuat harga, NET, harga jual lama, dan catatan pemeriksaan");
    const saran = JSON.stringify(await saranBarang(db, JENIS_UJI));
    pastikan(saran.includes("Marshal rute uji") && !HARGA_RAHASIA.some((a) => saran.includes(a)), "Saran nama barang tidak memuat harga");

    // 3. menyimpan
    const kirim = async (ubah: (b: KirimanTabelRancangan["barang"], k: KirimanTabelRancangan) => KirimanTabelRancangan["barang"] = (x) => x, lain: Partial<KirimanTabelRancangan> = {}): Promise<KirimanTabelRancangan> => {
      const x = await ambil();
      const k: KirimanTabelRancangan = {
        versi: x.versi, nama: x.nama, peserta: x.peserta, hari: x.hari, titik: x.titik, tanggalAcara: "2027-05-09", dasarHarga: x.dasarHarga, gradeKode: x.gradeKode ?? "", feePersen: Number(x.feePersen), ppnPersen: Number(x.ppnPersen),
        bagian: (x.tabel as unknown as TabelRancangan).bagian,
        barang: barisTabel(x.butir).map((y: Barang) => ({ kunci: y.kunci, bagian: y.bagian, nama: y.nama, ukuran: y.ukuran, qty: y.qty, satuan: y.satuan, freq: y.freq, satuanFreq: y.satuanFreq, vendor: y.vendor, kategori: y.kategori, catatan: y.catatan, netIsi: y.netIsi })),
      };
      const jadi = { ...k, ...lain };
      return { ...jadi, barang: ubah(jadi.barang, jadi) };
    };
    const simpan = async (siapa: string, label: string, ubah?: Parameters<typeof kirim>[0], lain?: Parameters<typeof kirim>[1]) => { const k = await kirim(ubah, lain); await sebagai(siapa, () => jalankan(label, () => simpanTabelRancangan(id, k))); };

    const sebelumLama = await ambil();
    await sebagai("admin", () => harusDitolak("Simpan bentuk lama ditolak untuk rancangan tabel", () => simpanRancangan(id, { versi: sebelumLama.versi, nama: "x", peserta: 1, hari: 1, titik: 1, tanggalAcara: "", butir: [] }), "berbentuk tabel"));
    await simpan("admin", "Admin menyisipkan harga, grade, dan persen di kiriman", (x) => x.map((y) => ({ ...y, netIsi: 1, harga: { median: 1 }, jualLama: 1, cek: "palsu" }) as typeof y), { gradeKode: "D", dasarHarga: "terendah", feePersen: 0, ppnPersen: 0 });
    let r = await ambil();
    b = barisTabel(r.butir);
    pastikan(b.every((x) => x.netIsi === null && x.cek !== "palsu" && x.jualLama !== 1) && b[0].harga?.median === 616161 && r.gradeKode === null && r.dasarHarga === "median" && Number(r.feePersen) === 10 && r.ppnPersen.equals(pengaturan.tarifPpnPersen), "Semua harga, grade, dan persen dari Admin diabaikan");
    await simpan("admin", "Admin menambah, menggandakan, memindah, dan menghapus", (x) => [
      { ...x[1], bagian: "b2" }, x[0], { ...x[0], kunci: "tambahan-salin", salinDari: x[0].kunci, qty: 1 },
      { ...x[2], kunci: "tambahan-sama", nama: "marshal RUTE uji", qty: 2 }, { ...x[2], kunci: "tambahan-baru", nama: "Barang belum pernah ada", qty: 2 }, x[2],
    ], { bagian: [{ id: "b2", judul: "Kru uji" }, { id: "b1", judul: "Area start uji" }, { id: "b-baru", judul: "Bagian baru" }] });
    b = await isi();
    pastikan(b.length === 6 && b[0].kunci === "rab-2" && b.at(-1)!.kunci === "tambahan-salin" && !b.some((x) => x.kunci === "rab-4"), "Urutan mengikuti bagian, barang terhapus hilang");
    const cari = (k: string) => b.find((x) => x.kunci === k)!;
    pastikan(cari("tambahan-salin").harga?.median === 616161 && cari("tambahan-sama").harga?.median === 71027 && cari("tambahan-baru").harga === null, "NET salinan ikut asalnya, nama yang sama mendapat NET dari RAB contoh, nama baru kosong");
    const tolak = async (label: string, potongan: string, ubah: Parameters<typeof kirim>[0], lain?: Parameters<typeof kirim>[1], siapa = "admin") => { const k = await kirim(ubah, lain); await sebagai(siapa, () => harusDitolak(label, () => simpanTabelRancangan(id, k), potongan)); };
    await tolak("Qty 0 ditolak", "Qty", (x) => x.map((y, i) => (i ? y : { ...y, qty: 0 })));
    await tolak("Nama kosong ditolak", "wajib diisi", (x) => x.map((y, i) => (i ? y : { ...y, nama: " " })));
    await tolak("Kunci ganda ditolak", "tidak terbaca", (x) => [...x, x[0]]);
    await tolak("Barang di bagian yang tidak ada ditolak", "tidak terbaca", (x) => x.map((y) => ({ ...y, bagian: "b99" })));
    await tolak("Tanpa bagian ditolak", "satu bagian", () => [], { bagian: [] });
    await tolak("Fee di atas 100% ditolak", "Management Fee", (x) => x, { feePersen: 101 }, "owner");
    await sebagai("gudang", async () => harusDitolak("Gudang tidak bisa menyimpan", async () => simpanTabelRancangan(id, await kirim()), ""));

    // 4. bersamaan
    const kembar = await kirim();
    const hasil = await sebagai("admin", () => Promise.allSettled(Array.from({ length: 10 }, (_, i) => simpanTabelRancangan(id, { ...kembar, nama: `${AWALAN} Tabel ${i}` }))));
    const usang = hasil.filter((h) => h.status === "rejected" && /sudah diubah pengguna lain/.test(String(h.reason?.message))).length;
    r = await ambil();
    pastikan(usang === 9 && r.versi === kembar.versi + 1, "Sepuluh simpanan serentak dari versi yang sama: satu masuk, sembilan ditolak");
    await simpan("owner", "Pemilik mengisi NET, grade, fee, dan PPN", (x) => x.map((y) => (y.kunci === "tambahan-baru" ? { ...y, netIsi: 626262 } : y)), { gradeKode: "A", feePersen: 12.5, ppnPersen: 2.5, nama: `${AWALAN} Tabel` });
    r = await ambil();
    const dilihat = hitungResmi(barisTabel(r.butir), "median", marginAwal);
    const kirimanAdmin = await kirim();
    const [setuju, simpanan] = await Promise.allSettled([sebagai("owner", () => setujuiRancangan(id, r.versi, dilihat.totalHarga.toNumber())), (async () => { await new Promise((s) => setTimeout(s, 5)); return sebagai("admin", () => simpanTabelRancangan(id, { ...kirimanAdmin, barang: kirimanAdmin.barang.slice(1) })); })()]);
    const galat = (h: PromiseSettledResult<unknown>) => (h.status === "rejected" && !/static generation store/.test(String(h.reason?.message)) ? String(h.reason?.message) : null);
    pastikan([galat(setuju), galat(simpanan)].filter(Boolean).length === 1, "Setujui dan simpan serentak: hanya satu yang berhasil");
    r = await ambil();
    if (r.statusPersetujuan !== "DISETUJUI") {
      await simpan("owner", "Isi tabel dipulihkan", () => kirimanAdmin.barang, { feePersen: 12.5, ppnPersen: 2.5 });
      r = await ambil();
      await sebagai("owner", () => jalankan("Pemilik menyetujui", () => setujuiRancangan(id, r.versi, dilihat.totalHarga.toNumber())));
    }

    // 5. potret, penerapan, pembatalan, revisi
    const potret = await db.persetujuanRancangan.findFirstOrThrow({ where: { rancanganId: id }, orderBy: { versi: "desc" } });
    const butir = potret.butir as unknown as ButirPotret[];
    const total = butir.reduce((t, x) => t.plus(D(x.hargaSatuan).times(x.qty!).times(x.freq!)), D(0));
    const kaki = hitungKaki(potret.totalHarga.toNumber(), 12.5, 2.5);
    pastikan(butir.length === 6 && potret.totalHarga.eq(total), "Total potret = jumlah qty x freq x harga satuan resmi");
    pastikan(Number(potret.feePersen) === 12.5 && Number(potret.ppnPersen) === 2.5 && potret.totalFee!.eq(kaki.fee) && potret.totalPpn!.eq(kaki.ppn) && !!potret.tabel, "Fee, PPN, dan bagian terkunci di potret");
    for (const s of ["admin", "owner"]) await tolak(`${s} tidak bisa mengubah sesudah disetujui`, "sudah disetujui", (x) => x, {}, s);
    await harusDitolak("Potret tidak bisa diubah", () => db.persetujuanRancangan.update({ where: { id: potret.id }, data: { feePersen: 1 } }), "");
    const proyekSebelum = await db.proyek.findUniqueOrThrow({ where: { id: proyekId } });
    const versi = async () => (await ambil()).versi;
    await sebagai("admin", () => harusDitolak("Admin tidak bisa menerapkan", async () => terapkanRancangan(id, await versi(), proyekId, true), ""));
    await sebagai("owner", () => jalankan("Pemilik menerapkan", async () => terapkanRancangan(id, await versi(), proyekId, true)));
    const baris = await db.barisAnggaranProyek.findMany({ where: { kunciSumber: { startsWith: `acuan:${id}:` } } });
    pastikan(baris.length === 6 && baris.reduce((t, x) => t.plus(x.rencana), D(0)).eq(potret.totalNet) && !baris.some((x) => /fee|ppn/i.test(x.deskripsi)), "Enam baris biaya dengan total NET potret, tanpa baris fee dan PPN");
    pastikan(baris.some((x) => x.catatan?.includes("Ukuran 6*4 M") && x.catatan.includes("Volume 2 Unit x 3 Hari")), "Ukuran, qty, dan freq terbaca di catatan anggaran");
    const proyekSesudah = await db.proyek.findUniqueOrThrow({ where: { id: proyekId } });
    pastikan(String(proyekSebelum.nilaiKontrak) === String(proyekSesudah.nilaiKontrak), "Nilai kontrak proyek tidak berubah");
    await sebagai("owner", () => jalankan("Pemilik membatalkan penerapan", async () => batalkanPenerapan(id, await versi())));
    pastikan((await db.barisAnggaranProyek.count({ where: { kunciSumber: { startsWith: `acuan:${id}:` } } })) === 0 && (await ambil()).statusPersetujuan === "DISETUJUI", "Semua baris terhapus dan rancangan kembali disetujui");
    await sebagai("owner", () => jalankan("Pemilik membuka revisi", async () => revisiRancangan(id, await versi())));
    await sebagai("admin", () => jalankan("Admin mengajukan", async () => ajukanRancangan(id, await versi())));
    await tolak("Admin tidak bisa mengubah selama diperiksa", "sedang diperiksa", (x) => x);
    await sebagai("admin", () => jalankan("Admin menarik kembali", async () => tarikRancangan(id, await versi())));
    await sebagai("admin", () => jalankan("Admin mengajukan lagi", async () => ajukanRancangan(id, await versi())));
    await simpan("owner", "Pemilik mengubah selama memeriksa", (x) => x.slice(1), { feePersen: 10, ppnPersen: 11 });
    await sebagai("owner", () => jalankan("Pemilik mengembalikan", async () => kembalikanRancangan(id, await versi(), "Tambah medis")));
    await simpan("admin", "Admin menyimpan sesudah dikembalikan", (x) => x, { feePersen: 0, ppnPersen: 0, gradeKode: "" });
    r = await ambil();
    pastikan(Number(r.feePersen) === 10 && Number(r.ppnPersen) === 11 && r.gradeKode === "A" && barisTabel(r.butir).find((x) => x.kunci === "tambahan-baru")!.netIsi === 626262, "Fee, PPN, grade, dan NET isian Pemilik tetap sesudah Admin menyimpan");
    // aplikasi yang dimundurkan ke bentuk lama menyimpan `jumlah` saja; hitungan tetap memakai jumlah itu
    const mundur = barisTabel(barisTabel(r.butir).map((x, i) => (i ? x : { ...x, jumlah: 7 })))[0];
    pastikan(mundur.qty === 7 && mundur.freq === 1 && mundur.jumlah === 7, "Jumlah yang diganti aplikasi lama tetap terbaca");
    await sebagai("admin", () => jalankan("Rancangan bentuk lama tetap bisa dibuat dan disimpan", () => buatRancangan(formRancangan())));
    const lama = await terbaru();
    pastikan(lama.tabel === null && (lama.butir as unknown[]).length > 0, "Bentuk lama tidak punya kolom tabel");
    await sebagai("admin", async () => harusDitolak("Simpan tabel ditolak untuk bentuk lama", async () => simpanTabelRancangan(lama.id, { ...(await kirim()), versi: lama.versi }), "bukan berbentuk tabel"));
    // id acak (cuid) dan waktu tidak ikut diperiksa: "rp" atau deretan angka bisa muncul di sana secara kebetulan
    const kabar = JSON.stringify([
      (await db.logAktivitas.findMany({ where: { nomor: { startsWith: AWALAN }, modul: "acuan-event" } })).map((x) => [x.penggunaNama, x.aksi, x.jenis, x.nomor, x.keterangan, x.meta]),
      (await db.notifikasi.findMany({ where: { judul: { contains: AWALAN } } })).map((n) => [n.judul, n.isi]),
    ]);
    const temuan = [...(kabar.match(/.{0,30}(margin|grade|\bNET\b|Rp).{0,20}/gi) ?? []), ...HARGA_RAHASIA.filter((h) => kabar.includes(h))];
    pastikan(kabar.length > 500 && temuan.length === 0, `Log dan notifikasi tidak memuat harga, NET, grade, atau margin${temuan.length ? `: ${temuan.join(" | ")}` : ""}`);

    // 6. catatan anggaran
    const penuh = "Ukuran: 3*3 M | Volume 1.500 Unit, jual satuan Rp 9.100.000, NET satuan Rp 7.600.000";
    pastikan(catatanTanpaHarga(penuh) === "Ukuran: 3*3 M | Volume 1.500 Unit", "Harga jual dan NET dibuang dari catatan impor");
    for (const c of ["NET satuan Rp 5.000", "nilai 100.000.000 dikurangi laba", "harga satuan 85000", "modal 85rb", "=(3*4*250)+1000"]) pastikan(catatanTanpaHarga(c) === null, `Catatan "${c}" tidak dikirim`);
    pastikan(gabungCatatan(penuh, "Ukuran: 3*3 M | Volume 1.500 Unit") === penuh && gabungCatatan(penuh, "Baru") === "Baru | jual satuan Rp 9.100.000, NET satuan Rp 7.600.000" && gabungCatatan("Biasa", null) === null, "Potongan harga tidak hilang saat catatan diubah peran tanpa NET");
    const kat = await db.kategoriAnggaran.findFirstOrThrow({ where: { nama: `${AWALAN} Produksi` } });
    const contohBaris = await db.barisAnggaranProyek.create({ data: { proyekId, kategoriId: kat.id, deskripsi: "Baris impor uji", rencana: 1000, catatan: penuh } });
    const isianBaris = (catatan: string) => formulir({ kategoriId: kat.id, deskripsi: "Baris impor uji", rencana: 1000, catatan });
    await sebagai("admin", () => jalankan("Admin mengubah baris anggaran", () => ubahBarisAnggaran(proyekId, contohBaris.id, isianBaris("Dari Admin"))));
    pastikan((await db.barisAnggaranProyek.findUniqueOrThrow({ where: { id: contohBaris.id } })).catatan === "Dari Admin | jual satuan Rp 9.100.000, NET satuan Rp 7.600.000", "Simpanan Admin mempertahankan harga yang tidak ia lihat");
    await sebagai("owner", () => jalankan("Pemilik mengubah baris anggaran", () => ubahBarisAnggaran(proyekId, contohBaris.id, isianBaris("Bersih"))));
    pastikan((await db.barisAnggaranProyek.findUniqueOrThrow({ where: { id: contohBaris.id } })).catatan === "Bersih", "Pemilik bebas mengganti seluruh catatan");
  } finally {
    await bersihkanAcuanUji();
  }
  console.log("\n=== DONE, tabel RAB lolos ===");
}
main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => db.$disconnect());
