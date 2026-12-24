import { Prisma } from "@/prisma-klien/client";
import type { PenggunaSesi } from "@/lib/hakAkses";
import { nomorDokumenBerikutnya } from "@/lib/penomoran";
import { catatLogPersetujuan, idPenggunaTersimpan } from "@/lib/persetujuan";
import { beritahuPersetujuan } from "@/lib/notifikasiPersetujuan";
import type { JenisPengajuanPerubahan } from "@/prisma-klien/enums";
import { LABEL_PENGAJUAN_PERUBAHAN, jenisItemBiaya, ringkasanPengajuan } from "@/lib/pengajuanPerubahan";
import { sasaranItem } from "@/lib/katalogBiaya";
import { PERUSAHAAN_UTAMA } from "@/lib/perusahaan";
import { D, format, type Desimal } from "@/lib/uang";

type Tx = Prisma.TransactionClient;

type ItemSasaran = { id: string; nama: string; satuan: string };
export type IsiPengajuan =
  | { jenis: "HARGA_MINIMUM"; barang: { id: string; kode: string; nama: string; perusahaanId: string | null }; nilaiLama: Desimal; nilaiBaru: Desimal }
  | { jenis: "TUTUP_BUKU" | "BUKA_BUKU"; tahun: number }
  | { jenis: "HARGA_ITEM_BIAYA"; item: ItemSasaran; nilaiLama: Desimal; nilaiBaru: Desimal }
  | { jenis: "ITEM_BIAYA_BARU"; item: ItemSasaran; nilaiBaru: Desimal }
  | { jenis: "NAMA_ITEM_BIAYA" | "SATUAN_ITEM_BIAYA" | "AKTIF_ITEM_BIAYA"; item: ItemSasaran; teksLama: string; teksBaru: string };

function galatUnik(e: unknown): boolean {
  const g = e as { code?: unknown; meta?: { code?: unknown; driverAdapterError?: { cause?: { originalCode?: unknown } } } } | null;
  return g?.code === "P2002" || g?.meta?.code === "23505" || g?.meta?.driverAdapterError?.cause?.originalCode === "23505";
}

function pesanGanda(ada: { nomor: string; jenis: JenisPengajuanPerubahan; sasaran: string; tahun: number | null; nilaiLama: Prisma.Decimal | null; nilaiBaru: Prisma.Decimal | null; teksLama: string | null; teksBaru: string | null }): string {
  if (jenisItemBiaya(ada.jenis)) {
    return `Item ${ada.sasaran} masih punya pengajuan ${ada.nomor} (${ringkasanPengajuan({ ...ada })}) yang menunggu Pemilik. Tunggu keputusan Pemilik dulu`;
  }
  if (ada.jenis === "HARGA_MINIMUM") {
    return `Harga Minimum ${ada.sasaran} masih punya pengajuan ${ada.nomor} (${format(D(ada.nilaiLama ?? 0))} menjadi ${format(D(ada.nilaiBaru ?? 0))}) yang menunggu Pemilik. Kembalikan Harga Minimum ke ${format(D(ada.nilaiLama ?? 0))} untuk menyimpan perubahan lain, atau tunggu keputusan Pemilik`;
  }
  return `Tahun buku ${ada.tahun} masih punya pengajuan ${ada.nomor} (${ringkasanPengajuan({ ...ada })}) yang menunggu Pemilik. Tunggu keputusan Pemilik dulu`;
}

