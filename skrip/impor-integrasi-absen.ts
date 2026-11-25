import "dotenv/config";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { db as dbAsli } from "../src/lib/db";
import type { Prisma } from "../src/prisma-klien/client";
import { PERUSAHAAN_UTAMA } from "../src/lib/perusahaan";
import { rapikanTelepon } from "../src/lib/karyawan";
import { tanggalIso } from "../src/lib/waktu";
import { D } from "../src/lib/uang";

/*
 * Impor satu kali (idempoten) dari dproabsent dan dproduction ke Produksia (brief integrasi absen):
 *   1. crew dproabsent (User peran CREW) menjadi Karyawan perusahaan utama, kunci absenUserId;
 *   2. 51 acara absen ditautkan ke Proyek lewat TautanAcaraAbsen (tabel keputusan di bawah), acara tanpa padanan
 *      dibuatkan Proyek baru di utama bertanda "dibuat dari absen";
 *   3. honor lama dproduction (Assignment) menjadi ArsipHonorLama NONAKTIF tanpa jurnal.
 *
 * Sumber dibaca dari berkas JSON hasil ekspor SELECT saja (ekspor-sumber.sh), bukan koneksi langsung, jadi skrip ini
 * tidak pernah menyentuh basis data sumber. Berkas sumber berisi nomor HP dan rekening: jangan dicetak.
 *
 * Pakai:  npx tsx skrip/impor-integrasi-absen.ts --sumber <folder> [--terapkan] [--laporan <berkas.json>]
 * Tanpa --terapkan hanya menghitung dan mencetak ringkasan (tidak menulis). Menjalankan ulang aman: karyawan dicocokkan
 * lewat absenUserId, tautan lewat absenEventId, Proyek baru lewat kode ABS-<id>, arsip lewat id Assignment.
 * Menjalankan ulang tidak menimpa perubahan sesudah impor pertama (temuan tinjau T1 no. 6): karyawan yang sudah ada
 * hanya diisi kolom yang masih kosong (status tidak disentuh; sinkron berikutnya lewat API integrasi), tautan acara
 * yang sudah ada tidak diubah, dan Proyek ABS-* yang pernah dibuat lalu dihapus tidak dibuat lagi (dicatat di
 * StatusIntegrasi "impor_absen_proyek_dibuat"). Kode CRW-* yang sudah dipakai karyawan lain dilaporkan sebagai
 * bentrok dan dilewati. Dengan --terapkan semua penulisan berjalan dalam satu transaksi.
 */

type CrewAbsen = { id: number; name: string; phone: string; bankAccount: string | null; active: boolean; legacyId: number | null; createdAt: string; absenPertama: string | null };
type AcaraAbsen = { id: number; name: string; client: string | null; startAt: string; endAt: string | null; active: boolean };
type CrewDprod = { id: number; name: string; whatsapp: string | null; legacyId: number | null; active: boolean };
type EventDprod = { id: number; name: string; client: string | null; location: string | null; startAt: string | null; endAt: string | null };
type Assignment = { id: number; workspaceEventId: number; crewId: number; jobdesc: string | null; honor: number; paid: boolean; paidAt: string | null };

/**
 * Keputusan pencocokan 51 acara absen. KUAT = tanggal beririsan dan nama/klien jelas sama. DIPERIKSA = diputuskan
 * manual dari tanggal, nama, klien, dan lokasi (alasan di kolom ketiga). BARU = tidak ada padanan, Proyek dibuat.
 */
