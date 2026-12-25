import { D, format } from "@/lib/uang";
import { samaTanggal, tanggalLengkap, type PeriodeData } from "@/lib/ai/periodeData";
import type { Kalimat } from "@/lib/ai/bentukData";
import { bersihNama, rp, SIFAT, type Baris, type Fakta, type IsiAlat } from "@/lib/ai/alatData";
import type { PrismaClient } from "@/prisma-klien/client";
import { jalankanAlat, type HakBaca, type SumberSesi } from "@/lib/ai/data/hakData";
import { REKANAN, type Jalan, type TabelLeo, type Panggilan } from "@/lib/ai/data/isianData";
import { SEUMUR, type Tolak, type HasilPeriode } from "@/lib/ai/data/periodeTanya";

const kecil = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const besar = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const sebut = (f: Fakta) => {
  const [n, satuan] = f.teks.split(" "), label = kecil(f.label);
  return f.satuan === "" && satuan && label.startsWith(satuan) ? `${n} ${label}` : `${label} ${f.teks}`;
};
const NAMA_URUT = { terbesar: "terbesar", terkecil: "terkecil", terbaru: "terbaru", terlama: "terlama" } as const;

export function selisih(baru: Fakta, lama: Fakta, label: string): string {
  if (baru.angka === null || lama.angka === null) return `Untuk ${label} ${lama.teks}, jadi belum bisa dibandingkan.`;
  const beda = D(baru.angka).minus(lama.angka), rugi = baru.angka < 0 || lama.angka < 0, arah = beda.gt(0) ? (rugi ? "Membaik" : "Naik") : rugi ? "Memburuk" : "Turun";
  if (beda.isZero()) return `Sama dengan ${label.replace(/^per /, "")}.`;
  if (baru.satuan === "%") return `${arah} ${format(beda.abs().toDecimalPlaces(2))} poin dari ${lama.teks} pada ${label}.`;
  if (baru.satuan !== "Rp") return `${arah} ${format(beda.abs())} dari ${lama.teks} pada ${label}.`;
  const persen = lama.angka > 0 ? ` (${format(beda.abs().div(lama.angka).mul(100).toDecimalPlaces(1))}%)` : "";
  return `${arah} ${rp(beda.abs())}${persen} dari ${lama.teks} pada ${label.replace(/^per /, "")}.`;
}

function urutkan(baris: Baris[], urut: Panggilan["urut"]): Baris[] {
  const waktu = (urut === "terbaru" || urut === "terlama") && baris.some((b) => b.waktu !== undefined);
  return baris.filter((b) => !waktu || b.waktu !== undefined).sort((a, b) => (waktu ? (urut === "terbaru" ? b.waktu! - a.waktu! : a.waktu! - b.waktu!) : urut === "terkecil" ? a.nilai - b.nilai : b.nilai - a.nilai));
}

export type HasilAlat = { kalimat: string[]; catatan: string[]; tabel?: TabelLeo; sumber: { label: string; href: string }; utama: Fakta | null; belumBisa?: string; tafsir: string; berangka: boolean };
const tanpaTafsir = { tafsir: "", berangka: false };

