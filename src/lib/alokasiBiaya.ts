import type { Prisma } from "@/prisma-klien/client";
import { catatJurnal } from "@/lib/akuntansi";
import { D, format, jumlahkan, type Desimal } from "@/lib/uang";

/*
 * Alokasi Biaya Proyek (tahap 3, KEBIJAKAN-AKUNTANSI.md "Dimensi proyek"). Satu dokumen maker-checker memindahkan biaya
 * yang sudah tercatat tanpa proyek di satu akun beban ke beberapa proyek. Jurnal JU-ALB: Dr akun beban dengan proyek
 * tiap baris, Cr akun beban yang sama tanpa proyek sebesar total. Laba rugi perusahaan tidak berubah.
 *
 * Batas: total tidak boleh melebihi saldo TERENDAH akun itu yang belum berproyek, dihitung kumulatif dari 1 Januari
 * pada setiap titik antara tanggal dokumen dan 31 Desember (jurnal penutup tidak dihitung). Dengan begitu alokasi
 * bertanggal mundur tidak bisa memakai biaya yang sudah dialokasikan oleh dokumen bertanggal lebih akhir, dan beban tanpa
 * proyek tidak pernah negatif di titik mana pun dalam tahun itu (tinjauan akhir no. 1). Diperiksa saat dibuat dan lagi
 * saat disetujui di bawah kunci per perusahaan dan akun.
 *
 * Kebalikannya dijaga di hapusDokumen (tinjauan akhir no. 2): menghapus atau membalik jurnal biaya asal yang sudah
 * dialokasikan ditolak bila membuat saldo tanpa proyek itu negatif (pastikanTanpaProyekTidakNegatif).
 */

type Tx = Prisma.TransactionClient;

function batasTahun(tanggal: Date) {
  return {
    awal: new Date(tanggal.getFullYear(), 0, 1),
    akhirHari: new Date(tanggal.getFullYear(), tanggal.getMonth(), tanggal.getDate(), 23, 59, 59, 999),
    akhirTahun: new Date(tanggal.getFullYear(), 11, 31, 23, 59, 59, 999),
  };
}

/**
 * Saldo debit akun beban yang belum berproyek, kumulatif sejak 1 Januari tahun `tanggal`, diambil yang TERENDAH di
 * antara akhir hari `tanggal` dan akhir setiap hari berjurnal sesudahnya sampai 31 Desember. Itulah batas aman yang masih bisa
 * dipindahkan ke proyek pada tanggal itu tanpa membuat saldo di tanggal mana pun menjadi negatif.
 */
export async function saldoBebanTanpaProyek(tx: Tx, perusahaanId: string, akunId: string, tanggal: Date): Promise<Desimal> {
  const { awal, akhirHari, akhirTahun } = batasTahun(tanggal);
  const baris = await tx.$queryRaw<{ tanggal: Date; neto: Prisma.Decimal }[]>`
    SELECT j."tanggal" AS tanggal, SUM(b."debit" - b."kredit") AS neto
    FROM "BarisJurnal" b JOIN "Jurnal" j ON j."id" = b."jurnalId"
    WHERE b."akunId" = ${akunId} AND b."proyekId" IS NULL AND j."perusahaanId" = ${perusahaanId}
      AND j."tanggal" >= ${awal} AND j."tanggal" <= ${akhirTahun} AND j."sumber"::text <> 'PENUTUP'
    GROUP BY j."tanggal" ORDER BY j."tanggal"`;
  let kumulatif = D(0);
  let i = 0;
  for (; i < baris.length && baris[i].tanggal <= akhirHari; i++) kumulatif = kumulatif.plus(D(baris[i].neto));
  let terendah = kumulatif;
  // saldo dibaca per AKHIR HARI: dokumen bertanggal (tengah malam) dan jurnal berjam di hari yang sama tidak boleh
  // dianggap berurutan di dalam hari itu
  const hari = (t: Date) => `${t.getFullYear()}-${t.getMonth()}-${t.getDate()}`;
  while (i < baris.length) {
    const h = hari(baris[i].tanggal);
    for (; i < baris.length && hari(baris[i].tanggal) === h; i++) kumulatif = kumulatif.plus(D(baris[i].neto));
    if (kumulatif.lt(terendah)) terendah = kumulatif;
  }
  return terendah;
}

