"use client";

import { useState } from "react";
import Link from "next/link";
import FormulirAksi from "@/komponen/FormulirAksi";
import Ikon from "@/komponen/ui/Ikon";
import type { StatusFormulir } from "@/lib/statusFormulir";
import { MAKS_KOMPONEN_PAKET, PANJANG_DESKRIPSI_ITEM, PANJANG_KETERANGAN_SUMBER, PANJANG_NAMA_ITEM, PANJANG_SATUAN, PANJANG_SUMBER, SATUAN_DURASI_KATALOG, SATUAN_KATALOG } from "@/lib/katalogBaris";

/*
 * Formulir tambah atau ubah item katalog. Bila komponen paket diisi, harga satuan dihitung dari komponen (server
 * menghitung ulang) dan isian harga dikunci. Pemilik perusahaan hanya dipilih saat item dibuat.
 */

export type NilaiItemKatalog = {
  nama: string;
  deskripsi: string;
  satuan: string;
  satuanDurasi: string;
  harga: string;
  hargaBelumDitetapkan: boolean;
  kelompokId: string;
  sumber: string;
  keteranganSumber: string;
  titipanKlien: boolean;
  komponen: { komponenId: string; jumlah: string }[];
};
export type PilihanKomponen = { id: string; nama: string; kode: string; harga: number; satuan: string; perusahaanId: string | null };

const rupiah = (n: number) => n.toLocaleString("id-ID");