export async function kerjakan(sesi: SumberSesi, klien: PrismaClient, c: Panggilan, h: HakBaca, waktunya: Exclude<HasilPeriode, Tolak>, kini: string, namanya: string[] = [], jalannya: Jalan[] = []): Promise<HasilAlat> {
  const sifat = SIFAT[c.alat], perusahaanId = c.perusahaan === "aktif" ? h.aktif : c.perusahaan === "semua" ? null : c.perusahaan;
  const namaPt = (id: string | null) => (id === null ? "semua perusahaan" : (h.daftar.find((p) => p.id === id)?.nama ?? id));
  const periode = waktunya.xs, perPt = c.bagi === "perusahaan" && sifat.perPerusahaan && h.daftar.length > 1;
  const jalan: { label: string; pt: string | null; periode: PeriodeData }[] = perPt ? (c.antara?.length ? h.daftar.filter((p) => c.antara!.includes(p.id)) : h.daftar).map((p) => ({ label: p.nama, pt: p.id, periode: periode.at(-1)! })) : periode.map((x) => ({ label: x.label, pt: sifat.perPerusahaan ? perusahaanId : h.aktif, periode: x }));
  const hasil: { label: string; dari: string; isi: IsiAlat; href: string; f: Fakta | undefined }[] = [];
  for (const j of jalan) {
    const r = await jalankanAlat(sesi, klien, c.alat, c, j.pt, j.periode, kini);
    jalannya.push({ alat: c.alat, fokus: c.fokus, cari: c.cari, pt: j.pt, dari: j.periode.dari, sampai: j.periode.sampai });
    hasil.push({ label: j.label, dari: j.periode.dari, ...r, f: r.isi.fakta[c.fokus] ?? Object.values(r.isi.fakta)[0] });
  }
  const tolak = hasil.find((x) => x.isi.belumBisa)?.isi.belumBisa;
  if (tolak) return { kalimat: [], catatan: [], sumber: { label: sifat.halaman, href: hasil[0].href }, utama: null, belumBisa: tolak, ...tanpaTafsir };
  const akhir = hasil.at(-1)!, waktu = akhir.isi.waktu ?? (sifat.waktu === "rentang" ? tanggalLengkap(jalan.at(-1)!.periode) : jalan.at(-1)!.periode.label), pt = sifat.perPerusahaan ? namaPt(perusahaanId) : "di semua RAB yang bisa kamu buka";
  const perBulan = !perPt && c.bagi === "bulan" && jalan.length > 2;
  const asli = akhir.isi.sumber ?? { label: sifat.halaman, href: akhir.href }, sumber = { label: asli.label, href: perBulan ? `${asli.href.replace(/dari=[\d-]+/, `dari=${jalan[0].periode.dari}`)}${c.alat === "laba_rugi" ? "&tampilan=bulanan" : ""}` : asli.href }, catatan: string[] = akhir.isi.catatan ? [akhir.isi.catatan] : [];
  if (waktunya.bawaan && sifat.waktu === "rentang" && !SEUMUR.has(c.alat)) catatan.push("Periodenya tidak disebut, jadi ini tahun berjalan.");
  if (sifat.perPerusahaan && !perPt && perusahaanId !== h.aktif) catatan.push(`Di halaman sumbernya, pilih ${namaPt(perusahaanId)} dulu.`);
  const kosong = (x: (typeof hasil)[number]) => !!x.isi.kosong || !x.f;

  if (namanya.length > 1) catatan.push(`Nama itu cocok dengan ${namanya.length} catatan: ${namanya.slice(0, 3).map(bersihNama).join(", ")}${namanya.length > 3 ? ", dan lainnya" : ""}.`);
  const tiada = namanya.length && REKANAN.has(c.alat) && waktunya.xs.length === 1 ? `${namanya.length === 1 ? bersihNama(namanya[0]) : "Nama itu"} tidak punya ${c.alat} yang belum lunas` : namanya.length ? `${bersihNama(namanya[0])} ada di data, tetapi belum punya angka untuk itu` : akhir.isi.kosong ?? "Belum ada data";
  if (hasil.every(kosong)) return { kalimat: [`${tiada} (${perPt ? jalan.map((j) => j.label).join(", ") : pt}, ${waktu}).`], catatan: catatan.slice(akhir.isi.catatan ? 1 : 0), sumber, utama: null, ...tanpaTafsir };

  const terang = (label: string) => {
    const ada = label.toLowerCase(), dasar = /\bkas\b|akrual|nilai kontrak/.test(ada) ? "" : sifat.dasar(c.fokus), saring = [
      c.cari && !c.cari.toLowerCase().split(/\s+/).some((k) => ada.includes(k)) && !namanya.some((n) => ada.includes(bersihNama(n).toLowerCase())) ? `untuk ${namanya.length === 1 ? bersihNama(namanya[0]) : `\u201c${c.cari}\u201d`}` : "",
      c.status && !/berstatus|rancangan/.test(ada) ? `berstatus ${c.status.toLowerCase()}` : "",
    ].filter(Boolean).join(" ");
    return { label: saring ? `${label} ${saring}` : label, dasar: dasar ? ` (${dasar})` : "" };
  };
  const labelnya = (akhir.f ?? hasil.find((x) => x.f)!.f!).label, netral = terang(labelnya.replace(/^(Rugi|Laba|Defisit|Surplus)(?= (bersih|proyek|basis))/, "Laba atau rugi").replace(/^(Kelebihan|Kekurangan) dari/, "Selisih dengan"));
  const waktuTafsir = perPt || jalan.length === 1 ? waktu : c.bagi === "bulan" ? `per bulan, ${tanggalLengkap({ dari: jalan[0].periode.dari, sampai: jalan.at(-1)!.periode.sampai, label: "" })}` : jalan.map((j) => (sifat.waktu === "rentang" ? tanggalLengkap(j.periode) : j.periode.label)).join(" dibanding ");
  const tafsir = `${netral.label}${c.daftar && c.bagi === "tidak" && akhir.isi.daftar ? ` per ${kecil(akhir.isi.daftar.kepala[0])}${akhir.isi.daftar.polos ? "" : `, ${NAMA_URUT[c.urut]}`}` : ""}, ${perPt ? (c.antara ? c.antara.map(namaPt).join(" dibanding ") : "per perusahaan") : pt}, ${waktuTafsir}${netral.dasar}`, ukuran = { tafsir, berangka: hasil.some((x) => !kosong(x) && x.f!.angka !== null) };

  if (perPt || ((hasil.length > 2 || c.syarat) && c.bagi === "bulan")) {
    const isi = hasil.filter((x) => !kosong(x) && x.f!.angka !== null).map((x) => ({ nama: x.label, nilai: x.f!.angka!, teks: x.f!.teks, satuan: x.f!.satuan })), xs = urutkan(isi, c.urut === "terkecil" ? "terkecil" : "terbesar");
    const judul = (hasil.find((x) => !kosong(x)) ?? akhir).f!.label.replace(/^(Rugi|Laba) bersih/, "Laba bersih").replace(/^Defisit/, "Laba");
    if (xs.length) {
      const barisnya = perPt ? [...xs.map((x) => [x.nama, x.teks]), ...(c.antara ? hasil.filter((x) => !xs.some((y) => y.nama === x.label)).map((x) => [x.label, "belum ada"]) : [])] : hasil.map((x) => [x.label, kosong(x) ? "belum ada" : x.f!.teks]);
      const kosongnya = perPt ? hasil.filter((x) => !xs.some((y) => y.nama === x.label)).map((x) => x.label) : [], belumAda = kosongnya.length ? [`${kosongnya.join(", ").replace(/, ([^,]+)$/, " dan $1")} belum punya data untuk itu.`] : [];
      const total = !perPt && sifat.waktu === "rentang" && isi[0].satuan === "Rp" && !/^kas_/.test(c.fokus) ? isi.reduce((n, x) => n.plus(x.nilai), D(0)) : null;
      if (c.syarat) {
        const kena = isi.filter((x) => (c.syarat === "rugi" ? x.nilai < 0 : x.nilai > 0)), apa = perPt ? "perusahaan" : "bulan", waktunyaApa = perPt ? waktu : `${pt}, ${waktuTafsir.replace(/^per bulan, /, "")}`;
        const kalimat = kena.length ? `${format(kena.length)} ${apa} yang ${c.syarat} (${kecil(terang(judul).label)}${terang(judul).dasar}, ${waktunyaApa}): ${kena.map((x) => `${x.nama} ${x.teks}`).join(", ")}.` : `Tidak ada ${apa} yang ${c.syarat} (${kecil(terang(judul).label)}${terang(judul).dasar}, ${waktunyaApa}).`;
        return { kalimat: [kalimat], catatan, sumber, utama: null, ...ukuran, tafsir: `${apa} yang ${c.syarat}, ${kecil(tafsir)}` };
      }
      return {
        kalimat: [`${terang(judul).label}${terang(judul).dasar} ${c.urut === "terkecil" ? "terkecil" : "terbesar"} ${perPt ? waktu : `${pt}, ${waktuTafsir.replace(/^per bulan, /, "")},`} ada di ${xs[0].nama}: ${xs[0].teks}.`, ...(total ? [`Jumlah ${hasil.length} bulan itu ${rp(total)}.`] : perPt && !c.jajar && c.antara?.length === 2 && xs.length === 2 && isi[0].satuan === "Rp" ? [`Selisihnya ${rp(D(xs[0].nilai).minus(xs[1].nilai).abs())}.`] : []), ...belumAda],
        catatan, sumber, utama: null, ...ukuran, tabel: barisnya.length > 1 ? { kepala: [perPt ? "Perusahaan" : "Bulan", judul], baris: barisnya.slice(0, 12) } : undefined,
      };
    }
  }
  const f = akhir.f ?? hasil.find((x) => x.f)!.f!;
  if (kosong(akhir)) {
    const ada = hasil.filter((x) => !kosong(x));
    return { kalimat: [`${tiada} (${pt}, ${waktu}).`, ...ada.map((x) => `${terang(x.f!.label).label}, ${x.label}: ${x.f!.teks}.`)], catatan, sumber, utama: null, ...(ada.length ? ukuran : tanpaTafsir) };
  }

  const t = terang(f.label), angka = `${t.label} ${pt}, ${waktu}${t.dasar}: ${f.teks}.`;
  if (hasil.length > 1) {
    const lama = hasil.at(-2)!, [p, q] = jalan.slice(-2).map((x) => x.periode);
    const timpang = sifat.waktu === "rentang" && !kosong(lama) && samaTanggal(p, q, kini).sampai !== p.sampai;
    return {
      kalimat: [angka, kosong(lama) ? `Belum ada data ${lama.label} untuk dibandingkan.` : timpang ? `${besar(lama.label)}: ${lama.f!.teks}. ${besar(q.label)} belum selesai, jadi keduanya tidak dibandingkan.` : selisih(f, lama.f!, lama.label)], catatan, sumber, utama: null, ...ukuran,
      tabel: hasil.length > 2 ? { kepala: ["Periode", f.label], baris: hasil.map((x) => [x.label, x.f?.teks ?? "belum ada"]) } : undefined,
    };
  }
  const d = akhir.isi.daftar;
  if (c.daftar && d) {
    const banyaknya = c.alat === "proyek" && c.fokus === "jumlah";
    const polos = !!d.polos, menurutWaktu = c.urut === "terbaru" || c.urut === "terlama", xs = polos && !menurutWaktu ? d.baris : urutkan(d.baris.filter((b) => b.nilai !== 0), c.urut);
    if (!xs.length) return { kalimat: [angka], catatan, sumber, utama: null, ...ukuran };
    const tabel = polos || (xs.length > 1 && c.batas > 1) ? { kepala: [...d.kepala], baris: xs.slice(0, polos ? 5 : c.batas).map((b) => [b.nama, b.teks]) } : undefined;
    if (polos || (c.cari && xs.length === 1)) return { kalimat: [angka, ...(xs.length > 5 ? [`Yang tampil 5 dari ${format(xs.length)}.`] : [])], catatan, sumber, utama: null, tabel, ...ukuran };
    if (banyaknya && !menurutWaktu) return { kalimat: [angka, `Menurut ${kecil(d.judul)}, ${NAMA_URUT[c.urut]} ${xs[0].nama} (${xs[0].teks}).`, ...(tabel && xs.length > tabel.baris.length ? [`Yang tampil ${tabel.baris.length} dari ${format(xs.length)}.`] : [])], catatan, sumber, utama: null, tabel, ...ukuran };
    return { kalimat: [`${menurutWaktu ? d.kepala[0] : terang(d.judul).label} ${NAMA_URUT[c.urut]} ${pt}, ${waktu}${menurutWaktu ? "" : terang(d.judul).dasar}: ${xs[0].nama} (${xs[0].teks}).`, tabel && xs.length > tabel.baris.length ? `Yang tampil ${tabel.baris.length} dari ${format(xs.length)}. ${f.label}: ${f.teks}.` : `${f.label}: ${f.teks}.`], catatan, sumber, utama: null, tabel, ...ukuran };
  }
  const hitungan = REKANAN.has(c.alat) && c.fokus.startsWith("jumlah_"), pendamping = akhir.isi.pendamping.filter((x) => x !== c.fokus && akhir.isi.fakta[x] && !(hitungan && akhir.isi.fakta[x].satuan === "Rp")).map((x) => sebut(akhir.isi.fakta[x]));
  return { kalimat: [angka, ...(pendamping.length ? [`${besar(pendamping.join(", "))}.`] : [])], catatan, sumber, utama: f, ...ukuran };
}

export const saring = (x: Kalimat, pakai: (k: string, i: number) => boolean): Kalimat => { const tok = x.tok.filter((t, i) => pakai(t.k, i)); return { ...x, tok, s: tok.map((t) => t.k).join(" ") }; };
