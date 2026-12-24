"use server";

import { wajibHakAksi } from "@/lib/otentikasi";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { nomorDokumenBerikutnya, nomorDokumenTerkunci } from "@/lib/penomoran";
import { kunciBarisPesananPembelian, kunciFakturPembelian } from "@/lib/kunciDokumen";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { D, format, uang, kali, bacaUang, jumlahkan, type Desimal } from "@/lib/uang";
import { kunciStokUrut, kurangiStok, tambahStok, labelBarang, jenisBarang, perbaruiHargaRata, sesuaikanHargaRata, urutBarang } from "@/lib/stok";
import {
  catatJurnalPenerimaanBarang,
  catatJurnalFakturPembelian,
  catatJurnalPembayaranPembelian,
  catatJurnalReturPembelian,
} from "@/lib/akuntansi";
import { tandaiProyek } from "@/lib/akuntansi";
import { pastikanAkunKasBank } from "@/lib/baganAkun";
import { bacaProyekId } from "@/lib/proyek";
import { pastikanDokumenSah } from "@/lib/dokumenSah";
import { dataLangsungDisetujui, persetujuanWajib, dataDraf } from "@/lib/persetujuan";
import { bacaMataUangDokumen, nilaiDalamMataUang } from "@/lib/mataUang";
import { ambilPengaturanPerusahaan, bacaTarifPpn, hitungPpn, pesanAkunPajakBelumDiatur, tanggalJatuhTempo } from "@/lib/pengaturanPerusahaan";
import {
  PERUSAHAAN_UTAMA,
  pastikanBarangMilik,
  pastikanGudangMilik,
  pastikanTerakses,
  PESAN_DATA_TIDAK_ADA,
  perusahaanDariInduk,
  perusahaanDokumenBaru,
} from "@/lib/perusahaan";

type BarisInput = { barangId: string; jumlah: Desimal; harga: Desimal };

function bacaJson(raw: FormDataEntryValue | null, pesanKosong: string): unknown[] {
  if (typeof raw !== "string" || !raw) throw new Error(pesanKosong);
  let hasilBaca: unknown;
  try {
    hasilBaca = JSON.parse(raw);
  } catch {
    throw new Error("Format baris barang tidak valid");
  }
  if (!Array.isArray(hasilBaca)) throw new Error(pesanKosong);
  return hasilBaca;
}

function bacaBaris(dataFormulir: FormData): BarisInput[] {
  const hasilBaca = bacaJson(dataFormulir.get("baris"), "Minimal 1 baris barang wajib diisi") as {
    barangId?: string;
    jumlah?: string | number;
    harga?: string | number;
  }[];
  const daftarBaris = hasilBaca
    .filter((l) => l.barangId)
    .map((l) => ({ barangId: String(l.barangId), jumlah: uang(l.jumlah), harga: uang(l.harga) }))
    .filter((l) => l.jumlah.gt(0));
  if (daftarBaris.length === 0) throw new Error("Minimal 1 baris barang dengan jumlah > 0 wajib diisi");
  if (daftarBaris.some((l) => l.harga.isNegative())) throw new Error("Harga tidak boleh negatif");
  return daftarBaris;
}

function bacaBarisJumlah<T extends { barangId?: string; jumlah?: string | number }>(
  dataFormulir: FormData,
  pesanKosong: string,
): (T & { jumlah: Desimal })[] {
  const hasilBaca = bacaJson(dataFormulir.get("baris"), pesanKosong) as T[];
  const daftarBaris = hasilBaca.filter((l) => l.barangId).map((l) => ({ ...l, jumlah: uang(l.jumlah) })).filter((l) => l.jumlah.gt(0));
  if (daftarBaris.length === 0) throw new Error(pesanKosong);
  return daftarBaris;
}

function totalBaris(daftarBaris: BarisInput[]): Desimal {
  return jumlahkan(daftarBaris.map((l) => kali(l.jumlah, l.harga)));
}

function statusFaktur(total: Desimal, dibayar: Desimal, retur: Desimal): "DRAF" | "SEBAGIAN" | "LUNAS" {
  if (dibayar.plus(retur).gte(total)) return "LUNAS";
  return dibayar.gt(0) || retur.gt(0) ? "SEBAGIAN" : "DRAF";
}