/** Kunci per perusahaan dan akun supaya dua alokasi serentak tidak melampaui saldo tanpa proyek bersama-sama. */
export async function kunciAlokasi(tx: Tx, perusahaanId: string, akunId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`alokasi-biaya:${perusahaanId}:${akunId}`}))`;
}

/** Menolak bila total melebihi saldo tanpa proyek terendah akun itu. */
export async function pastikanSaldoCukup(tx: Tx, d: { perusahaanId: string; akunBebanId: string; tanggal: Date; jumlah: Desimal }, kodeAkun: string): Promise<void> {
  const saldo = await saldoBebanTanpaProyek(tx, d.perusahaanId, d.akunBebanId, d.tanggal);
  if (d.jumlah.gt(saldo)) {
    throw new Error(
      `Alokasi ${format(d.jumlah)} melebihi biaya akun ${kodeAkun} yang belum berproyek (${format(saldo)}, saldo terendah dari tanggal dokumen sampai 31 Desember sesudah alokasi lain di tahun itu)`,
    );
  }
}

/**
 * Akun beban yang di tahun `tanggal` pernah dialokasikan ke proyek (ada jurnal ALOKASI_PROYEK di perusahaan itu).
 * Hanya akun seperti ini yang dijaga; akun lain boleh bersaldo tanpa proyek berapa pun.
 */
async function akunTeralokasi(tx: Tx, perusahaanId: string, akunIds: string[], tanggal: Date): Promise<string[]> {
  if (akunIds.length === 0) return [];
  const { awal, akhirTahun } = batasTahun(tanggal);
  const ada = await tx.barisJurnal.findMany({
    where: { akunId: { in: akunIds }, jurnal: { perusahaanId, sumber: "ALOKASI_PROYEK", tanggal: { gte: awal, lte: akhirTahun } } },
    select: { akunId: true },
    distinct: ["akunId"],
  });
  return ada.map((a) => a.akunId).sort();
}

/**
 * Dipanggil SEBELUM jurnal dihapus atau dibalik (satu transaksi): mengunci akun beban teralokasi yang saldonya tanpa
 * proyek akan turun karena perubahan itu, dan mengembalikan pemeriksa yang dijalankan SESUDAH perubahan. Pemeriksa
 * menolak bila saldo tanpa proyek akun itu negatif di titik mana pun dari tanggal jurnal sampai 31 Desember.
 */
export async function jagaTanpaProyek(
  tx: Tx,
  perusahaanId: string,
  tanggal: Date,
  baris: { akunId: string; debit: Prisma.Decimal | Desimal | number; kredit: Prisma.Decimal | Desimal | number; proyekId: string | null }[],
  aksi: "hapus" | "balik",
): Promise<() => Promise<void>> {
  // hapus jurnal: baris berdebit tanpa proyek hilang. Balik jurnal: baris berdebit tanpa proyek menjadi kredit. Dua-duanya
  // menurunkan saldo tanpa proyek akun yang neto debitnya positif di jurnal itu.
  const neto = new Map<string, Desimal>();
  for (const b of baris) if (!b.proyekId) neto.set(b.akunId, (neto.get(b.akunId) ?? D(0)).plus(D(b.debit)).minus(D(b.kredit)));
  const turun = [...neto].filter(([, n]) => n.gt(0)).map(([a]) => a);
  const dijaga = await akunTeralokasi(tx, perusahaanId, turun, tanggal);
  for (const akunId of dijaga) await kunciAlokasi(tx, perusahaanId, akunId);
  return async () => {
    for (const akunId of dijaga) {
      const saldo = await saldoBebanTanpaProyek(tx, perusahaanId, akunId, tanggal);
      if (saldo.lt(0)) {
        const akun = await tx.akun.findUnique({ where: { id: akunId }, select: { kode: true } });
        throw new Error(
          `Biaya akun ${akun?.kode ?? akunId} di jurnal ini sudah dialokasikan ke proyek; ${aksi === "hapus" ? "menghapusnya" : "membatalkannya"} membuat biaya tanpa proyek negatif (${format(saldo)}). Batalkan dulu Alokasi Biaya Proyek yang memakainya`,
        );
      }
    }
  };
}

/** Kartu Integritas: akun beban teralokasi yang saldo tanpa proyeknya negatif di suatu titik dalam tahun. */
export async function periksaTanpaProyekNegatif(tx: Tx, perusahaanIds?: string[]) {
  const sumber = await tx.jurnal.findMany({
    where: { sumber: "ALOKASI_PROYEK", ...(perusahaanIds ? { perusahaanId: { in: perusahaanIds } } : {}) },
    select: { perusahaanId: true, tanggal: true, baris: { where: { proyekId: null }, select: { akunId: true } } },
  });
  const target = new Map<string, { perusahaanId: string; akunId: string; tahun: number }>();
  for (const j of sumber) for (const b of j.baris) target.set(`${j.perusahaanId}|${b.akunId}|${j.tanggal.getFullYear()}`, { perusahaanId: j.perusahaanId, akunId: b.akunId, tahun: j.tanggal.getFullYear() });
  const hasil: { perusahaanId: string; akunId: string; tahun: number; saldo: Desimal }[] = [];
  for (const t of target.values()) {
    const saldo = await saldoBebanTanpaProyek(tx, t.perusahaanId, t.akunId, new Date(t.tahun, 0, 1));
    if (saldo.lt(0)) hasil.push({ ...t, saldo });
  }
  return hasil;
}

/** Posting saat disetujui (BERKAS.alokasiBiaya) atau langsung saat alur persetujuan mati. */
export async function postingAlokasiBiayaProyek(tx: Tx, id: string): Promise<void> {
  const d = await tx.alokasiBiayaProyek.findUniqueOrThrow({
    where: { id },
    include: { akunBeban: { select: { kode: true, nama: true } }, baris: { orderBy: { urutan: "asc" }, include: { proyek: { select: { kode: true } } } } },
  });
  const jumlah = D(d.jumlah);
  if (!jumlahkan(d.baris.map((b) => D(b.jumlah))).equals(jumlah)) throw new Error(`${d.nomor}: total baris tidak sama dengan jumlah dokumen`);
  await kunciAlokasi(tx, d.perusahaanId, d.akunBebanId);
  await pastikanSaldoCukup(tx, { ...d, jumlah }, d.akunBeban.kode);
  const NOL = D(0);
  const ket = d.keterangan || `Alokasi biaya ${d.akunBeban.kode} ${d.akunBeban.nama}`;
  const jurnal = await catatJurnal(
    tx,
    "JU-ALB",
    `Alokasi Biaya Proyek ${d.nomor}: ${ket}`,
    "ALOKASI_PROYEK",
    [
      ...d.baris.map((b) => ({ akunId: d.akunBebanId, debit: D(b.jumlah), kredit: NOL, keterangan: b.keterangan || `${ket} (${b.proyek.kode})`, proyekId: b.proyekId })),
      { akunId: d.akunBebanId, debit: NOL, kredit: jumlah, keterangan: `${ket} (dari biaya tanpa proyek)`, proyekId: null },
    ],
    { tanggal: d.tanggal, perusahaanId: d.perusahaanId },
  );
  if (jurnal) await tx.alokasiBiayaProyek.update({ where: { id }, data: { jurnalId: jurnal.id } });
}
