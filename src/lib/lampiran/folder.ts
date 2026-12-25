import type { PeranPengguna } from "@/prisma-klien/client";
import { PERAN_DAPAT_DIATUR } from "@/lib/hakAkses";
import { teks } from "@/lib/lampiran/akses";

export function rapikanPeranBoleh(nilai: readonly unknown[]): PeranPengguna[] {
  const terpilih = new Set<PeranPengguna>();
  for (const v of nilai) {
    const x = teks(v);
    if (!x || x === "SUPERADMIN" || x === "PEMILIK") continue;
    if (!(PERAN_DAPAT_DIATUR as readonly string[]).includes(x)) throw new Error(`Peran tidak dikenal: ${x}`);
    terpilih.add(x as PeranPengguna);
  }
  return PERAN_DAPAT_DIATUR.filter((p) => terpilih.has(p));
}

export const PANJANG_NAMA_FOLDER = 40;
const PANJANG_KODE_FOLDER = 30;

export function kodeFolderDariNama(nama: string): string {
  let kode = nama.toUpperCase().replace(/[^A-Z0-9]/g, "_").replace(/_+/g, "_").replace(/^_+|_+$/g, "").slice(0, PANJANG_KODE_FOLDER).replace(/_+$/g, "");
  if (!/^[A-Z]/.test(kode) || kode.length < 2) kode = `F_${kode}`.slice(0, PANJANG_KODE_FOLDER).replace(/_+$/g, "");
  return kode.length < 2 ? "F_" : kode;
}

export function kodeFolderUnik(dasar: string, terpakai: ReadonlySet<string>): string {
  if (!terpakai.has(dasar)) return dasar;
  for (let n = 2; ; n++) {
    const akhir = `_${n}`;
    const calon = `${dasar.slice(0, PANJANG_KODE_FOLDER - akhir.length).replace(/_+$/g, "")}${akhir}`;
    if (!terpakai.has(calon)) return calon;
  }
}

export function bacaNamaFolder(nilai: unknown): string {
  const nama = teks(nilai).replace(/\s+/g, " ");
  if (!nama) throw new Error("Nama folder wajib diisi");
  if (nama.length > PANJANG_NAMA_FOLDER) throw new Error(`Nama folder paling panjang ${PANJANG_NAMA_FOLDER} karakter`);
  return nama;
}
