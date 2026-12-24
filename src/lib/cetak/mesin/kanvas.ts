import fs from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";
import type { UkuranKertas } from "@/prisma-klien/enums";
import { bersihkanTeks } from "@/lib/cetak/format";
import { DIR_ASET_CETAK, jalurFont, periksaGambar, type Font } from "@/lib/cetak/aset";

export type { Font };
export type Segmen = { teks: string; tebal?: boolean; miring?: boolean; ukuran?: number };

export type BarisTeksCetak = { jenis: "paragraf" | "butir" | "subbutir"; isi: { teks: string; tebal: boolean; ukuran?: number }[] };

export type OpsiTeks = {
  x: number;
  y?: number;
  lebar: number;
  ukuran: number;
  font?: Font;
  warna?: string;
  rata?: "kiri" | "tengah" | "kanan" | "rata";
  tinggiBaris?: number | { pasti: number };
  indenPertama?: number;
  hurufBesar?: boolean;
  garisBawah?: boolean;
  jarakHuruf?: number;
  rentang?: { dari: number; sampai: number };
};

export class GalatIsiTerlaluTinggi extends Error {
  constructor(message = "Isi dokumen terlalu tinggi untuk satu halaman dan tidak bisa dipecah. Perpendek uraiannya atau pilih kertas yang lebih besar.") {
    super(message);
    this.name = "GalatIsiTerlaluTinggi";
  }
}

export type Perekam = {
  halaman: number;
  teks: { halaman: number; teks: string; x: number; y: number; lebar: number; tinggi: number; ukuran: number; potongan?: { teks: string; ukuran: number }[] }[];
  gambar: { halaman: number; slot: string | null; x: number; y: number; w: number; h: number }[];
  peringatan: string[];
};

export const buatPerekam = (): Perekam => ({ halaman: 0, teks: [], gambar: [], peringatan: [] });

export type Kertas = { lebarMm: number; tinggiMm: number };
export const KERTAS: Record<UkuranKertas, Kertas> = {
  A4: { lebarMm: 210, tinggiMm: 297 },
  A5: { lebarMm: 148, tinggiMm: 210 },
  A5_LANDSCAPE: { lebarMm: 210, tinggiMm: 148 },
};
export const SKALA_KERTAS: Record<UkuranKertas, number> = { A4: 1, A5: 1748 / 2480, A5_LANDSCAPE: 1 };

type Lapisan = { belakang?: (k: KanvasCetak) => void; depan?: (k: KanvasCetak, ke: number, dari: number) => void };
export type GayaGaris = { warna: string; tebal: number; gaya?: "penuh" | "putus" | "titik"; pola?: [number, number] };

type Potongan = { teks: string; font: Font; ukuran: number };
type Token = { spasi: boolean; potongan: Potongan[]; lebar: number };
type BarisJadi = { token: Token[]; lebar: number; akhirParagraf: boolean; inden: number };

const PT_PER_MM = 72 / 25.4;
const LEBAR_FRAME_PX = 2480;
const MM_FRAME = 210;
const SEMUA_FONT: Font[] = ["R", "B", "I", "BI"];

type GambarTerbuka = { width: number; height: number; orientation?: number };
type DokumenPdf = PDFKit.PDFDocument & {
  openImage(src: Buffer): GambarTerbuka;
  _font: { ascender: number; font: { hasGlyphForCodePoint(c: number): boolean } };
  _fontFamilies: Record<string, unknown>;
};

const fontSegmen = (dasar: Font, s: { tebal?: boolean; miring?: boolean }): Font => {
  const tebal = s.tebal || dasar === "B" || dasar === "BI";
  const miring = s.miring || dasar === "I" || dasar === "BI";
  return tebal && miring ? "BI" : tebal ? "B" : miring ? "I" : "R";
};

