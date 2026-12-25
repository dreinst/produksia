"use client";

import { SARAN_VERSI_BARU, galatVersiLama } from "@/lib/galatVersi";
import Link from "next/link";
import { useEffect, useOptimistic, useRef, useState, useTransition, type KeyboardEvent as KeyboardEventReact, type ReactElement } from "react";
import { createPortal } from "react-dom";
import type { StatusFormulir } from "@/lib/statusFormulir";
import Ikon from "@/komponen/ui/Ikon";

export type NadaKanban = "blue" | "emerald" | "rose" | "amber" | "slate";
export type KolomKanban = { id: string; judul: string; ringkasan?: string; nada?: NadaKanban; lebihBanyak?: { jumlah: number; href: string } };
export type KartuKanban = {
  id: string;
  kolomId: string;
  judul: string;
  subjudul?: string;
  baris?: string[];
  href?: string;
  lencana?: { teks: string; nada: NadaKanban }[];
  titik?: string;
};
export type DialogAlasanKanban = { judul: string; label: string; wajib: boolean };

const GARIS_NADA: Record<NadaKanban, string> = {
  blue: "bg-blue-500",
  emerald: "bg-emerald-500",
  rose: "bg-rose-500",
  amber: "bg-amber-500",
  slate: "bg-slate-400",
};

type Permintaan = { kartuId: string; kolomId: string };
type MintaFokus = { kartuId: string };

