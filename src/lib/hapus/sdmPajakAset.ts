import { setoranDisetujui } from "@/lib/setoranPph21";
import { D, format } from "@/lib/uang";
import { catatJurnal } from "@/lib/akuntansi";
import { jagaTanpaProyek } from "@/lib/alokasiBiaya";
import { hapusJurnal, catatLog, type JenisDokumen, type KonteksHapus, type PenghapusDokumen } from "@/lib/hapus/bersama";

async function hapusSetoranPph21({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.setoranPph21.findUniqueOrThrow({ where: { id }, include: { jurnal: { include: { baris: true } } } });
  if (d.dibatalkanPada) throw new Error(`${d.nomor} sudah dibatalkan`);
  if (d.statusPersetujuan !== "DISETUJUI" || !d.jurnal) {
    await tx.setoranPph21.delete({ where: { id } });
    await catatLog(tx, pengguna, jenis, d.nomor, `Draf setoran PPh 21 masa ${d.masaPajak} dihapus (status ${d.statusPersetujuan})`);
    return;
  }
  const pembalik = await catatJurnal(
    tx,
    "SPB",
    `Pembatalan ${d.nomor} (${d.jurnal.nomor}) setoran PPh 21 masa ${d.masaPajak}`,
    "PENGGAJIAN",
    d.jurnal.baris.map((b) => ({ akunId: b.akunId, debit: D(b.kredit), kredit: D(b.debit), keterangan: `Pembalik: ${b.keterangan ?? d.jurnal!.nomor}`, proyekId: b.proyekId })),
    { tanggal: d.jurnal.tanggal, perusahaanId: d.perusahaanId },
  );
  await tx.setoranPph21.update({ where: { id }, data: { dibatalkanPada: new Date(), dibatalkanOlehNama: pengguna.nama, jurnalPembalikId: pembalik?.id ?? null } });
  await catatLog(tx, pengguna, jenis, d.nomor, `Setoran PPh 21 masa ${d.masaPajak} ${format(d.jumlah)} dibatalkan; jurnal ${d.jurnal.nomor} dibalik oleh ${pembalik?.nomor ?? "-"}`);
}

async function hapusPphFinal({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.pphFinalBulanan.findUniqueOrThrow({ where: { id }, include: { jurnal: { select: { nomor: true } } } });
  await tx.pphFinalBulanan.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await catatLog(tx, pengguna, jenis, d.jurnal?.nomor ?? d.periode, `PPh Final periode ${d.periode} dibatalkan; beban & hutang PPh Final dibalik`);
}

async function hapusPenggajian({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.penggajian.findUniqueOrThrow({ where: { id }, include: { jurnal: { include: { baris: true } }, jurnalPelunasan: { include: { baris: true } } } });
  if (d.dibatalkanPada) throw new Error(`${d.nomor} sudah dibatalkan`);
  const label = d.jenis === "HONOR_EVENT" ? `Honor Event ${d.nomor}` : `Penggajian periode ${d.bulan}`;
  if (d.jenis === "HONOR_EVENT") {
    const dipakai = await tx.barisPenggajian.findFirst({ where: { penggajianId: id, lunasLewatGaji: { dibatalkanPada: null } }, select: { lunasLewatGaji: { select: { nomor: true } } } });
    if (dipakai?.lunasLewatGaji) throw new Error(`${d.nomor} sudah dibayar lewat gaji ${dipakai.lunasLewatGaji.nomor}; batalkan gaji itu dulu`);
    if (d.jurnalPelunasanId) throw new Error(`${d.nomor} sudah dilunasi lewat ${d.jurnalPelunasan?.nomor ?? "jurnal pelunasan"}; Honor Event yang sudah dibayar tidak bisa dibatalkan`);
  }
  if (d.statusPersetujuan === "DISETUJUI" && d.jurnal) {
    const sekarang = new Date();
    if (D(d.totalPph21).gt(0)) {
      const setor = await setoranDisetujui(tx, d.perusahaanId, d.bulan);
      if (setor) throw new Error(`PPh 21 masa ${d.bulan} sudah disetor (${setor.nomor}); ${d.nomor} tidak bisa dibatalkan. Batalkan setorannya dulu atau koreksi lewat masa berikutnya`);
    }
    const balik = async (j: NonNullable<typeof d.jurnal>, judul: string) => {
      const periksa = await jagaTanpaProyek(tx, d.perusahaanId, j.tanggal, j.baris, "balik");
      const hasil = await catatJurnal(
        tx,
        "GJB",
        `Pembatalan ${d.nomor} (${j.nomor}) ${judul}`,
        "PENGGAJIAN",
        j.baris.map((b) => ({ akunId: b.akunId, debit: D(b.kredit), kredit: D(b.debit), keterangan: `Pembalik: ${b.keterangan ?? j.nomor}`, proyekId: b.proyekId })),
        { tanggal: j.tanggal, perusahaanId: d.perusahaanId },
      );
      await periksa();
      return hasil;
    };
    const pembalik = await balik(d.jurnal, d.jenis === "HONOR_EVENT" ? "honor event" : `penggajian ${d.bulan}`);
    const pembalikLunas = d.jurnalPelunasan ? await balik(d.jurnalPelunasan, "pelunasan honor") : null;
    const batalKe =
      (await tx.penggajian.count({
        where: d.jenis === "HONOR_EVENT" ? { jenis: "HONOR_EVENT", proyekId: d.proyekId, honorKe: d.honorKe, batalKe: { gt: 0 } } : { jenis: "GAJI_BULANAN", perusahaanId: d.perusahaanId, bulan: d.bulan, batalKe: { gt: 0 } },
      })) + 1;
    await tx.penggajian.update({
      where: { id },
      data: { dibatalkanPada: sekarang, dibatalkanOlehNama: pengguna.nama, jurnalPembalikId: pembalik?.id ?? null, batalKe, periode: `${d.periode}#batal${batalKe}` },
    });
    await tx.barisPenggajian.updateMany({ where: { lunasLewatGajiId: id }, data: { lunasLewatGajiId: null } });
    await tx.rekapKehadiranMasuk.updateMany({ where: { penggajianId: id }, data: { penggajianId: null } });
    await catatLog(
      tx,
      pengguna,
      jenis,
      d.nomor,
      `${label} dibatalkan (${d.totalDibayar} dibayar); jurnal ${d.jurnal.nomor} dibalik oleh ${pembalik?.nomor ?? "-"}${d.jurnalPelunasan ? `, pelunasan ${d.jurnalPelunasan.nomor} dibalik oleh ${pembalikLunas?.nomor ?? "-"}` : ""}`,
    );
    return;
  }
  await tx.barisPenggajian.deleteMany({ where: { penggajianId: id } });
  await tx.penggajian.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await catatLog(tx, pengguna, jenis, d.nomor, `${label} dibatalkan (${d.totalDibayar} dibayar); beban dan kas dibalik`);
}

async function hapusAset({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.asetTetap.findUniqueOrThrow({ where: { id }, include: { penyusutan: true, pelepasan: true } });
  if (d.pelepasan) throw new Error(`${d.kode} sudah dilepas (${d.status}); hapus pelepasannya dulu`);
  if (d.penyusutan.length) throw new Error(`${d.kode} sudah punya ${d.penyusutan.length} penyusutan; hapus penyusutannya dulu`);
  await tx.asetTetap.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalPerolehanId);
  await catatLog(tx, pengguna, jenis, d.kode, d.jurnalPerolehanId ? "Aset dan jurnal perolehannya dihapus" : "Aset dihapus");
}

async function hapusPelepasanAset({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.pelepasanAset.findUniqueOrThrow({ where: { id }, include: { aset: true, jurnal: { select: { nomor: true } } } });
  await tx.pelepasanAset.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await tx.asetTetap.update({ where: { id: d.asetId }, data: { status: "AKTIF" } });
  await catatLog(tx, pengguna, jenis, d.jurnal?.nomor ?? d.aset.kode, `Pelepasan ${d.aset.kode} dibatalkan; aset kembali AKTIF, jurnal pelepasan dihapus`);
}

async function hapusPenyusutan({ tx, id, pengguna, jenis }: KonteksHapus) {
  const jurnal = await tx.jurnal.findUniqueOrThrow({ where: { id }, include: { penyusutanAset: { include: { aset: { include: { penyusutan: true } } } } } });
  if (jurnal.sumber !== "PENYUSUTAN") throw new Error(`${jurnal.nomor} bukan jurnal penyusutan`);
  for (const p of jurnal.penyusutanAset) {
    const lebihBaru = p.aset.penyusutan.filter((x) => x.periode > p.periode);
    if (lebihBaru.length) throw new Error(`${p.aset.kode} punya penyusutan periode lebih baru; hapus dari yang terbaru dulu`);
  }
  await tx.penyusutanAset.deleteMany({ where: { jurnalId: id } });
  await hapusJurnal(tx, id);
  await catatLog(tx, pengguna, jenis, jurnal.nomor, `Penyusutan ${jurnal.penyusutanAset.length} aset dibalik`);
}

export const HAPUS_SDM_PAJAK_ASET = {
  setoranPph21: hapusSetoranPph21,
  pphFinal: hapusPphFinal,
  penggajian: hapusPenggajian,
  aset: hapusAset,
  pelepasanAset: hapusPelepasanAset,
  penyusutan: hapusPenyusutan,
} satisfies Partial<Record<JenisDokumen, PenghapusDokumen>>;
