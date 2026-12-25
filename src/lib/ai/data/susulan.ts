import { periodeSebelum, sandingkan, type Waktu } from "@/lib/ai/periodeData";
import { bacaBentuk, type JenisNama, type Kalimat, type Terbaca } from "@/lib/ai/bentukData";
import { SIFAT } from "@/lib/ai/alatData";
import { REKANAN, type Panggilan } from "@/lib/ai/data/isianData";
import type { Cakupan, Konteks } from "@/lib/ai/data/konteksData";
import { SEUMUR, waktuDari, waktuPas, setahun } from "@/lib/ai/data/periodeTanya";
import { saring } from "@/lib/ai/data/hasilAlat";
import { jenisCari } from "@/lib/ai/data/jawabIsian";

const POTONG = (x: Kalimat, dari: number, sampai = x.tok.length): Kalimat => { const tok = x.tok.slice(dari, sampai); return { ...x, tok, s: tok.map((t) => t.k).join(" ") }; };

export const KATA_RUJUK = /^(?:itu|tadi|tersebut|tsb|barusan)$/;
const YANG_DITUNJUK: Record<string, JenisNama> = { acara: "acara", klien: "klien", vendor: "vendor", barang: "barang", rancangan: "rancangan" };
type Rujukan = { x: Kalimat; jenis: JenisNama[] };
const NYA_BIASA = new Set("punya hanya biasanya akhirnya sebenarnya seharusnya harusnya semestinya mestinya rupanya misalnya sepertinya kayaknya umumnya nanya tanya".split(" "));
export const KATA_SEBAB = new Set("kenapa mengapa knp kok bisa jadi turun naik menurun meningkat anjlok merosot jeblok melonjak drop membaik memburuk berubah tinggi rendah besar kecil banget sekali makin semakin penyebab penyebabnya sebab alasan alasannya jelaskan karena gitu begitu segitu".split(" "));
export const berNya = (k: string) => /ny[ae]h?$/.test(k.replace(/([a-z])\1+$/, "$1")) && !NYA_BIASA.has(k);
export function bacaRujukan(x: Kalimat, w: Waktu, jenisLalu?: JenisNama): Rujukan {
  const jenis: JenisNama[] = [], buang = new Set<number>();
  x.tok.forEach((t, i) => {
    if (berNya(w.kata[t.a].k) && jenisLalu && YANG_DITUNJUK[t.k] === jenisLalu) { jenis.push(YANG_DITUNJUK[t.k]); buang.add(i); }
    if (!KATA_RUJUK.test(t.k)) return;
    buang.add(i);
    let j = i - 1;
    if (x.tok[j]?.k === "yang") buang.add(j--);
    const benda = x.tok[j]?.k ?? "";
    if (YANG_DITUNJUK[benda]) { jenis.push(YANG_DITUNJUK[benda]); buang.add(j); }
    else if (/^(?:perusahaan|pt)$/.test(benda)) buang.add(j);
    if (buang.has(j) && /^(?:di|pada|untuk)$/.test(x.tok[j - 1]?.k ?? "")) buang.add(j - 1);
  });
  return { x: buang.size ? saring(x, (_, i) => !buang.has(i)) : x, jenis };
}

export type Susulan = { baca: Terbaca[]; kata: Waktu["kata"]; w: Waktu; lain: Partial<Panggilan> };
export type Warisan = Cakupan & Pick<Konteks, "dasar">;
const AWALAN_SUSULAN = /^(?:(?:kalau|terus|dan|yang|untuk|di|punya|khusus) )+/;
const TENTANG_BENDA: ReadonlySet<string> = new Set(["stok", "vendor_barang", "rancangan", "menunggu_persetujuan"]);

