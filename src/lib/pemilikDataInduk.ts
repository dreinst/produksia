import { db } from "@/lib/db";
import { BIDANG_PERUSAHAAN } from "@/lib/konfigurasiDataInduk";
import { PERUSAHAAN_UTAMA, namaPerusahaan, pastikanAkunMilik, pastikanTerakses } from "@/lib/perusahaan";

export const ENTITAS_BERPEMILIK = new Set(["akun", "barang", "gudang", "proyek", "karyawan"]);

export type DataLama = { perusahaanId: string | null; kode: string; jenis?: string; status?: string };

function pemilikBawaan(slug: string): string | null {
  return slug === "akun" || slug === "gudang" ? null : PERUSAHAAN_UTAMA;
}

async function daftarKodePerusahaan(ids: (string | null)[]): Promise<string> {
  const unik = [...new Set(ids.filter((x): x is string => !!x))];
  const daftar = await db.perusahaan.findMany({ where: { id: { in: unik } }, select: { kode: true }, orderBy: { kode: "asc" } });
  return daftar.map((p) => p.kode).join(", ");
}

const KOLOM_PEMETAAN_AKUN = [
  "piutangUsahaId", "persediaanId", "hppId", "pendapatanPenjualanId", "utangUsahaId", "bebanJasaId", "barangBelumDitagihId",
  "selisihPersediaanId", "barangTerkirimId", "uangMukaPelangganId", "labaDitahanId", "diskonPenjualanId", "pendapatanLainId", "selisihKursId",
] as const;

const KOLOM_AKUN_PAJAK = ["akunPpnKeluaranId", "akunPpnMasukanId", "akunPph23DimukaId", "akunPph23DipotongId", "akunBebanPphFinalId", "akunHutangPphFinalId"] as const;

export const KOLOM_AKUN_BARANG = ["akunPendapatanId", "akunPersediaanId", "akunHppId", "akunBebanId"] as const;

async function pastikanAkunTanpaRujukanLain(id: string, kode: string, baru: string): Promise<void> {
  const milik = `tidak bisa dijadikan milik ${await namaPerusahaan(db, baru)}`;
  const belumDisetujui = { NOT: { perusahaanId: baru }, statusPersetujuan: { not: "DISETUJUI" as const } };
  const [pemetaan, tambahan, pengaturan, barang, karyawan, kas, penyesuaian, gaji, aset] = await Promise.all([
    db.pemetaanAkun.count({ where: { OR: KOLOM_PEMETAAN_AKUN.map((k) => ({ [k]: id })) } }),
    db.pemetaanAkunTambahan.findFirst({ where: { akunId: id }, select: { kunci: true } }),
    db.pengaturanPerusahaan.findMany({ where: { OR: KOLOM_AKUN_PAJAK.map((k) => ({ [k]: id })) }, select: { id: true, perusahaanId: true } }),
    db.barang.findFirst({ where: { AND: [{ OR: KOLOM_AKUN_BARANG.map((k) => ({ [k]: id })) }, { OR: [{ perusahaanId: null }, { perusahaanId: { not: baru } }] }] }, select: { kode: true, perusahaanId: true }, orderBy: { kode: "asc" } }),
    db.karyawan.findFirst({ where: { akunBebanId: id, NOT: { perusahaanId: baru } }, select: { kode: true, perusahaanId: true }, orderBy: { kode: "asc" } }),
    db.dokumenKas.findFirst({ where: { OR: [{ akunKasId: id }, { akunLawanId: id }], NOT: { perusahaanId: baru }, statusPersetujuan: { not: "DISETUJUI" } }, select: { nomor: true, perusahaanId: true }, orderBy: { nomor: "asc" } }),
    db.penyesuaianPersediaan.findFirst({ where: { akunLawanId: id, ...belumDisetujui }, select: { nomor: true, perusahaanId: true }, orderBy: { nomor: "asc" } }),
    db.penggajian.findFirst({ where: { akunKasId: id, ...belumDisetujui }, select: { nomor: true, perusahaanId: true }, orderBy: { nomor: "asc" } }),
    db.asetTetap.findFirst({
      where: { OR: [{ akunAsetId: id }, { akunBebanPenyusutanId: id }, { akunAkumulasiPenyusutanId: id }, { akunPembayaranId: id }], NOT: { perusahaanId: baru }, status: "AKTIF" },
      select: { kode: true, perusahaanId: true },
      orderBy: { kode: "asc" },
    }),
  ]);
  if (pemetaan > 0 || tambahan) throw new Error(`Akun ${kode} dipakai pemetaan akun${tambahan ? ` tambahan ${tambahan.kunci}` : ""} yang berlaku untuk semua perusahaan; ${milik}`);
  const pajakLain = pengaturan.filter((p) => p.perusahaanId !== baru).map((p) => p.perusahaanId);
  if (pajakLain.length === 0 && pengaturan.some((p) => p.id === "default")) {
    const tanpaPengaturan = await db.perusahaan.findMany({ where: { id: { not: PERUSAHAAN_UTAMA }, pengaturan: { is: null } }, select: { id: true } });
    pajakLain.push(...tanpaPengaturan.map((p) => p.id));
  }
  if (pajakLain.length > 0) throw new Error(`Akun ${kode} dipakai pengaturan pajak ${await daftarKodePerusahaan(pajakLain)}; ${milik}`);
  if (barang) throw new Error(`Akun ${kode} dipakai akun khusus barang ${barang.kode} ${barang.perusahaanId ? `milik ${await daftarKodePerusahaan([barang.perusahaanId])}` : "bersama"}; ${milik}`);
  if (karyawan) throw new Error(`Akun ${kode} dipakai akun beban karyawan ${karyawan.kode} di ${await daftarKodePerusahaan([karyawan.perusahaanId])}; ${milik}`);
  if (kas) throw new Error(`Akun ${kode} dipakai dokumen kas ${kas.nomor} ${await daftarKodePerusahaan([kas.perusahaanId])} yang belum disetujui; ${milik}`);
  if (penyesuaian) throw new Error(`Akun ${kode} dipakai penyesuaian stok ${penyesuaian.nomor} ${await daftarKodePerusahaan([penyesuaian.perusahaanId])} yang belum disetujui; ${milik}`);
  if (gaji) throw new Error(`Akun ${kode} dipakai penggajian ${gaji.nomor} ${await daftarKodePerusahaan([gaji.perusahaanId])} yang belum disetujui; ${milik}`);
  if (aset) throw new Error(`Akun ${kode} dipakai aset tetap ${aset.kode} ${await daftarKodePerusahaan([aset.perusahaanId])}; ${milik}`);
}

