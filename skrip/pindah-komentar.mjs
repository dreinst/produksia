import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const akar = path.resolve(import.meta.dirname, "..");
const hanyaCek = process.argv.includes("--cek");
const folderCatatan = "docs/kode";

const dikecualikan = [/^prisma\/migrations\//, /^src\/prisma-klien\//, /^node_modules\//, /^\.windsurf\//, /^docs\//];

const polaPenanda = /^\s*(eslint-disable|eslint-enable|eslint\s|global\s|@ts-expect-error|@ts-ignore|@ts-nocheck|@ts-check|prettier-ignore|webpack[A-Z]|turbopack[A-Z]|[#@]__PURE__|@vitest-environment|@jsx|istanbul\s|c8\s|shellcheck\s)/;

const polaRahasia = [
  /(kata ?sandi|password|passwd|token|secret|api[ _-]?key)\s*=\s*\S/i,
  /\b(sk|ghp|gho|xoxb)[-_][A-Za-z0-9]{16,}/,
  /(?<!\d)(?!62812345)(?!0812345)(\+?62|0)8[1-9]\d{7,11}(?!\d)/,
  /[A-Za-z0-9._%+-]+@(gmail|yahoo|outlook|hotmail|icloud)\.[a-z.]+/i,
];

const area = [
  ["basis-data", /^prisma\//],
  ["leo", /leo/i],
  ["deploy", /^(deploy\/|\.github\/|Dockerfile|docker-compose|\.dockerignore|\.gitignore)|\.sh$/],
  ["hak-akses", /hak-?akses|otentikasi|pengguna|kata-?sandi|katasandi|identitas|\/masuk|profil|proxy|middleware|sesi/i],
  ["persetujuan", /persetujuan|pengajuan|verifikasi|kunci/i],
  ["dokumen-dan-cetak", /cetak|pdf|kop|nomor|penomoran|berkas|dokumen|lembarKerja|lembar-kerja|tata-?letak|terbilang|foto|lampiran/i],
  ["akuntansi", /akuntansi|jurnal|buku-?besar|bagan|laporan|pajak|pph|tutup-?buku|kurs|mata-?uang|kas|rekening|rekonsiliasi|prive|bagi-?hasil|aset|arus|selisih|setoran|mutasi|saldo|keuangan|target|uang|pendapatan|diskon|nilai/i],
  ["penjualan", /penjualan|faktur|penawaran|termin|pelanggan|kwitansi|invoice/i],
  ["pembelian", /pembelian|pemasok|vendor|pesanan/i],
  ["persediaan", /persediaan|stok|gudang|barang|peminjaman|kerusakan|konsumsi|opname|antrean/i],
  ["proyek", /proyek|anggaran|rab|event|grade|katalog|alokasi|sinkron|penugasan/i],
  ["sdm", /sdm|gaji|karyawan|payroll|absen/i],
  ["pemasaran-dan-crm", /pemasaran|crm|iklan|konten|desain|lead|mitra|whatsapp/i],
  ["pemberitahuan", /notifikasi|pengingat/i],
  ["data-induk-dan-perusahaan", /data-?induk|dataInduk|perusahaan|lingkup|rekanan|integrasi/i],
  ["tampilan", /\.css$|komponen|beranda|menu|layout|loading|error|bilah|kerangka|filter|daftar|cari/i],
];

function namaArea(berkas) {
  const uji = /^skrip\/(uji|asap|tebak|leo|periksa|data-uji|beban|banding)/.test(berkas);
  const ketemu = area.find(([, pola]) => pola.test(berkas))?.[0] ?? "umum";
  if (uji) return `skrip-uji-${ketemu}`;
  if (berkas.startsWith("skrip/") && ketemu !== "deploy") return "skrip-data";
  return ketemu;
}

function jenisBerkas(berkas) {
  const nama = path.basename(berkas);
  if (/\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/.test(nama)) return "ts";
  if (nama.endsWith(".prisma")) return "prisma";
  if (nama.endsWith(".css")) return "css";
  if (nama.endsWith(".sh")) return "sh";
  if (/\.ya?ml$/.test(nama)) return "yml";
  if (/^(Dockerfile.*|Caddyfile|\.gitignore|\.dockerignore|\.env.*\.example)$/.test(nama)) return "baris";
  if (/\.(conf|ini|service|timer|toml)$/.test(nama)) return "baris";
  return null;
}

const rentang = (awal, akhir, lain = {}) => ({ awal, akhir, ...lain });

function pindaiTs(berkas, teks) {
  const jenis = berkas.endsWith("x") ? ts.ScriptKind.TSX : /\.[mc]?js$/.test(berkas) ? ts.ScriptKind.JS : ts.ScriptKind.TS;
  const sumber = ts.createSourceFile(berkas, teks, ts.ScriptTarget.Latest, true, jenis);
  const temuan = new Map();
  const teksJsx = [];
  const ekspresiKosong = [];
  const deklarasi = [];
  const catat = (daftar) => {
    for (const k of daftar ?? []) temuan.set(k.pos, rentang(k.pos, k.end));
  };
  const jelajah = (simpul) => {
    if (simpul.kind >= ts.SyntaxKind.FirstJSDocNode && simpul.kind <= ts.SyntaxKind.LastJSDocNode) return;
    if (simpul.kind === ts.SyntaxKind.JsxText) {
      teksJsx.push(rentang(simpul.pos, simpul.end));
      return;
    }
    if (ts.isJsxExpression(simpul) && !simpul.expression) ekspresiKosong.push(rentang(simpul.getStart(sumber), simpul.end));
    const nama = namaDeklarasi(simpul, sumber);
    if (nama) deklarasi.push(rentang(simpul.getStart(sumber), simpul.end, { nama }));
    const anak = simpul.getChildren(sumber);
    if (anak.length === 0) {
      catat(ts.getLeadingCommentRanges(teks, simpul.pos));
      catat(ts.getTrailingCommentRanges(teks, simpul.end));
    }
    anak.forEach(jelajah);
  };
  jelajah(sumber);
  const komentar = [...temuan.values()]
    .filter((k) => !teksJsx.some((j) => k.awal >= j.awal && k.awal < j.akhir))
    .filter((k) => !(k.awal === 0 && teks.startsWith("#!")))
    .sort((a, b) => a.awal - b.awal);
  for (const k of komentar) {
    const bungkus = ekspresiKosong.find((e) => k.awal > e.awal && k.akhir < e.akhir);
    if (bungkus) k.bungkus = bungkus;
  }
  return { komentar, deklarasi };
}

function namaDeklarasi(simpul, sumber) {
  if (ts.isVariableStatement(simpul)) return simpul.declarationList.declarations[0]?.name.getText(sumber).replace(/\s+/g, " ").slice(0, 60);
  const bernama =
    ts.isFunctionDeclaration(simpul) || ts.isClassDeclaration(simpul) || ts.isInterfaceDeclaration(simpul) ||
    ts.isTypeAliasDeclaration(simpul) || ts.isEnumDeclaration(simpul) || ts.isMethodDeclaration(simpul) ||
    ts.isPropertySignature(simpul) || ts.isPropertyDeclaration(simpul) || ts.isEnumMember(simpul) ||
    ts.isPropertyAssignment(simpul) || ts.isModuleDeclaration(simpul);
  return bernama ? simpul.name?.getText(sumber) : undefined;
}

function pindaiPrisma(teks) {
  const komentar = [];
  const deklarasi = [];
  let posisi = 0;
  let blok = null;
  for (const baris of teks.split("\n")) {
    let kutip = false;
    let kode = baris;
    for (let i = 0; i < baris.length; i++) {
      if (kutip) {
        if (baris[i] === "\\") i++;
        else if (baris[i] === '"') kutip = false;
      } else if (baris[i] === '"') kutip = true;
      else if (baris.startsWith("//", i)) {
        komentar.push(rentang(posisi + i, posisi + baris.length));
        kode = baris.slice(0, i);
        break;
      }
    }
    const buka = kode.match(/^\s*(model|enum|generator|datasource|type|view)\s+(\w+)/);
    const awalKode = posisi + baris.length - baris.trimStart().length;
    if (buka) blok = rentang(awalKode, teks.length, { nama: buka[2] });
    else if (blok && /^\s*}/.test(kode)) {
      deklarasi.push({ ...blok, akhir: posisi + baris.length });
      blok = null;
    } else {
      const kolom = blok && kode.match(/^\s*(@{0,2}\w+)/);
      if (kolom) deklarasi.push(rentang(awalKode, posisi + baris.length, { nama: kolom[1] }));
    }
    posisi += baris.length + 1;
  }
  return { komentar, deklarasi };
}

function pindaiCss(teks) {
  const komentar = [];
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (c === '"' || c === "'") {
      for (i++; i < teks.length && teks[i] !== c && teks[i] !== "\n"; i++) if (teks[i] === "\\") i++;
    } else if (c === "/" && teks[i + 1] === "*") {
      const tutup = teks.indexOf("*/", i + 2);
      const akhir = tutup < 0 ? teks.length : tutup + 2;
      komentar.push(rentang(i, akhir));
      i = akhir - 1;
    }
  }
  return { komentar, deklarasi: [] };
}

function pindaiSh(teks, geser = 0) {
  const komentar = [];
  const deklarasi = [];
  const tumpukan = [{ mode: "kode", kurung: 0 }];
  let antreanHeredoc = [];
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    const atas = tumpukan[tumpukan.length - 1];
    if (c === "\\" && atas.mode !== "tunggal") {
      i++;
      continue;
    }
    if (atas.mode === "tunggal") {
      if (c === "'") tumpukan.pop();
      continue;
    }
    if (atas.mode === "ansi") {
      if (c === "'") tumpukan.pop();
      continue;
    }
    if (c === "$" && teks[i + 1] === "(") {
      tumpukan.push({ mode: "kode", kurung: 0, sub: true, aritmetika: teks[i + 2] === "(" });
      i++;
      continue;
    }
    if (c === "$" && teks[i + 1] === "{") {
      tumpukan.push({ mode: "parameter" });
      i++;
      continue;
    }
    if (atas.mode === "parameter") {
      if (c === "}") tumpukan.pop();
      else if (c === '"') tumpukan.push({ mode: "ganda" });
      else if (c === "'") tumpukan.push({ mode: "tunggal" });
      continue;
    }
    if (atas.mode === "ganda") {
      if (c === '"') tumpukan.pop();
      continue;
    }
    if (c === "$" && teks[i + 1] === "'") {
      tumpukan.push({ mode: "ansi" });
      i++;
    } else if (c === "'") tumpukan.push({ mode: "tunggal" });
    else if (c === '"') tumpukan.push({ mode: "ganda" });
    else if (c === "(") atas.kurung++;
    else if (c === ")") {
      if (atas.kurung > 0) atas.kurung--;
      else if (atas.sub) tumpukan.pop();
    } else if (c === "#" && (i === 0 || /[\s;|&()]/.test(teks[i - 1])) && !atas.aritmetika) {
      if (i === 0 && geser === 0 && teks[1] === "!") {
        i = teks.indexOf("\n", i) - 1;
        continue;
      }
      let akhir = teks.indexOf("\n", i);
      if (akhir < 0) akhir = teks.length;
      komentar.push(rentang(geser + i, geser + akhir));
      i = akhir - 1;
    } else if (c === "<" && teks[i + 1] === "<" && teks[i + 2] !== "<" && teks[i - 1] !== "<" && !atas.aritmetika) {
      const m = teks.slice(i).match(/^<<(-?)\s*(\\?)(["']?)([A-Za-z_][\w-]*)\3/);
      if (m) {
        antreanHeredoc.push({ kata: m[4], tab: m[1] === "-" });
        i += m[0].length - 1;
      }
    } else if (c === "\n" && antreanHeredoc.length) {
      let posisi = i + 1;
      for (const h of antreanHeredoc) {
        while (posisi < teks.length) {
          let akhir = teks.indexOf("\n", posisi);
          if (akhir < 0) akhir = teks.length;
          const baris = teks.slice(posisi, akhir);
          posisi = akhir + 1;
          if ((h.tab ? baris.replace(/^\t+/, "") : baris) === h.kata) break;
        }
      }
      antreanHeredoc = [];
      i = posisi - 2;
    }
  }
  for (const m of teks.matchAll(/^(?:function\s+)?([A-Za-z_][\w-]*)\s*\(\)\s*\{[\s\S]*?^\}/gm)) {
    deklarasi.push(rentang(geser + m.index, geser + m.index + m[0].length, { nama: m[1] }));
  }
  return { komentar, deklarasi };
}

function pindaiYml(teks) {
  const komentar = [];
  const deklarasi = [];
  const baris = teks.split("\n");
  const awalBaris = [];
  baris.reduce((p, b) => (awalBaris.push(p), p + b.length + 1), 0);
  for (let n = 0; n < baris.length; n++) {
    const b = baris[n];
    const kunci = b.match(/^(\s*)(?:- )?([\w.-]+):/);
    if (kunci) deklarasi.push(rentang(awalBaris[n] + b.length - b.trimStart().length, awalBaris[n] + b.length, { nama: kunci[2] }));
    let kutip = "";
    let potong = b.length;
    for (let i = 0; i < b.length; i++) {
      if (kutip) {
        if (kutip === '"' && b[i] === "\\") i++;
        else if (b[i] === kutip) kutip = "";
      } else if ((b[i] === '"' || b[i] === "'") && (i === 0 || /[\s[{,:]/.test(b[i - 1]))) kutip = b[i];
      else if (b[i] === "#" && (i === 0 || /\s/.test(b[i - 1]))) {
        komentar.push(rentang(awalBaris[n] + i, awalBaris[n] + b.length));
        potong = i;
        break;
      }
    }
    const balok = b.slice(0, potong).match(/^(\s*)(- )?([\w.-]+):\s*[|>][+-]?\d*\s*$/);
    if (!balok) continue;
    const inden = balok[1].length + (balok[2]?.length ?? 0);
    let m = n + 1;
    while (m < baris.length && (baris[m].trim() === "" || baris[m].length - baris[m].trimStart().length > inden)) m++;
    if ((balok[3] === "run" || balok[3] === "script") && m > n + 1) {
      const isi = baris.slice(n + 1, m).join("\n");
      komentar.push(...pindaiSh(isi, awalBaris[n + 1]).komentar);
    }
    n = m - 1;
  }
  return { komentar, deklarasi };
}

function pindaiBaris(berkas, teks) {
  const komentar = [];
  const titikKoma = /\.(ini|conf)$/.test(berkas);
  const dockerfile = path.basename(berkas).startsWith("Dockerfile");
  let posisi = 0;
  let heredoc = null;
  for (const baris of teks.split("\n")) {
    const rapi = baris.trimStart();
    if (heredoc) {
      if (baris.trim() === heredoc) heredoc = null;
    } else {
      const pembuka = dockerfile && baris.match(/<<-?["']?([A-Za-z_]\w*)/);
      if (pembuka) heredoc = pembuka[1];
      const petunjuk = dockerfile && /^#\s*(syntax|escape|check)\s*=/.test(rapi);
      if (!petunjuk && (rapi.startsWith("#") || (titikKoma && rapi.startsWith(";")))) {
        komentar.push(rentang(posisi + baris.length - rapi.length, posisi + baris.length));
      }
    }
    posisi += baris.length + 1;
  }
  return { komentar, deklarasi: [] };
}

function pindai(jenis, berkas, teks) {
  if (jenis === "ts") return pindaiTs(berkas, teks);
  if (jenis === "prisma") return pindaiPrisma(teks);
  if (jenis === "css") return pindaiCss(teks);
  if (jenis === "sh") return pindaiSh(teks);
  if (jenis === "yml") return pindaiYml(teks);
  return pindaiBaris(berkas, teks);
}

function isiKomentar(mentah) {
  if (mentah.startsWith("/*")) {
    const baris = mentah.replace(/^\/\*+!?/, "").replace(/\*+\/$/, "").split("\n");
    const bersih = baris.map((b, i) => (i === 0 ? b.trim() : b.replace(/^\s*\*(?!\*)\s?/, "").trimEnd()));
    const inden = Math.min(...bersih.slice(1).filter((b) => b.trim()).map((b) => b.length - b.trimStart().length), 99);
    return bersih.map((b, i) => (i === 0 ? b : b.slice(inden))).join("\n").replace(/^\n+|\n+$/g, "");
  }
  return mentah.replace(/^(\/\/+|#+|;+) ?/, "").trimEnd();
}

function penandaRingkas(jenis, mentah) {
  if (/^\/\/\/\s*<(reference|amd)/.test(mentah)) return mentah;
  if (jenis !== "ts" && jenis !== "sh" && jenis !== "yml") return null;
  const isi = isiKomentar(mentah);
  if (!polaPenanda.test(isi)) return null;
  let inti = isi.trim();
  const ts_ = inti.match(/^@ts-(expect-error|ignore|nocheck|check)/);
  if (ts_) inti = ts_[1] === "expect-error" ? `${ts_[0]} uji-tipe` : ts_[0];
  else if (/^eslint/.test(inti)) inti = inti.split(/\s--\s/)[0].trim();
  if (mentah.startsWith("/*")) return `/* ${inti} */`;
  return `${mentah.startsWith("#") ? "#" : "//"} ${inti}`;
}

const awalBarisDi = (teks, p) => teks.lastIndexOf("\n", p - 1) + 1;
const akhirBarisDi = (teks, p) => {
  const n = teks.indexOf("\n", p);
  return n < 0 ? teks.length : n;
};

function labelDan(teks, butir, deklarasi, semua) {
  const awal = awalBarisDi(teks, butir.awal);
  let jangkar;
  if (teks.slice(awal, butir.awal).replace(/[\s{]/g, "")) {
    jangkar = awal + teks.slice(awal).search(/\S/);
  } else {
    let p = butir.akhir;
    for (;;) {
      while (p < teks.length && /[\s}]/.test(teks[p])) p++;
      const lain = semua.find((k) => k.awal <= p && k.akhir > p);
      if (!lain) break;
      p = lain.akhir;
    }
    jangkar = p;
  }
  let kode = teks.slice(jangkar, akhirBarisDi(teks, jangkar));
  for (const k of [...semua].reverse()) {
    if (k.awal >= jangkar && k.awal < jangkar + kode.length) kode = kode.slice(0, k.awal - jangkar);
  }
  kode = kode.trim().slice(0, 110).replace(/(?<!\d)(\+?62|0)8\d{7,11}(?!\d)/g, "<nomor>");
  if (polaRahasia.some((p) => p.test(kode))) kode = "";
  const lingkup = deklarasi
    .filter((d) => d.awal <= jangkar && jangkar < d.akhir)
    .sort((a, b) => b.akhir - b.awal - (a.akhir - a.awal))
    .map((d) => d.nama);
  if (!lingkup.length && /^(import\s|["']use |#!|set -)/.test(kode)) return { label: "Berkas", kode: "" };
  return { label: lingkup.slice(-3).join(" > ") || "Tingkat berkas", kode };
}

function kelompokkan(teks, komentar) {
  const hasil = [];
  for (const k of komentar) {
    const mentah = teks.slice(k.awal, k.akhir);
    const sebarisSendiri = !teks.slice(awalBarisDi(teks, k.awal), k.awal).trim();
    const gabungan = !mentah.startsWith("/*") && sebarisSendiri;
    const sebelum = hasil[hasil.length - 1];
    if (gabungan && sebelum?.gabungan && /^[ \t]*\n[ \t]*$/.test(teks.slice(sebelum.akhir, k.awal))) {
      sebelum.akhir = k.akhir;
      sebelum.isi.push(isiKomentar(mentah));
      sebelum.jumlah++;
    } else hasil.push({ awal: k.awal, akhir: k.akhir, gabungan, isi: [isiKomentar(mentah)], jumlah: 1 });
  }
  return hasil;
}

function hapus(teks, suntingan) {
  const urut = suntingan.sort((a, b) => a.awal - b.awal);
  const padu = [];
  for (const s of urut) {
    const sebelum = padu[padu.length - 1];
    if (sebelum && (s.awal < sebelum.akhir || (!sebelum.ganti && !s.ganti && /^[ \t]*$/.test(teks.slice(sebelum.akhir, s.awal))))) {
      sebelum.akhir = Math.max(sebelum.akhir, s.akhir);
    } else padu.push({ ...s });
  }
  let hasil = teks;
  for (const s of padu.reverse()) {
    let { awal, akhir } = s;
    const ab = awalBarisDi(hasil, awal);
    const kb = akhirBarisDi(hasil, akhir);
    const depan = hasil.slice(ab, awal);
    const belakang = hasil.slice(akhir, kb);
    let ganti = s.ganti ?? "";
    if (!s.ganti) {
      if (!depan.trim() && !belakang.trim()) {
        awal = ab;
        akhir = kb < hasil.length ? kb + 1 : kb;
        ganti = "\u0000\n";
      } else if (!belakang.trim()) {
        awal = ab + depan.trimEnd().length;
        akhir = kb;
      } else if (!depan.trim()) {
        akhir += belakang.length - belakang.trimStart().length;
      } else if (/\s$/.test(depan) && /^\s/.test(belakang)) akhir += 1;
      else if (/\s$/.test(depan) && /^[),;\]]/.test(belakang)) awal = ab + depan.trimEnd().length;
      else if (/[([{]$/.test(depan)) akhir += belakang.length - belakang.trimStart().length;
      else if (!/\s$/.test(depan) && !/^[\s),;\]]/.test(belakang)) ganti = " ";
    }
    hasil = hasil.slice(0, awal) + ganti + hasil.slice(akhir);
  }
  return rapikan(hasil);
}

function rapikan(teks) {
  const keluar = [];
  let bekas = false;
  for (const baris of teks.split("\n")) {
    if (baris === "\u0000") {
      bekas = true;
      continue;
    }
    if (bekas) {
      const akhir = keluar.length ? keluar[keluar.length - 1] : "";
      const kosong = !baris.trim();
      if (kosong && (!akhir.trim() || /[{([]\s*$/.test(akhir))) continue;
      if (/^\s*[})\]]/.test(baris)) while (keluar.length && !keluar[keluar.length - 1].trim()) keluar.pop();
      bekas = false;
    }
    keluar.push(baris);
  }
  if (bekas) while (keluar.length && !keluar[keluar.length - 1].trim()) keluar.pop();
  let hasil = keluar.join("\n");
  if (teks.endsWith("\n") && hasil && !hasil.endsWith("\n")) hasil += "\n";
  return hasil;
}

function keluaranTs(berkas, teks) {
  return ts.transpileModule(teks, {
    fileName: berkas.replace(/\.d(?=\.[mc]?ts$)/, ""),
    compilerOptions: { removeComments: true, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext },
  }).outputText;
}

function proses(berkas, jenis) {
  const teks = readFileSync(path.join(akar, berkas), "utf8");
  const { komentar, deklarasi } = pindai(jenis, berkas, teks);
  const suntingan = [];
  const dipindah = [];
  const hitung = { temuan: 0, dicatat: 0, penanda: 0, penandaDicatat: 0, ditahan: 0 };
  const sisa = [];
  const calon = [];
  for (const k of komentar) {
    const mentah = teks.slice(k.awal, k.akhir);
    const ringkas = penandaRingkas(jenis, mentah);
    if (ringkas === mentah) {
      hitung.penanda++;
      continue;
    }
    sisa.push(teks.slice(0, k.awal).split("\n").length);
    hitung.temuan++;
    if (ringkas) {
      hitung.penanda++;
      suntingan.push({ awal: k.awal, akhir: k.akhir, ganti: ringkas });
      if (polaRahasia.some((p) => p.test(mentah))) hitung.ditahan++;
      else {
        hitung.penandaDicatat++;
        dipindah.push({ ...labelDan(teks, k, deklarasi, komentar), teks: isiKomentar(mentah), jumlah: 0 });
      }
      continue;
    }
    suntingan.push(k.bungkus ? { ...k.bungkus } : { awal: k.awal, akhir: k.akhir });
    calon.push(k);
  }
  for (const g of kelompokkan(teks, calon)) {
    const isi = g.isi.join("\n");
    if (polaRahasia.some((p) => p.test(isi))) {
      hitung.ditahan += g.jumlah;
      continue;
    }
    hitung.dicatat += g.jumlah;
    dipindah.push({ ...labelDan(teks, g, deklarasi, komentar), teks: isi, jumlah: g.jumlah, awal: g.awal });
  }
  const baru = suntingan.length ? hapus(teks, suntingan) : teks;
  const bedaKeluaran = jenis === "ts" && baru !== teks && keluaranTs(berkas, teks) !== keluaranTs(berkas, baru);
  return { teks, baru, dipindah, hitung, sisa, bedaKeluaran };
}

const awalanButir = /^(\s*)([-*•]|\d{1,2}[.)]|[a-z]\)|\(\d{1,2}\))\s+(.*)$/;

function barisBlok(baris, inden) {
  return baris.trim() && (inden >= 2 || /^\s*\|.*\|/.test(baris) || /\S {3,}\S/.test(baris) || /[┌┐└┘├┤│─]{2,}/.test(baris) || /^[^.:;]{1,60} = [^.]{0,60}[-+×÷*/−][^.]{0,60}$/.test(baris));
}

function pecahBlok(teks) {
  const blok = [];
  let jeda = true;
  for (const baris of teks.split("\n")) {
    const inden = baris.length - baris.trimStart().length;
    const akhir = blok[blok.length - 1];
    const butir = baris.match(awalanButir);
    if (!baris.trim()) {
      if (akhir?.jenis === "kode" && !jeda) akhir.baris.push("");
      jeda = true;
      continue;
    }
    const nomorSah = butir && (!/^\d/.test(butir[2]) || jeda || akhir?.jenis === "butir" || /^1[.)]$/.test(butir[2]) || /:$/.test(akhir?.baris.at(-1) ?? ""));
    if (nomorSah && !(akhir?.jenis === "kode" && inden >= 2 && akhir.inden < inden)) blok.push({ jenis: "butir", inden, tanda: butir[2], baris: [butir[3]] });
    else if (akhir?.jenis === "butir" && !jeda && (inden > akhir.inden || (/^[a-z(]/.test(baris) && !/[.:]$/.test(akhir.baris.at(-1))))) akhir.baris.push(baris.trim());
    else if (barisBlok(baris, inden)) {
      if (akhir?.jenis === "kode") akhir.baris.push(baris);
      else blok.push({ jenis: "kode", inden, baris: [baris] });
    } else if (akhir?.jenis === "teks" && !jeda) akhir.baris.push(baris.trim());
    else blok.push({ jenis: "teks", inden, baris: [baris.trim()] });
    jeda = false;
  }
  return blok;
}

const amankan = (teks) => teks.split(/(`[^`]*`)/).map((bagian, i) => (i % 2 ? bagian : bagian.replace(/[<*]/g, "\\$&"))).join("");

function isiButir(teks) {
  const hasil = [];
  let kepala = "";
  let sebelum = "";
  const blok = pecahBlok(teks);
  blok.forEach((b, i) => {
    if (i === 0 && (b.jenis === "teks" || (blok.length === 1 && b.jenis === "kode" && b.baris.length === 1))) kepala = amankan(b.baris.join(" ").trim());
    else if (b.jenis === "butir") {
      if (sebelum !== "butir") hasil.push("");
      const tanda = /^\d{1,2}[.)]$/.test(b.tanda) ? b.tanda : /^[-*•]$/.test(b.tanda) ? "-" : `- ${b.tanda}`;
      hasil.push(`  ${tanda} ${amankan(b.baris.join(" "))}`);
    } else if (b.jenis === "kode") {
      while (b.baris.at(-1) === "") b.baris.pop();
      const pagar = "`".repeat(Math.max(3, ...[...b.baris.join("\n").matchAll(/`+/g)].map((m) => m[0].length + 1)));
      hasil.push("", `  ${pagar}text`, ...b.baris.map((x) => (x ? `  ${x}` : "")), `  ${pagar}`);
    } else hasil.push("", `  ${amankan(b.baris.join(" "))}`);
    sebelum = b.jenis;
  });
  return { kepala, sisa: hasil.join("\n") };
}

function kutipKode(kode) {
  const pagar = "`".repeat(Math.max(1, ...[...kode.matchAll(/`+/g)].map((m) => m[0].length + 1)));
  const sela = pagar.length > 1 ? " " : "";
  return `${pagar}${sela}${kode}${sela}${pagar}`;
}

export function susunButir({ label, kode, teks }) {
  const nama = label.split(" > ").filter((n) => !/^[[{]/.test(n));
  const bernama = nama.length && !["Berkas", "Tingkat berkas", "run", "script"].includes(nama.at(-1));
  const tempat = bernama ? `\`${nama.join(" > ")}\`` : kode && !/^(import\s|["']use )/.test(kode) ? `Pada ${kutipKode(kode)}` : "Berkas";
  const { kepala, sisa } = isiButir(teks);
  return `- ${tempat}:${kepala ? ` ${kepala}` : ""}${sisa ? `\n${sisa}` : ""}`;
}

export const sidik = (teks) => teks.replace(/^\s*`{3,}(text)?$/gm, "").replace(/[^\p{L}\p{N}<>=+%]/gu, "");

export const tanpaTempat = (butir) => butir.replace(/^- (Pada (`+).*?\2|`[^`]*`|Berkas):/, "");

export function uraiCatatan(isi) {
  const bagian = [];
  const kepala = [];
  let pagar = "";
  for (const baris of isi.split("\n")) {
    const akhir = bagian[bagian.length - 1];
    const m = baris.match(/^\s*(`{3,})(text)?$/);
    if (m) {
      if (!pagar) pagar = m[1];
      else if (m[1] === pagar) pagar = "";
    }
    if (!pagar && baris.startsWith("## ")) bagian.push({ berkas: baris.slice(3), butir: [] });
    else if (!akhir) kepala.push(baris);
    else if (baris.startsWith("- ")) akhir.butir.push(baris);
    else if (akhir.butir.length) akhir.butir[akhir.butir.length - 1] += `\n${baris}`;
  }
  for (const b of bagian) b.butir = b.butir.map((x) => x.replace(/\n+$/, ""));
  return { kepala: kepala.join("\n"), bagian };
}

export function rangkaiCatatan(nama, ringkasan, bagian) {
  const daftarBerkas = bagian.map((b) => `- \`${b.berkas}\``).join("\n");
  const isi = bagian.map((b) => `## ${b.berkas}\n\n${b.butir.join("\n")}`).join("\n\n");
  return `# Catatan kode: ${nama.split("-").join(" ")}\n\n${ringkasan}\n\nBerkas yang dibahas:\n\n${daftarBerkas}\n\n${isi}\n`;
}

function tulisCatatan(berkas, butir) {
  const nama = namaArea(berkas);
  const tujuan = path.join(akar, folderCatatan, `${nama}.md`);
  const lama = existsSync(tujuan) ? uraiCatatan(readFileSync(tujuan, "utf8")) : { kepala: "", bagian: [] };
  const ringkasan = lama.kepala.split("Berkas yang dibahas:")[0].replace(/^# .*$/m, "").trim() ||
    `Catatan dari kode area ${nama.split("-").join(" ")}. Isinya aturan, alasan, dan peringatan untuk berkas di daftar berikut.`;
  let bagian = lama.bagian.find((b) => b.berkas === berkas);
  const sudahAda = new Set((bagian?.butir ?? []).map((b) => sidik(tanpaTempat(b))));
  const tambahan = butir
    .sort((a, z) => (a.awal ?? 0) - (z.awal ?? 0))
    .map(susunButir)
    .filter((b) => !sudahAda.has(sidik(tanpaTempat(b))));
  if (!tambahan.length) return;
  if (!bagian) lama.bagian.push((bagian = { berkas, butir: [] }));
  bagian.butir.push(...tambahan);
  mkdirSync(path.dirname(tujuan), { recursive: true });
  writeFileSync(tujuan, rangkaiCatatan(nama, ringkasan, lama.bagian));
}

function jalankan() {
  const daftar = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: akar, encoding: "utf8", maxBuffer: 1 << 26 })
    .split("\0")
    .filter((b) => b && !dikecualikan.some((p) => p.test(b)) && jenisBerkas(b))
    .filter((b) => existsSync(path.join(akar, b)) && lstatSync(path.join(akar, b)).isFile())
    .sort();

  const total = { berkas: daftar.length, berubah: 0, temuan: 0, dicatat: 0, penanda: 0, penandaDicatat: 0, ditahan: 0 };
  const pelanggaran = [];
  const gagal = [];
  const berkasDitahan = [];

  for (const berkas of daftar) {
    const hasil = proses(berkas, jenisBerkas(berkas));
    for (const [k, v] of Object.entries(hasil.hitung)) total[k] += v;
    if (hasil.sisa.length) pelanggaran.push(`${berkas}: baris ${hasil.sisa.join(", ")}`);
    if (hasil.hitung.ditahan) berkasDitahan.push(berkas);
    if (hanyaCek) continue;
    if (hasil.bedaKeluaran) {
      gagal.push(berkas);
      continue;
    }
    if (hasil.dipindah.length) tulisCatatan(berkas, hasil.dipindah);
    if (hasil.baru !== hasil.teks) {
      writeFileSync(path.join(akar, berkas), hasil.baru);
      total.berubah++;
    }
  }

  if (hanyaCek) {
    if (pelanggaran.length) {
      console.error(pelanggaran.join("\n"));
      console.error(`\n${total.temuan} komentar masih ada di ${pelanggaran.length} berkas. Jalankan: node skrip/pindah-komentar.mjs`);
      process.exit(1);
    }
    console.log(`Bersih: ${total.berkas} berkas diperiksa, ${total.penanda} penanda alat dibiarkan.`);
  } else {
    console.log(JSON.stringify(total));
    if (berkasDitahan.length) console.log(`Komentar tidak disalin karena tampak memuat rahasia atau data pribadi:\n${berkasDitahan.join("\n")}`);
    if (gagal.length) {
      console.error(`Tidak diubah karena hasil transpile berbeda, periksa dengan tangan:\n${gagal.join("\n")}`);
      process.exit(1);
    }
  }
}

if (process.argv[1] === import.meta.filename) jalankan();
