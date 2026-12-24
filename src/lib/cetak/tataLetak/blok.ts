import { Prisma } from "@/prisma-klien/browser";
import { GayaEntitas, JenisAsetKop, type UkuranKertas } from "@/prisma-klien/enums";
import type { Desimal } from "@/lib/uang";
import { asetBawaan } from "@/lib/cetak/aset";
import { formatAngka, formatJumlah, formatRupiah, formatTanggalPanjang, formatTanggalPendek } from "@/lib/cetak/format";
import { GalatIsiTerlaluTinggi, KanvasCetak, SKALA_KERTAS, type BarisTeksCetak, type OpsiTeks, type Perekam, type Segmen } from "@/lib/cetak/mesin/kanvas";
import type { BarisCetak, DokumenCetak, IdentitasCetak, TemaCetak } from "@/lib/cetak/tipe";
import { uraiTeksBerbutir } from "@/lib/teksBerbutir";

export type MasukanTataLetak = {
  dok: DokumenCetak;
  tema: TemaCetak;
  identitas: IdentitasCetak;
  judul: string;
  ukuran: UkuranKertas;
  tandaTangan: boolean;
  perekam?: Perekam;
  stempel?: string | null;
};

export const PUTIH = "#FFFFFF";
export const HITAM = "#000000";

export function tandaTanganDipakai(m: MasukanTataLetak): Uint8Array | null {
  if (!m.tandaTangan || m.dok.draf) return null;
  return m.tema.aset.TANDA_TANGAN ?? null;
}

export function buatKanvas(m: MasukanTataLetak, judulBerkas: string): KanvasCetak {
  const k = new KanvasCetak({ judul: `${judulBerkas} ${m.dok.nomorTampil}`, subjek: m.judul, penulis: m.identitas.namaLegal || m.identitas.nama, perekam: m.perekam });
  k.skala = SKALA_KERTAS[m.ukuran];
  const stempel = m.dok.draf ? "DRAF" : m.stempel?.trim() || null;
  if (stempel) k.stempelStatus(stempel);
  return k;
}

export function petaAsetBawaan(gaya: GayaEntitas | null): TemaCetak["aset"] {
  const peta: TemaCetak["aset"] = {};
  if (!gaya) return peta;
  for (const slot of Object.values(JenisAsetKop)) {
    const isi = asetBawaan(gaya, slot);
    if (isi) peta[slot] = isi;
  }
  return peta;
}

export function gambarSlot(k: KanvasCetak, m: MasukanTataLetak, slot: JenisAsetKop, kotak: Parameters<KanvasCetak["gambar"]>[1]): { w: number; h: number } | null {
  const isi = m.tema.aset[slot];
  return isi ? k.gambar(isi, kotak, slot) : null;
}

export function tinggiGambarSlot(k: KanvasCetak, m: MasukanTataLetak, slot: JenisAsetKop, w: number): number | null {
  const isi = m.tema.aset[slot];
  if (!isi) return null;
  const u = k.ukuranGambar(isi);
  return (w * u.tinggi) / u.lebar;
}

export const angka = (m: MasukanTataLetak, d: Desimal) => formatAngka(d, m.tema.gayaAngka, m.tema.desimal);
export const rupiah = (m: MasukanTataLetak, d: Desimal, akhiran = "") => formatRupiah(d, m.tema.gayaAngka, m.tema.desimal, { akhiran });
export const persen = (m: MasukanTataLetak, d: Desimal) => formatJumlah(d, m.tema.gayaAngka);
export const bukanNol = (d: Desimal | null | undefined) => !!d && !d.isZero();

export const hurufJudul = (s: string) => s.toLocaleLowerCase("id-ID").replace(/(^|\s)(\S)/g, (_, spasi: string, huruf: string) => spasi + huruf.toLocaleUpperCase("id-ID"));

export const judulSama = (judul: string, ...bawaan: string[]) => bawaan.some((b) => judul.trim().toLocaleUpperCase("id-ID") === b);

export const satuBaris = (s: string | null | undefined) => (s ?? "").replace(/\s*\n\s*/g, " ").trim();

export const kotaTanggal = (m: MasukanTataLetak, d: Date) => (m.identitas.kota ? `${m.identitas.kota}, ${formatTanggalPanjang(d)}` : formatTanggalPanjang(d));

export function isiTokenRekening(teks: string, i: IdentitasCetak): string {
  const nilai: Record<string, string | null> = {
    singkatanBank: i.singkatanBank ?? i.namaBank,
    namaBank: i.namaBank,
    cabangBank: i.cabangBank,
    nomorRekening: i.nomorRekening,
    atasNamaRekening: i.atasNamaRekening,
  };
  return teks
    .replace(/\{(\w+)\}/g, (_, kunci: string) => nilai[kunci] ?? "")
    .split("\t")
    .map((s) => s.replace(/ {2,}/g, " ").trim())
    .join("\t");
}

