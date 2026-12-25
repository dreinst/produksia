import type { Prisma, PrismaClient } from "@/prisma-klien/client";
import type { JenisNilai } from "@/prisma-klien/enums";
import { D, format, jumlahkan, terbesar, uang, type Desimal } from "@/lib/uang";
import { hitungPpn } from "@/lib/pengaturanPerusahaan";
import { tanggalIso } from "@/lib/waktu";

type Klien = PrismaClient | Prisma.TransactionClient;

export const MAKS_BUTIR_TERMIN = 4;
export const PANJANG_LABEL_TERMIN = 40;
const NILAI_TERMIN_MAKS = D("100000000000000");

export type ButirTerminMasukan = { label?: unknown; mode?: unknown; nilai?: unknown; jatuhTempo?: unknown };

export type ButirTermin = { no: number; label: string; mode: JenisNilai; nilai: Desimal; jumlah: Desimal; persen: Desimal; jatuhTempo: Date | null };

export function bacaRencanaTermin(dataFormulir: FormData, kunci = "rencanaTermin"): ButirTerminMasukan[] {
  const mentah = dataFormulir.get(kunci);
  const teks = typeof mentah === "string" ? mentah.trim() : "";
  if (!teks) return [];
  let hasil: unknown;
  try {
    hasil = JSON.parse(teks);
  } catch {
    throw new Error("Format rencana termin tidak valid");
  }
  if (!Array.isArray(hasil) || hasil.some((b) => typeof b !== "object" || b === null || Array.isArray(b))) throw new Error("Format rencana termin tidak valid");
  return hasil as ButirTerminMasukan[];
}

function bacaTanggalButir(nilai: unknown, n: number): Date | null {
  const teks = typeof nilai === "string" ? nilai.trim() : nilai == null ? "" : String(nilai);
  if (!teks) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(teks);
  const tanggal = m ? new Date(`${teks}T12:00:00`) : null;
  if (!tanggal || Number.isNaN(tanggal.getTime()) || tanggal.getDate() !== Number(m![3]) || tanggal.getMonth() + 1 !== Number(m![2])) {
    throw new Error(`Jatuh tempo termin ${n} tidak valid`);
  }
  return tanggal;
}

export function selesaikanRencana(butir: readonly ButirTerminMasukan[], basisMentah: Desimal | number | string): ButirTermin[] {
  if (butir.length === 0) return [];
  if (butir.length > MAKS_BUTIR_TERMIN) throw new Error(`Rencana termin maksimal ${MAKS_BUTIR_TERMIN} butir`);
  const basis = uang(basisMentah);
  if (basis.lte(0)) throw new Error("Rencana termin butuh nilai kontrak di atas nol");
  const hasil: ButirTermin[] = [];
  let terpakai = D(0);
  butir.forEach((b, i) => {
    const n = i + 1;
    const terakhir = n === butir.length;
    const label = (typeof b.label === "string" ? b.label : b.label == null ? "" : String(b.label)).trim().replace(/\s+/g, " ");
    if (label.length > PANJANG_LABEL_TERMIN) throw new Error(`Label termin maksimal ${PANJANG_LABEL_TERMIN} karakter`);
    const modeMentah = b.mode == null || b.mode === "" ? "PERSEN" : b.mode;
    if (modeMentah !== "PERSEN" && modeMentah !== "NOMINAL") throw new Error(`Mode termin ${n} tidak dikenal`);
    const mode: JenisNilai = modeMentah;
    let nilai: Desimal;
    try {
      nilai = uang(b.nilai == null || b.nilai === "" ? 0 : (b.nilai as string | number));
    } catch {
      throw new Error(`Nilai termin ${n} tidak valid`);
    }
    if (nilai.isNegative()) throw new Error(`Nilai termin ${n} tidak boleh negatif`);
    if (nilai.gt(NILAI_TERMIN_MAKS)) throw new Error("Nilai termin terlalu besar");
    const jatuhTempo = bacaTanggalButir(b.jatuhTempo, n);
    let jumlah: Desimal;
    if (terakhir) jumlah = basis.minus(terpakai);
    else if (mode === "NOMINAL") jumlah = nilai;
    else {
      if (nilai.gt(100)) throw new Error(`Persen termin ${n} tidak boleh lebih dari 100`);
      jumlah = uang(basis.mul(nilai).div(100));
    }
    if (jumlah.lte(0)) throw new Error(terakhir ? "Termin sebelumnya sudah menutup seluruh nilai kontrak" : `Termin ${n} harus lebih dari nol`);
    terpakai = terpakai.plus(jumlah);
    const persen = terakhir ? terbesar(D(100).minus(jumlahkan(hasil.map((h) => h.persen))), D(0)) : uang(jumlah.div(basis).mul(100));
    hasil.push({ no: n, label: label || `Termin ${n}`, mode, nilai, jumlah, persen, jatuhTempo });
  });
  return hasil;
}

export function brutoButir(jumlah: Desimal | number | string, ppnPersen: Desimal | number | string): Desimal {
  const j = uang(jumlah);
  return j.plus(hitungPpn(j, D(ppnPersen)));
}

