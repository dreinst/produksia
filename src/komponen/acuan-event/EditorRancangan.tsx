"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import FormulirAksi from "@/komponen/FormulirAksi";
import PanelPersetujuan, { type Persetujuan } from "@/komponen/acuan-event/PanelPersetujuan";
import { hapusRancanganFormulir, simpanRancanganFormulir } from "@/lib/aksi/acuanEvent";
import {
  DASAR_HARGA, LABEL_DASAR, PANJANG_CATATAN_BUTIR, PANJANG_NAMA_BUTIR, PANJANG_SATUAN_BUTIR, PANJANG_VENDOR_BUTIR,
  hargaResmiPratinjau, netButir, netSatuan, ringkasRancangan, type Butir, type ButirTim, type DasarHarga, type Harga, type HargaResmiTampil,
} from "@/lib/acuanEvent";

/*
 * Editor rancangan RAB. `harga` null bagi peran tanpa grade-event.kelola: isian NET dan kartu biaya tidak dirender, dan
 * datanya memang tidak dikirim server. `resmi` = harga resmi hitungan server untuk butir terpilih, null selama grade
 * belum dipilih; peran tanpa `harga` hanya membacanya. Isian memakai state, dan simpan memanggil aksi langsung (bukan
 * <form action>) supaya isian tetap utuh saat server menolak. Halaman memasang ulang komponen ini lewat key={versi}
 * sesudah tersimpan. data-label ditulis di sini (teksnya sama dengan judul kolom) supaya label isian di HP sudah ada
 * sejak HTML pertama, tidak menunggu LabelTabelKartu.
 */

export type DataHarga = {
  dasarHarga: DasarHarga;
  gradeKode: string;
  grade: { kode: string; margin: number }[];
  /** Margin di potret persetujuan; null = belum disetujui, dipakai margin grade saat ini. */
  marginDisetujui: number | null;
  peringatan: string[];
  acaraNyata: { nama: string; peserta: number | null; hari: number | null; titik: number | null; totalNet: number }[];
  butir: Record<string, { harga: Harga | null; netIsi: number | null }>;
};
type Kepala = { nama: string; peserta: number; hari: number; titik: number; tanggalAcara: string };
/** Angka disimpan sebagai teks isian supaya "1," yang belum selesai diketik tidak hilang. */
type Baris = ButirTim & { teksJumlah: string; harga: Harga | null; teksNet: string };

const rp = (n: number) => `Rp ${n.toLocaleString("id-ID", { maximumFractionDigits: 2 })}`;
const LABEL_SIFAT: Record<ButirTim["sifat"], [string, string]> = { wajib: ["Wajib", "lencana-blue"], sering: ["Sering", "lencana-emerald"], opsional: ["Opsional", "lencana-slate"], tambahan: ["Tambahan", "lencana-amber"] };
const angka = (t: string) => (t.trim() === "" ? null : Number(t));

type Props = { id: string; versi: number; terkunci: boolean; bolehHapus: boolean; kepala: Kepala; butir: ButirTim[]; harga: DataHarga | null; resmi: HargaResmiTampil | null; persetujuan: Persetujuan };