export const berbutir = (teks: string | null | undefined): BarisTeksCetak[] => uraiTeksBerbutir(teks);

export function isiUraian(b: BarisCetak): string | BarisTeksCetak[] {
  const deskripsi = berbutir(b.deskripsi);
  if (!deskripsi.length) return b.nama;
  return [{ jenis: "paragraf", isi: [{ teks: b.nama, tebal: false }] }, ...deskripsi];
}

export function barisDicetak(m: MasukanTataLetak): BarisCetak[] {
  const { dok } = m;
  const kt = dok.konteksTermin;
  if (dok.jenis !== "tagihan-termin" || dok.baris.length || !kt) return dok.baris;
  const satu = new Prisma.Decimal(1);
  const nama = `${kt.label} - ${dok.surat.perihal ?? dok.event.namaEvent ?? dok.kepada.nama}`.slice(0, 200);
  const rp = (d: Desimal) => formatRupiah(d, m.tema.gayaAngka, m.tema.desimal);
  const deskripsi = [
    `- Termin ${kt.no} dari ${kt.jumlahButir} (${persen(m, kt.persen)}% dari nilai kontrak)`,
    `- Ref. pesanan ${kt.nomorPesanan}`,
    `- Nilai kontrak (termasuk PPN): ${rp(kt.nilaiKontrakBruto)}`,
    ...(kt.dibayarSebelumnya ? [`- Sudah dibayar (termin sebelumnya): ${rp(kt.dibayarSebelumnya)}`] : []),
    `- Sisa tagihan setelah termin ini: ${rp(kt.sisaSetelahTermin)}`,
  ].join("\n");
  return [{ no: 1, nama, deskripsi, bagian: null, keterangan: null, jumlah: satu, satuan: "termin", frekuensi: satu, satuanFrekuensi: null, harga: kt.jumlah, nilai: kt.jumlah }];
}

export function syaratDicetak(m: MasukanTataLetak): string | null {
  const { dok } = m;
  const dasar = dok.surat.syaratPembayaran?.trim() || null;
  if (dok.jenis !== "penawaran" || !dok.skemaTermin.length) return dasar;
  const skema = dok.skemaTermin.map((t) => `- ${t.label} (${persen(m, t.persen)}%): ${rupiah(m, t.jumlahBruto)}${t.jatuhTempo ? `, jatuh tempo ${formatTanggalPendek(t.jatuhTempo)}` : ""}`);
  return [dasar, "Skema pembayaran:", ...skema].filter(Boolean).join("\n");
}

export function teksUangMukaDipotong(m: MasukanTataLetak): string | null {
  const daftar = m.dok.uangMukaDipakai;
  if (!daftar.length) return null;
  return ["Uang muka yang dipotong:", ...daftar.map((u) => `- ${u.nomor}${u.labelTermin ? ` (${u.labelTermin})` : ""}: ${rupiah(m, u.jumlah)}`)].join("\n");
}

export function jarak(k: KanvasCetak, tinggi: number): void {
  k.y += tinggi;
}

export function ruangUtuh(k: KanvasCetak, tinggi: number): void {
  if (k.pastikanRuang(tinggi, { ketat: true })) k.pastikanRuang(tinggi, { ketat: true });
}

export function alirTeks(k: KanvasCetak, isi: string | Segmen[], opsi: Omit<OpsiTeks, "y" | "rentang">): void {
  const u = k.ukur(isi, opsi);
  if (!u.jumlahBaris) return;
  const tb = u.tinggi / u.jumlahBaris;
  for (let i = 0; i < u.jumlahBaris; ) {
    if (k.sisa() < tb - 0.01) {
      if (k.halamanKosong()) throw new GalatIsiTerlaluTinggi();
      k.lanjutHalaman();
    }
    const sampai = Math.min(u.jumlahBaris, i + Math.max(1, Math.floor((k.sisa() + 0.01) / tb)));
    k.teks(isi, { ...opsi, rentang: { dari: i, sampai } });
    i = sampai;
  }
}

export function alirBerbutir(k: KanvasCetak, daftar: BarisTeksCetak[], opsi: Omit<OpsiTeks, "y" | "rentang">): void {
  for (const b of daftar) {
    const u = k.ukurBerbutir([b], opsi);
    if (!u.jumlahBaris) continue;
    const tb = u.tinggi / u.jumlahBaris;
    if (u.tinggi <= k.tinggiArea) k.pastikanRuang(u.tinggi);
    for (let i = 0; i < u.jumlahBaris; ) {
      if (k.sisa() < tb - 0.01) {
        if (k.halamanKosong()) throw new GalatIsiTerlaluTinggi();
        k.lanjutHalaman();
      }
      const sampai = Math.min(u.jumlahBaris, i + Math.max(1, Math.floor((k.sisa() + 0.01) / tb)));
      k.teksBerbutir([b], { ...opsi, rentang: { dari: i, sampai } });
      i = sampai;
    }
  }
}

