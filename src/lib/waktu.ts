const ZONA_WAKTU = process.env.ZONA_WAKTU ?? "Asia/Jakarta";

export function formatWaktu(d: Date): string {
  return d.toLocaleString("id-ID", { timeZone: ZONA_WAKTU, day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function formatTanggal(d: Date): string {
  return d.toLocaleDateString("id-ID", { timeZone: ZONA_WAKTU, day: "2-digit", month: "short", year: "numeric" });
}

export function tanggalIso(d: Date): string {
  return d.toLocaleDateString("en-CA", { timeZone: ZONA_WAKTU });
}

export function nilaiWaktuLokal(d: Date): string {
  return d
    .toLocaleString("sv-SE", { timeZone: ZONA_WAKTU, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .replace(" ", "T");
}

export function bacaWaktuLokal(teks: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(teks.trim());
  if (!m) return null;
  const [th, bl, tg, jm, mn] = [m[1], m[2], m[3], m[4], m[5]].map(Number);
  const dt = m[6] ? Number(m[6]) : 0;
  const sebagaiUtc = Date.UTC(th, bl - 1, tg, jm, mn, dt);
  const selisih = (t: number) => {
    const [a, b] = new Date(t).toLocaleString("sv-SE", { timeZone: ZONA_WAKTU, hourCycle: "h23" }).split(" ");
    const [y, mo, d] = a.split("-").map(Number);
    const [h, mi, s] = b.split(":").map(Number);
    return Date.UTC(y, mo - 1, d, h, mi, s) - t;
  };
  let t = sebagaiUtc - selisih(sebagaiUtc);
  t = sebagaiUtc - selisih(t);
  const hasil = new Date(t);
  if (nilaiWaktuLokal(hasil) !== `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}`) return null;
  return hasil;
}

export function hariIniWib(): string {
  return new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
}

export function bulanIniWib(): string {
  return hariIniWib().slice(0, 7);
}

export function tahunIniWib(): number {
  return Number(hariIniWib().slice(0, 4));
}

export function siangHariIniWib(): Date {
  return new Date(`${hariIniWib()}T12:00:00`);
}

export function bacaTanggalDokumen(isian: string, label: string, palingAwal: Date, pesanTerlaluAwal: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isian)) throw new Error(`${label} wajib diisi`);
  const tanggal = new Date(`${isian}T12:00:00`);
  if (Number.isNaN(tanggal.getTime()) || tanggalIso(tanggal) !== isian) throw new Error(`${label} tidak valid`);
  pastikanBukanMasaDepan(isian);
  if (isian < tanggalIso(palingAwal)) throw new Error(pesanTerlaluAwal);
  return tanggal;
}

export function pastikanBukanMasaDepan(tanggalTeks: string, pesan = "Tanggal tidak boleh di masa depan") {
  if (tanggalTeks > hariIniWib()) throw new Error(pesan);
}
