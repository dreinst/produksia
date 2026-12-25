import "./jam-uji";
import "dotenv/config";
import { spawnSync } from "node:child_process";
import { db } from "@/lib/db";
import { hariIniWib } from "@/lib/waktu";
import { jawabBentuk } from "@/lib/ai/data/jawabBentuk";
import { penggunaUji } from "./ukur-leo-ai";

type R = [string, string];
type Satuan = "tahun" | "semester" | "kuartal" | "bulan" | "minggu" | "bulan_tahun_lalu";
const WAKTU: Record<string, Record<Satuan, [R, R]>> = {
  "2026-12-25": { tahun: [["2025-01-01", "2025-12-25"], ["2026-01-01", "2026-12-25"]], semester: [["2026-01-01", "2026-06-25"], ["2026-07-01", "2026-12-25"]], kuartal: [["2026-07-01", "2026-09-25"], ["2026-10-01", "2026-12-25"]], bulan: [["2026-11-01", "2026-11-25"], ["2026-12-01", "2026-12-25"]], minggu: [["2026-12-14", "2026-12-18"], ["2026-12-21", "2026-12-25"]], bulan_tahun_lalu: [["2025-12-01", "2025-12-25"], ["2026-12-01", "2026-12-25"]] },
  "2026-12-31": { tahun: [["2025-01-01", "2025-12-31"], ["2026-01-01", "2026-12-31"]], semester: [["2026-01-01", "2026-06-30"], ["2026-07-01", "2026-12-31"]], kuartal: [["2026-07-01", "2026-09-30"], ["2026-10-01", "2026-12-31"]], bulan: [["2026-11-01", "2026-11-30"], ["2026-12-01", "2026-12-31"]], minggu: [["2026-12-21", "2026-12-24"], ["2026-12-28", "2026-12-31"]], bulan_tahun_lalu: [["2025-12-01", "2025-12-31"], ["2026-12-01", "2026-12-31"]] },
  "2027-01-01": { tahun: [["2026-01-01", "2026-01-01"], ["2027-01-01", "2027-01-01"]], semester: [["2026-07-01", "2026-07-01"], ["2027-01-01", "2027-01-01"]], kuartal: [["2026-10-01", "2026-10-01"], ["2027-01-01", "2027-01-01"]], bulan: [["2026-12-01", "2026-12-01"], ["2027-01-01", "2027-01-01"]], minggu: [["2026-12-21", "2026-12-25"], ["2026-12-28", "2027-01-01"]], bulan_tahun_lalu: [["2026-01-01", "2026-01-01"], ["2027-01-01", "2027-01-01"]] },
  "2027-02-28": { tahun: [["2026-01-01", "2026-02-28"], ["2027-01-01", "2027-02-28"]], semester: [["2026-07-01", "2026-08-31"], ["2027-01-01", "2027-02-28"]], kuartal: [["2026-10-01", "2026-11-30"], ["2027-01-01", "2027-02-28"]], bulan: [["2027-01-01", "2027-01-31"], ["2027-02-01", "2027-02-28"]], minggu: [["2027-02-15", "2027-02-21"], ["2027-02-22", "2027-02-28"]], bulan_tahun_lalu: [["2026-02-01", "2026-02-28"], ["2027-02-01", "2027-02-28"]] },
  "2027-03-31": { tahun: [["2026-01-01", "2026-03-31"], ["2027-01-01", "2027-03-31"]], semester: [["2026-07-01", "2026-09-30"], ["2027-01-01", "2027-03-31"]], kuartal: [["2026-10-01", "2026-12-31"], ["2027-01-01", "2027-03-31"]], bulan: [["2027-02-01", "2027-02-28"], ["2027-03-01", "2027-03-31"]], minggu: [["2027-03-22", "2027-03-24"], ["2027-03-29", "2027-03-31"]], bulan_tahun_lalu: [["2026-03-01", "2026-03-31"], ["2027-03-01", "2027-03-31"]] },
};

