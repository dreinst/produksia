"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { pratinjauGajiBulanan, type BarisGajiSerial } from "@/lib/aksi/penggajian";

type Isian = { karyawanId: string; alpa: number; catatanAlpa: string; bonus: string; kasbon: string; potonganLain: string; keteranganPotongan: string; bulanTerakhir: boolean };

const rp = (v: string | number) => Number(v).toLocaleString("id-ID");
const METODE: Record<string, string> = { TER_A: "TER A", TER_B: "TER B", TER_C: "TER C", PASAL17_TAHUNAN: "Pasal 17 setahun" };

const dariBaris = (b: BarisGajiSerial): Isian => ({
  karyawanId: b.karyawanId,
  alpa: b.alpa,
  catatanAlpa: b.catatanAlpa,
  bonus: b.bonus === "0" ? "" : b.bonus,
  kasbon: b.kasbon === "0" ? "" : b.kasbon,
  potonganLain: b.potonganLain === "0" ? "" : b.potonganLain,
  keteranganPotongan: b.keteranganPotongan,
  bulanTerakhir: b.bulanTerakhir,
});

/**
 * Baris Proses Gaji berincian. Gaji pokok, tunjangan, upah event inhouse, dan PPh 21 dihitung server
 * (pratinjauGajiBulanan, rumus yang sama dengan saat disimpan); di sini hanya alpa, bonus, kasbon, potongan lain, dan
 * tanda bulan terakhir yang bisa diubah. Alpa = hari kerja kantor tanpa keterangan, diisi SDM dengan alasan (tidak
 * diambil dari rekap event absen). Karyawan yang tidak dibayar bulan ini dihapus barisnya.
 */