export async function buatPengajuanPerubahan(tx: Tx, pengguna: PenggunaSesi, isi: IsiPengajuan): Promise<{ id: string; nomor: string }> {
  const sasaranAda: Prisma.PengajuanPerubahanWhereInput =
    isi.jenis === "HARGA_MINIMUM"
      ? { jenis: "HARGA_MINIMUM", barangId: isi.barang.id }
      : "item" in isi
        ? { jenis: isi.jenis, itemBiayaId: isi.item.id }
        : { jenis: { in: ["TUTUP_BUKU", "BUKA_BUKU"] }, tahun: isi.tahun };
  const cariGanda = () => tx.pengajuanPerubahan.findFirst({ where: { statusPersetujuan: "MENUNGGU", ...sasaranAda }, select: { nomor: true, jenis: true, sasaran: true, tahun: true, nilaiLama: true, nilaiBaru: true, teksLama: true, teksBaru: true } });
  const ada = await cariGanda();
  if (ada) throw new Error(pesanGanda(ada));

  const kosongTeks = { teksLama: null, teksBaru: null };
  const data =
    "teksBaru" in isi
      ? { jenis: isi.jenis, itemBiayaId: isi.item.id, sasaran: sasaranItem(isi.item), nilaiLama: null, nilaiBaru: null, teksLama: isi.teksLama, teksBaru: isi.teksBaru, tahun: null, perusahaanId: PERUSAHAAN_UTAMA }
      : isi.jenis === "HARGA_MINIMUM"
        ? { jenis: isi.jenis, barangId: isi.barang.id, sasaran: `${isi.barang.kode} ${isi.barang.nama}`, nilaiLama: isi.nilaiLama, nilaiBaru: isi.nilaiBaru, ...kosongTeks, tahun: null, perusahaanId: isi.barang.perusahaanId ?? PERUSAHAAN_UTAMA }
        : isi.jenis === "HARGA_ITEM_BIAYA"
          ? { jenis: isi.jenis, itemBiayaId: isi.item.id, sasaran: sasaranItem(isi.item), nilaiLama: isi.nilaiLama, nilaiBaru: isi.nilaiBaru, ...kosongTeks, tahun: null, perusahaanId: PERUSAHAAN_UTAMA }
          : isi.jenis === "ITEM_BIAYA_BARU"
            ? { jenis: isi.jenis, itemBiayaId: isi.item.id, sasaran: sasaranItem(isi.item), nilaiLama: null, nilaiBaru: isi.nilaiBaru, ...kosongTeks, tahun: null, perusahaanId: PERUSAHAAN_UTAMA }
            : { jenis: isi.jenis, tahun: isi.tahun, sasaran: `Tahun buku ${isi.tahun}`, nilaiLama: null, nilaiBaru: null, ...kosongTeks, perusahaanId: PERUSAHAAN_UTAMA };
  const id = idPenggunaTersimpan(pengguna);
  const nomor = await nomorDokumenBerikutnya(tx.pengajuanPerubahan, "AJU");
  await tx.$executeRawUnsafe("SAVEPOINT pengajuan_perubahan");
  let p: { id: string; nomor: string };
  try {
    p = await tx.pengajuanPerubahan.create({
      data: { ...data, nomor, statusPersetujuan: "MENUNGGU", dibuatOlehId: id, diajukanOlehId: id, diajukanPada: new Date() },
      select: { id: true, nomor: true },
    });
    await tx.$executeRawUnsafe("RELEASE SAVEPOINT pengajuan_perubahan");
  } catch (e) {
    if (!galatUnik(e)) throw e;
    await tx.$executeRawUnsafe("ROLLBACK TO SAVEPOINT pengajuan_perubahan");
    const menang = await cariGanda();
    throw new Error(menang ? pesanGanda(menang) : "Nomor pengajuan bentrok dengan kiriman lain. Simpan sekali lagi");
  }
  const ringkas = ringkasanPengajuan({ jenis: data.jenis, sasaran: data.sasaran, tahun: data.tahun ?? null, nilaiLama: data.nilaiLama, nilaiBaru: data.nilaiBaru, teksLama: data.teksLama, teksBaru: data.teksBaru });
  await catatLogPersetujuan(tx, pengguna, "AJUKAN", LABEL_PENGAJUAN_PERUBAHAN, p.nomor, `Diajukan ke Pemilik; ${ringkas}`);
  await beritahuPersetujuan(tx, { aksi: "AJUKAN", jenis: "pengajuanPerubahan", id: p.id, pelaku: pengguna, nomor: p.nomor, pengajuId: id });
  return p;
}
