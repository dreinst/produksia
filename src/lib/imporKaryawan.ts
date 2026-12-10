import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import { DAFTAR_JENIS_KARYAWAN, DAFTAR_PTKP, rapikanNik, rapikanNpwp, rapikanPtkp, rapikanRekening, rapikanTelepon } from "@/lib/karyawan";
import { tanggalDariSerialExcel, type Lembar } from "@/lib/lembarKerja";
import { PERUSAHAAN_UTAMA } from "@/lib/perusahaan";
import { uang, type Desimal } from "@/lib/uang";
import { catatPerubahanRekening } from "@/lib/rekening";

/*
 * Impor karyawan dari CSV atau XLSX (brief integrasi, keputusan 6: staf tetap kantor tidak punya sumber data lain).
 * Alurnya pratinjau dulu (galat per baris), lalu simpan sekaligus dalam satu transaksi; bila ada satu baris bergalat,
 * tidak ada yang disimpan. Kode yang sudah ada diperbarui, kode baru dibuat. Karyawan yang tertaut ke dproabsent
 * (absenUserId) tidak boleh diubah lewat impor karena nama, HP, dan rekeningnya milik dproabsent.
 *
 * Gaji (keputusan user sesudah tahap 2 no. 2): impor hanya boleh mengisi gaji AWAL karyawan baru, dan itu dicatat
 * sebagai versi Komponen Gaji pertama yang menunggu persetujuan Owner (kolom Karyawan.gajiPokok baru terisi setelah
 * disetujui). Gaji karyawan lama yang berbeda dari berkas ditolak; ubah lewat halaman Komponen Gaji.
 */

type Klien = PrismaClient | Prisma.TransactionClient;

export const KOLOM_IMPOR = [
  { kunci: "kode", label: "Kode", wajib: true, contoh: "KRY-001" },
  { kunci: "nama", label: "Nama", wajib: true, contoh: "Budi Santoso" },
  { kunci: "jenis", label: "Jenis", wajib: false, contoh: "INHOUSE" },
  { kunci: "perusahaan", label: "Perusahaan", wajib: false, contoh: "DPRO" },
  { kunci: "jabatan", label: "Jabatan", wajib: false, contoh: "Staf Keuangan" },
  { kunci: "departemen", label: "Departemen", wajib: false, contoh: "" },
  { kunci: "tanggalBergabung", label: "Tanggal bergabung", wajib: false, contoh: "2024-01-15" },
  { kunci: "status", label: "Status", wajib: false, contoh: "AKTIF" },
  { kunci: "telepon", label: "Nomor HP", wajib: false, contoh: "081234567890" },
  { kunci: "nik", label: "NIK", wajib: false, contoh: "3573010101900001" },
  { kunci: "npwp", label: "NPWP", wajib: false, contoh: "" },
  { kunci: "statusPtkp", label: "Status PTKP", wajib: false, contoh: "K/1" },
  { kunci: "bankNama", label: "Bank", wajib: false, contoh: "BCA" },
  { kunci: "bankRekening", label: "Nomor rekening", wajib: false, contoh: "1234567890" },
  { kunci: "bankAtasNama", label: "Rekening atas nama", wajib: false, contoh: "Budi Santoso" },
  { kunci: "gajiPokok", label: "Gaji pokok", wajib: false, contoh: "5000000" },
  { kunci: "tunjangan", label: "Tunjangan", wajib: false, contoh: "500000" },
] as const;
type KunciKolom = (typeof KOLOM_IMPOR)[number]["kunci"];

export const BATAS_BARIS_IMPOR = 1000;

/** Lembar templat: kepala kolom, satu baris contoh, dan baris petunjuk nilai. */
export function lembarTemplat(): Lembar {
  return [
    KOLOM_IMPOR.map((k) => k.label),
    KOLOM_IMPOR.map((k) => k.contoh),
  ];
}