export default function EditorGajiBulanan({ perusahaanId, bulan, barisAwal }: { perusahaanId: string; bulan: string; barisAwal: BarisGajiSerial[] }) {
  const [isian, setIsian] = useState<Isian[]>(barisAwal.map(dariBaris));
  const [hasil, setHasil] = useState<BarisGajiSerial[]>(barisAwal);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, mulai] = useTransition();
  const pertama = useRef(true);

  useEffect(() => {
    if (pertama.current) {
      pertama.current = false;
      return;
    }
    const t = setTimeout(() => {
      mulai(async () => {
        const r = await pratinjauGajiBulanan(perusahaanId, bulan, isian.map((i) => ({ ...i, bonus: i.bonus || 0, kasbon: i.kasbon || 0, potonganLain: i.potonganLain || 0 })));
        if (r.ok) {
          setHasil(r.baris);
          setGalat(null);
        } else setGalat(r.galat);
      });
    }, 400);
    return () => clearTimeout(t);
  }, [isian, perusahaanId, bulan]);

  const ubah = (id: string, patch: Partial<Isian>) => setIsian((s) => s.map((r) => (r.karyawanId === id ? { ...r, ...patch } : r)));
  const hapus = (id: string) => setIsian((s) => s.filter((r) => r.karyawanId !== id));
  const petaHasil = new Map(hasil.map((h) => [h.karyawanId, h]));
  const total = (k: keyof BarisGajiSerial) => isian.reduce((s, i) => s + Number(petaHasil.get(i.karyawanId)?.[k] ?? 0), 0);

  return (
    <div className="md:col-span-2 space-y-2">
      <input type="hidden" name="baris" value={JSON.stringify(isian.map((i) => ({ ...i, bonus: i.bonus || 0, kasbon: i.kasbon || 0, potonganLain: i.potonganLain || 0 })))} />
      {galat && <div className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">{galat}</div>}
      <div className="kartu kartu-tabel">
        <div className="bungkus-tabel">
          <table className="tabel-polos min-w-[78rem]" aria-busy={sibuk}>
            <thead>
              <tr>
                <th>Karyawan</th>
                <th className="text-right">Gaji pokok</th>
                <th className="w-20 text-right" title="Hari kerja kantor tidak hadir tanpa keterangan, diisi SDM">Alpa kantor (hari)</th>
                <th className="text-right">Potongan absen</th>
                <th className="text-right">Tunjangan</th>
                <th className="text-right">Upah event</th>
                <th className="w-32 text-right">Bonus</th>
                <th className="text-right">Bruto pajak</th>
                <th className="text-right">PPh 21</th>
                <th className="w-32 text-right">Kasbon</th>
                <th className="w-32 text-right">Potongan lain</th>
                <th className="w-40">Keterangan potongan</th>
                <th className="text-center">Bulan terakhir</th>
                <th className="text-right">Diterima</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {isian.map((i) => {
                const h = petaHasil.get(i.karyawanId);
                if (!h) return null;
                return (
                  <tr key={i.karyawanId} className={sibuk ? "opacity-60" : undefined}>
                    <td>
                      <span className="mono text-slate-500">{h.kode}</span> {h.nama}
                      <span className="block text-xs text-slate-500">
                        PTKP {h.statusPtkp ?? "TK/0 (kosong)"}{h.tanpaNpwp ? ", tanpa NPWP/NIK (tarif 120%)" : ""}
                      </span>
                    </td>
                    <td className="text-right angka">{rp(h.gajiPokok)}</td>
                    <td className="text-right">
                      <input type="number" min={0} max={h.hariKerja} step={1} className="isian isian-kecil w-16 text-right" aria-label={`Alpa ${h.nama}`} value={i.alpa} onChange={(e) => ubah(i.karyawanId, { alpa: Math.max(0, Number(e.target.value) || 0) })} />
                      {i.alpa > 0 && (
                        <input className="isian isian-kecil mt-1 w-40" aria-label={`Alasan alpa ${h.nama}`} placeholder="Alasan alpa *" required value={i.catatanAlpa} onChange={(e) => ubah(i.karyawanId, { catatanAlpa: e.target.value })} />
                      )}
                    </td>
                    <td className="text-right angka">{rp(h.potonganAbsen)}</td>
                    <td className="text-right angka">{rp(h.tunjangan)}</td>
                    <td className="text-right angka" title={h.honorNomor.join(", ") || undefined}>{rp(h.upahEvent)}</td>
                    <td className="text-right">
                      <input type="number" min={0} step={1} className="isian isian-kecil w-28 text-right" aria-label={`Bonus ${h.nama}`} value={i.bonus} onChange={(e) => ubah(i.karyawanId, { bonus: e.target.value })} />
                    </td>
                    <td className="text-right angka">{rp(h.brutoPajak)}</td>
                    <td className="text-right angka whitespace-nowrap">
                      {rp(h.pph21)}
                      <span className="block text-xs text-slate-500">{METODE[h.metodePph] ?? h.metodePph}</span>
                    </td>
                    <td className="text-right">
                      <input type="number" min={0} max={Number(h.saldoKasbon)} step={1} disabled={Number(h.saldoKasbon) <= 0} className="isian isian-kecil w-28 text-right" aria-label={`Kasbon ${h.nama}`} value={i.kasbon} onChange={(e) => ubah(i.karyawanId, { kasbon: e.target.value })} />
                      <span className="block text-xs text-slate-500">saldo {rp(h.saldoKasbon)}</span>
                    </td>
                    <td className="text-right">
                      <input type="number" min={0} step={1} className="isian isian-kecil w-28 text-right" aria-label={`Potongan lain ${h.nama}`} value={i.potonganLain} onChange={(e) => ubah(i.karyawanId, { potonganLain: e.target.value })} />
                    </td>
                    <td>
                      <input className="isian isian-kecil w-full" aria-label={`Keterangan potongan ${h.nama}`} placeholder="mis. denda alat" value={i.keteranganPotongan} onChange={(e) => ubah(i.karyawanId, { keteranganPotongan: e.target.value })} />
                    </td>
                    <td className="text-center">
                      <input type="checkbox" aria-label={`Bulan terakhir ${h.nama}`} checked={i.bulanTerakhir} onChange={(e) => ubah(i.karyawanId, { bulanTerakhir: e.target.checked })} />
                    </td>
                    <td className="text-right angka font-semibold">{rp(h.diterima)}</td>
                    <td>
                      <button type="button" className="tombol tombol-garis tombol-kecil" onClick={() => hapus(i.karyawanId)} aria-label={`Hapus ${h.nama}`}>
                        Hapus
                      </button>
                    </td>
                  </tr>
                );
              })}
              {isian.length === 0 && (
                <tr>
                  <td colSpan={15} className="kosong">Tidak ada karyawan yang diikutkan.</td>
                </tr>
              )}
            </tbody>
            {isian.length > 0 && (
              <tfoot>
                <tr className="font-semibold">
                  <td>Total</td>
                  <td className="text-right angka">{rp(total("gajiPokok"))}</td>
                  <td />
                  <td className="text-right angka">{rp(total("potonganAbsen"))}</td>
                  <td className="text-right angka">{rp(total("tunjangan"))}</td>
                  <td className="text-right angka">{rp(total("upahEvent"))}</td>
                  <td className="text-right angka">{rp(total("bonus"))}</td>
                  <td className="text-right angka">{rp(total("brutoPajak"))}</td>
                  <td className="text-right angka">{rp(total("pph21"))}</td>
                  <td className="text-right angka">{rp(total("kasbon"))}</td>
                  <td className="text-right angka">{rp(total("potonganLain"))}</td>
                  <td colSpan={2} />
                  <td className="text-right angka">{rp(total("diterima"))}</td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
      <p className="petunjuk">
        Bulan terakhir (Desember atau karyawan berhenti): PPh 21 dihitung setahun dengan tarif Pasal 17 dikurangi yang sudah dipotong. Bulan lain memakai TER bulanan. D&apos;Production tidak memotong BPJS.
      </p>
    </div>
  );
}
