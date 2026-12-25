process.env.UJI_TANPA_SESI = "1";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { db } from "../src/lib/db";
import { formulir, jalankan, pastikan } from "./bantuan";
import { buatFaktur, buatPengiriman } from "../src/lib/aksi/penjualan/pengirimanFaktur";
import { buatPenawaran, buatPesanan, konversiPenawaranKePesanan } from "../src/lib/aksi/penjualan/penawaranPesanan";
import { buatPenerimaan, buatUangMuka } from "../src/lib/aksi/penjualan/penerimaanUangMuka";
import { buatRetur } from "../src/lib/aksi/penjualan/retur";
import { buatFakturPembelian, buatPembayaranPembelian, buatPenerimaanBarang, buatPesananPembelian, buatReturPembelian } from "../src/lib/aksi/pembelian";
import { buatPengembalianReturPembelian, buatPengembalianReturPenjualan } from "../src/lib/aksi/pengembalianRetur";
import { buatPenyesuaianPersediaan, buatPindahBarang } from "../src/lib/aksi/persediaan";
import { buatPeminjamanBarang } from "../src/lib/aksi/peminjaman";
import { buatLaporanKerusakan } from "../src/lib/aksi/kerusakan";
import { buatDataInduk } from "../src/lib/aksi/dataInduk";
import { buatJurnalManual, buatKasKeluar, buatKasMasuk } from "../src/lib/aksi/jurnal";
import { buatPrive } from "../src/lib/aksi/prive";
import { buatTransaksiAntarPerusahaan } from "../src/lib/aksi/antarPerusahaan";
import { buatAlokasiBiayaProyek } from "../src/lib/aksi/alokasiBiaya";
import { lepasAset } from "../src/lib/aksi/asetTetap";
import { konversiLeadKePelanggan } from "../src/lib/aksi/crm";
import { hapusDokumen } from "../src/lib/aksi/hapusDokumen";
import type { JenisDokumen } from "../src/lib/hapus/bersama";
import { buatPengajuanPerubahan } from "../src/lib/ajukanPerubahan";
import { ambilPemetaanAkun } from "../src/lib/akuntansi";
import { nomorDokumenBerikutnya, nomorDokumenTerkunci } from "../src/lib/penomoran";
import type { PenggunaSesi } from "../src/lib/hakAkses";
import { D } from "../src/lib/uang";
import { batalkanPesanan } from "../src/lib/aksi/pembatalanPesanan";
import { bacaRencanaBatal } from "../src/lib/pembatalanPesanan";
import { tahunIniWib, tanggalIso } from "../src/lib/waktu";

const N = Number(process.env.UJI_KIRIMAN ?? 8);
const CAP = `SRN${Date.now().toString(36)}`;
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9]);
const URUT = Array.from({ length: N }, (_, i) => i);

type Kiriman = () => Promise<unknown>;
type Model = { findMany: (a: object) => Promise<{ id: string; nomor: string }[]> };
type Jalur = { model: string; kiriman: Kiriman[] };