export async function buatPesananPembelian(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("pesanan-pembelian.buat");
  const pemasokId = String(dataFormulir.get("pemasokId") ?? "");
  if (!pemasokId) throw new Error("Pemasok wajib dipilih");
  const daftarBaris = bacaBaris(dataFormulir);
  const total = totalBaris(daftarBaris);

  const perusahaanId = await perusahaanDokumenBaru(dataFormulir);
  await pastikanBarangMilik(db, daftarBaris.map((l) => l.barangId), perusahaanId);
  const proyekId = await bacaProyekId(dataFormulir, db, perusahaanId);
  const nomor = await nomorDokumenBerikutnya(db.pesananPembelian, "PSB");

  await db.pesananPembelian.create({
    data: {
      nomor,
      perusahaanId,
      pemasokId,
      proyekId,
      total,
      ...dataLangsungDisetujui(pengguna),
      baris: { create: daftarBaris.map((l) => ({ barangId: l.barangId, jumlah: l.jumlah, harga: l.harga })) },
    },
  });

  revalidatePath("/pembelian/pesanan");
  redirect("/pembelian/pesanan");
}

export async function buatPenerimaanBarang(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("penerimaan-barang.buat");
  const pesananId = String(dataFormulir.get("pesananId") ?? "");
  const gudangId = String(dataFormulir.get("gudangId") ?? "");
  if (!pesananId) throw new Error("Pesanan wajib dipilih");
  if (!gudangId) throw new Error("Gudang wajib dipilih");

  const daftarBaris = bacaBarisJumlah<{ barisPesananId: string; barangId: string; jumlah: string | number }>(
    dataFormulir,
    "Minimal 1 baris barang wajib diterima",
  );

  const induk = await pastikanTerakses(await db.pesananPembelian.findUnique({ where: { id: pesananId }, select: { perusahaanId: true, nomor: true } }), PESAN_DATA_TIDAK_ADA, pengguna);
  const perusahaanId = perusahaanDariInduk(induk, dataFormulir);
  await pastikanGudangMilik(db, [gudangId], perusahaanId);

  await db.$transaction(async (tx) => {
    await kunciBarisPesananPembelian(tx, pesananId);
    const pesanan = await tx.pesananPembelian.findUniqueOrThrow({ where: { id: pesananId }, include: { baris: true } });
    for (const l of daftarBaris) {
      const barisPesanan = pesanan.baris.find((ol) => ol.id === l.barisPesananId);
      if (!barisPesanan) throw new Error("Baris pesanan tidak ditemukan");
      if (barisPesanan.barangId !== l.barangId) throw new Error("Barang tidak sesuai baris pesanan");
      const sisa = D(barisPesanan.jumlah).minus(barisPesanan.jumlahDiterima);
      const diminta = jumlahkan(daftarBaris.filter((x) => x.barisPesananId === l.barisPesananId).map((x) => x.jumlah));
      if (diminta.gt(sisa)) {
        throw new Error(`Kuantitas terima melebihi sisa pesanan (sisa ${format(sisa)}, diminta ${format(diminta)})`);
      }
    }
    const nomor = await nomorDokumenTerkunci(tx, tx.penerimaanBarang, "TB");
    const daftarJenis = await jenisBarang(tx, daftarBaris.map((l) => l.barangId));
    const barisNilai = daftarBaris.map((l) => ({
      barangId: l.barangId,
      jumlah: l.jumlah,
      harga: D(pesanan.baris.find((ol) => ol.id === l.barisPesananId)?.harga ?? 0),
    }));

    const penerimaan = await tx.penerimaanBarang.create({
      data: {
        nomor,
        perusahaanId,
        pesananId,
        gudangId,
        status: "DIPROSES",
        ...dataLangsungDisetujui(pengguna),
        baris: {
          create: barisNilai.map((l, i) => ({
            barisPesananId: daftarBaris[i].barisPesananId,
            barangId: l.barangId,
            jumlah: l.jumlah,
            hargaSatuan: daftarJenis.get(l.barangId) === "BARANG" ? l.harga : D(0),
          })),
        },
      },
    });

    await kunciStokUrut(tx, barisNilai.filter((l) => daftarJenis.get(l.barangId) === "BARANG").map((l) => ({ barangId: l.barangId, gudangId, buatKosong: true })));
    for (const baris of urutBarang(barisNilai)) {
      if (daftarJenis.get(baris.barangId) === "BARANG") {
        await tambahStok(tx, baris.barangId, gudangId, baris.jumlah);
        await perbaruiHargaRata(tx, baris.barangId, baris.jumlah, baris.harga, true);
      }
    }
    for (const l of daftarBaris) {
      await tx.barisPesananPembelian.update({ where: { id: l.barisPesananId }, data: { jumlahDiterima: { increment: l.jumlah } } });
    }

    const jurnal = await catatJurnalPenerimaanBarang(tx, penerimaan, barisNilai);
    if (jurnal) await tx.penerimaanBarang.update({ where: { id: penerimaan.id }, data: { jurnalId: jurnal.id } });
    await tandaiProyek(tx, jurnal, pesanan.proyekId);

    const barisTerbaru = await tx.barisPesananPembelian.findMany({ where: { pesananId } });
    const diterimaSemua = barisTerbaru.every((l) => D(l.jumlahDiterima).gte(l.jumlah));
    await tx.pesananPembelian.update({ where: { id: pesananId }, data: { status: diterimaSemua ? "DIPROSES" : "SEBAGIAN" } });
  });

  revalidatePath("/pembelian/pesanan");
  revalidatePath("/pembelian/penerimaan-barang");
  redirect("/pembelian/penerimaan-barang");
}

