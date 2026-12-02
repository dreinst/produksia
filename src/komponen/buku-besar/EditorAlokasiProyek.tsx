"use client";

import { useState } from "react";

type OpsiProyek = { id: string; label: string };
type Row = { proyekId: string; jumlah: number; keterangan: string };

const barisKosong = (): Row => ({ proyekId: "", jumlah: 0, keterangan: "" });

/** Baris proyek tujuan Alokasi Biaya Proyek; dikirim sebagai JSON di isian `baris`. */
export default function EditorAlokasiProyek({
  daftarProyek,
}: {
  daftarProyek: OpsiProyek[];
}) {
  const [isian, setIsian] = useState<Row[]>([barisKosong(), barisKosong()]);
  const ubah = (index: number, patch: Partial<Row>) =>
    setIsian((x) => x.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  const total = isian.reduce(
    (s, r) => s + (Number.isFinite(r.jumlah) ? r.jumlah : 0),
    0,
  );

  return (
    <div className="md:col-span-3 space-y-2">
      <input type="hidden" name="baris" value={JSON.stringify(isian)} />
      <div className="bungkus-tabel">
        <table className="tabel-polos min-w-[34rem]">
          <thead>
            <tr>
              <th>Proyek tujuan</th>
              <th className="w-40">Jumlah</th>
              <th>Keterangan</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {isian.map((r, i) => (
              <tr key={i}>
                <td>
                  <select
                    className="isian isian-kecil"
                    aria-label={`Proyek tujuan ${i + 1}`}
                    value={r.proyekId}
                    onChange={(e) => ubah(i, { proyekId: e.target.value })}
                  >
                    <option value="">-</option>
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
                    aria-label={`Jumlah proyek ${i + 1}`}
                    value={r.jumlah}
                    onChange={(e) =>
                      ubah(i, { jumlah: Number(e.target.value) })
                    }
                  />
                </td>
                <td>
                  <input
                    type="text"
                    className="isian isian-kecil"
                    aria-label={`Keterangan proyek ${i + 1}`}
                    value={r.keterangan}
                    onChange={(e) => ubah(i, { keterangan: e.target.value })}
                  />
                </td>
                <td>
                  <button
                    type="button"
                    className="tombol-tautan-bahaya"
                    onClick={() => setIsian((x) => x.filter((_, j) => j !== i))}
                  >
                    Hapus
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          className="tombol-tautan"
          onClick={() => setIsian((x) => [...x, barisKosong()])}
        >
          + Tambah proyek
        </button>
        <span className="text-sm font-medium">
          Total dialokasikan: {total.toLocaleString("id-ID")}
        </span>
      </div>
    </div>
  );
}