export default function Kanban({
  kolom,
  kartu,
  bolehPindah,
  pindah,
  dialogAlasan,
  kosong = "Belum ada kartu",
  tampilkanJumlah = false,
}: {
  kolom: KolomKanban[];
  kartu: KartuKanban[];
  bolehPindah: boolean;
  pindah: (kartuId: string, kolomId: string, alasan: string) => Promise<StatusFormulir>;
  dialogAlasan?: Record<string, DialogAlasanKanban>;
  kosong?: string;
  tampilkanJumlah?: boolean;
}): ReactElement {
  const [tampil, pindahOptimis] = useOptimistic(kartu, (daftar: KartuKanban[], p: Permintaan) => daftar.map((k) => (k.id === p.kartuId ? { ...k, kolomId: p.kolomId } : k)));
  const [sedang, mulai] = useTransition();
  const [pesan, setPesan] = useState<{ galat: boolean; teks: string } | null>(null);
  const [dialog, setDialog] = useState<Permintaan | null>(null);
  const [sorot, setSorot] = useState<string | null>(null);
  const [fokus, setFokus] = useState<MintaFokus | null>(null);
  const pilihan = useRef(new Map<string, HTMLSelectElement>());
  const terpenuhi = useRef<MintaFokus | null>(null);

  useEffect(() => {
    if (!fokus || dialog || terpenuhi.current === fokus) return;
    const aktif = document.activeElement;
    if (!aktif || aktif === document.body) pilihan.current.get(fokus.kartuId)?.focus();
    if (!sedang) terpenuhi.current = fokus;
  }, [fokus, tampil, sedang, dialog]);

  const judulKolom = (id: string) => kolom.find((k) => k.id === id)?.judul ?? id;

  function jalankan(p: Permintaan, alasan: string) {
    setPesan(null);
    mulai(async () => {
      pindahOptimis(p);
      try {
        const hasil = await pindah(p.kartuId, p.kolomId, alasan);
        setPesan(hasil.galat ? { galat: true, teks: hasil.galat } : { galat: false, teks: `Dipindah ke ${judulKolom(p.kolomId)}` });
      } catch (galat) {
        setPesan({ galat: true, teks: galatVersiLama(galat) ? SARAN_VERSI_BARU : "Kartu gagal dipindah. Coba lagi." });
      }
    });
  }

  function minta(kartuId: string, kolomId: string, dariPilihan = false) {
    if (!bolehPindah) return;
    setFokus(dariPilihan ? { kartuId } : null);
    const k = tampil.find((x) => x.id === kartuId);
    if (!k || k.kolomId === kolomId || !kolom.some((x) => x.id === kolomId)) return;
    if (dialogAlasan?.[kolomId]) {
      setDialog({ kartuId, kolomId });
      return;
    }
    jalankan({ kartuId, kolomId }, "");
  }

  return (
    <div className="space-y-3">
      {pesan?.galat && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {pesan.teks}
        </p>
      )}
      <div role="status" aria-live="polite" className={pesan && !pesan.galat ? "rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700" : "sr-only"}>
        {pesan && !pesan.galat ? pesan.teks : ""}
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2">
        {kolom.map((kol) => {
          const isi = tampil.filter((k) => k.kolomId === kol.id);
          return (
            <section
              key={kol.id}
              aria-label={kol.judul}
              className={`w-72 shrink-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3 ${sorot === kol.id ? "ring-2 ring-blue-300" : ""}`}
              onDragOver={(e) => {
                if (!bolehPindah) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (sorot !== kol.id) setSorot(kol.id);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSorot(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setSorot(null);
                const id = e.dataTransfer.getData("text/plain");
                if (id) minta(id, kol.id);
              }}
            >
              <header className="mb-3 space-y-0.5">
                <div className="flex items-center gap-2">
                  {kol.nada && <span className={`w-2 h-2 rounded-full shrink-0 ${GARIS_NADA[kol.nada]}`} aria-hidden="true" />}
                  <h3 className="font-heading text-sm font-bold text-slate-900 truncate">{kol.judul}</h3>
                  {tampilkanJumlah && <span className="ml-auto text-xs text-slate-500 angka">{isi.length + (kol.lebihBanyak?.jumlah ?? 0)}</span>}
                </div>
                {kol.ringkasan && <p className="text-xs text-slate-500">{kol.ringkasan}</p>}
              </header>

              <ul className="space-y-2">
                {isi.length === 0 && <li className="rounded-lg border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-400">{kosong}</li>}
                {isi.map((k) => (
                  <li
                    key={k.id}
                    draggable={bolehPindah}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", k.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm space-y-1.5"
                  >
                    <div className="flex items-start gap-1.5">
                      {bolehPindah && <Ikon nama="drag_indicator" className="!text-[18px] text-slate-300 cursor-grab shrink-0" />}
                      <div className="min-w-0 flex-1">
                        {k.href ? (
                          <Link href={k.href} className="block text-sm font-semibold text-slate-900 hover:text-blue-700 hover:underline break-words">
                            {k.judul}
                          </Link>
                        ) : (
                          <p className="text-sm font-semibold text-slate-900 break-words">{k.judul}</p>
                        )}
                        {k.subjudul && (
                          <p className="flex items-center gap-1.5 text-xs text-slate-500">
                            {k.titik && <span className={`w-2 h-2 rounded-full shrink-0 ${k.titik}`} aria-hidden="true" />}
                            <span className="truncate">{k.subjudul}</span>
                          </p>
                        )}
                      </div>
                    </div>
                    {k.baris?.map((b, i) => (
                      <p key={i} className="text-xs text-slate-600 break-words">
                        {b}
                      </p>
                    ))}
                    {k.lencana && k.lencana.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {k.lencana.map((l, i) => (
                          <span key={i} className={`lencana lencana-${l.nada}`}>
                            {l.teks}
                          </span>
                        ))}
                      </div>
                    )}
                    {bolehPindah && (
                      <PindahKartu
                        tujuan={kolom.filter((x) => x.id !== k.kolomId)}
                        daftarkan={(el) => {
                          if (el) pilihan.current.set(k.id, el);
                          else pilihan.current.delete(k.id);
                        }}
                        onPindah={(kolomId) => minta(k.id, kolomId, true)}
                      />
                    )}
                  </li>
                ))}
              </ul>

              {kol.lebihBanyak && kol.lebihBanyak.jumlah > 0 && (
                <Link href={kol.lebihBanyak.href} className="tombol-tautan mt-3 inline-block">
                  {`${kol.lebihBanyak.jumlah} lainnya`}
                </Link>
              )}
            </section>
          );
        })}
      </div>

      {dialog && dialogAlasan?.[dialog.kolomId] && (
        <DialogAlasan
          isi={dialogAlasan[dialog.kolomId]}
          onBatal={() => {
            setFokus({ kartuId: dialog.kartuId });
            setDialog(null);
          }}
          onKonfirmasi={(alasan) => {
            const p = dialog;
            setFokus({ kartuId: p.kartuId });
            setDialog(null);
            jalankan(p, alasan);
          }}
        />
      )}
    </div>
  );
}