const HARI = (k: string) => `((${k} at time zone 'UTC') at time zone 'Asia/Jakarta')::date`;
const BARIS = `from "BarisJurnal" b join "Jurnal" j on j.id=b."jurnalId" join "Akun" a on a.id=b."akunId" where ($1::text is null or j."perusahaanId"=$1)`;
const JENIS = (j: string, tanda: string) => `select coalesce(sum(${tanda}),0)::float8 x ${BARIS} and a.jenis::text='${j}' and j.sumber::text<>'PENUTUP' and ${HARI("j.tanggal")} between $2::date and $3::date`;
const SISA = (faktur: string, bayar: string, retur: string, muka: string) => `select coalesce(sum(s),0)::float8 x from (select f.total-${muka}-coalesce((select sum(t.jumlah+t."potonganPajak") from "${bayar}" t where t."fakturId"=f.id and t."jurnalId" is not null and ${HARI("t.tanggal")}<=$3::date),0)-coalesce((select sum(r.total) from "${retur}" r where r."fakturId"=f.id and r."statusPersetujuan"='DISETUJUI' and ${HARI("r.tanggal")}<=$3::date),0) s from "${faktur}" f where ($1::text is null or f."perusahaanId"=$1) and $2::date is not null and f."statusPersetujuan"='DISETUJUI' and ${HARI("f.tanggal")}<=$3::date) z where s>0`;
const UKURAN: Record<string, { sql: string; titik?: true }> = {
  omzet: { sql: JENIS("PENDAPATAN", "b.kredit-b.debit") },
  "biaya akrual": { sql: JENIS("BEBAN", "b.debit-b.kredit") },
  laba: { sql: `select coalesce(sum(b.kredit-b.debit),0)::float8 x ${BARIS} and not a."kasBank" and a.jenis::text<>'MODAL' and j.sumber::text<>'ASET_TETAP' and exists(select 1 from "BarisJurnal" y join "Akun" k on k.id=y."akunId" where y."jurnalId"=j.id and k."kasBank") and ${HARI("j.tanggal")} between $2::date and $3::date` },
  "saldo kas": { titik: true, sql: `select coalesce(sum(b.debit-b.kredit),0)::float8 x ${BARIS} and a."kasBank" and $2::date is not null and ${HARI("j.tanggal")}<=$3::date` },
  piutang: { titik: true, sql: SISA("FakturPenjualan", "PenerimaanPenjualan", "ReturPenjualan", `f."uangMuka"`) },
  utang: { titik: true, sql: SISA("FakturPembelian", "PembayaranPembelian", "ReturPembelian", "0") },
};
const SEBUT: [Satuan, string, string][] = [["tahun", "tahun ini", "tahun lalu"], ["semester", "semester ini", "semester lalu"], ["kuartal", "kuartal ini", "kuartal lalu"], ["bulan", "bulan ini", "bulan lalu"], ["minggu", "minggu ini", "minggu lalu"]];
const POLA = [(u: string, a: string, b: string) => `${u} ${a} dibanding ${b}`, (u: string, a: string, b: string) => `${u} ${a} vs ${b}`, (u: string, a: string, b: string) => `${u} ${a} naik berapa dari ${b}`, (u: string, a: string, b: string) => `bandingkan ${u} ${a} dan ${b}`];

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const iso = (t: number, b: number, h: number) => new Date(Date.UTC(t, b, h)).toISOString().slice(0, 10);
function bacaRentang(label: string): R | null {
  const tahun = label.match(/^tahun (\d{4})$/);
  if (tahun) return [`${tahun[1]}-01-01`, `${tahun[1]}-12-31`];
  const [a, z = a] = label.split(" sampai "), pz = z.match(/^(?:(\d+) )?([A-Z]\w+) (\d{4})$/), pa = a.match(/^(?:(\d+)(?: |$))?([A-Z]\w+)?(?: (\d{4}))?$/);
  if (!pz || !pa) return null;
  const t = Number(pz[3]), bz = BULAN.indexOf(pz[2]), ta = Number(pa[3] ?? t), ba = pa[2] ? BULAN.indexOf(pa[2]) : bz;
  return [iso(ta, ba, Number(pa[1] ?? 1)), pz[1] ? iso(t, bz, Number(pz[1])) : iso(t, bz + 1, 0)];
}
const uang = (s: string) => Number(s.replace(/[Rp .]/g, "").replace(",", ".").replace(/^-+/, "-"));

