import { D, kali } from "@/lib/uang";
import { kunciStokUrut, kurangiStok, tambahStok, labelBarang, ubahNilaiStok } from "@/lib/stok";
import { hapusJurnal, catatLog, kunciStokBaris, type JenisDokumen, type KonteksHapus, type PenghapusDokumen } from "@/lib/hapus/bersama";

async function hapusPenyesuaian({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.penyesuaianPersediaan.findUniqueOrThrow({ where: { id }, include: { baris: true } });
  if (d.statusPersetujuan !== "DISETUJUI") {
    await tx.barisPenyesuaianPersediaan.deleteMany({ where: { penyesuaianId: id } });
    await tx.penyesuaianPersediaan.delete({ where: { id } });
    await catatLog(tx, pengguna, jenis, d.nomor, `Draf penyesuaian dihapus (status ${d.statusPersetujuan}); stok dan jurnal tidak tersentuh`);
    return;
  }
  const label = await labelBarang(tx, d.baris.map((b) => b.barangId));
  await kunciStokUrut(tx, d.baris.filter((b) => !D(b.jumlahSesudah).equals(D(b.jumlahSebelum))).map((b) => ({ barangId: b.barangId, gudangId: d.gudangId, buatKosong: D(b.jumlahSesudah).lt(D(b.jumlahSebelum)) })));
  for (const b of d.baris) {
    const selisih = D(b.jumlahSesudah).minus(b.jumlahSebelum);
    if (selisih.gt(0)) await kurangiStok(tx, b.barangId, d.gudangId, selisih, label.get(b.barangId) ?? b.barangId);
    else if (selisih.lt(0)) await tambahStok(tx, b.barangId, d.gudangId, selisih.neg());
    await ubahNilaiStok(tx, b.barangId, selisih.neg(), kali(selisih, b.hargaSatuan).neg());
  }
  await tx.barisPenyesuaianPersediaan.deleteMany({ where: { penyesuaianId: id } });
  await tx.penyesuaianPersediaan.delete({ where: { id } });
  await hapusJurnal(tx, d.jurnalId);
  await catatLog(tx, pengguna, jenis, d.nomor, "Selisih stok dibalik, jurnal penyesuaian dihapus");
}

async function hapusPindahBarang({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.pindahBarang.findUniqueOrThrow({ where: { id }, include: { baris: true, gudangTujuan: true } });
  const label = await labelBarang(tx, d.baris.map((b) => b.barangId));
  await kunciStokUrut(tx, d.baris.flatMap((b) => [{ barangId: b.barangId, gudangId: d.gudangTujuanId }, { barangId: b.barangId, gudangId: d.gudangAsalId, buatKosong: true }]));
  for (const b of d.baris) {
    await kurangiStok(tx, b.barangId, d.gudangTujuanId, D(b.jumlah), `${label.get(b.barangId) ?? b.barangId} (gudang ${d.gudangTujuan.nama})`);
    await tambahStok(tx, b.barangId, d.gudangAsalId, D(b.jumlah));
  }
  await tx.barisPindahBarang.deleteMany({ where: { pindahId: id } });
  await tx.pindahBarang.delete({ where: { id } });
  await catatLog(tx, pengguna, jenis, d.nomor, "Stok dikembalikan ke gudang asal");
}

async function hapusPeminjamanBarang({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.peminjamanBarang.findUniqueOrThrow({ where: { id }, include: { baris: { include: { barang: { select: { kode: true } } } }, penyesuaian: { select: { nomor: true } } } });
  if (d.penyesuaian) throw new Error(`${d.nomor} sudah ditautkan ke ${d.penyesuaian.nomor}; hapus penyesuaian itu dulu bila memang salah`);
  await tx.peminjamanBarang.delete({ where: { id } });
  const ringkasBaris = d.baris.map((b) => `${b.barang.kode} ${b.jumlah} (kembali ${b.jumlahKembali})`).join(", ");
  await catatLog(tx, pengguna, jenis, d.nomor, `Pengambil ${d.namaPengambil}; ${ringkasBaris}${d.statusPersetujuan === "DISETUJUI" ? "; barang yang masih di luar kembali dihitung tersedia" : ""}`);
}

async function hapusLaporanKerusakan({ tx, id, pengguna, jenis }: KonteksHapus) {
  const d = await tx.laporanKerusakanBarang.findUniqueOrThrow({ where: { id }, include: { baris: { include: { barang: { select: { kode: true } } } }, penyesuaian: { select: { nomor: true } } } });
  if (d.penyesuaian) throw new Error(`${d.nomor} sudah ditautkan ke ${d.penyesuaian.nomor}; hapus penyesuaian itu dulu bila memang salah`);
  if (d.statusPersetujuan === "DISETUJUI") {
    await kunciStokBaris(tx, d.baris, d.gudangId, true);
    for (const b of d.baris) await tambahStok(tx, b.barangId, d.gudangId, D(b.jumlah));
  }
  await tx.laporanKerusakanBarang.delete({ where: { id } });
  const ringkasBaris = d.baris.map((b) => `${b.barang.kode} ${b.jumlah}`).join(", ");
  await catatLog(tx, pengguna, jenis, d.nomor, `Pelapor ${d.namaPelapor}; ${ringkasBaris}${d.statusPersetujuan === "DISETUJUI" ? "; stok dikembalikan" : ""}`);
}

export const HAPUS_PERSEDIAAN = {
  penyesuaian: hapusPenyesuaian,
  pindahBarang: hapusPindahBarang,
  peminjamanBarang: hapusPeminjamanBarang,
  laporanKerusakan: hapusLaporanKerusakan,
} satisfies Partial<Record<JenisDokumen, PenghapusDokumen>>;
