import { D, format, jumlahkan, terbesar, terkecil, uang, type Desimal } from "@/lib/uang";
import { subtotalBaris, type BarisNilai } from "@/lib/nilaiBaris";
import { hitungPpn } from "@/lib/pengaturanPerusahaan";
import { NOL, bacaJsonBaris, objek, idTeks, angkaMentah, type Angka } from "@/lib/penjualan/isianDokumen";
import { subtotalFaktur } from "@/lib/penjualan/nilaiDokumen";

export type MasukanBarisRetur =
  | { jalur: "ID"; baris: { barisFakturId: string; barangId?: string | null; jumlah: Desimal }[] }
  | { jalur: "LAMA"; baris: { barangId: string; jumlah: Desimal }[] };

export function bacaBarisRetur(dataFormulir: FormData, pesanKosong = "Minimal 1 baris barang wajib diretur"): MasukanBarisRetur {
  const larik = bacaJsonBaris(dataFormulir.get("baris"), pesanKosong).map(objek);
  const dipakai = larik.filter((l) => idTeks(l.barisFakturId) || idTeks(l.barangId));
  const berId = dipakai.filter((l) => idTeks(l.barisFakturId));
  if (berId.length > 0 && berId.length < dipakai.length) throw new Error("Baris retur harus semuanya memakai baris faktur atau semuanya tidak");
  if (berId.length > 0) {
    const baris = berId.map((l) => ({ barisFakturId: idTeks(l.barisFakturId)!, barangId: idTeks(l.barangId), jumlah: uang(angkaMentah(l.jumlah)) })).filter((l) => l.jumlah.gt(0));
    if (baris.length === 0) throw new Error(pesanKosong);
    return { jalur: "ID", baris };
  }
  const baris = dipakai.map((l) => ({ barangId: idTeks(l.barangId)!, jumlah: uang(angkaMentah(l.jumlah)) })).filter((l) => l.jumlah.gt(0));
  if (baris.length === 0) throw new Error(pesanKosong);
  return { jalur: "LAMA", baris };
}

export type BarisFakturSumber = { id: string; barangId: string; jumlah: Angka; harga: Angka; frekuensi: Angka; urutan?: number };
export type BarisReturSebelumnya = { barisFakturId: string | null; barangId: string; jumlah: Angka };
export type BarisReturSiap = { barisFakturId: string; barangId: string; jumlah: Desimal; harga: Desimal; frekuensi: Desimal };

export function sisaReturPerBaris(barisFaktur: readonly BarisFakturSumber[], returSebelumnya: readonly BarisReturSebelumnya[]): Map<string, Desimal> {
  const sisa = new Map<string, Desimal>();
  for (const b of barisFaktur) {
    const langsung = jumlahkan(returSebelumnya.filter((r) => r.barisFakturId === b.id).map((r) => r.jumlah));
    sisa.set(b.id, D(b.jumlah).minus(langsung));
  }
  const lamaPerBarang = new Map<string, Desimal>();
  for (const r of returSebelumnya) if (!r.barisFakturId) lamaPerBarang.set(r.barangId, (lamaPerBarang.get(r.barangId) ?? NOL).plus(D(r.jumlah)));
  for (const [barangId, total] of lamaPerBarang) {
    let tersisa = total;
    for (const b of [...barisFaktur].filter((x) => x.barangId === barangId).sort((a, c) => (a.id < c.id ? -1 : a.id > c.id ? 1 : 0))) {
      if (tersisa.lte(0)) break;
      const ruang = terbesar(sisa.get(b.id) ?? NOL, NOL);
      const alok = terkecil(ruang, tersisa);
      sisa.set(b.id, (sisa.get(b.id) ?? NOL).minus(alok));
      tersisa = tersisa.minus(alok);
    }
  }
  return sisa;
}

export function siapkanReturJalurId(
  faktur: { baris: readonly BarisFakturSumber[] },
  returSebelumnya: readonly BarisReturSebelumnya[],
  masukan: readonly { barisFakturId: string; jumlah: Desimal }[],
): BarisReturSiap[] {
  const peta = new Map(faktur.baris.map((b) => [b.id, b]));
  const diminta = new Map<string, Desimal>();
  for (const l of masukan) {
    if (!peta.has(l.barisFakturId)) throw new Error("Baris faktur tidak ditemukan di faktur ini");
    diminta.set(l.barisFakturId, (diminta.get(l.barisFakturId) ?? NOL).plus(l.jumlah));
  }
  const sisa = sisaReturPerBaris(faktur.baris, returSebelumnya);
  const hasil: BarisReturSiap[] = [];
  for (const [id, jumlah] of diminta) {
    const b = peta.get(id)!;
    const maks = terbesar(sisa.get(id) ?? NOL, NOL);
    if (jumlah.gt(maks)) throw new Error(`Kuantitas retur melebihi yang bisa diretur (maks ${format(maks)}, diminta ${format(jumlah)})`);
    hasil.push({ barisFakturId: id, barangId: b.barangId, jumlah, harga: D(b.harga), frekuensi: D(b.frekuensi) });
  }
  return hasil;
}

