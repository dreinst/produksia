process.env.UJI_TANPA_SESI = "1";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { db } from "../src/lib/db";
import { formulir, harusDitolak, jalankan, pastikan } from "./bantuan";
import { hariIniWib, tanggalIso } from "../src/lib/waktu";
import { bacaPeriode } from "../src/lib/laporan";
import { nomorDokumenBerikutnya } from "../src/lib/penomoran";
import { buatPrive } from "../src/lib/aksi/prive";
import { buatSetoranPph21 } from "../src/lib/aksi/setoranPph21";
import { buatAlokasiBiayaProyek } from "../src/lib/aksi/alokasiBiaya";
import { jalankanPenilaianKurs } from "../src/lib/aksi/mataUang";
import { hapusDokumen } from "../src/lib/aksi/hapusDokumen";
import HalamanPrive from "../src/app/(aplikasi)/kas-bank/prive/page";
import HalamanAsetBaru from "../src/app/(aplikasi)/aset-tetap/baru/page";
import HalamanMataUang from "../src/app/(aplikasi)/pengaturan/mata-uang/page";

const SAAT: [string, string][] = [
  ["2026-12-26T00:30:00+07:00", "2026-12-26"],
  ["2026-12-26T06:59:00+07:00", "2026-12-26"],
  ["2026-12-26T07:01:00+07:00", "2026-12-26"],
  ["2026-12-31T23:59:00+07:00", "2026-12-31"],
  ["2027-01-01T00:30:00+07:00", "2027-01-01"],
  ["2027-01-01T06:59:00+07:00", "2027-01-01"],
  ["2027-01-01T07:01:00+07:00", "2027-01-01"],
];
const PEMILIK = "Uji Tanggal WIB";
const TanggalAsli = Date;

function aturJam(saat: string | null) {
  if (!saat) {
    globalThis.Date = TanggalAsli;
    return;
  }
  const geser = new TanggalAsli(saat).getTime() - TanggalAsli.now();
  globalThis.Date = new Proxy(TanggalAsli, {
    construct: (t, a, n) => Reflect.construct(t, a.length ? a : [TanggalAsli.now() + geser], n === globalThis.Date ? t : n),
    get: (t, k) => (k === "now" ? () => TanggalAsli.now() + geser : Reflect.get(t, k)),
  });
}

function isianTanggal(simpul: unknown, hasil: string[] = []): string[] {
  if (Array.isArray(simpul)) for (const x of simpul) isianTanggal(x, hasil);
  else if (simpul && typeof simpul === "object" && "props" in simpul) {
    const { type, props } = simpul as { type: unknown; props: Record<string, unknown> };
    if (type === "input" && props.type === "date" && typeof props.defaultValue === "string") hasil.push(props.defaultValue);
    for (const x of Object.values(props)) if (x && typeof x === "object") isianTanggal(x, hasil);
  }
  return hasil;
}

const berkasSumber = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.name === "prisma-klien" ? [] : e.isDirectory() ? berkasSumber(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []));

async function main() {
  const src = join(process.cwd(), "src");
  const pola = [/new Date\(\)\.toISOString\(\)\.slice/, /new Date\(\)\.get(FullYear|Month|Date)\(\)/, /setHours\(23, 59, 59/, /Date\.now\(\) \+ 86_400_000\)/];
  const temuan = berkasSumber(src).filter((f) => pola.some((p) => p.test(readFileSync(f, "utf8"))));
  pastikan(temuan.length === 0, `tidak ada tanggal hari ini yang memakai zona server${temuan.length ? `: ${temuan.map((f) => f.slice(src.length + 1)).join(", ")}` : ""}`);

  const kas = await db.akun.findFirstOrThrow({ where: { kasBank: true, kelompok: false, OR: [{ perusahaanId: "utama" }, { perusahaanId: null }] } });
  const modal = await db.akun.findFirstOrThrow({ where: { jenis: "MODAL", kelompok: false, OR: [{ perusahaanId: "utama" }, { perusahaanId: null }] } });
  const tzAwal = process.env.TZ;
  try {
    for (const tz of ["UTC", "Asia/Jakarta"]) {
      process.env.TZ = tz;
      for (const [saat, harapan] of SAAT) {
        aturJam(saat);
        const ket = `${saat.slice(0, 16)} WIB, server ${tz}`;
        const besok = tanggalIso(new Date(Date.now() + 86_400_000));
        pastikan(hariIniWib() === harapan, `${ket}: hari ini ${harapan}`);
        const periode = bacaPeriode({});
        pastikan(periode.sampaiTeks === harapan && periode.dariTeks === `${harapan.slice(0, 4)}-01-01`, `${ket}: periode bawaan laporan sampai ${harapan}`);
        pastikan((await nomorDokumenBerikutnya(db.jurnal, "UJIWIB")) === `UJIWIB-${harapan.slice(0, 4)}-0001`, `${ket}: tahun di nomor dokumen ${harapan.slice(0, 4)}`);

        const kosong = { searchParams: Promise.resolve({}) } as never;
        for (const [nama, halaman] of [["prive", HalamanPrive], ["aset baru", HalamanAsetBaru], ["mata uang", HalamanMataUang]] as const) {
          const isian = isianTanggal(await (halaman as (p: never) => Promise<unknown>)(kosong));
          pastikan(isian.length > 0 && isian.every((x) => x === harapan), `${ket}: isian tanggal ${nama} ${harapan} (terbaca ${isian.join(", ") || "kosong"})`);
        }

        const prive = (tanggal: string) => buatPrive(formulir({ pemilikNama: PEMILIK, akunKasId: kas.id, akunPriveId: modal.id, jumlah: 1000, tanggal }));
        await jalankan(`${ket}: prive bertanggal hari ini diterima`, () => prive(harapan));
        await harusDitolak(`${ket}: prive bertanggal besok`, () => prive(besok), "masa depan");
        await harusDitolak(`${ket}: setoran PPh 21 bertanggal besok`, () => buatSetoranPph21(formulir({ masaPajak: harapan.slice(0, 7), tanggal: besok, ntpn: "ABCD1234EFGH5678", jumlah: 1000, akunKasId: kas.id })), "masa depan");
        await harusDitolak(`${ket}: alokasi biaya bertanggal besok`, () => buatAlokasiBiayaProyek(formulir({ tanggal: besok })), "masa depan");
        await harusDitolak(`${ket}: penilaian kurs bertanggal besok`, () => jalankanPenilaianKurs(formulir({ tanggal: besok })), "masa depan");
      }
    }
  } finally {
    aturJam(null);
    if (tzAwal === undefined) delete process.env.TZ;
    else process.env.TZ = tzAwal;
    for (const p of await db.prive.findMany({ where: { pemilikNama: PEMILIK } })) await jalankan(`hapus ${p.nomor}`, () => hapusDokumen("prive", p.id));
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