const catatan = console.log;
const lakukan = (kerja: Kiriman) => jalankan("kiriman", kerja);
const berfoto = (isian: Parameters<typeof formulir>[0]) => {
  const fd = formulir(isian);
  fd.append("foto", new File([new Uint8Array(JPEG)], "bukti.jpg", { type: "image/jpeg" }));
  return fd;
};
const diam = async <T>(kerja: () => Promise<T>): Promise<T> => {
  console.log = () => {};
  try {
    return await kerja();
  } finally {
    console.log = catatan;
  }
};
const model = (nama: string) => (db as unknown as Record<string, Model>)[nama];
const DOKUMEN: [string, JenisDokumen][] = [
  ["pembatalanPesanan", "pembatalanPesanan"],
  ["pengembalianReturPenjualan", "pengembalianReturPenjualan"],
  ["pengembalianReturPembelian", "pengembalianReturPembelian"],
  ["returPenjualan", "returPenjualan"],
  ["returPembelian", "returPembelian"],
  ["penerimaanPenjualan", "penerimaan"],
  ["pembayaranPembelian", "pembayaran"],
  ["uangMukaPelanggan", "uangMuka"],
  ["fakturPenjualan", "faktur"],
  ["fakturPembelian", "fakturPembelian"],
  ["pengirimanPesanan", "pengiriman"],
  ["peminjamanBarang", "peminjamanBarang"],
  ["laporanKerusakanBarang", "laporanKerusakan"],
  ["pindahBarang", "pindahBarang"],
  ["penerimaanBarang", "penerimaanBarang"],
  ["penyesuaianPersediaan", "penyesuaian"],
  ["pesananPenjualan", "pesanan"],
  ["penawaranPenjualan", "penawaran"],
  ["pesananPembelian", "pesananPembelian"],
  ["prive", "prive"],
  ["transaksiAntarPerusahaan", "antarPerusahaan"],
  ["dokumenKas", "dokumenKas"],
];
const LAIN = ["alokasiBiayaProyek", "jurnal", "penggajian", "setoranPph21", "pengajuanPerubahan"];
const awal = new Map<string, Set<string>>();
const mulaiUji = new Date();
const baruSejak = async (nama: string) => (await model(nama).findMany({ select: { id: true, nomor: true }, orderBy: { nomor: "desc" } })).filter((d) => !awal.get(nama)!.has(d.id));

function semuaBerkas(folder: string): string[] {
  return readdirSync(folder).flatMap((n) => {
    const p = join(folder, n);
    return statSync(p).isDirectory() ? semuaBerkas(p) : /\.tsx?$/.test(n) ? [p] : [];
  });
}

