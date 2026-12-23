"use client";

import { useState } from "react";
import FormulirAksi from "@/komponen/FormulirAksi";
import {
  ajukanRancanganFormulir, batalkanPenerapanFormulir, kembalikanRancanganFormulir, revisiRancanganFormulir, setujuiRancanganFormulir, tarikRancanganFormulir, terapkanRancanganFormulir,
} from "@/lib/aksi/acuanEvent";
import { PANJANG_CATATAN_KEMBALI } from "@/lib/acuanEvent";

/*
 * Status dan tombol persetujuan satu rancangan acuan event. Hak sebenarnya diperiksa di src/lib/aksi/acuanEvent.ts.
 * `terap` hanya dikirim server ke pemegang grade-event.kelola, karena memuat total anggaran proyek dan grade.
 */

export type ProyekTujuan = { id: string; kode: string; nama: string; baris: number; total: number; nilaiKontrak: number | null };
export type Persetujuan = {
  status: "DRAFT" | "MENUNGGU" | "DISETUJUI" | "DITOLAK";
  /** "Nama, 23 Des 2026 14.05"; null = belum pernah */
  diajukan: string | null;
  disetujui: string | null;
  dikembalikan: string | null;
  catatan: string | null;
  diterapkan: string | null;
  terap: { perusahaan: string; proyek: ProyekTujuan[]; grade: string | null; bisaDibatalkan: boolean; jumlahBaris: number } | null;
};

const rp = (n: number) => `Rp ${n.toLocaleString("id-ID", { maximumFractionDigits: 2 })}`;

function Terapkan({ id, versi, terap, terpilih, grandTotal }: { id: string; versi: number; terap: NonNullable<Persetujuan["terap"]>; terpilih: number; grandTotal?: number }) {
  const [pilihan, setPilihan] = useState("");
  const tujuan = terap.proyek.find((p) => p.id === pilihan);
  if (terap.proyek.length === 0) return <p className="redup">Belum ada proyek {terap.perusahaan} yang berjalan atau ditunda, jadi rancangan ini belum bisa diterapkan.</p>;
  return (
    <FormulirAksi
      aksi={terapkanRancanganFormulir.bind(null, id, versi)}
      pesanKonfirmasi={tujuan ? `Tambahkan ${terpilih} baris ke anggaran ${tujuan.kode} (${terap.perusahaan})?${tujuan.baris ? ` Proyek ini sudah punya ${tujuan.baris} baris senilai ${rp(tujuan.total)}.` : ""}` : undefined}
      className="space-y-4"
    >
      <div className="bidang max-w-xl">
        <label className="label" htmlFor="proyekId">Proyek {terap.perusahaan} *</label>
        <select id="proyekId" name="proyekId" required value={pilihan} onChange={(e) => setPilihan(e.target.value)} className="isian min-h-11">
          <option value="">Pilih proyek</option>
          {terap.proyek.map((p) => <option key={p.id} value={p.id}>{p.kode} {p.nama}</option>)}
        </select>
      </div>
      {tujuan && (
        <dl className="grid max-w-xl grid-cols-1 gap-3 text-sm sm:grid-cols-3" data-panel="isi-proyek">
          <div className="ubin"><dt className="text-xs font-semibold text-slate-500">Perusahaan</dt><dd className="font-semibold text-slate-900">{terap.perusahaan}</dd></div>
          <div className="ubin"><dt className="text-xs font-semibold text-slate-500">Baris anggaran sekarang</dt><dd className="font-semibold text-slate-900 angka">{tujuan.baris}</dd></div>
          <div className="ubin"><dt className="text-xs font-semibold text-slate-500">Total anggaran sekarang</dt><dd className="font-semibold text-slate-900 angka">{rp(tujuan.total)}</dd></div>
        </dl>
      )}
      {tujuan && tujuan.baris > 0 && <p role="note" className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Proyek ini sudah punya anggaran. Baris lama tidak diubah, jadi totalnya bertambah.</p>}
      {tujuan && grandTotal !== undefined && (
        <p role="note" className="text-sm text-slate-700" data-panel="nilai-kontrak">
          Yang masuk anggaran hanya biaya tiap barang, tanpa Management Fee dan PPN. Nilai kontrak tidak diubah: di proyek ini {tujuan.nilaiKontrak === null ? "belum diisi" : rp(tujuan.nilaiKontrak)}, sedangkan Grand Total rancangan {rp(grandTotal)}.
        </p>
      )}
      {terap.grade && <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="pasangGrade" defaultChecked className="h-5 w-5" />Tetapkan juga grade {terap.grade} untuk proyek ini</label>}
      <button type="submit" className="tombol tombol-utama min-h-11 w-full sm:w-auto sm:self-start">Terapkan ke anggaran</button>
    </FormulirAksi>
  );
}

