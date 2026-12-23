"use client";

import { memo, useState, type Dispatch } from "react";
import { PANJANG, perluDicek, type BarangTim, type HargaBarang } from "@/lib/tabelRab";
import type { AksiTabel } from "@/komponen/acuan-event/keadaanTabel";

/*
 * Satu barang di tabel RAB. Di layar lebar sel berjajar seperti spreadsheet, di HP baris ini menjadi kartu ringkas yang
 * dibuka lewat tombol pertama (kelas tabel-rab di globals.css); isiannya sama, jadi tidak ada dua sumber isian. Komponen
 * memo: mengetik di satu baris tidak merender ulang ratusan baris lain, jadi semua props harus stabil.
 */

/** Angka disimpan sebagai teks isian supaya "1," yang belum selesai diketik tidak hilang. */
export type BarisUi = Omit<BarangTim, "qty" | "freq" | "jumlah"> & { teksQty: string; teksFreq: string; teksNet: string; salinDari?: string };
/** null = belum ada NET, undefined = baru ditambahkan dan dihitung server sesudah disimpan. */
export type HargaBaris = number | null | undefined;

export const rp = (n: number) => `Rp ${n.toLocaleString("id-ID", { maximumFractionDigits: 2 })}`;
export const angkaId = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
export const jumlahBaris = (b: Pick<BarisUi, "teksQty" | "teksFreq">) => (Number(b.teksQty) || 0) * (Number(b.teksFreq) || 0);

type Props = {
  b: BarisUi;
  no: number;
  /** null bagi peran tanpa NET: kolom NET tidak dirender. */
  net: { h: HargaBarang; satuan: number | null } | null;
  adaHarga: boolean;
  resmi: HargaBaris;
  terkunci: boolean;
  kategori: readonly string[];
  kirim: Dispatch<AksiTabel>;
  bukaMenu: (kunci: string, tombol: HTMLElement) => void;
};