export async function pemakaianBarang(id: string): Promise<string[]> {
  const ada = { where: { barangId: id } };
  const daftar: [string, Promise<number>][] = [
    ["stok", db.stokBarang.count({ where: { barangId: id, jumlah: { not: 0 } } })],
    ["penawaran penjualan", db.barisPenawaranPenjualan.count(ada)],
    ["pesanan penjualan", db.barisPesananPenjualan.count(ada)],
    ["pengiriman", db.barisPengiriman.count(ada)],
    ["faktur penjualan", db.barisFakturPenjualan.count(ada)],
    ["retur penjualan", db.barisReturPenjualan.count(ada)],
    ["pesanan pembelian", db.barisPesananPembelian.count(ada)],
    ["penerimaan barang", db.barisPenerimaanBarang.count(ada)],
    ["faktur pembelian", db.barisFakturPembelian.count(ada)],
    ["retur pembelian", db.barisReturPembelian.count(ada)],
    ["pindah barang", db.barisPindahBarang.count(ada)],
    ["penyesuaian stok", db.barisPenyesuaianPersediaan.count(ada)],
    ["peminjaman barang", db.barisPeminjamanBarang.count(ada)],
    ["laporan kerusakan", db.barisKerusakanBarang.count(ada)],
  ];
  const jumlah = await Promise.all(daftar.map(([, n]) => n));
  return daftar.flatMap(([nama], i) => (jumlah[i] > 0 ? [nama] : []));
}