export default function PanelPersetujuan({ id, versi, data, berubah, terpilih, pemeriksa, total, grandTotal, sebutan = "kebutuhan" }: { id: string; versi: number; data: Persetujuan; berubah: boolean; terpilih: number; pemeriksa: boolean; total: number | null; /** Hanya untuk rancangan berbentuk tabel. */ grandTotal?: number; sebutan?: string }) {
  const { status, diterapkan, terap } = data;
  const lama = !!diterapkan && status !== "DISETUJUI";
  const [judul, teks] = diterapkan
    ? ["Sudah diterapkan ke anggaran", lama ? "Rancangan ini diterapkan sebelum ada persetujuan, jadi isinya terkunci." : `Disetujui ${data.disetujui}. Diterapkan ${diterapkan}.`]
    : status === "DISETUJUI"
      ? ["Disetujui", `Disetujui ${data.disetujui}. Harga dan isinya terkunci.`]
      : status === "MENUNGGU"
        ? ["Menunggu persetujuan Pemilik", pemeriksa ? `Diajukan ${data.diajukan}. Periksa ${sebutan} dan harganya, lalu setujui atau kembalikan.` : `Diajukan ${data.diajukan}. Selama diperiksa, isinya tidak bisa diubah.`]
        : status === "DITOLAK"
          ? ["Dikembalikan Pemilik", `Dikembalikan ${data.dikembalikan}. Betulkan sesuai catatan, lalu ajukan lagi.`]
          : ["Draf", pemeriksa ? "Pilih grade dan periksa harganya, lalu setujui." : "Kalau sudah lengkap, ajukan ke owner untuk disetujui."];
  const bisaAjukan = !diterapkan && !pemeriksa && (status === "DRAFT" || status === "DITOLAK");
  const bisaSetujui = !diterapkan && pemeriksa && status !== "DISETUJUI";

  return (
    <section className="kartu space-y-4" aria-labelledby="judul-persetujuan" data-panel="persetujuan" data-status={diterapkan ? "DITERAPKAN" : status}>
      <div>
        <h2 id="judul-persetujuan" className="judul-kartu">{judul}</h2>
        <p className="subjudul-kartu">{teks}</p>
      </div>
      {status === "DITOLAK" && data.catatan && <p role="note" className="whitespace-pre-line break-words rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{data.catatan}</p>}

      {berubah && (bisaAjukan || bisaSetujui) ? <p className="redup">Simpan perubahan dulu, sesudah itu rancangan bisa {pemeriksa ? "disetujui" : "diajukan"}.</p> : (
        <>
          {bisaAjukan && (
            <FormulirAksi aksi={ajukanRancanganFormulir.bind(null, id, versi)} pesanKonfirmasi={`Ajukan ${terpilih} ${sebutan} ke owner? Selama diperiksa, rancangan tidak bisa diubah.`}>
              <button type="submit" className="tombol tombol-utama min-h-11 w-full sm:w-auto sm:self-start">{status === "DITOLAK" ? "Ajukan lagi ke owner" : "Ajukan ke owner"}</button>
            </FormulirAksi>
          )}
          {bisaSetujui && (total === null ? <p className="redup">Pilih grade di bawah lalu simpan. Tombol setujui muncul sesudah itu.</p> : (
            <FormulirAksi aksi={setujuiRancanganFormulir.bind(null, id, versi, total)} pesanKonfirmasi={`Setujui dengan total harga jual ${rp(total)}${grandTotal === undefined ? "" : `, Grand Total ${rp(grandTotal)}`}? Harga ini dikunci dan terlihat oleh Admin.`}>
              <button type="submit" className="tombol tombol-utama min-h-11 w-full sm:w-auto sm:self-start">Setujui, {rp(grandTotal ?? total)}</button>
            </FormulirAksi>
          ))}
        </>
      )}

      {!diterapkan && status === "MENUNGGU" && !pemeriksa && (
        <FormulirAksi aksi={tarikRancanganFormulir.bind(null, id, versi)} pesanKonfirmasi="Tarik kembali pengajuan ini supaya bisa diubah lagi?">
          <button type="submit" className="tombol tombol-garis min-h-11 w-full sm:w-auto sm:self-start">Tarik kembali</button>
        </FormulirAksi>
      )}
      {!diterapkan && status === "MENUNGGU" && pemeriksa && !berubah && (
        <FormulirAksi aksi={kembalikanRancanganFormulir.bind(null, id, versi)} className="space-y-3 border-t border-slate-200 pt-4">
          <div className="bidang max-w-xl">
            <label className="label" htmlFor="catatan-kembali">Catatan untuk penyusun *</label>
            <textarea id="catatan-kembali" name="catatan" rows={2} required maxLength={PANJANG_CATATAN_KEMBALI} className="isian" placeholder="Misalnya: tambah genset cadangan" />
            <p className="petunjuk">Catatan ini dibaca Admin dan masuk log, jadi jangan tulis NET atau margin.</p>
          </div>
          <button type="submit" className="tombol tombol-garis min-h-11 w-full sm:w-auto sm:self-start">Kembalikan</button>
        </FormulirAksi>
      )}

      {!diterapkan && status === "DISETUJUI" && terap && (
        <>
          <div className="space-y-3 border-t border-slate-200 pt-4" data-panel="terapkan">
            <h3 className="text-sm font-semibold text-slate-900">Terapkan ke anggaran proyek</h3>
            <Terapkan id={id} versi={versi} terap={terap} terpilih={terpilih} grandTotal={grandTotal} />
          </div>
          <FormulirAksi aksi={revisiRancanganFormulir.bind(null, id, versi)} pesanKonfirmasi="Buka untuk revisi? Persetujuan ini gugur dan rancangan harus disetujui lagi. Riwayatnya tetap tersimpan." className="border-t border-slate-200 pt-4">
            <button type="submit" className="tombol tombol-garis min-h-11 w-full sm:w-auto sm:self-start">Buka untuk revisi</button>
          </FormulirAksi>
        </>
      )}
      {diterapkan && terap?.bisaDibatalkan && (
        <FormulirAksi aksi={batalkanPenerapanFormulir.bind(null, id, versi)} pesanKonfirmasi={`Batalkan penerapan? ${terap.jumlahBaris} baris dari rancangan ini dihapus dari anggaran proyek.`}>
          <button type="submit" className="tombol tombol-garis min-h-11 w-full sm:w-auto sm:self-start">Batalkan penerapan</button>
          <p className="petunjuk mt-2">Hanya bisa selama barisnya belum diubah. Sesudah batal, rancangan kembali berstatus disetujui.</p>
        </FormulirAksi>
      )}
    </section>
  );
}
