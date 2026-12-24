export const DAFTAR_PTKP = ["TK/0", "TK/1", "TK/2", "TK/3", "K/0", "K/1", "K/2", "K/3", "K/I/0", "K/I/1", "K/I/2", "K/I/3"] as const;
export const DAFTAR_JENIS_KARYAWAN = ["INHOUSE", "FREELANCE"] as const;
export type JenisKaryawanIsian = (typeof DAFTAR_JENIS_KARYAWAN)[number];

export function rapikanTelepon(teks: string | null | undefined): string | null {
  const s = (teks ?? "").trim();
  if (!s) return null;
  let d = s.replace(/[\s().-]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (!/^\d+$/.test(d)) throw new Error(`Nomor HP "${s}" hanya boleh angka, spasi, tanda hubung, atau awalan +`);
  if (d.startsWith("0")) d = `62${d.slice(1)}`;
  else if (d.startsWith("8")) d = `62${d}`;
  if (!d.startsWith("62") || d.length < 10 || d.length > 15) throw new Error(`Nomor HP "${s}" tidak dikenali (contoh 081234567890)`);
  return d;
}

export function rapikanNik(teks: string | null | undefined): string | null {
  const d = (teks ?? "").replace(/\s/g, "");
  if (!d) return null;
  if (!/^\d{16}$/.test(d)) throw new Error("NIK harus 16 digit angka");
  return d;
}

export function rapikanNpwp(teks: string | null | undefined): string | null {
  const s = (teks ?? "").trim();
  if (!s) return null;
  const d = s.replace(/[\s.-]/g, "");
  if (!/^\d{15,16}$/.test(d)) throw new Error("NPWP harus 15 atau 16 digit angka");
  return d;
}

export function rapikanPtkp(teks: string | null | undefined): string | null {
  const s = (teks ?? "").trim().toUpperCase().replace(/\s/g, "");
  if (!s) return null;
  if (!(DAFTAR_PTKP as readonly string[]).includes(s)) throw new Error(`Status PTKP "${teks}" tidak dikenal (pilih ${DAFTAR_PTKP.join(", ")})`);
  return s;
}

export function rapikanRekening(teks: string | null | undefined): string | null {
  const s = (teks ?? "").trim();
  if (!s) return null;
  const d = s.replace(/[\s.-]/g, "");
  if (!/^\d{5,20}$/.test(d)) throw new Error("Nomor rekening harus 5 sampai 20 digit angka");
  return d;
}

export function samarkanRekening(rekening: string | null | undefined): string {
  if (!rekening) return "-";
  return rekening.length <= 4 ? "••••" : `••••${rekening.slice(-4)}`;
}
