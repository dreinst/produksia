"use server";

import { wajibHakAksi } from "@/lib/otentikasi";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { nomorDokumenTerkunci } from "@/lib/penomoran";
import { kunciUangMukaPesanan } from "@/lib/kunciDokumen";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { D, format, kali, bacaUang, jumlahkan, terkecil, terbesar, type Desimal } from "@/lib/uang";
import { kunciStokUrut, kurangiStok, labelBarang, jenisBarang } from "@/lib/stok";
import { catatJurnalPengiriman, catatJurnalFakturPenjualan, tandaiProyek } from "@/lib/akuntansi";
import { pastikanDokumenSah } from "@/lib/dokumenSah";
import { dataLangsungDisetujui, persetujuanWajib, dataDraf } from "@/lib/persetujuan";
import { wajibRupiah } from "@/lib/mataUang";
import { ambilPengaturanPerusahaan, bacaTarifPpn } from "@/lib/pengaturanPerusahaan";
import { PERUSAHAAN_UTAMA, PESAN_DATA_TIDAK_ADA, pastikanGudangMilik, pastikanTerakses, perusahaanDariInduk } from "@/lib/perusahaan";
import { KOLOM_WARISAN_FAKTUR, salinKolom } from "@/lib/penjualan/salinDokumen";
import { NOL, KOLOM_TEKS_FAKTUR, bacaJatuhTempo, bacaTeksDokumen, pastikanKopSuratDokumen } from "@/lib/penjualan/isianDokumen";
import {
  bacaBarisFaktur,
  bacaDiskonFaktur,
  dataBarisFaktur,
  feeFaktur,
  konteksProrata,
  bacaTerkirimBelumDifaktur,
  kunciBarisPesananPenjualan,
  kunciBarisSuratJalanPesanan,
  siapkanBarisFaktur,
  siapkanBarisJalurLama,
} from "@/lib/penjualan/barisFaktur";
import { ringkasanFaktur } from "@/lib/penjualan/nilaiDokumen";
import { subtotalBaris } from "@/lib/nilaiBaris";
import { alokasiNomorCetak, simpanNomorCetak, type KlienTransaksi } from "@/lib/nomorCetak";
import type { ModeDokumen } from "@/prisma-klien/enums";
import type { Prisma } from "@/prisma-klien/client";
import { statusFaktur } from "@/lib/statusFaktur";
import { bacaBarisJumlah, pastikanFeeTidakNegatif, bacaNomorCetakIsian, tulisBernomor, kopIsian } from "@/lib/penjualan/isianAksi";