const KEPUTUSAN: [number, string, "KUAT" | "DIPERIKSA" | "BARU", string?][] = [
  [296, "BARU", "BARU", "Pelantikan Petugas Kemendagri 2 Jun 2025: tidak ada proyek Kemendagri di bulan itu (Savana 25 Jun acara lain), 0 crew absen"],
  [297, "EV25-001", "DIPERIKSA", "D'Pro Bromo BI Kalbar 28 Jun: hari terakhir Gathering BI Kalbar di Bromo (25 sampai 28 Jun), klien sama"],
  [298, "BARU", "BARU", "Meeting Online Bentoel 1 Jul 2025: tidak ada proyek Bentoel, 0 crew absen"],
  [299, "EV25-002", "KUAT"],
  [300, "EV25-001", "KUAT"],
  [301, "EV25-001", "KUAT"],
  [302, "EV25-003", "KUAT"],
  [303, "EV25-004", "KUAT"],
  [304, "EV25-005", "KUAT"],
  [305, "EV25-012", "KUAT"],
  [306, "EV25-015", "KUAT"],
  [307, "EV25-011", "DIPERIKSA", "Cuddleme Employee Gathering 2025: nama dan klien sama dengan EV25-011 (14 sampai 15 Agu); tanggal absen 18 Jul diduga salah isi, tidak ada proyek Cuddle Me lain"],
  [308, "EV25-006", "KUAT"],
  [309, "EV25-007", "KUAT"],
  [310, "EV25-008", "KUAT"],
  [311, "EV25-009", "KUAT"],
  [312, "EV25-010", "DIPERIKSA", "BI PQN QJI 2025 (6 sampai 7 Agu, 18 crew) = Pekan QRIS Nasional dan QRIS Jelajah Indonesia EV25-010 (mulai 11 Agu); absen lebih awal untuk persiapan"],
  [313, "EV25-019", "KUAT"],
  [314, "EV25-026", "KUAT"],
  [315, "EV25-013", "KUAT"],
  [316, "EV25-014", "KUAT"],
  [317, "EV25-020", "KUAT"],
  [318, "EV25-034", "KUAT"],
  [319, "BARU", "BARU", "Kerja PR 9 Sep 2025: pekerjaan internal kantor, tidak ada proyek"],
  [320, "EV25-017", "KUAT"],
  [321, "EV25-016", "KUAT"],
  [322, "EV25-016", "DIPERIKSA", "Double Tree kedua (0 crew), duplikat acara #321 di tanggal sama, ditautkan ke proyek yang sama"],
  [323, "EV25-024", "KUAT"],
  [324, "EV25-018", "KUAT"],
  [325, "EV25-021", "KUAT"],
  [326, "EV25-022", "KUAT"],
  [327, "EV25-025", "KUAT"],
  [328, "EV25-023", "KUAT"],
  [329, "EV25-027", "DIPERIKSA", "Dempo OMK 16 Nov: Yubileum OMK Demako 15 Nov; acara Orang Muda Katolik, tanggal bersebelahan, tidak ada kandidat lain"],
  [330, "EV26-001", "KUAT"],
  [331, "EV25-028", "KUAT"],
  [332, "EV25-029", "KUAT"],
  [333, "EV25-030", "KUAT"],
  [334, "EV25-031", "KUAT"],
  [335, "EV25-032", "KUAT"],
  [336, "EV25-033", "KUAT"],
  [337, "BARU", "BARU", "Beres-beres kantor 27 Des 2025: pekerjaan internal kantor, tidak ada proyek"],
  [338, "EV25-035", "KUAT"],
  [339, "EV26-002", "KUAT"],
  [340, "EV26-007", "KUAT"],
  [341, "EV26-003", "KUAT"],
  [342, "EV26-006", "DIPERIKSA", "QrisMa 25 Apr 2026 (2 crew) = QRIS Malang (QrisMa) / QRISMA FEST EV26-006 (mulai 1 Mei); absen lebih awal untuk loading"],
  [343, "EV26-004", "KUAT"],
  [344, "EV26-005", "KUAT"],
  [345, "BARU", "BARU", "Demo Absen Langsung (Malang) Okt 2026, klien Internal: uji coba aplikasi absen, tidak ada proyek"],
  [346, "EV26-040", "KUAT"],
];