export function gantiSatuHal(x: Kalimat, w: Waktu, lalu: Warisan, kini: string): { c: Panggilan; w: Waktu } | null {
  const c: Panggilan = { ...lalu.panggilan }, awalan = x.s.match(AWALAN_SUSULAN)?.[0] ?? "", inti = x.s.slice(awalan.length).replace(/(?: (?:gimana|berapa|saja))+$/, "");
  const lama = waktuDari(lalu.periode), baru = w.periode.length ? w : lama, sendiri = !!lalu.panggilan.cari;
  if (inti === "sekarang") return SIFAT[c.alat].waktu === "titik" && c.fokus !== "akan_jatuh_tempo" && c.bagi !== "bulan" && lama.periode.length ? { c: { ...c, banding: "tidak" }, w: waktuDari([]) } : null;
  if (/^dibanding(?: dengan)? W$/.test(inti)) {
    const [p] = lama.periode;
    if (p && !setahun(p) && w.periode.length === 1 && setahun(w.periode[0])) {
      const sama = periodeSebelum(p, "tahun_sebelumnya", kini), tahun = w.periode[0].dari.slice(0, 4);
      if (sama.dari.slice(0, 4) !== tahun || sama.sampai.slice(0, 4) !== tahun) return null;
      w = { ...w, sisa: w.sisa.filter((y) => y !== w.periode[0].label), periode: waktuDari([sama]).periode };
    }
    const q = w.periode.length === 2 ? w : { ...w, sisa: w.sisa.filter((y) => y !== w.periode[0]?.label), periode: sandingkan([p, ...w.periode].filter(Boolean).sort((a, b) => (a.dari < b.dari ? -1 : 1)), kini) };
    return c.daftar || c.bagi !== "tidak" || c.banding !== "tidak" || lama.periode.length !== 1 || q.periode.length !== 2 || q.sisa.length || q.periode[0].dari === q.periode[1].dari || setahun(q.periode[0]) !== setahun(q.periode[1]) || SIFAT[c.alat].waktu === "kini" || c.fokus === "akan_jatuh_tempo" ? null : { c, w: q };
  }
  if (w.sisa.length || w.periode.length > 1 || w.banding !== "tidak") return null;
  if (/^(?:W|(?:W )?[PK]|[PK] W)$/.test(inti)) {
    const pt = /P/.test(inti) ? x.pt[0] : /K/.test(inti) ? "aktif" : null;
    if (pt && (sendiri || c.bagi === "perusahaan")) return null;
    if (/W/.test(inti)) c.banding = "tidak";
    return { c: pt ? { ...c, perusahaan: pt } : c, w: baru };
  }
  if (/^dibanding(?: dengan)? [PK]$/.test(inti)) {
    const antara = [c.perusahaan, x.pt[0] ?? "aktif"];
    return sendiri || c.daftar || c.bagi !== "tidak" || REKANAN.has(c.alat) || lama.periode.length > 1 || !SIFAT[c.alat].perPerusahaan ? null : { c: { ...c, bagi: "perusahaan", perusahaan: "aktif", banding: "tidak", antara }, w: lama };
  }
  if (inti === "S") return sendiri || c.bagi === "perusahaan" ? null : { c: { ...c, perusahaan: "semua" }, w: lama };
  const bagi = inti.match(/^tiap (bulan|perusahaan|pt)(?: W)?$/)?.[1];
  if (bagi) return sendiri || c.antara || c.daftar || SIFAT[c.alat].waktu === "kini" || SEUMUR.has(c.alat) ? null : { c: { ...c, bagi: bagi === "bulan" ? "bulan" : "perusahaan", banding: "tidak", syarat: undefined }, w: baru };
  const urut = inti.match(/^(terbesar|terkecil)$/)?.[1];
  if (urut) return (c.daftar || c.bagi !== "tidak") && !c.syarat && c.fokus !== "rugi" ? { c: { ...c, urut: urut as "terbesar" }, w: lama } : null;
  if (/^siapa(?: yang)? (?:terbesar|terkecil)$/.test(x.s)) return REKANAN.has(c.alat) && !sendiri && !c.daftar && c.bagi === "tidak" && c.fokus !== "akan_jatuh_tempo" ? { c: { ...c, daftar: true, urut: x.s.endsWith("terkecil") ? "terkecil" : "terbesar" }, w: lama } : null;
  if (/^(?:sudah )?(?:lewat jatuh tempo|telat(?: bayar| dibayar)?)$/.test(inti)) return REKANAN.has(c.alat) ? { c: { ...c, fokus: "jatuh_tempo" }, w: waktuDari([]) } : null;
  if (/^(?:akrual|(?:basis )?kas)$/.test(inti) && c.alat === "laba_rugi") return { c: { ...c, basis: inti === "akrual" ? "akrual" : "kas" }, w: lama };
  return null;
}