export default function EditorRancangan({ id, versi, terkunci, bolehHapus, kepala: awal, butir, harga, resmi, persetujuan }: Props) {
  const router = useRouter();
  const [kepala, setKepala] = useState({ nama: awal.nama, peserta: String(awal.peserta), hari: String(awal.hari), titik: String(awal.titik), tanggalAcara: awal.tanggalAcara });
  const [baris, setBaris] = useState<Baris[]>(() => butir.map((b) => ({ ...b, teksJumlah: String(b.jumlah), harga: harga?.butir[b.kunci]?.harga ?? null, teksNet: harga?.butir[b.kunci]?.netIsi?.toString() ?? "" })));
  const [dasar, setDasar] = useState<DasarHarga>(harga?.dasarHarga ?? "median");
  const [grade, setGrade] = useState(harga?.gradeKode ?? "");
  const [berubah, setBerubah] = useState(false);
  const [semua, setSemua] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [proses, mulai] = useTransition();

  const ubah = (kunci: string, isi: Partial<Baris>) => { setBerubah(true); setBaris((d) => d.map((b) => (b.kunci === kunci ? { ...b, ...isi } : b))); };
  const ubahKepala = (isi: Partial<typeof kepala>) => { setBerubah(true); setKepala((k) => ({ ...k, ...isi })); };

  const hitung = useMemo<Butir[]>(() => baris.map((b) => ({ ...b, jumlah: Number(b.teksJumlah) || 0, netIsi: angka(b.teksNet) })), [baris]);
  const ringkas = harga ? ringkasRancangan(hitung, dasar) : null;
  const terpilih = baris.filter((b) => b.pilih).length;
  const margin = harga ? (harga.marginDisetujui ?? harga.grade.find((g) => g.kode === grade)?.margin) : undefined;
  const adaHarga = harga ? margin !== undefined : !!resmi;
  /** Harga resmi satuan: null = belum ada harga, undefined = baru dicentang dan dihitung server sesudah disimpan. */
  const satuanResmi = (b: Baris): number | null | undefined => {
    if (!harga) return resmi?.satuan[b.kunci];
    const net = netSatuan({ harga: b.harga, netIsi: angka(b.teksNet) }, dasar);
    return net === null || margin === undefined ? null : hargaResmiPratinjau(net, margin);
  };
  const jumlahResmi = (b: Baris) => { const s = satuanResmi(b); return typeof s === "number" ? Math.round(s * (Number(b.teksJumlah) || 0) * 100) / 100 : null; };
  // sesudah tersimpan dipakai total server, selama diubah dipakai jumlah baris di layar
  const totalResmi = resmi && !berubah ? resmi.total : baris.filter((b) => b.pilih).reduce((t, b) => t + (jumlahResmi(b) ?? 0), 0);
  const tanpaResmi = adaHarga ? baris.filter((b) => b.pilih && jumlahResmi(b) === null).map((b) => b.nama || "baris baru") : [];
  const kolomHarga = !!harga || !!resmi;
  const disetujui = persetujuan.status === "DISETUJUI";
  const lencanaHarga = disetujui ? <span className="lencana lencana-emerald">Harga resmi</span> : <span className="lencana lencana-amber">Belum disetujui</span>;
  const opsional = baris.filter((b) => b.sifat === "opsional" && !b.pilih).length;
  const tampil = baris.filter((b) => semua || terkunci ? !terkunci || b.pilih : b.pilih || b.sifat !== "opsional");
  const kategori = [...new Set(tampil.map((b) => b.kategori))];
  const semuaKategori = [...new Set(baris.map((b) => b.kategori))];

  const tambah = () => {
    setBerubah(true);
    setBaris((d) => [...d, { kunci: `tambahan-${Date.now().toString(36)}-${d.length}`, nama: "", kategori: semuaKategori[0] ?? "Lainnya", satuan: "paket", sifat: "tambahan", frekuensi: "", caraJumlah: "", pilih: true, jumlah: 1, teksJumlah: "1", vendor: "", catatan: "", opsiVendor: [], harga: null, teksNet: "" }]);
  };
  const simpan = () => mulai(async () => {
    setGalat(null);
    const hasil = await simpanRancanganFormulir(id, {
      versi, ...kepala, ...(harga ? { dasarHarga: dasar, gradeKode: grade } : {}),
      butir: baris.map((b) => ({
        kunci: b.kunci, pilih: b.pilih, jumlah: Number(b.teksJumlah), vendor: b.vendor, catatan: b.catatan,
        ...(harga ? { netIsi: angka(b.teksNet) } : {}),
        ...(b.sifat === "tambahan" ? { nama: b.nama, kategori: b.kategori, satuan: b.satuan } : {}),
      })),
    });
    if (hasil.galat) setGalat(hasil.galat);
    else router.refresh();
  });

  const isianKepala = (k: "peserta" | "hari" | "titik", label: string) => (
    <div className="bidang">
      <label className="label" htmlFor={`r-${k}`}>{label}</label>
      <input id={`r-${k}`} type="number" min={1} step={1} disabled={terkunci} value={kepala[k]} onChange={(e) => ubahKepala({ [k]: e.target.value })} className="isian min-h-11" />
    </div>
  );

  return (
    <>
      <PanelPersetujuan id={id} versi={versi} data={persetujuan} berubah={berubah} terpilih={terpilih} pemeriksa={!!harga} total={resmi?.total ?? null} />

      <div className="kartu space-y-4">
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
        {!terkunci && <p className="petunjuk">Kalau skala diubah, jumlah yang belum kamu sentuh dihitung ulang saat disimpan.</p>}
      </div>

      {harga && ringkas && (
        <section className="kartu space-y-4" aria-labelledby="judul-harga" data-panel="harga-rancangan">
          <div>
            <h2 id="judul-harga" className="judul-kartu">Biaya dan harga jual</h2>
            <p className="subjudul-kartu">Hanya terlihat oleh Superadmin dan Pemilik.</p>
          </div>
          <div role="note" className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <p>NET di sini berasal dari acara sebelumnya. Biaya lebih banyak ditentukan kelas acara daripada jumlah peserta, jadi bandingkan dengan acara nyata di bawah sebelum menyetujui.</p>
            {harga.peringatan.length > 0 && <ul className="mt-1 list-disc pl-5">{harga.peringatan.map((p, i) => <li key={i}>{p}</li>)}</ul>}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="bidang">
              <label className="label" htmlFor="r-dasar">Dasar harga</label>
              <select id="r-dasar" disabled={terkunci} value={dasar} onChange={(e) => { setBerubah(true); setDasar(e.target.value as DasarHarga); }} className="isian min-h-11">
                {DASAR_HARGA.map((d) => <option key={d} value={d}>{LABEL_DASAR[d]} dari data</option>)}
              </select>
            </div>
            <div className="bidang">
              <label className="label" htmlFor="r-grade">Grade</label>
              <select id="r-grade" disabled={terkunci} value={grade} onChange={(e) => { setBerubah(true); setGrade(e.target.value); }} className="isian min-h-11">
                <option value="">Belum dipilih</option>
                {harga.grade.map((g) => <option key={g.kode} value={g.kode}>Grade {g.kode}, margin {(g.kode === grade && harga.marginDisetujui !== null ? harga.marginDisetujui : g.margin).toLocaleString("id-ID")}%</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="ubin">
              <div className="text-xs font-semibold text-slate-500">Total NET</div>
              <div className="font-heading text-xl font-bold text-slate-900 angka" data-angka="total-net">{rp(ringkas.total)}</div>
              <div className="text-[11px] text-slate-500">Rentang {rp(ringkasRancangan(hitung, "terendah").total)} sampai {rp(ringkasRancangan(hitung, "tertinggi").total)}</div>
            </div>
            <div className="ubin">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">Total harga jual {adaHarga && lencanaHarga}</div>
              <div className="font-heading text-xl font-bold text-slate-900 angka" data-angka="harga-resmi">{adaHarga ? rp(totalResmi) : "Pilih grade"}</div>
              <div className="text-[11px] text-slate-500">Harga satuan dibulatkan ke atas, lalu dikali jumlah</div>
            </div>
            <div className="ubin">
              <div className="text-xs font-semibold text-slate-500">Margin sebenarnya</div>
              <div className="font-heading text-xl font-bold text-slate-900 angka" data-angka="margin-nyata">{adaHarga && totalResmi > 0 ? `${((1 - ringkas.total / totalResmi) * 100).toLocaleString("id-ID", { maximumFractionDigits: 2 })}%` : "-"}</div>
              <div className="text-[11px] text-slate-500">{adaHarga ? `Setelan grade ${margin!.toLocaleString("id-ID")}%, naik karena pembulatan` : "Muncul sesudah grade dipilih"}</div>
            </div>
            <div className="ubin">
              <div className="text-xs font-semibold text-slate-500">Belum ada harga</div>
              <div className="font-heading text-xl font-bold text-slate-900 angka" data-angka="tanpa-harga">{ringkas.tanpaHarga.length} kebutuhan</div>
              <div className="text-[11px] text-slate-500">{ringkas.tanpaHarga.length ? `Belum masuk total: ${ringkas.tanpaHarga.map((n) => n || "baris baru").join(", ")}` : "Semua yang dipilih sudah berharga"}</div>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <table className="tabel"><thead><tr><th>Kategori</th><th className="text-right">NET</th></tr></thead>
              <tbody>{ringkas.perKategori.map((k) => <tr key={k.kategori}><td>{k.kategori}</td><td className="text-right angka">{k.total ? rp(k.total) : "Belum ada harga"}</td></tr>)}</tbody></table>
            <table className="tabel"><thead><tr><th>Acara nyata</th><th className="text-right">NET total</th></tr></thead>
              <tbody>
                {harga.acaraNyata.map((a) => <tr key={a.nama}><td>{a.nama}<div className="text-xs text-slate-500">{[a.peserta && `${a.peserta.toLocaleString("id-ID")} peserta`, a.hari && `${a.hari} hari`, a.titik && `${a.titik} titik`].filter(Boolean).join(", ") || "Skala tidak tercatat"}</div></td><td className="text-right angka">{rp(a.totalNet)}</td></tr>)}
                {harga.acaraNyata.length === 0 && <tr><td colSpan={2} className="kosong">Belum ada acara dengan NET.</td></tr>}
              </tbody></table>
          </div>
        </section>
      )}

      {!harga && !resmi && (
        <section className="kartu" data-panel="menunggu-grade">
          <h2 className="judul-kartu">Harga jual belum ada</h2>
          <p className="subjudul-kartu">Harga jual muncul di sini sesudah Pemilik memilih grade untuk rancangan ini. Kebutuhan, jumlah, dan vendor sudah bisa disusun dan diajukan.</p>
        </section>
      )}

      {!harga && resmi && (
        <section className="kartu space-y-4" aria-labelledby="judul-jual" data-panel="harga-jual-tim">
          <div>
            <h2 id="judul-jual" className="judul-kartu flex flex-wrap items-center gap-2">Harga jual {lencanaHarga}</h2>
            <p className="subjudul-kartu">{disetujui ? "Harga ini sudah dikunci Pemilik." : "Harga masih bisa berubah sampai Pemilik menyetujui rancangan ini, jadi jangan dikirim ke klien dulu."}</p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="ubin">
              <div className="text-xs font-semibold text-slate-500">Total harga jual</div>
              <div className="font-heading text-xl font-bold text-slate-900 angka" data-angka="harga-jual-tim">{rp(totalResmi)}</div>
              <div className="text-[11px] text-slate-500">Dari {terpilih} kebutuhan yang dipilih</div>
            </div>
            <div className="ubin">
              <div className="text-xs font-semibold text-slate-500">Belum ada harga</div>
              <div className="font-heading text-xl font-bold text-slate-900 angka">{tanpaResmi.length} kebutuhan</div>
              <div className="text-[11px] text-slate-500">{tanpaResmi.length ? `Belum masuk total: ${tanpaResmi.join(", ")}` : "Semua yang dipilih sudah berharga"}</div>
            </div>
          </div>
        </section>
      )}

      <div className="kartu kartu-tabel" data-panel="kebutuhan">
        <div className="kepala-kartu flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="judul-kartu">Kebutuhan</h2>
            <p className="subjudul-kartu">{terpilih} dari {baris.length} kebutuhan dipilih. Yang masuk rancangan hanya yang dicentang.</p>
          </div>
          {!terkunci && (
            <div className="flex flex-wrap gap-2">
              {(opsional > 0 || semua) && <button type="button" className="tombol tombol-garis min-h-11" aria-pressed={semua} onClick={() => setSemua((s) => !s)}>{semua ? "Sembunyikan opsional" : `Tampilkan ${opsional} opsional`}</button>}
              <button type="button" className="tombol tombol-garis min-h-11" onClick={tambah}>Tambah baris</button>
            </div>
          )}
        </div>
        <div className="bungkus-tabel">
          <table className={`tabel tabel-kartu ${harga ? "min-w-[69rem]" : resmi ? "min-w-[66rem]" : "min-w-[56rem]"}`}>
            <thead><tr><th>Kebutuhan</th><th>Jumlah</th>{harga && <><th>NET satuan (Rp)</th><th className="text-right">NET</th></>}{kolomHarga && <><th className="text-right">Harga jual satuan</th><th className="text-right">Harga jual</th></>}<th>Vendor</th><th>Catatan</th></tr></thead>
            {kategori.map((kat) => (
              <tbody key={kat}>
                <tr className="max-md:!mb-1 max-md:!mt-4 max-md:!border-0 max-md:!bg-transparent max-md:!p-0 max-md:!shadow-none"><th scope="rowgroup" colSpan={4 + (harga ? 2 : 0) + (kolomHarga ? 2 : 0)} className="bg-slate-50 text-left text-xs font-semibold text-slate-600">{kat}</th></tr>
                {tampil.filter((b) => b.kategori === kat).map((b) => {
                  const net = harga ? netButir({ harga: b.harga, netIsi: angka(b.teksNet), jumlah: Number(b.teksJumlah) || 0 }, dasar) : null;
                  const satuan = satuanResmi(b);
                  const sebutan = b.nama || "baris baru";
                  return (
                    <tr key={b.kunci} data-butir={b.kunci} className={b.pilih ? undefined : "opacity-60"}>
                      <td data-label="Kebutuhan">
                        <div className="flex w-full items-start gap-3 text-left">
                          <input type="checkbox" className="mt-1 h-5 w-5 shrink-0" disabled={terkunci} checked={b.pilih} onChange={(e) => ubah(b.kunci, { pilih: e.target.checked })} aria-label={`Pilih ${sebutan}`} />
                          {b.sifat === "tambahan" && !terkunci ? (
                            <div className="grid w-full gap-2">
                              <input className="isian min-h-11" placeholder="Nama kebutuhan" maxLength={PANJANG_NAMA_BUTIR} value={b.nama} onChange={(e) => ubah(b.kunci, { nama: e.target.value })} aria-label="Nama kebutuhan" />
                              <select className="isian min-h-11" value={b.kategori} onChange={(e) => ubah(b.kunci, { kategori: e.target.value })} aria-label="Kategori">{semuaKategori.map((k) => <option key={k}>{k}</option>)}</select>
                              <div className="flex items-center gap-3">
                                <input className="isian min-h-11 max-w-24" maxLength={PANJANG_SATUAN_BUTIR} value={b.satuan} onChange={(e) => ubah(b.kunci, { satuan: e.target.value })} aria-label="Satuan" />
                                <button type="button" className="tombol-tautan-bahaya whitespace-nowrap" onClick={() => { setBerubah(true); setBaris((d) => d.filter((x) => x.kunci !== b.kunci)); }}>Buang baris</button>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div className="font-semibold text-slate-900">{b.nama}</div>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-normal text-slate-500"><span className={`lencana ${LABEL_SIFAT[b.sifat][1]}`}>{LABEL_SIFAT[b.sifat][0]}</span>{b.frekuensi && <span>Ada di {b.frekuensi}</span>}</div>
                            </div>
                          )}
                        </div>
                      </td>
                      <td data-label="Jumlah">
                        <div className="text-left">
                          <div className="flex items-center gap-2"><input type="number" min={0.01} step="any" className="isian min-h-11 w-20" disabled={terkunci} value={b.teksJumlah} onChange={(e) => ubah(b.kunci, { teksJumlah: e.target.value })} aria-label={`Jumlah ${sebutan}`} /><span className="text-sm text-slate-600">{b.satuan}</span></div>
                          {b.caraJumlah && <div className="mt-1 text-xs text-slate-500">{b.caraJumlah}</div>}
                        </div>
                      </td>
                      {harga && (
                        <>
                          <td data-label="NET satuan (Rp)">
                            <div className="text-left">
                              <input type="number" min={0} step="any" className="isian min-h-11 w-32" disabled={terkunci} value={b.teksNet} placeholder={b.harga ? String(b.harga[dasar]) : "Isi harga"} onChange={(e) => ubah(b.kunci, { teksNet: e.target.value })} aria-label={`NET satuan ${sebutan}`} />
                              <div className="mt-1 text-xs text-slate-500">{b.harga ? (b.harga.jumlahData === 1 ? `Acuan ${rp(b.harga.median)}, 1 data` : `Acuan ${rp(b.harga.terendah)} sampai ${rp(b.harga.tertinggi)}, ${b.harga.jumlahData} data`) : "Belum ada harga"}</div>
                            </div>
                          </td>
                          <td data-label="NET" className="text-right angka whitespace-nowrap">{net === null ? "-" : rp(net)}</td>
                        </>
                      )}
                      {kolomHarga && (
                        <>
                          <td data-label="Harga jual satuan" className="text-right angka whitespace-nowrap">{!b.pilih || !adaHarga ? "-" : typeof satuan === "number" ? rp(satuan) : satuan === null ? "Belum ada harga" : "Simpan dulu"}</td>
                          <td data-label="Harga jual" className="text-right angka whitespace-nowrap">{b.pilih && adaHarga && jumlahResmi(b) !== null ? rp(jumlahResmi(b)!) : "-"}</td>
                        </>
                      )}
                      <td data-label="Vendor">
                        <div className="w-full text-left">
                          <input className="isian min-h-11 min-w-28" list={`v-${b.kunci}`} maxLength={PANJANG_VENDOR_BUTIR} disabled={terkunci} value={b.vendor} placeholder="Pilih atau ketik" onChange={(e) => ubah(b.kunci, { vendor: e.target.value })} aria-label={`Vendor ${sebutan}`} />
                          {b.opsiVendor.length > 0 && <><datalist id={`v-${b.kunci}`}>{b.opsiVendor.map((v) => <option key={v.nama} value={v.nama}>{v.acara}</option>)}</datalist><div className="mt-1 text-xs text-slate-500">Pernah dipakai: {b.opsiVendor.slice(0, 4).map((v) => v.nama).join(", ")}{b.opsiVendor.length > 4 ? ` dan ${b.opsiVendor.length - 4} lagi` : ""}</div></>}
                        </div>
                      </td>
                      <td data-label="Catatan"><input className="isian min-h-11 min-w-28" maxLength={PANJANG_CATATAN_BUTIR} disabled={terkunci} value={b.catatan} onChange={(e) => ubah(b.kunci, { catatan: e.target.value })} aria-label={`Catatan ${sebutan}`} /></td>
                    </tr>
                  );
                })}
              </tbody>
            ))}
          </table>
        </div>
      </div>

      {galat && <p role="alert" className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{galat}</p>}
      {!terkunci && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" data-leo="simpan-rancangan" className="tombol tombol-utama min-h-11" disabled={proses || !berubah} onClick={simpan}>{proses ? "Menyimpan" : "Simpan rancangan"}</button>
          <span role="status" className="text-sm text-slate-500">{berubah ? "Ada perubahan yang belum disimpan." : "Semua perubahan sudah tersimpan."}</span>
          {bolehHapus && <FormulirAksi aksi={hapusRancanganFormulir.bind(null, id, versi)} pesanKonfirmasi={`Hapus rancangan ${awal.nama}?`} className="ml-auto"><button type="submit" className="tombol-tautan-bahaya min-h-11">Hapus rancangan</button></FormulirAksi>}
        </div>
      )}
    </>
  );
}