export class KanvasCetak {
  private readonly doc: DokumenPdf;
  private readonly potongan: Buffer[] = [];
  private readonly perekam?: Perekam;
  private readonly glyph = new Map<Font, { hasGlyphForCodePoint(c: number): boolean }>();
  private readonly ascender = new Map<Font, number>();
  private readonly pemeriksaGlyph = new Map<Font, (c: number) => boolean>();
  private readonly gambarTerbuka = new WeakMap<Uint8Array, GambarTerbuka>();
  private readonly isiBerkas = new Map<string, Uint8Array>();
  private readonly simpananLebar = new Map<string, number>();
  private readonly halaman: { kertas: Kertas; lapisan: Lapisan }[] = [];
  private indeks = -1;
  private _y = 0;
  private area = { atas: 0, bawah: 0, kiri: 0, kanan: 0 };
  private stempel: string | null = null;
  private sudahSelesai = false;
  skala = 1;

  constructor(opsi: { judul: string; subjek: string; penulis: string; perekam?: Perekam }) {
    this.doc = new PDFDocument({
      autoFirstPage: false,
      bufferPages: true,
      margin: 0,
      font: jalurFont("R"),
      lang: "id-ID",
      displayTitle: true,
      info: { Title: bersihkanTeks(opsi.judul), Subject: bersihkanTeks(opsi.subjek), Author: bersihkanTeks(opsi.penulis), Creator: "Produksia" },
    } as PDFKit.PDFDocumentOptions) as DokumenPdf;
    this.perekam = opsi.perekam;
    this.doc.on("data", (b: Buffer) => this.potongan.push(b));
    for (const f of SEMUA_FONT) {
      this.doc.registerFont(f, jalurFont(f));
      this.doc.font(f);
      this.doc._fontFamilies[f] = this.doc._font;
      this.glyph.set(f, this.doc._font.font);
      this.ascender.set(f, this.doc._font.ascender / 1000);
    }
    this.doc.font("R");
  }

  mm(v: number): number {
    return v * PT_PER_MM;
  }

  px(v: number, s: number = this.skala): number {
    return this.mm((v * MM_FRAME * s) / LEBAR_FRAME_PX);
  }

  ukuranHuruf(px: number, s: number = this.skala): number {
    return Math.round(px * 0.24003 * s * 2) / 2;
  }

  get halamanKe(): number {
    return this.indeks + 1;
  }

  get jumlahHalaman(): number {
    return this.halaman.length;
  }

  get lebarKertas(): number {
    return this.mm(this.kertasSekarang().lebarMm);
  }

  get tinggiKertas(): number {
    return this.mm(this.kertasSekarang().tinggiMm);
  }

  private kertasSekarang(): Kertas {
    const h = this.halaman[this.indeks];
    if (!h) throw new Error("KanvasCetak: belum ada halaman (panggil halamanBaru dulu)");
    return h.kertas;
  }

  halamanBaru(kertas: Kertas, lapisan: Lapisan = {}): void {
    if (this.sudahSelesai) throw new Error("KanvasCetak sudah selesai");
    this.doc.addPage({ size: [this.mm(kertas.lebarMm), this.mm(kertas.tinggiMm)], margin: 0 });
    this.halaman.push({ kertas, lapisan });
    this.indeks = this.halaman.length - 1;
    if (this.perekam) this.perekam.halaman = this.halaman.length;
    this._y = this.area.atas;
    lapisan.belakang?.(this);
  }

  aturArea(area: { atas: number; bawah: number; kiri: number; kanan: number }): void {
    this.area = { ...area };
    this._y = area.atas;
  }

  get areaIsi(): { atas: number; bawah: number; kiri: number; kanan: number; lebar: number } {
    return { ...this.area, lebar: this.lebarKertas - this.area.kiri - this.area.kanan };
  }

  get y(): number {
    return this._y;
  }

  set y(v: number) {
    this._y = v;
  }

  sisa(): number {
    return this.tinggiKertas - this.area.bawah - this._y;
  }

