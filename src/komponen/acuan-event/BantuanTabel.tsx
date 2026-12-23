"use client";

import { useState } from "react";
import type { ButirTim } from "@/lib/acuanEvent";
import type { Bagian, Usulan } from "@/lib/tabelRab";

/* Dua panel bantu di atas tabel RAB: usulan qty menurut skala, dan kebutuhan yang biasanya ada di jenis event ini. */

const angka = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 });

export function PanelUsulan({ daftar, namaContoh, terapkan, tutup }: { daftar: Usulan[]; namaContoh: string | null; terapkan: (d: Usulan[]) => void; tutup: () => void }) {
  const kunci = (u: Usulan) => `${u.kunci}-${u.kolom}`;
  const [lewati, setLewati] = useState<ReadonlySet<string>>(new Set());
  const dipakai = daftar.filter((u) => !lewati.has(kunci(u)));
  return (
    <section className="kartu space-y-4" aria-labelledby="judul-usulan" data-panel="usulan">
      <div>
        <h2 id="judul-usulan" className="judul-kartu">Sesuaikan qty dengan skala</h2>
        <p className="subjudul-kartu">{!namaContoh ? "Rancangan ini dimulai dari tabel kosong, jadi tidak ada skala contoh untuk dibandingkan." : daftar.length ? `Dibandingkan dengan skala ${namaContoh}. Hanya barang yang jelas mengikuti peserta, hari, atau titik. Hapus centang yang tidak perlu.` : `Tidak ada usulan. Skala ${namaContoh} tidak tercatat, sama dengan rancangan ini, atau qty-nya sudah sesuai.`}</p>
      </div>
      {daftar.length > 0 && (
        <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto rounded border border-slate-200">
          {daftar.map((u) => (
            <li key={kunci(u)}>
              <label className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm">
                <input type="checkbox" className="h-5 w-5 shrink-0" checked={!lewati.has(kunci(u))} onChange={(e) => setLewati((s) => { const n = new Set(s); if (e.target.checked) n.delete(kunci(u)); else n.add(kunci(u)); return n; })} />
                <span className="min-w-0 flex-1 basis-48 break-words text-slate-900">{u.nama}</span>
                <span className="angka">{angka(u.sebelum)} menjadi {angka(u.sesudah)} {u.satuan}</span>
                <span className="text-xs text-slate-500">{u.alasan}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        {daftar.length > 0 && <button type="button" className="tombol tombol-utama min-h-11" disabled={dipakai.length === 0} onClick={() => terapkan(dipakai)}>Ubah {dipakai.length} qty</button>}
        <button type="button" className="tombol tombol-garis min-h-11" onClick={tutup}>Tutup</button>
      </div>
    </section>
  );
}

const LABEL_SIFAT: Record<ButirTim["sifat"], string> = { wajib: "Hampir selalu ada", sering: "Sering ada", opsional: "Kadang ada", tambahan: "Lain" };

export function PanelBiasanyaAda({ daftar, bagian, tambahkan, tutup }: { daftar: ButirTim[]; bagian: Bagian[]; tambahkan: (d: ButirTim[], bagian: string | null) => void; tutup: () => void }) {
  const [pilih, setPilih] = useState<ReadonlySet<string>>(new Set());
  const [tujuan, setTujuan] = useState("");
  const dipilih = daftar.filter((k) => pilih.has(k.kunci));
  return (
    <section className="kartu space-y-4" aria-labelledby="judul-biasanya" data-panel="biasanya-ada">
      <div>
        <h2 id="judul-biasanya" className="judul-kartu">Yang biasanya ada</h2>
        <p className="subjudul-kartu">{daftar.length ? "Kebutuhan dari acara sejenis yang belum terlihat di tabel. Dicocokkan dari namanya, jadi lihat dulu apakah barangnya sudah ada dengan sebutan lain." : "Semua kebutuhan dari acara sejenis sudah ada di tabel."}</p>
      </div>
      {(["wajib", "sering", "opsional"] as const).map((sifat) => {
        const isi = daftar.filter((k) => k.sifat === sifat);
        return isi.length > 0 && (
          <fieldset key={sifat}>
            <legend className="mb-1 text-xs font-semibold text-slate-600">{LABEL_SIFAT[sifat]}</legend>
            <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2 xl:grid-cols-3">
              {isi.map((k) => (
                <label key={k.kunci} className="flex min-h-11 items-start gap-3 py-2 text-sm">
                  <input type="checkbox" className="h-5 w-5 shrink-0" checked={pilih.has(k.kunci)} onChange={(e) => setPilih((s) => { const n = new Set(s); if (e.target.checked) n.add(k.kunci); else n.delete(k.kunci); return n; })} />
                  <span className="min-w-0"><span className="text-slate-900">{k.nama}</span><span className="block text-xs text-slate-500">{angka(k.jumlah)} {k.satuan}, ada di {k.frekuensi}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
      <div className="flex flex-wrap items-end gap-2">
        {daftar.length > 0 && (
          <>
            <div className="bidang w-full sm:w-64">
              <label className="label" htmlFor="tujuan-biasanya">Masukkan ke bagian</label>
              <select id="tujuan-biasanya" className="isian min-h-11" value={tujuan} onChange={(e) => setTujuan(e.target.value)}>
                <option value="">Bagian baru: Kebutuhan tambahan</option>
                {bagian.map((b) => <option key={b.id} value={b.id}>{b.judul}</option>)}
              </select>
            </div>
            <button type="button" className="tombol tombol-utama min-h-11" disabled={dipilih.length === 0} onClick={() => tambahkan(dipilih, tujuan || null)}>Tambahkan {dipilih.length} barang</button>
          </>
        )}
        <button type="button" className="tombol tombol-garis min-h-11" onClick={tutup}>Tutup</button>
      </div>
    </section>
  );
}