export const PETUNJUK_IMPOR = [
  "Kode dan Nama wajib. Kode yang sudah ada diperbarui hanya pada kolom yang ada di berkas dan selnya terisi; sel kosong tidak menghapus data lama. Kode baru dibuat.",
  `Jenis: ${DAFTAR_JENIS_KARYAWAN.join(" atau ")} (kosong = INHOUSE). Status: AKTIF atau NONAKTIF (kosong = AKTIF).`,
  "Perusahaan diisi kode perusahaan (mis. DPRO); kosong = D'Production.",
  "Tanggal bergabung YYYY-MM-DD atau sel tanggal Excel. Departemen harus sudah ada di data induk.",
  `Status PTKP: ${DAFTAR_PTKP.join(", ")}. NIK 16 digit, NPWP 15 atau 16 digit, nomor HP boleh 08..., 62..., atau +62...`,
];

export type DataBarisImpor = {
  kode: string;
  nama: string;
  jenis: "INHOUSE" | "FREELANCE";
  perusahaanId: string;
  jabatan: string | null;
  departemenId: string | null;
  tanggalBergabung: Date | null;
  status: "AKTIF" | "NONAKTIF";
  telepon: string | null;
  nik: string | null;
  npwp: string | null;
  statusPtkp: string | null;
  bankNama: string | null;
  bankRekening: string | null;
  bankAtasNama: string | null;
  gajiPokok: Desimal;
  tunjangan: Desimal;
};

export type HasilPeriksaImpor = { galatBerkas: string | null; peringatan?: string | null; baris: HasilBarisImpor[] };
/** Kode baru: semua kolom (kosong = bawaan). Kode lama: hanya kolom yang ada di berkas dan selnya terisi. */
export type HasilBarisImpor = { nomor: number; kode: string; nama: string; aksi: "BARU" | "UBAH"; galat: string[]; data: (Pick<DataBarisImpor, "kode" | "nama"> & Partial<DataBarisImpor>) | null };

const normalKepala = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const PETA_KEPALA = new Map<string, KunciKolom>(KOLOM_IMPOR.flatMap((k) => [[normalKepala(k.kunci), k.kunci] as const, [normalKepala(k.label), k.kunci] as const]));

/**
 * Memeriksa semua baris lembar (baris pertama = kepala kolom, urutan bebas, nama kolom templat atau kunci). Tidak
 * menulis apa pun. `bolehPerusahaan` menyaring perusahaan yang boleh diakses pengguna (null = semua).
 */