export async function buatFakturPembelian(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("faktur-pembelian.buat");
  const pesananId = String(dataFormulir.get("pesananId") ?? "");
  const penerimaanId = String(dataFormulir.get("penerimaanId") ?? "") || null;
  if (!pesananId) throw new Error("Pesanan wajib dipilih");
  const daftarBaris = bacaBaris(dataFormulir);
  const indukPerusahaan = await db.pesananPembelian.findUnique({ where: { id: pesananId }, select: { perusahaanId: true } });
  if (indukPerusahaan) await pastikanTerakses(indukPerusahaan, PESAN_DATA_TIDAK_ADA, pengguna);
  const pengaturan = await ambilPengaturanPerusahaan(db, indukPerusahaan?.perusahaanId ?? PERUSAHAAN_UTAMA);
  const ppnPersen = bacaTarifPpn(dataFormulir.get("ppnPersen"), pengaturan);
  const dpp = totalBaris(daftarBaris);
  const ppn = hitungPpn(dpp, ppnPersen);
  const total = dpp.plus(ppn);

  const pesanan = await pastikanTerakses(await db.pesananPembelian.findUnique({ where: { id: pesananId }, include: { baris: true } }), PESAN_DATA_TIDAK_ADA, pengguna);

  const perusahaanId = perusahaanDariInduk(pesanan, dataFormulir);
  if (penerimaanId) {
    const penerimaan = await db.penerimaanBarang.findUnique({ where: { id: penerimaanId }, select: { pesananId: true } });
    if (!penerimaan || penerimaan.pesananId !== pesananId) throw new Error("Penerimaan barang tidak sesuai pesanan pembelian ini");
  }
  const hargaPesanan = new Map(pesanan.baris.map((ol) => [ol.barangId, D(ol.harga)]));

  const pemasok = await db.pemasok.findUniqueOrThrow({ where: { id: pesanan.pemasokId }, select: { mataUangId: true } });
  const { mataUangId, kurs } = await bacaMataUangDokumen(db, dataFormulir, pemasok.mataUangId, new Date());
  const nilaiAsli = mataUangId ? nilaiDalamMataUang(total, kurs) : null;

  const perluPersetujuan = await persetujuanWajib(db);

  await db.$transaction(async (tx) => {
    await kunciBarisPesananPembelian(tx, pesananId);
    const barisSegar = await tx.barisPesananPembelian.findMany({ where: { pesananId } });
    for (const l of daftarBaris) {
      const daftarBarisPesanan = barisSegar.filter((ol) => ol.barangId === l.barangId);
      if (daftarBarisPesanan.length === 0) throw new Error("Barang tidak ada di pesanan ini");
      const sisa = jumlahkan(daftarBarisPesanan.map((ol) => D(ol.jumlah).minus(ol.jumlahDifaktur)));
      const diminta = jumlahkan(daftarBaris.filter((x) => x.barangId === l.barangId).map((x) => x.jumlah));
      if (diminta.gt(sisa)) {
        throw new Error(`Kuantitas faktur melebihi sisa yang belum ditagih (sisa ${format(sisa)}, diminta ${format(diminta)})`);
      }
    }
    const nomor = await nomorDokumenTerkunci(tx, tx.fakturPembelian, "FB");
    const daftarJenis = await jenisBarang(tx, daftarBaris.map((l) => l.barangId));
    const faktur = await tx.fakturPembelian.create({
      data: {
        nomor,
        perusahaanId,
        pemasokId: pesanan.pemasokId,
        pesananId,
        penerimaanId,
        total,
        dpp,
        ppnPersen,
        ppn,
        mataUangId,
        kurs,
        nilaiAsli,
        jatuhTempo: tanggalJatuhTempo(pengaturan.terminHari),
        ...(perluPersetujuan ? dataDraf(pengguna) : dataLangsungDisetujui(pengguna)),
        baris: {
          create: daftarBaris.map((l) => ({ barangId: l.barangId, jumlah: l.jumlah, harga: l.harga, subtotal: kali(l.jumlah, l.harga) })),
        },
      },
    });

    for (const l of urutBarang(daftarBaris)) {
      const barisPesanan = await tx.barisPesananPembelian.findFirst({ where: { pesananId, barangId: l.barangId } });
      if (barisPesanan) {
        await tx.barisPesananPembelian.update({ where: { id: barisPesanan.id }, data: { jumlahDifaktur: { increment: l.jumlah } } });
      }
      if (daftarJenis.get(l.barangId) === "BARANG") {
        const dasar = hargaPesanan.get(l.barangId) ?? l.harga;
        await sesuaikanHargaRata(tx, l.barangId, kali(l.jumlah, l.harga.minus(dasar)));
      }
    }

    if (perluPersetujuan) return;

    const jurnal = await catatJurnalFakturPembelian(tx, faktur, daftarBaris, hargaPesanan, pengaturan.akunPpnMasukanId, {
      asli: mataUangId ? { mataUangId, kurs } : null,
    });
    if (jurnal) await tx.fakturPembelian.update({ where: { id: faktur.id }, data: { jurnalId: jurnal.id } });
    await tandaiProyek(tx, jurnal, pesanan.proyekId);
  });

  revalidatePath("/pembelian/faktur");
  if (perluPersetujuan) revalidatePath("/persetujuan");
  redirect("/pembelian/faktur");
}

