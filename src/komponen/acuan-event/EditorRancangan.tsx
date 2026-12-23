"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import FormulirAksi from "@/komponen/FormulirAksi";
import { hapusRancanganFormulir, simpanRancanganFormulir, terapkanRancanganFormulir } from "@/lib/aksi/acuanEvent";
import {
  DASAR_HARGA, LABEL_DASAR, PANJANG_CATATAN_BUTIR, PANJANG_NAMA_BUTIR, PANJANG_SATUAN_BUTIR, PANJANG_VENDOR_BUTIR,
  hargaJualPratinjau, netButir, ringkasRancangan, type Butir, type ButirTim, type DasarHarga, type Harga, type JualTim,
} from "@/lib/acuanEvent";

/*
 * Editor rancangan RAB. `harga` null bagi peran tanpa grade-event.kelola: kolom dan kartu harga tidak dirender, dan
 * datanya memang tidak dikirim server. Peran itu menerima `jual` (harga jual saja, hanya dibaca), null selama grade belum dipilih. Isian memakai state, dan simpan memanggil aksi langsung (bukan <form action>)
 * supaya isian tetap utuh saat server menolak. Halaman memasang ulang komponen ini lewat key={versi} sesudah tersimpan.
 */

export type DataHarga = {
  dasarHarga: DasarHarga;
  gradeKode: string;
  grade: { kode: string; margin: number }[];
  proyek: { id: string; kode: string; nama: string }[];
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

export default function EditorRancangan({ id, versi, terkunci, kepala: awal, butir, harga, jual }: { id: string; versi: number; terkunci: boolean; kepala: Kepala; butir: ButirTim[]; harga: DataHarga | null; jual: JualTim | null }) {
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
  const jualButir = (b: Baris) => { const s = jual?.satuan[b.kunci] ?? null; return s === null ? null : Math.round(s * (Number(b.teksJumlah) || 0)); };
  // sesudah tersimpan dipakai total server (sama dengan yang dilihat Pemilik), selama diubah dipakai jumlah baris
  const totalJual = jual && (berubah ? baris.filter((b) => b.pilih).reduce((t, b) => t + (jualButir(b) ?? 0), 0) : jual.total);
  const tanpaJual = jual ? baris.filter((b) => b.pilih && jualButir(b) === null).map((b) => b.nama || "baris baru") : [];
  const adaHarga = !!harga || !!jual;
  const opsional = baris.filter((b) => b.sifat === "opsional" && !b.pilih).length;
  const tampil = baris.filter((b) => semua || terkunci ? !terkunci || b.pilih : b.pilih || b.sifat !== "opsional");
  const kategori = [...new Set(tampil.map((b) => b.kategori))];
  const semuaKategori = [...new Set(baris.map((b) => b.kategori))];
  const margin = harga?.grade.find((g) => g.kode === grade)?.margin;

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
            <h2 id="judul-harga" className="judul-kartu">Perkiraan biaya dan harga jual</h2>
            <p className="subjudul-kartu">Hanya terlihat oleh Superadmin dan Pemilik.</p>
          </div>
          <div role="note" className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <p>Pakai total ini sebagai gambaran kasar, belum untuk penawaran. Biaya lebih banyak ditentukan kelas acara daripada jumlah peserta. Bandingkan dengan acara nyata di bawah.</p>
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
                {harga.grade.map((g) => <option key={g.kode} value={g.kode}>Grade {g.kode}, margin {g.margin.toLocaleString("id-ID")}%</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="ubin">
              <div className="text-xs font-semibold text-slate-500">Total NET</div>
              <div className="font-heading text-xl font-bold text-slate-900 angka" data-angka="total-net">{rp(ringkas.total)}</div>
              <div className="text-[11px] text-slate-500">Rentang {rp(ringkasRancangan(hitung, "terendah").total)} sampai {rp(ringkasRancangan(hitung, "tertinggi").total)}</div>
            </div>
            <div className="ubin">
              <div className="text-xs font-semibold text-slate-500">Harga jual usulan</div>
              <div className="font-heading text-xl font-bold text-slate-900 angka" data-angka="harga-jual">{margin === undefined ? "Pilih grade" : rp(hargaJualPratinjau(ringkas.total, margin))}</div>
              <div className="text-[11px] text-slate-500">NET ÷ (1 − margin), dibulatkan ke rupiah</div>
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

      {!harga && !jual && (
        <section className="kartu" data-panel="menunggu-grade">
          <h2 className="judul-kartu">Harga jual belum ada</h2>
          <p className="subjudul-kartu">Harga jual muncul di sini sesudah Pemilik memilih grade untuk rancangan ini. Kebutuhan, jumlah, dan vendor sudah bisa disusun.</p>
        </section>
      )}

      {jual && (
        <section className="kartu space-y-4" aria-labelledby="judul-jual" data-panel="harga-jual-tim">
          <div>
            <h2 id="judul-jual" className="judul-kartu">Perkiraan harga jual</h2>
            <p className="subjudul-kartu">Dihitung dari grade yang ditetapkan Pemilik.</p>
          </div>
          <p role="note" className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Pakai total ini sebagai gambaran kasar dan minta persetujuan Pemilik sebelum dikirim ke klien.</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="ubin">
              <div className="text-xs font-semibold text-slate-500">Total harga jual</div>
              <div className="font-heading text-xl font-bold text-slate-900 angka" data-angka="harga-jual-tim">{rp(totalJual ?? 0)}</div>
              <div className="text-[11px] text-slate-500">Dari {terpilih} kebutuhan yang dipilih</div>
            </div>
            <div className="ubin">
              <div className="text-xs font-semibold text-slate-500">Belum ada harga</div>
              <div className="font-heading text-xl font-bold text-slate-900 angka">{tanpaJual.length} kebutuhan</div>
              <div className="text-[11px] text-slate-500">{tanpaJual.length ? `Belum masuk total, diisi Pemilik: ${tanpaJual.join(", ")}` : "Semua yang dipilih sudah berharga"}</div>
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
          <table className={`tabel tabel-kartu ${adaHarga ? "min-w-[66rem]" : "min-w-[56rem]"}`}>
            <thead><tr><th>Kebutuhan</th><th>Jumlah</th>{harga && <><th>NET satuan (Rp)</th><th className="text-right">NET</th></>}{jual && <><th className="text-right">Harga jual satuan</th><th className="text-right">Harga jual</th></>}<th>Vendor</th><th>Catatan</th></tr></thead>
            {kategori.map((kat) => (
              <tbody key={kat}>
                <tr className="max-md:!mb-1 max-md:!mt-4 max-md:!border-0 max-md:!bg-transparent max-md:!p-0 max-md:!shadow-none"><th scope="rowgroup" colSpan={adaHarga ? 6 : 4} className="bg-slate-50 text-left text-xs font-semibold text-slate-600">{kat}</th></tr>
                {tampil.filter((b) => b.kategori === kat).map((b) => {
                  const net = harga ? netButir({ harga: b.harga, netIsi: angka(b.teksNet), jumlah: Number(b.teksJumlah) || 0 }, dasar) : null;
                  const sebutan = b.nama || "baris baru";
                  return (
                    <tr key={b.kunci} data-butir={b.kunci} className={b.pilih ? undefined : "opacity-60"}>
                      <td>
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
                      <td>
                        <div className="text-left">
                          <div className="flex items-center gap-2"><input type="number" min={0.01} step="any" className="isian min-h-11 w-20" disabled={terkunci} value={b.teksJumlah} onChange={(e) => ubah(b.kunci, { teksJumlah: e.target.value })} aria-label={`Jumlah ${sebutan}`} /><span className="text-sm text-slate-600">{b.satuan}</span></div>
                          {b.caraJumlah && <div className="mt-1 text-xs text-slate-500">{b.caraJumlah}</div>}
                        </div>
                      </td>
                      {harga && (
                        <>
                          <td>
                            <div className="text-left">
                              <input type="number" min={0} step="any" className="isian min-h-11 w-32" disabled={terkunci} value={b.teksNet} placeholder={b.harga ? String(b.harga[dasar]) : "Isi harga"} onChange={(e) => ubah(b.kunci, { teksNet: e.target.value })} aria-label={`NET satuan ${sebutan}`} />
                              <div className="mt-1 text-xs text-slate-500">{b.harga ? (b.harga.jumlahData === 1 ? `Acuan ${rp(b.harga.median)}, 1 data` : `Acuan ${rp(b.harga.terendah)} sampai ${rp(b.harga.tertinggi)}, ${b.harga.jumlahData} data`) : "Belum ada harga"}</div>
                            </div>
                          </td>
                          <td className="text-right angka whitespace-nowrap">{net === null ? "-" : rp(net)}</td>
                        </>
                      )}
                      {jual && (
                        <>
                          <td className="text-right angka whitespace-nowrap">{typeof jual.satuan[b.kunci] === "number" ? rp(Math.round(jual.satuan[b.kunci]!)) : "Belum ada harga"}</td>
                          <td className="text-right angka whitespace-nowrap">{jualButir(b) === null ? "-" : rp(jualButir(b)!)}</td>
                        </>
                      )}
                      <td>
                        <div className="w-full text-left">
                          <input className="isian min-h-11 min-w-28" list={`v-${b.kunci}`} maxLength={PANJANG_VENDOR_BUTIR} disabled={terkunci} value={b.vendor} placeholder="Pilih atau ketik" onChange={(e) => ubah(b.kunci, { vendor: e.target.value })} aria-label={`Vendor ${sebutan}`} />
                          {b.opsiVendor.length > 0 && <><datalist id={`v-${b.kunci}`}>{b.opsiVendor.map((v) => <option key={v.nama} value={v.nama}>{v.acara}</option>)}</datalist><div className="mt-1 text-xs text-slate-500">Pernah dipakai: {b.opsiVendor.slice(0, 4).map((v) => v.nama).join(", ")}{b.opsiVendor.length > 4 ? ` dan ${b.opsiVendor.length - 4} lagi` : ""}</div></>}
                        </div>
                      </td>
                      <td><input className="isian min-h-11 min-w-28" maxLength={PANJANG_CATATAN_BUTIR} disabled={terkunci} value={b.catatan} onChange={(e) => ubah(b.kunci, { catatan: e.target.value })} aria-label={`Catatan ${sebutan}`} /></td>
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
          <button type="button" className="tombol tombol-utama min-h-11" disabled={proses || !berubah} onClick={simpan}>{proses ? "Menyimpan" : "Simpan rancangan"}</button>
          <span role="status" className="text-sm text-slate-500">{berubah ? "Ada perubahan yang belum disimpan." : "Semua perubahan sudah tersimpan."}</span>
          <FormulirAksi aksi={hapusRancanganFormulir.bind(null, id, versi)} pesanKonfirmasi={`Hapus rancangan ${awal.nama}?`} className="ml-auto"><button type="submit" className="tombol-tautan-bahaya min-h-11">Hapus rancangan</button></FormulirAksi>
        </div>
      )}

      {harga && !terkunci && harga.proyek.length > 0 && (
        <div className="kartu" data-panel="terapkan">
          <div className="kepala-kartu">
            <h2 className="judul-kartu">Terapkan ke anggaran proyek</h2>
            <p className="subjudul-kartu">Menambah {terpilih} baris ke anggaran proyek. Baris anggaran yang sudah ada tidak diubah. Sesudah diterapkan, rancangan ini terkunci.</p>
          </div>
          {berubah ? <p className="redup">Simpan rancangan dulu.</p> : (
            <FormulirAksi aksi={terapkanRancanganFormulir.bind(null, id, versi)} pesanKonfirmasi={`Tambahkan ${terpilih} baris ke anggaran proyek?`} className="space-y-4">
              <div className="bidang max-w-xl">
                <label className="label" htmlFor="proyekId">Proyek *</label>
                <select id="proyekId" name="proyekId" required defaultValue="" className="isian min-h-11"><option value="">Pilih proyek</option>{harga.proyek.map((p) => <option key={p.id} value={p.id}>{p.kode} {p.nama}</option>)}</select>
              </div>
              {grade && <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="pasangGrade" defaultChecked className="h-5 w-5" />Tetapkan juga grade {grade} untuk proyek ini</label>}
              <button type="submit" className="tombol tombol-utama min-h-11 w-full sm:w-auto">Terapkan ke anggaran</button>
            </FormulirAksi>
          )}
        </div>
      )}
    </>
  );
}
