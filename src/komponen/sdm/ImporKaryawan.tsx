"use client";

import { useActionState, useRef, startTransition } from "react";
import { imporKaryawanFormulir, type StatusImporKaryawan } from "@/lib/aksi/imporKaryawan";

/**
 * Formulir impor karyawan: pilih berkas, Pratinjau (galat per baris), lalu Simpan. Dikirim lewat onSubmit, bukan atribut
 * action, supaya React tidak mengosongkan pilihan berkas sesudah pratinjau; tombol Simpan mengirim ulang berkas yang sama.
 */
export default function ImporKaryawan() {
  const [status, kirim, sedang] = useActionState<StatusImporKaryawan, FormData>(imporKaryawanFormulir, {});
  const formRef = useRef<HTMLFormElement>(null);
  const baris = status.baris ?? [];
  const bergalat = baris.filter((b) => b.galat.length).length;
  const bolehSimpan = baris.length > 0 && bergalat === 0 && !status.tersimpan && !status.galat;

  return (
    <form
      ref={formRef}
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const tombol = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        fd.set("langkah", tombol?.value ?? "pratinjau");
        if (fd.get("langkah") === "simpan" && !window.confirm(`Simpan ${baris.length} karyawan dari berkas ini?`)) return;
        startTransition(() => kirim(fd));
      }}
      aria-busy={sedang}
    >
      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="bidang flex-1">
          <label className="label" htmlFor="berkas-impor">
            Berkas CSV atau XLSX
          </label>
          <input id="berkas-impor" name="berkas" type="file" required accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="isian" disabled={sedang} />
        </div>
        <div className="flex gap-2">
          <button type="submit" value="pratinjau" className="tombol tombol-garis min-h-11 md:min-h-0" disabled={sedang}>
            {sedang ? "Memeriksa…" : "Pratinjau"}
          </button>
          <button type="submit" value="simpan" className="tombol tombol-utama min-h-11 md:min-h-0" disabled={sedang || !bolehSimpan}>
            Simpan
          </button>
        </div>
      </div>

      {status.galat && (
        <div role="alert" className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {status.galat}
        </div>
      )}
      {status.peringatan && (
        <div role="status" className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {status.peringatan}
        </div>
      )}
      {status.tersimpan && (
        <div role="status" className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Tersimpan: {status.tersimpan.baru} karyawan baru, {status.tersimpan.ubah} diperbarui.{status.tersimpan.gajiDiajukan ? ` ${status.tersimpan.gajiDiajukan} gaji awal menunggu persetujuan Owner di Komponen Gaji.` : ""}
        </div>
      )}

      {baris.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-slate-600">
            {status.namaBerkas}: {baris.length} baris, {baris.filter((b) => b.aksi === "BARU").length} baru, {baris.filter((b) => b.aksi === "UBAH").length} diperbarui,{" "}
            <span className={bergalat ? "font-semibold text-rose-700" : "text-emerald-700"}>{bergalat} bergalat</span>.
          </p>
          {/* HP: satu kartu per baris supaya galat terbaca tanpa geser ke samping */}
          <ul className="md:hidden space-y-2">
            {baris.map((b) => (
              <li key={b.nomor} className={`rounded border px-3 py-2 text-sm ${b.galat.length ? "border-rose-200 bg-rose-50" : "border-slate-200"}`}>
                <div className="flex justify-between gap-2">
                  <span className="font-medium text-slate-900">
                    Baris {b.nomor} · <span className="mono">{b.kode || "-"}</span>
                  </span>
                  <span className="text-slate-500">{b.aksi === "BARU" ? "Baru" : "Diperbarui"}</span>
                </div>
                <div className="text-slate-700">{b.nama || "-"}</div>
                <div className={b.galat.length ? "text-rose-700" : "text-emerald-700"}>{b.galat.length ? b.galat.join("; ") : "Siap"}</div>
              </li>
            ))}
          </ul>
          <div className="bungkus-tabel hidden md:block">
            <table className="tabel min-w-[36rem]">
              <thead>
                <tr>
                  <th className="text-right">Baris</th>
                  <th>Kode</th>
                  <th>Nama</th>
                  <th>Tindakan</th>
                  <th>Galat</th>
                </tr>
              </thead>
              <tbody>
                {baris.map((b) => (
                  <tr key={b.nomor} className={b.galat.length ? "bg-rose-50" : undefined}>
                    <td className="text-right angka">{b.nomor}</td>
                    <td className="mono whitespace-nowrap">{b.kode || "-"}</td>
                    <td>{b.nama || "-"}</td>
                    <td>{b.aksi === "BARU" ? "Baru" : "Diperbarui"}</td>
                    <td className={b.galat.length ? "text-rose-700" : "text-emerald-700"}>{b.galat.length ? b.galat.join("; ") : "Siap"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </form>
  );
}
