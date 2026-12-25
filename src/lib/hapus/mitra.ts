import { format } from "@/lib/uang";
import { pastikanTalanganBolehDihapus } from "@/lib/jurnalMitra";
import { catatAktivitas } from "@/lib/log";
import { LABEL, hapusJurnal, type JenisDokumen, type KonteksHapus, type PenghapusDokumen } from "@/lib/hapus/bersama";

async function hapusTalanganMitra({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.talanganMitra.findUniqueOrThrow({ where: { id }, include: { mitra: { select: { nama: true } } } });
  if (d.statusPersetujuan === "DISETUJUI") await pastikanTalanganBolehDihapus(tx, d);
  await tx.talanganMitra.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await catatAktivitas(tx, pengguna, {
    aksi: "HAPUS",
    jenis: LABEL[jenis],
    nomor: d.nomor,
    keterangan: d.jurnalId ? `Talangan ${format(d.jumlah)} dari ${d.mitra.nama} dibatalkan; beban dan hutang mitra dibalik` : `Draf talangan dihapus (status ${d.statusPersetujuan}); belum ada jurnal`,
    modul: "bagi-hasil",
    entitasId: id,
    meta: { proyekId: d.proyekId, mitraId: d.mitraId, jumlah: d.jumlah.toString() },
    perusahaanId: d.perusahaanId,
  });
}

async function hapusPembayaranMitra({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.pembayaranMitra.findUniqueOrThrow({ where: { id }, include: { mitra: { select: { nama: true } } } });
  await tx.pembayaranMitra.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  const modal = d.jenis === "MODAL";
  await catatAktivitas(tx, pengguna, {
    aksi: "HAPUS",
    jenis: LABEL[jenis],
    nomor: d.nomor,
    keterangan: d.jurnalId
      ? `Pembayaran ${modal ? "modal" : "laba"} ${format(d.jumlah)} ke ${d.mitra.nama} dibatalkan; kas dan ${modal ? "hutang mitra" : "bagi hasil"} dibalik`
      : `Draf pembayaran dihapus (status ${d.statusPersetujuan}); belum ada jurnal`,
    modul: "bagi-hasil",
    entitasId: id,
    meta: { proyekId: d.proyekId, mitraId: d.mitraId, jenis: d.jenis, jumlah: d.jumlah.toString() },
    perusahaanId: d.perusahaanId,
  });
}

export const HAPUS_MITRA = {
  talanganMitra: hapusTalanganMitra,
  pembayaranMitra: hapusPembayaranMitra,
} satisfies Partial<Record<JenisDokumen, PenghapusDokumen>>;
