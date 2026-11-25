"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { pratinjauHonorEvent, type BarisHonorSerial } from "@/lib/aksi/penggajian";

type Isian = { karyawanId: string; hari: number; kasbon: string };
const rp = (v: string | number) => Number(v).toLocaleString("id-ID");
const METODE: Record<string, string> = { TER_HARIAN: "TER harian", PASAL17_50: "Pasal 17 x 50%", LEWAT_GAJI: "lewat gaji bulanan" };

/**
 * Baris Honor Event dari rekap absen. Upah dari absen tidak bisa diubah di sini; yang bisa diubah hanya hari kerja
 * (dasar rata-rata harian PPh 21 pekerja lepas) dan potongan kasbon crew lepas. Angka dihitung ulang di server.
 */
export default function EditorHonorEvent({ proyekId, barisAwal }: { proyekId: string; barisAwal: BarisHonorSerial[] }) {
  const awal = barisAwal.filter((b) => b.karyawanId);
  const [isian, setIsian] = useState<Isian[]>(awal.map((b) => ({ karyawanId: b.karyawanId!, hari: b.hari, kasbon: "" })));
  const [hasil, setHasil] = useState<BarisHonorSerial[]>(barisAwal);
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
        const r = await pratinjauHonorEvent(proyekId, isian.map((i) => ({ ...i, kasbon: i.kasbon || 0 })));
        if (r.ok) {
          setHasil(r.baris);
          setGalat(null);
        } else setGalat(r.galat);
      });
    }, 400);
    return () => clearTimeout(t);
  }, [isian, proyekId]);
  const ubah = (id: string, patch: Partial<Isian>) => setIsian((s) => s.map((r) => (r.karyawanId === id ? { ...r, ...patch } : r)));
  const petaIsian = new Map(isian.map((i) => [i.karyawanId, i]));
  const total = (k: "bruto" | "pph21" | "kasbon" | "diterima") => hasil.reduce((s, b) => s + Number(b[k]), 0);

  return (
    <div className="md:col-span-2 space-y-2">
      <input type="hidden" name="baris" value={JSON.stringify(isian.map((i) => ({ ...i, kasbon: i.kasbon || 0 })))} />
      {galat && <div className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">{galat}</div>}
      <div className="kartu kartu-tabel">
        <div className="bungkus-tabel">
          <table className="tabel-polos min-w-[60rem]" aria-busy={sibuk}>
            <thead>
              <tr>
                <th>Crew</th>
                <th>Peran</th>
                <th className="text-right">Jam dibayar</th>
                <th className="w-20 text-right">Hari</th>
                <th className="text-right">Honor</th>
                <th className="text-right">PPh 21</th>
                <th className="w-32 text-right">Kasbon</th>
                <th className="text-right">Diterima</th>
              </tr>
            </thead>
            <tbody>
              {hasil.map((b) => {
                const i = b.karyawanId ? petaIsian.get(b.karyawanId) : undefined;
                return (
                  <tr key={b.absenUserId} className={sibuk ? "opacity-60" : undefined}>
                    <td>
                      {b.karyawanId ? (
                        <>
                          <span className="mono text-slate-500">{b.kode}</span> {b.nama}
                          {b.jenis === "INHOUSE" && <span className="lencana lencana-slate ml-2">Inhouse</span>}
                          {b.tanpaNpwp && b.jenis !== "INHOUSE" && <span className="block text-xs text-slate-500">tanpa NPWP/NIK, tarif 120%</span>}
                        </>
                      ) : (
                        <span className="text-rose-700">Crew absen #{b.absenUserId} belum ada di Produksia</span>
                      )}
                    </td>
                    <td>{b.peran}</td>
                    <td className="text-right angka">{b.jamDibayar.toLocaleString("id-ID")}</td>
                    <td className="text-right">
                      {i ? (
                        <input type="number" min={1} max={366} step={1} className="isian isian-kecil w-16 text-right" aria-label={`Hari kerja ${b.nama}`} value={i.hari} onChange={(e) => ubah(i.karyawanId, { hari: Math.max(1, Number(e.target.value) || 1) })} />
                      ) : (
                        b.hari
                      )}
                    </td>
                    <td className="text-right angka">{rp(b.bruto)}</td>
                    <td className="text-right angka whitespace-nowrap">
                      {rp(b.pph21)}
                      {b.metodePph && <span className="block text-xs text-slate-500">{METODE[b.metodePph] ?? b.metodePph}</span>}
                    </td>
                    <td className="text-right">
                      {i && b.jenis === "FREELANCE" ? (
                        <>
                          <input type="number" min={0} max={Number(b.saldoKasbon)} step={1} disabled={Number(b.saldoKasbon) <= 0} className="isian isian-kecil w-28 text-right" aria-label={`Kasbon ${b.nama}`} value={i.kasbon} onChange={(e) => ubah(i.karyawanId, { kasbon: e.target.value })} />
                          <span className="block text-xs text-slate-500">saldo {rp(b.saldoKasbon)}</span>
                        </>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="text-right angka font-semibold">{rp(b.diterima)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="font-semibold">
                <td colSpan={4}>Total</td>
                <td className="text-right angka">{rp(total("bruto"))}</td>
                <td className="text-right angka">{rp(total("pph21"))}</td>
                <td className="text-right angka">{rp(total("kasbon"))}</td>
                <td className="text-right angka">{rp(total("diterima"))}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
      <p className="petunjuk">
        PPh 21 crew lepas (PMK 168/2023): rata-rata honor sehari sampai Rp2.500.000 memakai TER harian (0% sampai Rp450.000, 0,5% di atasnya), di atas itu tarif Pasal 17 atas 50% honor. Honor karyawan inhouse dipajaki bersama gaji bulanan.
      </p>
    </div>
  );
}