export async function buatPembayaranPembelian(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("pembayaran.buat");
  const fakturId = String(dataFormulir.get("fakturId") ?? "");
  const akunId = String(dataFormulir.get("akunId") ?? "");
  const metodeBayar = String(dataFormulir.get("metodeBayar") ?? "TRANSFER");
  if (!fakturId) throw new Error("Faktur wajib dipilih");
  if (!akunId) throw new Error("Akun Kas/Bank sumber wajib dipilih");
  const jumlah = bacaUang(dataFormulir.get("jumlah"), "Jumlah bayar");
  const potonganMentah = dataFormulir.get("potonganPajak");
  const potonganPajak = typeof potonganMentah === "string" && potonganMentah.trim() !== "" ? bacaUang(potonganMentah, "Potongan PPh 23", { allowZero: true }) : D(0);
  const indukPerusahaan = await db.fakturPembelian.findUnique({ where: { id: fakturId }, select: { perusahaanId: true } });
  if (indukPerusahaan) await pastikanTerakses(indukPerusahaan, PESAN_DATA_TIDAK_ADA, pengguna);
  const pengaturan = await ambilPengaturanPerusahaan(db, indukPerusahaan?.perusahaanId ?? PERUSAHAAN_UTAMA);
  if (potonganPajak.gt(0) && !pengaturan.akunPph23DipotongId) throw new Error(pesanAkunPajakBelumDiatur("Akun Hutang PPh 23", pengaturan.nama));

  const induk = await db.fakturPembelian.findUniqueOrThrow({ where: { id: fakturId }, select: { perusahaanId: true, nomor: true } });
  const perusahaanId = perusahaanDariInduk(induk, dataFormulir);
  await pastikanAkunKasBank(db, akunId, perusahaanId);
  const bayarBruto = jumlah.plus(potonganPajak);

  await db.$transaction(async (tx) => {
    await kunciFakturPembelian(tx, fakturId);
    const faktur = await tx.fakturPembelian.findUniqueOrThrow({ where: { id: fakturId }, include: { pembayaran: true, retur: true, pesanan: { select: { proyekId: true } } } });
    pastikanDokumenSah(faktur, "pembayaran");
    if (faktur.status === "LUNAS") throw new Error("Faktur ini sudah lunas");
    const sudahDibayar = jumlahkan(faktur.pembayaran.map((p) => D(p.jumlah).plus(p.potonganPajak)));
    const sudahDiretur = jumlahkan(faktur.retur.map((r) => r.total));
    const sisa = D(faktur.total).minus(sudahDibayar).minus(sudahDiretur);
    if (bayarBruto.gt(sisa)) {
      throw new Error(`Jumlah bayar + potongan pajak melebihi sisa utang (sisa ${format(sisa)})`);
    }
    const status = statusFaktur(D(faktur.total), sudahDibayar.plus(bayarBruto), sudahDiretur);
    const nomor = await nomorDokumenTerkunci(tx, tx.pembayaranPembelian, "BYR");
    const pembayaran = await tx.pembayaranPembelian.create({
      data: { nomor, perusahaanId, pemasokId: faktur.pemasokId, fakturId, akunId, jumlah, potonganPajak, metodeBayar, ...dataLangsungDisetujui(pengguna) },
    });
    await tx.fakturPembelian.update({ where: { id: fakturId }, data: { status } });
    const jurnal = await catatJurnalPembayaranPembelian(tx, pembayaran, faktur.nomor, pengaturan.akunPph23DipotongId);
    if (jurnal) await tx.pembayaranPembelian.update({ where: { id: pembayaran.id }, data: { jurnalId: jurnal.id } });
    await tandaiProyek(tx, jurnal, faktur.pesanan?.proyekId);
  });

  revalidatePath("/pembelian/pembayaran");
  revalidatePath("/pembelian/faktur");
  redirect("/pembelian/pembayaran");
}

