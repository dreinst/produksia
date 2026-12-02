"use client";

import { useState } from "react";

type OpsiProyek = { id: string; label: string };
type Row = { proyekId: string; jumlah: number; keterangan: string };

const barisKosong = (): Row => ({ proyekId: "", jumlah: 0, keterangan: "" });

/**
 * Rincian Kas Keluar per proyek (tahap 3): satu pembayaran dibagi ke beberapa proyek. Tiap rincian menjadi satu baris
 * jurnal akun lawan dengan proyeknya; baris kas tetap satu supaya cocok dengan satu mutasi bank. Dikirim sebagai JSON
 * di isian `rincianProyek`; kosong = tidak dibagi (Proyek / Event di atas berlaku untuk seluruh jumlah).
 */
export default function RincianProyekKas({ daftarProyek }: { daftarProyek: OpsiProyek[] }) {
  const [aktif, setAktif] = useState(false);
  const [isian, setIsian] = useState<Row[]>([barisKosong(), barisKosong()]);
  const ubah = (index: number, patch: Partial<Row>) => setIsian((x) => x.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  const total = isian.reduce((s, r) => s + (Number.isFinite(r.jumlah) ? r.jumlah : 0), 0);

  if (!aktif) {
    return (
      <div className="md:col-span-2">
        <button type="button" className="tombol-tautan" onClick={() => setAktif(true)}>
          + Bagi ke beberapa proyek
        </button>
      </div>
    );
  }
  return (
    <div className="md:col-span-2 space-y-2">
      <input type="hidden" name="rincianProyek" value={JSON.stringify(isian)} />
      <div className="flex items-center justify-between gap-2">
        <span className="label">Rincian per proyek</span>
        <button
          type="button"
          className="tombol-tautan-bahaya"
          onClick={() => {
            setAktif(false);
            setIsian([barisKosong(), barisKosong()]);
          }}
        >
          Batalkan pembagian
        </button>
      </div>
      <div className="kartu kartu-tabel">
        <div className="bungkus-tabel">
          <table className="tabel-polos min-w-[34rem]">
            <thead>
              <tr>
                <th>Proyek</th>
                <th className="w-36">Jumlah</th>
                <th>Keterangan</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {isian.map((r, i) => (
                <tr key={i}>
                  <td>
                    <select className="isian isian-kecil" aria-label={`Proyek rincian ${i + 1}`} value={r.proyekId} onChange={(e) => ubah(i, { proyekId: e.target.value })}>
                      <option value="">Tanpa proyek</option>
                      {daftarProyek.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      className="isian isian-kecil"
                      aria-label={`Jumlah rincian ${i + 1}`}
                      value={r.jumlah}
                      onChange={(e) => ubah(i, { jumlah: Number(e.target.value) })}
                    />
                  </td>
                  <td>
                    <input type="text" className="isian isian-kecil" aria-label={`Keterangan rincian ${i + 1}`} value={r.keterangan} onChange={(e) => ubah(i, { keterangan: e.target.value })} />
                  </td>
                  <td>
                    <button type="button" className="tombol-tautan-bahaya" onClick={() => setIsian((x) => x.filter((_, j) => j !== i))}>
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <button type="button" className="tombol-tautan" onClick={() => setIsian((x) => [...x, barisKosong()])}>
        + Tambah rincian
      </button>
      <p className="petunjuk">
        Total rincian {total.toLocaleString("id-ID")}, wajib sama dengan Jumlah. Isian Proyek / Event di atas dikosongkan bila memakai rincian.
      </p>
    </div>
  );
}