  pastikanRuang(tinggi: number, opsi: { ketat?: boolean } = {}): boolean {
    if (this.sisa() >= tinggi - 0.01) return false;
    if (this.halamanKosong()) {
      if (opsi.ketat) throw new GalatIsiTerlaluTinggi();
      this.peringatan(`Isi setinggi ${tinggi.toFixed(1)} pt lebih tinggi dari area halaman ${this.halamanKe}`);
      return false;
    }
    const { kertas, lapisan } = this.halaman[this.indeks];
    this.halamanBaru(kertas, lapisan);
    return true;
  }

  halamanKosong(): boolean {
    return this._y <= this.area.atas + 0.01;
  }

  get tinggiArea(): number {
    return this.tinggiKertas - this.area.atas - this.area.bawah;
  }

  lanjutHalaman(): void {
    const { kertas, lapisan } = this.halaman[this.indeks] ?? {};
    if (!kertas) throw new Error("KanvasCetak: belum ada halaman (panggil halamanBaru dulu)");
    this.halamanBaru(kertas, lapisan);
  }

  peringatan(pesan: string): void {
    this.perekam?.peringatan.push(pesan);
  }

  private adaGlyph(font: Font): (c: number) => boolean {
    let cek = this.pemeriksaGlyph.get(font);
    if (!cek) {
      const f = this.glyph.get(font)!;
      const simpan = new Map<number, boolean>();
      cek = (c) => {
        let ada = simpan.get(c);
        if (ada === undefined) simpan.set(c, (ada = f.hasGlyphForCodePoint(c)));
        return ada;
      };
      this.pemeriksaGlyph.set(font, cek);
    }
    return cek;
  }

  private aturFont(font: Font, ukuran: number): void {
    this.doc.font(font).fontSize(ukuran);
  }

  private lebarTeks(teks: string, font: Font, ukuran: number, jarakHuruf: number): number {
    if (!teks) return 0;
    const simpan = teks.length <= 64;
    const kunci = simpan ? `${font}|${ukuran}|${jarakHuruf}|${teks}` : "";
    const ada = simpan ? this.simpananLebar.get(kunci) : undefined;
    if (ada !== undefined) return ada;
    this.aturFont(font, ukuran);
    const lebar = this.doc.widthOfString(teks, { characterSpacing: jarakHuruf });
    if (simpan) this.simpananLebar.set(kunci, lebar);
    return lebar;
  }

  private tinggiBaris(opsi: OpsiTeks): number {
    const t = opsi.tinggiBaris ?? 1;
    if (typeof t === "object") return t.pasti;
    this.aturFont("R", opsi.ukuran);
    return this.doc.currentLineHeight(true) * t;
  }

  private potongSegmen(isi: string | Segmen[], opsi: OpsiTeks): Potongan[] {
    const dasar = opsi.font ?? "R";
    const daftar = typeof isi === "string" ? [{ teks: isi }] : isi;
    return daftar.map((s) => {
      const font = fontSegmen(dasar, s);
      const teks = opsi.hurufBesar ? s.teks.toLocaleUpperCase("id-ID") : s.teks;
      const ukuran = typeof s.ukuran === "number" && Number.isFinite(s.ukuran) && s.ukuran > 0 ? s.ukuran : opsi.ukuran;
      return { teks: bersihkanTeks(teks, this.adaGlyph(font)), font, ukuran };
    });
  }