const arg = (nama: string) => {
  const i = process.argv.indexOf(nama);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const terapkan = process.argv.includes("--terapkan");
const folder = arg("--sumber");
if (!folder) {
  console.error("Pakai: npx tsx skrip/impor-integrasi-absen.ts --sumber <folder> [--terapkan] [--laporan <berkas.json>]");
  process.exit(2);
}
const baca = <T>(n: string): T => JSON.parse(readFileSync(join(folder, n), "utf8")) as T;
/** Waktu sumber (Prisma, kolom tanpa zona) disimpan UTC. */
const waktu = (s: string | null | undefined) => (s ? new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s.replace(" ", "T")}Z`) : null);

/** Isi bankAccount dproabsent sering bukan nomor rekening ("...", 4 digit). Hanya 5 sampai 20 digit yang dipakai. */
function rekeningDari(teks: string | null): string | null {
  const s = (teks ?? "").trim();
  if (!/^[\d\s.-]+$/.test(s)) return null;
  const d = s.replace(/\D/g, "");
  return d.length >= 5 && d.length <= 20 ? d : null;
}
function teleponAman(teks: string | null): string | null {
  try {
    return rapikanTelepon(teks);
  } catch {
    return null;
  }
}
/** Selisih hari antar dua rentang tanggal (0 = beririsan), memakai tanggal jam dinding server. */
function jarakHari(a1: Date, a2: Date, b1: Date, b2: Date): number {
  const h = (d: Date) => Date.parse(`${tanggalIso(d)}T00:00:00Z`) / 86400000;
  if (h(a2) < h(b1)) return h(b1) - h(a2);
  if (h(a1) > h(b2)) return h(a1) - h(b2);
  return 0;
}

type Klien = Prisma.TransactionClient | typeof dbAsli;
const KUNCI_PROYEK_DIBUAT = "impor_absen_proyek_dibuat";

async function main(db: Klien) {
  const crew = baca<CrewAbsen[]>("absen-crew.json");
  const acara = baca<AcaraAbsen[]>("absen-event.json");
  const crewDprod = baca<CrewDprod[]>("dprod-crew.json");
  const eventDprod = baca<EventDprod[]>("dprod-event.json");
  const tugas = baca<Assignment[]>("dprod-assignment.json");
  const laporan: Record<string, unknown> = { terapkan, waktu: new Date().toISOString() };

  // ---------- 1. Crew ----------
  const akunCrew = await db.akun.findUnique({ where: { kode: "5-1200" }, select: { id: true } });
  if (!akunCrew) console.warn("Akun 5-1200 tidak ada; akun beban crew dikosongkan");
  const sudah = new Map((await db.karyawan.findMany({ where: { absenUserId: { not: null } }, select: { id: true, absenUserId: true } })).map((k) => [k.absenUserId!, k.id]));
  const hitungCrew = { baru: 0, diperbarui: 0, tetap: 0, bentrok: 0, tanpaAbsen: 0, rekeningDipakai: 0, rekeningDiabaikan: 0, hpTidakSah: 0 };
  const bentrokKode: string[] = [];
  for (const c of crew) {
    const rekening = rekeningDari(c.bankAccount);
    if (rekening) hitungCrew.rekeningDipakai++;
    else if (c.bankAccount) hitungCrew.rekeningDiabaikan++;
    const telepon = teleponAman(c.phone);
    if (!telepon) hitungCrew.hpTidakSah++;
    const pertama = waktu(c.absenPertama);
    if (!pertama) hitungCrew.tanpaAbsen++;
    const milikAbsen = { nama: c.name.trim(), telepon, status: c.active ? "AKTIF" : "NONAKTIF", bankRekening: rekening, bankAtasNama: rekening ? c.name.trim() : null };
    if (sudah.has(c.id)) {
      // hanya kolom yang masih kosong; nama dan status yang sudah ada tidak ditimpa
      const kini = await db.karyawan.findUniqueOrThrow({ where: { id: sudah.get(c.id)! }, select: { telepon: true, bankRekening: true, bankAtasNama: true } });
      const isi = Object.fromEntries((["telepon", "bankRekening", "bankAtasNama"] as const).filter((k) => kini[k] == null && milikAbsen[k] != null).map((k) => [k, milikAbsen[k]]));
      if (Object.keys(isi).length) {
        hitungCrew.diperbarui++;
        if (terapkan) await db.karyawan.update({ where: { id: sudah.get(c.id)! }, data: isi });
      } else hitungCrew.tetap++;
    } else if (await db.karyawan.findUnique({ where: { kode: `CRW-${c.id}` }, select: { id: true } })) {
      hitungCrew.bentrok++;
      bentrokKode.push(`CRW-${c.id}`);
    } else {
      hitungCrew.baru++;
      if (terapkan) {
        const k = await db.karyawan.create({
          data: {
            ...milikAbsen,
            kode: `CRW-${c.id}`,
            jabatan: "Crew",
            jenis: "FREELANCE",
            tanggalBergabung: pertama ? new Date(`${tanggalIso(pertama)}T00:00:00`) : null,
            akunBebanId: akunCrew?.id ?? null,
            gajiPokok: 0,
            tunjangan: 0,
            perusahaanId: PERUSAHAAN_UTAMA,
            absenUserId: c.id,
          },
          select: { id: true },
        });
        sudah.set(c.id, k.id);
      }
    }
  }
  laporan.crew = { sumber: crew.length, ...hitungCrew, bentrokKode };

  // ---------- 2. Tautan acara ----------
  const keputusan = new Map(KEPUTUSAN.map(([id, kode, cara, alasan]) => [id, { kode, cara, alasan }]));
  const tanpaKeputusan = acara.filter((a) => !keputusan.has(a.id)).map((a) => a.id);
  if (tanpaKeputusan.length) throw new Error(`Acara absen tanpa keputusan pencocokan: ${tanpaKeputusan.join(", ")}`);
  const kodeProyek = [...new Set(KEPUTUSAN.map(([, k]) => k).filter((k) => k !== "BARU"))];
  const proyek = new Map((await db.proyek.findMany({ where: { kode: { in: kodeProyek } }, select: { id: true, kode: true, nama: true, tanggalMulai: true, tanggalSelesai: true } })).map((p) => [p.kode, p]));
  const hilang = kodeProyek.filter((k) => !proyek.has(k));
  if (hilang.length) throw new Error(`Proyek tujuan tidak ada: ${hilang.join(", ")}`);
  const daftarTautan: unknown[] = [];
  const sekarang = new Date();
  const tautanAda = new Set((await db.tautanAcaraAbsen.findMany({ select: { absenEventId: true } })).map((t) => t.absenEventId));
  const penanda = await db.statusIntegrasi.findUnique({ where: { kunci: KUNCI_PROYEK_DIBUAT } });
  // Impor pertama sebelum penanda ini ada sudah membuat semua Proyek ABS-*; tandai semuanya supaya yang sudah dihapus
  // manual tidak dibuat lagi.
  const imporLama = !penanda && (await db.tautanAcaraAbsen.count({ where: { caraCocok: { in: ["KUAT", "DIPERIKSA", "BARU"] } } })) > 0;
  const pernahDibuat = new Set<number>(penanda ? JSON.parse(penanda.nilai || "[]") : imporLama ? KEPUTUSAN.filter((k) => k[1] === "BARU").map((k) => k[0]) : []);
  const hitungTautan = { sudahAda: 0, proyekDihapusDilewati: [] as number[] };
  for (const a of acara) {
    const kp = keputusan.get(a.id)!;
    const mulai = waktu(a.startAt)!;
    const selesai = waktu(a.endAt) ?? mulai;
    if (tautanAda.has(a.id)) {
      // tautan yang sudah ada (termasuk yang dipindah atau dilepas sesudahnya) tidak diubah
      hitungTautan.sudahAda++;
      continue;
    }
    let proyekId: string | null = null;
    let tujuan = kp.kode;
    if (kp.kode === "BARU") {
      tujuan = `ABS-${a.id}`;
      const ada = await db.proyek.findUnique({ where: { kode: tujuan }, select: { id: true } });
      if (ada) proyekId = ada.id;
      else if (pernahDibuat.has(a.id)) {
        hitungTautan.proyekDihapusDilewati.push(a.id);
        continue;
      } else if (terapkan) {
        pernahDibuat.add(a.id);
        proyekId = (
          await db.proyek.create({
            data: {
              kode: tujuan,
              nama: a.name.trim(),
              namaKlien: a.client?.trim() || null,
              tanggalMulai: new Date(`${tanggalIso(mulai)}T00:00:00`),
              tanggalSelesai: new Date(`${tanggalIso(selesai)}T00:00:00`),
              status: selesai < sekarang ? "SELESAI" : "BERJALAN",
              keterangan: `dibuat dari absen (acara #${a.id})`,
              perusahaanId: PERUSAHAAN_UTAMA,
            },
            select: { id: true },
          })
        ).id;
      }
    } else {
      const p = proyek.get(kp.kode)!;
      proyekId = p.id;
      if (p.tanggalMulai && kp.cara === "KUAT" && jarakHari(mulai, selesai, p.tanggalMulai, p.tanggalSelesai ?? p.tanggalMulai) > 1) {
        throw new Error(`Acara #${a.id} ditandai KUAT tetapi tanggalnya jauh dari ${p.kode}; periksa tabel keputusan`);
      }
    }
    daftarTautan.push({ acara: a.id, nama: a.name, tanggal: tanggalIso(mulai), proyek: tujuan, cara: kp.cara, alasan: kp.alasan ?? null });
    if (terapkan && proyekId) {
      const data = { proyekId, nama: a.name.trim(), mulai, selesai: waktu(a.endAt), caraCocok: kp.cara, catatan: kp.alasan ?? null };
      await db.tautanAcaraAbsen.create({ data: { absenEventId: a.id, ...data } });
    }
  }
  if (terapkan) {
    const nilai = JSON.stringify([...pernahDibuat].sort((x, y) => x - y));
    await db.statusIntegrasi.upsert({ where: { kunci: KUNCI_PROYEK_DIBUAT }, create: { kunci: KUNCI_PROYEK_DIBUAT, nilai }, update: { nilai } });
  }
  laporan.tautan = { total: acara.length, ...hitungTautan, kuat: KEPUTUSAN.filter((k) => k[2] === "KUAT").length, diperiksa: KEPUTUSAN.filter((k) => k[2] === "DIPERIKSA").length, baru: KEPUTUSAN.filter((k) => k[2] === "BARU").length, rincian: daftarTautan };

  // ---------- 3. Arsip honor ----------
  const karyawanAbsen = new Map((await db.karyawan.findMany({ where: { absenUserId: { not: null } }, select: { id: true, absenUserId: true, telepon: true, nama: true } })).map((k) => [k.absenUserId!, k]));
  const absenPerLegacy = new Map(crew.filter((c) => c.legacyId != null).map((c) => [c.legacyId!, c.id]));
  const absenPerHp = new Map(crew.map((c) => [teleponAman(c.phone), c.id]));
  const absenPerNama = new Map<string, number[]>();
  for (const c of crew) absenPerNama.set(c.name.trim().toLowerCase(), [...(absenPerNama.get(c.name.trim().toLowerCase()) ?? []), c.id]);
  const tautCrew = new Map<number, { karyawanId: string | null; cara: string }>();
  for (const c of crewDprod) {
    let idAbsen: number | undefined;
    let cara = "-";
    if (c.legacyId != null && absenPerLegacy.has(c.legacyId)) [idAbsen, cara] = [absenPerLegacy.get(c.legacyId), "legacyId"];
    else if (teleponAman(c.whatsapp) && absenPerHp.has(teleponAman(c.whatsapp))) [idAbsen, cara] = [absenPerHp.get(teleponAman(c.whatsapp)), "hp"];
    else if (absenPerNama.get(c.name.trim().toLowerCase())?.length === 1) [idAbsen, cara] = [absenPerNama.get(c.name.trim().toLowerCase())![0], "nama"];
    tautCrew.set(c.id, { karyawanId: idAbsen != null ? (karyawanAbsen.get(idAbsen)?.id ?? null) : null, cara });
  }
  // Event dproduction ke Proyek lewat acara absen bernama sama (huruf dan angka saja, huruf kecil): ke-49 event lama
  // juga tercatat di dproabsent, jadi tautannya mengikuti keputusan pencocokan acara di atas. Tanggal WorkspaceEvent
  // dproduction adalah tanggal kerja di aplikasi lama, bukan tanggal acara, jadi tidak dipakai untuk mencocokkan.
  const normal = (x: string | null | undefined) => (x ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const kodeAcara = new Map(KEPUTUSAN.map(([id, kode]) => [id, kode === "BARU" ? `ABS-${id}` : kode]));
  const acaraPerNama = new Map<string, number[]>();
  for (const a of acara) acaraPerNama.set(normal(a.name), [...(acaraPerNama.get(normal(a.name)) ?? []), a.id]);
  const idProyek = new Map((await db.proyek.findMany({ where: { kode: { in: [...new Set(kodeAcara.values())] } }, select: { id: true, kode: true } })).map((p) => [p.kode, p.id]));
  const tautEvent = new Map<number, { proyekId: string | null; kode: string | null }>();
  for (const e of eventDprod) {
    const kode = [...new Set((acaraPerNama.get(normal(e.name)) ?? []).map((id) => kodeAcara.get(id)!))];
    const k = kode.length === 1 ? kode[0] : null;
    tautEvent.set(e.id, { proyekId: k ? (idProyek.get(k) ?? null) : null, kode: k });
  }
  const eventPerId = new Map(eventDprod.map((e) => [e.id, e]));
  const crewPerId = new Map(crewDprod.map((c) => [c.id, c]));
  const baris = tugas.map((t) => {
    const e = eventPerId.get(t.workspaceEventId);
    const c = crewPerId.get(t.crewId);
    const tk = tautCrew.get(t.crewId) ?? { karyawanId: null, cara: "-" };
    const tp = tautEvent.get(t.workspaceEventId) ?? { proyekId: null, kode: null };
    return {
      id: t.id,
      sumberEventId: t.workspaceEventId,
      sumberCrewId: t.crewId,
      status: "NONAKTIF",
      karyawanId: tk.karyawanId,
      proyekId: tp.proyekId,
      namaCrew: c?.name.trim() ?? `Crew #${t.crewId}`,
      namaEvent: e?.name.trim() ?? `Event #${t.workspaceEventId}`,
      klienEvent: e?.client?.trim() || null,
      lokasiEvent: e?.location?.trim() || null,
      tanggalEvent: waktu(e?.startAt),
      jobdesc: t.jobdesc,
      honor: D(t.honor),
      dibayar: t.paid,
      dibayarPada: waktu(t.paidAt),
      caraTaut: `karyawan:${tk.karyawanId ? tk.cara : "-"} proyek:${tp.kode ?? "-"}`,
    };
  });
  let arsipBaru = 0;
  let arsipTautDiperbarui = 0;
  if (terapkan) {
    arsipBaru = (await db.arsipHonorLama.createMany({ data: baris, skipDuplicates: true })).count;
    // isi honor tidak pernah diubah; hanya tautan karyawan dan proyek yang disegarkan bila hasil pencocokan berubah
    const lama = new Map((await db.arsipHonorLama.findMany({ select: { id: true, karyawanId: true, proyekId: true, caraTaut: true } })).map((r) => [r.id, r]));
    for (const b of baris) {
      const r = lama.get(b.id);
      if (r && (r.karyawanId !== b.karyawanId || r.proyekId !== b.proyekId || r.caraTaut !== b.caraTaut)) {
        await db.arsipHonorLama.update({ where: { id: b.id }, data: { karyawanId: b.karyawanId, proyekId: b.proyekId, caraTaut: b.caraTaut } });
        arsipTautDiperbarui++;
      }
    }
  }
  laporan.arsip = {
    sumber: tugas.length,
    ditulisBaru: terapkan ? arsipBaru : null,
    tautanDiperbarui: terapkan ? arsipTautDiperbarui : null,
    totalHonor: baris.reduce((t, b) => t.plus(b.honor), D(0)).toFixed(0),
    dibayar: baris.filter((b) => b.dibayar).length,
    tertautKaryawan: baris.filter((b) => b.karyawanId).length,
    tertautProyek: baris.filter((b) => b.proyekId).length,
    eventTertaut: [...tautEvent.values()].filter((v) => v.proyekId).length,
    eventSumber: eventDprod.length,
    crewTertaut: [...tautCrew.values()].filter((v) => v.karyawanId).length,
    crewSumber: crewDprod.length,
  };

  const ringkas = { ...laporan, tautan: { ...(laporan.tautan as object), rincian: undefined } };
  console.log(JSON.stringify(ringkas, null, 2));
  const berkasLaporan = arg("--laporan");
  if (berkasLaporan) writeFileSync(berkasLaporan, JSON.stringify(laporan, null, 2));
  if (!terapkan) console.log("Uji kering: belum ada yang ditulis. Tambahkan --terapkan untuk menulis.");
}

/**
 * Pesan galat ringkas tanpa isi data (temuan tinjau T1 no. 10): galat Prisma memuat argumen kueri (bisa berisi nomor
 * HP atau rekening), jadi hanya nama, kode, dan baris pertama yang dicetak.
 */
function pesanAman(e: unknown): string {
  if (!(e instanceof Error)) return "galat tidak dikenal";
  if (!e.name.startsWith("PrismaClient")) return e.message.split("\n")[0].slice(0, 300);
  const kode = (e as { code?: string }).code;
  const baris = e.message.split("\n").map((x) => x.trim()).find((x) => x.startsWith("Invalid `")) ?? "";
  return `${e.name}${kode ? ` ${kode}` : ""}${baris ? `: ${baris.replace(/ invocation.*$/, " invocation")}` : ""}`;
}

(terapkan ? dbAsli.$transaction((tx) => main(tx), { timeout: 15 * 60_000, maxWait: 30_000 }) : main(dbAsli))
  .then(() => process.exit(0))
  .catch((e) => {
    console.error("IMPOR GAGAL:", pesanAman(e));
    process.exit(1);
  });
