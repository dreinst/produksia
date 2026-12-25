import { daftarPerusahaan } from "@/lib/perusahaan";
import { hariIniWib } from "@/lib/waktu";
import { menyentuhSandi } from "@/lib/ai/samarkan";
import { bacaWaktu, tanggalTakAda, type Waktu } from "@/lib/ai/periodeData";
import { UTANG_KE_VENDOR, NETRAL, antarPerusahaan, bacaBentuk, KOSAKATA, seragamkan, tanyaArah, type Isi, type JenisNama, type Kalimat, type Terbaca } from "@/lib/ai/bentukData";
import { bersihNama, cocokNama, sebutNama, SIFAT, type NamaAlat } from "@/lib/ai/alatData";
import { BENDA, CARA, rapi, CONTOH_WAKTU } from "@/lib/ai/data/kenaliPertanyaan";
import { bolehTanyaData, hakBaca, bacaSaja, type SumberSesi } from "@/lib/ai/data/hakData";
import { rapiCari, REKANAN, type JawabanData, type Panggilan } from "@/lib/ai/data/isianData";
import { ambilKonteks, konteksBasi, lupakanKonteks, simpanKonteks, type Konteks } from "@/lib/ai/data/konteksData";
import { pilihPeriode, gabungTotal, waktuDari, waktuPas, ujung, terdekat, waktuUntuk } from "@/lib/ai/data/periodeTanya";
import { saring } from "@/lib/ai/data/hasilAlat";
import { pecahNama, CARI_SENDIRI, SEBUTAN_JENIS, bacaNama, sebutPerusahaan, kataNama, polos, samaNama, type Cocok } from "@/lib/ai/data/namaData";
import { cakupanDari, susunPilihan, jawabSiap, bacaTercatat, jenisCari, tautanBila, halamanAlat, type Calon, type Siap } from "@/lib/ai/data/jawabIsian";
import { KATA_RUJUK, KATA_SEBAB, berNya, bacaRujukan, gantiSatuHal, wariskan, type Susulan, type Warisan } from "@/lib/ai/data/susulan";

const panggil = (i: Isi, lain: Partial<Panggilan> = {}): Panggilan => ({ alat: i.alat, fokus: i.fokus, cari: i.cari ?? "", status: i.status ?? "", basis: i.basis ?? "kas", daftar: i.daftar ?? false, urut: i.urut ?? "terbesar", batas: i.batas ?? 5, bagi: i.bagi ?? "tidak", banding: i.banding ?? "tidak", syarat: i.syarat, perusahaan: "aktif", ...lain });

const SATU_AKUN = "biaya: satu akun";
const NAMA_HALAMAN = /^(laba rugi|harga pokok|kas (masuk|keluar|kecil)|target forecast|penjualan tunai|piutang usaha|h?utang usaha)$/;