export async function buatPengiriman(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("pengiriman.buat");
  await wajibRupiah(db, dataFormulir);
  const pesananId = String(dataFormulir.get("pesananId") ?? "");
  const gudangId = String(dataFormulir.get("gudangId") ?? "");
  if (!pesananId) throw new Error("Pesanan wajib dipilih");
  if (!gudangId) throw new Error("Gudang wajib dipilih");

  const daftarBaris = bacaBarisJumlah<{ barisPesananId: string; barangId: string; jumlah: string | number }>(
    dataFormulir,
    "Minimal 1 baris barang wajib dikirim",
  );

  const pesanan = await pastikanTerakses(await db.pesananPenjualan.findUnique({ where: { id: pesananId }, include: { baris: true } }), PESAN_DATA_TIDAK_ADA, pengguna);

  for (const l of daftarBaris) {
    const barisPesanan = pesanan.baris.find((ol) => ol.id === l.barisPesananId);
    if (!barisPesanan) throw new Error("Baris pesanan tidak ditemukan");
    if (barisPesanan.barangId !== l.barangId) throw new Error("Barang tidak sesuai baris pesanan");
    const sisa = D(barisPesanan.jumlah).minus(barisPesanan.jumlahTerkirim);
    if (l.jumlah.gt(sisa)) {
      throw new Error(`Kuantitas kirim melebihi sisa pesanan (sisa ${format(sisa)}, diminta ${format(l.jumlah)})`);
    }
  }
  const perusahaanId = perusahaanDariInduk(pesanan, dataFormulir);
  await pastikanGudangMilik(db, [gudangId], perusahaanId);


  await db.$transaction(async (tx) => {
    const [daftarLabel, daftarJenis] = await Promise.all([labelBarang(tx, daftarBaris.map((l) => l.barangId)), jenisBarang(tx, daftarBaris.map((l) => l.barangId))]);

    await kunciBarisPesananPenjualan(tx, pesananId, daftarBaris.map((l) => l.barisPesananId));
    const { status } = await tx.pesananPenjualan.findUniqueOrThrow({ where: { id: pesananId }, select: { status: true } });
    pastikanDokumenSah({ nomor: pesanan.nomor, status }, "surat jalan");
    await kunciStokUrut(tx, daftarBaris.filter((l) => daftarJenis.get(l.barangId) === "BARANG").map((l) => ({ barangId: l.barangId, gudangId })));
    const [segar, daftarBarang] = await Promise.all([
      tx.barisPesananPenjualan.findMany({ where: { pesananId, id: { in: daftarBaris.map((l) => l.barisPesananId) } }, select: { id: true, jumlah: true, jumlahTerkirim: true, jumlahDifaktur: true } }),
      tx.barang.findMany({ where: { id: { in: daftarBaris.map((l) => l.barangId) } }, select: { id: true, hargaBeli: true } }),
    ]);
    const hargaPokokBarang = new Map(daftarBarang.map((b) => [b.id, D(b.hargaBeli)]));
    const terkirim = new Map(segar.map((b) => [b.id, D(b.jumlahTerkirim)]));

    const barisNilai = daftarBaris.map((l) => {
      const bp = segar.find((ol) => ol.id === l.barisPesananId);
      if (!bp) throw new Error("Baris pesanan tidak ditemukan");
      const sudahTerkirim = terkirim.get(bp.id)!;
      const sisa = D(bp.jumlah).minus(sudahTerkirim);
      if (l.jumlah.gt(sisa)) throw new Error(`Kuantitas kirim melebihi sisa pesanan (sisa ${format(terbesar(sisa, NOL))}, diminta ${format(l.jumlah)})`);
      terkirim.set(bp.id, sudahTerkirim.plus(l.jumlah));
      const adalahBarang = daftarJenis.get(l.barangId) === "BARANG";
      const belumTerkirimTapiDifaktur = D(bp.jumlahDifaktur).minus(sudahTerkirim);
      const sudahDifaktur = adalahBarang ? terbesar(terkecil(l.jumlah, belumTerkirimTapiDifaktur), NOL) : NOL;
      return { ...l, hargaPokok: adalahBarang ? (hargaPokokBarang.get(l.barangId) ?? NOL) : NOL, sudahDifaktur };
    });

    const nomor = await nomorDokumenTerkunci(tx, tx.pengirimanPesanan, "SJ");
    const pengiriman = await tx.pengirimanPesanan.create({
      data: {
        nomor,
        tanggal: new Date(),
        perusahaanId,
        pesananId,
        gudangId,
        status: "DIPROSES",
        ...dataLangsungDisetujui(pengguna),
        baris: {
          create: barisNilai.map((l) => ({
            barisPesananId: l.barisPesananId,
            barangId: l.barangId,
            jumlah: l.jumlah,
            hargaPokok: l.hargaPokok,
            jumlahDifaktur: l.sudahDifaktur,
          })),
        },
      },
    });

    for (const baris of barisNilai) {
      if (daftarJenis.get(baris.barangId) === "BARANG") {
        await kurangiStok(tx, baris.barangId, gudangId, baris.jumlah, daftarLabel.get(baris.barangId) ?? baris.barangId);
      }
      await tx.barisPesananPenjualan.update({ where: { id: baris.barisPesananId }, data: { jumlahTerkirim: { increment: baris.jumlah } } });
    }

    const jurnal = await catatJurnalPengiriman(tx, pengiriman, barisNilai);
    if (jurnal) await tx.pengirimanPesanan.update({ where: { id: pengiriman.id }, data: { jurnalId: jurnal.id } });
    await tandaiProyek(tx, jurnal, pesanan.proyekId);

    const barisTerbaru = await tx.barisPesananPenjualan.findMany({ where: { pesananId } });
    const terkirimSemua = barisTerbaru.every((l) => D(l.jumlahTerkirim).gte(l.jumlah));
    await tx.pesananPenjualan.update({ where: { id: pesananId }, data: { status: terkirimSemua ? "DIPROSES" : "SEBAGIAN" } });
  });

  revalidatePath("/penjualan/pesanan");
  revalidatePath("/penjualan/pengiriman");
  redirect("/penjualan/pengiriman");
}

function bagiUlangJalurLama(
  pesanan: { mode: ModeDokumen; baris: Parameters<typeof siapkanBarisJalurLama>[0]["baris"] },
  masukan: Parameters<typeof siapkanBarisJalurLama>[1],
  terkirim: Parameters<typeof siapkanBarisJalurLama>[2],
  subtotal: Desimal,
) {
  const hasil = siapkanBarisJalurLama(pesanan, masukan, terkirim);
  if (!subtotalBaris(hasil).equals(subtotal)) throw new Error(PESAN_SISA_BERUBAH);
  return hasil;
}