type OpsiPecah = Pick<OpsiTeks, "lebar" | "ukuran" | "font" | "jarakHuruf">;

function prefiksTerpanjang(huruf: string[], muat: (s: string) => boolean, minimal = 0): number {
  let lo = minimal;
  let hi = huruf.length;
  while (lo < hi) {
    const tengah = Math.ceil((lo + hi) / 2);
    if (muat(huruf.slice(0, tengah).join(""))) lo = tengah;
    else hi = tengah - 1;
  }
  return lo;
}

export function pecahBaris(k: KanvasCetak, teks: string, opsi: OpsiPecah, batas = Infinity): string[] {
  const muat = (s: string) => k.ukur(s, { x: 0, ...opsi, lebar: 1e6 }).lebar <= opsi.lebar + 0.01;
  const hasil: string[] = [];
  const penuh = () => hasil.length > batas;
  for (const paragraf of teks.replace(/\s+$/, "").split("\n")) {
    const kata = paragraf.split(/ +/).filter(Boolean);
    let baris = "";
    for (const kataIni of kata) {
      if (penuh()) break;
      const coba = baris ? `${baris} ${kataIni}` : kataIni;
      if (muat(coba)) {
        baris = coba;
        continue;
      }
      if (baris) hasil.push(baris);
      baris = "";
      let huruf = Array.from(kataIni);
      while (huruf.length && !muat(huruf.join("")) && !penuh()) {
        const n = prefiksTerpanjang(huruf, muat, 1);
        if (n === 1 && !muat(huruf[0])) k.peringatan(`huruf lebih lebar dari kolom: ${huruf[0]}`);
        hasil.push(huruf.slice(0, n).join(""));
        huruf = huruf.slice(n);
      }
      baris = huruf.join("");
    }
    if (penuh()) break;
    if (baris || !kata.length) hasil.push(baris);
  }
  if (!penuh()) while (hasil.length > 1 && hasil[hasil.length - 1] === "") hasil.pop();
  return hasil;
}

export function isiSlotBaris(k: KanvasCetak, teks: string, slot: number | ((ukuran: number) => number), opsi: OpsiPecah & { ukuranMin: number }): { baris: string[]; ukuran: number } {
  const jumlahSlot = (u: number) => Math.max(1, typeof slot === "number" ? slot : slot(u));
  let ukuran = opsi.ukuran;
  let baris = pecahBaris(k, teks, { ...opsi, ukuran }, jumlahSlot(ukuran));
  while (baris.length > jumlahSlot(ukuran) && ukuran - 0.5 >= opsi.ukuranMin) {
    ukuran -= 0.5;
    baris = pecahBaris(k, teks, { ...opsi, ukuran }, jumlahSlot(ukuran));
  }
  const n = jumlahSlot(ukuran);
  if (baris.length > n) {
    k.peringatan(`teks terpotong: ${teks.slice(0, 60)}`);
    const muat = (s: string) => k.ukur(`${s.trimEnd()}…`, { x: 0, ...opsi, ukuran, lebar: 1e6 }).lebar <= opsi.lebar + 0.01;
    const huruf = Array.from(`${baris[n - 1]} ${baris[n]}`);
    const akhir = huruf.slice(0, prefiksTerpanjang(huruf, muat)).join("").trimEnd();
    baris = [...baris.slice(0, n - 1), `${akhir}…`];
  }
  return { baris, ukuran };
}

export function teksKotak(k: KanvasCetak, teks: string, kotak: { x: number; y: number; w: number; h: number }, opsi: Omit<OpsiTeks, "x" | "y" | "lebar"> & { ukuranMin?: number }): void {
  const { ukuranMin = 6, ...gaya } = opsi;
  const { baris, ukuran } = isiSlotBaris(k, teks, 1, { lebar: kotak.w, ukuran: gaya.ukuran, font: gaya.font, jarakHuruf: gaya.jarakHuruf, ukuranMin });
  const tinggi = k.ukur("X", { ...gaya, x: 0, lebar: 1e6, ukuran }).tinggi;
  k.teks(baris[0] ?? "", { ...gaya, ukuran, x: kotak.x, lebar: kotak.w, y: kotak.y + (kotak.h - tinggi) / 2 });
}
