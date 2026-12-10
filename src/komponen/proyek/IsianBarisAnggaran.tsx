"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import type { PilihanKatalogBiaya } from "@/lib/katalogBiaya";

/*
 * Isian baris anggaran proyek dengan pilihan Katalog Biaya: Kategori dulu, lalu Item di kategori itu. Data pilihan
 * dimuat sekali di server (muatPilihanKatalogBiaya) dan disaring di sini tanpa permintaan baru. Item terpilih mengisi
 * satuan dan harga baku yang tidak bisa diketik (harga paten); pengguna cukup mengisi jumlah, rencana terhitung. Server
 * menghitung ulang dari katalog, jadi angka di sini hanya pratinjau. "Tanpa item katalog" = uraian dan rencana bebas.
 */

export type AwalBarisAnggaran = {
  kategoriId: string;
  deskripsi: string;
  rencana: string;
  vendor: string;
  catatan: string;
  /** Salinan item di baris yang sedang diubah */
  itemBiayaId: string | null;
  satuan: string | null;
  jumlah: string | null;
  hargaSatuan: string | null;
};

const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID", { maximumFractionDigits: 2 })}`;

export default function IsianBarisAnggaran({ pilihan, awal, idAwalan }: { pilihan: PilihanKatalogBiaya; awal?: AwalBarisAnggaran; idAwalan: string }) {
  const [kategoriId, setKategoriId] = useState(awal?.kategoriId ?? "");
  const [itemId, setItemId] = useState(awal?.itemBiayaId ?? "");
  const [jumlah, setJumlah] = useState(awal?.jumlah ? String(Number(awal.jumlah)) : "1");
  const [hargaTerbaru, setHargaTerbaru] = useState(false);

  const itemDiKategori = useMemo(() => (kategoriId ? pilihan.item.filter((i) => i.kategoriIds.includes(kategoriId)) : []), [pilihan.item, kategoriId]);
  // item baris lama tetap dikenali walau sudah nonaktif atau tidak ada lagi di kategori ini (salinannya yang dipakai)
  const itemLama = awal?.itemBiayaId && awal.satuan && awal.hargaSatuan ? { id: awal.itemBiayaId, nama: awal.deskripsi, satuan: awal.satuan, harga: awal.hargaSatuan } : null;
  const opsiItem = itemLama && !itemDiKategori.some((i) => i.id === itemLama.id) && kategoriId === awal?.kategoriId ? [{ ...itemLama, kategoriIds: [kategoriId] }, ...itemDiKategori] : itemDiKategori;
  const katalog = pilihan.item.find((i) => i.id === itemId) ?? null;
  const pakaiSalinan = itemLama !== null && itemId === itemLama.id && !hargaTerbaru;
  const terpilih = itemId ? (pakaiSalinan ? itemLama : katalog) : null;
  const harga = terpilih ? Number(terpilih.harga) : 0;
  const jumlahAngka = Number(jumlah);
  const rencana = terpilih && Number.isFinite(jumlahAngka) && jumlahAngka > 0 ? Math.round(jumlahAngka * harga * 100) / 100 : null;
  const bedaHarga = itemLama !== null && itemId === itemLama.id && katalog !== null && Number(katalog.harga) !== Number(itemLama.harga);

  // React mengosongkan formulir sesudah aksi server selesai (juga saat galat). Pilihan terkendali ditulis ulang
  // sesudah reset bawaan (microtask) supaya yang tampil tetap sama dengan state.
  const refKategori = useRef<HTMLSelectElement>(null);
  const refItem = useRef<HTMLSelectElement>(null);
  const refJumlah = useRef<HTMLInputElement>(null);
  const terakhir = useRef({ kategoriId, itemId, jumlah });
  useEffect(() => {
    terakhir.current = { kategoriId, itemId, jumlah };
  }, [kategoriId, itemId, jumlah]);
  useEffect(() => {
    const form = refKategori.current?.form;
    if (!form) return;
    const saatReset = () =>
      queueMicrotask(() => {
        if (refKategori.current) refKategori.current.value = terakhir.current.kategoriId;
        if (refItem.current) refItem.current.value = terakhir.current.itemId;
        if (refJumlah.current) refJumlah.current.value = terakhir.current.jumlah;
      });
    form.addEventListener("reset", saatReset);
    return () => form.removeEventListener("reset", saatReset);
  }, []);

  const gantiKategori = (k: string) => {
    setKategoriId(k);
    // item yang tidak ada di kategori baru dilepas
    if (itemId && !pilihan.item.some((i) => i.id === itemId && i.kategoriIds.includes(k)) && !(itemLama && itemId === itemLama.id && k === awal?.kategoriId)) setItemId("");
  };

  return (
    <>
      <div className="space-y-1">
        <label htmlFor={`${idAwalan}-kategori`} className="label">
          Kategori
        </label>
        <select ref={refKategori} id={`${idAwalan}-kategori`} name="kategoriId" value={kategoriId} onChange={(e) => gantiKategori(e.target.value)} className="isian">
          <option value="">Pilih kategori</option>
          {pilihan.kategori.map((k) => (
            <option key={k.id} value={k.id}>
              {k.nama}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <label htmlFor={`${idAwalan}-item`} className="label">
          Item katalog
        </label>
        <select
          ref={refItem}
          id={`${idAwalan}-item`}
          name="itemBiayaId"
          value={itemId}
          onChange={(e) => {
            setItemId(e.target.value);
            setHargaTerbaru(false);
          }}
          disabled={!kategoriId}
          aria-describedby={`${idAwalan}-item-ket`}
          className="isian"
        >
          <option value="">{kategoriId ? "Tanpa item katalog (uraian bebas)" : "Pilih kategori dulu"}</option>
          {opsiItem.map((i) => (
            <option key={i.id} value={i.id}>
              {`${i.nama} · ${rupiah(Number(i.harga))}/${i.satuan}${Number(i.harga) === 0 ? " (harga 0, perlu dicek)" : ""}`}
            </option>
          ))}
        </select>
        <p id={`${idAwalan}-item-ket`} className="text-xs text-slate-500">
          {!kategoriId ? "Daftar item muncul sesudah kategori dipilih." : opsiItem.length === 0 ? "Belum ada item katalog di kategori ini." : `${opsiItem.length} item di kategori ini.`}
        </p>
      </div>

      {/* kunci berbeda per mode supaya React tidak memakai ulang <input> uraian bebas sebagai isian jumlah terkendali */}
      {terpilih ? (
        <Fragment key="item">
          <div className="space-y-1">
            <span className="label">Harga baku</span>
            <div className="isian flex items-center gap-2 bg-slate-50 text-slate-700" aria-live="polite" data-harga-baku>
              {rupiah(harga)} / {terpilih.satuan}
              {harga === 0 && <span className="lencana lencana-amber">Perlu dicek</span>}
            </div>
            {harga === 0 && <p className="text-xs text-amber-700">Harga item ini Rp 0 di Katalog Biaya. Baris tetap bisa disimpan, tetapi minta Pemilik mengisi harga yang benar.</p>}
            <p className="text-xs text-slate-500">{pakaiSalinan ? "Harga saat item dipilih di baris ini." : "Harga paten dari Katalog Biaya, tidak bisa diubah di sini."}</p>
            {bedaHarga && katalog && (
              <label className="flex items-start gap-2 text-sm text-amber-800">
                <input type="checkbox" name="pakaiHargaTerbaru" checked={hargaTerbaru} onChange={(e) => setHargaTerbaru(e.target.checked)} className="mt-0.5" />
                <span>Pakai harga baku terbaru {rupiah(Number(katalog.harga))}</span>
              </label>
            )}
          </div>
          <div className="space-y-1">
            <label htmlFor={`${idAwalan}-jumlah`} className="label">
              Jumlah ({terpilih.satuan}) *
            </label>
            <input
              ref={refJumlah}
              id={`${idAwalan}-jumlah`}
              name="jumlah"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              required
              value={jumlah}
              onChange={(e) => setJumlah(e.target.value)}
              className="isian angka"
            />
          </div>
          <div className="space-y-1 md:col-span-2">
            <span className="label">Rencana biaya</span>
            <div className="text-lg font-semibold text-slate-800" aria-live="polite" data-rencana>
              {rencana === null ? "-" : rupiah(rencana)}
            </div>
            <p className="text-xs text-slate-500">
              {Number.isFinite(jumlahAngka) ? jumlahAngka.toLocaleString("id-ID", { maximumFractionDigits: 2 }) : "-"} {terpilih.satuan} × {rupiah(harga)}. Uraian baris memakai nama item.
            </p>
          </div>
        </Fragment>
      ) : (
        <Fragment key="bebas">
          <div className="space-y-1">
            <label htmlFor={`${idAwalan}-kategori-baru`} className="label">
              Atau kategori baru
            </label>
            <input id={`${idAwalan}-kategori-baru`} name="kategoriBaru" maxLength={60} className="isian" />
          </div>
          <div className="space-y-1">
            <label htmlFor={`${idAwalan}-uraian`} className="label">
              Uraian *
            </label>
            <input id={`${idAwalan}-uraian`} name="deskripsi" required maxLength={200} defaultValue={awal && !awal.itemBiayaId ? awal.deskripsi : ""} className="isian" />
          </div>
          <div className="space-y-1">
            <label htmlFor={`${idAwalan}-rencana`} className="label">
              Rencana biaya (Rp)
            </label>
            <input id={`${idAwalan}-rencana`} name="rencana" type="number" min="0" step="0.01" defaultValue={awal && !awal.itemBiayaId ? awal.rencana : ""} className="isian angka" />
          </div>
        </Fragment>
      )}
      <div className="space-y-1">
        <label htmlFor={`${idAwalan}-vendor`} className="label">
          Vendor / mitra
        </label>
        <input id={`${idAwalan}-vendor`} name="vendor" maxLength={120} defaultValue={awal?.vendor ?? ""} className="isian" />
      </div>
      <div className="space-y-1">
        <label htmlFor={`${idAwalan}-catatan`} className="label">
          Catatan
        </label>
        <textarea id={`${idAwalan}-catatan`} name="catatan" maxLength={1000} defaultValue={awal?.catatan ?? ""} className="isian h-auto min-h-24 py-2" />
      </div>
    </>
  );
}
