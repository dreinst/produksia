"use client";

import { Fragment, useCallback, useEffect, useMemo, useReducer, useRef, useState, useTransition, type KeyboardEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import FormulirAksi from "@/komponen/FormulirAksi";
import BarisBarang, { jumlahBaris, rp, type BarisUi, type HargaBaris } from "@/komponen/acuan-event/BarisBarang";
import { PanelBiasanyaAda, PanelUsulan } from "@/komponen/acuan-event/BantuanTabel";
import PanelPersetujuan, { type Persetujuan } from "@/komponen/acuan-event/PanelPersetujuan";
import { barisBaru, kunciBaru, pereduksiTabel, type AksiTabel } from "@/komponen/acuan-event/keadaanTabel";
import { hapusRancanganFormulir, simpanTabelRancanganFormulir } from "@/lib/aksi/acuanEvent";
import { DASAR_HARGA, LABEL_DASAR, hargaResmiPratinjau, netSatuan, type ButirTim, type DasarHarga, type HargaResmiTampil } from "@/lib/acuanEvent";
import { PANJANG, belumAda, hitungKaki, hurufBagian, perluDicek, usulanSkala, type BarangTim, type HargaBarang, type TabelRancangan } from "@/lib/tabelRab";
import type { SaranBarang } from "@/lib/contohRab";

/*
 * Editor rancangan berbentuk tabel RAB. `harga` null bagi peran tanpa grade-event.kelola: NET, margin, harga jual lama,
 * dan setelan persennya tidak dirender dan memang tidak dikirim server. `resmi` = harga resmi hitungan server per kunci
 * barang, null selama grade belum dipilih; peran tanpa `harga` hanya membacanya.
 *
 * Komponen tidak dipasang ulang sesudah disimpan, supaya lipatan, saringan, dan letak kursor tetap. Harga dibaca dari
 * props menurut kunci, sedangkan isian tinggal di keadaan. `versiDasar` = versi yang menjadi dasar isian di layar: bila
 * props membawa versi lain sementara ada isian yang belum disimpan, isian dan versi lama dipertahankan supaya server
 * menolak simpanannya, bukan menimpa pekerjaan orang lain diam-diam.
 */

export type HargaTabel = {
  dasarHarga: DasarHarga;
  gradeKode: string;
  grade: { kode: string; margin: number }[];
  /** Margin di potret persetujuan; null = belum disetujui, dipakai margin grade saat ini. */
  marginDisetujui: number | null;
  barang: Record<string, HargaBarang>;
  /** Total di RAB contoh sebagai pembanding; null = mulai dari tabel kosong. */
  contoh: { nama: string; net: number; jual: number; tanda: string | null } | null;
};
type Kepala = { nama: string; peserta: number; hari: number; titik: number; tanggalAcara: string };
export type PropsTabel = {
  id: string; versi: number; terkunci: boolean; bolehHapus: boolean; kepala: Kepala; tabel: TabelRancangan; barang: BarangTim[]; persen: { fee: number; ppn: number };
  harga: HargaTabel | null; resmi: HargaResmiTampil | null; persetujuan: Persetujuan; kategori: string[]; saran: SaranBarang[]; vendor: string[]; lazim: ButirTim[];
  /** Tab lain di samping tabel, isinya dirender server. */
  tab: { kunci: string; label: string; isi: ReactNode }[];
};

const HARGA_KOSONG: HargaBarang = { harga: null, netIsi: null, jualLama: null, cek: "" };
const angka = (t: string) => (t.trim() === "" ? null : Number(t));
const keKepala = (k: Kepala) => ({ nama: k.nama, peserta: String(k.peserta), hari: String(k.hari), titik: String(k.titik), tanggalAcara: k.tanggalAcara });

export default function TabelRab(p: PropsTabel) {
  const { id, versi, terkunci, harga, resmi, persetujuan } = p;
  const router = useRouter();
  const keBaris = () => p.barang.map((b): BarisUi => { const { qty, freq, ...sisa } = b; return { ...sisa, teksQty: String(qty), teksFreq: String(freq), teksNet: harga?.barang[b.kunci]?.netIsi?.toString() ?? "" }; });
  const pereduksi = useMemo(() => pereduksiTabel(new Map(p.saran.map((s) => [s.nama.toLowerCase(), s]))), [p.saran]);
  const [isi, kirimAsli] = useReducer(pereduksi, null, () => ({ bagian: p.tabel.bagian, barang: keBaris(), hapusan: [] }));
  const [kepala, setKepala] = useState(() => keKepala(p.kepala));
  const [setelan, setSetelan] = useState({ dasar: harga?.dasarHarga ?? ("median" as DasarHarga), grade: harga?.gradeKode ?? "", fee: String(p.persen.fee), ppn: String(p.persen.ppn) });
  const [versiDasar, setVersiDasar] = useState(versi);
  const [berubah, setBerubah] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [simpanan, setSimpanan] = useState<string | null>(null);
  const [proses, mulai] = useTransition();
  const [tabAktif, setTabAktif] = useState("tabel");
  const [panel, setPanel] = useState<"usulan" | "biasanya" | null>(null);
  const [lipat, setLipat] = useState<ReadonlySet<string>>(new Set());
  const [cari, setCari] = useState("");
  const [saringKategori, setSaringKategori] = useState<string | null>(null);
  const [saringPeriksa, setSaringPeriksa] = useState<"" | "tanpa" | "cek">("");
  const [menu, setMenu] = useState<{ kunci: string; x: number; y: number } | null>(null);
  const suntingan = useRef(0);
  const fokus = useRef<string | null>(null);
  const wadah = useRef<HTMLDivElement>(null);

  const tandai = useCallback(() => { suntingan.current++; setBerubah(true); }, []);
  const kirim = useCallback((a: AksiTabel) => { tandai(); kirimAsli(a); }, [tandai]);
  if (versi > versiDasar && !berubah) {
    setVersiDasar(versi);
    kirimAsli({ jenis: "muat", bagian: p.tabel.bagian, barang: keBaris() });
    setKepala(keKepala(p.kepala));
    setSetelan({ dasar: harga?.dasarHarga ?? "median", grade: harga?.gradeKode ?? "", fee: String(p.persen.fee), ppn: String(p.persen.ppn) });
  }

  useEffect(() => {
    if (!berubah) return;
    const tahan = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", tahan);
    return () => window.removeEventListener("beforeunload", tahan);
  }, [berubah]);
  // isian barang atau bagian yang baru ditambahkan langsung difokuskan
  useEffect(() => {
    if (!fokus.current) return;
    const el = wadah.current?.querySelector<HTMLElement>(fokus.current);
    fokus.current = null;
    el?.scrollIntoView({ block: "nearest" });
    el?.focus();
  }, [isi]);

  const kategoriAwal = p.kategori[0] ?? "Lainnya";
  const margin = harga ? (harga.marginDisetujui ?? harga.grade.find((g) => g.kode === setelan.grade)?.margin) : undefined;
  const adaHarga = harga ? margin !== undefined : !!resmi;
  const disetujui = persetujuan.status === "DISETUJUI";

  /** Angka tiap barang. Objek net dipertahankan per baris oleh memo BarisBarang lewat isinya, bukan identitasnya. */
  const hitung = useMemo(() => isi.barang.map((b) => {
    const kunci = b.salinDari && harga && !harga.barang[b.kunci] ? b.salinDari : b.kunci;
    const h = harga?.barang[kunci] ?? HARGA_KOSONG;
    const satuanNet = harga ? netSatuan({ harga: h.harga, netIsi: angka(b.teksNet) }, setelan.dasar) : null;
    const acuan = resmi?.satuan[b.kunci] ?? (b.salinDari ? resmi?.satuan[b.salinDari] : undefined);
    const satuan: HargaBaris = harga ? (satuanNet === null || margin === undefined ? null : hargaResmiPratinjau(satuanNet, margin)) : resmi && b.kunci in resmi.satuan ? resmi.satuan[b.kunci] : acuan;
    const volume = Math.round(jumlahBaris(b) * 10_000) / 10_000;
    return { b, h, satuanNet, satuan, volume, jumlah: typeof satuan === "number" ? Math.round(satuan * volume * 100) / 100 : null, net: satuanNet === null ? null : Math.round(satuanNet * volume * 100) / 100 };
  }), [isi.barang, harga, resmi, setelan.dasar, margin]);
  type Hitungan = (typeof hitung)[number];

  // sesudah tersimpan dipakai total server, selama diubah dipakai jumlah baris di layar
  const totalJual = resmi && !berubah ? resmi.total : hitung.reduce((t, x) => t + (x.jumlah ?? 0), 0);
  const totalNet = hitung.reduce((t, x) => t + (x.net ?? 0), 0);
  const kaki = hitungKaki(totalJual, Number(setelan.fee) || 0, Number(setelan.ppn) || 0);
  const tanpaHarga = harga ? hitung.filter((x) => x.satuanNet === null) : adaHarga ? hitung.filter((x) => typeof x.satuan !== "number") : [];
  const perluDilihat = useMemo(() => new Set(harga ? hitung.filter((x) => perluDicek(x.b, { ...x.h, netIsi: angka(x.b.teksNet) }).length > 0).map((x) => x.b.kunci) : []), [hitung, harga]);
  const bisaNol = hitung.filter((x) => harga && x.satuanNet === null && x.b.asal && x.h.jualLama === null);

  const perBagian = useMemo(() => { const m = new Map<string, Hitungan[]>(); for (const x of hitung) m.set(x.b.bagian, [...(m.get(x.b.bagian) ?? []), x]); return m; }, [hitung]);
  const perKategori = useMemo(() => { const m = new Map<string, { n: number; jual: number }>(); for (const x of hitung) { const k = m.get(x.b.kategori) ?? { n: 0, jual: 0 }; m.set(x.b.kategori, { n: k.n + 1, jual: k.jual + (x.jumlah ?? 0) }); } return [...m].sort((a, b) => b[1].jual - a[1].jual || b[1].n - a[1].n); }, [hitung]);
  const kataCari = cari.trim().toLowerCase();
  const menyaring = !!kataCari || !!saringKategori || !!saringPeriksa;
  const lolos = (x: Hitungan) => (!saringKategori || x.b.kategori === saringKategori) && (!kataCari || `${x.b.nama} ${x.b.ukuran} ${x.b.vendor} ${x.b.catatan}`.toLowerCase().includes(kataCari)) && (saringPeriksa !== "tanpa" || x.satuanNet === null) && (saringPeriksa !== "cek" || perluDilihat.has(x.b.kunci));
  const jumlahLolos = menyaring ? hitung.filter(lolos).length : hitung.length;

  const usulan = panel === "usulan" ? usulanSkala(isi.barang.map((b) => ({ ...b, jumlah: 0, qty: Number(b.teksQty) || 0, freq: Number(b.teksFreq) || 0 })), p.tabel.contoh, { peserta: Number(kepala.peserta) || 0, hari: Number(kepala.hari) || 0, titik: Number(kepala.titik) || 0 }) : [];

  const simpan = () => {
    if (proses || terkunci || !berubah) return;
    const pada = suntingan.current;
    mulai(async () => {
      setGalat(null);
      let hasil: Awaited<ReturnType<typeof simpanTabelRancanganFormulir>>;
      try {
        hasil = await simpanTabelRancanganFormulir(id, {
          versi: versiDasar, ...kepala, bagian: isi.bagian,
          ...(harga ? { dasarHarga: setelan.dasar, gradeKode: setelan.grade, feePersen: angka(setelan.fee) ?? NaN, ppnPersen: angka(setelan.ppn) ?? NaN } : {}),
          barang: isi.barang.map((b) => ({
            kunci: b.kunci, bagian: b.bagian, nama: b.nama, ukuran: b.ukuran, qty: Number(b.teksQty), satuan: b.satuan, freq: Number(b.teksFreq), satuanFreq: b.satuanFreq, vendor: b.vendor, kategori: b.kategori, catatan: b.catatan,
            ...(b.salinDari ? { salinDari: b.salinDari } : {}), ...(harga ? { netIsi: angka(b.teksNet) } : {}),
          })),
        });
      } catch {
        setGalat("Belum tersimpan karena server tidak terjangkau. Isianmu masih ada di layar, coba simpan lagi");
        return;
      }
      if (hasil.galat || hasil.hasil === undefined) return setGalat(hasil.galat ?? "Belum tersimpan. Coba simpan lagi");
      setVersiDasar(hasil.hasil);
      setSimpanan(new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }));
      // yang diketik selagi menyimpan belum ikut terkirim, jadi tetap dihitung belum tersimpan
      if (suntingan.current === pada) setBerubah(false);
      router.refresh();
    });
  };

  const tambahBarang = (bagian: string) => {
    const b = barisBaru(bagian, isi.barang.findLast((x) => x.bagian === bagian)?.kategori ?? kategoriAwal);
    fokus.current = `[data-barang="${b.kunci}"] [data-kol="nama"]`;
    kirim({ jenis: "tambah", barang: [b] });
  };
  const tambahBagian = () => {
    const b = { id: kunciBaru("b"), judul: "" };
    fokus.current = `[data-bagian="${b.id}"] textarea`;
    kirim({ jenis: "tambah", barang: [], bagian: b });
  };
  const bukaMenu = useCallback((kunci: string, tombol: HTMLElement) => {
    // letaknya dihitung terhadap wadah, bukan layar, jadi menu ikut bergulir bersama barisnya
    const r = tombol.getBoundingClientRect(), w = wadah.current!.getBoundingClientRect();
    const atas = r.bottom + 4 + 260 > window.innerHeight ? Math.max(72, r.top - 264) : r.bottom + 4;
    setMenu((m) => (m?.kunci === kunci ? null : { kunci, x: Math.max(0, r.right - 224 - w.left), y: atas - w.top }));
  }, []);
  const barisMenu = menu ? isi.barang.find((b) => b.kunci === menu.kunci) : undefined;
  const dariMenu = (a: AksiTabel) => { setMenu(null); kirim(a); };
  useEffect(() => {
    if (!menu) return;
    const tutup = (e: Event) => { if (!(e.target instanceof Element && e.target.closest("[role=menu], [aria-haspopup=menu]"))) setMenu(null); };
    window.addEventListener("pointerdown", tutup);
    document.querySelector<HTMLElement>("[data-menu-barang] button")?.focus({ preventScroll: true });
    return () => window.removeEventListener("pointerdown", tutup);
  }, [menu]);

  /** Enter turun satu baris di kolom yang sama (Shift+Enter naik), Alt+panah menggeser barang, Ctrl atau Cmd+S menyimpan. */
  const tombolKeyboard = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); simpan(); return; }
    const el = e.target as HTMLElement;
    const kolom = el.dataset.kol;
    if (!kolom) return;
    if (e.key === "Enter") {
      e.preventDefault();
      const sekolom = [...e.currentTarget.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(`[data-kol="${kolom}"]`)].filter((x) => x.offsetParent !== null);
      const tujuan = sekolom[sekolom.indexOf(el as HTMLInputElement) + (e.shiftKey ? -1 : 1)];
      tujuan?.focus();
      tujuan?.select();
    } else if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      const kunci = el.closest<HTMLElement>("[data-barang]")!.dataset.barang!;
      fokus.current = `[data-barang="${kunci}"] [data-kol="${kolom}"]`;
      kirim({ jenis: "geser", kunci, arah: e.key === "ArrowUp" ? -1 : 1 });
    }
  };

  const ubahKepala = (k: Partial<typeof kepala>) => { tandai(); setKepala((s) => ({ ...s, ...k })); };
  const ubahSetelan = (k: Partial<typeof setelan>) => { tandai(); setSetelan((s) => ({ ...s, ...k })); };
  const isianKepala = (k: "peserta" | "hari" | "titik", label: string) => (
    <div className="bidang">
      <label className="label" htmlFor={`r-${k}`}>{label}</label>
      <input id={`r-${k}`} type="number" min={1} step={1} disabled={terkunci} value={kepala[k]} onChange={(e) => ubahKepala({ [k]: e.target.value })} className="isian min-h-11" />
    </div>
  );
  const isianPersen = (k: "fee" | "ppn", label: string) => (harga && !terkunci
    ? <span className="inline-flex items-center gap-1.5">{label}<input type="number" min={0} max={100} step="any" className="isian isian-kecil angka !w-20 text-right max-md:min-h-11" aria-label={`Persentase ${label}`} value={setelan[k]} onChange={(e) => ubahSetelan({ [k]: e.target.value })} onWheel={(e) => e.currentTarget.blur()} />%</span>
    : <span>{label} {(Number(setelan[k]) || 0).toLocaleString("id-ID")}%</span>);
  const uangKaki = (n: number) => (adaHarga ? rp(n) : "-");
  const kolom = 9 + (harga ? 1 : 0) + (terkunci ? 0 : 1);
  const lencanaHarga = disetujui ? <span className="lencana lencana-emerald">Harga resmi</span> : <span className="lencana lencana-amber">Belum disetujui</span>;
  const semuaTerlipat = isi.bagian.length > 0 && isi.bagian.every((b) => lipat.has(b.id));
  const hapusanTerakhir = isi.hapusan.at(-1);

  return (
    <div className="relative space-y-6" onKeyDown={tombolKeyboard} ref={wadah}>
      <PanelPersetujuan id={id} versi={versi} data={persetujuan} berubah={berubah} terpilih={isi.barang.length} pemeriksa={!!harga} total={resmi?.total ?? null} grandTotal={kaki.grandTotal} sebutan="barang" />

      <div className="kartu">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
          <div className="bidang col-span-2">
            <label className="label" htmlFor="r-nama">Nama rancangan</label>
            <input id="r-nama" maxLength={120} disabled={terkunci} value={kepala.nama} onChange={(e) => ubahKepala({ nama: e.target.value })} className="isian min-h-11" />
          </div>
          {isianKepala("peserta", "Peserta")}
          {isianKepala("hari", "Hari di lokasi")}
          {isianKepala("titik", "Titik")}
          <div className="bidang">
            <label className="label" htmlFor="r-tanggal">Hari H</label>
            <input id="r-tanggal" type="date" disabled={terkunci} value={kepala.tanggalAcara} onChange={(e) => ubahKepala({ tanggalAcara: e.target.value })} className="isian min-h-11" />
          </div>
        </div>
      </div>

      {harga && (
        <section className="kartu space-y-4" aria-labelledby="judul-harga" data-panel="harga-rancangan">
          <div>
            <h2 id="judul-harga" className="judul-kartu">Biaya dan harga jual</h2>
            <p className="subjudul-kartu">Hanya terlihat oleh Superadmin dan Pemilik.{harga.contoh?.tanda ? ` Catatan RAB contoh: ${harga.contoh.tanda}.` : ""}</p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="bidang">
              <label className="label" htmlFor="r-grade">Grade</label>
              <select id="r-grade" disabled={terkunci} value={setelan.grade} onChange={(e) => ubahSetelan({ grade: e.target.value })} className="isian min-h-11">
                <option value="">Belum dipilih</option>
                {harga.grade.map((g) => <option key={g.kode} value={g.kode}>Grade {g.kode}, margin {(g.kode === setelan.grade && harga.marginDisetujui !== null ? harga.marginDisetujui : g.margin).toLocaleString("id-ID")}%</option>)}
              </select>
            </div>
            <div className="bidang">
              <label className="label" htmlFor="r-dasar">NET barang tambahan dari beberapa RAB</label>
              <select id="r-dasar" disabled={terkunci} value={setelan.dasar} onChange={(e) => ubahSetelan({ dasar: e.target.value as DasarHarga })} className="isian min-h-11">
                {DASAR_HARGA.map((d) => <option key={d} value={d}>{LABEL_DASAR[d]}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="ubin">
              <div className="text-xs font-semibold text-slate-500">Total NET</div>
              <div className="font-heading text-xl font-bold text-slate-900 angka" data-angka="total-net">{rp(Math.round(totalNet * 100) / 100)}</div>
              <div className="text-[11px] text-slate-500">{harga.contoh ? `RAB contoh ${harga.contoh.net ? rp(harga.contoh.net) : "tidak mencatat NET"}` : "Dari NET tiap barang"}</div>
            </div>
            <div className="ubin">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">Total harga jual {adaHarga && lencanaHarga}</div>
              <div className="font-heading text-xl font-bold text-slate-900 angka" data-angka="harga-resmi">{adaHarga ? rp(totalJual) : "Pilih grade"}</div>
              <div className="text-[11px] text-slate-500">{harga.contoh ? `RAB contoh ${harga.contoh.jual ? rp(harga.contoh.jual) : "tidak mencatat harga jual"}` : "Belum termasuk Management Fee dan PPN"}</div>
            </div>
            <div className="ubin">
              <div className="text-xs font-semibold text-slate-500">Margin sebenarnya</div>
              <div className="font-heading text-xl font-bold text-slate-900 angka" data-angka="margin-nyata">{adaHarga && totalJual > 0 ? `${((1 - totalNet / totalJual) * 100).toLocaleString("id-ID", { maximumFractionDigits: 2 })}%` : "-"}</div>
              <div className="text-[11px] text-slate-500">{adaHarga ? `Setelan grade ${margin!.toLocaleString("id-ID")}%, naik karena pembulatan` : "Muncul sesudah grade dipilih"}</div>
            </div>
            <div className="ubin">
              <div className="text-xs font-semibold text-slate-500">Belum ada NET</div>
              <div className="font-heading text-xl font-bold text-slate-900 angka" data-angka="tanpa-harga">{tanpaHarga.length} barang</div>
              <div className="text-[11px] text-slate-500">{tanpaHarga.length ? "Belum masuk total. Isi NET-nya atau hapus barangnya sebelum menyetujui" : "Semua barang sudah ber-NET"}</div>
            </div>
          </div>
          {!terkunci && bisaNol.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-700">
              <span className="min-w-0 flex-1 basis-64">{bisaNol.length} barang juga tidak berharga di RAB contoh, biasanya karena sudah termasuk di barang lain.</span>
              <button type="button" className="tombol tombol-garis min-h-11" onClick={() => kirim({ jenis: "netNol", kunci: new Set(bisaNol.map((x) => x.b.kunci)) })}>Isi NET 0 untuk {bisaNol.length} barang</button>
            </div>
          )}
        </section>
      )}

      <div role="tablist" aria-label="Bagian rancangan" className="flex flex-wrap gap-1 border-b border-slate-200">
        {[{ kunci: "tabel", label: "Tabel RAB" }, ...p.tab].map((t) => (
          <button key={t.kunci} type="button" role="tab" id={`tab-${t.kunci}`} aria-selected={tabAktif === t.kunci} aria-controls={`isi-${t.kunci}`} onClick={() => setTabAktif(t.kunci)} className={`-mb-px inline-flex min-h-11 items-center border-b-2 px-3 py-2 text-sm font-semibold ${tabAktif === t.kunci ? "border-blue-600 text-blue-700" : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"}`}>{t.label}</button>
        ))}
      </div>
      {p.tab.map((t) => <div key={t.kunci} role="tabpanel" id={`isi-${t.kunci}`} aria-labelledby={`tab-${t.kunci}`} hidden={tabAktif !== t.kunci}>{t.isi}</div>)}

      <div role="tabpanel" id="isi-tabel" aria-labelledby="tab-tabel" hidden={tabAktif !== "tabel"} className="space-y-6">
        {panel === "usulan" && <PanelUsulan daftar={usulan} namaContoh={p.tabel.contoh?.nama ?? null} tutup={() => setPanel(null)} terapkan={(d) => { kirim({ jenis: "usulan", daftar: d }); setPanel(null); }} />}
        {panel === "biasanya" && <PanelBiasanyaAda daftar={belumAda(p.lazim, isi.barang)} bagian={isi.bagian} tutup={() => setPanel(null)} tambahkan={(d, tujuan) => {
          const baru = tujuan ? undefined : { id: kunciBaru("b"), judul: "Kebutuhan tambahan" };
          kirim({ jenis: "tambah", bagian: baru, barang: d.map((k) => barisBaru(tujuan ?? baru!.id, k.kategori, { nama: k.nama, satuan: k.satuan, teksQty: String(k.jumlah) })) });
          setPanel(null);
        }} />}

        <div className="kartu kartu-tabel kartu-rab" data-panel="tabel-rab">
          <div className="space-y-4 p-5 md:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="judul-kartu">Tabel RAB</h2>
                <p className="subjudul-kartu">{isi.barang.length} barang di {isi.bagian.length} bagian{p.tabel.contoh ? `, dimulai dari RAB ${p.tabel.contoh.nama}` : ""}.{!terkunci && <span className="max-md:hidden"> Enter turun satu baris, Alt+panah menggeser barang.</span>}</p>
              </div>
              {!terkunci && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="tombol tombol-garis max-md:min-h-11" aria-expanded={panel === "usulan"} onClick={() => setPanel((x) => (x === "usulan" ? null : "usulan"))}>Sesuaikan qty</button>
                  <button type="button" className="tombol tombol-garis max-md:min-h-11" aria-expanded={panel === "biasanya"} onClick={() => setPanel((x) => (x === "biasanya" ? null : "biasanya"))}>Yang biasanya ada</button>
                </div>
              )}
            </div>
            {!harga && (
              <p className="text-sm text-slate-700" data-panel={resmi ? "harga-jual-tim" : "menunggu-grade"}>
                {resmi && <>{lencanaHarga} </>}
                {!resmi ? "Harga jual belum ada. Harganya muncul sesudah Pemilik memilih grade, sedangkan barang, qty, dan vendor sudah bisa disusun dan diajukan." : disetujui ? "Harga ini sudah dikunci Pemilik." : `Harga masih bisa berubah sampai Pemilik menyetujui rancangan ini, jadi jangan dikirim ke klien dulu.${tanpaHarga.length ? ` ${tanpaHarga.length} barang belum berharga dan belum masuk total.` : ""}`}
              </p>
            )}
            <div className="flex flex-wrap gap-2" role="group" aria-label="Saring menurut kategori">
              {[["", { n: hitung.length, jual: totalJual }] as const, ...perKategori].map(([k, v]) => {
                const aktif = (saringKategori ?? "") === k;
                return (
                  <button key={k || "semua"} type="button" aria-pressed={aktif} data-kategori={k || "semua"} onClick={() => setSaringKategori(aktif || !k ? null : k)} className={`rounded-lg border px-3 py-1.5 text-left text-xs max-md:min-h-11 ${aktif ? "border-blue-600 bg-blue-50 text-blue-800" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"}`}>
                    <span className="block font-semibold">{k || "Semua"} <span className="font-normal text-slate-500">{v.n}</span></span>
                    {adaHarga && <span className="angka block text-[11px] text-slate-500">{rp(v.jual)}</span>}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input type="search" className="isian max-md:min-h-11 sm:max-w-xs" placeholder="Cari barang, ukuran, vendor, catatan" aria-label="Cari di tabel" value={cari} onChange={(e) => setCari(e.target.value)} />
              {harga && (
                <select className="isian w-auto max-md:min-h-11" aria-label="Saring yang perlu diperiksa" value={saringPeriksa} onChange={(e) => setSaringPeriksa(e.target.value as typeof saringPeriksa)}>
                  <option value="">Semua keadaan</option>
                  <option value="tanpa">Belum ada NET ({hitung.filter((x) => x.satuanNet === null).length})</option>
                  <option value="cek">Perlu dicek ({perluDilihat.size})</option>
                </select>
              )}
              <button type="button" className="tombol tombol-garis max-md:min-h-11" onClick={() => setLipat(semuaTerlipat ? new Set() : new Set(isi.bagian.map((b) => b.id)))}>{semuaTerlipat ? "Buka semua bagian" : "Lipat semua bagian"}</button>
              {menyaring && <span className="text-xs text-slate-500" role="status">{jumlahLolos} dari {hitung.length} barang tampil. Total tetap menghitung semuanya. <button type="button" className="tombol-tautan" onClick={() => { setCari(""); setSaringKategori(null); setSaringPeriksa(""); }}>Hapus saringan</button></span>}
            </div>
          </div>

          <div className="geser-rab">
            <table className="tabel-rab" data-net={harga ? "" : undefined}>
              <colgroup>
                <col className="hanya-hp" /><col className="hanya-lebar w-9" /><col /><col className={harga ? "w-[5.75rem]" : "w-[7rem]"} /><col className="w-[7rem]" /><col className="w-[6rem]" />
                {harga && <col className="w-[6.25rem]" />}<col className="w-[6.25rem]" /><col className="w-[7rem]" /><col className="w-[7rem]" /><col className={harga ? "w-[5.25rem]" : "w-[7rem]"} />{!terkunci && <col className="w-9" />}
              </colgroup>
              <thead>
                <tr><th className="hanya-hp" /><th className="hanya-lebar text-right">No</th><th>Item</th><th>Ukuran</th><th>Qty</th><th>Freq</th>{harga && <th className="text-right">NET satuan</th>}<th className="text-right">Harga satuan</th><th className="text-right">Jumlah</th><th>Vendor</th><th>Catatan</th>{!terkunci && <th><span className="sr-only">Tindakan</span></th>}</tr>
              </thead>
              {isi.bagian.map((g, i) => {
                const daftar = perBagian.get(g.id) ?? [];
                const terlihat = menyaring ? daftar.filter(lolos) : daftar;
                if (menyaring && terlihat.length === 0) return null;
                const tutup = lipat.has(g.id) && !menyaring;
                const huruf = hurufBagian(i);
                const sub = daftar.reduce((t, x) => t + (x.jumlah ?? 0), 0);
                return (
                  <tbody key={g.id} data-bagian={g.id}>
                    <tr className="kepala-bagian">
                      <th colSpan={kolom} scope="rowgroup">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <button type="button" className="tombol-baris" aria-expanded={!tutup} aria-label={`${tutup ? "Buka" : "Lipat"} bagian ${huruf}`} onClick={() => setLipat((s) => { const n = new Set(s); if (n.has(g.id)) n.delete(g.id); else n.add(g.id); return n; })}><svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" className={tutup ? "-rotate-90" : ""}><path d="M3 6l5 5 5-5" /></svg></button>
                          <span className="font-heading text-sm font-bold text-slate-900">{huruf}</span>
                          {terkunci ? <span className="min-w-0 flex-1 text-sm font-bold text-slate-900">{g.judul}</span> : <textarea rows={1} className="sel sel-panjang min-w-0 flex-1 basis-40 !text-sm font-bold text-slate-900 max-md:basis-[calc(100%-6rem)]" maxLength={PANJANG.judul} value={g.judul} placeholder="Nama bagian" aria-label={`Nama bagian ${huruf}`} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} onChange={(e) => kirim({ jenis: "judul", id: g.id, judul: e.target.value.replace(/\s*\n\s*/g, " ") })} />}
                          <span className="text-xs font-normal text-slate-500 max-md:pl-3">{daftar.length} barang</span>
                          {!terkunci && (
                            <span className="flex">
                              <button type="button" className="tombol-baris" disabled={i === 0} aria-label={`Naikkan bagian ${huruf}`} onClick={() => kirim({ jenis: "geserBagian", id: g.id, arah: -1 })}><svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 13V3M4 7l4-4 4 4" /></svg></button>
                              <button type="button" className="tombol-baris" disabled={i === isi.bagian.length - 1} aria-label={`Turunkan bagian ${huruf}`} onClick={() => kirim({ jenis: "geserBagian", id: g.id, arah: 1 })}><svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 3v10M4 9l4 4 4-4" /></svg></button>
                              <button type="button" className="tombol-baris hover:!text-rose-600" disabled={isi.bagian.length === 1} aria-label={`Hapus bagian ${huruf}`} onClick={() => kirim({ jenis: "hapusBagian", id: g.id })}><svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4l8 8M12 4l-8 8" /></svg></button>
                            </span>
                          )}
                          <span className="angka ml-auto text-sm font-bold text-slate-900" data-sub-total>{adaHarga ? rp(sub) : ""}</span>
                        </div>
                      </th>
                    </tr>
                    {!tutup && terlihat.map((x) => (
                      <BarisBarang key={x.b.kunci} b={x.b} no={menyaring ? daftar.indexOf(x) + 1 : terlihat.indexOf(x) + 1} net={harga ? { h: x.h, satuan: x.satuanNet } : null} adaHarga={adaHarga} resmi={x.satuan} terkunci={terkunci} kategori={p.kategori} kirim={kirim} bukaMenu={bukaMenu} />
                    ))}
                    {!tutup && !terkunci && !menyaring && <tr className="baris-tambah"><td colSpan={kolom}><button type="button" className="tombol-tautan min-h-8 max-md:min-h-11" onClick={() => tambahBarang(g.id)}>Tambah barang di {huruf}</button></td></tr>}
                  </tbody>
                );
              })}
            </table>
          </div>
          {menyaring && jumlahLolos === 0 && <p className="px-6 py-8 text-center text-sm text-slate-500">Tidak ada barang yang cocok dengan saringan ini.</p>}
          {!terkunci && !menyaring && <div className="px-5 py-3 md:px-6"><button type="button" className="tombol tombol-garis max-md:min-h-11" onClick={tambahBagian}>Tambah bagian</button></div>}

          <dl className="kaki-rab" data-panel="kaki-rab">
            {([
              ["total", <span key="t">Total <span className="font-normal text-slate-500">(belum termasuk pajak)</span></span>, kaki.total],
              ["fee", <Fragment key="f">{isianPersen("fee", "Management Fee")}</Fragment>, kaki.fee],
              ["sub-total", "Sub total", kaki.subTotal],
              ["ppn", <Fragment key="p">{isianPersen("ppn", "PPN")}</Fragment>, kaki.ppn],
              ["grand-total", "Grand Total", kaki.grandTotal],
            ] as const).map(([k, label, n]) => <div key={k} data-kaki={k}><dt>{label}</dt><dd className="angka">{uangKaki(n)}</dd></div>)}
          </dl>
        </div>
      </div>

      {!terkunci && (
        <div className="bilah-simpan">
          {galat && <p role="alert" className="w-full rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{galat}</p>}
          <button type="button" data-leo="simpan-rancangan" className="tombol tombol-utama min-h-11" disabled={proses || !berubah} onClick={simpan}>{proses ? "Menyimpan" : "Simpan rancangan"}</button>
          <div className="flex min-w-0 flex-1 flex-col md:flex-row md:items-center md:gap-3">
            <span role="status" data-status-simpan className={`text-sm ${galat ? "font-semibold text-rose-700" : berubah ? "text-amber-800" : "text-slate-500"}`}>{proses ? "Sedang menyimpan." : galat ? "Belum tersimpan." : berubah ? "Ada perubahan yang belum disimpan." : simpanan ? `Tersimpan pukul ${simpanan}.` : "Semua perubahan sudah tersimpan."}</span>
            <span className="text-sm md:ml-auto font-semibold text-slate-900">{adaHarga && <>Grand Total <span className="angka whitespace-nowrap">{rp(kaki.grandTotal)}</span></>}</span>
          </div>
          {hapusanTerakhir && <button type="button" className="tombol tombol-garis min-h-11 min-w-0 max-w-full max-md:order-last max-md:w-full" onClick={() => kirim({ jenis: "urungkan" })}><span className="truncate">Urungkan hapus {hapusanTerakhir.nama}</span></button>}
        </div>
      )}
      {!terkunci && p.bolehHapus && <FormulirAksi aksi={hapusRancanganFormulir.bind(null, id, versi)} pesanKonfirmasi={`Hapus rancangan ${p.kepala.nama}?`}><button type="submit" className="tombol-tautan-bahaya min-h-11">Hapus rancangan</button></FormulirAksi>}

      {menu && barisMenu && (
        <div role="menu" data-menu-barang aria-label={`Tindakan untuk ${barisMenu.nama || "barang baru"}`} className="absolute z-50 !m-0 w-56 rounded-lg border border-slate-200 bg-white p-1 shadow-lg" style={{ left: menu.x, top: menu.y }} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setMenu(null); } }}>
          <button type="button" role="menuitem" className="butir-menu" onClick={() => dariMenu({ jenis: "gandakan", kunci: barisMenu.kunci, kunciBaru: kunciBaru("tambahan-") })}>Gandakan</button>
          <button type="button" role="menuitem" className="butir-menu" onClick={() => dariMenu({ jenis: "geser", kunci: barisMenu.kunci, arah: -1 })}>Naikkan</button>
          <button type="button" role="menuitem" className="butir-menu" onClick={() => dariMenu({ jenis: "geser", kunci: barisMenu.kunci, arah: 1 })}>Turunkan</button>
          {isi.bagian.length > 1 && (
            <label className="block px-3 py-1.5 text-xs text-slate-500">Pindah ke bagian
              <select className="isian isian-kecil mt-1 max-md:min-h-11" value={barisMenu.bagian} onChange={(e) => dariMenu({ jenis: "pindah", kunci: barisMenu.kunci, bagian: e.target.value })}>{isi.bagian.map((b, i) => <option key={b.id} value={b.id}>{hurufBagian(i)}. {b.judul}</option>)}</select>
            </label>
          )}
          <button type="button" role="menuitem" className="butir-menu !text-rose-600" onClick={() => dariMenu({ jenis: "hapus", kunci: barisMenu.kunci })}>Hapus barang</button>
        </div>
      )}
      {!terkunci && <datalist id="saran-barang">{p.saran.map((s) => <option key={s.nama} value={s.nama} />)}</datalist>}
      {!terkunci && <datalist id="saran-vendor">{p.vendor.map((v) => <option key={v} value={v} />)}</datalist>}
    </div>
  );
}
