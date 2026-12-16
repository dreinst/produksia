"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { StatusFormulir } from "@/lib/statusFormulir";
import { useTutupLaci } from "@/komponen/ui/Laci";
import { tampilkanToast } from "@/komponen/ui/Toast";
import Ikon from "@/komponen/ui/Ikon";

export type Opsi = { id: string; label: string };
export type OpsiAkunBarang = Record<"akunPendapatanId" | "akunPersediaanId" | "akunHppId" | "akunBebanId", Opsi[]>;

const LABEL_AKUN: [keyof OpsiAkunBarang, string][] = [
  ["akunPendapatanId", "Akun pendapatan khusus (kosong = pemetaan)"],
  ["akunPersediaanId", "Akun persediaan khusus (Barang)"],
  ["akunHppId", "Akun HPP khusus (Barang)"],
  ["akunBebanId", "Akun beban saat dibeli (Jasa)"],
];

/**
 * Isi laci "Tambah barang" di halaman Barang & Jasa. Mode "lengkap" (Superadmin, Pemilik, Admin) sesuai Figma 10:544;
 * mode "gudang" sesuai 10:630: jenis terkunci Barang, tanpa harga dan tanpa akun (server juga menolaknya).
 * Kode diberikan server (BRG-001, JSA-001). Formulir dikirim lewat onSubmit, bukan prop action, karena React mereset
 * formulir aksi setiap selesai, juga saat gagal; dengan cara ini isian tetap ada di samping pesan galatnya. Sesudah
 * tersimpan laci ditutup, toast "Barang tersimpan" tampil, dan tabel di belakangnya sudah diperbarui revalidasi.
 */