export function siapkanReturJalurLama(
  faktur: { baris: readonly BarisFakturSumber[] },
  returSebelumnya: readonly BarisReturSebelumnya[],
  masukan: readonly { barangId: string; jumlah: Desimal }[],
): BarisReturSiap[] {
  const diminta = new Map<string, Desimal>();
  for (const l of masukan) diminta.set(l.barangId, (diminta.get(l.barangId) ?? NOL).plus(l.jumlah));
  const sisa = sisaReturPerBaris(faktur.baris, returSebelumnya);
  const urut = [...faktur.baris].sort((a, b) => (a.urutan ?? 0) - (b.urutan ?? 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const hasil: BarisReturSiap[] = [];
  for (const [barangId, jumlah] of diminta) {
    const cocok = urut.filter((b) => b.barangId === barangId);
    if (cocok.length === 0) throw new Error("Barang tidak ada di faktur ini");
    const diretur = jumlahkan(returSebelumnya.filter((r) => r.barangId === barangId).map((r) => r.jumlah));
    const maks = terkecil(jumlahkan(cocok.map((b) => b.jumlah)).minus(diretur), jumlahkan(cocok.map((b) => terbesar(sisa.get(b.id) ?? NOL, NOL))));
    if (jumlah.gt(maks)) throw new Error(`Kuantitas retur melebihi yang bisa diretur (maks ${format(maks)}, diminta ${format(jumlah)})`);
    let tersisa = jumlah;
    for (const b of cocok) {
      if (tersisa.lte(0)) break;
      const ambil = terkecil(terbesar(sisa.get(b.id) ?? NOL, NOL), tersisa);
      if (ambil.lte(0)) continue;
      hasil.push({ barisFakturId: b.id, barangId, jumlah: ambil, harga: D(b.harga), frekuensi: D(b.frekuensi) });
      tersisa = tersisa.minus(ambil);
    }
  }
  return hasil;
}

export function siapkanBarisRetur(faktur: { baris: readonly BarisFakturSumber[] }, returSebelumnya: readonly BarisReturSebelumnya[], masukan: MasukanBarisRetur): BarisReturSiap[] {
  return masukan.jalur === "ID" ? siapkanReturJalurId(faktur, returSebelumnya, masukan.baris) : siapkanReturJalurLama(faktur, returSebelumnya, masukan.baris);
}

export function returMenutup(faktur: { baris: readonly BarisFakturSumber[] }, returSebelumnya: readonly BarisReturSebelumnya[], baris: readonly Pick<BarisReturSiap, "barisFakturId" | "jumlah">[]): boolean {
  const sisa = sisaReturPerBaris(faktur.baris, returSebelumnya);
  for (const l of baris) sisa.set(l.barisFakturId, (sisa.get(l.barisFakturId) ?? NOL).minus(l.jumlah));
  return faktur.baris.every((b) => (sisa.get(b.id) ?? NOL).lte(0));
}

export function nilaiRetur(
  faktur: { dpp: Angka; diskon: Angka; fee: Angka; ppnPersen: Angka },
  baris: readonly BarisNilai[],
  konteks?: { sebelumnya: readonly { diskon: Angka; fee: Angka }[]; menutup: boolean },
) {
  const bruto = subtotalBaris(baris);
  const dasar = subtotalFaktur(faktur);
  let diskon = dasar.gt(0) ? uang(D(faktur.diskon).mul(bruto).div(dasar)) : NOL;
  let fee = dasar.gt(0) ? uang(D(faktur.fee).mul(bruto).div(dasar)) : NOL;
  if (konteks) {
    const sisaDiskon = terbesar(D(faktur.diskon).minus(jumlahkan(konteks.sebelumnya.map((r) => r.diskon))), NOL);
    const sisaFee = terbesar(D(faktur.fee).minus(jumlahkan(konteks.sebelumnya.map((r) => r.fee))), NOL);
    diskon = konteks.menutup ? sisaDiskon : terkecil(diskon, sisaDiskon);
    fee = konteks.menutup ? sisaFee : terkecil(fee, sisaFee);
  }
  const dpp = bruto.minus(diskon).plus(fee);
  const ppn = hitungPpn(dpp, D(faktur.ppnPersen));
  return { bruto, diskon, fee, dpp, ppn, total: dpp.plus(ppn) };
}