export async function periksaImporKaryawan(klien: Klien, lembar: Lembar, bolehPerusahaan: ReadonlySet<string> | null): Promise<HasilPeriksaImpor> {
  const [kepala, ...isi] = lembar;
  if (!kepala || kepala.every((k) => !k.trim())) return { galatBerkas: "Berkas kosong atau baris pertama bukan kepala kolom", baris: [] };
  const indeks = new Map<KunciKolom, number>();
  const tidakDikenal: string[] = [];
  kepala.forEach((k, i) => {
    if (!k.trim()) return;
    const kunci = PETA_KEPALA.get(normalKepala(k));
    if (kunci) indeks.set(kunci, i);
    else tidakDikenal.push(k.trim());
  });
  if (!indeks.has("kode") || !indeks.has("nama")) return { galatBerkas: "Kolom Kode dan Nama wajib ada di baris pertama (unduh templat untuk contohnya)", baris: [] };
  const barisData = isi.map((b, i) => ({ nomor: i + 2, sel: b })).filter((b) => b.sel.some((x) => x.trim()));
  if (barisData.length === 0) return { galatBerkas: "Tidak ada baris data di bawah kepala kolom", baris: [] };
  if (barisData.length > BATAS_BARIS_IMPOR) return { galatBerkas: `Paling banyak ${BATAS_BARIS_IMPOR} baris sekali impor`, baris: [] };

  const ambil = (sel: string[], k: KunciKolom) => (indeks.has(k) ? (sel[indeks.get(k)!] ?? "").trim() : "");
  const kodeFile = barisData.map((b) => ambil(b.sel, "kode")).filter(Boolean);
  const [perusahaan, departemen, adaKaryawan] = await Promise.all([
    klien.perusahaan.findMany({ select: { id: true, kode: true, aktif: true, nama: true } }),
    klien.departemen.findMany({ select: { id: true, nama: true } }),
    klien.karyawan.findMany({ where: { kode: { in: kodeFile } }, select: { id: true, kode: true, absenUserId: true, perusahaanId: true, gajiPokok: true, tunjangan: true } }),
  ]);
  // Perusahaan penggajian per karyawan lama: penjaga ganti pemilik sama dengan formulir data induk (temuan tinjau T1 no. 3)
  const perusahaanGaji = new Map<string, Set<string>>();
  for (const g of await klien.barisPenggajian.findMany({ where: { karyawanId: { in: adaKaryawan.map((k) => k.id) } }, distinct: ["karyawanId", "penggajianId"], select: { karyawanId: true, penggajian: { select: { perusahaanId: true } } } })) {
    perusahaanGaji.set(g.karyawanId, (perusahaanGaji.get(g.karyawanId) ?? new Set()).add(g.penggajian.perusahaanId));
  }
  const perusahaanPerKode = new Map(perusahaan.map((p) => [p.kode.toUpperCase(), p]));
  const utama = perusahaan.find((p) => p.id === PERUSAHAAN_UTAMA);
  const departemenPerNama = new Map<string, string[]>();
  for (const d of departemen) departemenPerNama.set(d.nama.trim().toLowerCase(), [...(departemenPerNama.get(d.nama.trim().toLowerCase()) ?? []), d.id]);
  const karyawanAda = new Map(adaKaryawan.map((k) => [k.kode, k]));
  const kodeTerlihat = new Map<string, number>();

  const hasil: HasilBarisImpor[] = barisData.map(({ nomor, sel }) => {
    const galat: string[] = [];
    const coba = <T,>(f: () => T): T | null => {
      try {
        return f();
      } catch (e) {
        galat.push(e instanceof Error ? e.message : String(e));
        return null;
      }
    };
    const kode = ambil(sel, "kode");
    const nama = ambil(sel, "nama");
    if (!kode) galat.push("Kode wajib diisi");
    else if (kode.length > 40) galat.push("Kode maksimal 40 karakter");
    if (!nama) galat.push("Nama wajib diisi");
    else if (nama.length > 120) galat.push("Nama maksimal 120 karakter");
    if (kode && kodeTerlihat.has(kode)) galat.push(`Kode ${kode} ganda dengan baris ${kodeTerlihat.get(kode)}`);
    else if (kode) kodeTerlihat.set(kode, nomor);
    const lama = kode ? karyawanAda.get(kode) : undefined;
    if (lama?.absenUserId != null) galat.push(`${kode} adalah crew dproabsent; ubah datanya di aplikasi absen`);

    const jenisTeks = ambil(sel, "jenis").toUpperCase() || "INHOUSE";
    if (!(DAFTAR_JENIS_KARYAWAN as readonly string[]).includes(jenisTeks)) galat.push(`Jenis "${jenisTeks}" harus INHOUSE atau FREELANCE`);
    const statusTeks = ambil(sel, "status").toUpperCase() || "AKTIF";
    if (statusTeks !== "AKTIF" && statusTeks !== "NONAKTIF") galat.push(`Status "${statusTeks}" harus AKTIF atau NONAKTIF`);

    const kodePt = ambil(sel, "perusahaan").toUpperCase();
    // kode lama tanpa isian perusahaan: pemilik tetap
    const ptLama = lama ? perusahaan.find((p) => p.id === lama.perusahaanId) : undefined;
    const pt = kodePt ? perusahaanPerKode.get(kodePt) : (ptLama ?? utama);
    if (lama && bolehPerusahaan && !bolehPerusahaan.has(lama.perusahaanId)) galat.push(`${kode} milik perusahaan yang tidak bisa Anda akses`);
    if (!pt) galat.push(`Perusahaan "${kodePt}" tidak ditemukan`);
    else if (!pt.aktif && pt.id !== lama?.perusahaanId) galat.push(`Perusahaan ${pt.nama} sudah diarsipkan`);
    else if (bolehPerusahaan && !bolehPerusahaan.has(pt.id)) galat.push(`Anda tidak punya akses ke perusahaan ${pt.nama}`);
    if (lama && pt && pt.id !== lama.perusahaanId) {
      const lain = [...(perusahaanGaji.get(lama.id) ?? [])].filter((x) => x !== pt.id);
      if (lain.length) galat.push(`${kode} sudah masuk penggajian ${lain.map((x) => perusahaan.find((p) => p.id === x)?.kode ?? x).join(", ")}; tidak bisa dipindah ke ${pt.nama}`);
    }

    const namaDept = ambil(sel, "departemen");
    let departemenId: string | null = null;
    if (namaDept) {
      const cocok = departemenPerNama.get(namaDept.toLowerCase()) ?? [];
      if (cocok.length === 1) departemenId = cocok[0];
      else galat.push(cocok.length ? `Departemen "${namaDept}" ganda di data induk` : `Departemen "${namaDept}" belum ada di data induk`);
    }

    const tglTeks = ambil(sel, "tanggalBergabung");
    let tanggalBergabung: Date | null = null;
    if (tglTeks) {
      const iso = /^\d{4}-\d{2}-\d{2}$/.test(tglTeks) ? tglTeks : tanggalDariSerialExcel(tglTeks);
      const t = iso ? new Date(`${iso}T00:00:00`) : null;
      if (!t || Number.isNaN(t.getTime()) || t.toISOString().slice(0, 4) < "1950") galat.push(`Tanggal bergabung "${tglTeks}" harus YYYY-MM-DD`);
      else tanggalBergabung = t;
    }

    const angka = (k: "gajiPokok" | "tunjangan", label: string): Desimal => {
      const t = ambil(sel, k).replace(/[\s.](?=\d{3}(\D|$))/g, "").replace(",", ".");
      if (!t) return uang(0);
      if (!/^\d+(\.\d{1,2})?$/.test(t)) {
        galat.push(`${label} "${ambil(sel, k)}" harus angka tanpa minus`);
        return uang(0);
      }
      return uang(t);
    };
    const gajiPokok = angka("gajiPokok", "Gaji pokok");
    const tunjangan = angka("tunjangan", "Tunjangan");
    if (lama && ((ambil(sel, "gajiPokok") && !gajiPokok.eq(lama.gajiPokok)) || (ambil(sel, "tunjangan") && !tunjangan.eq(lama.tunjangan)))) {
      galat.push(`Gaji ${kode} tidak bisa diubah lewat impor; ajukan lewat Komponen Gaji (perlu persetujuan Owner)`);
    }

    const data: DataBarisImpor = {
      kode,
      nama,
      jenis: jenisTeks as DataBarisImpor["jenis"],
      perusahaanId: pt?.id ?? PERUSAHAAN_UTAMA,
      jabatan: ambil(sel, "jabatan") || null,
      departemenId,
      tanggalBergabung,
      status: statusTeks as DataBarisImpor["status"],
      telepon: coba(() => rapikanTelepon(ambil(sel, "telepon"))),
      nik: coba(() => rapikanNik(ambil(sel, "nik"))),
      npwp: coba(() => rapikanNpwp(ambil(sel, "npwp"))),
      statusPtkp: coba(() => rapikanPtkp(ambil(sel, "statusPtkp"))),
      bankNama: ambil(sel, "bankNama") || null,
      bankRekening: coba(() => rapikanRekening(ambil(sel, "bankRekening"))),
      bankAtasNama: ambil(sel, "bankAtasNama") || null,
      gajiPokok,
      tunjangan,
    };
    // Kode lama: kolom yang tidak ada di berkas atau selnya kosong tidak menimpa data lama (temuan tinjau T1 no. 2)
    const KOLOM_KE_DATA: Record<string, (keyof DataBarisImpor)[]> = { perusahaan: ["perusahaanId"], departemen: ["departemenId"] };
    const isi = lama
      ? (Object.fromEntries(
          Object.entries(data).filter(([k]) => {
            if (k === "kode" || k === "nama") return true;
            if (k === "gajiPokok" || k === "tunjangan") return false; // gaji karyawan lama hanya lewat Komponen Gaji
            const kolom = Object.entries(KOLOM_KE_DATA).find(([, d]) => d.includes(k as keyof DataBarisImpor))?.[0] ?? k;
            return indeks.has(kolom as KunciKolom) && ambil(sel, kolom as KunciKolom) !== "";
          }),
        ) as HasilBarisImpor["data"])
      : data;
    return { nomor, kode, nama, aksi: lama ? "UBAH" : "BARU", galat, data: galat.length ? null : isi };
  });
  return { galatBerkas: null, peringatan: tidakDikenal.length ? `Kolom tidak dikenal diabaikan: ${tidakDikenal.join(", ")}` : null, baris: hasil };
}

