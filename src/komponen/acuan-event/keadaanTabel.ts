import type { Bagian, Usulan } from "@/lib/tabelRab";
import type { SaranBarang } from "@/lib/contohRab";
import type { BarisUi } from "@/komponen/acuan-event/BarisBarang";

/*
 * Keadaan tabel RAB di peramban: bagian, barang, dan hapusan yang masih bisa diurungkan. Urutan barang di larik adalah
 * urutan di tiap bagian; urutan antarbagian mengikuti larik bagian.
 */

type Hapusan = { nama: string; barang: { b: BarisUi; posisi: number }[]; bagian?: { b: Bagian; posisi: number } };
export type KeadaanTabel = { bagian: Bagian[]; barang: BarisUi[]; hapusan: Hapusan[] };

export type AksiTabel =
  | { jenis: "muat"; bagian: Bagian[]; barang: BarisUi[] }
  | { jenis: "ubah"; kunci: string; isi: Partial<BarisUi> }
  | { jenis: "nama"; kunci: string; nama: string }
  | { jenis: "tambah"; barang: BarisUi[]; bagian?: Bagian }
  | { jenis: "gandakan"; kunci: string; kunciBaru: string }
  | { jenis: "hapus"; kunci: string }
  | { jenis: "urungkan" }
  | { jenis: "geser"; kunci: string; arah: -1 | 1 }
  | { jenis: "pindah"; kunci: string; bagian: string }
  | { jenis: "judul"; id: string; judul: string }
  | { jenis: "hapusBagian"; id: string }
  | { jenis: "geserBagian"; id: string; arah: -1 | 1 }
  | { jenis: "netNol"; kunci: ReadonlySet<string> }
  | { jenis: "usulan"; daftar: Usulan[] };

let nomor = 0;
/** Kunci baris atau bagian baru; server hanya menerima huruf kecil, angka, dan tanda hubung. */
export const kunciBaru = (awalan: "tambahan-" | "b") => `${awalan}${Date.now().toString(36)}-${(nomor++).toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
export const barisBaru = (bagian: string, kategori: string, isi: Partial<BarisUi> = {}): BarisUi => ({ kunci: kunciBaru("tambahan-"), nama: "", kategori, satuan: "Unit", vendor: "", catatan: "", bagian, ukuran: "", satuanFreq: "Event", asal: null, teksQty: "1", teksFreq: "1", teksNet: "", ...isi });

const sisip = <T,>(larik: readonly T[], posisi: number, isi: T): T[] => [...larik.slice(0, posisi), isi, ...larik.slice(posisi)];

export function pereduksiTabel(saran: ReadonlyMap<string, SaranBarang>) {
  return (s: KeadaanTabel, a: AksiTabel): KeadaanTabel => {
    const ganti = (kunci: string, f: (b: BarisUi) => BarisUi) => ({ ...s, barang: s.barang.map((b) => (b.kunci === kunci ? f(b) : b)) });
    switch (a.jenis) {
      case "muat": return { bagian: a.bagian, barang: a.barang, hapusan: [] };
      case "ubah": return ganti(a.kunci, (b) => ({ ...b, ...a.isi }));
      case "nama": {
        // nama yang dipilih dari saran ikut mengisi satuan, ukuran, dan kategorinya selama barisnya belum disentuh
        const cocok = saran.get(a.nama.toLowerCase());
        return ganti(a.kunci, (b) => (cocok && !b.asal && !b.salinDari && b.satuan === "Unit" && !b.ukuran ? { ...b, nama: a.nama, satuan: cocok.satuan, ukuran: cocok.ukuran, kategori: cocok.kategori } : { ...b, nama: a.nama }));
      }
      case "tambah": return { ...s, bagian: a.bagian ? [...s.bagian, a.bagian] : s.bagian, barang: [...s.barang, ...a.barang] };
      case "gandakan": {
        const i = s.barang.findIndex((b) => b.kunci === a.kunci);
        const b = s.barang[i];
        return { ...s, barang: sisip(s.barang, i + 1, { ...b, kunci: a.kunciBaru, salinDari: b.salinDari ?? b.kunci }) };
      }
      case "hapus": {
        const posisi = s.barang.findIndex((b) => b.kunci === a.kunci);
        const b = s.barang[posisi];
        return { ...s, barang: s.barang.filter((x) => x !== b), hapusan: [...s.hapusan, { nama: b.nama || "Barang baru", barang: [{ b, posisi }] }] };
      }
      case "hapusBagian": {
        const posisi = s.bagian.findIndex((b) => b.id === a.id);
        const barang = s.barang.map((b, i) => ({ b, posisi: i })).filter((x) => x.b.bagian === a.id);
        return { bagian: s.bagian.filter((b) => b.id !== a.id), barang: s.barang.filter((b) => b.bagian !== a.id), hapusan: [...s.hapusan, { nama: `Bagian ${s.bagian[posisi].judul}`, barang, bagian: { b: s.bagian[posisi], posisi } }] };
      }
      case "urungkan": {
        const h = s.hapusan.at(-1);
        if (!h) return s;
        const bagian = h.bagian ? sisip(s.bagian, h.bagian.posisi, h.bagian.b) : s.bagian;
        // bagian asalnya bisa sudah dihapus sesudah barang ini; barangnya lalu masuk ke bagian pertama
        const ada = new Set(bagian.map((b) => b.id));
        return { bagian, barang: h.barang.reduce((d, x) => sisip(d, x.posisi, ada.has(x.b.bagian) ? x.b : { ...x.b, bagian: bagian[0].id }), s.barang), hapusan: s.hapusan.slice(0, -1) };
      }
      case "geser": {
        const i = s.barang.findIndex((b) => b.kunci === a.kunci);
        let j = i + a.arah;
        while (s.barang[j] && s.barang[j].bagian !== s.barang[i].bagian) j += a.arah;
        if (!s.barang[j]) return s;
        const barang = [...s.barang];
        [barang[i], barang[j]] = [barang[j], barang[i]];
        return { ...s, barang };
      }
      case "pindah": {
        const b = s.barang.find((x) => x.kunci === a.kunci)!;
        return { ...s, barang: [...s.barang.filter((x) => x !== b), { ...b, bagian: a.bagian }] };
      }
      case "judul": return { ...s, bagian: s.bagian.map((b) => (b.id === a.id ? { ...b, judul: a.judul } : b)) };
      case "geserBagian": {
        const i = s.bagian.findIndex((b) => b.id === a.id), j = i + a.arah;
        if (!s.bagian[j]) return s;
        const bagian = [...s.bagian];
        [bagian[i], bagian[j]] = [bagian[j], bagian[i]];
        return { ...s, bagian };
      }
      case "netNol": return { ...s, barang: s.barang.map((b) => (a.kunci.has(b.kunci) ? { ...b, teksNet: "0" } : b)) };
      case "usulan": {
        const per = new Map<string, Partial<BarisUi>>();
        for (const u of a.daftar) per.set(u.kunci, { ...per.get(u.kunci), [u.kolom === "qty" ? "teksQty" : "teksFreq"]: String(u.sesudah) });
        return { ...s, barang: s.barang.map((b) => (per.has(b.kunci) ? { ...b, ...per.get(b.kunci) } : b)) };
      }
    }
  };
}