const PESAN_SISA_BERUBAH = "Sisa pesanan berubah saat faktur disimpan; muat ulang halaman lalu coba lagi";

type Konsumsi = { barisPengirimanId: string; jumlah: Desimal; nilaiTransit: Desimal };

async function konsumsiSj(tx: KlienTransaksi, where: Prisma.BarisPengirimanWhereInput, butuh: Desimal, catatan: Konsumsi[]) {
  const barisSj = await tx.barisPengiriman.findMany({ where, orderBy: [{ pengiriman: { tanggal: "asc" } }, { id: "asc" }] });
  for (const sj of barisSj) {
    if (butuh.lte(0)) break;
    const sisa = D(sj.jumlah).minus(sj.jumlahDifaktur);
    if (sisa.lte(0)) continue;
    const ambil = terkecil(sisa, butuh);
    await tx.barisPengiriman.update({ where: { id: sj.id }, data: { jumlahDifaktur: { increment: ambil } } });
    catatan.push({ barisPengirimanId: sj.id, jumlah: ambil, nilaiTransit: kali(ambil, D(sj.hargaPokok)) });
    butuh = butuh.minus(ambil);
  }
  return butuh;
}

async function konsumsiSjYatim(
  tx: KlienTransaksi,
  pesananId: string,
  barisFaktur: readonly { barangId: string; barisPesananId: string | null }[],
  kurangSj: Desimal[],
  konsumsi: Konsumsi[][],
) {
  if (!kurangSj.some((k) => k.gt(0))) return;
  const penuh = new Set(
    (await tx.barisPesananPenjualan.findMany({ where: { pesananId }, select: { id: true, jumlah: true, jumlahDifaktur: true } }))
      .filter((b) => D(b.jumlahDifaktur).gte(D(b.jumlah)))
      .map((b) => b.id),
  );
  if (penuh.size === 0) return;
  for (const [i, l] of barisFaktur.entries()) {
    if (kurangSj[i].lte(0)) continue;
    const lain = [...penuh].filter((id) => id !== l.barisPesananId);
    kurangSj[i] = await konsumsiSj(tx, { barangId: l.barangId, barisPesananId: { in: lain }, pengiriman: { pesananId } }, kurangSj[i], konsumsi[i]);
  }
}

