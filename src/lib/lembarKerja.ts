import { crc32, deflateRawSync, inflateRawSync } from "node:zlib";

/*
 * Baca dan tulis lembar kerja sederhana (CSV dan XLSX) tanpa pustaka luar, untuk impor data induk. Hanya lembar pertama
 * yang dibaca, isinya teks per sel (rumus dibaca hasil terakhirnya, gaya diabaikan). Angka tanggal Excel dikembalikan
 * sebagai teks angka; pemanggil yang tahu kolomnya tanggal mengubahnya lewat tanggalDariSerialExcel.
 */

export type Lembar = string[][];

const BATAS_UKURAN = 5 * 1024 * 1024;

// ---------- CSV ----------

/** CSV dengan pemisah koma atau titik koma (ditebak dari baris pertama), tanda kutip ganda, BOM dibuang. */
export function bacaCsv(teks: string): Lembar {
  const t = teks.replace(/^﻿/, "");
  const barisPertama = t.slice(0, t.search(/\r?\n|$/));
  const pemisah = (barisPertama.match(/;/g)?.length ?? 0) > (barisPertama.match(/,/g)?.length ?? 0) ? ";" : ",";
  const hasil: Lembar = [];
  let baris: string[] = [];
  let sel = "";
  let dalamKutip = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (dalamKutip) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          sel += '"';
          i++;
        } else dalamKutip = false;
      } else sel += c;
      continue;
    }
    if (c === '"') dalamKutip = true;
    else if (c === pemisah) {
      baris.push(sel);
      sel = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      baris.push(sel);
      hasil.push(baris);
      baris = [];
      sel = "";
    } else sel += c;
  }
  if (sel !== "" || baris.length) {
    baris.push(sel);
    hasil.push(baris);
  }
  return hasil;
}

function selCsv(v: string): string {
  return /[",;\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/** CSV berpemisah koma dengan BOM, supaya Excel membaca huruf non ASCII dengan benar. */
export function buatCsv(lembar: Lembar): string {
  return "﻿" + lembar.map((b) => b.map(selCsv).join(",")).join("\r\n") + "\r\n";
}

// ---------- ZIP (cukup untuk XLSX) ----------

/** Batas total isi zip yang boleh diurai untuk satu berkas XLSX (perlindungan zip bomb, temuan tinjau T1 no. 5). */
export const BATAS_TERURAI = 20 * 1024 * 1024;

/**
 * Indeks isi zip tanpa mengurai apa pun. `ambil(nama)` mengurai satu bagian saat dibutuhkan, dengan jatah ukuran
 * terurai bersama untuk seluruh berkas, jadi bagian yang tidak dibaca (gambar, lembar lain) tidak pernah diurai.
 */
function bacaZip(buf: Buffer, batasTerurai = BATAS_TERURAI): { ambil: (nama: string) => Buffer | undefined } {
  // End of Central Directory dicari dari belakang (komentar zip boleh ada)
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("Berkas bukan XLSX yang sah (struktur zip tidak dikenali)");
  const jumlah = buf.readUInt16LE(eocd + 10);
  let pos = buf.readUInt32LE(eocd + 16);
  const indeks = new Map<string, { metode: number; ukuranTekan: number; offsetLokal: number }>();
  for (let n = 0; n < jumlah; n++) {
    if (pos + 46 > buf.length || buf.readUInt32LE(pos) !== 0x02014b50) throw new Error("Berkas XLSX rusak (direktori zip)");
    const metode = buf.readUInt16LE(pos + 10);
    const ukuranTekan = buf.readUInt32LE(pos + 20);
    const panjangNama = buf.readUInt16LE(pos + 28);
    const panjangEkstra = buf.readUInt16LE(pos + 30);
    const panjangKomentar = buf.readUInt16LE(pos + 32);
    const offsetLokal = buf.readUInt32LE(pos + 42);
    const nama = buf.subarray(pos + 46, pos + 46 + panjangNama).toString("utf8");
    pos += 46 + panjangNama + panjangEkstra + panjangKomentar;
    indeks.set(nama, { metode, ukuranTekan, offsetLokal });
  }
  let sisa = batasTerurai;
  return {
    ambil(nama) {
      const e = indeks.get(nama);
      if (!e) return undefined;
      if (e.offsetLokal + 30 > buf.length || buf.readUInt32LE(e.offsetLokal) !== 0x04034b50) throw new Error("Berkas XLSX rusak (header lokal)");
      const mulai = e.offsetLokal + 30 + buf.readUInt16LE(e.offsetLokal + 26) + buf.readUInt16LE(e.offsetLokal + 28);
      const data = buf.subarray(mulai, mulai + e.ukuranTekan);
      let hasil: Buffer;
      if (e.metode === 0) hasil = Buffer.from(data);
      else if (e.metode === 8) {
        try {
          hasil = inflateRawSync(data, { maxOutputLength: Math.max(1, sisa) });
        } catch {
          throw new Error(`Isi berkas XLSX terlalu besar setelah diurai (maksimal ${BATAS_TERURAI / 1024 / 1024} MB) atau rusak`);
        }
      } else return undefined; // metode lain (jarang di XLSX) tidak didukung
      sisa -= hasil.length;
      if (sisa < 0) throw new Error(`Isi berkas XLSX terlalu besar setelah diurai (maksimal ${BATAS_TERURAI / 1024 / 1024} MB)`);
      return hasil;
    },
  };
}

export function buatZip(berkas: { nama: string; isi: Buffer }[]): Buffer {
  const lokal: Buffer[] = [];
  const pusat: Buffer[] = [];
  let offset = 0;
  for (const b of berkas) {
    const nama = Buffer.from(b.nama, "utf8");
    const tekan = deflateRawSync(b.isi);
    const crc = crc32(b.isi);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0);
    h.writeUInt16LE(20, 4);
    h.writeUInt16LE(0x0800, 6); // nama UTF-8
    h.writeUInt16LE(8, 8);
    h.writeUInt32LE(crc, 14);
    h.writeUInt32LE(tekan.length, 18);
    h.writeUInt32LE(b.isi.length, 22);
    h.writeUInt16LE(nama.length, 26);
    lokal.push(h, nama, tekan);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(20, 4);
    c.writeUInt16LE(20, 6);
    c.writeUInt16LE(0x0800, 8);
    c.writeUInt16LE(8, 10);
    c.writeUInt32LE(crc, 16);
    c.writeUInt32LE(tekan.length, 20);
    c.writeUInt32LE(b.isi.length, 24);
    c.writeUInt16LE(nama.length, 28);
    c.writeUInt32LE(offset, 42);
    pusat.push(c, nama);
    offset += 30 + nama.length + tekan.length;
  }
  const ukuranPusat = pusat.reduce((t, b) => t + b.length, 0);
  const e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0);
  e.writeUInt16LE(berkas.length, 8);
  e.writeUInt16LE(berkas.length, 10);
  e.writeUInt32LE(ukuranPusat, 12);
  e.writeUInt32LE(offset, 16);
  return Buffer.concat([...lokal, ...pusat, e]);
}