export default function FormulirTambahBarang({
  aksi,
  tutupHref,
  mode,
  opsiKelompok,
  opsiPerusahaan = [],
  perusahaanBawaan,
  opsiAkun,
  hargaJualTerkunci = false,
  minimumDiajukan = false,
}: {
  aksi: (sebelumnya: StatusFormulir, dataFormulir: FormData) => Promise<StatusFormulir>;
  tutupHref: string;
  mode: "lengkap" | "gudang";
  opsiKelompok: Opsi[];
  /** Pilihan pemilik, sudah termasuk pilihan "Bersama (khusus Jasa)". */
  opsiPerusahaan?: Opsi[];
  perusahaanBawaan?: string | null;
  opsiAkun?: OpsiAkunBarang;
  /** Harga jual dan harga minimum butuh hak katalog.kelola. */
  hargaJualTerkunci?: boolean;
  /** Harga minimum dari selain Pemilik menjadi pengajuan. */
  minimumDiajukan?: boolean;
}) {
  const router = useRouter();
  const tutupLaci = useTutupLaci();
  const id = useId();
  const [jenis, setJenis] = useState<"BARANG" | "JASA">("BARANG");
  const [galat, setGalat] = useState<string | null>(null);
  const [mengirim, mulai] = useTransition();
  const gudang = mode === "gudang";

  const isian = (nama: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> & { wajib?: boolean; petunjuk?: string }) => {
    const { wajib, petunjuk, ...lain } = props;
    return (
      <div className="bidang">
        <label className="label" htmlFor={`${id}-${nama}`}>
          <span>
            {label}
            {wajib && <span className="text-rose-500"> *</span>}
          </span>
        </label>
        <input id={`${id}-${nama}`} name={lain.disabled ? undefined : nama} required={wajib} className="isian h-10" {...lain} />
        {petunjuk && <span className="petunjuk">{petunjuk}</span>}
      </div>
    );
  };

  return (
    <form
      className="flex min-h-[calc(100dvh-7.75rem)] flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setGalat(null);
        mulai(async () => {
          const hasil = await aksi({ galat: null }, data);
          if (hasil.galat) {
            setGalat(hasil.galat);
            return;
          }
          tampilkanToast(jenis === "JASA" ? "Jasa tersimpan" : "Barang tersimpan");
          router.replace(tutupHref, { scroll: false });
        });
      }}
    >
      {/* fieldset sebagai display:contents supaya kaki laci (mt-auto) benar-benar turun ke dasar; disabled tetap berlaku */}
      <fieldset disabled={mengirim} className="contents">
        {galat && (
          <div role="alert" className="muncul rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {galat}
          </div>
        )}

        <div className="bidang">
          <span className="label">
            <span>
              Jenis{!gudang && <span className="text-rose-500"> *</span>}
            </span>
          </span>
          {gudang ? (
            <>
              <input type="hidden" name="jenis" value="BARANG" />
              <div className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-3 text-sm text-slate-700">
                <Ikon nama="lock" className="!text-[18px] text-slate-500" />
                Barang (terkunci)
              </div>
            </>
          ) : (
            <div role="radiogroup" aria-label="Jenis" className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
              {(["BARANG", "JASA"] as const).map((j) => (
                <label
                  key={j}
                  className={`flex h-9 cursor-pointer items-center justify-center rounded-md text-sm font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-navy-terang/40 ${jenis === j ? "bg-navy text-white shadow-sm" : "text-slate-700 hover:bg-white/70"}`}
                >
                  <input type="radio" name="jenis" value={j} checked={jenis === j} onChange={() => setJenis(j)} className="sr-only" />
                  {j === "BARANG" ? "Barang" : "Jasa"}
                </label>
              ))}
            </div>
          )}
        </div>

        {isian("nama", "Nama", { wajib: true, placeholder: "Contoh: Tiang Queue Line", maxLength: 200, autoComplete: "off" })}

        <div className="grid grid-cols-2 gap-3">
          <div className="bidang">
            <label className="label" htmlFor={`${id}-kelompokId`}>
              Kelompok
            </label>
            <select id={`${id}-kelompokId`} name="kelompokId" defaultValue="" className="isian h-10">
              <option value="">Pilih kelompok</option>
              {opsiKelompok.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          {isian("satuan", "Satuan", { wajib: true, defaultValue: "pcs", maxLength: 30 })}
        </div>

        {!gudang && (
          <>
            <div className="grid grid-cols-2 gap-3">
              {isian("hargaBeli", "Harga beli", { type: "number", min: 0, step: "0.01", defaultValue: "0", inputMode: "decimal" })}
              {isian("hargaJual", "Harga jual", { type: "number", min: 0, step: "0.01", defaultValue: "0", inputMode: "decimal", disabled: hargaJualTerkunci })}
            </div>
            {isian("hargaMinimum", "Harga minimum (batas nego)", {
              type: "number",
              min: 0,
              step: "0.01",
              defaultValue: "0",
              inputMode: "decimal",
              disabled: hargaJualTerkunci,
              petunjuk: `Isi 0 bila tanpa batas. Margin dihitung otomatis dari harga beli dan harga jual.${minimumDiajukan ? " Harga minimum dikirim sebagai pengajuan dan baru berlaku setelah Pemilik menyetujuinya." : ""}${hargaJualTerkunci ? " Harga jual dan harga minimum diisi pemegang hak Katalog Harga." : ""}`,
            })}
          </>
        )}

        <div className="grid grid-cols-2 gap-3">
          {isian("stokMinimum", "Stok minimum", { type: "number", min: 0, step: "0.01", defaultValue: "0", inputMode: "decimal" })}
          {isian("warna", "Warna", { placeholder: "Mis. hitam", maxLength: 60 })}
        </div>

        <div className="bidang">
          <label className="label" htmlFor={`${id}-deskripsi`}>
            Deskripsi
          </label>
          <textarea id={`${id}-deskripsi`} name="deskripsi" rows={3} maxLength={3000} placeholder={gudang ? "Keterangan singkat barang" : "Keterangan singkat barang atau jasa"} className="isian" />
        </div>

        {gudang ? (
          <p className="text-xs text-slate-500">Isian harga dan akun tidak tampil untuk peran Gudang.</p>
        ) : (
          <details className="group rounded-lg border border-slate-200 bg-slate-50/70">
            <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2.5 text-sm text-slate-700 [&::-webkit-details-marker]:hidden">
              Pengaturan akun (opsional)
              <span className="text-xs text-slate-500 group-open:hidden">Buka</span>
              <span className="hidden text-xs text-slate-500 group-open:inline">Tutup</span>
            </summary>
            <div className="flex flex-col gap-3 border-t border-slate-200 bg-white px-3 py-3">
              <div className="bidang">
                <label className="label" htmlFor={`${id}-perusahaanId`}>
                  Milik perusahaan
                </label>
                <select id={`${id}-perusahaanId`} name="perusahaanId" defaultValue={perusahaanBawaan ?? "utama"} className="isian h-10">
                  {opsiPerusahaan.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <span className="petunjuk">Barang stok selalu milik satu perusahaan. Jasa boleh dipakai bersama semua perusahaan.</span>
              </div>
              {LABEL_AKUN.map(([nama, label]) => (
                <div key={nama} className="bidang">
                  <label className="label" htmlFor={`${id}-${nama}`}>
                    {label}
                  </label>
                  <select id={`${id}-${nama}`} name={nama} defaultValue="" className="isian h-10">
                    <option value="">-</option>
                    {(opsiAkun?.[nama] ?? []).map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </details>
        )}
        {gudang && perusahaanBawaan && <input type="hidden" name="perusahaanId" value={perusahaanBawaan} />}

        <div className="sticky bottom-0 -mx-5 -mb-5 mt-auto flex gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:justify-end">
          <button type="button" className="tombol tombol-garis h-10 flex-1 sm:flex-none" onClick={() => (tutupLaci ? tutupLaci() : router.replace(tutupHref, { scroll: false }))}>
            Batal
          </button>
          <button type="submit" className="tombol tombol-utama h-10 flex-1 sm:flex-none">
            {mengirim ? "Menyimpan…" : "Simpan"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