async function pastikanGantiPemilikAman(slug: string, id: string, lama: DataLama, baru: string | null): Promise<void> {
  if (slug === "akun") {
    if (baru === null) return;
    const jurnal = await db.jurnal.findMany({ where: { perusahaanId: { not: baru }, baris: { some: { akunId: id } } }, distinct: ["perusahaanId"], select: { perusahaanId: true } });
    if (jurnal.length > 0) throw new Error(`Akun ${lama.kode} sudah dipakai jurnal ${await daftarKodePerusahaan(jurnal.map((j) => j.perusahaanId))}; tidak bisa dijadikan milik ${await namaPerusahaan(db, baru)}`);
    await pastikanAkunTanpaRujukanLain(id, lama.kode, baru);
    return;
  }
  if (slug === "barang") {
    if ((await pemakaianBarang(id)).length > 0) throw new Error("Pemilik barang tidak bisa diganti setelah barang punya stok atau transaksi; daftarkan barang baru untuk perusahaan lain");
    return;
  }
  if (slug === "gudang") {
    if (baru === null) return;
    const lain = { perusahaanId: { not: baru } };
    const [stok, ...dokumen] = await Promise.all([
      db.stokBarang.findMany({ where: { gudangId: id, jumlah: { not: 0 }, barang: { NOT: { perusahaanId: baru } } }, select: { barang: { select: { perusahaanId: true } } } }),
      db.pengirimanPesanan.findMany({ where: { gudangId: id, ...lain }, select: { perusahaanId: true }, distinct: ["perusahaanId"] }),
      db.returPenjualan.findMany({ where: { gudangId: id, ...lain }, select: { perusahaanId: true }, distinct: ["perusahaanId"] }),
      db.penerimaanBarang.findMany({ where: { gudangId: id, ...lain }, select: { perusahaanId: true }, distinct: ["perusahaanId"] }),
      db.returPembelian.findMany({ where: { gudangId: id, ...lain }, select: { perusahaanId: true }, distinct: ["perusahaanId"] }),
      db.penyesuaianPersediaan.findMany({ where: { gudangId: id, ...lain }, select: { perusahaanId: true }, distinct: ["perusahaanId"] }),
      db.pindahBarang.findMany({ where: { OR: [{ gudangAsalId: id }, { gudangTujuanId: id }], ...lain }, select: { perusahaanId: true }, distinct: ["perusahaanId"] }),
      db.peminjamanBarang.findMany({ where: { gudangId: id, ...lain }, select: { perusahaanId: true }, distinct: ["perusahaanId"] }),
      db.laporanKerusakanBarang.findMany({ where: { gudangId: id, ...lain }, select: { perusahaanId: true }, distinct: ["perusahaanId"] }),
    ]);
    const pemakai = [...stok.map((s) => s.barang.perusahaanId), ...dokumen.flat().map((d) => d.perusahaanId)];
    if (pemakai.length > 0) throw new Error(`Gudang ${lama.kode} masih dipakai stok atau dokumen ${await daftarKodePerusahaan(pemakai)}; tidak bisa dijadikan milik ${await namaPerusahaan(db, baru)}`);
    return;
  }
  if (slug === "proyek") {
    if (baru === null) throw new Error("Perusahaan pemilik event wajib diisi");
    const lain = { proyekId: id, perusahaanId: { not: baru } };
    const pilih = { select: { perusahaanId: true }, distinct: ["perusahaanId" as const] };
    const [ap, ...dokumen] = await Promise.all([
      db.transaksiAntarPerusahaan.findMany({ where: { OR: [{ proyekPemberiId: id, pemberiId: { not: baru } }, { proyekPenerimaId: id, penerimaId: { not: baru } }] }, select: { pemberiId: true, penerimaId: true, proyekPemberiId: true } }),
      db.penawaranPenjualan.findMany({ where: lain, ...pilih }),
      db.pesananPenjualan.findMany({ where: lain, ...pilih }),
      db.pesananPembelian.findMany({ where: lain, ...pilih }),
      db.jurnal.findMany({ where: { OR: [lain, { perusahaanId: { not: baru }, baris: { some: { proyekId: id } } }] }, ...pilih }),
      db.dokumenKas.findMany({ where: { OR: [lain, { perusahaanId: { not: baru }, rincianProyek: { some: { proyekId: id } } }] }, ...pilih }),
      db.penggajian.findMany({ where: lain, ...pilih }),
      db.talanganMitra.findMany({ where: lain, ...pilih }),
      db.pembayaranMitra.findMany({ where: lain, ...pilih }),
      db.konten.findMany({ where: lain, ...pilih }),
      db.tugasDesain.findMany({ where: lain, ...pilih }),
      db.kampanye.findMany({ where: lain, ...pilih }),
      db.berkas.findMany({ where: lain, ...pilih }),
      db.alokasiBiayaProyek.findMany({ where: { perusahaanId: { not: baru }, baris: { some: { proyekId: id } } }, ...pilih }),
    ]);
    const pemakai = [...ap.map((t) => (t.proyekPemberiId === id ? t.pemberiId : t.penerimaId)), ...dokumen.flat().map((d) => d.perusahaanId)];
    if (pemakai.length > 0) throw new Error(`Proyek ${lama.kode} sudah punya jurnal atau dokumen ${await daftarKodePerusahaan(pemakai)}; perusahaan pemilik event tidak bisa diganti ke ${await namaPerusahaan(db, baru)}`);
    const sumberLain = { perusahaanId: { not: baru }, barisAnggaranProyek: { some: { proyekId: id } } };
    const sumber = (await Promise.all([db.penawaranPenjualan.findMany({ where: sumberLain, ...pilih }), db.pesananPenjualan.findMany({ where: sumberLain, ...pilih })])).flat();
    if (sumber.length > 0) throw new Error(`Proyek ${lama.kode} punya baris anggaran yang bersumber dokumen ${await daftarKodePerusahaan(sumber.map((d) => d.perusahaanId))}; perusahaan pemilik event tidak bisa diganti ke ${await namaPerusahaan(db, baru)}`);
    return;
  }
  if (slug === "karyawan") {
    if (baru === null) throw new Error("Perusahaan pemberi kerja wajib diisi");
    const gaji = await db.penggajian.findMany({ where: { perusahaanId: { not: baru }, baris: { some: { karyawanId: id } } }, distinct: ["perusahaanId"], select: { perusahaanId: true } });
    if (gaji.length > 0) throw new Error(`Karyawan ${lama.kode} sudah masuk penggajian ${await daftarKodePerusahaan(gaji.map((g) => g.perusahaanId))}; tidak bisa dipindah ke ${await namaPerusahaan(db, baru)}`);
  }
}