async function main() {
  const tanpaKunci = semuaBerkas("src")
    .filter((p) => !p.endsWith("lib/penomoran.ts") && !p.endsWith("lib/penggajianLama.ts") && !p.endsWith("faktur/baru/page.tsx"))
    .filter((p) => readFileSync(p, "utf8").includes("nomorDokumenBerikutnya("));
  pastikan(tanpaKunci.length === 0, tanpaKunci.length ? `nomor tanpa kunci di ${tanpaKunci.join(", ")}` : "semua aksi mengambil nomor lewat nomorDokumenTerkunci");

  for (const nama of [...DOKUMEN.map(([m]) => m), ...LAIN]) awal.set(nama, new Set((await model(nama).findMany({ select: { id: true, nomor: true } })).map((d) => d.id)));

  const pelanggan = await db.pelanggan.findFirstOrThrow({ where: { mataUangId: null } });
  const pemasok = await db.pemasok.findFirstOrThrow({ where: { mataUangId: null } });
  const pemetaan = await ambilPemetaanAkun(db);
  const lawan = pemetaan.selisihPersediaanId!;
  const kas = await db.akun.findFirstOrThrow({ where: { kasBank: true, anak: { none: {} }, perusahaanId: null } });
  const akun = (kode: string, jenis: "ASET" | "BEBAN" | "MODAL" | "PENDAPATAN") => db.akun.create({ data: { kode: `${CAP}-${kode}`, nama: `${CAP} ${kode}`, jenis } });
  const [beban, prive, asetAkun, akumulasi, labaRugi] = [await akun("BB", "BEBAN"), await akun("PV", "MODAL"), await akun("AT", "ASET"), await akun("AK", "ASET"), await akun("LR", "PENDAPATAN")];
  const gudang = [];
  for (const n of [1, 2]) gudang.push(await db.gudang.create({ data: { kode: `${CAP}-G${n}`, nama: `Gudang ${CAP} ${n}` } }));
  const [g1, g2] = gudang.map((g) => g.id);
  const barang = await db.barang.create({ data: { kode: `${CAP}-B`, nama: `Barang ${CAP}`, hargaBeli: 0, hargaJual: 50_000, perusahaanId: "utama" } });
  const lain = [];
  for (const i of URUT) lain.push(await db.barang.create({ data: { kode: `${CAP}-L${i}`, nama: `Barang ${CAP} lain ${i}`, hargaBeli: 1_000, hargaJual: 5_000, perusahaanId: "utama" } }));
  const perusahaanLain = await db.perusahaan.findFirstOrThrow({ where: { id: { not: "utama" }, aktif: true } });
  const proyek = await db.proyek.create({ data: { kode: `${CAP}-P`, nama: `Proyek ${CAP}`, perusahaanId: "utama" } });
  const hari = tanggalIso(new Date());
  const baris = (jumlah: number) => [{ barangId: barang.id, jumlah, harga: 50_000 }];

  await diam(async () => {
    await lakukan(() => buatPenyesuaianPersediaan(formulir({ gudangId: g1, akunLawanId: lawan, baris: [{ barangId: barang.id, jumlahSesudah: 1_000, hargaSatuan: 10_000 }] })));
    await lakukan(() => buatKasKeluar(formulir({ akunKasId: kas.id, akunLawanId: beban.id, jumlah: 1_000_000, keterangan: `${CAP} biaya` })));
  });
  const pesananJual = async () => {
    await lakukan(() => buatPesanan(formulir({ pelangganId: pelanggan.id, baris: baris(4) })));
    return db.pesananPenjualan.findFirstOrThrow({ orderBy: { nomor: "desc" }, include: { baris: true } });
  };
  const pesananBeli = async () => {
    await lakukan(() => buatPesananPembelian(formulir({ pemasokId: pemasok.id, baris: [{ barangId: barang.id, jumlah: 4, harga: 10_000 }] })));
    return db.pesananPembelian.findFirstOrThrow({ orderBy: { nomor: "desc" }, include: { baris: true } });
  };
  const siap = await diam(async () => {
    const jual = [], jualFaktur = [], beli = [], beliFaktur = [], batal = [], fj = [], fb = [], pnw = [], aset = [], lead = [];
    const tahap = await db.tahapLead.findFirst() ?? (await db.tahapLead.create({ data: { nama: `${CAP} tahap`, perusahaanId: "utama", urutan: 99 } as never }));
    for (const i of URUT) {
      jual.push(await pesananJual());
      jualFaktur.push(await pesananJual());
      const calonBatal = await pesananJual();
      await lakukan(() => buatUangMuka(formulir({ pesananId: calonBatal.id, akunId: kas.id, jumlah: 1_000 })));
      batal.push({ id: calonBatal.id, dp: (await bacaRencanaBatal(db, calonBatal.id)).sidik });
      beli.push(await pesananBeli());
      beliFaktur.push(await pesananBeli());
      const p = await pesananJual();
      await lakukan(() => buatPengiriman(formulir({ pesananId: p.id, gudangId: g1, baris: [{ barisPesananId: p.baris[0].id, barangId: barang.id, jumlah: 4 }] })));
      await lakukan(() => buatFaktur(formulir({ pesananId: p.id, ppnPersen: 0, baris: baris(4) })));
      fj.push(await db.fakturPenjualan.findFirstOrThrow({ where: { pesananId: p.id }, include: { baris: true } }));
      const q = await pesananBeli();
      await lakukan(() => buatPenerimaanBarang(formulir({ pesananId: q.id, gudangId: g1, baris: [{ barisPesananId: q.baris[0].id, barangId: barang.id, jumlah: 4 }] })));
      await lakukan(() => buatFakturPembelian(formulir({ pesananId: q.id, ppnPersen: 0, baris: [{ barangId: barang.id, jumlah: 4, harga: 10_000 }] })));
      fb.push(await db.fakturPembelian.findFirstOrThrow({ where: { pesananId: q.id } }));
      await lakukan(() => buatPenawaran(formulir({ pelangganId: pelanggan.id, baris: baris(1) })));
      pnw.push(await db.penawaranPenjualan.findFirstOrThrow({ orderBy: { nomor: "desc" } }));
      aset.push(await db.asetTetap.create({ data: { kode: `${CAP}-A${i}`, nama: `Aset ${CAP} ${i}`, hargaPerolehan: 100_000, umurBulan: 12, akunAsetId: asetAkun.id, akunBebanPenyusutanId: beban.id, akunAkumulasiPenyusutanId: akumulasi.id, statusPersetujuan: "DISETUJUI" } }));
      lead.push(await db.lead.create({ data: { perusahaanId: tahap.perusahaanId, nama: `${CAP} ${i}`, namaUsaha: `Usaha ${CAP} ${i}`, telepon: `08990000${i}`, whatsapp: `08990000${i}`, sumber: "Uji", tahapId: tahap.id, dibuatOlehNama: "Uji" } }));
    }
    return { jual, jualFaktur, batal, beli, beliFaktur, fj, fb, pnw, aset, lead };
  });

  const pelaku = { id: "skrip-uji", nama: "Skrip Uji", peran: "ADMIN" } as unknown as PenggunaSesi;
  const isianBarang = { gudangId: g1, namaPengambil: CAP, namaPelapor: CAP, nomorTelepon: "081234567890", baris: [{ barangId: barang.id, jumlah: 1 }] };
  const ulang = (kerja: (i: number) => Kiriman) => URUT.map(kerja);
  const jalur: Record<string, Jalur> = {
    PNW: { model: "penawaranPenjualan", kiriman: ulang(() => () => buatPenawaran(formulir({ pelangganId: pelanggan.id, baris: baris(1) }))) },
    PSJ: { model: "pesananPenjualan", kiriman: [...ulang(() => () => buatPesanan(formulir({ pelangganId: pelanggan.id, baris: baris(1) }))), ...siap.pnw.map((p) => () => konversiPenawaranKePesanan(p.id))] },
    SJ: { model: "pengirimanPesanan", kiriman: siap.jual.map((p) => () => buatPengiriman(formulir({ pesananId: p.id, gudangId: g1, baris: [{ barisPesananId: p.baris[0].id, barangId: barang.id, jumlah: 4 }] }))) },
    FJ: { model: "fakturPenjualan", kiriman: siap.jualFaktur.map((p) => () => buatFaktur(formulir({ pesananId: p.id, ppnPersen: 0, baris: baris(4) }))) },
    UM: { model: "uangMukaPelanggan", kiriman: siap.jual.map((p) => () => buatUangMuka(formulir({ pesananId: p.id, akunId: kas.id, jumlah: 1_000 }))) },
    BTL: { model: "pembatalanPesanan", kiriman: siap.batal.map((p) => () => batalkanPesanan(formulir({ pesananId: p.id, dp: p.dp, tanggal: hari, alasan: CAP, setuju: "ya" }))) },
    TRM: { model: "penerimaanPenjualan", kiriman: siap.fj.map((f) => () => buatPenerimaan(formulir({ fakturId: f.id, akunId: kas.id, jumlah: 200_000 }))) },
    RJ: { model: "returPenjualan", kiriman: siap.fj.map((f) => () => buatRetur(formulir({ fakturId: f.id, gudangId: g1, baris: [{ barisFakturId: f.baris[0].id, barangId: barang.id, jumlah: 1 }] }))) },
    PSB: { model: "pesananPembelian", kiriman: ulang(() => () => buatPesananPembelian(formulir({ pemasokId: pemasok.id, baris: [{ barangId: barang.id, jumlah: 1, harga: 10_000 }] }))) },
    TB: { model: "penerimaanBarang", kiriman: siap.beli.map((p) => () => buatPenerimaanBarang(formulir({ pesananId: p.id, gudangId: g1, baris: [{ barisPesananId: p.baris[0].id, barangId: barang.id, jumlah: 4 }] }))) },
    FB: { model: "fakturPembelian", kiriman: siap.beliFaktur.map((p) => () => buatFakturPembelian(formulir({ pesananId: p.id, ppnPersen: 0, baris: [{ barangId: barang.id, jumlah: 4, harga: 10_000 }] }))) },
    BYR: { model: "pembayaranPembelian", kiriman: siap.fb.map((f) => () => buatPembayaranPembelian(formulir({ fakturId: f.id, akunId: kas.id, jumlah: 40_000 }))) },
    RB: { model: "returPembelian", kiriman: siap.fb.map((f) => () => buatReturPembelian(formulir({ fakturId: f.id, gudangId: g1, baris: [{ barangId: barang.id, jumlah: 1 }] }))) },
    KRJ: { model: "pengembalianReturPenjualan", kiriman: siap.fj.map((f) => async () => buatPengembalianReturPenjualan(formulir({ returId: (await db.returPenjualan.findFirstOrThrow({ where: { fakturId: f.id } })).id, akunId: kas.id, tanggal: hari, jumlah: 1_000 }))) },
    KRB: { model: "pengembalianReturPembelian", kiriman: siap.fb.map((f) => async () => buatPengembalianReturPembelian(formulir({ returId: (await db.returPembelian.findFirstOrThrow({ where: { fakturId: f.id } })).id, akunId: kas.id, tanggal: hari, jumlah: 1_000 }))) },
    PS: {
      model: "penyesuaianPersediaan",
      kiriman: [
        ...lain.map((b) => () => buatPenyesuaianPersediaan(formulir({ gudangId: g2, akunLawanId: lawan, baris: [{ barangId: b.id, jumlahSesudah: 5 }] }))),
        ...ulang((i) => () => buatDataInduk("barang", formulir({ kode: `${CAP}-N${i}`, nama: `Barang ${CAP} baru ${i}`, jenis: "BARANG", satuan: "pcs", hargaBeli: 1_000, hargaJual: 2_000, aktif: "on", jumlahAwal: 3, gudangAwalId: g2, akunLawanAwalId: lawan }))),
      ],
    },
    PB: { model: "pindahBarang", kiriman: ulang(() => () => buatPindahBarang(formulir({ gudangAsalId: g1, gudangTujuanId: g2, baris: [{ barangId: barang.id, jumlah: 1 }] }))) },
    PJ: { model: "peminjamanBarang", kiriman: ulang(() => () => buatPeminjamanBarang(berfoto(isianBarang))) },
    BR: { model: "laporanKerusakanBarang", kiriman: ulang(() => () => buatLaporanKerusakan(berfoto(isianBarang))) },
    KM: { model: "jurnal", kiriman: ulang(() => () => buatKasMasuk(formulir({ akunKasId: kas.id, akunLawanId: labaRugi.id, jumlah: 1_000, keterangan: CAP }))) },
    KK: { model: "jurnal", kiriman: ulang(() => () => buatKasKeluar(formulir({ akunKasId: kas.id, akunLawanId: beban.id, jumlah: 1_000, keterangan: CAP }))) },
    JU: { model: "jurnal", kiriman: ulang(() => () => buatJurnalManual(formulir({ keterangan: CAP, baris: [{ akunId: beban.id, debit: 1_000, kredit: 0 }, { akunId: labaRugi.id, debit: 0, kredit: 1_000 }] }))) },
    PRV: { model: "prive", kiriman: ulang(() => () => buatPrive(formulir({ pemilikNama: CAP, akunKasId: kas.id, akunPriveId: prive.id, jumlah: 1_000, keterangan: CAP }))) },
    AP: { model: "transaksiAntarPerusahaan", kiriman: ulang(() => () => buatTransaksiAntarPerusahaan(formulir({ jenis: "TAGIH", pemberiId: "utama", penerimaId: perusahaanLain.id, tanggal: hari, jumlah: 1_000, keterangan: `${CAP} antar`, akunPemberiId: labaRugi.id, akunPenerimaId: beban.id }))) },
    ALB: { model: "alokasiBiayaProyek", kiriman: ulang(() => () => buatAlokasiBiayaProyek(formulir({ tanggal: hari, akunBebanId: beban.id, keterangan: CAP, baris: [{ proyekId: proyek.id, jumlah: 1_000 }] }))) },
    "JU-LPS": { model: "jurnal", kiriman: siap.aset.map((a) => () => lepasAset(formulir({ asetId: a.id, jenis: "DIHAPUS", hargaJual: 0, akunLabaRugiId: labaRugi.id }))) },
    AJU: { model: "pengajuanPerubahan", kiriman: lain.map((b) => () => db.$transaction((tx) => buatPengajuanPerubahan(tx, pelaku, { jenis: "HARGA_MINIMUM", barang: b, nilaiLama: D(0), nilaiBaru: D(100) }))) },
    GJ: { model: "penggajian", kiriman: ulang((i) => () => db.$transaction(async (tx) => tx.penggajian.create({ data: { nomor: await nomorDokumenTerkunci(tx, tx.penggajian, "GJ"), periode: `${CAP}-${i}`, bulan: `${1950 + i}-01`, akunKasId: kas.id, penggunaNama: CAP } }))) },
    SPP: { model: "setoranPph21", kiriman: ulang(() => () => db.$transaction(async (tx) => tx.setoranPph21.create({ data: { nomor: await nomorDokumenTerkunci(tx, tx.setoranPph21, "SPP"), masaPajak: hari.slice(0, 7), tanggal: new Date(), akunKasId: kas.id, jumlah: 1_000, dibuatOlehNama: CAP } }))) },
  };

  const gagalan: string[] = [];
  const kirim = async (nama: string, daftar: Kiriman[]) => {
    const galat = new Map<string, number>();
    await Promise.all(daftar.map(async (k) => {
      try {
        await lakukan(k);
      } catch (e) {
        const pesan = (e as Error).message.split("\n").filter(Boolean).at(-1)!.slice(0, 160);
        galat.set(pesan, (galat.get(pesan) ?? 0) + 1);
      }
    }));
    for (const [pesan, n] of galat) gagalan.push(`${nama} ${n}x ${pesan}`);
    return [...galat.values()].reduce((a, b) => a + b, 0);
  };
  const ringkas: string[] = [];
  for (const [nama, j] of Object.entries(jalur)) {
    const sebelum = (await baruSejak(j.model)).length;
    const ditolak = await diam(() => kirim(nama, j.kiriman));
    const bertambah = (await baruSejak(j.model)).length - sebelum;
    ringkas.push(`${nama} ${j.kiriman.length}/${ditolak}`);
    if (bertambah < j.kiriman.length - ditolak) gagalan.push(`${nama}: ${j.kiriman.length} kiriman hanya menjadi ${bertambah} dokumen`);
  }
  console.log(`kiriman/ditolak per jenis: ${ringkas.join(", ")}`);
  const ditolakLead = await diam(() => kirim("PLG", siap.lead.map((l) => () => konversiLeadKePelanggan(l.id, formulir({ abaikanMirip: "1" })))));
  const kodeBaru = (await db.pelanggan.findMany({ where: { nama: { startsWith: `Usaha ${CAP}` } } })).map((p) => p.kode);
  if (kodeBaru.length !== N) gagalan.push(`PLG: ${kodeBaru.length} pelanggan dari ${N} lead`);
  console.log(`kode pelanggan dari ${N} lead serentak: ${ditolakLead} ditolak`);

  const campuran = [jalur.PNW.kiriman, jalur.PSB.kiriman, jalur.KM.kiriman, jalur.KK.kiriman, jalur.PB.kiriman, jalur.PJ.kiriman, jalur.BR.kiriman, jalur.PRV.kiriman, jalur.AP.kiriman, jalur.ALB.kiriman, jalur.JU.kiriman].flat();
  const ditolakCampur = await diam(() => kirim("campuran", campuran));
  console.log(`${campuran.length} kiriman 11 jenis dokumen sekaligus: ${ditolakCampur} ditolak`);
  pastikan(gagalan.length === 0, gagalan.length ? gagalan.join("; ") : "tidak ada kiriman sah yang ditolak karena nomor, dan tiap kiriman menjadi satu dokumen");

  const tahun = tahunIniWib();
  const pnwTerakhir = await db.penawaranPenjualan.findFirstOrThrow({ orderBy: { nomor: "desc" } });
  if (Number(pnwTerakhir.nomor.slice(-4)) < 9998) await db.penawaranPenjualan.update({ where: { id: pnwTerakhir.id }, data: { nomor: `PNW-${tahun}-9998` } });
  await diam(() => kirim("lewat 9999", ulang(() => () => buatPenawaran(formulir({ pelangganId: pelanggan.id, baris: baris(1) })))));
  const lewat = (await baruSejak("penawaranPenjualan")).map((d) => Number(d.nomor.split("-")[2])).filter((n) => n > 9998).sort((a, b) => a - b);
  pastikan(gagalan.length === 0 && lewat.join() === URUT.map((i) => 9999 + i).join(), `nomor melewati 9999 tanpa bentrok: ${lewat[0]} sampai ${lewat.at(-1)}`);
  pastikan((await nomorDokumenBerikutnya(db.penawaranPenjualan, "PNW")) === `PNW-${tahun}-${9999 + N}`, `nomor sesudahnya PNW-${tahun}-${9999 + N}`);
}

