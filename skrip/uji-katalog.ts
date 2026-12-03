import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { db } from "../src/lib/db";
import { D } from "../src/lib/uang";
import { datarkanKategori } from "../src/lib/katalog";
import { barisDariKategori, isiDariKatalog, type ItemKatalogBaris, type KategoriBaris } from "../src/lib/katalogBaris";
import { aturAktifItemKatalog, aturAktifKategoriKatalog, simpanItemKatalog, simpanKategoriKatalog, urutkanKatalog } from "../src/lib/aksi/katalog";
import { buatPenawaran } from "../src/lib/aksi/penjualan";
import { muatOpsiDokumenPenjualan } from "../src/komponen/penjualan/FormulirDokumenPenjualan";
import { bacaKatalogJson, imporKatalog, periksaTotal, rencanaKatalog } from "../src/lib/imporKatalog";
import { formulir, harusDitolak, jalankan, pastikan } from "./bantuan";

/*
 * Katalog harga (fitur/katalog-harga):
 * 1. pengisian baris dari katalog (fungsi klien): harga, satuan, durasi, deskripsi; isian ketikan pengguna dipertahankan;
 *    tambah satu kategori melewati komponen paket yang paketnya ikut;
 * 2. hak katalog.kelola: KASIR dan GUDANG ditolak, ADMIN boleh;
 * 3. kategori dua tingkat dan nama kembar ditolak;
 * 4. paket: harga = jumlah komponen dan ikut berubah saat harga komponen berubah, dengan riwayat dan log;
 * 5. harga yang sudah tersimpan di penawaran tidak berubah saat harga katalog diubah;
 * 6. item dan kategori nonaktif tidak ditawarkan di formulir dokumen;
 * 7. urutan dari layar basi ditolak;
 * 8. impor JSON proposal 089: kurasi (nama generik, titipan klien, paket DPRO), total cocok dengan PDF, idempoten,
 *    dan peralihan dari impor versi pertama.
 * Semua data uji dihapus di akhir.
 */

const K = "KTLUJI";
const mulaiUji = new Date();

async function denganPeran<T>(peran: string, fn: () => Promise<T>): Promise<T> {
  const lama = process.env.UJI_PERAN;
  process.env.UJI_PERAN = peran;
  try {
    return await fn();
  } finally {
    if (lama === undefined) delete process.env.UJI_PERAN;
    else process.env.UJI_PERAN = lama;
  }
}

const idKategoriUji: string[] = [];
const idBarangUji: string[] = [];

async function bersihkan(pelangganKode: string) {
  const pel = await db.pelanggan.findMany({ where: { kode: pelangganKode }, select: { id: true } });
  const pelIds = pel.map((p) => p.id);
  await db.barisPenawaranPenjualan.deleteMany({ where: { penawaran: { pelangganId: { in: pelIds } } } });
  await db.rencanaTermin.deleteMany({ where: { penawaran: { pelangganId: { in: pelIds } } } });
  await db.penawaranPenjualan.deleteMany({ where: { pelangganId: { in: pelIds } } });
  await db.pelanggan.deleteMany({ where: { id: { in: pelIds } } });
  const barang = await db.barang.findMany({ where: { OR: [{ id: { in: idBarangUji } }, { nama: { startsWith: K } }] }, select: { id: true } });
  const ids = barang.map((b) => b.id);
  await db.komponenPaketBarang.deleteMany({ where: { OR: [{ paketId: { in: ids } }, { komponenId: { in: ids } }] } });
  await db.barang.deleteMany({ where: { id: { in: ids } } });
  const kat = await db.kelompokBarang.findMany({ where: { OR: [{ id: { in: idKategoriUji } }, { nama: { startsWith: K } }] }, select: { id: true } });
  await db.kelompokBarang.deleteMany({ where: { id: { in: kat.map((k) => k.id) }, indukId: { not: null } } });
  await db.kelompokBarang.deleteMany({ where: { id: { in: kat.map((k) => k.id) } } });
  await db.logAktivitas.deleteMany({ where: { waktu: { gte: mulaiUji }, penggunaNama: "Skrip Uji" } });
}