export async function jawabBentuk(sesi: SumberSesi, kalimat: string, kini = hariIniWib()): Promise<JawabanData | null> {
  let waktuItu = "";
  const pengguna = await sesi.pengguna(), tanya = kalimat.replace(/\b(?:yang|yg) sama\b(?! (?:dengan|kayak|seperti|tahun lalu|tahun kemarin)\b)/gi, "itu").replace(/\b(?:(?:di|pada|untuk) )?(bulan|tahun|periode|waktu|tanggal) (?:itu|tadi|tersebut|tsb)\b/gi, (_, b: string) => { waktuItu = b.toLowerCase(); return "itu"; });
  if (!pengguna || !bolehTanyaData(pengguna) || menyentuhSandi(tanya) || CARA.test(rapi(tanya))) return null;
  const s = rapi(tanya), h = await hakBaca(pengguna, await sesi.aktif()), kunci = await sesi.kunci(), lalu = ambilKonteks(kunci);
  const w = gabungTotal(bacaWaktu(tanya, kini), s.replace(/[-/]/g, " "), kini), pt = sebutPerusahaan(w.kata, h), x = seragamkan(w, pt);

  const lambang = [...tanya.toLowerCase().matchAll(/([\p{L}\d]*)\s*[+&=<>*]\s*([\p{L}\d]*)/gu)], utuh = (b: Terbaca) => lambang.every(([, a, z]) => !!b.nama && !!a && !!z && w.kata.some((t, i) => i >= b.nama![0] && i < b.nama![1] && t.k === a && w.kata[i + 1].k === z)) && (!b.nama || w.kata.slice(b.nama[0], b.nama[1] + 1).some((t) => kataNama(t.k)));
  const simpanan = new Map<string, Cocok>();
  const cariNama = async (cari: string) => { const ada = simpanan.get(cari) ?? (await bacaSaja((klien) => bacaNama(klien, pengguna, h, cari))); simpanan.set(cari, ada); return ada; };

  type Bacaan = { baca: Terbaca[]; w: Waktu; x: Kalimat; kata: Waktu["kata"]; lain: Partial<Panggilan>; harusTercatat?: true; mirip?: boolean };
  function berjenis(y: Kalimat): { i: number; jenis: "acara" | "klien" | "vendor" } | null {
    const i = y.tok.findIndex((t, n) => /^(?:acara|klien|vendor)$/.test(t.k) && y.tok[n + 1]?.k === "P" && !/^(?:berapa|siapa|mana|apa|semua|tiap|jumlah|banyaknya|daftar|rincian|S)$/.test(y.tok[n - 1]?.k ?? "") && !(y.tok[n + 2] && !/^[WPKS]$/.test(y.tok[n + 2].k) && kataNama(w.kata[y.tok[n + 2].a].k)));
    return i < 0 ? null : { i, jenis: y.tok[i].k as "acara" | "klien" | "vendor" };
  }
  async function bacaBertumpuk(pakai: (k: string) => boolean): Promise<{ bertumpuk: Bacaan[]; lebihPanjang: boolean }> {
    const bertumpuk: Bacaan[] = [];
    let lebihPanjang = false;
    const xs = saring(x, pakai), tunjuk = berjenis(xs);
    for (const run of rentetan(pt)) {
      const dariJenis = !!tunjuk && xs.tok[tunjuk.i + 1].a === run[0], sebagaiPt: Terbaca[] = [];
      const y = saring(seragamkan(w, new Map([...pt].filter(([i]) => !run.includes(i)))), pakai);
      for (const b of bacaBentuk(y, (b) => utuh(b) && !!b.nama && run.every((i) => i >= b.nama![0] && i <= b.nama![1]) && waktuPas(b, w, y))) {
        const kata = w.kata.slice(b.nama![0], b.nama![1] + 1).map((t) => t.k).filter((k) => k !== "-"), tercatat = await cariNama(rapiCari(kata.join(" "))), jenis = b.isi.filter((i) => i.jenis && tercatat.get(i.jenis)?.length);
        const acaranya = b.isi.filter((i) => i.jenis === "acara" && (i.alat === "proyek" || i.alat === "laba_proyek"));
        if (dariJenis && tunjuk.jenis === "acara" && acaranya.length && b.nama![1] - b.nama![0] + 1 === run.length) sebagaiPt.push({ ...b, nama: undefined, isi: acaranya.map((i) => ({ ...i, jenis: undefined })) });
        if (!jenis.length) continue;
        const lebih = kata.length > run.length, tepat = jenis.some((i) => tercatat.get(i.jenis!)!.some((n) => polos(n.nama) === polos(kata.join(" "))));
        const namaPenuh = h.daftar.some((p) => p.id === pt.get(run[0]) && polos(p.nama) === polos(kata.join(" ")));
        if (!lebih && !tepat && namaPenuh && !dariJenis && !b.isi.some((i) => REKANAN.has(i.alat) || i.alat === "penjualan" || i.alat === "pembelian" || i.alat === "pembayaran")) continue;
        lebihPanjang ||= lebih;
        bertumpuk.push({ baca: [{ ...b, isi: jenis }], w, x: y, kata: w.kata, lain: {}, harusTercatat: true, mirip: !lebih && !tepat });
      }
      const ptnya = { perusahaan: pt.get(run[0])! };
      if (sebagaiPt.length) bertumpuk.unshift({ baca: sebagaiPt, w, x: y, kata: w.kata, lain: ptnya });
      else if (dariJenis && bertumpuk.length) {
        const tanpa = saring(xs, (_, i) => i !== tunjuk.i), baca = bacaBentuk(tanpa, (b) => utuh(b) && !b.nama && waktuPas(b, w, tanpa));
        if (baca.length) bertumpuk.unshift({ baca, w, x: tanpa, kata: w.kata, lain: ptnya });
      }
    }
    return { bertumpuk, lebihPanjang };
  }
  const calonNama = (cocok: Cocok, cari: string) => new Set([...[...cocok].flatMap(([j, xs]) => (PIHAK.has(j) ? xs.map((n) => polos(n.nama)) : [])), ...h.daftar.filter((p) => cocokNama(p.nama, cari)).map((p) => polos(p.nama))]);
  const semuaKata = () => true, { bertumpuk, lebihPanjang } = await bacaBertumpuk(semuaKata);

  const samaArti = (a: Panggilan, b: Panggilan) => { const isi = (c: Panggilan) => JSON.stringify(Object.entries({ ...c, perusahaan: c.perusahaan === "aktif" ? h.aktif : c.perusahaan }).filter(([, v]) => v !== undefined).sort(([m], [n]) => (m < n ? -1 : 1))); return isi(a) === isi(b); };
  const samaWaktu = (a: Calon, b: Calon) => { const [p, q] = [pilihPeriode(a.c, a.w, kini), pilihPeriode(b.c, b.w, kini)]; return !("alasan" in p) && !("alasan" in q) && JSON.stringify(p.xs.map((t) => [t.dari, t.sampai])) === JSON.stringify(q.xs.map((t) => [t.dari, t.sampai])); };
  const dasar: Konteks["dasar"] = /(?<=^| )akrual(?= |$)/.test(x.s) ? "akrual" : /(?<=^| )(?:laba|biaya|margin|omzet) (?:\S+ )*?kas(?= |$)|(?<=^| )basis kas(?= |$)/.test(x.s) ? "kas" : lalu?.dasar ?? "";

  const mentah = w.kata.map((t) => t.k), diDalamK = (i: number) => x.tok.some((t) => /^[KPS]$/.test(t.k) && t.a <= i && t.z >= i);
  const menunjuk = w.kata.some((t, i) => !t.pakai && (KATA_RUJUK.test(t.k) || (t.k === "sama" && /^(?:pt|perusahaan|bulan|periode|tahun|acara|klien|vendor)$/.test(mentah[i - 1] ?? "")) || (t.k === "ini" && !diDalamK(i))));
  const kataNya = w.kata.filter((t) => !t.pakai && berNya(t.k)).map((t) => t.k), namaTercatat = async (k: string) => [...(k.length > 5 ? await cariNama(k) : new Map() as Cocok).values()].flat().some((n) => pecahNama(n.nama).includes(k));
  let berAkhiran = false;
  const sebelumnya = /\bsebelum(?:nya)?$|\bsebelumnya\b/.test(s) && w.periode.length < 2 && w.banding === "tidak";
  for (const k of kataNya) berAkhiran ||= !(await namaTercatat(k));

  function golongkan(y: Kalimat, tumpuk: Bacaan[], panjang: boolean) {
    const r = bacaRujukan(y, w), sendiri: Bacaan[] = panjang ? [] : [{ baca: bacaBentuk(r.x, (b) => utuh(b) && waktuPas(b, w, r.x)), w, x: r.x, kata: w.kata, lain: {} }];
    const bacaan = [...sendiri, ...tumpuk].filter((b) => b.baca.length), bentuknya = bacaan.flatMap((b) => b.baca), punya = (p: RegExp) => r.x.tok.some((t) => p.test(t.k));
    const berWaktu = punya(/^(?:W|sekarang)$/), berPt = punya(/^[PKS]$/) || panjang, bertanya = punya(/^(?:berapa|siapa|mana|apa|gimana|gak)$/);
    const bernama = bentuknya.length > 0 && bentuknya.every((b) => b.nama), khusus = bentuknya.some((b) => b.duaWaktu || b.antara || b.kedua);
    const milikSendiri = punya(/^[PS]$/) || panjang, acaranya = bernama && bentuknya.every((b) => b.isi.some((i) => i.jenis === "acara"));
    const awalan = /^(?:kalau|terus|dan) /.test(y.s), potongan = !bertanya && !berWaktu && !berPt && !bernama && !khusus && y.tok.length < 4;
    const susulan = menunjuk || sebelumnya || !bacaan.length || (berAkhiran && !(berWaktu && (milikSendiri || acaranya))) || (awalan && !(berWaktu && (milikSendiri || bernama))) || (potongan && (!!lalu || konteksBasi(kunci)));
    const lengkap = !susulan && (khusus || bernama || (berWaktu && milikSendiri) || (!/^yang /.test(y.s) && berWaktu && berPt));
    return { r, bacaan, bentuknya, bernama, berWaktu, berPt, susulan, lengkap, cukup: berWaktu && !sebelumnya && (milikSendiri || bernama) };
  }
  type Golongan = ReturnType<typeof golongkan>;

  async function teruskan(g: Golongan, pakai: (k: string) => boolean = semuaKata): Promise<Calon[]> {
    const hasil: Calon[] = [], semua = lalu?.cakupan ?? [];
    for (const q of semua) {
      if (g.berWaktu && q.panggilan.fokus === "jatuh_tempo" && semua.some((y) => y.panggilan.fokus === "akan_jatuh_tempo")) continue;
      if ((waktuItu === "bulan" && !(q.periode.length === 1 && q.periode[0].dari.slice(0, 7) === q.periode[0].sampai.slice(0, 7))) || (waktuItu === "tahun" && !q.periode.every((p) => /-01-01$/.test(p.dari)))) continue;
      const l: Warisan = { ...q, dasar }, v = bacaWaktu(tanya, kini, l.periode.at(-1)), xv = saring(seragamkan(v, pt), pakai), rv = bacaRujukan(xv, v, q.panggilan.cari ? jenisCari(q.panggilan) : undefined), satu = q.tanpaUkuran || rv.jenis.length ? null : gantiSatuHal(rv.x, v, l, kini);
      if (satu?.c.antara) satu.c.antara = satu.c.antara.map((p) => (p === "aktif" ? (h.aktif ?? "") : p));
      let calon: Calon[] = [];
      if (satu) { if (!satu.c.antara || (new Set(satu.c.antara).size === satu.c.antara.length && !satu.c.antara.some((p) => !p || p === "semua"))) calon = (satu.c.fokus === "akan_jatuh_tempo" ? terdekat(satu.w, kini) : [satu.w]).map((y) => ({ c: satu.c, nama: [], w: y })); }
      else {
        const b: Susulan | null = g.bernama ? { baca: g.bentuknya, kata: w.kata, w: g.berWaktu ? w : { ...waktuDari(l.periode), kata: w.kata }, lain: g.berPt ? {} : { perusahaan: l.panggilan.perusahaan } } : wariskan(rv, v, l);
        const y = b ? await susunCalon([{ ...b, x: g.r.x }]) : null;
        if (y && !("tolak" in y)) calon = y.calon;
      }
      if (!g.berWaktu && !waktuItu && l.periode.length && SIFAT[l.panggilan.alat].waktu === "rentang") calon.push(...calon.filter((y) => SIFAT[y.c.alat].waktu === "titik" && y.c.fokus !== "akan_jatuh_tempo" && y.c.bagi !== "bulan").map((y) => ({ ...y, w: { ...waktuDari([]), kata: w.kata } })));
      for (const y of calon) if (!hasil.some((z) => samaArti(z.c, y.c) && samaWaktu(z, y))) hasil.push(y);
    }
    return hasil;
  }

  async function ditolak(j: JawabanData | null): Promise<JawabanData | null> {
    const pts = [...new Set(x.pt)], berisi = BENDA.test(s) || pts.length > 0 || (!!lalu && x.tok.some((t) => t.k === "W"));
    if (!berisi) return j;
    const pakai = (k: string) => !KATA_SEBAB.has(k), tumpuk = await bacaBertumpuk(pakai), g = golongkan(saring(x, pakai), tumpuk.bertumpuk, tumpuk.lebihPanjang);
    const sendiri = g.susulan && !g.cukup ? null : await susunCalon(g.bacaan), calon = sendiri && !("tolak" in sendiri) ? sendiri.calon : [];
    if (lalu && !g.lengkap) for (const y of await teruskan(g, pakai)) if (!calon.some((z) => samaArti(z.c, y.c) && samaWaktu(z, y))) calon.push(y);
    let cakupan = calon.flatMap((y) => { const periode = pilihPeriode(y.c, y.w, kini); return "alasan" in periode ? [] : [cakupanDari({ c: y.c, nama: y.nama, periode }, h)]; });
    if (!cakupan.length) {
      const asing = x.tok.some((t) => !/^[WPKS]$/.test(t.k) && kataNama(w.kata[t.a].k) && !KATA_SEBAB.has(t.k)), pokok = panggil({ alat: "laba_rugi", fokus: "laba" });
      const milik = pts.length ? pts : g.susulan && lalu ? null : [h.aktif ?? "aktif", ...(lalu?.cakupan ?? []).flatMap((q) => (q.panggilan.cari ? [] : [q.panggilan.perusahaan]))];
      if (w.sisa.length || pts.length > 1 || w.periode.length > 1 || (asing && !pts.length)) cakupan = [];
      else if (!milik) cakupan = lalu!.cakupan.map((q) => ({ ...q, periode: w.periode.length ? w.periode : q.periode, ...(g.r.x.s === x.s ? {} : { tanpaUkuran: true as const }) }));
      else if (pts.length || w.periode.length) cakupan = [...new Set(milik)].map((perusahaan) => ({ panggilan: { ...pokok, perusahaan }, periode: w.periode, tanpaUkuran: true as const }));
    }
    if (cakupan.length) simpanKonteks(kunci, { cakupan: cakupan.slice(0, 3), dasar }); else { simpanKonteks(kunci, { cakupan: [], dasar: "" }); lupakanKonteks(kunci); }
    return j;
  }

  if (PAJAK.test(s) && BENDA.test(s)) return ditolak({ teks: "Produksia tidak menghitung laba fiskal atau pajak penghasilan, jadi angka itu tidak kutampilkan. Yang ada laba menurut pembukuan, tanyakan \u201claba tahun ini berapa\u201d.", sumber: halamanAlat(pengguna, h, "laba_rugi", w, kini), cara: "data: pajak" });
  const keVendor = async () => { for (const b of bacaBentuk(x, (b) => utuh(b) && b.id === UTANG_KE_VENDOR && waktuPas(b, w, x))) if ((await cariNama(rapiCari(w.kata.slice(b.nama![0], b.nama![1] + 1).map((t) => t.k).join(" ")))).get("vendor")?.length) return true; return false; };
  if (!lebihPanjang && antarPerusahaan(tanya, x) && !(await keVendor())) return ditolak({ teks: "Aku belum bisa membaca utang, piutang, atau transaksi antarperusahaan, jadi angkanya tidak kutampilkan.", sumber: tautanBila(pengguna, ["antar-perusahaan.lihat"], "Transaksi Antar Perusahaan", "/buku-besar/antar-perusahaan"), cara: "data: antarperusahaan" });
  if (BENDA.test(s) && tanyaArah(x)) {
    const alat: NamaAlat = /piutang/.test(x.s) ? "piutang" : /utang/.test(x.s) ? "utang" : /acara/.test(x.s) ? "laba_proyek" : /klien|penjualan/.test(x.s) ? "penjualan" : /vendor|pembelian/.test(x.s) ? "pembelian" : /barang|stok/.test(x.s) ? "stok" : "laba_rugi";
    return ditolak({ teks: "Aku belum bisa memilih mana yang naik atau turun, jadi angkanya tidak kutampilkan. Yang bisa kubandingkan satu ukuran di dua waktu, misalnya \u201claba bulan ini dibanding bulan lalu\u201d.", sumber: halamanAlat(pengguna, h, alat, w, kini), cara: "data: arah" });
  }
  const tunjuk = berjenis(x), g = golongkan(x, bertumpuk, lebihPanjang);
  if (tunjuk && tunjuk.jenis !== "acara" && !lebihPanjang && !bertumpuk.some((b) => b.harusTercatat) && g.bentuknya.some((b) => !b.antara && b.isi.some((i) => !i.daftar && !/^jumlah/.test(i.fokus)))) return ditolak({ teks: `Tidak ada ${tunjuk.jenis} bernama \u201c${bersihNama(h.daftar.find((p) => p.id === x.pt[0])?.nama ?? "itu")}\u201d. Kalau maksudmu perusahaannya, tulis tanpa kata ${tunjuk.jenis}.`, cara: "data: jenis di depan perusahaan" });
  if ((x.tok.length < 2 && !lalu && !konteksBasi(kunci) && !berAkhiran) || NAMA_HALAMAN.test(s)) return null;
  const MINTA_LENGKAP: JawabanData = { teks: "Pertanyaan itu belum lengkap, jadi angkanya belum kutampilkan. Tulis ukuran, perusahaan, dan waktunya, misalnya \u201comzet SMARA November 2026\u201d.", cara: "data: sambungan" };
  const warisan = lalu && !g.lengkap && !lambang.length && !(g.susulan && g.cukup && g.bacaan.length) ? await teruskan(g) : [];
  const bacaan = g.susulan && (warisan.length || !g.cukup) ? [] : g.bacaan;
  if (!bacaan.length && !warisan.length) {
    const sambungan = g.bacaan.length > 0 || (BENDA.test(s) && (menunjuk || berAkhiran)) || (/(?<=^| )[WP](?= |$)/.test(x.s) && x.tok.every((t) => /^(?:[WPKS]|kalau|terus|dan|di|yang|untuk|punya|khusus|dibanding|dengan|gimana|berapa|saja|itu|tadi)$/.test(t.k)));
    return sambungan ? MINTA_LENGKAP : ditolak(null);
  }

  async function susunCalon(semua: Bacaan[]): Promise<{ tolak: JawabanData } | { calon: Calon[]; kedua?: Isi; selisih: boolean; tercatat: Cocok | null; dicari: string }> {
    const calon: Calon[] = [];
    let kedua: Isi | undefined, selisih = false, tercatat: Cocok | null = null, dicari = "";
    for (const { baca, w: wAsal, x: kalimat, kata: kataAsal, lain: tambahan, harusTercatat, mirip } of semua) for (const b of baca) {
      if (b.pemilik === "semua" && !h.bolehGabungan) return { tolak: { teks: "Angka gabungan semua perusahaan tidak terbuka untuk akunmu. Sebutkan satu perusahaan.", cara: "data: tanpa gabungan" } };
      const antara = b.antara?.map((p) => (p === "aktif" ? h.aktif : p)), lain: Partial<Panggilan> = { perusahaan: b.pemilik, ...tambahan };
      if (antara) {
        if (antara.some((p) => !p) || new Set(antara).size !== antara.length || antara.length < 2) return { tolak: { teks: "Aku belum yakin perusahaan mana yang dibandingkan, jadi angkanya belum kutampilkan. Tulis kedua namanya.", cara: "data: pembanding belum pasti" } };
        Object.assign(lain, { bagi: "perusahaan", perusahaan: "aktif", antara, jajar: b.jajar });
      }
      if (b.duaWaktu && wAsal.banding !== "tidak") lain.banding = wAsal.banding;
      let cari = "", cocok: Cocok | null = null;
      if (b.nama) {
        const telanjang = b.id === SATU_AKUN, kataDi = (dari: number, sampai: number) => kataAsal.slice(dari, sampai + 1).map((t) => t.k).filter((k, i, semua) => k !== "-" && !(i > 0 && i < semua.length - 1 && /^(?:rp|rupiah)$/.test(k)));
        let [dari, sampai] = b.nama;
        const lepas = (i: number) => !!kataAsal[i] && !kataAsal[i].pakai && NETRAL.has(kataAsal[i].k);
        while (lepas(dari - 1)) dari--;
        while (lepas(sampai + 1)) sampai++;
        if ((dari !== b.nama[0] || sampai !== b.nama[1]) && !(await cariNama(rapiCari(kataDi(dari, sampai).join(" ")))).size) [dari, sampai] = b.nama;
        const sisaKata = kataDi(dari, sampai);
        cari = rapiCari(sisaKata.join(" "));
        if (!sisaKata.some(kataNama) || (telanjang && !tambahan.perusahaan && (sisaKata.length > 3 || !/(?<=^| )(?:W|berapa)(?= |$)/.test(kalimat.s)))) continue;
        cocok = await cariNama(cari);
        if (!harusTercatat && pt.has(b.nama[0] - 1)) {
          cocok = new Map([...cocok].flatMap(([j, xs]) => { const sama = xs.filter((n) => polos(n.nama) === polos(cari)); return sama.length ? [[j, sama] as const] : []; }));
          if (!cocok.size) { dicari ||= rapiCari([...rentetan(pt).find((r) => r.includes(b.nama![0] - 1))!.map((i) => w.kata[i].k), cari].join(" ")); continue; }
        }
        if (!cocok.size && (harusTercatat || sisaKata.some((k) => KOSAKATA.has(k) && !/^(pt|cv|ud)$/.test(k)))) continue;
        if (telanjang && [...cocok.keys()].some((j) => j !== "akun")) continue;
        if (!telanjang) { if (cocok.size) tercatat = cocok; dicari ||= cari; }
      }
      for (const [i, wi] of b.isi.flatMap((i) => (i.waktu === "tempo" || i.waktu === "mau" || tambahan.fokus === "akan_jatuh_tempo" ? terdekat(wAsal, kini) : [wAsal]).map((y) => [i, y] as const))) {
        const p = wi.periode[0];
        let isi = i, waktu = waktuUntuk(i, wi, kini);
        if (REKANAN.has(i.alat) && /^(total|akan_jatuh_tempo)$/.test(i.fokus) && !i.daftar && p?.bentuk === "sampai" && ujung(p) > kini) { isi = { ...i, fokus: "akan_jatuh_tempo", waktu: "tempo" }; waktu = waktuUntuk(isi, wi, kini); kedua = { ...i, fokus: "jatuh_tempo" }; }
        if (!waktu) continue;
        const c = panggil(isi, { ...lain, ...(cari ? { cari } : {}) });
        let nama: string[] = [];
        if (cari && isi.jenis) {
          const xs = cocok?.get(isi.jenis) ?? [], sama = xs.filter((n) => samaNama(n.nama, cari));
          if (!xs.length && !CARI_SENDIRI.has(isi.alat)) continue;
          const dipakai = sama.length ? sama : xs, beda = new Set(dipakai.map((n) => n.nama.toLowerCase())), orang = PIHAK.has(isi.jenis);
          c.tepat = dipakai !== xs || undefined;
          if (orang && xs.length && (mirip || beda.size > 1 || (!sama.length && calonNama(cocok!, cari).size > 1))) {
            for (const n of beda) {
              const satu = dipakai.filter((y) => y.nama.toLowerCase() === n), punya = [...new Set(satu.map((y) => y.pt))], d: Panggilan = { ...c, cari: rapiCari(satu[0].nama), tepat: true };
              if (isi.jenis === "acara" && d.perusahaan === "aktif" && h.aktif && punya.length === 1) d.perusahaan = punya[0]!;
              if (!calon.some((y) => samaArti(y.c, d) && y.w === waktu)) calon.push({ c: d, nama: [satu[0].nama], w: waktu, ragu: true, mirip: true });
            }
            continue;
          }
          nama = dipakai.map((n) => n.nama);
          if (isi.jenis === "acara" && nama.length === 1 && !nama[0].toLowerCase().includes(cari.toLowerCase())) c.cari = rapiCari(nama[0]);
          const milik = [...new Set(dipakai.map((n) => n.pt))];
          if (isi.jenis === "acara" && c.perusahaan === "aktif" && h.aktif && milik.length === 1) c.perusahaan = milik[0]!;
        }
        if (b.kedua) { kedua = b.kedua; selisih = !!b.selisih; }
        if (!calon.some((y) => samaArti(y.c, c) && (y.w === waktu || !waktu.periode[0]?.terdekat))) calon.push({ c, nama, w: waktu, ragu: i.ragu });
      }
    }
    return { calon, kedua, selisih, tercatat, dicari };
  }

  const hasil = await susunCalon(bacaan);
  if ("tolak" in hasil) return ditolak(hasil.tolak);
  const { tercatat, dicari, selisih, kedua, calon } = hasil;
  let diwarisi = !!lalu && !g.susulan && !g.lengkap && !g.berPt && lalu.cakupan.some((q) => !!q.panggilan.cari || (q.panggilan.perusahaan !== "aktif" && q.panggilan.perusahaan !== h.aktif));
  for (const y of warisan) if (!("alasan" in pilihPeriode(y.c, y.w, kini) && calon.length) && !calon.some((z) => samaArti(z.c, y.c) && samaWaktu(z, y))) { calon.push(y); diwarisi = true; }
  if (!calon.length) {
    const lain = tercatat && [...tercatat][0];
    if (lain) return ditolak({ teks: `${bersihNama(lain[1][0].nama)} tercatat sebagai ${SEBUTAN_JENIS[lain[0]]}, jadi angka yang kamu tanya belum kutampilkan.`, cara: "data: jenis nama lain" });
    if (dicari && (await daftarPerusahaan(true)).some((p) => cocokNama(p.nama, dicari) && !h.daftar.some((d) => d.id === p.id))) return ditolak({ teks: "Perusahaan itu tidak ada di daftar yang bisa kamu buka.", cara: "data: perusahaan lain" });
    return ditolak(dicari ? { teks: `Tidak ada klien, vendor, acara, barang, atau jenis biaya bernama \u201c${dicari}\u201d.`, cara: "data: nama tidak ada" } : null);
  }
  const pasangan = (satu: Calon): Calon | null => (kedua ? { c: panggil(kedua, { perusahaan: satu.c.perusahaan, cari: satu.c.cari, tepat: satu.c.tepat }), nama: satu.nama, w: kedua.fokus === "jatuh_tempo" ? waktuDari([]) : satu.w } : null);
  if (g.susulan) { const y = pasangan(calon[0]); if (y) calon.push(y); }

  return bacaTercatat(pengguna, h, calon.map((y) => y.c), async (klien) => {
    const [satu] = calon, hp = pilihPeriode(satu.c, satu.w, kini);
    const mirip = calon.filter((y) => y.mirip).length;
    if (!g.susulan && !diwarisi && calon.length === 1 && !satu.ragu && !("alasan" in hp)) {
      const siap: Siap[] = [{ c: satu.c, nama: satu.nama, periode: hp }], y = pasangan(satu);
      if (y) {
        const p = pilihPeriode(y.c, y.w, kini);
        if ("alasan" in p) return { teks: `${p.alasan}, jadi angkanya belum kutampilkan.`, cara: "data: periode" };
        siap.push({ c: y.c, nama: y.nama, periode: p });
      }
      return jawabSiap(sesi, klien, h, kunci, siap, kini, selisih, dasar);
    }
    const alasan = "alasan" in hp && calon.length === 1 ? (w.sisa.length ? tanggalTakAda(s, kini) : null) ?? hp.alasan : "", kosong: string[] = [], ada = await susunPilihan(sesi, klien, h, calon, kini, kosong);
    if (!g.susulan && !alasan && ada.length === 1 && ada[0].siap.c === satu.c && !satu.ragu && !(mirip && tunjuk) && !diwarisi && bacaan.length) return jawabSiap(sesi, klien, h, kunci, [ada[0].siap], kini, false, dasar);
    const siap = ada.length ? ada.map((y) => y.siap) : calon.flatMap((y) => { const periode = pilihPeriode(y.c, y.w, kini); return "alasan" in periode ? [] : [{ c: y.c, nama: y.nama, periode }]; });
    if (siap.length) simpanKonteks(kunci, { cakupan: siap.slice(0, 3).map((y) => cakupanDari(y, h)), dasar }); else lupakanKonteks(kunci);
    const takAda = calon.filter((y) => y.mirip && !ada.some((z) => z.siap.nama[0] === y.nama[0])), idPt = (y: Calon) => (y.c.perusahaan === "aktif" ? h.aktif : y.c.perusahaan === "semua" ? null : y.c.perusahaan);
    const ptKosong = [...new Set(takAda.map(idPt))], sebutPt = (id: string | null) => (id === null ? "semua perusahaan" : h.daftar.find((p) => p.id === id)?.nama ?? "perusahaan ini");
    const diPt = ptKosong.length === 1 ? ` di ${sebutPt(ptKosong[0])}` : "", sebutSisa = (xs: string[]) => (ptKosong.length === 1 ? sebutNama(xs) : ptKosong.map((id) => `${sebutNama([...new Set(takAda.filter((y) => idPt(y) === id).map((y) => y.nama[0]))])} (${sebutPt(id)})`).join(", "));
    const sisa = [...new Set(takAda.map((y) => y.nama[0]))], lewat = ada.length >= 3 && sisa.length > 0, tanpaAngka = lewat ? [] : sisa;
    if (ada.length) return { teks: alasan ? `${alasan}, maksudmu ini?` : g.susulan ? "Pertanyaan itu menyambung ke yang sebelumnya. Maksudmu ini?" : mirip ? `Nama itu belum lengkap, maksudmu ini?${tanpaAngka.length ? ` ${sebutSisa(tanpaAngka)} belum punya angka untuk itu${diPt}.` : ""}${lewat ? " Kalau belum ada di sini, tulis nama lengkapnya." : ""}` : diwarisi && ada.length === 1 ? (ada[0].siap.c === satu.c ? "Yang tadi kamu tanyakan tidak punya angka untuk itu. Maksudmu ini?" : "Periode atau perusahaan bawaannya belum punya angka. Maksudmu yang tadi?") : "Itu bisa berarti lebih dari satu angka, maksudmu ini?", pilihan: ada.map(({ label, isian }) => ({ label, isian })), cara: "data: tafsir" };
    if (mirip && !alasan) return { teks: `Nama itu cocok dengan ${sebutSisa(sisa)}, dan yang kubaca belum punya angka untuk itu${diPt}. Tulis nama lengkapnya.`, sumber: halamanAlat(pengguna, h, satu.c.alat, satu.w, kini), cara: "data: nama belum lengkap" };
    return { teks: `${alasan || `Angkanya belum ada${kosong.length ? ` untuk ${kosong[0]}` : ""}`}${alasan ? ", jadi angkanya belum kutampilkan" : ""}.${w.sisa.length ? CONTOH_WAKTU : ""}`, sumber: halamanAlat(pengguna, h, satu.c.alat, satu.w, kini), cara: "data: periode" };
  });
}

const PIHAK: ReadonlySet<JenisNama> = new Set(["klien", "vendor", "acara"]);
function rentetan(pt: Map<number, string>): number[][] {
  const xs: number[][] = [];
  for (const i of [...pt.keys()].sort((a, b) => a - b)) { const akhir = xs.at(-1); if (akhir && akhir.at(-1) === i - 1 && pt.get(akhir[0]) === pt.get(i)) akhir.push(i); else xs.push([i]); }
  return xs;
}
const PAJAK = /(?<!\btahun )\bfiskal\b|\b(?:kena|sebelum|sesudah|setelah) pajak\b/;