  private susunBaris(isi: string | Segmen[], opsi: OpsiTeks): BarisJadi[] {
    const jarak = opsi.jarakHuruf ?? 0;
    const inden = opsi.indenPertama ?? 0;
    const lebarPot = (p: Potongan) => this.lebarTeks(p.teks, p.font, p.ukuran, jarak) + (p.teks ? jarak : 0);
    const buatToken = (potongan: Potongan[], spasi: boolean): Token => ({ spasi, potongan, lebar: potongan.reduce((n, p) => n + lebarPot(p), 0) });

    const paragraf: Token[][] = [[]];
    let kata: Potongan[] = [];
    const tutupKata = () => {
      if (kata.length) paragraf[paragraf.length - 1].push(buatToken(kata, false));
      kata = [];
    };
    for (const p of this.potongSegmen(isi, opsi)) {
      for (const bagian of p.teks.split(/(\n| +)/)) {
        if (!bagian) continue;
        if (bagian === "\n") {
          tutupKata();
          paragraf.push([]);
        } else if (bagian[0] === " ") {
          tutupKata();
          paragraf[paragraf.length - 1].push(buatToken([{ teks: bagian, font: p.font, ukuran: p.ukuran }], true));
        } else {
          kata.push({ teks: bagian, font: p.font, ukuran: p.ukuran });
        }
      }
    }
    tutupKata();

    const hasil: BarisJadi[] = [];
    for (const token of paragraf) {
      let baris: Token[] = [];
      let lebar = 0;
      let pertama = true;
      const batas = () => opsi.lebar - (pertama ? inden : 0);
      const tutupBaris = (akhirParagraf: boolean) => {
        while (baris.length && baris[baris.length - 1].spasi) lebar -= baris.pop()!.lebar;
        hasil.push({ token: baris, lebar, akhirParagraf, inden: pertama ? inden : 0 });
        pertama = false;
        baris = [];
        lebar = 0;
      };
      const antre = [...token];
      while (antre.length) {
        const t = antre.shift()!;
        if (t.spasi) {
          if (baris.length) {
            baris.push(t);
            lebar += t.lebar;
          }
          continue;
        }
        if (lebar + t.lebar <= batas() + 0.01) {
          baris.push(t);
          lebar += t.lebar;
          continue;
        }
        if (baris.length) {
          tutupBaris(false);
          antre.unshift(t);
          continue;
        }
        const [muat, sisa] = this.potongKata(t, batas(), opsi);
        baris.push(muat);
        lebar += muat.lebar;
        tutupBaris(false);
        if (sisa) antre.unshift(sisa);
      }
      if (baris.length || !token.some((t) => !t.spasi)) tutupBaris(true);
      else if (hasil.length) hasil[hasil.length - 1].akhirParagraf = true;
    }
    if (hasil.length === 1 && hasil[0].token.length === 0 && paragraf.length === 1) return [];
    return hasil;
  }

  private potongKata(t: Token, batas: number, opsi: OpsiTeks): [Token, Token | null] {
    const jarak = opsi.jarakHuruf ?? 0;
    const huruf: Potongan[] = t.potongan.flatMap((p) => Array.from(p.teks).map((c) => ({ teks: c, font: p.font, ukuran: p.ukuran })));
    let lebar = 0;
    let n = 0;
    for (; n < huruf.length; n++) {
      const w = this.lebarTeks(huruf[n].teks, huruf[n].font, huruf[n].ukuran, jarak) + jarak;
      if (n > 0 && lebar + w > batas + 0.01) break;
      lebar += w;
    }
    const gabung = (daftar: Potongan[]): Token => {
      const potongan: Potongan[] = [];
      for (const h of daftar) {
        const akhir = potongan[potongan.length - 1];
        if (akhir && akhir.font === h.font && akhir.ukuran === h.ukuran) akhir.teks += h.teks;
        else potongan.push({ ...h });
      }
      return { spasi: false, potongan, lebar: potongan.reduce((s, p) => s + this.lebarTeks(p.teks, p.font, p.ukuran, jarak) + jarak, 0) };
    };
    return [gabung(huruf.slice(0, n)), n < huruf.length ? gabung(huruf.slice(n)) : null];
  }

  ukur(isi: string | Segmen[], opsi: OpsiTeks): { lebar: number; tinggi: number; jumlahBaris: number } {
    const baris = this.susunBaris(isi, opsi);
    return { lebar: baris.reduce((m, b) => Math.max(m, b.lebar + b.inden), 0), tinggi: baris.length * this.tinggiBaris(opsi), jumlahBaris: baris.length };
  }