async function main() {
  const kodePelanggan = `PLG-${K}`;
  await bersihkan(kodePelanggan);

  console.log("=== 1. Pengisian baris dari katalog (klien) ===");
  const green: ItemKatalogBaris = { id: "g", nama: "Green Fee", satuan: "Pax", deskripsi: "Include sarapan", hargaBawaan: 1512500, kelompokId: "kG", satuanDurasi: "Day", urutan: 1 };
  const bola: ItemKatalogBaris = { id: "b", nama: "Bola", satuan: "Sleeve", deskripsi: null, hargaBawaan: 312250, kelompokId: "kG", satuanDurasi: "Day", urutan: 2 };
  const paket: ItemKatalogBaris = {
    id: "p",
    nama: "Tournament Golf",
    satuan: "Pax",
    deskripsi: null,
    hargaBawaan: 1824750,
    kelompokId: "kG",
    urutan: 0,
    komponen: [
      { id: "g", nama: "Green Fee" },
      { id: "b", nama: "Bola" },
    ],
  };
  const flag: ItemKatalogBaris = { id: "f", nama: "Flag Off", satuan: "Paket", deskripsi: null, hargaBawaan: 1200000, kelompokId: "kS", satuanDurasi: "Event", urutan: 1 };
  const mati: ItemKatalogBaris = { id: "m", nama: "Lama", satuan: "Pcs", deskripsi: null, hargaBawaan: 1, kelompokId: "kS", aktif: false };
  const kosong = { satuan: "", deskripsi: "", frekuensi: "", satuanFrekuensi: "" };
  const isi1 = isiDariKatalog(kosong, undefined, green);
  pastikan(
    isi1.barangId === "g" && isi1.harga === "1512500" && isi1.satuan === "Pax" && isi1.satuanFrekuensi === "Day" && isi1.frekuensi === "1" && isi1.deskripsi === "Include sarapan",
    "memilih item mengisi harga, satuan, durasi (frekuensi 1), dan deskripsi",
  );
  const isi2 = isiDariKatalog(isi1, green, bola);
  pastikan(isi2.harga === "312250" && isi2.satuan === "Sleeve" && isi2.deskripsi === "", "ganti item: isian yang masih bawaan item lama ikut berganti");
  const isi3 = isiDariKatalog({ satuan: "Orang", deskripsi: "Catatan klien", frekuensi: "3", satuanFrekuensi: "Hari" }, green, bola);
  pastikan(
    isi3.satuan === "Orang" && isi3.deskripsi === "Catatan klien" && isi3.frekuensi === "3" && isi3.satuanFrekuensi === "Hari" && isi3.harga === "312250",
    "isian ketikan pengguna dipertahankan, harga tetap mengikuti katalog",
  );
  pastikan(isiDariKatalog(kosong, undefined, paket).deskripsi === "- Green Fee\n- Bola", "paket tanpa deskripsi: deskripsi bawaan daftar komponen");
  const kategoriKlien: KategoriBaris[] = [
    { id: "kG", nama: "Golf", indukId: null, label: "Golf" },
    { id: "kS", nama: "Perlengkapan", indukId: "kG", label: "Golf › Perlengkapan" },
  ];
  const sekaligus = barisDariKategori("kG", kategoriKlien, [green, bola, paket, flag, mati]);
  pastikan(
    sekaligus.map((b) => b.barangId).join(",") === "p,f" && sekaligus.every((b) => b.bagian === "Golf"),
    "tambah satu kategori: paket ikut, komponennya dilewati, subkategori ikut, nonaktif tidak, seksi = nama kategori",
  );
  const datar = datarkanKategori([
    { id: "b", nama: "Sub", indukId: "a", urutan: 1, aktif: true },
    { id: "a", nama: "Induk", indukId: null, urutan: 2, aktif: true },
    { id: "c", nama: "Awal", indukId: null, urutan: 1, aktif: true },
  ]);
  pastikan(datar.map((k) => k.label).join("|") === "Awal|Induk|Induk › Sub", "datarkanKategori: induk sebelum anak, urut urutan, label bertingkat");

  console.log("=== 2. Hak katalog.kelola ===");
  for (const peran of ["KASIR", "GUDANG"]) {
    await denganPeran(peran, () => harusDitolak(`${peran} menambah kategori`, () => simpanKategoriKatalog(null, formulir({ nama: `${K} Ditolak` })), "tidak punya hak"));
    await denganPeran(peran, () => harusDitolak(`${peran} menambah item`, () => simpanItemKatalog(null, formulir({ nama: `${K} Ditolak`, satuan: "Pcs", hargaJual: "1" })), "tidak punya hak"));
    await denganPeran(peran, () => harusDitolak(`${peran} mengurutkan`, () => urutkanKatalog("kategori", null, ["x"]), "tidak punya hak"));
  }
  pastikan((await db.kelompokBarang.count({ where: { nama: { startsWith: K } } })) === 0 && (await db.barang.count({ where: { nama: { startsWith: K } } })) === 0, "penolakan tidak menyimpan apa pun");
  await denganPeran("ADMIN", () => jalankan("ADMIN menambah kategori", () => simpanKategoriKatalog(null, formulir({ nama: `${K} Golf` }))));
  const golf = await db.kelompokBarang.findFirstOrThrow({ where: { nama: `${K} Golf` } });
  idKategoriUji.push(golf.id);

  console.log("=== 3. Kategori dua tingkat ===");
  await jalankan("subkategori", () => simpanKategoriKatalog(null, formulir({ nama: `${K} Perlengkapan`, indukId: golf.id })));
  const sub = await db.kelompokBarang.findFirstOrThrow({ where: { nama: `${K} Perlengkapan` } });
  idKategoriUji.push(sub.id);
  await harusDitolak("tingkat ketiga", () => simpanKategoriKatalog(null, formulir({ nama: `${K} Cucu`, indukId: sub.id })), "Subkategori tidak bisa punya subkategori");
  await harusDitolak("nama kembar di tingkat sama", () => simpanKategoriKatalog(null, formulir({ nama: `${K.toLowerCase()} golf` })), "sudah ada");
  await jalankan("kategori lain", () => simpanKategoriKatalog(null, formulir({ nama: `${K} Lain` })));
  const lain = await db.kelompokBarang.findFirstOrThrow({ where: { nama: `${K} Lain` } });
  idKategoriUji.push(lain.id);
  await harusDitolak("kategori yang punya anak dijadikan subkategori", () => simpanKategoriKatalog(golf.id, formulir({ nama: `${K} Golf`, indukId: lain.id })), "punya subkategori");

  console.log("=== 4. Item dan paket ===");
  // revalidatePath melempar di luar permintaan HTTP sesudah transaksi selesai, jadi id dicari dari namanya
  const buatItem = async (nama: string, harga: string, kelompokId: string, tambahan: Record<string, string> = {}) => {
    await jalankan(`tambah item ${nama}`, () => simpanItemKatalog(null, formulir({ nama: `${K} ${nama}`, satuan: "Pax", satuanDurasi: "Day", hargaJual: harga, kelompokId, ...tambahan })));
    const { id } = await db.barang.findFirstOrThrow({ where: { nama: `${K} ${nama}` }, select: { id: true } });
    idBarangUji.push(id);
    return id;
  };
  const idGreen = await buatItem("Green Fee", "1512500", sub.id);
  const idBola = await buatItem("Bola", "312250", sub.id);
  const itemGreen = await db.barang.findUniqueOrThrow({ where: { id: idGreen } });
  pastikan(
    itemGreen.jenis === "JASA" && itemGreen.perusahaanId === "utama" && itemGreen.kode.startsWith("KTL-") && itemGreen.satuanDurasi === "Day" && itemGreen.aktif,
    "item baru: JASA milik utama, kode KTL, durasi tersimpan",
  );
  const idPaket = await buatItem("Tournament Golf", "999", golf.id, {
    komponen: JSON.stringify([
      { komponenId: idGreen, jumlah: "1" },
      { komponenId: idBola, jumlah: "2" },
    ]),
  });
  let p = await db.barang.findUniqueOrThrow({ where: { id: idPaket } });
  pastikan(D(p.hargaJual).eq(1512500 + 2 * 312250), `harga paket = jumlah komponen (${p.hargaJual}), isian harga diabaikan`);
  await harusDitolak(
    "paket di dalam paket",
    () => simpanItemKatalog(null, formulir({ nama: `${K} Paket Ganda`, satuan: "Paket", kelompokId: golf.id, komponen: JSON.stringify([{ komponenId: idPaket, jumlah: "1" }]) })),
    "adalah paket",
  );
  await harusDitolak(
    "komponen menjadi paket",
    () => simpanItemKatalog(idGreen, formulir({ nama: `${K} Green Fee`, satuan: "Pax", kelompokId: sub.id, komponen: JSON.stringify([{ komponenId: idBola, jumlah: "1" }]) })),
    "sudah menjadi komponen",
  );
  await harusDitolak("harga negatif", () => simpanItemKatalog(idBola, formulir({ nama: `${K} Bola`, satuan: "Sleeve", hargaJual: "-5" })), "tidak boleh negatif");

  console.log("=== 5. Harga dokumen tidak ikut katalog ===");
  const pelanggan = await db.pelanggan.create({ data: { kode: kodePelanggan, nama: "Klien Uji Katalog" } });
  await jalankan("penawaran dengan item katalog", () =>
    buatPenawaran(
      formulir({
        pelangganId: pelanggan.id,
        baris: [
          { barangId: idGreen, jumlah: "62", harga: "1512500" },
          { barangId: idPaket, jumlah: "2", harga: p.hargaJual.toString() },
        ],
      }),
    ),
  );
  const pnw = await db.penawaranPenjualan.findFirstOrThrow({ where: { pelangganId: pelanggan.id }, include: { baris: { orderBy: { urutan: "asc" } } } });
  const totalAwal = D(pnw.total);
  await jalankan("harga Green Fee dinaikkan di katalog", () =>
    simpanItemKatalog(idGreen, formulir({ nama: `${K} Green Fee`, satuan: "Pax", satuanDurasi: "Day", hargaJual: "1600000", kelompokId: sub.id })),
  );
  const pnw2 = await db.penawaranPenjualan.findUniqueOrThrow({ where: { id: pnw.id }, include: { baris: { orderBy: { urutan: "asc" } } } });
  pastikan(
    pnw2.baris.map((b) => b.harga.toString()).join(",") === pnw.baris.map((b) => b.harga.toString()).join(",") && D(pnw2.total).eq(totalAwal),
    `harga baris dan total penawaran lama tetap (${totalAwal.toFixed(0)}) sesudah harga katalog berubah`,
  );
  p = await db.barang.findUniqueOrThrow({ where: { id: idPaket } });
  pastikan(D(p.hargaJual).eq(1600000 + 2 * 312250), `harga paket ikut dihitung ulang dari komponen (${p.hargaJual})`);
  const riwayatGreen = await db.riwayatHargaBarang.findMany({ where: { barangId: idGreen }, orderBy: { waktu: "asc" } });
  const riwayatPaket = await db.riwayatHargaBarang.findMany({ where: { barangId: idPaket }, orderBy: { waktu: "asc" } });
  pastikan(
    riwayatGreen.length === 2 &&
      riwayatGreen[0].hargaLama === null &&
      D(riwayatGreen[1].hargaLama!).eq(1512500) &&
      D(riwayatGreen[1].hargaBaru).eq(1600000) &&
      riwayatGreen[1].penggunaNama === "Skrip Uji",
    "riwayat harga item: harga awal lalu perubahan (lama, baru, siapa)",
  );
  pastikan(riwayatPaket.length === 2 && (riwayatPaket[1].keterangan ?? "").includes("komponen"), "riwayat harga paket mencatat perubahan karena komponen");
  pastikan((await db.logAktivitas.count({ where: { aksi: "UBAH_HARGA", entitasId: { in: [idGreen, idPaket] }, waktu: { gte: mulaiUji } } })) === 4, "log UBAH_HARGA tercatat untuk item dan paket");
  await jalankan("simpan ulang tanpa ubah harga", () =>
    simpanItemKatalog(idGreen, formulir({ nama: `${K} Green Fee`, satuan: "Pax", satuanDurasi: "Day", hargaJual: "1600000", kelompokId: sub.id, deskripsi: "Include sarapan" })),
  );
  pastikan((await db.riwayatHargaBarang.count({ where: { barangId: idGreen } })) === 2, "simpan tanpa perubahan harga tidak menambah riwayat");

  console.log("=== 6. Nonaktif tidak ditawarkan ===");
  let opsi = await muatOpsiDokumenPenjualan("utama", "penawaran");
  pastikan(
    opsi.daftarBarang.some((b) => b.id === idBola && b.kelompokId === sub.id && b.satuanDurasi === "Day") &&
      opsi.daftarKategori.some((k) => k.id === sub.id && k.label === `${K} Golf › ${K} Perlengkapan`),
    "item aktif dan kategorinya ditawarkan dengan label bertingkat",
  );
  const opsiPaket = opsi.daftarBarang.find((b) => b.id === idPaket);
  pastikan(opsiPaket?.komponen?.map((k) => k.id).join(",") === `${idGreen},${idBola}`, "opsi paket membawa daftar komponen berurutan");
  // Bola komponen paket aktif: paketnya dinonaktifkan dulu (tinjauan akhir no. 4)
  await harusDitolak("nonaktifkan Bola selagi jadi komponen paket aktif", () => aturAktifItemKatalog(idBola, false), "masih menjadi komponen paket aktif");
  // satu aksi per jalankan: revalidatePath di luar permintaan HTTP melempar galat yang ditelan jalankan
  await jalankan("nonaktifkan paket", () => aturAktifItemKatalog(idPaket, false));
  await jalankan("nonaktifkan Bola", () => aturAktifItemKatalog(idBola, false));
  opsi = await muatOpsiDokumenPenjualan("utama", "penawaran");
  pastikan(!opsi.daftarBarang.some((b) => b.id === idBola) && opsi.daftarBarang.some((b) => b.id === idGreen), "item nonaktif tidak ditawarkan");
  await jalankan("nonaktifkan subkategori", () => aturAktifKategoriKatalog(sub.id, false));
  opsi = await muatOpsiDokumenPenjualan("utama", "penawaran");
  pastikan(!opsi.daftarBarang.some((b) => b.id === idGreen) && !opsi.daftarKategori.some((k) => k.id === sub.id), "item di kategori nonaktif tidak ditawarkan, kategorinya hilang dari pemilih");
  await jalankan("aktifkan lagi subkategori", () => aturAktifKategoriKatalog(sub.id, true));
  await jalankan("aktifkan lagi Bola", () => aturAktifItemKatalog(idBola, true));
  await jalankan("aktifkan lagi paket", () => aturAktifItemKatalog(idPaket, true));
  await denganPeran("KASIR", () => harusDitolak("KASIR menonaktifkan item", () => aturAktifItemKatalog(idBola, false), "tidak punya hak"));
  await jalankan("nonaktifkan paket sebelum Bola ditandai titipan", () => aturAktifItemKatalog(idPaket, false));
  await jalankan("tandai Bola titipan klien lewat formulir", () =>
    simpanItemKatalog(idBola, formulir({ nama: `${K} Bola`, satuan: "Sleeve", hargaJual: "312250", kelompokId: sub.id, titipanKlien: "on", keteranganSumber: "Uji titipan" })),
  );
  let itemBola = await db.barang.findUniqueOrThrow({ where: { id: idBola } });
  opsi = await muatOpsiDokumenPenjualan("utama", "penawaran");
  pastikan(
    itemBola.titipanKlien && !itemBola.aktif && itemBola.keteranganSumber === "Uji titipan" && !opsi.daftarBarang.some((b) => b.id === idBola),
    "titipan klien otomatis nonaktif dan tidak ditawarkan",
  );
  await harusDitolak("mengaktifkan item titipan", () => aturAktifItemKatalog(idBola, true), "titipan klien");
  await jalankan("hilangkan tanda titipan", () => simpanItemKatalog(idBola, formulir({ nama: `${K} Bola`, satuan: "Sleeve", hargaJual: "312250", kelompokId: sub.id })));
  await jalankan("aktifkan lagi Bola", () => aturAktifItemKatalog(idBola, true));
  await jalankan("aktifkan lagi paketnya", () => aturAktifItemKatalog(idPaket, true));
  itemBola = await db.barang.findUniqueOrThrow({ where: { id: idBola } });
  pastikan(!itemBola.titipanKlien && itemBola.aktif, "item bisa diaktifkan lagi sesudah tanda titipan dihapus");

  console.log("=== 7. Urutan ===");
  await jalankan("urutkan item subkategori", () => urutkanKatalog("item", sub.id, [idBola, idGreen]));
  const urut = await db.barang.findMany({ where: { kelompokId: sub.id }, orderBy: { urutan: "asc" }, select: { id: true } });
  pastikan(urut.map((x) => x.id).join() === [idBola, idGreen].join(), "urutan item tersimpan");
  await harusDitolak("urutan dari layar basi (item kurang)", () => urutkanKatalog("item", sub.id, [idGreen]), "sudah berubah");
  await harusDitolak("urutan berisi id ganda", () => urutkanKatalog("item", sub.id, [idGreen, idGreen]), "tidak valid");

  console.log("=== 8. Impor proposal 089 (kurasi paket dan layanan DPRO) ===");
  const data = bacaKatalogJson(readFileSync("skrip/data/katalog-pertukin-089.json", "utf8"));
  const cek = periksaTotal(data);
  const selisih = cek.kategori.filter((k) => k.selisih !== 0);
  pastikan(
    selisih.length === 1 &&
      selisih[0].kode === "E" &&
      selisih[0].selisih === -18650000 &&
      (selisih[0].dijelaskan ?? "").includes("Management fee") &&
      cek.baris.length === 0 &&
      cek.paket.every((x) => x.selisih === 0),
    "total A sampai D cocok dengan PDF; selisih E Rp -18.650.000 dijelaskan sebagai management fee; tiap baris dan paket cocok",
  );
  const rencana = rencanaKatalog(data);
  const aktif = rencana.item.filter((i) => !i.titipan);
  const item = (kode: string) => rencana.item.find((i) => i.kode === kode);
  pastikan(aktif.length === 64 && rencana.item.length === 95, "64 item katalog dan 31 titipan; setiap baris proposal terpakai tepat sekali");
  pastikan(!aktif.some((i) => /bmpd|apsi|mpp|golden tulip|movie/i.test(`${i.nama} ${i.deskripsi ?? ""}`)), "nama dan deskripsi item katalog tanpa nama klien atau acara");
  pastikan(!rencana.kategori.flatMap((k) => [k.nama, ...k.sub]).some((n) => /gala dinner|seminar|bmpd|hadiah golf/i.test(n)), "tidak ada kategori yang dinamai menurut satu acara");
  pastikan(
    item("P089-A3")?.nama === "Polo shirt bordir logo" && item("P089-CG10")?.nama === "Trophy 2D" && item("P089-B3c")?.nama === "Print Banner Hole in One 2,55x1,25m",
    "nama khusus klien digenerikkan",
  );
  pastikan(
    item("P089-CG11")?.asal.join() === "CG11,CHC1" &&
      item("P089-CHC2")?.nama === "Trophy Akrilik" &&
      item("P089-CG12")?.nama === "Mockup hadiah" &&
      ["P089-CG11", "P089-CHC2", "P089-CG12"].every((k) => item(k)?.deskripsi === null),
    "trophy dan mockup jadi satu item per jenis tanpa rincian nama juara",
  );
  pastikan(item("P089-A")?.harga === 635000 && item("P089-A")?.komponen.length === 3 && item("P089-B2")?.harga === 1929750, "paket Adventure Jeep Rp 635.000 dan Tournament Golf Rp 1.929.750");
  pastikan(
    item("P089-CS3")?.harga === 15000000 && !item("P089-CS3")?.hargaBelumDitetapkan && !!item("P089-CS3")?.keteranganSumber.includes("tidak ditagihkan"),
    "Narasumber berharga referensi Rp 15.000.000 dengan keterangan",
  );
  pastikan(
    ["CHA1", "CHB4", "CG7", "CG8", "CG9", "CG13", "CG13a"].every((no) => rencana.item.find((i) => i.asal[0] === no)?.titipan),
    "hadiah uang, voucher, juri, idol, dan Movie Award jadi titipan klien",
  );
  pastikan(
    aktif.filter((i) => /^E\d/.test(i.asal[0] ?? "")).every((i) => i.tempat[1] === "Man Power" && i.keteranganSumber.includes("management fee")),
    "item Man Power membawa catatan selisih management fee",
  );
  const sudahAda = await db.barang.count({ where: { sumber: data.sumber } });
  if (sudahAda > 0) {
    console.log(`[ok] impor dilewati: basis data uji sudah memuat ${sudahAda} item ${data.sumber}`);
  } else {
    const sebelum = { barang: await db.barang.count(), kategori: await db.kelompokBarang.count() };
    // skrip tanpa --terapkan = uji kering: menghitung lewat transaksi yang dibatalkan, tidak menulis (tinjauan akhir no. 9)
    const keluaran = execFileSync("npx", ["tsx", "skrip/impor-katalog.ts"], { encoding: "utf8", env: process.env });
    pastikan(
      keluaran.includes("UJI KERING") && keluaran.includes("item baru 95") && (await db.barang.count()) === sebelum.barang && (await db.kelompokBarang.count()) === sebelum.kategori,
      "skrip impor tanpa --terapkan hanya uji kering (95 item terhitung, tidak ada yang tersimpan)",
    );
    const impor = () => db.$transaction((tx) => imporKatalog(tx, data, { id: "skrip-uji", nama: "Skrip Uji" }), { timeout: 60_000 });
    const kategoriLamaUji = (await db.kelompokBarang.findFirst({ where: { nama: "Seminar & Gala Dinner", indukId: null } })) ? null : "Seminar & Gala Dinner";
    try {
      const h1 = await impor();
      const h2 = await impor();
      pastikan(
        h1.itemBaru === 95 && h1.komponenBaru === 17 && h2.itemBaru === 0 && h2.kategoriBaru === 0 && h2.itemSudahAda === 95 && h2.itemDikurasi === 0 && h2.komponenBaru === 0,
        "impor pertama 95 item dan 17 komponen, impor kedua tidak mengubah apa pun",
      );
      pastikan(
        (await db.barang.count({ where: { sumber: data.sumber, aktif: true, titipanKlien: false } })) === 64 &&
          (await db.barang.count({ where: { sumber: data.sumber, aktif: false, titipanKlien: true } })) === 31,
        "64 item aktif dan 31 titipan nonaktif, semuanya milik utama",
      );
      const opsiImpor = await muatOpsiDokumenPenjualan("utama", "penawaran");
      pastikan(
        opsiImpor.daftarBarang.some((b) => b.kode === "P089-A") && !opsiImpor.daftarBarang.some((b) => b.kode.startsWith("P089-CHA") || b.kode === "P089-CG8"),
        "formulir penawaran menawarkan paket DPRO, bukan titipan klien",
      );
      const polo = await db.barang.findUniqueOrThrow({ where: { kode: "P089-A3" }, include: { riwayatHarga: true } });
      pastikan(
        polo.riwayatHarga.length === 1 && (polo.riwayatHarga[0].keterangan ?? "").includes("Polo shirt (Merah Maroon + bordir logo BMPD)"),
        "nama asli dari proposal tercatat di riwayat item baru",
      );

      // peralihan dari impor versi pertama: tiru keadaan lama pada beberapa item lalu impor ulang
      const flight = await db.barang.findUniqueOrThrow({ where: { kode: "P089-CHA1" } });
      await db.barang.update({ where: { id: polo.id }, data: { nama: "Polo shirt (Merah Maroon + bordir logo BMPD)", keteranganSumber: null, kelompokId: null } });
      await db.barang.update({ where: { id: flight.id }, data: { keteranganSumber: null, titipanKlien: false, aktif: true } });
      await db.barang.create({
        data: { kode: "P089-B3d", nama: "Print Banner Backdrop Registrasi di Lobby 3*4m", jenis: "JASA", satuan: "Pcs", hargaJual: 480000, sumber: data.sumber, perusahaanId: "utama" },
      });
      if (kategoriLamaUji) await db.kelompokBarang.create({ data: { nama: kategoriLamaUji } });
      const h3 = await impor();
      pastikan(h3.itemDikurasi === 2 && h3.itemDigabung === 1 && h3.itemBaru === 0, "peralihan: dua item lama dikurasi dan satu baris kembar digabung");
      const polo2 = await db.barang.findUniqueOrThrow({ where: { id: polo.id }, include: { kelompok: true, riwayatHarga: { orderBy: { waktu: "asc" } } } });
      pastikan(
        polo2.nama === "Polo shirt bordir logo" &&
          polo2.kelompok?.nama === "Merchandise & Produksi" &&
          (polo2.riwayatHarga.at(-1)?.keterangan ?? "").startsWith('nama diganti dari "Polo shirt (Merah Maroon'),
        "peralihan: nama generik, kategori lini layanan, nama lama di riwayat",
      );
      const flight2 = await db.barang.findUniqueOrThrow({ where: { id: flight.id } });
      pastikan(!flight2.aktif && flight2.titipanKlien, "peralihan: hadiah uang dinonaktifkan dan ditandai titipan klien, tidak dihapus");
      const b3d = await db.barang.findUniqueOrThrow({ where: { kode: "P089-B3d" } });
      pastikan(!b3d.aktif && b3d.kelompokId === null && (b3d.keteranganSumber ?? "").startsWith("Digabung ke P089-B3b"), "peralihan: baris kembar lama dinonaktifkan dan menunjuk item gabungannya");
      if (kategoriLamaUji) pastikan(!(await db.kelompokBarang.findFirst({ where: { nama: kategoriLamaUji, indukId: null } })), "peralihan: kategori susunan proposal yang kosong dihapus");
      await harusDitolak("mengaktifkan titipan klien", () => aturAktifItemKatalog(flight.id, true), "titipan klien");
    } finally {
      const imporIds = (await db.barang.findMany({ where: { sumber: data.sumber }, select: { id: true } })).map((b) => b.id);
      await db.komponenPaketBarang.deleteMany({ where: { paketId: { in: imporIds } } });
      await db.barang.deleteMany({ where: { id: { in: imporIds } } });
      const namaKat = [...rencana.kategori.map((k) => k.nama), rencana.kategoriTitipan, ...(kategoriLamaUji ? [kategoriLamaUji] : [])];
      const akar = await db.kelompokBarang.findMany({ where: { nama: { in: namaKat }, indukId: null }, select: { id: true } });
      await db.kelompokBarang.deleteMany({ where: { indukId: { in: akar.map((a) => a.id) }, barang: { none: {} } } });
      await db.kelompokBarang.deleteMany({ where: { id: { in: akar.map((a) => a.id) }, barang: { none: {} }, anak: { none: {} } } });
      pastikan((await db.kelompokBarang.count()) === sebelum.kategori && (await db.barang.count()) === sebelum.barang, "data impor uji dibersihkan");
    }
  }
  await bersihkan(kodePelanggan);
  console.log("Selesai: uji katalog harga");
}

main()
  .catch(async (e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
