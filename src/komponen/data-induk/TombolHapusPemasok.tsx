"use client";

import { startTransition, useActionState, useRef } from "react";
import { useRouter } from "next/navigation";
import { titipPesanSukses, umumkanPesanSukses } from "@/komponen/PesanSuksesHalaman";
import type { StatusFormulir } from "@/lib/statusFormulir";

type Props = {
  aksi: (sebelumnya: StatusFormulir, dataFormulir: FormData) => Promise<StatusFormulir>;
  pemasok: { nama: string; kode: string; tanda: string; barangTercatat: number };
  /** Halaman tujuan sesudah terhapus, untuk tombol di halaman pemasok itu sendiri. */
  alihkanKe?: string;
};

/** Tombol hapus dengan dialog di dalam halaman yang menyebut nama dan jumlah barang yang ikut terhapus. */
export default function TombolHapusPemasok({ aksi, pemasok, alihkanKe }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [status, kirim, sedangProses] = useActionState(async (sebelumnya: StatusFormulir, data: FormData | null) => {
    if (!data) return { galat: null }; // dialog dibuka lagi: galat lama dibuang
    const alamat = umumkanPesanSukses(null);
    const hasil = await aksi(sebelumnya, data);
    if (hasil.ok && !hasil.galat) {
      dialog.current?.close();
      const pesan = `Pemasok ${pemasok.nama} dihapus.`;
      if (alihkanKe) {
        titipPesanSukses(pesan, alihkanKe);
        router.push(alihkanKe);
      } else umumkanPesanSukses(pesan, alamat);
    }
    return hasil;
  }, { galat: null });

  return (
    <>
      <button type="button" data-leo="hapus-pemasok" className="tombol tombol-bahaya max-md:min-h-11" aria-label={`Hapus ${pemasok.nama}`} onClick={() => { startTransition(() => kirim(null)); dialog.current?.showModal(); }}>Hapus</button>
      <dialog
        ref={dialog}
        aria-label={`Hapus ${pemasok.nama}`}
        className="m-auto w-[calc(100%-2rem)] max-w-md whitespace-normal rounded-xl border border-slate-200 bg-white p-0 text-left shadow-xl backdrop:bg-slate-900/40"
        onClick={(e) => { if (e.target === e.currentTarget && !sedangProses) e.currentTarget.close(); }}
        onCancel={(e) => { if (sedangProses) e.preventDefault(); }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            startTransition(() => kirim(data));
          }}
        >
          <input type="hidden" name="tanda" value={pemasok.tanda} />
          <input type="hidden" name="jumlahBarang" value={pemasok.barangTercatat} />
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-heading text-base font-bold break-words text-slate-900">Hapus {pemasok.nama}?</h2>
            <p className="text-xs text-slate-500">{pemasok.kode}</p>
          </div>
          <div className="space-y-3 px-5 py-4 text-sm text-slate-700">
            {status.galat && <div role="alert" className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">{status.galat}</div>}
            <p>{pemasok.barangTercatat > 0 ? <><b>{pemasok.barangTercatat} barang</b> yang tercatat dari pemasok ini ikut terhapus.</> : "Pemasok ini tidak punya barang tercatat."}</p>
            <p>Anggaran proyek dan RAB tidak berubah. Pemasok yang dihapus tidak bisa dikembalikan.</p>
          </div>
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:justify-end">
            <button type="button" disabled={sedangProses} autoFocus onClick={() => dialog.current?.close()} className="tombol tombol-garis min-h-11">Batal</button>
            <button type="submit" disabled={sedangProses} className="tombol tombol-bahaya min-h-11">{sedangProses ? "Menghapus…" : "Ya, hapus"}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
