import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
process.env.INTEGRASI_ABSEN_KUNCI = "absen-uji";
process.env.INTEGRASI_ABSEN_RAHASIA = "rahasia-uji-lokal-0123456789abcdef";
import { db } from "../src/lib/db";
import { D } from "../src/lib/uang";
import { periksaSinkron } from "../src/lib/sinkron";
import { periksaSubledgerGaji } from "../src/lib/integritasGaji";
import { kunciKaryawan, saldoKasbon, siapkanGajiBulanan, siapkanHonorEvent } from "../src/lib/penggajianSiapkan";
import { PERUSAHAAN_UTAMA } from "../src/lib/perusahaan";
import { buatKasKeluar } from "../src/lib/aksi/jurnal";
import { ajukanKomponenGaji, buatGajiBulananBerincian, buatHonorEvent, lunasiHonorEvent, putuskanKomponenGaji } from "../src/lib/aksi/penggajian";
import { ajukanDokumen, setujuiDokumen } from "../src/lib/aksi/persetujuan";
import { hapusDokumen } from "../src/lib/aksi/hapusDokumen";
import { verifikasiRekening } from "../src/lib/aksi/rekening";
import { buatSetoranPph21 } from "../src/lib/aksi/setoranPph21";
import { terapkanAcaraAbsen, terapkanKaryawanAbsen, terimaRekap } from "../src/lib/integrasi/layanan";
import { headerTanda, jawabanSah, sha256Hex } from "../src/lib/integrasi/tanda";
import * as ruteProyek from "../src/app/api/integrasi/v1/proyek/route";
import * as ruteKaryawan from "../src/app/api/integrasi/v1/karyawan-absen/[absenUserId]/route";
import * as ruteRekap from "../src/app/api/integrasi/v1/rekap-kehadiran/route";
import { aturPersetujuan, formulir, harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";

/*
 * Payroll gabungan ujung ke ujung: gaji bulanan karyawan X di perusahaan uji (komponen gaji berversi, kasbon lewat
 * 1-1700, Januari sampai Desember: TER lalu Pasal 17 setahun), lalu Honor Event dari rekap absen untuk proyek milik
 * perusahaan uji yang dibukukan di DPRO (keputusan user sesudah tahap 2 no. 1) dengan crew DPRO (A, B lepas; Y inhouse):
 * aturan versi 409, penggantian draf, tanggal wajib bulan acara, pelunasan lewat kas, honor inhouse dilunasi gaji
 * bulanan DPRO, pembatalan berantai (honor yang sudah dilunasi ditolak), subledger Integritas, serta API integrasi
 * (HMAC, Traefik, Idempotency-Key).
 */
const n = (v: { toString(): string } | null | undefined) => Number(v ?? 0);
const tag = Date.now();
const acak = 800_000 + (tag % 100_000);

async function barisJurnal(jurnalId: string) {
  const j = await db.jurnal.findUniqueOrThrow({ where: { id: jurnalId }, include: { baris: { include: { akun: { select: { kode: true } } } } } });
  const per = (kode: string, sisi: "debit" | "kredit") => j.baris.filter((b) => b.akun.kode === kode).reduce((s, b) => s + n(b[sisi]), 0);
  return { j, per };
}

async function main() {
  for (const sisa of await db.perusahaan.findMany({ where: { nama: "PT Uji Payroll Gabungan" }, select: { id: true } })) await bersihkan(sisa.id);
  await bersihkanDpro();
  const pt = await db.perusahaan.create({ data: { kode: `PGJ${tag % 100000}`, nama: "PT Uji Payroll Gabungan", urutan: 95 } });
  process.env.UJI_PERUSAHAAN = pt.id; // lingkup aksi = perusahaan uji
  const kas = await db.akun.findUniqueOrThrow({ where: { kode: "1-1100" } });
  const piutangLain = await db.akun.findUniqueOrThrow({ where: { kode: "1-1700" } });
  const x = await db.karyawan.create({ data: { kode: `PGJ-X-${tag}`, nama: "Xena Inhouse", jenis: "INHOUSE", statusPtkp: "TK/0", npwp: "0123456789012345", perusahaanId: pt.id } });
  // crew honor selalu karyawan DPRO
  const a = await db.karyawan.create({ data: { kode: `PGJD-A-${tag}`, nama: "Andi Crew", jenis: "FREELANCE", npwp: "0123456789012346", perusahaanId: PERUSAHAAN_UTAMA, absenUserId: acak + 1 } });
  const b = await db.karyawan.create({ data: { kode: `PGJD-B-${tag}`, nama: "Bayu Kapten", jenis: "FREELANCE", perusahaanId: PERUSAHAAN_UTAMA, absenUserId: acak + 2 } });
  const y = await db.karyawan.create({ data: { kode: `PGJD-Y-${tag}`, nama: "Yuni Inhouse", jenis: "INHOUSE", statusPtkp: "TK/0", npwp: "0123456789012347", perusahaanId: PERUSAHAAN_UTAMA, absenUserId: acak } });
  const xPt = await db.karyawan.create({ data: { kode: `PGJ-Z-${tag}`, nama: "Zaki Crew PT", jenis: "FREELANCE", perusahaanId: pt.id, absenUserId: acak + 3 } });
  const proyek = await db.proyek.create({ data: { kode: `PGJ-P-${tag}`, nama: "Gala Uji Payroll", perusahaanId: pt.id, tanggalMulai: new Date("2026-11-20T00:00:00Z") } });
  const proyekDpro = await db.proyek.create({ data: { kode: `PGJD-P-${tag}`, nama: "Gala Uji DPRO", perusahaanId: PERUSAHAAN_UTAMA, tanggalMulai: new Date("2026-11-22T00:00:00Z") } });
  const eventId = acak;

  try {
    // ---------- komponen gaji berversi ----------
    const ajukan = formulir({ karyawanId: x.id, berlakuMulai: "2025-01", gajiPokok: 10_000_000, hariKerja: 22, alasan: "Gaji awal uji" });
    await sebagai("superadmin", () => jalankan("ajukan komponen gaji X 10 jt berlaku 2025-01", () => ajukanKomponenGaji(ajukan)));
    const v = await db.komponenGaji.findFirstOrThrow({ where: { karyawanId: x.id } });
    pastikan(v.status === "MENUNGGU", "komponen baru berstatus MENUNGGU");
    await harusDitolak("gaji tanpa komponen disetujui ditolak", () => buatGajiBulananBerincian(formulir({ periode: "2025-01", tanggal: "2025-01-31", akunKasId: kas.id, perusahaanId: pt.id, baris: [{ karyawanId: x.id }] })), "belum punya komponen");
    await sebagai("superadmin", () => harusDitolak("pengaju tidak boleh memutuskan sendiri", () => putuskanKomponenGaji(formulir({ id: v.id, keputusan: "setujui" })), "Pemisahan tugas"));
    await sebagai("admin", () => harusDitolak("Admin tidak boleh memutuskan komponen gaji", () => putuskanKomponenGaji(formulir({ id: v.id, keputusan: "setujui" })), ""));
    await sebagai("owner", () => jalankan("Owner menyetujui komponen gaji", () => putuskanKomponenGaji(formulir({ id: v.id, keputusan: "setujui" }))));
    pastikan((await db.komponenGaji.findUniqueOrThrow({ where: { id: v.id } })).status === "DISETUJUI", "komponen DISETUJUI");
    pastikan(n((await db.karyawan.findUniqueOrThrow({ where: { id: x.id } })).gajiPokok) === 10_000_000, "Karyawan.gajiPokok disalin dari versi berlaku");

    // ---------- kasbon lewat 1-1700 ----------
    await harusDitolak("kas keluar ke 1-1700 tanpa karyawan ditolak", () => buatKasKeluar(formulir({ akunKasId: kas.id, akunLawanId: piutangLain.id, jumlah: 500_000, perusahaanId: pt.id })), "kasbon");
    await jalankan("kasbon X 500.000 (Dr 1-1700 / Cr Kas)", () => buatKasKeluar(formulir({ akunKasId: kas.id, akunLawanId: piutangLain.id, jumlah: 500_000, karyawanId: x.id, perusahaanId: pt.id, keterangan: "kasbon uji X" })));
    await jalankan("kasbon B 200.000 di DPRO", () => buatKasKeluar(formulir({ akunKasId: kas.id, akunLawanId: piutangLain.id, jumlah: 200_000, karyawanId: b.id, perusahaanId: PERUSAHAAN_UTAMA, keterangan: "kasbon uji B" })));
    const dk = await db.dokumenKas.findMany({ where: { karyawanId: { in: [x.id, b.id] } } });
    pastikan(dk.length === 2 && dk.every((d) => d.statusPersetujuan === "DISETUJUI" && d.jurnalId), "kasbon tersimpan sebagai DokumenKas berjurnal walau persetujuan mati");

    // ---------- gaji Januari sampai Desember 2025 ----------
    for (let m = 1; m <= 11; m++) {
      const bulan = `2025-${String(m).padStart(2, "0")}`;
      const isian = m === 2 ? [{ karyawanId: x.id, kasbon: 500_000 }] : [{ karyawanId: x.id }];
      if (m === 2) await harusDitolak("kasbon melebihi saldo ditolak", () => buatGajiBulananBerincian(formulir({ periode: bulan, tanggal: `${bulan}-25`, akunKasId: kas.id, perusahaanId: pt.id, baris: [{ karyawanId: x.id, kasbon: 600_000 }] })), "melebihi saldo");
      await jalankan(`gaji ${bulan}`, () => buatGajiBulananBerincian(formulir({ periode: bulan, tanggal: `${bulan}-25`, akunKasId: kas.id, perusahaanId: pt.id, baris: isian })));
    }
    const jan = await db.penggajian.findFirstOrThrow({ where: { perusahaanId: pt.id, bulan: "2025-01", jenis: "GAJI_BULANAN" }, include: { baris: true } });
    const bj = jan.baris[0];
    // tanpa BPJS: bruto pajak 10.000.000 x TER A 2% = 200.000; diterima 10 jt - 200.000 = 9.800.000
    pastikan(n(bj.brutoPajak) === 10_000_000 && n(bj.pph21) === 200_000 && bj.metodePph === "TER_A" && n(bj.diterima) === 9_800_000, "Januari: bruto 10.000.000, PPh 200.000 (TER A 2%), diterima 9.800.000");
    pastikan(n(bj.bpjsKesKaryawan) === 0 && n(bj.bpjsJhtPerusahaan) === 0 && n(jan.totalBpjsKaryawan) === 0 && n(jan.totalBpjsPerusahaan) === 0, "tanpa BPJS: semua kolom BPJS 0");
    const { per: perJan } = await barisJurnal(jan.jurnalId!);
    pastikan(perJan("5-2100", "debit") === 10_000_000 && perJan("5-2500", "debit") === 0, "jurnal Januari: Dr 5-2100 10.000.000, tanpa beban BPJS");
    pastikan(perJan("2-1310", "kredit") === 200_000 && perJan("2-1460", "kredit") === 0 && perJan("1-1100", "kredit") === 9_800_000, "jurnal Januari: Cr 2-1310 200.000, tanpa Hutang BPJS, Cr Kas 9.800.000");
    const feb = await db.penggajian.findFirstOrThrow({ where: { perusahaanId: pt.id, bulan: "2025-02", jenis: "GAJI_BULANAN" }, include: { baris: true } });
    const { per: perFeb } = await barisJurnal(feb.jurnalId!);
    pastikan(n(feb.baris[0].kasbon) === 500_000 && n(feb.baris[0].diterima) === 9_300_000 && perFeb("1-1700", "kredit") === 500_000, "Februari: kasbon 500.000 dipotong ke Cr 1-1700, diterima 9.300.000");
    await harusDitolak("bulan yang sama tidak bisa diproses dua kali", () => buatGajiBulananBerincian(formulir({ periode: "2025-03", tanggal: "2025-03-25", akunKasId: kas.id, perusahaanId: pt.id, baris: [{ karyawanId: x.id }] })), "sudah diproses");
    await jalankan("gaji Desember 2025 (masa terakhir)", () => buatGajiBulananBerincian(formulir({ periode: "2025-12", tanggal: "2025-12-24", akunKasId: kas.id, perusahaanId: pt.id, baris: [{ karyawanId: x.id, bulanTerakhir: true }] })));
    const des = await db.penggajian.findFirstOrThrow({ where: { perusahaanId: pt.id, bulan: "2025-12" }, include: { baris: true } });
    // bruto setahun 120 jt - biaya jabatan 6 jt - PTKP 54 jt = PKP 60 jt -> PPh setahun 3.000.000 - 11 x 200.000 = 800.000
    pastikan(des.baris[0].metodePph === "PASAL17_TAHUNAN" && n(des.baris[0].pph21) === 800_000, "Desember: Pasal 17 setahun, PPh 800.000");

    // ---------- API integrasi lewat rute ----------
    const kunci = process.env.INTEGRASI_ABSEN_KUNCI!, rahasia = process.env.INTEGRASI_ABSEN_RAHASIA!;
    const minta = (metode: string, pathQuery: string, badan = "", ekstra: Record<string, string> = {}, waktu?: number) =>
      new Request(`http://produksia-app:3000${pathQuery}`, {
        method: metode,
        // Idempotency-Key ikut ditandatangani (kontrak 2 Des 2026)
        headers: { "Content-Type": "application/json", ...headerTanda({ kunci, rahasia, metode, pathQuery, badan, waktu, idempotencyKey: ekstra["Idempotency-Key"] ?? "" }), ...ekstra },
        body: metode === "GET" ? undefined : badan,
      });
    /** Jawaban rute wajib bertanda tangan Produksia dan terikat ke X-Tanda permintaannya. */
    const sahUntuk = async (req: Request, res: Response) =>
      jawabanSah({ header: (h) => res.headers.get(h), rahasia, status: res.status, tandaPermintaan: req.headers.get("x-tanda") ?? "", badan: await res.clone().text() });
    const ctx = <P>(p: P) => ({ params: Promise.resolve(p) });
    const pq = `/api/integrasi/v1/proyek?status=BERJALAN&diubahSejak=${encodeURIComponent(new Date(tag - 60_000).toISOString())}`;
    const q1 = minta("GET", pq);
    const r1 = await ruteProyek.GET(q1, ctx({}));
    pastikan(await sahUntuk(q1, r1), "jawaban GET /proyek bertanda tangan Produksia dan terikat ke permintaannya");
    pastikan(!(await sahUntuk(minta("GET", pq, "", {}, Math.floor(Date.now() / 1000) - 1), r1)), "jawaban yang sama tidak sah untuk permintaan lain (tidak bisa diputar ulang)");
    const daftar = (await r1.json()) as { id: string }[];
    pastikan(r1.status === 200 && daftar.some((p) => p.id === proyek.id), "GET /proyek bertanda tangan (query ter-encode) memuat proyek baru");
    const q401 = minta("GET", pq, "", {}, Math.floor(Date.now() / 1000) - 400);
    const r401 = await ruteProyek.GET(q401, ctx({}));
    pastikan(r401.status === 401 && (await sahUntuk(q401, r401)), "jawaban galat 401 juga bertanda tangan");
    pastikan((await ruteProyek.GET(minta("GET", pq, "", { "x-real-ip": "1.2.3.4" }), ctx({}))).status === 403, "permintaan ber-x-real-ip (Traefik) ditolak 403");
    pastikan((await ruteProyek.GET(minta("GET", pq, "", { "x-forwarded-server": "traefik" }), ctx({}))).status === 403, "permintaan ber-x-forwarded-server ditolak 403");
    pastikan((await ruteProyek.GET(minta("GET", pq, "", { "x-forwarded-for": "10.0.0.5", "x-forwarded-host": "produksia-app" }), ctx({}))).status === 200, "x-forwarded-for dan x-forwarded-host (diisi Next) tidak ditolak");
    pastikan((await ruteProyek.GET(minta("GET", pq, "", {}, Math.floor(Date.now() / 1000) - 301), ctx({}))).status === 401, "selisih waktu 301 detik ditolak 401");
    pastikan((await ruteProyek.GET(minta("GET", pq.replace("BERJALAN", "SELESAI")), ctx({}))).status === 200, "contoh kontrol: query lain dengan tanda tangan sendiri sah");
    const palsu = minta("GET", pq);
    pastikan((await ruteProyek.GET(new Request(palsu.url.replace("BERJALAN", "SELESAI"), { headers: palsu.headers }), ctx({}))).status === 401, "query diubah setelah ditandatangani ditolak 401");

    const idCrew = acak + 50;
    const badanCrew = JSON.stringify({ nama: "Citra Crew Baru", telepon: "081234567890", aktif: true, bank: { nama: null, rekening: "1234 5678 90", atasNama: null } });
    const pathCrew = `/api/integrasi/v1/karyawan-absen/${idCrew}`;
    pastikan((await ruteKaryawan.PUT(minta("PUT", pathCrew, badanCrew), ctx({ absenUserId: String(idCrew) }))).status === 400, "PUT tanpa Idempotency-Key ditolak 400");
    const kunciIdem = `uji-${tag}`;
    const p1 = await ruteKaryawan.PUT(minta("PUT", pathCrew, badanCrew, { "Idempotency-Key": kunciIdem }), ctx({ absenUserId: String(idCrew) }));
    const j1 = (await p1.json()) as { dibuat: boolean };
    const p2 = await ruteKaryawan.PUT(minta("PUT", pathCrew, badanCrew, { "Idempotency-Key": kunciIdem }), ctx({ absenUserId: String(idCrew) }));
    pastikan(p1.status === 200 && j1.dibuat && p2.headers.get("Idempotent-Replayed") === "true" && ((await p2.json()) as { dibuat: boolean }).dibuat, "PUT karyawan-absen membuat crew; kiriman ulang dijawab ulang (Idempotent-Replayed)");
    const p3 = await ruteKaryawan.PUT(minta("PUT", pathCrew, badanCrew.replace("Citra", "Cinta"), { "Idempotency-Key": kunciIdem }), ctx({ absenUserId: String(idCrew) }));
    pastikan(p3.status === 422, "kunci idempotensi sama untuk badan lain ditolak 422");
    // Idempotency-Key ikut ditandatangani: kunci ditukar sesudah tanda tangan dibuat ditolak 401
    const tukar = minta("PUT", pathCrew, badanCrew, { "Idempotency-Key": `${kunciIdem}-a` });
    const hTukar = new Headers(tukar.headers);
    hTukar.set("Idempotency-Key", `${kunciIdem}-b`);
    pastikan((await ruteKaryawan.PUT(new Request(tukar.url, { method: "PUT", headers: hTukar, body: badanCrew }), ctx({ absenUserId: String(idCrew) }))).status === 401, "Idempotency-Key ditukar sesudah ditandatangani ditolak 401");
    // badan lebih dari 1 MB ditolak 413 sebelum dibaca
    const besar = JSON.stringify({ nama: "x".repeat(1_100_000), telepon: null, aktif: true, bank: { rekening: null } });
    pastikan((await ruteKaryawan.PUT(minta("PUT", pathCrew, besar, { "Idempotency-Key": `${kunciIdem}-besar` }), ctx({ absenUserId: String(idCrew) }))).status === 413, "badan lebih dari 1 MB ditolak 413");
    // klaim Idempotency-Key "sedang diproses" yang macet lebih dari 5 menit diklaim ulang
    const kunciMacet = `${kunciIdem}-macet`;
    await db.kunciIdempotensi.create({ data: { kunci: kunciMacet, klien: "absen", metode: "PUT", jalur: pathCrew, hashPermintaan: "x", status: 0, dibuatPada: new Date(Date.now() - 6 * 60_000) } });
    const pMacet = await ruteKaryawan.PUT(minta("PUT", pathCrew, badanCrew, { "Idempotency-Key": kunciMacet }), ctx({ absenUserId: String(idCrew) }));
    pastikan(pMacet.status === 200, "kunci berstatus 0 yang macet lebih dari 5 menit diklaim ulang dan diproses");
    const kunciBaru = `${kunciIdem}-baru`;
    await db.kunciIdempotensi.create({ data: { kunci: kunciBaru, klien: "absen", metode: "PUT", jalur: pathCrew, hashPermintaan: sha256Hex(`PUT\n${pathCrew}\n${badanCrew}`), status: 0 } });
    pastikan((await ruteKaryawan.PUT(minta("PUT", pathCrew, badanCrew, { "Idempotency-Key": kunciBaru }), ctx({ absenUserId: String(idCrew) }))).status === 409, "kunci berstatus 0 yang baru dibuat tetap 409 (sedang diproses)");
    const crewBaru = await db.karyawan.findUniqueOrThrow({ where: { absenUserId: idCrew } });
    pastikan(crewBaru.kode === `CRW-${idCrew}` && crewBaru.jenis === "FREELANCE" && crewBaru.perusahaanId === "utama" && crewBaru.telepon === "6281234567890" && crewBaru.bankRekening === "1234567890" && crewBaru.bankAtasNama === "Citra Crew Baru", "crew baru: CRW-id, FREELANCE, utama, HP 62..., rekening tanpa spasi");
    const logBaru = await db.logRekeningKaryawan.findMany({ where: { karyawanId: crewBaru.id } });
    pastikan(crewBaru.rekeningPerluVerifikasi && logBaru.length === 1 && logBaru[0].sumber === "ABSEN" && logBaru[0].akhirLama === null && logBaru[0].akhirBaru === "7890", "rekening crew baru dari absen dicatat (akhir 7890) dan perlu verifikasi");
    await db.karyawan.update({ where: { id: crewBaru.id }, data: { bankNama: "BCA", statusPtkp: "K/1" } });
    await terapkanKaryawanAbsen(String(idCrew), { nama: "Citra Crew", telepon: null, aktif: false, bank: { nama: null, rekening: null, atasNama: null } });
    const crewNonaktif = await db.karyawan.findUniqueOrThrow({ where: { absenUserId: idCrew } });
    pastikan(crewNonaktif.status === "NONAKTIF" && crewNonaktif.nama === "Citra Crew" && crewNonaktif.bankRekening === "1234567890" && crewNonaktif.bankNama === "BCA" && crewNonaktif.statusPtkp === "K/1", "crew dinonaktifkan tidak dihapus; kolom milik Produksia (bank, PTKP) tidak tertimpa");

    // ---------- tautan acara dan rekap ----------
    pastikan((await terapkanAcaraAbsen(String(eventId), { proyekId: "tidak-ada", nama: "x", mulai: null, selesai: null })).status === 404, "PUT acara-absen ke proyek yang tidak ada: 404");
    const t1 = await terapkanAcaraAbsen(String(eventId), { proyekId: proyek.id, nama: "Gala hari H", mulai: "2026-11-20T01:00:00.000Z", selesai: "2026-11-21T14:00:00.000Z" });
    pastikan(t1.status === 200 && (await db.tautanAcaraAbsen.findUniqueOrThrow({ where: { absenEventId: eventId } })).proyekId === proyek.id, "PUT acara-absen menautkan acara ke proyek");
    const baris1 = [
      { absenUserId: a.absenUserId!, peran: "CREW", menitDibayar: 1200, menitLembur: 0, hariKapten: 0, upah: 2_500_000, alpa: 0 },
      { absenUserId: b.absenUserId!, peran: "KAPTEN", menitDibayar: 0, menitLembur: 0, hariKapten: 2, upah: 1_000_000, alpa: 0 },
      { absenUserId: y.absenUserId!, peran: "CREW", menitDibayar: 300, menitLembur: 0, hariKapten: 0, upah: 500_000, alpa: 1 },
    ];
    const pathRekap = "/api/integrasi/v1/rekap-kehadiran";
    const badanV1 = JSON.stringify({ absenEventId: eventId, versi: 1, baris: baris1 });
    const rk1 = await ruteRekap.POST(minta("POST", pathRekap, badanV1, { "Idempotency-Key": `rekap-${tag}-v1` }), ctx({}));
    pastikan(rk1.status === 201, "POST rekap-kehadiran versi 1 diterima 201");
    const baris2 = baris1.map((r) => (r.absenUserId === a.absenUserId ? { ...r, menitDibayar: 1440, upah: 3_000_000 } : r));
    const v2 = await terimaRekap({ absenEventId: eventId, versi: 2, baris: baris2 });
    pastikan(v2.status === 201 && (v2.data as { diganti: boolean }).diganti, "versi 2 menggantikan versi 1 yang belum dipakai");
    pastikan((await terimaRekap({ absenEventId: eventId, versi: 1, baris: baris1 })).status === 409, "versi lebih lama ditolak 409");
    const tolak = await db.rekapKehadiranDitolak.findFirst({ where: { absenEventId: eventId, versi: 1 } });
    pastikan(Boolean(tolak && tolak.alasan.includes("digantikan") && tolak.jumlahCrew === 3 && n(tolak.totalUpah) === 4_000_000), "penolakan 409 tercatat untuk halaman Penggajian (alasan, 3 crew, total 4.000.000)");
    pastikan((await terimaRekap({ absenEventId: eventId, versi: 2, baris: baris2 })).status === 200, "versi sama dengan isi sama diterima ulang 200");
    pastikan((await terimaRekap({ absenEventId: eventId, versi: 2, baris: baris1 })).status === 409, "versi sama dengan isi berbeda ditolak 409");

    // ---------- Honor Event (dibukukan di DPRO) ----------
    aturPersetujuan(true);
    const isianHonor = [{ karyawanId: a.id, hari: 2 }, { karyawanId: b.id, hari: 2, kasbon: 100_000 }, { karyawanId: y.id, hari: 1 }];
    await harusDitolak("Honor Event dengan lingkup perusahaan lain ditolak", () => buatHonorEvent(formulir({ proyekId: proyek.id, tanggal: "2026-11-21", akunKasId: kas.id, baris: isianHonor })), "dibukukan di DPRO");
    process.env.UJI_PERUSAHAAN = PERUSAHAAN_UTAMA; // honor dan gaji crew DPRO
    await harusDitolak("tanggal Honor Event di luar bulan selesainya acara ditolak (T2 no. 6)", () => buatHonorEvent(formulir({ proyekId: proyek.id, tanggal: "2026-12-01", akunKasId: kas.id, baris: isianHonor })), "bulan selesainya acara");
    await sebagai("superadmin", () => jalankan("buat Honor Event (draf)", () => buatHonorEvent(formulir({ proyekId: proyek.id, tanggal: "2026-11-21", akunKasId: kas.id, baris: isianHonor }))));
    const draf = await db.penggajian.findFirstOrThrow({ where: { proyekId: proyek.id, jenis: "HONOR_EVENT", batalKe: 0 } });
    pastikan(draf.statusPersetujuan === "DRAFT" && draf.honorKe === 1 && !draf.jurnalId, "Honor Event draf tanpa jurnal, honorKe 1");
    pastikan(draf.perusahaanId === PERUSAHAAN_UTAMA && draf.proyekId === proyek.id, "Honor Event proyek perusahaan uji tercatat di DPRO, proyek disimpan sebagai rujukan");
    const v3 = await terimaRekap({ absenEventId: eventId, versi: 3, baris: baris2 });
    pastikan(v3.status === 201 && !(await db.penggajian.findUnique({ where: { id: draf.id } })), "versi 3 saat honor masih DRAFT: draf dihapus, rekap diganti");
    await sebagai("superadmin", () => jalankan("buat ulang Honor Event dari versi 3", () => buatHonorEvent(formulir({ proyekId: proyek.id, tanggal: "2026-11-21", akunKasId: kas.id, baris: isianHonor }))));
    const he = await db.penggajian.findFirstOrThrow({ where: { proyekId: proyek.id, jenis: "HONOR_EVENT", batalKe: 0 }, include: { baris: { include: { karyawan: true } } } });
    const ba = he.baris.find((r) => r.karyawanId === a.id)!, bb = he.baris.find((r) => r.karyawanId === b.id)!, bx = he.baris.find((r) => r.karyawanId === y.id)!;
    // A ber-NPWP 3 jt / 2 hari = 1,5 jt sehari: TER harian 0,5% = 15.000. B tanpa NPWP 1 jt / 2 hari: 0,5% x 120% = 6.000.
    pastikan(n(ba.pph21) === 15_000 && ba.metodePph === "TER_HARIAN" && n(ba.diterima) === 2_985_000, "honor A 3.000.000: PPh 15.000 (TER harian 0,5%), diterima 2.985.000");
    pastikan(n(bb.pph21) === 6_000 && n(bb.kasbon) === 100_000 && n(bb.diterima) === 894_000, "honor B 1.000.000 tanpa NPWP: PPh 6.000 (120%), kasbon 100.000, diterima 894.000");
    pastikan(n(bx.pph21) === 0 && bx.metodePph === "LEWAT_GAJI" && bx.jenisKaryawan === "INHOUSE", "honor Y inhouse: PPh 0 di honor, dipajaki lewat gaji");
    pastikan(n(he.totalDibayar) === 3_879_000, "dibayar lewat kas = crew lepas saja 2.985.000 + 894.000");
    await sebagai("superadmin", () => jalankan("ajukan Honor Event", () => ajukanDokumen("penggajian", he.id)));
    pastikan((await terimaRekap({ absenEventId: eventId, versi: 4, baris: baris2 })).status === 409, "versi 4 saat honor MENUNGGU ditolak 409");
    await sebagai("owner", () => jalankan("Owner menyetujui Honor Event", () => setujuiDokumen("penggajian", he.id)));
    const heSetuju = await db.penggajian.findUniqueOrThrow({ where: { id: he.id } });
    const { j: jHonor, per: perHonor } = await barisJurnal(heSetuju.jurnalId!);
    pastikan(jHonor.perusahaanId === PERUSAHAAN_UTAMA && jHonor.proyekId === null && jHonor.tanggal.toISOString().slice(0, 7) === "2026-11", "jurnal honor milik DPRO, tanpa dimensi proyek perusahaan lain, bertanggal bulan event");
    pastikan(perHonor("5-1200", "debit") === 4_500_000 && perHonor("2-1310", "kredit") === 21_000 && perHonor("1-1700", "kredit") === 100_000 && perHonor("2-1450", "kredit") === 4_379_000, "jurnal honor: Dr 5-1200 4.500.000 / Cr 2-1310 21.000 / Cr 1-1700 100.000 / Cr 2-1450 4.379.000");
    pastikan((await terimaRekap({ absenEventId: eventId, versi: 4, baris: baris2 })).status === 409, "versi 4 setelah honor DISETUJUI ditolak 409");
    pastikan((await terapkanAcaraAbsen(String(eventId), { proyekId: null, nama: "Gala hari H", mulai: null, selesai: null })).status === 409, "melepas tautan acara yang rekapnya dipakai honor ditolak 409");

    aturPersetujuan(false);
    // ---------- rekening berubah memblokir pelunasan sampai diverifikasi (T2 no. 4) ----------
    await db.karyawan.update({ where: { id: a.id }, data: { bankRekening: "1111222233", bankAtasNama: "Andi Crew" } });
    pastikan((await terapkanKaryawanAbsen(String(a.absenUserId), { nama: "Andi Crew", telepon: null, aktif: true, bank: { nama: "BNI", rekening: "9999 8888 7777", atasNama: null } })).status === 200, "absen mengirim rekening baru untuk A");
    const aUbah = await db.karyawan.findUniqueOrThrow({ where: { id: a.id }, include: { logRekening: true } });
    pastikan(aUbah.rekeningPerluVerifikasi && aUbah.logRekening.some((l) => l.sumber === "ABSEN" && l.akhirLama === "2233" && l.akhirBaru === "7777" && l.penggunaNama === "dproabsent"), "perubahan rekening A dari absen dicatat (2233 menjadi 7777) dan menunggu verifikasi");
    await harusDitolak("pelunasan ditolak selama rekening A belum diverifikasi", () => lunasiHonorEvent(formulir({ id: he.id, akunKasId: kas.id, tanggal: "2026-11-24" })), "belum diverifikasi");
    const superadmin = await db.pengguna.findFirstOrThrow({ where: { namaPengguna: "superadmin" } });
    await db.karyawan.update({ where: { id: a.id }, data: { rekeningDiubahOlehId: superadmin.id } }); // seolah superadmin yang mengubah lewat formulir
    await sebagai("superadmin", () => harusDitolak("pengubah rekening tidak boleh memverifikasi sendiri", () => verifikasiRekening(formulir({ karyawanId: a.id })), "Pemisahan tugas"));
    await sebagai("owner", () => jalankan("SDM lain memverifikasi rekening A", () => verifikasiRekening(formulir({ karyawanId: a.id }))));
    const aSah = await db.karyawan.findUniqueOrThrow({ where: { id: a.id }, include: { logRekening: true } });
    pastikan(!aSah.rekeningPerluVerifikasi && aSah.rekeningDiverifikasiPada !== null && aSah.logRekening.some((l) => l.sumber === "VERIFIKASI"), "rekening A terverifikasi dan tercatat di log");
    await jalankan("lunasi honor crew lepas lewat kas", () => lunasiHonorEvent(formulir({ id: he.id, akunKasId: kas.id, tanggal: "2026-11-24" })));
    const heLunas = await db.penggajian.findUniqueOrThrow({ where: { id: he.id } });
    const { j: jLunas, per: perLunas } = await barisJurnal(heLunas.jurnalPelunasanId!);
    pastikan(perLunas("2-1450", "debit") === 3_879_000 && perLunas("1-1100", "kredit") === 3_879_000 && jLunas.perusahaanId === PERUSAHAAN_UTAMA && jLunas.proyekId === null, "pelunasan DPRO: Dr 2-1450 3.879.000 / Cr Kas 3.879.000, tanpa proyek perusahaan lain");
    await harusDitolak("pelunasan kedua ditolak", () => lunasiHonorEvent(formulir({ id: he.id, akunKasId: kas.id, tanggal: "2026-11-24" })), "sudah dilunasi");

    // ---------- honor inhouse dilunasi gaji bulan event (DPRO) ----------
    const ajukanY = formulir({ karyawanId: y.id, berlakuMulai: "2026-01", gajiPokok: 10_000_000, hariKerja: 22, alasan: "Gaji awal uji Y" });
    await sebagai("superadmin", () => jalankan("ajukan komponen gaji Y", () => ajukanKomponenGaji(ajukanY)));
    const vY = await db.komponenGaji.findFirstOrThrow({ where: { karyawanId: y.id } });
    await sebagai("owner", () => jalankan("Owner menyetujui komponen gaji Y", () => putuskanKomponenGaji(formulir({ id: vY.id, keputusan: "setujui" }))));
    // Alpa gaji bulanan tidak diambil dari rekap event (rekap X memuat alpa 1 sesi), hanya dari isian SDM (temuan T2 no. 1)
    const bawaanNov = await siapkanGajiBulanan(db, PERUSAHAAN_UTAMA, "2026-11", [{ karyawanId: y.id }]);
    pastikan(bawaanNov.baris.find((r) => r.karyawan.id === y.id)?.hasil.alpa === 0, "bawaan gaji November: alpa 0 walau rekap event Y memuat alpa 1 sesi");
    await harusDitolak("alpa tanpa alasan ditolak", () => buatGajiBulananBerincian(formulir({ periode: "2026-11", tanggal: "2026-11-25", akunKasId: kas.id, perusahaanId: PERUSAHAAN_UTAMA, baris: [{ karyawanId: y.id, alpa: 1 }] })), "alasan alpa");
    await jalankan("gaji November 2026 Y (dengan upah event, alpa 1 hari kantor dari SDM)", () =>
      buatGajiBulananBerincian(formulir({ periode: "2026-11", tanggal: "2026-11-25", akunKasId: kas.id, perusahaanId: PERUSAHAAN_UTAMA, baris: [{ karyawanId: y.id, alpa: 1, catatanAlpa: "Tidak masuk kantor 12 Nov tanpa kabar" }] })),
    );
    const nov = await db.penggajian.findFirstOrThrow({ where: { perusahaanId: PERUSAHAAN_UTAMA, bulan: "2026-11", jenis: "GAJI_BULANAN", batalKe: 0, baris: { some: { karyawanId: y.id } } }, include: { baris: true } });
    // alpa 1 hari dari SDM -> potongan 10 jt / 22 = 454.545; bruto 10 jt - 454.545 + upah 500.000 = 10.045.455
    const bn = nov.baris[0];
    pastikan(n(bn.upahEvent) === 500_000 && bn.alpa === 1 && n(bn.potonganAbsen) === 454_545 && bn.catatanAlpa === "Tidak masuk kantor 12 Nov tanpa kabar", "November: upah event 500.000, alpa 1 hari dari SDM beralasan (potongan 454.545)");
    const logNov = await db.logAktivitas.findFirst({ where: { jenis: "Penggajian", nomor: nov.nomor, aksi: "BUAT" }, orderBy: { waktu: "desc" } });
    pastikan(Boolean(logNov?.keterangan?.includes("alpa") && logNov.keterangan.includes("12 Nov tanpa kabar")), "alpa dan alasannya tercatat di log aktivitas");
    pastikan(n(bn.brutoPajak) === 10_045_455 && n(bn.pph21) === 200_909, "November: bruto 10.045.455 x TER A 2% = 200.909");
    const { per: perNov } = await barisJurnal(nov.jurnalId!);
    pastikan(perNov("2-1450", "debit") === 500_000 && perNov("5-2100", "debit") === 9_545_455, "jurnal November: Dr 2-1450 500.000 (honor inhouse), Dr 5-2100 9.545.455 (pokok - potongan absen)");
    pastikan((await db.barisPenggajian.findUniqueOrThrow({ where: { id: bx.id } })).lunasLewatGajiId === nov.id, "baris honor Y ditandai lunas lewat gaji November DPRO");

    const sub = await periksaSubledgerGaji(db, pt.id);
    pastikan(sub.every((s) => s.sinkron), `subledger perusahaan uji cocok: ${sub.map((s) => `${s.kode} ${s.bukuBesar.toFixed(0)}`).join(", ")}`);
    pastikan(n(sub.find((s) => s.kunci === "pph21")!.bukuBesar) === 200_000 * 11 + 800_000, "saldo Hutang PPh 21 perusahaan uji = 11 x 200.000 + 800.000 (honor tidak ikut)");
    pastikan(!sub.some((s) => s.kunci === "bpjs"), "Integritas tidak lagi memeriksa Hutang BPJS");
    const subDpro = await periksaSubledgerGaji(db, PERUSAHAAN_UTAMA);
    pastikan(subDpro.every((s) => s.sinkron), `subledger DPRO cocok: ${subDpro.map((s) => `${s.kode} ${s.bukuBesar.toFixed(0)}/${s.dokumen.toFixed(0)}`).join(", ")}`);

    // ---------- pembatalan berantai ----------
    await harusDitolak("batal honor yang sudah dibayar lewat gaji ditolak", () => hapusDokumen("penggajian", he.id), "batalkan gaji itu dulu");
    await jalankan("batalkan gaji November", () => hapusDokumen("penggajian", nov.id));
    pastikan((await db.barisPenggajian.findUniqueOrThrow({ where: { id: bx.id } })).lunasLewatGajiId === null, "pembatalan gaji melepas honor inhouse");
    await harusDitolak("batal Honor Event yang sudah dilunasi ditolak (T2 no. 3)", () => hapusDokumen("penggajian", he.id), "sudah dilunasi");
    pastikan((await terapkanAcaraAbsen(String(eventId), { proyekId: null, nama: "Gala hari H", mulai: null, selesai: null })).status === 409, "tautan acara honor yang sudah dilunasi tetap tidak bisa dilepas");

    // ---------- proyek milik DPRO: jurnal bertanda proyek; honor belum dilunasi boleh dibatalkan ----------
    const eventDpro = acak + 7;
    pastikan((await terapkanAcaraAbsen(String(eventDpro), { proyekId: proyekDpro.id, nama: "Gala DPRO", mulai: "2026-11-22T01:00:00.000Z", selesai: "2026-11-22T14:00:00.000Z" })).status === 200, "acara kedua tertaut ke proyek DPRO");
    const barisDpro = [{ absenUserId: a.absenUserId!, peran: "CREW", menitDibayar: 600, menitLembur: 0, hariKapten: 0, upah: 1_000_000, alpa: 0 }];
    pastikan((await terimaRekap({ absenEventId: eventDpro, versi: 1, baris: [...barisDpro, { ...barisDpro[0], absenUserId: xPt.absenUserId! }] })).status === 201, "rekap acara kedua versi 1 (memuat crew perusahaan uji) diterima");
    const siapPt = await siapkanHonorEvent(db, proyekDpro.id);
    pastikan(siapPt.peringatan.some((p) => p.includes("bukan karyawan DPRO")), "crew yang bukan karyawan DPRO memblokir Honor Event");
    pastikan((await terimaRekap({ absenEventId: eventDpro, versi: 2, baris: barisDpro })).status === 201, "rekap acara kedua versi 2 tanpa crew perusahaan uji");
    await jalankan("Honor Event proyek DPRO", () => buatHonorEvent(formulir({ proyekId: proyekDpro.id, tanggal: "2026-11-22", akunKasId: kas.id, baris: [{ karyawanId: a.id, hari: 1 }] })));
    const he2 = await db.penggajian.findFirstOrThrow({ where: { proyekId: proyekDpro.id, jenis: "HONOR_EVENT", batalKe: 0 } });
    const { j: jHonor2 } = await barisJurnal(he2.jurnalId!);
    pastikan(jHonor2.proyekId === proyekDpro.id && jHonor2.perusahaanId === PERUSAHAAN_UTAMA, "jurnal honor proyek DPRO bertanda proyek");
    await jalankan("batalkan Honor Event yang belum dilunasi", () => hapusDokumen("penggajian", he2.id));
    const heBatal = await db.penggajian.findUniqueOrThrow({ where: { id: he2.id }, include: { rekapKehadiran: true } });
    pastikan(heBatal.dibatalkanPada !== null && heBatal.batalKe === 1 && heBatal.rekapKehadiran.length === 0, "honor dibatalkan, rekap dilepas untuk honor baru");
    pastikan((await terapkanAcaraAbsen(String(eventDpro), { proyekId: null, nama: "Gala DPRO", mulai: null, selesai: null })).status === 200, "setelah honor dibatalkan, tautan acara boleh dilepas (proyekId null)");
    const pembalikHonor = await db.jurnal.findUniqueOrThrow({ where: { id: heBatal.jurnalPembalikId! } });
    pastikan(pembalikHonor.tanggal.toISOString().slice(0, 10) === jHonor2.tanggal.toISOString().slice(0, 10), "jurnal pembalik honor bertanggal sama dengan jurnal asal (bulan event)");
    const sub2 = await periksaSubledgerGaji(db, PERUSAHAAN_UTAMA);
    pastikan(sub2.every((s) => s.sinkron), "setelah pembatalan subledger DPRO tetap cocok");
    process.env.UJI_PERUSAHAAN = pt.id;
    // ---------- Setoran PPh 21 (keputusan 4): dokumen maker-checker per masa, acuan penjaga pembatalan ----------
    const hutangPph = await db.akun.findUniqueOrThrow({ where: { kode: "2-1310" } });
    await harusDitolak("kas keluar langsung ke 2-1310 ditolak", () => buatKasKeluar(formulir({ akunKasId: kas.id, akunLawanId: hutangPph.id, jumlah: 800_000, perusahaanId: pt.id, keterangan: "setor PPh 21 uji" })), "Setoran PPh 21");
    const isiSetor = { masaPajak: "2025-12", tanggal: "2026-01-10", akunKasId: kas.id, perusahaanId: pt.id };
    await harusDitolak("setoran tanpa NTPN maupun bukti ditolak", () => buatSetoranPph21(formulir({ ...isiSetor, jumlah: 800_000 })), "NTPN atau rujukan bukti");
    await harusDitolak("NTPN bukan 16 karakter ditolak", () => buatSetoranPph21(formulir({ ...isiSetor, jumlah: 800_000, ntpn: "12345" })), "16 huruf");
    await harusDitolak("setoran melebihi PPh 21 terutang masa ditolak", () => buatSetoranPph21(formulir({ ...isiSetor, jumlah: 800_001, ntpn: "0123456789ABCDEF" })), "melebihi");
    aturPersetujuan(true);
    await sebagai("superadmin", () => jalankan("buat Setoran PPh 21 masa 2025-12 (draf)", () => buatSetoranPph21(formulir({ ...isiSetor, jumlah: 800_000, ntpn: "0123456789abcdef" }))));
    const sp = await db.setoranPph21.findFirstOrThrow({ where: { perusahaanId: pt.id, masaPajak: "2025-12" } });
    pastikan(sp.statusPersetujuan === "DRAFT" && !sp.jurnalId && sp.ntpn === "0123456789ABCDEF", "setoran draf tanpa jurnal, NTPN dirapikan huruf besar");
    await harusDitolak("setoran kedua yang melampaui sisa masa ditolak", () => buatSetoranPph21(formulir({ ...isiSetor, jumlah: 1, bukti: "BPN uji" })), "melebihi");
    await jalankan("batal gaji Desember masih boleh selama setoran belum disetujui (cek tanpa menyimpan)", async () => {
      pastikan(!(await db.setoranPph21.findFirst({ where: { perusahaanId: pt.id, masaPajak: "2025-12", statusPersetujuan: "DISETUJUI" } })), "belum ada setoran disetujui");
    });
    await sebagai("superadmin", () => jalankan("ajukan setoran", () => ajukanDokumen("setoranPph21", sp.id)));
    await sebagai("superadmin", () => harusDitolak("pengaju tidak boleh menyetujui setorannya sendiri", () => setujuiDokumen("setoranPph21", sp.id), ""));
    await sebagai("owner", () => jalankan("Owner menyetujui setoran", () => setujuiDokumen("setoranPph21", sp.id)));
    const spSetuju = await db.setoranPph21.findUniqueOrThrow({ where: { id: sp.id } });
    const { per: perSetor } = await barisJurnal(spSetuju.jurnalId!);
    pastikan(perSetor("2-1310", "debit") === 800_000 && perSetor("1-1100", "kredit") === 800_000, "jurnal setoran: Dr 2-1310 800.000 / Cr Kas 800.000");
    const subSetor = await periksaSubledgerGaji(db, pt.id);
    const pph = subSetor.find((x) => x.kunci === "pph21")!;
    pastikan(subSetor.every((x) => x.sinkron) && pph.bukuBesar.toNumber() === pph.dokumen.toNumber(), `subledger tetap cocok sesudah setoran (2-1310 ${pph.bukuBesar.toFixed(0)} = dokumen ${pph.dokumen.toFixed(0)})`);
    pastikan(subSetor.some((x) => x.kunci === "kasbon-negatif" && x.sinkron), "tidak ada karyawan bersaldo kasbon minus");
    aturPersetujuan(false);
    await harusDitolak("batal gaji Desember yang PPh 21-nya sudah disetor ditolak", () => hapusDokumen("penggajian", des.id), "sudah disetor");
    await jalankan("batalkan setoran yang sudah disetujui", () => hapusDokumen("setoranPph21", sp.id));
    const spBatal = await db.setoranPph21.findUniqueOrThrow({ where: { id: sp.id } });
    const { per: perBalik } = await barisJurnal(spBatal.jurnalPembalikId!);
    pastikan(spBatal.dibatalkanPada !== null && perBalik("2-1310", "kredit") === 800_000, "setoran dibatalkan, jurnal dibalik (Cr 2-1310 800.000)");
    await jalankan("sesudah setoran dibatalkan, gaji Desember boleh dibatalkan", () => hapusDokumen("penggajian", des.id));

    // T2 no. 9: dua transaksi yang memotong kasbon karyawan yang sama berjalan berurutan
    const jejak: string[] = [];
    const tunda = (ms: number) => new Promise((r) => setTimeout(r, ms));
    await Promise.all([
      db.$transaction(async (tx) => {
        await kunciKaryawan(tx, [b.id, a.id]);
        jejak.push("T1 kunci");
        await saldoKasbon(tx, [b.id]);
        await tunda(400);
        jejak.push("T1 selesai");
      }),
      (async () => {
        await tunda(100);
        await db.$transaction(async (tx) => {
          await kunciKaryawan(tx, [a.id, b.id]);
          jejak.push("T2 kunci");
        });
      })(),
    ]);
    pastikan(jejak.join(",") === "T1 kunci,T1 selesai,T2 kunci", `kunci karyawan membuat transaksi kasbon kedua menunggu (${jejak.join(", ")})`);

    const sinkron = await periksaSinkron(db);
    pastikan(sinkron.seimbang, "buku besar tetap seimbang");
    console.log("=== DONE, uji payroll gabungan lulus ===");
  } finally {
    aturPersetujuan(false);
    await bersihkanDpro();
    await bersihkan(pt.id);
  }
}

/** Hapus semua data perusahaan uji (dipanggil di akhir, dan di awal untuk sisa run yang gagal di tengah). */
async function bersihkan(perusahaanId: string) {
  const karyawan = await db.karyawan.findMany({ where: { perusahaanId }, select: { id: true, absenUserId: true } });
  const proyek = await db.proyek.findMany({ where: { perusahaanId }, select: { id: true } });
  const tautan = await db.tautanAcaraAbsen.findMany({ where: { OR: [{ proyekId: { in: proyek.map((p) => p.id) } }, { absenEventId: { in: karyawan.map((k) => k.absenUserId ?? -1) } }] }, select: { absenEventId: true } });
  const gaji = await db.penggajian.findMany({ where: { perusahaanId }, select: { id: true } });
  await db.rekapKehadiranMasuk.deleteMany({ where: { absenEventId: { in: [...tautan.map((t) => t.absenEventId), ...karyawan.map((k) => k.absenUserId ?? -1)] } } });
  await db.rekapKehadiranDitolak.deleteMany({ where: { absenEventId: { in: [...tautan.map((t) => t.absenEventId), ...karyawan.map((k) => k.absenUserId ?? -1)] } } });
  await db.barisPenggajian.updateMany({ where: { penggajianId: { in: gaji.map((g) => g.id) } }, data: { lunasLewatGajiId: null } });
  await db.barisPenggajian.deleteMany({ where: { penggajianId: { in: gaji.map((g) => g.id) } } });
  await db.penggajian.deleteMany({ where: { perusahaanId } });
  const setoran = await db.setoranPph21.findMany({ where: { perusahaanId }, select: { id: true } });
  await db.setoranPph21.deleteMany({ where: { id: { in: setoran.map((x) => x.id) } } });
  await db.dokumenKas.deleteMany({ where: { perusahaanId } });
  const jurnal = await db.jurnal.findMany({ where: { perusahaanId }, select: { id: true } });
  await db.barisJurnal.deleteMany({ where: { jurnalId: { in: jurnal.map((j) => j.id) } } });
  await db.jurnal.deleteMany({ where: { perusahaanId } });
  await db.komponenGaji.deleteMany({ where: { karyawanId: { in: karyawan.map((k) => k.id) } } });
  await db.tautanAcaraAbsen.deleteMany({ where: { absenEventId: { in: tautan.map((t) => t.absenEventId) } } });
  // crew yang dibuat lewat PUT karyawan-absen (perusahaan utama) memakai absenUserId acak + 50
  await db.karyawan.deleteMany({ where: { OR: [{ perusahaanId }, { absenUserId: { in: karyawan.map((k) => (k.absenUserId ?? -100) + 50) } }] } });
  await db.proyek.deleteMany({ where: { perusahaanId } });
  await db.perusahaan.delete({ where: { id: perusahaanId } });
}

/**
 * Hapus data uji di sisi DPRO: crew berkode PGJD-*, proyek PGJD-P-*, honor dan gaji yang memuat crew itu, kasbon,
 * jurnal, rekap, dan tautan acaranya. Dipanggil di awal (sisa run gagal) dan di akhir.
 */
async function bersihkanDpro() {
  const crew = await db.karyawan.findMany({ where: { kode: { startsWith: "PGJD-" } }, select: { id: true, absenUserId: true } });
  const proyek = await db.proyek.findMany({ where: { kode: { startsWith: "PGJD-P-" } }, select: { id: true } });
  const crewId = crew.map((k) => k.id);
  const gaji = await db.penggajian.findMany({
    where: { OR: [{ proyekId: { in: proyek.map((p) => p.id) } }, { baris: { some: { karyawanId: { in: crewId } } } }] },
    select: { id: true, jurnalId: true, jurnalPembalikId: true, jurnalPelunasanId: true },
  });
  const kasbon = await db.dokumenKas.findMany({ where: { karyawanId: { in: crewId } }, select: { id: true, jurnalId: true } });
  const jurnalId = [...gaji.flatMap((g) => [g.jurnalId, g.jurnalPembalikId, g.jurnalPelunasanId]), ...kasbon.map((k) => k.jurnalId)].filter((x): x is string => Boolean(x));
  // jurnal pembalik pelunasan dan jurnal lain yang menyebut nomor dokumen uji
  const nomor = (await db.penggajian.findMany({ where: { id: { in: gaji.map((g) => g.id) } }, select: { nomor: true } })).map((g) => g.nomor);
  const jurnalLain = nomor.length ? await db.jurnal.findMany({ where: { OR: nomor.map((n) => ({ keterangan: { contains: n } })) }, select: { id: true } }) : [];
  const semuaJurnal = [...new Set([...jurnalId, ...jurnalLain.map((j) => j.id)])];
  const tautan = await db.tautanAcaraAbsen.findMany({ where: { OR: [{ proyekId: { in: proyek.map((p) => p.id) } }, { absenEventId: { in: crew.map((k) => k.absenUserId ?? -1).flatMap((v) => [v, v + 7]) } }] }, select: { absenEventId: true } });
  const eventId = [...tautan.map((t) => t.absenEventId), ...crew.map((k) => k.absenUserId ?? -1).flatMap((v) => [v, v + 7])];
  await db.rekapKehadiranMasuk.deleteMany({ where: { OR: [{ absenEventId: { in: eventId } }, { penggajianId: { in: gaji.map((g) => g.id) } }] } });
  await db.rekapKehadiranDitolak.deleteMany({ where: { absenEventId: { in: eventId } } });
  await db.barisPenggajian.updateMany({ where: { lunasLewatGajiId: { in: gaji.map((g) => g.id) } }, data: { lunasLewatGajiId: null } });
  await db.barisPenggajian.deleteMany({ where: { penggajianId: { in: gaji.map((g) => g.id) } } });
  await db.penggajian.deleteMany({ where: { id: { in: gaji.map((g) => g.id) } } });
  await db.dokumenKas.deleteMany({ where: { id: { in: kasbon.map((k) => k.id) } } });
  await db.barisJurnal.deleteMany({ where: { jurnalId: { in: semuaJurnal } } });
  await db.jurnal.deleteMany({ where: { id: { in: semuaJurnal } } });
  await db.komponenGaji.deleteMany({ where: { karyawanId: { in: crewId } } });
  await db.tautanAcaraAbsen.deleteMany({ where: { absenEventId: { in: eventId } } });
  await db.karyawan.deleteMany({ where: { id: { in: crewId } } });
  await db.proyek.deleteMany({ where: { id: { in: proyek.map((p) => p.id) } } });
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

void D;