export async function periksaPemilik(slug: string, id: string | null, data: Record<string, unknown>, lama: DataLama | null): Promise<void> {
  if (!ENTITAS_BERPEMILIK.has(slug)) return;
  const baru = data[BIDANG_PERUSAHAAN] as string | null | undefined;
  const pemilikTujuan = baru !== undefined ? baru : lama ? lama.perusahaanId : pemilikBawaan(slug);
  await pastikanTerakses({ perusahaanId: pemilikTujuan }, "Perusahaan tidak ditemukan");
  if (typeof baru === "string" && baru !== lama?.perusahaanId) {
    const p = await db.perusahaan.findUnique({ where: { id: baru }, select: { nama: true, aktif: true } });
    if (!p) throw new Error("Perusahaan tidak ditemukan");
    if (!p.aktif) throw new Error(`Perusahaan ${p.nama} sudah diarsipkan; pilih perusahaan yang aktif`);
  }
  if (slug === "barang") {
    const jenisAkhir = (data.jenis as string | undefined) ?? lama?.jenis ?? "BARANG";
    const pemilikAkhir = baru !== undefined ? baru : lama ? lama.perusahaanId : PERUSAHAAN_UTAMA;
    if (jenisAkhir === "BARANG" && pemilikAkhir === null) throw new Error("Barang jenis BARANG wajib milik satu perusahaan");
  }
  if (lama && id && baru !== undefined && baru !== lama.perusahaanId) await pastikanGantiPemilikAman(slug, id, lama, baru);
  await periksaAkunKhusus(slug, data, lama, baru);
}

async function periksaAkunKhusus(slug: string, data: Record<string, unknown>, lama: DataLama | null, baru: string | null | undefined): Promise<void> {
  if (slug !== "barang" && slug !== "karyawan") return;
  const kolom: readonly string[] = slug === "barang" ? KOLOM_AKUN_BARANG : ["akunBebanId"];
  const akunIds = kolom.map((k) => (k in data ? data[k] : (lama as Record<string, unknown> | null)?.[k])).filter((x): x is string => typeof x === "string" && x !== "");
  if (akunIds.length === 0) return;
  const pemilikAkhir = baru !== undefined ? baru : lama ? lama.perusahaanId : PERUSAHAAN_UTAMA;
  if (pemilikAkhir) {
    await pastikanAkunMilik(db, akunIds, pemilikAkhir);
    return;
  }
  const berpemilik = await db.akun.findFirst({ where: { id: { in: akunIds }, perusahaanId: { not: null } }, select: { kode: true, nama: true, perusahaanId: true }, orderBy: { kode: "asc" } });
  if (berpemilik) throw new Error(`Akun ${berpemilik.kode} ${berpemilik.nama} milik ${await namaPerusahaan(db, berpemilik.perusahaanId!)}; jasa bersama hanya bisa memakai akun khusus bersama`);
}