function BarisBarang({ b, no, net, adaHarga, resmi, terkunci, kategori, kirim, bukaMenu }: Props) {
  const [buka, setBuka] = useState(!b.nama);
  /** Baris yang ditambahkan kosong; jenis isian namanya tidak boleh berganti selagi diketik. */
  const [barisKosong] = useState(!b.asal && !b.nama);
  const [pilihKategori, setPilihKategori] = useState(false);
  const ubah = (isi: Partial<BarisUi>) => kirim({ jenis: "ubah", kunci: b.kunci, isi });
  const sebutan = b.nama || "barang baru";
  const volume = jumlahBaris(b);
  const jumlah = typeof resmi === "number" ? Math.round(resmi * volume * 100) / 100 : null;
  const cek = net ? perluDicek(b, { ...net.h, netIsi: b.teksNet === "" ? null : Number(b.teksNet) }) : [];
  const teksHarga = !adaHarga ? "-" : typeof resmi === "number" ? angkaId(resmi) : resmi === null ? "Belum ada" : "Simpan dulu";
  const margin = net && net.satuan !== null && typeof resmi === "number" && resmi > 0 ? (1 - net.satuan / resmi) * 100 : null;

  const catatanPanjang = b.catatan.length > 45;
  /** Teks panjang membungkus ke bawah seperti di Excel. Nama di baris yang baru ditambahkan tetap input satu baris karena butuh daftar saran. */
  const panjang = (kolom: "nama" | "ukuran" | "catatan", label: string, batas: number, className = "") =>
    terkunci ? <span className={`sel-teks ${className}`} tabIndex={kolom === "catatan" && catatanPanjang ? 0 : undefined} title={kolom === "catatan" && catatanPanjang ? b.catatan : undefined}>{b[kolom]}</span> : (
      <textarea data-kol={kolom} rows={1} className={`sel sel-panjang ${className}`} maxLength={batas} value={b[kolom]} aria-label={`${label} ${sebutan}`} onChange={(e) => ubah({ [kolom]: e.target.value.replace(/\s*\n\s*/g, " ") })} />
    );
  const sel = (kolom: "nama" | "ukuran" | "satuan" | "satuanFreq" | "vendor" | "catatan", label: string, batas: number, lain?: { list?: string; placeholder?: string; className?: string }) =>
    terkunci ? <span className={`sel-teks ${lain?.className ?? ""}`}>{b[kolom]}</span> : (
      <input data-kol={kolom} className={`sel ${lain?.className ?? ""}`} list={lain?.list} placeholder={lain?.placeholder} maxLength={batas} value={b[kolom]} title={b[kolom] || undefined} aria-label={`${label} ${sebutan}`} onChange={(e) => (kolom === "nama" ? kirim({ jenis: "nama", kunci: b.kunci, nama: e.target.value }) : ubah({ [kolom]: e.target.value }))} />
    );
  const selAngka = (kolom: "teksQty" | "teksFreq", label: string) =>
    terkunci ? <span className="sel-teks angka text-right">{angkaId(Number(b[kolom]))}</span> : (
      <input data-kol={kolom} type="number" min={0.01} step="any" inputMode="decimal" className="sel angka text-right" value={b[kolom]} aria-label={`${label} ${sebutan}`} aria-invalid={!(Number(b[kolom]) > 0) || undefined} onChange={(e) => ubah({ [kolom]: e.target.value })} onWheel={(e) => e.currentTarget.blur()} />
    );

  return (
    <tr data-barang={b.kunci} data-buka={buka || undefined}>
      <td className="hanya-hp">
        <button type="button" className="flex min-h-11 w-full items-start gap-3 text-left" aria-expanded={buka} onClick={() => setBuka((v) => !v)}>
          <span className="angka w-6 shrink-0 text-xs text-slate-500">{no}</span>
          <span className="min-w-0 flex-1">
            <span className="block break-words text-sm font-semibold text-slate-900">{b.nama || "Barang baru"}</span>
            <span className="block text-xs text-slate-500">{b.teksQty ? angkaId(Number(b.teksQty)) : "?"} {b.satuan}{Number(b.teksFreq) === 1 ? "" : ` x ${b.teksFreq ? angkaId(Number(b.teksFreq)) : "?"} ${b.satuanFreq}`}{b.vendor ? `, ${b.vendor}` : ""}</span>
          </span>
          <span className="angka shrink-0 text-right text-xs font-semibold text-slate-900">{jumlah !== null && adaHarga ? angkaId(jumlah) : teksHarga}<span className="block font-sans font-normal text-blue-600">{buka ? "Tutup" : "Buka"}</span></span>
        </button>
      </td>
      <td className="hanya-lebar angka text-right text-xs text-slate-500">{no}</td>
      <td data-label="Item">
        <div className="min-w-0 flex-1">
          {!barisKosong ? panjang("nama", "Nama", PANJANG.nama, "font-medium text-slate-900") : sel("nama", "Nama", PANJANG.nama, { list: "saran-barang", placeholder: "Nama barang", className: "font-medium text-slate-900" })}
          <div className="flex flex-wrap items-center gap-x-2 px-1.5 text-[11px] leading-4 text-slate-500">
            {pilihKategori && !terkunci ? (
              <select autoFocus className="rounded border border-slate-300 bg-white text-[11px]" value={b.kategori} aria-label={`Kategori ${sebutan}`} onBlur={() => setPilihKategori(false)} onChange={(e) => { ubah({ kategori: e.target.value }); setPilihKategori(false); }}>{kategori.map((k) => <option key={k}>{k}</option>)}</select>
            ) : terkunci ? <span>{b.kategori}</span> : <button type="button" tabIndex={-1} className="hover:text-blue-700 hover:underline max-md:min-h-11" aria-label={`Ganti kategori ${sebutan}, sekarang ${b.kategori}`} onClick={() => setPilihKategori(true)}>{b.kategori}</button>}
            {cek.length > 0 && <span className="font-semibold text-amber-700" title={cek.join("\n")} data-cek>Perlu dicek<span className="md:sr-only">: {cek.join(". ")}</span></span>}
          </div>
        </div>
      </td>
      <td data-label="Ukuran">{panjang("ukuran", "Ukuran", PANJANG.ukuran)}</td>
      <td data-label="Qty"><div className="pasangan">{selAngka("teksQty", "Qty")}{sel("satuan", "Satuan", PANJANG.satuan)}</div></td>
      <td data-label="Freq"><div className="pasangan">{selAngka("teksFreq", "Freq")}{sel("satuanFreq", "Satuan freq", PANJANG.satuan)}</div></td>
      {net && (
        <td data-label="NET satuan">
          <div className="min-w-0 flex-1">
            {terkunci ? <span className="sel-teks angka text-right">{net.satuan === null ? "Belum ada" : angkaId(net.satuan)}</span> : (
              <input data-kol="teksNet" type="number" min={0} step="any" inputMode="decimal" className={`sel angka text-right ${net.satuan === null ? "!border-amber-300 bg-amber-50" : "placeholder:text-slate-700"}`} value={b.teksNet} placeholder={net.satuan === null ? "Isi NET" : angkaId(net.satuan)} aria-label={`NET satuan ${sebutan}`} onChange={(e) => ubah({ teksNet: e.target.value })} onWheel={(e) => e.currentTarget.blur()} />
            )}
            <div className="angka px-1.5 text-right text-[11px] leading-4 text-slate-500">{net.satuan !== null ? angkaId(Math.round(net.satuan * volume * 100) / 100) : ""}</div>
          </div>
        </td>
      )}
      <td data-label="Harga satuan">
        <div className="min-w-0 flex-1 px-1.5 text-right">
          <div className={`angka ${typeof resmi === "number" ? "text-slate-900" : "text-slate-500"}`} data-harga-satuan>{teksHarga}</div>
          {net && <div className="angka text-[11px] leading-4 text-slate-500">{net.h.jualLama !== null ? `lama ${angkaId(net.h.jualLama)}` : ""}</div>}
        </div>
      </td>
      <td data-label="Jumlah">
        <div className="min-w-0 flex-1 px-1.5 text-right">
          <div className="angka font-semibold text-slate-900" data-jumlah>{adaHarga && jumlah !== null ? angkaId(jumlah) : "-"}</div>
          {net && <div className="angka text-[11px] leading-4 text-slate-500">{margin !== null ? `margin ${margin.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%` : ""}</div>}
        </div>
      </td>
      <td data-label="Vendor">{sel("vendor", "Vendor", PANJANG.vendor, { list: "saran-vendor" })}</td>
      <td data-label="Catatan">{panjang("catatan", "Catatan", PANJANG.catatan, catatanPanjang ? "sel-catatan" : "")}</td>
      {!terkunci && <td data-label="Tindakan"><button type="button" className="tombol-baris" aria-haspopup="menu" aria-label={`Tindakan untuk ${sebutan}`} onClick={(e) => bukaMenu(b.kunci, e.currentTarget)}><svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><circle cx="3" cy="8" r="1.4" /><circle cx="8" cy="8" r="1.4" /><circle cx="13" cy="8" r="1.4" /></svg></button></td>}
    </tr>
  );
}
export default memo(BarisBarang, (a, b) => a.b === b.b && a.no === b.no && a.net?.h === b.net?.h && a.net?.satuan === b.net?.satuan && !a.net === !b.net && a.adaHarga === b.adaHarga && a.resmi === b.resmi && a.terkunci === b.terkunci && a.kategori === b.kategori && a.kirim === b.kirim && a.bukaMenu === b.bukaMenu);