async function bersihkan() {
  if (awal.size === 0) return;
  for (const [nama, jenis] of DOKUMEN) for (const d of await baruSejak(nama)) await lakukan(() => hapusDokumen(jenis, d.id));
  await db.alokasiBiayaProyek.deleteMany({ where: { id: { in: (await baruSejak("alokasiBiayaProyek")).map((d) => d.id) } } });
  await db.pelepasanAset.deleteMany({ where: { aset: { kode: { startsWith: CAP } } } });
  await db.asetTetap.deleteMany({ where: { kode: { startsWith: CAP } } });
  await db.penggajian.deleteMany({ where: { penggunaNama: CAP } });
  await db.setoranPph21.deleteMany({ where: { dibuatOlehNama: CAP } });
  const jurnal = (await baruSejak("jurnal")).map((d) => d.id);
  await db.barisJurnal.deleteMany({ where: { jurnalId: { in: jurnal } } });
  await db.jurnal.deleteMany({ where: { id: { in: jurnal } } });
  const aju = (await baruSejak("pengajuanPerubahan")).map((d) => d.nomor);
  await db.notifikasi.deleteMany({ where: { judul: { in: aju.map((n) => `Persetujuan diminta: Perubahan Harga ${n}`) } } });
  await db.pengajuanPerubahan.deleteMany({ where: { nomor: { in: aju } } });
  await db.lead.deleteMany({ where: { nama: { startsWith: CAP } } });
  await db.tahapLead.deleteMany({ where: { nama: `${CAP} tahap` } });
  await db.pelanggan.deleteMany({ where: { nama: { startsWith: `Usaha ${CAP}` } } });
  const barang = (await db.barang.findMany({ where: { nama: { startsWith: `Barang ${CAP}` } }, select: { id: true } })).map((b) => b.id);
  await db.stokBarang.deleteMany({ where: { barangId: { in: barang } } });
  await db.barang.deleteMany({ where: { id: { in: barang } } });
  await db.proyek.deleteMany({ where: { kode: `${CAP}-P` } });
  await db.gudang.deleteMany({ where: { kode: { startsWith: `${CAP}-G` } } });
  await db.akun.deleteMany({ where: { kode: { startsWith: `${CAP}-` } } });
  await db.logAktivitas.deleteMany({ where: { waktu: { gte: mulaiUji } } });
}

main()
  .catch((e) => {
    if (!process.exitCode) console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    console.log = () => {};
    try {
      await bersihkan();
    } catch (e) {
      console.error("Pembersihan data uji gagal", e);
      process.exitCode = 1;
    }
    console.log = catatan;
    await db.$disconnect();
  });