export function nilaiBrutoKontrak(total: Desimal | number | string, ppnPersen: Desimal | number | string): Desimal {
  return brutoButir(total, ppnPersen);
}

export function brutoRencana<T extends { no: number; jumlah: Desimal | number | string }>(
  butir: readonly T[],
  ppnPersen: Desimal | number | string,
): { butir: T; bruto: Desimal }[] {
  const urut = [...butir].sort((a, b) => a.no - b.no);
  const kontrak = nilaiBrutoKontrak(jumlahkan(urut.map((b) => b.jumlah)), ppnPersen);
  let sebelumnya = D(0);
  return urut.map((b, i) => {
    const bruto = i === urut.length - 1 ? kontrak.minus(sebelumnya) : brutoButir(b.jumlah, ppnPersen);
    sebelumnya = sebelumnya.plus(bruto);
    return { butir: b, bruto };
  });
}

export function periksaBrutoRencana<T extends { no: number; jumlah: Desimal | number | string }>(butir: readonly T[], ppnPersen: Desimal | number | string) {
  for (const { butir: b, bruto } of brutoRencana(butir, ppnPersen)) {
    if (bruto.lte(0)) throw new Error(`Termin ${b.no} terlalu kecil setelah PPN dibulatkan`);
  }
}

export function dataButirTermin(butir: readonly ButirTermin[], perusahaanId: string) {
  return butir.map((b) => ({ perusahaanId, no: b.no, label: b.label, mode: b.mode, nilai: b.nilai, jumlah: b.jumlah, persen: b.persen, jatuhTempo: b.jatuhTempo }));
}

export function salinButirKePesanan(
  butir: readonly { perusahaanId: string; no: number; label: string; mode: JenisNilai; nilai: Desimal | number | string; jumlah: Desimal | number | string; persen: Desimal | number | string; jatuhTempo: Date | null }[],
) {
  return [...butir]
    .sort((a, b) => a.no - b.no)
    .map((b) => ({ perusahaanId: b.perusahaanId, no: b.no, label: b.label, mode: b.mode, nilai: D(b.nilai), jumlah: D(b.jumlah), persen: D(b.persen), jatuhTempo: b.jatuhTempo, nomorCetak: null, ditagihPada: null }));
}

export function pastikanRencanaPesananBolehDiubah(butir: readonly { label: string; ditagihPada: Date | null; jumlahUangMuka: number }[]) {
  const terkunci = butir.find((b) => b.ditagihPada || b.jumlahUangMuka > 0);
  if (terkunci) {
    throw new Error(`Termin ${terkunci.label} sudah ditagih atau dibayar; rencana tidak bisa diubah. Batalkan tagihannya atau hapus uang mukanya dulu`);
  }
}

export function pastikanTagihanBolehDibatalkan(butir: { label: string; jumlahUangMuka: number }) {
  if (butir.jumlahUangMuka > 0) throw new Error(`Termin ${butir.label} sudah dibayar; hapus uang mukanya dulu`);
}

export function periksaBatasTermin(p: {
  butir: { pesananId: string | null; no: number; label: string };
  rencana: readonly { no: number; jumlah: Desimal | number | string }[];
  pesananId: string;
  ppnPersen: Desimal | number | string;
  sudahDibayar: Desimal | number | string;
  jumlahBaru: Desimal | number | string;
}): { bruto: Desimal; sisa: Desimal } {
  if (p.butir.pesananId !== p.pesananId) throw new Error("Termin tidak ditemukan di pesanan ini");
  const cocok = brutoRencana(p.rencana, p.ppnPersen).find((r) => r.butir.no === p.butir.no);
  if (!cocok) throw new Error("Termin tidak ditemukan di pesanan ini");
  const bruto = cocok.bruto;
  const sisa = terbesar(bruto.minus(D(p.sudahDibayar)), D(0));
  if (D(p.jumlahBaru).gt(sisa)) throw new Error(`Pembayaran melebihi nilai termin ${p.butir.label} (sisa ${format(sisa)})`);
  return { bruto, sisa };
}

export async function kunciButirTermin(tx: Klien, rencanaTerminId: string) {
  await tx.$queryRaw`SELECT 1 FROM "RencanaTermin" WHERE "id" = ${rencanaTerminId} FOR UPDATE`;
  const butir = await tx.rencanaTermin.findUnique({
    where: { id: rencanaTerminId },
    select: {
      id: true,
      no: true,
      label: true,
      jumlah: true,
      pesananId: true,
      penawaranId: true,
      ditagihPada: true,
      nomorCetak: true,
      pesanan: { select: { nomor: true, status: true, ppnPersen: true, rencanaTermin: { select: { no: true, jumlah: true } } } },
    },
  });
  if (!butir) return null;
  const um = await tx.uangMukaPelanggan.aggregate({ where: { rencanaTerminId: butir.id }, _sum: { jumlah: true }, _count: { _all: true } });
  return { butir, jumlahUangMuka: um._count._all, dibayar: um._sum.jumlah ?? D(0) };
}