async function utama() {
  const kini = hariIniWib(), waktu = WAKTU[kini], pt = process.argv[2] ?? "utama", salah: string[] = [], hitung = { cocok: 0, kosong: 0, tolak: 0 };
  if (!waktu) throw new Error(`Tidak ada rentang acuan untuk ${kini}`);
  const penggunanya = penggunaUji("PEMILIK"), bulanKe = Number(kini.slice(5, 7)) - 1, tahun = Number(kini.slice(0, 4)), lalu = (n: number) => { const d = new Date(Date.UTC(tahun, bulanKe - n, 1)); return `${BULAN[d.getUTCMonth()].toLowerCase()} ${d.getUTCFullYear()}`; };
  const soal: [string, string, R, R][] = [];
  Object.keys(UKURAN).forEach((u, i) => {
    SEBUT.forEach(([s, a, b], j) => { for (const k of [0, 1 + ((i + j) % 3)]) soal.push([POLA[k](u, a, b), u, ...waktu[s]]); });
    soal.push([`${u} ${tahun} dibanding ${tahun - 1}`, u, ...waktu.tahun], [`${u} ${lalu(0)} dibanding ${lalu(1)}`, u, ...waktu.bulan], [`${u} ${lalu(0)} dibanding ${lalu(12)}`, u, ...waktu.bulan_tahun_lalu]);
    soal.push([`${u} ${tahun - 1} dibanding ${tahun - 2}`, u, [`${tahun - 2}-01-01`, `${tahun - 2}-12-31`], [`${tahun - 1}-01-01`, `${tahun - 1}-12-31`]]);
    if (!UKURAN[u].titik) for (const j of [0, 2, 3, 4]) soal.push([`${u} ${SEBUT[j][1]} naik atau turun`, u, ...waktu[SEBUT[j][0]]]);
  });
  const nilai = async (u: string, r: R) => (await db.$queryRawUnsafe<{ x: number }[]>(UKURAN[u].sql, pt, r[0], r[1]))[0].x;
  let n = 0;
  for (const [tanya, u, lama, baru] of soal) {
    const j = await jawabBentuk({ pengguna: async () => penggunanya, aktif: async () => pt, kunci: async () => `tanggal-sama-${n++}` } as never, tanya);
    const teks = j?.teks ?? "", [a, b] = [await nilai(u, lama), await nilai(u, baru)], dekat = (x: number, y: number) => Math.abs(x - y) < 0.006;
    const gagal = (sebab: string) => salah.push(`${tanya} | ${sebab} | SQL ${a} lalu ${b} | ${teks}`);
    const kosong = teks.match(/^Belum ada .*?\((?:.*?), (?:per )?([^()]*\d{4})\)\.(?: (?:.*?), (?:per )?([^,:]*): (-?Rp [\d.,]*\d))?/), m = teks.match(/, (?:per )?([^,:()]*\d{4})(?: \([^)]*\))?: (-?Rp [\d.,]*\d)\. (?:(?:Naik|Turun|Membaik|Memburuk) .*? dari (-?Rp [\d.,]*\d) pada ([^.]*)\.|Sama dengan ([^.]*)\.|Belum ada data ([^.]*) untuk dibandingkan)/);
    const cekWaktu = (label: string | undefined, r: R) => { const x = label === undefined ? null : bacaRentang(label.replace(/^per /, "")); return !!x && x[1] === r[1] && (!!UKURAN[u].titik || x[0] === r[0]); };
    if (kosong) {
      if (!dekat(b, 0)) gagal("ditulis kosong");
      else if (!cekWaktu(kosong[1], baru) || (kosong[2] && !cekWaktu(kosong[2], lama))) gagal("rentang");
      else if (kosong[3] ? !dekat(uang(kosong[3]), a) : !dekat(a, 0)) gagal("nilai lama");
      else hitung.kosong++;
    } else if (!m) { if (/Rp/.test(teks)) gagal("bentuk jawaban"); else { hitung.tolak++; salah.push(`${tanya} | tidak dijawab | ${teks}`); } }
    else if (!cekWaktu(m[1], baru) || !cekWaktu(m[4] ?? m[5] ?? m[6], lama)) gagal("rentang");
    else if (!dekat(uang(m[2]), b) || !dekat(m[3] ? uang(m[3]) : m[5] ? b : 0, a)) gagal("nilai");
    else hitung.cocok++;
  }
  console.log(JSON.stringify({ kini, pt, kalimat: soal.length, ...hitung }));
  if (salah.length) { console.log(`SALAH ${salah.length}`); for (const s of salah) console.log(s); process.exitCode = 1; } else console.log("Perbandingan tanggal yang sama lolos.");
  await db.$disconnect();
}
if (process.env.JAM_UJI) utama();
else
  for (const JAM_UJI of Object.keys(WAKTU)) {
    if (spawnSync("npx", ["tsx", ...process.argv.slice(1)], { env: { ...process.env, JAM_UJI }, stdio: "inherit" }).status !== 0) process.exitCode = 1;
  }
