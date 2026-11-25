import { db } from "@/lib/db";
import { GalatAbsen, ambilCrewAbsen, ambilRekapUpahAbsen, integrasiAbsenAktif } from "@/lib/integrasi/klien";
import { terapkanAcaraAbsen, terapkanKaryawanAbsen } from "@/lib/integrasi/layanan";

/*
 * Rekonsiliasi malam dari sisi Produksia (sekitar pukul 03.00 WIB, satu jam setelah dproabsent mengirim ulang
 * semuanya pukul 02.00): tarik ulang semua crew (GET /crew) dan terapkan sebagai upsert, lalu untuk tiap acara yang
 * dikenal Produksia tarik GET /acara/{id}/rekap-upah untuk menyamakan tautan proyek dan mencatat rekap yang sudah
 * disahkan di absen tetapi belum diterima di sini. Rekap tidak dibuat dari tarikan ini: isi rekap sah dibekukan di
 * absen dan dikirim lewat POST /rekap-kehadiran (antrean kirim ulang absen). Hasil ringkas tanpa data pribadi
 * disimpan di StatusIntegrasi "rekon_absen_hasil". Satu proses per tanggal lewat klaim UPDATE bersyarat.
 */

const KUNCI_KLAIM = "rekon_absen_terakhir";
const KUNCI_HASIL = "rekon_absen_hasil";
const JAM_WIB = 3;
const tanggalWib = (d = new Date()) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
const jamWib = (d = new Date()) => new Date(d.getTime() + 7 * 3600_000).getUTCHours();

export type HasilRekonsiliasi = {
  tanggal: string;
  crew: { diterima: number; baru: number; diperbarui: number; gagal: number; tidakAdaDiAbsen: number };
  /** tidakAdaDiAbsen: acara yang dikenal Produksia tetapi dijawab 404 oleh absen (dicatat, tidak dianggap galat) */
  acara: { diperiksa: number; tautanDisamakan: number; tidakAdaDiAbsen: number; gagal: number; rekapBelumDiterima: { absenEventId: number; versiSah: number; versiProduksia: number | null }[] };
  galat: string[];
};

export async function rekonsiliasiAbsen(tanggal = tanggalWib()): Promise<HasilRekonsiliasi> {
  const hasil: HasilRekonsiliasi = {
    tanggal,
    crew: { diterima: 0, baru: 0, diperbarui: 0, gagal: 0, tidakAdaDiAbsen: 0 },
    acara: { diperiksa: 0, tautanDisamakan: 0, tidakAdaDiAbsen: 0, gagal: 0, rekapBelumDiterima: [] },
    galat: [],
  };
  try {
    const crew = await ambilCrewAbsen();
    hasil.crew.diterima = crew.length;
    for (const c of crew) {
      const j = await terapkanKaryawanAbsen(String(c.absenUserId), c);
      if (j.status !== 200) hasil.crew.gagal++;
      else if ((j.data as { dibuat?: boolean }).dibuat) hasil.crew.baru++;
      else hasil.crew.diperbarui++;
    }
    const ada = new Set(crew.map((c) => c.absenUserId));
    hasil.crew.tidakAdaDiAbsen = (await db.karyawan.findMany({ where: { absenUserId: { not: null } }, select: { absenUserId: true } })).filter((k) => !ada.has(k.absenUserId!)).length;
  } catch (e) {
    hasil.galat.push(`crew: ${e instanceof Error ? e.message : String(e)}`);
  }
  const acara = await db.tautanAcaraAbsen.findMany({ select: { absenEventId: true, proyekId: true } });
  for (const a of acara) {
    try {
      const r = await ambilRekapUpahAbsen(a.absenEventId);
      hasil.acara.diperiksa++;
      if (r.proyekId !== a.proyekId) {
        const j = await terapkanAcaraAbsen(String(a.absenEventId), { proyekId: r.proyekId, nama: r.nama, mulai: r.mulai, selesai: r.selesai });
        if (j.status === 200) hasil.acara.tautanDisamakan++;
        else hasil.galat.push(`acara #${a.absenEventId}: ${(j.data as { galat?: string }).galat ?? j.status}`);
      }
      if (r.versiSah) {
        const terakhir = await db.rekapKehadiranMasuk.findFirst({ where: { absenEventId: a.absenEventId }, orderBy: { versi: "desc" }, select: { versi: true } });
        if (!terakhir || terakhir.versi < r.versiSah) hasil.acara.rekapBelumDiterima.push({ absenEventId: a.absenEventId, versiSah: r.versiSah, versiProduksia: terakhir?.versi ?? null });
      }
    } catch (e) {
      if (e instanceof GalatAbsen && e.status === 404) {
        hasil.acara.tidakAdaDiAbsen++;
        continue;
      }
      hasil.acara.gagal++;
      if (hasil.galat.length < 20) hasil.galat.push(`acara #${a.absenEventId}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  const nilai = JSON.stringify(hasil);
  await db.statusIntegrasi.upsert({ where: { kunci: KUNCI_HASIL }, create: { kunci: KUNCI_HASIL, nilai }, update: { nilai } });
  console.log(
    `[integrasi] rekonsiliasi absen ${tanggal}: crew ${hasil.crew.diterima} (baru ${hasil.crew.baru}, gagal ${hasil.crew.gagal}), acara ${hasil.acara.diperiksa}/${acara.length}, ` +
      `tidak ada di absen ${hasil.acara.tidakAdaDiAbsen}, tautan disamakan ${hasil.acara.tautanDisamakan}, rekap belum diterima ${hasil.acara.rekapBelumDiterima.length}${hasil.galat.length ? `, galat ${hasil.galat.length}` : ""}`,
  );
  return hasil;
}

async function klaimHariIni(tanggal: string) {
  await db.$executeRaw`INSERT INTO "StatusIntegrasi" ("kunci", "nilai", "diubahPada") VALUES (${KUNCI_KLAIM}, '', CURRENT_TIMESTAMP) ON CONFLICT ("kunci") DO NOTHING`;
  const n = await db.$executeRaw`UPDATE "StatusIntegrasi" SET "nilai" = ${tanggal}, "diubahPada" = CURRENT_TIMESTAMP WHERE "kunci" = ${KUNCI_KLAIM} AND "nilai" < ${tanggal}`;
  return n === 1;
}

const g = globalThis as unknown as { __produksiaRekonAbsen?: ReturnType<typeof setInterval> };

/** Dipanggil src/instrumentation.ts. Tanpa env integrasi tidak berbuat apa-apa. */
export function mulaiRekonsiliasiAbsen() {
  if (g.__produksiaRekonAbsen || !integrasiAbsenAktif()) return;
  g.__produksiaRekonAbsen = setInterval(async () => {
    try {
      if (jamWib() !== JAM_WIB) return;
      const tanggal = tanggalWib();
      if (await klaimHariIni(tanggal)) await rekonsiliasiAbsen(tanggal);
    } catch (e) {
      console.warn(`[integrasi] rekonsiliasi absen gagal: ${e instanceof Error ? e.message : String(e)}`);
    }
  }, 5 * 60_000);
  g.__produksiaRekonAbsen.unref?.();
}