  teks(isi: string | Segmen[], opsi: OpsiTeks): number {
    const baris = this.susunBaris(isi, opsi);
    return this.gambarBaris(opsi.rentang ? baris.slice(opsi.rentang.dari, opsi.rentang.sampai) : baris, opsi);
  }

  private gambarBaris(baris: BarisJadi[], opsi: OpsiTeks): number {
    const y0 = opsi.y ?? this._y;
    const tb = this.tinggiBaris(opsi);
    const jarak = opsi.jarakHuruf ?? 0;
    const warna = opsi.warna ?? "#000000";
    const rata = opsi.rata ?? "kiri";
    baris.forEach((b, i) => {
      const yb = y0 + i * tb;
      const ruang = opsi.lebar - b.inden;
      const jumlahSpasi = b.token.filter((t) => t.spasi).length;
      const tambahSpasi = rata === "rata" && !b.akhirParagraf && jumlahSpasi > 0 ? (ruang - b.lebar) / jumlahSpasi : 0;
      let x = opsi.x + b.inden + (rata === "tengah" ? (ruang - b.lebar) / 2 : rata === "kanan" ? ruang - b.lebar : 0);
      const xAwal = x;
      let ascender = 0;
      for (const t of b.token) {
        if (t.spasi) {
          x += t.lebar + tambahSpasi;
          continue;
        }
        for (const p of t.potongan) {
          if (!p.teks) continue;
          this.aturFont(p.font, p.ukuran);
          const geser = p.ukuran === opsi.ukuran ? 0 : this.ascender.get(p.font)! * (opsi.ukuran - p.ukuran);
          this.doc.fillColor(warna).text(p.teks, x, yb + geser, { lineBreak: false, characterSpacing: jarak });
          ascender = Math.max(ascender, this.ascender.get(p.font)!);
          x += this.lebarTeks(p.teks, p.font, p.ukuran, jarak) + jarak;
        }
      }
      if (opsi.garisBawah && b.token.length) {
        const yGaris = yb + ascender * opsi.ukuran + opsi.ukuran * 0.1;
        this.garis(xAwal, yGaris, xAwal + b.lebar + (tambahSpasi * jumlahSpasi), yGaris, { warna, tebal: Math.max(0.5, opsi.ukuran * 0.06) });
      }
      const campur = b.token.some((t) => t.potongan.some((p) => p.teks && p.ukuran !== opsi.ukuran));
      this.perekam?.teks.push({
        halaman: this.halamanKe,
        teks: b.token.map((t) => t.potongan.map((p) => p.teks).join("")).join(""),
        x: xAwal,
        y: yb,
        lebar: b.lebar,
        tinggi: tb,
        ukuran: opsi.ukuran,
        ...(campur ? { potongan: this.gabungUkuran(b.token.flatMap((t) => t.potongan.filter((p) => p.teks).map((p) => ({ teks: p.teks, ukuran: p.ukuran })))) } : {}),
      });
    });
    const tinggi = baris.length * tb;
    if (opsi.y === undefined) this._y += tinggi;
    return tinggi;
  }

  private gabungUkuran(daftar: { teks: string; ukuran: number }[]): { teks: string; ukuran: number }[] {
    const hasil: { teks: string; ukuran: number }[] = [];
    for (const p of daftar) {
      const akhir = hasil[hasil.length - 1];
      if (akhir && akhir.ukuran === p.ukuran) akhir.teks += p.teks;
      else hasil.push({ ...p });
    }
    return hasil;
  }

  private butir(b: BarisTeksCetak): { inden: number; penanda: string | null } {
    if (b.jenis === "butir") return { inden: this.mm(3), penanda: "•" };
    if (b.jenis === "subbutir") return { inden: this.mm(8), penanda: "▪" };
    return { inden: 0, penanda: null };
  }

