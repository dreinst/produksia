"use client";

import { useState } from "react";
import FormulirAksi from "@/komponen/FormulirAksi";
import { buatRancanganFormulir } from "@/lib/aksi/acuanEvent";

/*
 * Formulir rancangan baru: jenis event, RAB contoh, lalu nama dan skala. `harga` hanya dikirim server ke pemegang
 * grade-event.kelola. Contoh pertama di tiap jenis (barangnya paling banyak) terpilih dari awal.
 */

export type KartuContoh = {
  kunci: string; jenis: string; nama: string; tanggal: string | null; skala: string; jumlahBarang: number;
  harga: { berNet: number; tanda: string | null } | null;
};

export default function FormRancangan({ jenis, contoh }: { jenis: { jenis: string; nama: string }[]; contoh: KartuContoh[] }) {
  const [pilihJenis, setPilihJenis] = useState("");
  const [pilihContoh, setPilihContoh] = useState("");
  const daftar = contoh.filter((c) => c.jenis === pilihJenis);
  const kartu = (aktif: boolean) => `flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm ${aktif ? "border-blue-600 bg-blue-50/60" : "border-slate-200 hover:border-slate-300"}`;
  return (
    <FormulirAksi aksi={buatRancanganFormulir} className="space-y-5">
      <div className="bidang max-w-sm">
        <label className="label" htmlFor="jenis">Jenis event *</label>
        <select id="jenis" name="jenis" required value={pilihJenis} onChange={(e) => { setPilihJenis(e.target.value); setPilihContoh(contoh.find((c) => c.jenis === e.target.value)?.kunci ?? ""); }} className="isian min-h-11">
          <option value="">Pilih jenis event</option>
          {jenis.map((a) => <option key={a.jenis} value={a.jenis}>{a.nama}</option>)}
        </select>
      </div>

      {pilihJenis && (
        <fieldset data-panel="pilih-contoh">
          <legend className="label mb-2">Mulai dari RAB acara mana? *</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {daftar.map((c) => (
              <label key={c.kunci} className={kartu(pilihContoh === c.kunci)}>
                <input type="radio" name="contoh" value={c.kunci} checked={pilihContoh === c.kunci} onChange={() => setPilihContoh(c.kunci)} className="mt-0.5 h-5 w-5 shrink-0" />
                <span className="min-w-0">
                  <span className="block break-words font-semibold text-slate-900">{c.nama}</span>
                  <span className="block text-xs text-slate-600">{[c.tanggal, c.skala].filter(Boolean).join(", ")}</span>
                  <span className="block text-xs text-slate-600">{c.jumlahBarang} barang{c.harga ? `, ${c.harga.berNet === 0 ? "tanpa NET" : c.harga.berNet === c.jumlahBarang ? "semua ber-NET" : `${c.harga.berNet} ber-NET`}` : ""}</span>
                  {c.harga?.tanda && <span className="mt-1 block text-xs text-amber-800">{c.harga.tanda}</span>}
                </span>
              </label>
            ))}
            <label className={kartu(pilihContoh === "")}>
              <input type="radio" name="contoh" value="" checked={pilihContoh === ""} onChange={() => setPilihContoh("")} className="mt-0.5 h-5 w-5 shrink-0" />
              <span><span className="block font-semibold text-slate-900">Tabel kosong</span><span className="block text-xs text-slate-600">Isi barangnya sendiri dari awal</span></span>
            </label>
          </div>
        </fieldset>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="bidang sm:col-span-2">
          <label className="label" htmlFor="nama">Nama rancangan *</label>
          <input id="nama" name="nama" required maxLength={120} className="isian min-h-11" placeholder="Misalnya: Fun run Mei 2027" />
        </div>
        <div className="bidang">
          <label className="label" htmlFor="peserta">Peserta *</label>
          <input id="peserta" name="peserta" type="number" min={1} step={1} required className="isian min-h-11" />
        </div>
        <div className="bidang">
          <label className="label" htmlFor="hari">Hari di lokasi *</label>
          <input id="hari" name="hari" type="number" min={1} max={60} step={1} required className="isian min-h-11" />
        </div>
        <div className="bidang">
          <label className="label" htmlFor="titik">Titik *</label>
          <input id="titik" name="titik" type="number" min={1} step={1} required className="isian min-h-11" aria-describedby="petunjuk-titik" />
        </div>
        <div className="bidang">
          <label className="label" htmlFor="tanggalAcara">Hari H</label>
          <input id="tanggalAcara" name="tanggalAcara" type="date" className="isian min-h-11" />
        </div>
      </div>
      <p id="petunjuk-titik" className="text-xs text-slate-500">Titik berarti jumlah lokasi kerja, misalnya water station dan persimpangan di event lari, atau stan di festival.</p>
      <button type="submit" data-leo="buat-rancangan" className="tombol tombol-utama min-h-11 w-full sm:w-auto sm:self-start">Buat rancangan</button>
    </FormulirAksi>
  );
}