export function wariskan(r: Rujukan, w: Waktu, lalu: Warisan): Susulan | null {
  const c = lalu.panggilan, jenis = c.cari ? jenisCari(c) : undefined;
  if (w.sisa.length || r.jenis.some((j) => j !== jenis)) return null;
  if (c.cari && !jenis && c.alat !== "saldo_kas") return null;
  let x = POTONG(r.x, (r.x.s.match(/^(?:(?:kalau|terus|dan) )+/)?.[0] ?? "").split(" ").length - 1);
  const menyambung = /^(?:yang|jatuh tempo|harus|akan)(?: |$)/.test(x.s) && REKANAN.has(c.alat);
  if (menyambung) x = { ...x, tok: [{ k: c.alat, a: x.tok[0].a, z: x.tok[0].a }, ...x.tok], s: `${c.alat} ${x.s}` };
  const pakaiW = x.tok.some((t) => /^(?:W|sekarang)$/.test(t.k)), pakaiPt = x.tok.some((t) => /^[PKS]$/.test(t.k));
  if (c.cari && jenis && pakaiPt) return null;
  const kata = [...w.kata], baru: Terbaca[] = [], tulis = waktuTertulis(lalu, w, pakaiW);
  const cocok = (y: Kalimat, bernama: boolean) => bacaBentuk(y, (b) => !!b.nama === bernama && waktuPas(b, pakaiW ? w : { ...tulis, kata: w.kata }, y, !pakaiW));
  if (c.cari && jenis) {
    const awal = kata.length, nama = c.cari.toLowerCase().split(/[\s]+/).filter(Boolean);
    kata.push(...nama.map((k) => ({ k, pakai: false }) as Waktu["kata"][number]));
    const inti = saring(x, (k) => !/^(?:W|sekarang|berapa|gimana|saja)$/.test(k) && !(k === "persen" && /margin/.test(x.s))), ekor = x.tok.filter((t) => t.k === "W"), tokNama = nama.map((k, i) => ({ k, a: awal + i, z: awal + i }));
    const sebut = { klien: ["klien", "dari klien", "ke klien"], vendor: ["vendor", "ke vendor", "dari vendor"], acara: ["acara", "dari acara"], barang: ["barang"], akun: [], rancangan: ["rancangan"] }[jenis] as string[];
    for (const s of [...sebut, ""]) {
      const sisip = [...s.split(" ").filter(Boolean).map((k) => ({ k, a: awal, z: awal })), ...tokNama], tok = menyambung ? [x.tok[0], ...sisip, ...x.tok.slice(1)] : [...inti.tok, ...sisip, ...ekor], y: Kalimat = { ...x, tok, s: tok.map((t) => t.k).join(" ") };
      baru.push(...cocok(y, true).map((b) => ({ ...b, isi: b.isi.filter((i) => i.jenis === jenis) })).filter((b) => b.isi.length && b.nama![0] === awal && b.nama![1] === kata.length - 1));
      if (baru.length) break;
    }
    if (!baru.length && jenis === "acara" && /^(?=.*\bklien\b)(?=.*\bbayar\b)(?!.*\b(?:belum|utang|telat|siapa|mana)\b)/.test(x.s)) baru.push({ id: "acara: diterima", isi: [{ alat: "proyek", fokus: "diterima", jenis }], nama: [awal, kata.length - 1], pemilik: "aktif" } as Terbaca);
  } else baru.push(...cocok(x, false));
  const [b] = baru;
  if (!b || b.kedua || b.antara || b.duaWaktu) return null;
  if (!pakaiW && lalu.periode.length && b.isi.some((i) => SIFAT[i.alat].waktu !== SIFAT[c.alat].waktu && (SIFAT[c.alat].waktu === "titik" || c.fokus === "akan_jatuh_tempo"))) return null;
  if (!pakaiW && c.fokus === "akan_jatuh_tempo" && b.isi.some((i) => !REKANAN.has(i.alat))) return null;
  if (b.isi.some((y) => y.alat !== c.alat && (TENTANG_BENDA.has(c.alat) || (c.daftar && (REKANAN.has(c.alat) || REKANAN.has(y.alat)))))) return null;
  const [i] = b.isi, lain: Partial<Panggilan> = pakaiPt ? {} : { perusahaan: c.perusahaan }, berbagi = c.bagi !== "tidak" || c.daftar || c.banding !== "tidak" || !!c.status || lalu.periode.length > 1;
  if (berbagi && (b.isi.length > 1 || c.syarat || c.status)) return null;
  if (berbagi && !i.daftar && !i.bagi) {
    if (c.daftar) { if (!(REKANAN.has(c.alat) && REKANAN.has(i.alat) && i.fokus === "total") || pakaiW) return null; Object.assign(lain, { daftar: true, urut: c.urut, batas: c.batas }); }
    else {
      const sejenis = SIFAT[c.alat].waktu === SIFAT[i.alat].waktu && SIFAT[i.alat].perPerusahaan && !SEUMUR.has(i.alat);
      if (!sejenis || (c.antara && (pakaiPt || REKANAN.has(i.alat)))) return null;
      Object.assign(lain, { bagi: c.bagi, urut: c.urut, ...(c.antara ? { antara: c.antara, jajar: c.jajar } : {}), ...(pakaiW ? {} : { banding: c.banding }) });
    }
  }
  if (REKANAN.has(c.alat) && REKANAN.has(i.alat) && i.fokus === "total" && c.fokus !== "total") lain.fokus = c.fokus;
  if (lalu.dasar && !lain.basis) { if (i.alat === "laba_rugi" || i.alat === "laba_proyek") lain.basis = lalu.dasar; else if (lalu.dasar === "kas" && i.alat === "penjualan") return null; }
  return { baca: baru, kata, w: pakaiW ? w : tulis, lain };
}
const waktuTertulis = (lalu: Warisan, w: Waktu, pakaiW: boolean): Waktu => (pakaiW ? w : { ...waktuDari(lalu.periode), kata: w.kata });