/**
 * Menyimpan baris yang sudah lolos periksaImporKaryawan (dipanggil di dalam transaksi). Karyawan baru bergaji dibuat
 * dengan gaji 0 plus satu versi Komponen Gaji MENUNGGU ("Gaji awal dari impor"), berlaku mulai bulan bergabung (atau
 * bulan ini). Mengembalikan jumlah baru, ubah, dan versi gaji yang diajukan.
 */
export async function simpanImporKaryawan(
  tx: Prisma.TransactionClient,
  baris: HasilBarisImpor[],
  pengaju: { id: string; nama: string },
  namaBerkas = "berkas impor",
): Promise<{ baru: number; ubah: number; gajiDiajukan: number }> {
  let baru = 0, ubah = 0, gajiDiajukan = 0;
  const bulanIni = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 7);
  for (const b of baris) {
    if (!b.data) throw new Error(`Baris ${b.nomor} masih bergalat`);
    const { kode, gajiPokok, tunjangan, ...isi } = b.data;
    const lama = await tx.karyawan.findUnique({ where: { kode }, select: { id: true, absenUserId: true, perusahaanId: true, bankRekening: true, bankNama: true, bankAtasNama: true } });
    if (lama?.absenUserId != null) throw new Error(`${kode} adalah crew dproabsent; ubah datanya di aplikasi absen`);
    // perubahan rekening lewat impor dicatat dan perlu verifikasi SDM (temuan tinjau T2 no. 4)
    if (lama) {
      const tanda = await catatPerubahanRekening(tx, { karyawanId: lama.id, lama, baru: isi, sumber: "IMPOR", pengguna: pengaju });
      await tx.karyawan.update({ where: { id: lama.id }, data: { ...isi, ...tanda } });
      ubah++;
    } else {
      const k = await tx.karyawan.create({ data: { kode, ...(isi as Omit<DataBarisImpor, "kode" | "gajiPokok" | "tunjangan">), gajiPokok: 0, tunjangan: 0 } });
      const tanda = await catatPerubahanRekening(tx, { karyawanId: k.id, lama: null, baru: isi, sumber: "IMPOR", pengguna: pengaju });
      if (tanda.rekeningPerluVerifikasi) await tx.karyawan.update({ where: { id: k.id }, data: tanda });
      baru++;
      if (gajiPokok?.gt(0) || tunjangan?.gt(0)) {
        const gabung = isi.tanggalBergabung ? new Date(isi.tanggalBergabung.getTime() + 7 * 3600_000).toISOString().slice(0, 7) : null;
        await tx.komponenGaji.create({
          data: {
            karyawanId: k.id,
            berlakuMulai: gabung ?? bulanIni,
            gajiPokok: gajiPokok ?? 0,
            tunjLain: tunjangan ?? 0,
            ikutBpjsKesehatan: false,
            ikutBpjsTk: false,
            alasan: `Gaji awal dari impor ${namaBerkas}`.slice(0, 200),
            status: "MENUNGGU",
            diajukanOlehId: pengaju.id,
            diajukanOlehNama: pengaju.nama,
          },
        });
        gajiDiajukan++;
      }
    }
  }
  return { baru, ubah, gajiDiajukan };
}