// ---------- XLSX ----------

function uraiEntitas(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_, k: string) => {
    if (k[0] === "#") return String.fromCodePoint(k[1] === "x" ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10));
    return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[k] ?? "";
  });
}

function amankanXml(s: string): string {
  // karakter kendali selain tab/baris baru tidak sah di XML
  return s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Semua teks <t> di dalam potongan XML, digabung (rich text punya beberapa <r><t>). */
function teksT(xml: string): string {
  let hasil = "";
  for (const m of xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>|<t(?:\s[^>]*)?\/>/g)) hasil += uraiEntitas(m[1] ?? "");
  return hasil;
}

/** "AB12" -> indeks kolom 0-based (27). */
function indeksKolom(ref: string): number {
  const huruf = /^[A-Z]+/.exec(ref)?.[0] ?? "A";
  let n = 0;
  for (const h of huruf) n = n * 26 + (h.charCodeAt(0) - 64);
  return n - 1;
}

/** Lembar pertama berkas XLSX sebagai teks per sel. */
export function bacaXlsx(buf: Buffer): Lembar {
  if (buf.length > BATAS_UKURAN) throw new Error("Berkas terlalu besar (maksimal 5 MB)");
  // hanya workbook, relasinya, lembar pertama, dan sharedStrings yang diurai
  const zip = bacaZip(buf);
  const teks = (n: string) => zip.ambil(n)?.toString("utf8");
  // lembar pertama menurut workbook.xml lalu relasinya; cadangan sheet1.xml
  let jalurLembar = "xl/worksheets/sheet1.xml";
  const wb = teks("xl/workbook.xml");
  const rel = teks("xl/_rels/workbook.xml.rels");
  const rid = wb ? /<sheet\b[^>]*\br:id="([^"]+)"/.exec(wb)?.[1] : undefined;
  if (rid && rel) {
    const target = new RegExp(`<Relationship\\b[^>]*\\bId="${rid}"[^>]*\\bTarget="([^"]+)"`).exec(rel)?.[1] ?? new RegExp(`<Relationship\\b[^>]*\\bTarget="([^"]+)"[^>]*\\bId="${rid}"`).exec(rel)?.[1];
    if (target) jalurLembar = target.startsWith("/") ? target.slice(1) : `xl/${target.replace(/^\.\//, "")}`;
  }
  const lembar = teks(jalurLembar);
  if (!lembar) throw new Error("Lembar kerja pertama tidak ditemukan di berkas XLSX");
  const bersama: string[] = [];
  const ss = teks("xl/sharedStrings.xml");
  if (ss) for (const m of ss.matchAll(/<si>([\s\S]*?)<\/si>/g)) bersama.push(teksT(m[1]));

  const hasil: Lembar = [];
  for (const mb of lembar.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)) {
    const nomor = Number(/\br="(\d+)"/.exec(mb[1])?.[1] ?? hasil.length + 1) - 1;
    const baris: string[] = [];
    for (const mc of mb[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const atribut = mc[1];
      const ref = /\br="([A-Z]+\d+)"/.exec(atribut)?.[1];
      const jenis = /\bt="([^"]+)"/.exec(atribut)?.[1];
      const dalam = mc[2] ?? "";
      const v = /<v>([\s\S]*?)<\/v>/.exec(dalam)?.[1];
      let nilai = "";
      if (jenis === "s") nilai = bersama[Number(v)] ?? "";
      else if (jenis === "inlineStr") nilai = teksT(/<is>([\s\S]*?)<\/is>/.exec(dalam)?.[1] ?? "");
      else if (jenis === "b") nilai = v === "1" ? "TRUE" : "FALSE";
      else nilai = uraiEntitas(v ?? "");
      baris[ref ? indeksKolom(ref) : baris.length] = nilai;
    }
    hasil[nomor] = Array.from(baris, (x) => x ?? "");
  }
  return Array.from(hasil, (b) => b ?? []);
}

