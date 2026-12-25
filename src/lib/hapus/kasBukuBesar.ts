import { pastikanHak } from "@/lib/otentikasi";
import { D, format } from "@/lib/uang";
import { catatJurnal } from "@/lib/akuntansi";
import { BERKAS } from "@/lib/persetujuan";
import { catatAktivitas } from "@/lib/log";
import { LABEL, hapusJurnal, catatLog, type JenisDokumen, type KonteksHapus, type PenghapusDokumen } from "@/lib/hapus/bersama";

async function hapusAntarPerusahaan({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.transaksiAntarPerusahaan.findUniqueOrThrow({ where: { id } });
  await tx.transaksiAntarPerusahaan.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalPemberiId);
  await hapusJurnal(tx, d.jurnalPenerimaId);
  await catatAktivitas(tx, pengguna, {
    aksi: "HAPUS",
    jenis: LABEL[jenis],
    nomor: d.nomor,
    keterangan: "Transaksi antar perusahaan dihapus; dua jurnal dibalik",
    modul: "antar-perusahaan",
    entitasId: id,
    meta: { pemberiId: d.pemberiId, penerimaId: d.penerimaId },
  });
}

async function hapusAlokasiBiaya({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.alokasiBiayaProyek.findUniqueOrThrow({ where: { id }, include: { jurnal: { include: { baris: true } } } });
  if (d.dibatalkanPada) throw new Error(`${d.nomor} sudah dibatalkan`);
  if (d.statusPersetujuan !== "DISETUJUI" || !d.jurnal) {
    await tx.alokasiBiayaProyek.delete({ where: { id } });
    await catatLog(tx, pengguna, jenis, d.nomor, `Draf alokasi biaya proyek dihapus (status ${d.statusPersetujuan})`);
    return;
  }
  const pembalik = await catatJurnal(
    tx,
    "JU-ALBB",
    `Pembatalan ${d.nomor} (${d.jurnal.nomor}) alokasi biaya proyek`,
    "ALOKASI_PROYEK",
    d.jurnal.baris.map((b) => ({ akunId: b.akunId, debit: D(b.kredit), kredit: D(b.debit), keterangan: `Pembalik: ${b.keterangan ?? d.jurnal!.nomor}`, proyekId: b.proyekId })),
    { tanggal: d.jurnal.tanggal, perusahaanId: d.perusahaanId },
  );
  await tx.alokasiBiayaProyek.update({ where: { id }, data: { dibatalkanPada: new Date(), dibatalkanOlehNama: pengguna.nama, jurnalPembalikId: pembalik?.id ?? null } });
  await catatLog(tx, pengguna, jenis, d.nomor, `Alokasi biaya proyek ${format(d.jumlah)} dibatalkan; jurnal ${d.jurnal.nomor} dibalik oleh ${pembalik?.nomor ?? "-"}`);
}

async function hapusJurnalUmum({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.jurnal.findUniqueOrThrow({ where: { id } });
  pastikanHak(pengguna, d.sumber === "KAS_MASUK" ? "kas-masuk.hapus" : d.sumber === "KAS_KELUAR" ? "kas-keluar.hapus" : "jurnal.hapus");
  if (d.sumber === "PENUTUP") throw new Error(`${d.nomor} adalah jurnal penutup tahun; buka kembali tahun bukunya di Buku Besar › Tutup Buku`);
  if (!["MANUAL", "KAS_MASUK", "KAS_KELUAR"].includes(d.sumber)) {
    throw new Error(`${d.nomor} adalah jurnal otomatis; hapus lewat dokumen sumbernya`);
  }
  if (d.sumber !== "MANUAL") {
    const dokKas = await tx.dokumenKas.findUnique({ where: { jurnalId: id }, select: { id: true } });
    if (dokKas) {
      await BERKAS.dokumenKas.kunci(tx, dokKas.id, "hapus");
      const dk = await tx.dokumenKas.findUniqueOrThrow({ where: { id: dokKas.id } });
      pastikanHak(pengguna, dk.jenis === "MASUK" ? "kas-masuk.hapus" : "kas-keluar.hapus");
      if (dk.jurnalId !== id) throw new Error(`${d.nomor} sudah tidak menjadi jurnal dokumen kas ${dk.nomor}. Muat ulang halaman`);
      await tx.dokumenKas.delete({ where: { id: dk.id } });
      await hapusJurnal(tx, id);
      await catatLog(tx, pengguna, "dokumenKas", dk.nomor, `Dokumen kas dan jurnalnya (${d.nomor}) dihapus lewat menu jurnal`);
      return;
    }
  }
  await hapusJurnal(tx, id);
  await catatLog(tx, pengguna, jenis, d.nomor, `Jurnal ${d.sumber.toLowerCase().replace("_", " ")} dihapus${d.keterangan ? ` (${d.keterangan})` : ""}`);
}

async function hapusDokumenKas({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.dokumenKas.findUniqueOrThrow({ where: { id } });
  pastikanHak(pengguna, d.jenis === "MASUK" ? "kas-masuk.hapus" : "kas-keluar.hapus");
  await tx.dokumenKas.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await catatLog(
    tx,
    pengguna,
    jenis,
    d.nomor,
    d.jurnalId ? "Dokumen kas dan jurnalnya dihapus" : `Draf dokumen kas dihapus (status ${d.statusPersetujuan}); belum ada jurnal`,
  );
}

async function hapusPrive({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.prive.findUniqueOrThrow({ where: { id } });
  await tx.prive.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await catatLog(tx, pengguna, jenis, d.nomor, `Prive ${d.pemilikNama} ${d.jumlah} dibatalkan; kas dan akun prive dibalik`);
}

export const HAPUS_KAS_BUKU_BESAR = {
  antarPerusahaan: hapusAntarPerusahaan,
  alokasiBiaya: hapusAlokasiBiaya,
  jurnal: hapusJurnalUmum,
  dokumenKas: hapusDokumenKas,
  prive: hapusPrive,
} satisfies Partial<Record<JenisDokumen, PenghapusDokumen>>;