function PindahKartu({ tujuan, daftarkan, onPindah }: { tujuan: KolomKanban[]; daftarkan: (el: HTMLSelectElement | null) => void; onPindah: (kolomId: string) => void }) {
  const [pilih, setPilih] = useState("");
  const nilai = tujuan.some((x) => x.id === pilih) ? pilih : "";
  return (
    <div className="flex items-center gap-1.5">
      <select ref={daftarkan} aria-label="Pindah ke tahap" value={nilai} onChange={(e) => setPilih(e.target.value)} className="isian isian-kecil min-w-0 flex-1">
        <option value="">Pindah ke…</option>
        {tujuan.map((x) => (
          <option key={x.id} value={x.id}>
            {x.judul}
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={!nilai}
        onClick={() => {
          setPilih("");
          onPindah(nilai);
        }}
        className="tombol tombol-garis tombol-kecil shrink-0"
      >
        Pindah
      </button>
    </div>
  );
}

function DialogAlasan({ isi, onBatal, onKonfirmasi }: { isi: DialogAlasanKanban; onBatal: () => void; onKonfirmasi: (alasan: string) => void }) {
  const [alasan, setAlasan] = useState("");
  const kotak = useRef<HTMLTextAreaElement>(null);
  const bingkai = useRef<HTMLDivElement>(null);
  const batal = useRef(onBatal);
  const kosong = isi.wajib && alasan.trim() === "";

  useEffect(() => {
    batal.current = onBatal;
  });

  useEffect(() => {
    kotak.current?.focus();
    const tutup = (e: KeyboardEvent) => {
      if (e.key === "Escape") batal.current();
    };
    window.addEventListener("keydown", tutup);
    return () => window.removeEventListener("keydown", tutup);
  }, []);

  function jebakFokus(e: KeyboardEventReact<HTMLDivElement>) {
    if (e.key !== "Tab" || !bingkai.current) return;
    const bisa = [...bingkai.current.querySelectorAll<HTMLElement>("textarea, button:not([disabled])")];
    if (bisa.length === 0) return;
    const awal = bisa[0];
    const akhir = bisa[bisa.length - 1];
    if (e.shiftKey && document.activeElement === awal) {
      e.preventDefault();
      akhir.focus();
    } else if (!e.shiftKey && document.activeElement === akhir) {
      e.preventDefault();
      awal.focus();
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-900/40" onClick={onBatal}>
      <div
        ref={bingkai}
        role="dialog"
        aria-modal="true"
        aria-labelledby="judul-alasan-kanban"
        className="muncul w-full max-w-lg rounded-xl bg-white shadow-xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={jebakFokus}
      >
        <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-100">
          <Ikon nama="edit_note" className="!text-[22px] text-blue-600" />
          <h2 id="judul-alasan-kanban" className="font-heading text-base font-bold text-slate-900">
            {isi.judul}
          </h2>
        </div>
        <div className="px-5 py-4 bidang">
          <label className="label" htmlFor="alasan-kanban">
            {isi.wajib ? `${isi.label} *` : isi.label}
          </label>
          <textarea id="alasan-kanban" ref={kotak} rows={3} value={alasan} onChange={(e) => setAlasan(e.target.value)} className="isian h-auto py-2" />
        </div>
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 px-5 py-4 border-t border-slate-100">
          <button type="button" onClick={onBatal} className="tombol tombol-garis">
            Batal
          </button>
          <button type="button" disabled={kosong} onClick={() => onKonfirmasi(alasan.trim())} className="tombol tombol-utama">
            Konfirmasi
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
