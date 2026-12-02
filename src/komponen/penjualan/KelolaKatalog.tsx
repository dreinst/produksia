"use client";

import Link from "next/link";
import { useMemo, useState, useTransition, type DragEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Ikon from "@/komponen/ui/Ikon";
import FormulirAksi from "@/komponen/FormulirAksi";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import { aturAktifItemKatalogFormulir, aturAktifKategoriKatalogFormulir, simpanKategoriKatalogFormulir, urutkanKatalogFormulir } from "@/lib/aksi/katalog";

/*
 * Halaman kelola katalog harga (klien): cari, tampilkan nonaktif, tambah dan ubah kategori, aktif/nonaktif, dan
 * urutan kategori serta item lewat seret (layar lebar) atau tombol naik turun (semua layar). Urutan dikirim sebagai
 * daftar lengkap satu wadah; server menolak daftar dari layar basi.
 */

export type KategoriKelola = { id: string; nama: string; indukId: string | null; urutan: number; aktif: boolean };
export type ItemKelola = {
  id: string;
  kode: string;
  nama: string;
  deskripsi: string | null;
  satuan: string;
  satuanDurasi: string | null;
  harga: number;
  hargaBelumDitetapkan: boolean;
  titipanKlien: boolean;
  keteranganSumber: string | null;
  aktif: boolean;
  urutan: number;
  kelompokId: string | null;
  jenis: "BARANG" | "JASA";
  sumber: string | null;
  jumlahKomponen: number;
  perusahaan: { kode: string; warna: string | null } | null;
};

const rupiah = (n: number) => n.toLocaleString("id-ID");
const urut = <T extends { urutan: number; nama: string }>(a: T, b: T) => a.urutan - b.urutan || a.nama.localeCompare(b.nama, "id");
const cocok = (teks: string | null | undefined, q: string) => !!teks && teks.toLocaleLowerCase("id-ID").includes(q);

type Seret = { jenis: "kategori" | "item"; wadah: string | null; id: string } | null;

export default function KelolaKatalog({ kategori, item }: { kategori: KategoriKelola[]; item: ItemKelola[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [nonaktif, setNonaktif] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, mulai] = useTransition();
  const [seret, setSeret] = useState<Seret>(null);
  const [ubahId, setUbahId] = useState<string | null>(null);

  const kunciCari = q.trim().toLocaleLowerCase("id-ID");
  const akar = useMemo(() => kategori.filter((k) => !k.indukId || !kategori.some((x) => x.id === k.indukId)).sort(urut), [kategori]);
  const anakDari = (id: string) => kategori.filter((k) => k.indukId === id).sort(urut);
  const semuaItemDi = (wadah: string | null) => item.filter((i) => (i.kelompokId ?? null) === wadah).sort(urut);
  const itemCocok = (i: ItemKelola) =>
    !kunciCari || cocok(i.nama, kunciCari) || cocok(i.deskripsi, kunciCari) || cocok(i.kode, kunciCari) || cocok(i.sumber, kunciCari) || cocok(i.keteranganSumber, kunciCari);
  const kategoriCocok = (k: KategoriKelola) => !!kunciCari && cocok(k.nama, kunciCari);
  const itemTampil = (wadah: string | null, k?: KategoriKelola) => semuaItemDi(wadah).filter((i) => (nonaktif || i.aktif) && (!kunciCari || itemCocok(i) || (k && kategoriCocok(k))));

  const jalankan = (fn: () => Promise<{ galat: string | null }>) =>
    mulai(async () => {
      const h = await fn();
      setGalat(h.galat);
      if (!h.galat) router.refresh();
    });

  /** Pindahkan `id` ke posisi `ke` (indeks di daftar lengkap wadah), lalu simpan urutan lengkap wadah itu. */
  const simpanUrutan = (jenis: "kategori" | "item", wadah: string | null, ids: string[], id: string, ke: number) => {
    const dari = ids.indexOf(id);
    if (dari < 0 || ke < 0 || ke >= ids.length || dari === ke) return;
    const baru = [...ids];
    baru.splice(dari, 1);
    baru.splice(ke, 0, id);
    jalankan(() => urutkanKatalogFormulir(jenis, wadah, baru));
  };
  const idsKategori = (wadah: string | null) => (wadah ? anakDari(wadah) : akar).map((k) => k.id);
  const idsItem = (wadah: string | null) => semuaItemDi(wadah).map((i) => i.id);

  /** Geser satu langkah di antara saudara yang tampil (yang tersembunyi tetap di tempatnya relatif). */
  const geser = (jenis: "kategori" | "item", wadah: string | null, tampil: string[], id: string, arah: -1 | 1) => {
    const ids = jenis === "kategori" ? idsKategori(wadah) : idsItem(wadah);
    const tetangga = tampil[tampil.indexOf(id) + arah];
    if (!tetangga) return;
    simpanUrutan(jenis, wadah, ids, id, ids.indexOf(tetangga));
  };

  const bisaSeret = !kunciCari && !sibuk;
  const propSeret = (jenis: "kategori" | "item", wadah: string | null, id: string) =>
    bisaSeret
      ? {
          draggable: true,
          onDragStart: (e: DragEvent) => {
            e.stopPropagation();
            e.dataTransfer.effectAllowed = "move";
            setSeret({ jenis, wadah, id });
          },
          onDragEnd: () => setSeret(null),
          onDragOver: (e: DragEvent) => {
            if (seret && seret.jenis === jenis && seret.wadah === wadah && seret.id !== id) {
              e.preventDefault();
              e.stopPropagation();
            }
          },
          onDrop: (e: DragEvent) => {
            if (!seret || seret.jenis !== jenis || seret.wadah !== wadah || seret.id === id) return;
            e.preventDefault();
            e.stopPropagation();
            const ids = jenis === "kategori" ? idsKategori(wadah) : idsItem(wadah);
            simpanUrutan(jenis, wadah, ids, seret.id, ids.indexOf(id));
            setSeret(null);
          },
        }
      : {};

  const tombolGeser = (label: string, jenis: "kategori" | "item", wadah: string | null, tampil: string[], id: string) => {
    const i = tampil.indexOf(id);
    return (
      <span className="inline-flex">
        <button
          type="button"
          className="tombol-tautan min-h-9 min-w-9 justify-center"
          disabled={sibuk || !!kunciCari || i <= 0}
          onClick={() => geser(jenis, wadah, tampil, id, -1)}
          aria-label={`Naikkan ${label}`}
          title="Naik"
        >
          <Ikon nama="arrow_upward" className="!text-[18px]" />
        </button>
        <button
          type="button"
          className="tombol-tautan min-h-9 min-w-9 justify-center"
          disabled={sibuk || !!kunciCari || i < 0 || i >= tampil.length - 1}
          onClick={() => geser(jenis, wadah, tampil, id, 1)}
          aria-label={`Turunkan ${label}`}
          title="Turun"
        >
          <Ikon nama="arrow_downward" className="!text-[18px]" />
        </button>
      </span>
    );
  };

  const daftarItem = (wadah: string | null, k?: KategoriKelola) => {
    const tampil = itemTampil(wadah, k);
    if (tampil.length === 0) return kunciCari ? null : <p className="text-sm text-slate-500 px-1 py-2">Belum ada item.</p>;
    const ids = tampil.map((i) => i.id);
    return (
      <ul className="divide-y divide-slate-100 rounded border border-slate-200 bg-white" aria-label={`Item ${k?.nama ?? "tanpa kategori"}`}>
        {tampil.map((i) => (
          <li
            key={i.id}
            {...propSeret("item", wadah, i.id)}
            data-item={i.id}
            className={`flex flex-wrap items-start gap-x-3 gap-y-1 px-2 py-2 ${!i.aktif ? "bg-slate-50 text-slate-500" : ""} ${seret?.id === i.id ? "opacity-50" : ""}`}
          >
            <Ikon nama="drag_indicator" className={`!text-[18px] mt-0.5 text-slate-400 hidden md:inline ${bisaSeret ? "cursor-grab" : "opacity-30"}`} aria-hidden />
            <div className="min-w-0 flex-1 basis-56">
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/penjualan/katalog/item/${i.id}`} className="font-medium text-slate-900 hover:underline break-words">
                  {i.nama}
                </Link>
                {i.jumlahKomponen > 0 && <span className="lencana lencana-blue">Paket · {i.jumlahKomponen} komponen</span>}
                {i.hargaBelumDitetapkan && <span className="lencana lencana-amber">Harga belum ditetapkan</span>}
                {i.titipanKlien && (
                  <span className="lencana lencana-slate" title="Titipan atau milik klien, bukan produk DPRO; tidak ditawarkan di penawaran">
                    Titipan klien
                  </span>
                )}
                {!i.aktif && <span className="lencana lencana-slate">Nonaktif</span>}
                {i.jenis === "BARANG" && <span className="lencana lencana-slate">Barang stok</span>}
                {i.perusahaan && <LencanaPerusahaan kode={i.perusahaan.kode} warna={i.perusahaan.warna} />}
              </div>
              {i.deskripsi && <p className="text-xs text-slate-500 line-clamp-2 whitespace-pre-line">{i.deskripsi}</p>}
              <p className="text-xs text-slate-400 mono">
                {i.kode}
                {i.sumber ? ` · ${i.sumber}` : ""}
              </p>
            </div>
            <div className="text-sm text-slate-600 whitespace-nowrap md:w-36">
              {i.satuan}
              {i.satuanDurasi ? ` · 1 ${i.satuanDurasi}` : ""}
            </div>
            <div className="text-sm font-semibold angka whitespace-nowrap text-right md:w-36">Rp {rupiah(i.harga)}</div>
            <div className="flex items-center gap-1 ml-auto">
              {tombolGeser(i.nama, "item", wadah, ids, i.id)}
              <Link href={`/penjualan/katalog/item/${i.id}`} className="tombol-tautan min-h-9 px-1">
                Ubah
              </Link>
              {!i.titipanKlien && (
                <button type="button" className="tombol-tautan min-h-9 px-1" disabled={sibuk} onClick={() => jalankan(() => aturAktifItemKatalogFormulir(i.id, !i.aktif))}>
                  {i.aktif ? "Nonaktifkan" : "Aktifkan"}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    );
  };

  const kepalaKategori = (k: KategoriKelola, wadah: string | null, tampil: string[], jumlah: number, sub: boolean) => (
    <>
      <div {...propSeret("kategori", wadah, k.id)} data-kategori={k.id} className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${seret?.id === k.id ? "opacity-50" : ""}`}>
        <Ikon nama="drag_indicator" className={`!text-[18px] text-slate-400 hidden md:inline ${bisaSeret ? "cursor-grab" : "opacity-30"}`} aria-hidden />
        <h3 className={`${sub ? "text-sm font-semibold" : "judul-kartu"} ${!k.aktif ? "text-slate-500" : ""}`}>{k.nama}</h3>
        <span className="text-xs text-slate-500">{jumlah} item</span>
        {!k.aktif && <span className="lencana lencana-slate">Nonaktif</span>}
        <div className="flex flex-wrap items-center gap-1 ml-auto">
          {tombolGeser(k.nama, "kategori", wadah, tampil, k.id)}
          <Link href={`/penjualan/katalog/item/baru?kategori=${encodeURIComponent(k.id)}`} className="tombol-tautan min-h-9 px-1">
            + Item
          </Link>
          <button type="button" className="tombol-tautan min-h-9 px-1" onClick={() => setUbahId(ubahId === k.id ? null : k.id)} aria-expanded={ubahId === k.id}>
            Ubah
          </button>
          <button type="button" className="tombol-tautan min-h-9 px-1" disabled={sibuk} onClick={() => jalankan(() => aturAktifKategoriKatalogFormulir(k.id, !k.aktif))}>
            {k.aktif ? "Nonaktifkan" : "Aktifkan"}
          </button>
        </div>
      </div>
      {ubahId === k.id && <FormKategori kategori={k} akar={akar} adaAnak={anakDari(k.id).length > 0} selesai={() => setUbahId(null)} />}
    </>
  );

  const jumlahItem = (id: string) => item.filter((i) => i.kelompokId === id).length;
  const akarTampil = akar.filter((k) => nonaktif || k.aktif);
  const blokAkar = akarTampil
    .map((k) => {
      const sub = anakDari(k.id).filter((s) => nonaktif || s.aktif);
      const subTampil = sub.map((s) => ({ s, isi: daftarItem(s.id, kategoriCocok(k) ? k : s) })).filter(({ s, isi }) => !kunciCari || isi || kategoriCocok(s));
      const isi = daftarItem(k.id, k);
      if (kunciCari && !isi && subTampil.length === 0 && !kategoriCocok(k)) return null;
      const idsSub = subTampil.map(({ s }) => s.id);
      return (
        <section key={k.id} className="kartu space-y-3" aria-label={`Kategori ${k.nama}`}>
          {kepalaKategori(
            k,
            null,
            akarTampil.map((x) => x.id),
            jumlahItem(k.id) + sub.reduce((n, s) => n + jumlahItem(s.id), 0),
            false,
          )}
          {isi}
          {subTampil.map(({ s, isi: isiSub }) => (
            <div key={s.id} className="space-y-2 border-l-2 border-slate-200 pl-3" aria-label={`Subkategori ${s.nama}`}>
              {kepalaKategori(s, k.id, idsSub, jumlahItem(s.id), true)}
              {isiSub}
            </div>
          ))}
        </section>
      );
    })
    .filter(Boolean) as ReactNode[];
  const tanpaKategori = daftarItem(null);
  const adaTanpaKategori = item.some((i) => !i.kelompokId && (nonaktif || i.aktif));

  return (
    <div className="space-y-4">
      <div className="kartu flex flex-wrap items-end gap-3">
        <div className="bidang flex-1 basis-60">
          <label htmlFor="cari-katalog" className="label">
            Cari item atau kategori
          </label>
          <input id="cari-katalog" type="search" className="isian" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nama, deskripsi, kode, atau sumber" />
        </div>
        <label className="flex items-center gap-2 text-sm min-h-11">
          <input type="checkbox" checked={nonaktif} onChange={(e) => setNonaktif(e.target.checked)} />
          Tampilkan yang nonaktif
        </label>
      </div>
      {galat && (
        <p role="alert" className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {galat}
        </p>
      )}
      <section className="kartu space-y-3" aria-labelledby="judul-tambah-kategori">
        <h2 id="judul-tambah-kategori" className="judul-kartu">
          Tambah kategori
        </h2>
        <FormKategori kategori={null} akar={akar} />
      </section>
      {kunciCari && blokAkar.length === 0 && !tanpaKategori && <p className="text-sm text-slate-500">Tidak ada yang cocok dengan &quot;{q.trim()}&quot;.</p>}
      {blokAkar}
      {adaTanpaKategori && (!kunciCari || tanpaKategori) && (
        <section className="kartu space-y-3" aria-label="Tanpa kategori">
          <h3 className="judul-kartu">Tanpa kategori</h3>
          {tanpaKategori}
        </section>
      )}
      <p className="petunjuk">Seret baris untuk mengubah urutan di layar lebar, atau pakai tombol panah. Urutan dan pencarian tidak bisa dipakai bersamaan.</p>
    </div>
  );
}

/** Formulir tambah (kategori null) atau ubah kategori. Induk hanya kategori tingkat atas. */
function FormKategori({ kategori, akar, adaAnak = false, selesai }: { kategori: KategoriKelola | null; akar: KategoriKelola[]; adaAnak?: boolean; selesai?: () => void }) {
  const awalan = kategori ? `ubah-${kategori.id}` : "baru";
  return (
    <FormulirAksi
      key={awalan}
      aksi={simpanKategoriKatalogFormulir.bind(null, kategori?.id ?? null)}
      pesanSukses={kategori ? "Kategori disimpan." : "Kategori ditambahkan."}
      className="flex w-full flex-wrap items-end gap-2"
    >
      <div className="bidang flex-1 basis-52">
        <label htmlFor={`${awalan}-nama`} className="label">
          Nama kategori *
        </label>
        <input id={`${awalan}-nama`} name="nama" required maxLength={80} defaultValue={kategori?.nama ?? ""} className="isian" />
      </div>
      <div className="bidang flex-1 basis-52">
        <label htmlFor={`${awalan}-induk`} className="label">
          Induk (kosong = kategori utama)
        </label>
        <select id={`${awalan}-induk`} name="indukId" defaultValue={kategori?.indukId ?? ""} className="isian">
          <option value="">Kategori utama</option>
          {akar
            .filter((a) => a.id !== kategori?.id)
            .map((a) => (
              <option key={a.id} value={a.id} disabled={adaAnak}>
                {a.nama}
              </option>
            ))}
        </select>
      </div>
      <button type="submit" className="tombol tombol-utama min-h-11">
        <Ikon nama={kategori ? "save" : "add"} className="!text-[18px]" />
        {kategori ? "Simpan" : "Tambah kategori"}
      </button>
      {selesai && (
        <button type="button" className="tombol tombol-garis min-h-11" onClick={selesai}>
          Batal
        </button>
      )}
    </FormulirAksi>
  );
}