  ukurBerbutir(daftar: BarisTeksCetak[], opsi: OpsiTeks): { lebar: number; tinggi: number; jumlahBaris: number } {
    let tinggi = 0;
    let lebar = 0;
    let jumlahBaris = 0;
    for (const b of daftar) {
      const { inden } = this.butir(b);
      const u = this.ukur(b.isi.map((p) => ({ teks: p.teks, tebal: p.tebal, ukuran: p.ukuran })), { ...opsi, lebar: opsi.lebar - inden, indenPertama: 0 });
      tinggi += u.tinggi;
      lebar = Math.max(lebar, u.lebar + inden);
      jumlahBaris += u.jumlahBaris;
    }
    return { lebar, tinggi, jumlahBaris };
  }

  teksBerbutir(daftar: BarisTeksCetak[], opsi: OpsiTeks): number {
    let y = opsi.y ?? this._y;
    let ke = 0;
    for (const b of daftar) {
      const { inden, penanda } = this.butir(b);
      const isi = b.isi.map((p) => ({ teks: p.teks, tebal: p.tebal, ukuran: p.ukuran }));
      const o: OpsiTeks = { ...opsi, x: opsi.x + inden, y, lebar: opsi.lebar - inden, indenPertama: 0, rentang: undefined };
      const n = opsi.rentang ? this.susunBaris(isi, o).length : 0;
      const dari = opsi.rentang ? Math.max(0, opsi.rentang.dari - ke) : 0;
      const sampai = opsi.rentang ? Math.min(n, opsi.rentang.sampai - ke) : Infinity;
      ke += n;
      if (opsi.rentang && sampai <= dari) continue;
      if (penanda && dari === 0) this.teks(penanda, { ...o, x: opsi.x + inden - this.mm(3), lebar: this.mm(3), rata: "kiri", garisBawah: false });
      y += this.teks(isi, opsi.rentang ? { ...o, rentang: { dari, sampai } } : o);
    }
    const tinggi = y - (opsi.y ?? this._y);
    if (opsi.y === undefined) this._y += tinggi;
    return tinggi;
  }

  teksMuat(isi: string, kotak: { x: number; y: number; w: number; h: number }, opsi: OpsiTeks & { ukuranMin: number; baris: number }): void {
    let ukuran = opsi.ukuran;
    const dasar = { ...opsi, x: kotak.x, lebar: kotak.w };
    const muat = (u: number) => {
      const hasil = this.ukur(isi, { ...dasar, ukuran: u });
      return hasil.jumlahBaris <= opsi.baris && hasil.tinggi <= kotak.h + 0.01;
    };
    while (ukuran - 0.5 >= opsi.ukuranMin && !muat(ukuran)) ukuran -= 0.5;
    const final = { ...dasar, ukuran };
    let baris = this.susunBaris(isi, final);
    const maks = Math.max(1, Math.min(opsi.baris, Math.floor((kotak.h + 0.01) / this.tinggiBaris(final))));
    if (baris.length > maks) {
      this.peringatan(`Teks dipotong agar muat di kotak: ${isi.slice(0, 40)}`);
      baris = baris.slice(0, maks);
      const akhir = baris[maks - 1];
      const elipsis: Token = { spasi: false, potongan: [{ teks: "…", font: opsi.font ?? "R", ukuran }], lebar: this.lebarTeks("…", opsi.font ?? "R", ukuran, opsi.jarakHuruf ?? 0) };
      while (akhir.token.length && akhir.lebar + elipsis.lebar > kotak.w) akhir.lebar -= akhir.token.pop()!.lebar;
      akhir.token.push(elipsis);
      akhir.lebar += elipsis.lebar;
      akhir.akhirParagraf = true;
    }
    const tinggi = baris.length * this.tinggiBaris(final);
    this.gambarBaris(baris, { ...final, y: kotak.y + Math.max(0, (kotak.h - tinggi) / 2) });
  }