export async function buatFaktur(dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("faktur.buat");
  await wajibRupiah(db, dataFormulir);
  const pesananId = String(dataFormulir.get("pesananId") ?? "");
  const pengirimanId = String(dataFormulir.get("pengirimanId") ?? "") || null;
  if (!pesananId) throw new Error("Pesanan wajib dipilih");
  const masukan = bacaBarisFaktur(dataFormulir);
  const indukPerusahaan = await db.pesananPenjualan.findUnique({ where: { id: pesananId }, select: { perusahaanId: true } });
  if (indukPerusahaan) await pastikanTerakses(indukPerusahaan, PESAN_DATA_TIDAK_ADA, pengguna);
  const pengaturan = await ambilPengaturanPerusahaan(db, indukPerusahaan?.perusahaanId ?? PERUSAHAAN_UTAMA);
  const ppnPersen = bacaTarifPpn(dataFormulir.get("ppnPersen"), pengaturan);

  const pesanan = await db.pesananPenjualan.findUniqueOrThrow({
    where: { id: pesananId },
    include: { baris: { orderBy: [{ urutan: "asc" }, { id: "asc" }] }, uangMuka: true, faktur: { select: { fee: true, diskon: true } } },
  });
  const perusahaanId = perusahaanDariInduk(pesanan, dataFormulir);
  pastikanDokumenSah({ nomor: pesanan.nomor, status: pesanan.status }, "faktur");
  if (pengirimanId) {
    const sj = await db.pengirimanPesanan.findUnique({ where: { id: pengirimanId }, select: { pesananId: true } });
    if (!sj || sj.pesananId !== pesananId) throw new Error("Surat jalan tidak ditemukan di pesanan ini");
  }
  const daftarBaris = siapkanBarisFaktur(pesanan, masukan, masukan.jalur === "LAMA" ? await bacaTerkirimBelumDifaktur(db, pesananId) : undefined);
  const subtotal = subtotalBaris(daftarBaris);
  const ctx = konteksProrata(pesanan, daftarBaris);
  const { jenisDiskon, nilaiDiskon, diskon } = bacaDiskonFaktur(dataFormulir, subtotal, pesanan, ctx);
  const fee = feeFaktur(pesanan, subtotal, diskon, ctx);
  pastikanFeeTidakNegatif(fee);
  const { dpp, ppn, total } = ringkasanFaktur({ subtotal, diskon, fee, ppnPersen });
  const uangMukaMentah = dataFormulir.get("uangMuka");
  const uangMuka = typeof uangMukaMentah === "string" && uangMukaMentah.trim() !== "" ? bacaUang(uangMukaMentah, "Uang muka dipakai", { allowZero: true }) : NOL;
  const uangMukaTersedia = jumlahkan(pesanan.uangMuka.map((u) => D(u.jumlah).minus(u.jumlahDipakai)));
  if (uangMuka.gt(uangMukaTersedia)) throw new Error(`Uang muka yang dipakai melebihi sisa uang muka pesanan (tersedia ${format(uangMukaTersedia)})`);
  if (uangMuka.gt(total)) throw new Error(`Uang muka yang dipakai melebihi total faktur (${format(total)})`);


  const pengaturanDokumen = await db.pengaturanDokumenPenjualan.findUnique({ where: { perusahaanId }, select: { syaratPembayaran: true } });
  const teks = bacaTeksDokumen(dataFormulir, KOLOM_TEKS_FAKTUR, { warisan: pesanan, bawaanSyarat: pengaturanDokumen?.syaratPembayaran ?? null });
  bacaJatuhTempo(dataFormulir, pengaturan.terminHari, new Date());
  const kopDariFormulir = dataFormulir.has("kopSuratId");
  const kopSuratIdIsian = kopDariFormulir ? kopIsian(dataFormulir) : pesanan.kopSuratId;
  const nomorCetakManual = await bacaNomorCetakIsian(dataFormulir, "faktur", perusahaanId);

  const perluPersetujuan = await persetujuanWajib(db);
  await db.$transaction(async (tx) => {
    const kopSuratId = kopDariFormulir
      ? await pastikanKopSuratDokumen(tx, kopSuratIdIsian, perusahaanId)
      : await pastikanKopSuratDokumen(tx, kopSuratIdIsian, perusahaanId).catch(() => null);
    const daftarJenis = await jenisBarang(tx, daftarBaris.map((l) => l.barangId));
    await kunciUangMukaPesanan(tx, pesananId);
    await kunciBarisPesananPenjualan(tx, pesananId);
    const tanggal = new Date();
    const jatuhTempo = bacaJatuhTempo(dataFormulir, pengaturan.terminHari, tanggal);
    const segar = await tx.pesananPenjualan.findUniqueOrThrow({
      where: { id: pesananId },
      select: { status: true, baris: { orderBy: [{ urutan: "asc" }, { id: "asc" }] }, faktur: { select: { fee: true, diskon: true } } },
    });
    pastikanDokumenSah({ nomor: pesanan.nomor, status: segar.status }, "faktur");
    const barisFaktur =
      masukan.jalur === "LAMA" ? bagiUlangJalurLama({ mode: pesanan.mode, baris: segar.baris }, masukan.baris, await bacaTerkirimBelumDifaktur(tx, pesananId), subtotal) : daftarBaris;
    const ctxSegar = konteksProrata(segar, barisFaktur);
    const difaktur = new Map(segar.baris.map((b) => [b.id, D(b.jumlahDifaktur)]));
    for (const l of barisFaktur) {
      const bp = segar.baris.find((b) => b.id === l.barisPesananId);
      if (!bp) throw new Error("Baris pesanan tidak ditemukan");
      const sebelum = difaktur.get(bp.id)!;
      if (sebelum.plus(l.jumlah).gt(bp.jumlah)) {
        const sisa = D(bp.jumlah).minus(sebelum);
        throw new Error(`Kuantitas faktur melebihi sisa yang belum ditagih (sisa ${format(terbesar(sisa, NOL))}, diminta ${format(l.jumlah)})`);
      }
      difaktur.set(bp.id, sebelum.plus(l.jumlah));
      await tx.barisPesananPenjualan.update({ where: { id: bp.id }, data: { jumlahDifaktur: { increment: l.jumlah } } });
    }
    const diskonSegar = bacaDiskonFaktur(dataFormulir, subtotal, pesanan, ctxSegar).diskon;
    if (!diskonSegar.equals(diskon) || !feeFaktur(pesanan, subtotal, diskonSegar, ctxSegar).equals(fee)) throw new Error(PESAN_SISA_BERUBAH);

    await kunciBarisSuratJalanPesanan(tx, pesananId, barisFaktur.filter((l) => daftarJenis.get(l.barangId) === "BARANG").map((l) => l.barangId));
    const konsumsi: Konsumsi[][] = barisFaktur.map(() => []);
    const kurangSj = barisFaktur.map(() => NOL);
    for (const [i, l] of barisFaktur.entries()) {
      if (daftarJenis.get(l.barangId) !== "BARANG") continue;
      kurangSj[i] = await konsumsiSj(tx, { barisPesananId: l.barisPesananId!, pengiriman: { pesananId } }, l.jumlah, konsumsi[i]);
    }
    await konsumsiSjYatim(tx, pesananId, barisFaktur, kurangSj, konsumsi);
    const nilaiTransit = konsumsi.map((k) => jumlahkan(k.map((x) => x.nilaiTransit)));

    const nomor = await nomorDokumenTerkunci(tx, tx.fakturPenjualan, "FJ");
    const faktur = await tulisBernomor(nomorCetakManual, () =>
      tx.fakturPenjualan.create({
        data: {
          nomor,
          tanggal,
          perusahaanId,
          pelangganId: pesanan.pelangganId,
          pesananId,
          pengirimanId,
          total,
          diskon,
          dpp,
          ppnPersen,
          ppn,
          uangMuka,
          status: statusFaktur(total, uangMuka, NOL),
          jatuhTempo,
          ...salinKolom(pesanan, KOLOM_WARISAN_FAKTUR),
          jenisDiskon,
          nilaiDiskon,
          fee,
          ...teks,
          kopSuratId,
          nomorCetak: nomorCetakManual,
          ...(perluPersetujuan ? dataDraf(pengguna) : dataLangsungDisetujui(pengguna)),
          konsumsiSjTercatat: true,
          baris: { create: dataBarisFaktur(barisFaktur, nilaiTransit).map((b, i) => ({ ...b, konsumsiSj: { create: konsumsi[i] } })) },
        },
      }),
    );

    let sisaUangMuka = uangMuka;
    if (sisaUangMuka.gt(0)) {
      const daftarUm = await tx.uangMukaPelanggan.findMany({ where: { pesananId }, orderBy: { tanggal: "asc" } });
      for (const um of daftarUm) {
        if (sisaUangMuka.lte(0)) break;
        const bisa = terkecil(D(um.jumlah).minus(um.jumlahDipakai), sisaUangMuka);
        if (bisa.lte(0)) continue;
        await tx.uangMukaPelanggan.update({ where: { id: um.id }, data: { jumlahDipakai: { increment: bisa } } });
        await tx.pemakaianUangMuka.create({ data: { uangMukaId: um.id, fakturId: faktur.id, jumlah: bisa } });
        sisaUangMuka = sisaUangMuka.minus(bisa);
      }
      if (sisaUangMuka.gt(0)) throw new Error("Sisa uang muka pesanan berubah; muat ulang halaman lalu coba lagi");
    }

    if (perluPersetujuan) return;

    if (!nomorCetakManual) {
      const nomorCetak = await alokasiNomorCetak(tx, { perusahaanId, jenis: "faktur", tanggal: faktur.tanggal });
      if (nomorCetak) {
        const { count } = await simpanNomorCetak(nomorCetak, () => tx.fakturPenjualan.updateMany({ where: { id: faktur.id, nomorCetak: null }, data: { nomorCetak } }));
        if (count !== 1) throw new Error(`Faktur Penjualan ${faktur.nomor} sudah diproses orang lain. Muat ulang halaman lalu periksa statusnya`);
      }
    }

    const jurnal = await catatJurnalFakturPenjualan(
      tx,
      faktur,
      barisFaktur,
      pengaturan.akunPpnKeluaranId,
      barisFaktur.map((l, i) => ({ barangId: l.barangId, nilai: nilaiTransit[i] })).filter((k) => k.nilai.gt(0)),
    );
    if (jurnal) await tx.fakturPenjualan.update({ where: { id: faktur.id }, data: { jurnalId: jurnal.id } });
    await tandaiProyek(tx, jurnal, pesanan.proyekId);
  });

  revalidatePath("/penjualan/faktur");
  if (perluPersetujuan) revalidatePath("/persetujuan");
  redirect("/penjualan/faktur");
}

export async function buatPengirimanFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatPengiriman(dataFormulir));
}
export async function buatFakturFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => buatFaktur(dataFormulir));
}