export async function pastikanPembayaranTermin(tx: Klien, p: { rencanaTerminId: string; pesananId: string; jumlah: Desimal }) {
  const k = await kunciButirTermin(tx, p.rencanaTerminId);
  if (!k || !k.butir.pesanan) throw new Error("Termin tidak ditemukan di pesanan ini");
  const { butir } = k;
  periksaBatasTermin({ butir, rencana: butir.pesanan!.rencanaTermin, pesananId: p.pesananId, ppnPersen: butir.pesanan!.ppnPersen, sudahDibayar: k.dibayar, jumlahBaru: p.jumlah });
  return butir;
}

export async function pastikanBatalTagihanTermin(tx: Klien, rencanaTerminId: string) {
  const k = await kunciButirTermin(tx, rencanaTerminId);
  if (!k || !k.butir.pesananId) throw new Error("Termin tidak ditemukan di pesanan ini");
  pastikanTagihanBolehDibatalkan({ label: k.butir.label, jumlahUangMuka: k.jumlahUangMuka });
  return k.butir;
}

export type StatusButirTermin = "Belum ditagih" | "Ditagih" | "Dibayar sebagian" | "Lunas";

export type ButirProgres = {
  id: string;
  no: number;
  label: string;
  jumlah: Desimal;
  persen: Desimal;
  bruto: Desimal;
  dibayar: Desimal;
  sisa: Desimal;
  status: StatusButirTermin;
  lewatJatuhTempo: boolean;
  jatuhTempo: Date | null;
  ditagihPada: Date | null;
  nomorCetak: string | null;
};

export type ProgresTermin = { nilaiKontrakBruto: Desimal; butir: ButirProgres[]; dpTanpaTermin: Desimal; totalDiterima: Desimal; belumDibayar: Desimal };

type Uang = Desimal | number | string;

export function hitungProgresTermin(
  m: {
    total: Uang;
    ppnPersen: Uang;
    butir: readonly { id: string; no: number; label: string; jumlah: Uang; persen: Uang; jatuhTempo: Date | null; ditagihPada: Date | null; nomorCetak: string | null }[];
    uangMuka: readonly { jumlah: Uang; rencanaTerminId: string | null }[];
    penerimaan: readonly { jumlah: Uang; potonganPajak: Uang }[];
  },
  hariIni: Date = new Date(),
): ProgresTermin {
  const nol = D(0);
  const nilaiKontrakBruto = nilaiBrutoKontrak(m.total, m.ppnPersen);
  const hari = tanggalIso(hariIni);
  const butir = brutoRencana(m.butir, m.ppnPersen)
    .map(({ butir: b, bruto }): ButirProgres => {
      const dibayar = jumlahkan(m.uangMuka.filter((u) => u.rencanaTerminId === b.id).map((u) => u.jumlah));
      const sisa = terbesar(bruto.minus(dibayar), nol);
      const status: StatusButirTermin = sisa.isZero() ? "Lunas" : dibayar.gt(0) ? "Dibayar sebagian" : b.ditagihPada ? "Ditagih" : "Belum ditagih";
      const lewatJatuhTempo = !!b.jatuhTempo && sisa.gt(0) && tanggalIso(b.jatuhTempo) < hari;
      return { id: b.id, no: b.no, label: b.label, jumlah: D(b.jumlah), persen: D(b.persen), bruto, dibayar, sisa, status, lewatJatuhTempo, jatuhTempo: b.jatuhTempo, ditagihPada: b.ditagihPada, nomorCetak: b.nomorCetak };
    });
  const dpTanpaTermin = jumlahkan(m.uangMuka.filter((u) => !u.rencanaTerminId).map((u) => u.jumlah));
  const totalDiterima = jumlahkan(m.uangMuka.map((u) => u.jumlah)).plus(jumlahkan(m.penerimaan.map((p) => D(p.jumlah).plus(D(p.potonganPajak)))));
  return { nilaiKontrakBruto, butir, dpTanpaTermin, totalDiterima, belumDibayar: terbesar(nilaiKontrakBruto.minus(totalDiterima), nol) };
}

export async function progresTermin(klien: Klien, pesananId: string, hariIni: Date = new Date()): Promise<ProgresTermin | null> {
  const pesanan = await klien.pesananPenjualan.findUnique({
    where: { id: pesananId },
    select: {
      total: true,
      ppnPersen: true,
      rencanaTermin: { select: { id: true, no: true, label: true, jumlah: true, persen: true, jatuhTempo: true, ditagihPada: true, nomorCetak: true } },
      uangMuka: { select: { jumlah: true, rencanaTerminId: true } },
      faktur: { select: { penerimaan: { select: { jumlah: true, potonganPajak: true } } } },
    },
  });
  if (!pesanan) return null;
  return hitungProgresTermin(
    { total: pesanan.total, ppnPersen: pesanan.ppnPersen, butir: pesanan.rencanaTermin, uangMuka: pesanan.uangMuka, penerimaan: pesanan.faktur.flatMap((f) => f.penerimaan) },
    hariIni,
  );
}