  private gayaDash(g: GayaGaris): void {
    if (g.pola && (g.gaya ?? "penuh") !== "penuh") this.doc.dash(g.pola[0], { space: g.pola[1] });
    else if (g.gaya === "putus") this.doc.dash(g.tebal * 3, { space: g.tebal * 2 });
    else if (g.gaya === "titik") this.doc.dash(g.tebal, { space: g.tebal * 1.5 });
    else this.doc.undash();
  }

  garis(x1: number, y1: number, x2: number, y2: number, gaya: GayaGaris): void {
    this.doc.save();
    this.doc.lineWidth(gaya.tebal).strokeColor(gaya.warna);
    this.gayaDash(gaya);
    this.doc.moveTo(x1, y1).lineTo(x2, y2).stroke();
    this.doc.restore();
  }

  kotak(x: number, y: number, w: number, h: number, gaya: { isi?: string; garis?: GayaGaris & { sisi?: ("atas" | "bawah" | "kiri" | "kanan")[] } }): void {
    if (gaya.isi) {
      this.doc.save();
      this.doc.rect(x, y, w, h).fill(gaya.isi);
      this.doc.restore();
    }
    const g = gaya.garis;
    if (!g || g.tebal <= 0) return;
    const sisi = g.sisi ?? ["atas", "bawah", "kiri", "kanan"];
    if (sisi.length === 4 && (g.gaya ?? "penuh") === "penuh") {
      this.doc.save();
      this.doc.lineWidth(g.tebal).strokeColor(g.warna).undash();
      this.doc.rect(x, y, w, h).stroke();
      this.doc.restore();
      return;
    }
    if (sisi.includes("atas")) this.garis(x, y, x + w, y, g);
    if (sisi.includes("bawah")) this.garis(x, y + h, x + w, y + h, g);
    if (sisi.includes("kiri")) this.garis(x, y, x, y + h, g);
    if (sisi.includes("kanan")) this.garis(x + w, y, x + w, y + h, g);
  }

  lingkaran(cx: number, cy: number, r: number, gaya: { isi: string }): void {
    this.doc.save();
    this.doc.circle(cx, cy, r).fill(gaya.isi);
    this.doc.restore();
  }

  bentuk(langkah: ({ ke: [number, number] } | { garis: [number, number] } | { kurva: [number, number, number, number, number, number] })[], gaya: { isi: string }): void {
    this.doc.save();
    for (const l of langkah) {
      if ("ke" in l) this.doc.moveTo(...l.ke);
      else if ("garis" in l) this.doc.lineTo(...l.garis);
      else this.doc.bezierCurveTo(...l.kurva);
    }
    this.doc.closePath().fill(gaya.isi);
    this.doc.restore();
  }

  gambar(
    isi: Uint8Array | string,
    kotak: { x: number; y: number; w?: number; h?: number; muat?: [number, number]; rata?: "tengah" | "kiri" | "kanan"; opasitas?: number },
    slot?: string,
  ): { w: number; h: number } {
    const data = typeof isi === "string" ? this.bacaAset(isi) : isi;
    const gbr = this.bukaGambar(data);
    const putar = (gbr.orientation ?? 1) > 4;
    const lebarAsli = putar ? gbr.height : gbr.width;
    const tinggiAsli = putar ? gbr.width : gbr.height;
    let { x, y } = kotak;
    let w: number;
    let h: number;
    if (kotak.muat) {
      const [mw, mh] = kotak.muat;
      const s = Math.min(mw / lebarAsli, mh / tinggiAsli);
      w = lebarAsli * s;
      h = tinggiAsli * s;
      const rata = kotak.rata ?? "tengah";
      x += rata === "tengah" ? (mw - w) / 2 : rata === "kanan" ? mw - w : 0;
      y += (mh - h) / 2;
    } else if (kotak.w && kotak.h) {
      w = kotak.w;
      h = kotak.h;
    } else if (kotak.w) {
      w = kotak.w;
      h = (tinggiAsli * kotak.w) / lebarAsli;
    } else if (kotak.h) {
      h = kotak.h;
      w = (lebarAsli * kotak.h) / tinggiAsli;
    } else {
      w = lebarAsli;
      h = tinggiAsli;
    }
    this.doc.save();
    if (kotak.opasitas !== undefined && kotak.opasitas < 1) this.doc.opacity(kotak.opasitas);
    this.doc.image(gbr as unknown as Buffer, x, y, { width: w, height: h });
    this.doc.restore();
    this.perekam?.gambar.push({ halaman: this.halamanKe, slot: slot ?? null, x, y, w, h });
    return { w, h };
  }

