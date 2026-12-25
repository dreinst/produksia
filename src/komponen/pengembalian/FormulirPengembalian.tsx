import FormulirAksi from "@/komponen/FormulirAksi";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import { Rp } from "@/komponen/ui/Lencana";
import { buatPengembalianReturPembelianFormulir, buatPengembalianReturPenjualanFormulir } from "@/lib/aksi/pengembalianRetur";
import { daftarAkunKasBank } from "@/lib/baganAkun";
import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { SISI_RETUR, sisaReturFaktur, type SisiRetur } from "@/lib/pengembalianRetur";
import { bolehAksesPerusahaan, lingkupPerusahaan } from "@/lib/perusahaan";
import { hariIniWib, tanggalIso } from "@/lib/waktu";

const DASAR = { id: true, nomor: true, tanggal: true, total: true, fakturId: true, perusahaanId: true, perusahaan: { select: { kode: true, nama: true, warna: true } } } as const;

async function bacaRetur(sisi: SisiRetur, id: string) {
  if (sisi === "jual") {
    const r = await db.returPenjualan.findUnique({ where: { id }, select: { ...DASAR, faktur: { select: { nomor: true, pelanggan: { select: { nama: true } } } } } });
    return r && { ...r, pihak: r.faktur.pelanggan.nama };
  }
  const r = await db.returPembelian.findUnique({ where: { id }, select: { ...DASAR, faktur: { select: { nomor: true, pemasok: { select: { nama: true } } } } } });
  return r && { ...r, pihak: r.faktur.pemasok.nama };
}

export default async function FormulirPengembalian({ sisi, searchParams }: { sisi: SisiRetur; searchParams: Promise<{ returId?: string | string[] }> }) {
  const s = SISI_RETUR[sisi];
  await wajibHak(`${s.hak}.buat`);
  const { returId } = await searchParams;
  const mentah = typeof returId === "string" && returId ? await bacaRetur(sisi, returId) : null;
  const retur = mentah && (await bolehAksesPerusahaan(mentah.perusahaanId)) ? mentah : null;
  const hitung = retur ? (await sisaReturFaktur(db, sisi, [retur.fakturId])).get(retur.id) : undefined;

  if (!retur || !hitung || hitung.sisa.lte(0)) {
    return (
      <div className="max-w-3xl space-y-4">
        <h1 className="judul-halaman">{s.label} Baru</h1>
        <p className="redup">
          {retur ? `Tidak ada uang yang harus dikembalikan untuk ${retur.nomor}. ` : ""}Pilih retur yang masih punya sisa dari{" "}
          <a href={s.daftarRetur} className="tombol-tautan">halaman Retur</a>, lalu tekan &quot;{sisi === "jual" ? "Kembalikan Uang" : "Terima Uang"}&quot;.
        </p>
      </div>
    );
  }

  const [daftarAkun, lingkup] = await Promise.all([daftarAkunKasBank(db, retur.perusahaanId), lingkupPerusahaan()]);
  const sisa = hitung.sisa.toString();
  return (
    <div className="space-y-6 max-w-md">
      <h1 className="judul-halaman">{sisi === "jual" ? "Kembalikan Uang" : "Terima Pengembalian Uang"} {retur.nomor}</h1>
      <p className="redup">
        {s.pihak}: {retur.pihak} &middot; Faktur {retur.faktur.nomor} &middot; Nilai retur <Rp nilai={retur.total} />
        {hitung.dikembalikan.gt(0) && <> &middot; sudah dikembalikan <Rp nilai={hitung.dikembalikan} /></>} &middot; Sisa yang harus dikembalikan: <strong><Rp nilai={hitung.sisa} /></strong>
        {lingkup.perusahaanId !== retur.perusahaanId && (
          <> &middot; Perusahaan <LencanaPerusahaan kode={retur.perusahaan.kode} warna={retur.perusahaan.warna} nama={retur.perusahaan.nama} /></>
        )}
      </p>
      <FormulirAksi aksi={sisi === "jual" ? buatPengembalianReturPenjualanFormulir : buatPengembalianReturPembelianFormulir} className="kartu flex flex-col gap-4">
        <input type="hidden" name="returId" value={retur.id} />
        <div className="bidang">
          <label className="label" htmlFor="tanggal">Tanggal *</label>
          <input id="tanggal" type="date" name="tanggal" required min={tanggalIso(retur.tanggal)} max={hariIniWib()} defaultValue={hariIniWib()} className="isian" />
        </div>
        <div className="bidang">
          <label className="label" htmlFor="akunId">{sisi === "jual" ? "Dibayar dari Kas/Bank *" : "Masuk ke Kas/Bank *"}</label>
          <select id="akunId" name="akunId" required className="isian">
            <option value="">-</option>
            {daftarAkun.map((a) => (
              <option key={a.id} value={a.id}>{a.kode} - {a.nama}</option>
            ))}
          </select>
        </div>
        <div className="bidang">
          <label className="label" htmlFor="jumlah">Jumlah *</label>
          <input id="jumlah" type="number" name="jumlah" step="0.01" min="0.01" max={sisa} defaultValue={sisa} required className="isian" />
          <span className="petunjuk">Boleh dicicil. Jumlahnya tidak bisa melebihi sisa.</span>
        </div>
        <div className="bidang">
          <label className="label" htmlFor="catatan">Catatan</label>
          <textarea id="catatan" name="catatan" rows={2} maxLength={500} className="isian" />
        </div>
        <button type="submit" className="tombol tombol-utama">Catat Pengembalian</button>
      </FormulirAksi>
    </div>
  );
}
