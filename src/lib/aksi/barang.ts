"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";
import { wajibHakAksi } from "@/lib/otentikasi";
import { bolehLihatHarga, pesanHargaPokokBelumAda } from "@/lib/hakAkses";
import { D, bacaUang } from "@/lib/uang";
import { pastikanAkunRinci } from "@/lib/baganAkun";
import { catatJurnalPenyesuaianPersediaan } from "@/lib/akuntansi";
import { kunciStokUrut, perbaruiHargaRata } from "@/lib/stok";
import { nomorDokumenTerkunci } from "@/lib/penomoran";
import { dataLangsungDisetujui, persetujuanWajib, dataDraf } from "@/lib/persetujuan";
import { bacaFotoDariFormulir } from "@/lib/foto";
import { PERUSAHAAN_UTAMA, pastikanAkunMilik, pastikanGudangMilik, pastikanPerusahaanAktif, pastikanTerakses } from "@/lib/perusahaan";

function revalidasiFotoBarang(barangId: string) {
  revalidatePath("/data-induk/barang");
  revalidatePath(`/data-induk/barang/${barangId}`);
}

export async function ubahStokBarang(barangId: string, dataFormulir: FormData) {
  const pengguna = await wajibHakAksi("stok-induk.tulis");
  const gudangId = String(dataFormulir.get("gudangId") ?? "");
  if (!gudangId) throw new Error("Gudang wajib dipilih");
  const stokBaru = bacaUang(String(dataFormulir.get("stok") ?? ""), "Stok", { allowZero: true });

  const barang = await pastikanTerakses(await db.barang.findUnique({ where: { id: barangId }, select: { kode: true, jenis: true, perusahaanId: true } }), "Barang tidak ditemukan");
  if (barang.jenis !== "BARANG") throw new Error("Jasa tidak punya stok");

  const akunLawanId = String(dataFormulir.get("akunLawanId") ?? "");
  if (!akunLawanId) throw new Error("Akun Lawan Penyesuaian wajib dipilih (mis. Selisih Persediaan)");
  await pastikanAkunRinci(db, [akunLawanId]);

  const perusahaanId = barang.perusahaanId ?? PERUSAHAAN_UTAMA;
  await pastikanPerusahaanAktif(db, perusahaanId);
  await pastikanGudangMilik(db, [gudangId], perusahaanId);
  await pastikanAkunMilik(db, [akunLawanId], perusahaanId);

  const perluPersetujuan = await persetujuanWajib(db);
  const keterangan = `Koreksi stok ${barang.kode} dari halaman Barang & Jasa`;

  await db.$transaction(async (tx) => {
    if (!perluPersetujuan) await kunciStokUrut(tx, [{ barangId, gudangId, buatKosong: true }]);
    const [ada, { hargaBeli }] = await Promise.all([
      tx.stokBarang.findUnique({ where: { barangId_gudangId: { barangId, gudangId } } }),
      tx.barang.findUniqueOrThrow({ where: { id: barangId }, select: { hargaBeli: true } }),
    ]);
    const jumlahSebelum = D(ada?.jumlah ?? 0);
    const selisih = stokBaru.minus(jumlahSebelum);
    if (selisih.isZero()) throw new Error(`Stok ${barang.kode} di gudang ini sudah ${jumlahSebelum}, tidak ada perubahan`);
    const hargaSatuan = D(hargaBeli);
    if (selisih.gt(0) && hargaSatuan.lte(0)) {
      throw new Error(bolehLihatHarga(pengguna) ? "Isi Harga Beli barang ini lebih dulu untuk menghitung nilai penyesuaian stok" : pesanHargaPokokBelumAda(barang.kode));
    }
    if (!perluPersetujuan) {
      await tx.stokBarang.upsert({
        where: { barangId_gudangId: { barangId, gudangId } },
        create: { barangId, gudangId, jumlah: stokBaru },
        update: { jumlah: stokBaru },
      });
      if (selisih.gt(0)) await perbaruiHargaRata(tx, barangId, selisih, hargaSatuan, true);
    }
    const nomor = await nomorDokumenTerkunci(tx, tx.penyesuaianPersediaan, "PS");
    const penyesuaian = await tx.penyesuaianPersediaan.create({
      data: {
        nomor,
        gudangId,
        akunLawanId,
        keterangan,
        perusahaanId,
        ...(perluPersetujuan ? dataDraf(pengguna) : dataLangsungDisetujui(pengguna)),
        baris: { create: [{ barangId, jumlahSebelum, jumlahSesudah: stokBaru, hargaSatuan }] },
      },
    });
    if (perluPersetujuan) return;
    const jurnal = await catatJurnalPenyesuaianPersediaan(tx, { nomor, akunLawanId, keterangan, perusahaanId }, [{ barangId, selisih, hargaSatuan }]);
    if (jurnal) await tx.penyesuaianPersediaan.update({ where: { id: penyesuaian.id }, data: { jurnalId: jurnal.id } });
  });

  revalidatePath("/persediaan");
  revalidatePath("/persediaan/penyesuaian");
  revalidatePath(`/data-induk/barang/${barangId}`);
  if (perluPersetujuan) revalidatePath("/persetujuan");
}

export async function ubahStokBarangFormulir(barangId: string, _sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(() => ubahStokBarang(barangId, dataFormulir));
}

export async function unggahFotoBarangFormulir(barangId: string, _sebelumnya: StatusFormulir, dataFormulir: FormData) {
  return jalankanFormulir(async () => {
    await wajibHakAksi("stok-induk.tulis");
    const daftarFoto = await bacaFotoDariFormulir(dataFormulir, "foto", { maksimal: 3, wajib: true });
    const barang = await pastikanTerakses(await db.barang.findUnique({ where: { id: barangId }, select: { perusahaanId: true, _count: { select: { foto: true } } } }), "Barang tidak ditemukan");
    const mulai = barang._count.foto;
    await db.foto.createMany({ data: daftarFoto.map((f, i) => ({ barangId, urutan: mulai + i, tipe: f.tipe, ukuran: f.ukuran, isi: f.isi })) });
    revalidasiFotoBarang(barangId);
  });
}

export async function hapusFotoBarangFormulir(fotoId: string) {
  return jalankanFormulir(async () => {
    await wajibHakAksi("stok-induk.tulis");
    const foto = await db.foto.findUnique({ where: { id: fotoId }, select: { barangId: true, barang: { select: { perusahaanId: true } } } });
    if (!foto?.barangId) throw new Error("Foto barang tidak ditemukan");
    await pastikanTerakses(foto.barang, "Foto barang tidak ditemukan");
    await db.foto.delete({ where: { id: fotoId } });
    revalidasiFotoBarang(foto.barangId);
  });
}