  private bukaGambar(data: Uint8Array): GambarTerbuka {
    let gbr = this.gambarTerbuka.get(data);
    if (!gbr) {
      periksaGambar(data);
      gbr = this.doc.openImage(Buffer.from(data.buffer, data.byteOffset, data.byteLength));
      this.gambarTerbuka.set(data, gbr);
    }
    return gbr;
  }

  ukuranGambar(isi: Uint8Array | string): { lebar: number; tinggi: number } {
    const gbr = this.bukaGambar(typeof isi === "string" ? this.bacaAset(isi) : isi);
    const putar = (gbr.orientation ?? 1) > 4;
    return { lebar: putar ? gbr.height : gbr.width, tinggi: putar ? gbr.width : gbr.height };
  }

  private bacaAset(jalur: string): Uint8Array {
    const penuh = path.resolve(DIR_ASET_CETAK, jalur);
    if (penuh !== DIR_ASET_CETAK && !penuh.startsWith(DIR_ASET_CETAK + path.sep)) throw new Error("Gambar harus berada di src/aset-cetak");
    let data = this.isiBerkas.get(penuh);
    if (!data) {
      data = new Uint8Array(fs.readFileSync(penuh));
      this.isiBerkas.set(penuh, data);
    }
    return data;
  }

  stempelStatus(teks: string): void {
    this.stempel = teks;
  }

  private gambarStempel(): void {
    if (!this.stempel) return;
    const { lebarMm, tinggiMm } = this.kertasSekarang();
    const a5Potret = lebarMm < tinggiMm && lebarMm <= 148.5;
    const ukuran = 72 * (a5Potret ? 1748 / 2480 : 1);
    const teks = bersihkanTeks(this.stempel, this.adaGlyph("B"));
    const lebar = this.lebarTeks(teks, "B", ukuran, 0);
    this.aturFont("B", ukuran);
    const tinggi = this.doc.currentLineHeight();
    const cx = this.lebarKertas / 2;
    const cy = this.tinggiKertas / 2;
    this.doc.save();
    this.doc.fillColor("#DC2626").fillOpacity(0.15);
    this.doc.rotate(-35, { origin: [cx, cy] });
    this.doc.text(teks, cx - lebar / 2, cy - tinggi / 2, { lineBreak: false });
    this.doc.restore();
    this.perekam?.teks.push({ halaman: this.halamanKe, teks, x: cx - lebar / 2, y: cy - tinggi / 2, lebar, tinggi, ukuran });
  }

  async selesai(): Promise<Uint8Array> {
    if (this.sudahSelesai) throw new Error("KanvasCetak sudah selesai");
    if (this.halaman.length === 0) throw new Error("KanvasCetak: dokumen tanpa halaman");
    this.sudahSelesai = true;
    const dari = this.halaman.length;
    for (let i = 0; i < dari; i++) {
      this.doc.switchToPage(i);
      this.indeks = i;
      this.halaman[i].lapisan.depan?.(this, i + 1, dari);
      this.gambarStempel();
    }
    const akhir = new Promise<void>((lanjut, gagal) => {
      this.doc.on("end", () => lanjut());
      this.doc.on("error", gagal);
    });
    this.doc.end();
    await akhir;
    const isi = Buffer.concat(this.potongan);
    return new Uint8Array(isi.buffer, isi.byteOffset, isi.byteLength);
  }
}