export default function FormulirItemKatalog({
  aksi,
  nilaiAwal,
  daftarKategori,
  daftarPerusahaan,
  pilihanKomponen,
  bolehJadiPaket,
}: {
  aksi: (sebelumnya: StatusFormulir, dataFormulir: FormData) => Promise<StatusFormulir>;
  nilaiAwal: NilaiItemKatalog;
  daftarKategori: { id: string; label: string }[];
  /** diisi hanya saat item baru: pilihan pemilik */
  daftarPerusahaan: { id: string; nama: string }[] | null;
  pilihanKomponen: PilihanKomponen[];
  /** false bila item ini sudah menjadi komponen paket lain */
  bolehJadiPaket: boolean;
}) {
  const [komponen, setKomponen] = useState(nilaiAwal.komponen);
  const [perusahaan, setPerusahaan] = useState(daftarPerusahaan?.[0]?.id ?? "");
  const paket = komponen.some((k) => k.komponenId);
  const perId = new Map(pilihanKomponen.map((p) => [p.id, p]));
  const hargaPaket = komponen.reduce((s, k) => s + (perId.get(k.komponenId)?.harga ?? 0) * (Number(k.jumlah) || 0), 0);
  // saat item baru, komponen harus milik perusahaan yang dipilih atau bersama (server memeriksa ulang)
  const pilihanSah = daftarPerusahaan ? pilihanKomponen.filter((p) => p.perusahaanId === null || p.perusahaanId === perusahaan) : pilihanKomponen;
  const ubahKomponen = (i: number, patch: Partial<{ komponenId: string; jumlah: string }>) => setKomponen((s) => s.map((k, j) => (j === i ? { ...k, ...patch } : k)));

  return (
    <FormulirAksi aksi={aksi} className="space-y-6">
      <section className="kartu grid gap-4 md:grid-cols-2">
        <div className="bidang md:col-span-2">
          <label htmlFor="item-nama" className="label">
            Nama item *
          </label>
          <input id="item-nama" name="nama" required maxLength={PANJANG_NAMA_ITEM} defaultValue={nilaiAwal.nama} className="isian" />
        </div>
        <div className="bidang">
          <label htmlFor="item-kategori" className="label">
            Kategori
          </label>
          <select id="item-kategori" name="kelompokId" defaultValue={nilaiAwal.kelompokId} className="isian">
            <option value="">Tanpa kategori</option>
            {daftarKategori.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </div>
        {daftarPerusahaan && (
          <div className="bidang">
            <label htmlFor="item-perusahaan" className="label">
              Milik perusahaan
            </label>
            <select id="item-perusahaan" name="perusahaanId" value={perusahaan} onChange={(e) => setPerusahaan(e.target.value)} className="isian">
              {daftarPerusahaan.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="bidang md:col-span-2">
          <label htmlFor="item-deskripsi" className="label">
            Deskripsi atau keterangan
          </label>
          <textarea
            id="item-deskripsi"
            name="deskripsi"
            rows={3}
            maxLength={PANJANG_DESKRIPSI_ITEM}
            defaultValue={nilaiAwal.deskripsi}
            className="isian"
            placeholder="Contoh: Rute : Hotel - trip desa - Brakseng - Coban Talun"
          />
          <span className="petunjuk">Menjadi isian awal deskripsi baris dokumen. Satu poin per baris: - butir, -- sub-butir.</span>
        </div>
        <div className="bidang">
          <label htmlFor="item-satuan" className="label">
            Satuan *
          </label>
          <input id="item-satuan" name="satuan" required maxLength={PANJANG_SATUAN} list="pilihan-satuan" defaultValue={nilaiAwal.satuan} className="isian" />
          <datalist id="pilihan-satuan">
            {SATUAN_KATALOG.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        <div className="bidang">
          <label htmlFor="item-durasi" className="label">
            Satuan durasi
          </label>
          <input id="item-durasi" name="satuanDurasi" maxLength={PANJANG_SATUAN} list="pilihan-durasi" defaultValue={nilaiAwal.satuanDurasi} className="isian" placeholder="Event atau Day" />
          <datalist id="pilihan-durasi">
            {SATUAN_DURASI_KATALOG.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <span className="petunjuk">Tampil sebagai &quot;1 Event&quot; atau &quot;1 Day&quot; di baris dokumen mode event.</span>
        </div>
        <div className="bidang">
          <label htmlFor="item-harga" className="label">
            Harga satuan (Rp)
          </label>
          {paket ? (
            <>
              <input id="item-harga" readOnly value={rupiah(hargaPaket)} className="isian bg-slate-50 text-slate-600" aria-describedby="petunjuk-harga-paket" />
              <span id="petunjuk-harga-paket" className="petunjuk">
                Harga paket = jumlah harga komponen. Berubah otomatis bila harga komponen berubah.
              </span>
            </>
          ) : (
            <input id="item-harga" name="hargaJual" type="number" min={0} step="0.01" required defaultValue={nilaiAwal.harga} className="isian" />
          )}
        </div>
        <div className="bidang">
          <label htmlFor="item-sumber" className="label">
            Sumber
          </label>
          <input id="item-sumber" name="sumber" maxLength={PANJANG_SUMBER} defaultValue={nilaiAwal.sumber} className="isian" placeholder="Mis. nomor proposal asal harga" />
        </div>
        <div className="bidang md:col-span-2">
          <label htmlFor="item-keterangan-sumber" className="label">
            Keterangan sumber
          </label>
          <textarea
            id="item-keterangan-sumber"
            name="keteranganSumber"
            rows={2}
            maxLength={PANJANG_KETERANGAN_SUMBER}
            defaultValue={nilaiAwal.keteranganSumber}
            className="isian"
            placeholder="Mis. nama baris di proposal asal atau catatan selisih harga"
          />
          <span className="petunjuk">Hanya catatan internal, tidak ikut ke dokumen.</span>
        </div>
        {!paket && (
          <label className="flex items-center gap-2 text-sm md:col-span-2 min-h-11">
            <input type="checkbox" name="hargaBelumDitetapkan" defaultChecked={nilaiAwal.hargaBelumDitetapkan} />
            Harga belum ditetapkan (harga 0 hanya sementara)
          </label>
        )}
        {!paket && (
          <label className="flex items-start gap-2 text-sm md:col-span-2 min-h-11">
            <input type="checkbox" name="titipanKlien" defaultChecked={nilaiAwal.titipanKlien} className="mt-1" />
            <span>Titipan klien, bukan produk DPRO (mis. hadiah uang, voucher, honor juri). Item disimpan sebagai catatan, dinonaktifkan, dan tidak ditawarkan di penawaran.</span>
          </label>
        )}
      </section>

      <section className="kartu space-y-3" aria-labelledby="judul-komponen">
        <div>
          <h2 id="judul-komponen" className="judul-kartu">
            Komponen paket
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Isi bila item ini paket, mis. Tournament Golf berisi Green Fee, Bola, dan Coolbox. Kosongkan untuk item biasa. Komponen harus item biasa, bukan paket.
          </p>
        </div>
        <input type="hidden" name="komponen" value={JSON.stringify(komponen.filter((k) => k.komponenId))} />
        {!bolehJadiPaket ? (
          <p className="text-sm text-slate-500">Item ini sudah menjadi komponen paket lain, jadi tidak bisa berisi komponen.</p>
        ) : (
          <>
            {komponen.length > 0 && (
              <ul className="space-y-2">
                {komponen.map((k, i) => {
                  const p = perId.get(k.komponenId);
                  return (
                    <li key={i} className="flex flex-wrap items-end gap-2 rounded border border-slate-200 p-2">
                      <div className="bidang flex-1 basis-64">
                        <label className="label" htmlFor={`komponen-${i}`}>
                          Komponen {i + 1}
                        </label>
                        <select id={`komponen-${i}`} className="isian" value={k.komponenId} onChange={(e) => ubahKomponen(i, { komponenId: e.target.value })}>
                          <option value="">Pilih item</option>
                          {pilihanSah.map((x) => (
                            <option key={x.id} value={x.id} disabled={komponen.some((y, j) => j !== i && y.komponenId === x.id)}>
                              {x.nama} ({x.satuan}, Rp {rupiah(x.harga)})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="bidang w-28">
                        <label className="label" htmlFor={`komponen-jumlah-${i}`}>
                          Jumlah
                        </label>
                        <input id={`komponen-jumlah-${i}`} type="number" min={0.01} step="0.01" className="isian" value={k.jumlah} onChange={(e) => ubahKomponen(i, { jumlah: e.target.value })} />
                      </div>
                      <div className="text-sm angka min-h-11 flex items-center w-36 justify-end">Rp {rupiah((p?.harga ?? 0) * (Number(k.jumlah) || 0))}</div>
                      <button type="button" className="tombol-tautan-bahaya min-h-11" onClick={() => setKomponen((s) => s.filter((_, j) => j !== i))}>
                        Hapus
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button type="button" className="tombol-tautan min-h-11" disabled={komponen.length >= MAKS_KOMPONEN_PAKET} onClick={() => setKomponen((s) => [...s, { komponenId: "", jumlah: "1" }])}>
                <Ikon nama="add" className="!text-[16px]" /> Tambah komponen
              </button>
              {paket && <span className="text-sm font-semibold">Harga paket Rp {rupiah(hargaPaket)}</span>}
            </div>
          </>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        <button type="submit" className="tombol tombol-utama min-h-11">
          <Ikon nama="save" className="!text-[18px]" />
          Simpan item
        </button>
        <Link href="/penjualan/katalog" className="tombol tombol-garis min-h-11">
          Batal
        </Link>
      </div>
    </FormulirAksi>
  );
}