function hurufKolom(i: number): string {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

/** XLSX satu lembar, semua sel teks (inlineStr), baris pertama tebal sebagai kepala kolom. */
export function buatXlsx(lembar: Lembar, namaLembar = "Data"): Buffer {
  const baris = lembar
    .map((b, r) => `<row r="${r + 1}">${b.map((v, c) => `<c r="${hurufKolom(c)}${r + 1}" t="inlineStr"${r === 0 ? ' s="1"' : ""}><is><t xml:space="preserve">${amankanXml(v)}</t></is></c>`).join("")}</row>`)
    .join("");
  const lebar = (lembar[0] ?? []).map((_, c) => `<col min="${c + 1}" max="${c + 1}" width="${Math.min(40, Math.max(12, ...lembar.map((b) => (b[c] ?? "").length + 2)))}" customWidth="1"/>`).join("");
  const xml = (s: string) => Buffer.from(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n${s}`, "utf8");
  return buatZip([
    { nama: "[Content_Types].xml", isi: xml(`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`) },
    { nama: "_rels/.rels", isi: xml(`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`) },
    { nama: "xl/workbook.xml", isi: xml(`<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${amankanXml(namaLembar)}" sheetId="1" r:id="rId1"/></sheets></workbook>`) },
    { nama: "xl/_rels/workbook.xml.rels", isi: xml(`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`) },
    { nama: "xl/styles.xml", isi: xml(`<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>`) },
    { nama: "xl/worksheets/sheet1.xml", isi: xml(`<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${lebar ? `<cols>${lebar}</cols>` : ""}<sheetData>${baris}</sheetData></worksheet>`) },
  ]);
}

/** Angka seri tanggal Excel (sistem 1900) ke "YYYY-MM-DD"; null bila bukan angka seri yang wajar. */
export function tanggalDariSerialExcel(teks: string): string | null {
  if (!/^\d{4,6}(\.\d+)?$/.test(teks)) return null;
  const n = Math.floor(Number(teks));
  if (n < 1 || n > 2958465) return null;
  const t = new Date(Date.UTC(1899, 11, 30) + n * 86400000);
  return t.toISOString().slice(0, 10);
}

/** CSV atau XLSX menurut tanda tangan isi (zip = XLSX), bukan menurut nama berkas. */
export function bacaLembarKerja(buf: Buffer): Lembar {
  if (buf.length > BATAS_UKURAN) throw new Error("Berkas terlalu besar (maksimal 5 MB)");
  if (buf.length >= 4 && buf.readUInt32LE(0) === 0x04034b50) return bacaXlsx(buf);
  return bacaCsv(buf.toString("utf8"));
}
