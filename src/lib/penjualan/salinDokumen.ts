import { catatAktivitas, type DataLog, type KlienDb, type PelakuLog } from "@/lib/log";
import { potongKodeTitik, rapikanSpasi, ATURAN_TEKS, KOLOM_TEKS_SURAT, rapikanTeks, bacaTeks, bacaTampilanEvent, bacaNilaiAddOn, bacaTanggalIsian, MAKS_BARIS_DOKUMEN, teksBaris, bacaJsonBaris, objek, idTeks, type JenisDokumenPenjualan, type KolomTeks } from "@/lib/penjualan/isianDokumen";

export const KOLOM_SALIN_PENAWARAN_KE_PESANAN = [
  "pelangganId", "proyekId", "perusahaanId",
  "mode", "tampilanEvent", "namaEvent", "venue", "tanggalEvent",
  "jenisDiskon", "nilaiDiskon", "diskon", "jenisFee", "nilaiFee", "fee", "ppnPersen", "total",
  "perihal", "lampiran", "referensi", "teksPembuka", "teksPenutup", "catatan", "catatanKanan", "syaratPembayaran", "infoBank",
  "kepada", "kepadaUp", "kepadaAlamat", "kepadaTelepon", "kepadaEmail", "kopSuratId", "leadId",
] as const;

export const KOLOM_SALIN_BARIS = ["barangId", "jumlah", "harga", "frekuensi", "satuanFrekuensi", "bagian", "urutan", "nama", "deskripsi", "satuan", "keterangan"] as const;

export const KOLOM_WARISAN_FAKTUR = ["mode", "tampilanEvent", "namaEvent", "venue", "tanggalEvent", "jenisFee", "nilaiFee"] as const;

export function salinKolom<T extends object, K extends keyof T>(sumber: T, kolom: readonly K[]): Pick<T, K> {
  const hasil = {} as Pick<T, K>;
  for (const k of kolom) hasil[k] = sumber[k];
  return hasil;
}

const TAMPILAN_SURAT = [...KOLOM_TEKS_SURAT, "kopSuratId", "namaEvent", "venue", "tanggalEvent", "tampilanEvent"] as const;

export const KOLOM_TAMPILAN = {
  penawaran: ["judulCetak", "nomorCetak", ...TAMPILAN_SURAT, "nilaiAddOn", "keteranganAddOn", "berlakuSampai"],
  pesanan: [...TAMPILAN_SURAT],
  faktur: [...TAMPILAN_SURAT, "judulCetak", "nomorCetak", "jatuhTempo"],
  penerimaan: ["judulCetak", "nomorCetak", "terimaDari", "keperluan", "catatan", "kopSuratId"],
  uangMuka: ["judulCetak", "nomorCetak", "terimaDari", "keperluan", "kopSuratId"],
} as const satisfies Record<JenisDokumenPenjualan, readonly string[]>;

export const KOLOM_TAMPILAN_BARIS = ["nama", "deskripsi", "satuan", "keterangan", "bagian", "urutan"] as const;

const kolomTeksSah = (k: string): k is KolomTeks => Object.prototype.hasOwnProperty.call(ATURAN_TEKS, k);

export function bacaIsianTampilan(jenis: JenisDokumenPenjualan, dataFormulir: FormData): { kolom: string[]; data: Record<string, unknown> } {
  const kolom: string[] = [];
  const data: Record<string, unknown> = {};
  for (const k of KOLOM_TAMPILAN[jenis] as readonly string[]) {
    if (!dataFormulir.has(k)) continue;
    const v = dataFormulir.get(k);
    if ((k === "jatuhTempo" || k === "tampilanEvent") && rapikanTeks(v) === null) continue;
    if (kolomTeksSah(k)) data[k] = bacaTeks(v, k);
    else if (k === "tampilanEvent") data[k] = bacaTampilanEvent(v);
    else if (k === "nilaiAddOn") data[k] = bacaNilaiAddOn(v);
    else if (k === "berlakuSampai") data[k] = bacaTanggalIsian(v, "Tanggal berlaku tidak valid");
    else if (k === "jatuhTempo") data[k] = bacaTanggalIsian(v, "Jatuh tempo tidak valid");
    else data[k] = rapikanTeks(v);
    kolom.push(k);
  }
  return { kolom, data };
}

export type IsianBarisTampilan = { id: string; data: Partial<Record<(typeof KOLOM_TAMPILAN_BARIS)[number], string | number | null>> };

export function barisNamaDiganti(
  isian: readonly IsianBarisTampilan[],
  tersimpan: ReadonlyMap<string, { barangId: string; nama: string | null }>,
): { barangId: string; nama: string | null }[] {
  return isian.flatMap((b) => {
    const t = tersimpan.get(b.id);
    if (!t || !("nama" in b.data)) return [];
    const baru = b.data.nama === null || b.data.nama === undefined ? null : String(b.data.nama);
    return rapikanSpasi(baru ?? "") === rapikanSpasi(t.nama ?? "") ? [] : [{ barangId: t.barangId, nama: baru }];
  });
}

export function bacaBarisTampilan(dataFormulir: FormData): IsianBarisTampilan[] {
  const raw = dataFormulir.get("baris");
  if (typeof raw !== "string" || !raw.trim()) return [];
  const larik = bacaJsonBaris(raw, "Format baris barang tidak valid");
  if (larik.length > MAKS_BARIS_DOKUMEN) throw new Error(`Maksimal ${MAKS_BARIS_DOKUMEN} baris per dokumen`);
  return larik.map((mentah, i) => {
    const n = i + 1;
    const l = objek(mentah);
    const id = idTeks(l.id);
    if (!id) throw new Error("Baris tidak ditemukan di dokumen ini");
    const data: IsianBarisTampilan["data"] = {};
    for (const k of KOLOM_TAMPILAN_BARIS) {
      if (!(k in l)) continue;
      if (k === "urutan") {
        const u = Number(l.urutan);
        if (!Number.isInteger(u) || u < 0 || u > 100_000) throw new Error(`Baris ${n}: urutan tidak valid`);
        data.urutan = u;
      } else data[k] = teksBaris(l[k], k, n);
    }
    return { id, data };
  });
}

export const PANJANG_META_LOG = 200;

function nilaiMeta(v: unknown): string | number | boolean | null {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "number" || typeof v === "boolean") return v;
  return potongKodeTitik(String(v), PANJANG_META_LOG);
}

export function ringkasPerubahan(lama: Record<string, unknown>, baru: Record<string, unknown>, kolom: readonly string[]) {
  const dari: Record<string, string | number | boolean | null> = {};
  const ke: Record<string, string | number | boolean | null> = {};
  for (const k of kolom) {
    dari[k] = nilaiMeta(lama[k]);
    ke[k] = nilaiMeta(baru[k]);
  }
  return { kolom: [...kolom], dari, ke };
}

export async function catatLogPenjualan(klien: KlienDb, pelaku: PelakuLog, data: Omit<DataLog, "modul">): Promise<void> {
  await catatAktivitas(klien, pelaku, { ...data, modul: "penjualan" });
}