export async function buatReturPembelian(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("retur-pembelian.buat");
  const fakturId = String(dataFormulir.get("fakturId") ?? "");
  const gudangId = String(dataFormulir.get("gudangId") ?? "");
  const alasan = String(dataFormulir.get("alasan") ?? "").trim();
  if (!fakturId) throw new Error("Faktur wajib dipilih");
  if (!gudangId) throw new Error("Gudang wajib dipilih");

  const daftarBaris = bacaBarisJumlah<{ barangId: string; jumlah: string | number }>(dataFormulir, "Minimal 1 baris barang wajib diretur");

  const induk = await pastikanTerakses(await db.fakturPembelian.findUnique({ where: { id: fakturId }, select: { perusahaanId: true, nomor: true } }), PESAN_DATA_TIDAK_ADA, pengguna);
  const perusahaanId = perusahaanDariInduk(induk, dataFormulir);
  await pastikanGudangMilik(db, [gudangId], perusahaanId);
  const pengaturan = await ambilPengaturanPerusahaan(db, perusahaanId);

  await db.$transaction(async (tx) => {
    await kunciFakturPembelian(tx, fakturId);
    const faktur = await tx.fakturPembelian.findUniqueOrThrow({
      where: { id: fakturId },
      include: { baris: true, retur: { include: { baris: true } }, pembayaran: true, pesanan: { select: { proyekId: true } } },
    });
    pastikanDokumenSah(faktur, "retur");
    for (const l of daftarBaris) {
      const difaktur = jumlahkan(faktur.baris.filter((il) => il.barangId === l.barangId).map((il) => il.jumlah));
      if (difaktur.isZero()) throw new Error("Barang tidak ada di faktur ini");
      const diretur = jumlahkan(faktur.retur.flatMap((r) => r.baris.filter((rl) => rl.barangId === l.barangId).map((rl) => rl.jumlah)));
      const sisa = difaktur.minus(diretur);
      const diminta = jumlahkan(daftarBaris.filter((x) => x.barangId === l.barangId).map((x) => x.jumlah));
      if (diminta.gt(sisa)) {
        throw new Error(`Kuantitas retur melebihi yang bisa diretur (maks ${format(sisa)}, diminta ${format(diminta)})`);
      }
    }
    const barisRetur = daftarBaris.map((l) => ({
      barangId: l.barangId,
      jumlah: l.jumlah,
      harga: D(faktur.baris.find((il) => il.barangId === l.barangId)?.harga ?? 0),
    }));
    const dpp = totalBaris(barisRetur);
    const ppn = hitungPpn(dpp, D(faktur.ppnPersen));
    const total = dpp.plus(ppn);
    const sudahDibayar = jumlahkan(faktur.pembayaran.map((p) => D(p.jumlah).plus(p.potonganPajak)));
    const sudahDiretur = jumlahkan(faktur.retur.map((r) => r.total));
    const status = statusFaktur(D(faktur.total), sudahDibayar, sudahDiretur.plus(total));

    const [daftarLabel, daftarJenis, daftarBarangRetur] = await Promise.all([
      labelBarang(tx, daftarBaris.map((l) => l.barangId)),
      jenisBarang(tx, daftarBaris.map((l) => l.barangId)),
      tx.barang.findMany({ where: { id: { in: daftarBaris.map((l) => l.barangId) } }, select: { id: true, hargaBeli: true } }),
    ]);
    const hargaPokokBarang = new Map(daftarBarangRetur.map((b) => [b.id, D(b.hargaBeli)]));

    const nomor = await nomorDokumenTerkunci(tx, tx.returPembelian, "RB");
    const retur = await tx.returPembelian.create({
      data: {
        nomor,
        perusahaanId,
        fakturId,
        gudangId,
        alasan: alasan || null,
        total,
        dpp,
        ppn,
        ...dataLangsungDisetujui(pengguna),
        baris: {
          create: daftarBaris.map((l) => ({
            barangId: l.barangId,
            jumlah: l.jumlah,
            hargaPokok: daftarJenis.get(l.barangId) === "BARANG" ? (hargaPokokBarang.get(l.barangId) ?? D(0)) : D(0),
          })),
        },
      },
    });

    await kunciStokUrut(tx, daftarBaris.filter((l) => daftarJenis.get(l.barangId) === "BARANG").map((l) => ({ barangId: l.barangId, gudangId })));
    for (const l of daftarBaris) {
      if (daftarJenis.get(l.barangId) === "BARANG") {
        await kurangiStok(tx, l.barangId, gudangId, l.jumlah, daftarLabel.get(l.barangId) ?? l.barangId);
      }
    }
    await tx.fakturPembelian.update({ where: { id: fakturId }, data: { status } });

    const jurnal = await catatJurnalReturPembelian(tx, { nomor: retur.nomor, total, ppn, perusahaanId }, barisRetur, pengaturan.akunPpnMasukanId);
    if (jurnal) await tx.returPembelian.update({ where: { id: retur.id }, data: { jurnalId: jurnal.id } });
    await tandaiProyek(tx, jurnal, faktur.pesanan?.proyekId);
  });

  revalidatePath("/pembelian/retur");
  revalidatePath("/pembelian/faktur");
  redirect("/pembelian/retur");
}

export async function buatPesananPembelianFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatPesananPembelian(dataFormulir));
}
export async function buatPenerimaanBarangFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatPenerimaanBarang(dataFormulir));
}
export async function buatFakturPembelianFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatFakturPembelian(dataFormulir));
}
export async function buatPembayaranPembelianFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatPembayaranPembelian(dataFormulir));
}
export async function buatReturPembelianFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatReturPembelian(dataFormulir));
}
