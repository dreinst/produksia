"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type KeyboardEvent as KeyboardEventReact, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Ikon from "@/komponen/ui/Ikon";

const BISA_DIFOKUS = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function elemenFokus(wadah: HTMLElement): HTMLElement[] {
  return [...wadah.querySelectorAll<HTMLElement>(BISA_DIFOKUS)].filter((el) => el.getClientRects().length > 0 && !el.closest("[inert]"));
}

function putarFokus(e: KeyboardEventReact<HTMLElement>, wadah: HTMLElement | null) {
  if (e.key !== "Tab" || !wadah) return;
  if (!(e.target instanceof Node) || !wadah.contains(e.target)) return;
  const bisa = elemenFokus(wadah);
  if (bisa.length === 0) {
    e.preventDefault();
    return;
  }
  const awal = bisa[0];
  const akhir = bisa[bisa.length - 1];
  const aktif = document.activeElement;
  const diLuar = !bisa.includes(aktif as HTMLElement);
  if (e.shiftKey && (aktif === awal || diLuar)) {
    e.preventDefault();
    akhir.focus();
  } else if (!e.shiftKey && (aktif === akhir || diLuar)) {
    e.preventDefault();
    awal.focus();
  }
}

function adaIsianBerubah(panel: HTMLElement, disentuh: Set<Element>): boolean {
  for (const el of disentuh) {
    if (!el.isConnected || !panel.contains(el)) continue;
    if (el instanceof HTMLInputElement) {
      if (el.disabled || ["hidden", "submit", "button", "reset", "image"].includes(el.type)) continue;
      if (el.type === "checkbox" || el.type === "radio" ? el.checked !== el.defaultChecked : el.value !== el.defaultValue) return true;
    } else if (el instanceof HTMLTextAreaElement) {
      if (!el.disabled && el.value !== el.defaultValue) return true;
    } else if (el instanceof HTMLSelectElement) {
      if (el.disabled) continue;
      const opsi = [...el.options];
      const bawaan = opsi.some((o) => o.defaultSelected) ? opsi.map((o) => o.defaultSelected) : opsi.map((_, i) => i === 0 && !el.multiple);
      if (opsi.some((o, i) => o.selected !== bawaan[i])) return true;
    }
  }
  return false;
}

const KonteksTutupLaci = createContext<(() => void) | null>(null);
export function useTutupLaci(): (() => void) | null {
  return useContext(KonteksTutupLaci);
}

export default function Laci({
  judul,
  subjudul,
  tutupHref,
  children,
  lebar = "md",
}: {
  judul: string;
  subjudul?: string;
  tutupHref: string;
  children: ReactNode;
  lebar?: "sm" | "md" | "lg";
}) {
  const router = useRouter();
  const idJudul = useId();
  const idTanya = useId();
  const akar = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const kepala = useRef<HTMLHeadingElement>(null);
  const tanya = useRef<HTMLDivElement>(null);
  const disentuh = useRef(new Set<Element>());
  const kembaliKeJudul = useRef(false);
  const [diPortal, setDiPortal] = useState(false);
  const [tanyaTutup, setTanyaTutup] = useState(false);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setDiPortal(true), []);

  useEffect(() => {
    if (!diPortal) return;
    const lama = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const dibuatInert = [...document.body.children].filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el !== akar.current && !el.inert && el.tagName !== "SCRIPT" && el.tagName !== "NEXT-ROUTE-ANNOUNCER",
    );
    for (const el of dibuatInert) el.inert = true;
    return () => {
      document.body.style.overflow = lama;
      for (const el of dibuatInert) el.inert = false;
    };
  }, [diPortal]);

  useEffect(() => {
    if (!diPortal) return;
    disentuh.current.clear();
    kepala.current?.focus();
  }, [diPortal, judul]);

  const tutup = useCallback(() => router.push(tutupHref, { scroll: false }), [router, tutupHref]);

  const mintaTutup = useCallback(() => {
    if (panel.current && adaIsianBerubah(panel.current, disentuh.current)) setTanyaTutup(true);
    else tutup();
  }, [tutup]);

  const batalTutup = useCallback(() => {
    kembaliKeJudul.current = true;
    setTanyaTutup(false);
  }, []);

  useEffect(() => {
    const tekan = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const modalLain = [...document.querySelectorAll('[aria-modal="true"]')].some((el) => el !== panel.current);
      if (modalLain) return;
      e.preventDefault();
      if (tanyaTutup) batalTutup();
      else mintaTutup();
    };
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, [mintaTutup, batalTutup, tanyaTutup]);

  useEffect(() => {
    if (tanyaTutup) tanya.current?.querySelector<HTMLButtonElement>("button")?.focus();
    else if (kembaliKeJudul.current) {
      kembaliKeJudul.current = false;
      kepala.current?.focus();
    }
  }, [tanyaTutup]);

  const catatSentuh = (e: { target: EventTarget }) => {
    if (e.target instanceof Element) disentuh.current.add(e.target);
  };

  const laci = (
    <div ref={akar} className="fixed inset-0 z-50 flex justify-end bg-slate-900/40" onClick={() => (tanyaTutup ? batalTutup() : mintaTutup())}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idJudul}
        className={`muncul h-full w-full ${lebar === "lg" ? "sm:max-w-3xl" : lebar === "sm" ? "sm:max-w-[30rem]" : "sm:max-w-2xl"} overflow-y-auto bg-white shadow-xl`}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => putarFokus(e, tanyaTutup ? tanya.current : panel.current)}
        onInputCapture={catatSentuh}
        onChangeCapture={catatSentuh}
      >
        <div inert={tanyaTutup} className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-100 bg-white px-5 py-4">
          <div>
            <h2 id={idJudul} ref={kepala} tabIndex={-1} className="font-heading text-lg font-bold text-slate-900 outline-none">
              {judul}
            </h2>
            {subjudul && <p className="mt-0.5 text-xs text-slate-500">{subjudul}</p>}
          </div>
          <Link
            href={tutupHref}
            scroll={false}
            className="tombol tombol-garis tombol-kecil !px-2"
            aria-label="Tutup"
            onClick={(e) => {
              if (panel.current && adaIsianBerubah(panel.current, disentuh.current)) {
                e.preventDefault();
                setTanyaTutup(true);
              }
            }}
          >
            <Ikon nama="close" className="!text-[20px]" />
          </Link>
        </div>
        <div inert={tanyaTutup} className="space-y-5 px-5 py-5">
          <KonteksTutupLaci.Provider value={mintaTutup}>{children}</KonteksTutupLaci.Provider>
        </div>
        {tanyaTutup && (
          <div className="sticky bottom-0 z-20 border-t border-amber-200 bg-amber-50 px-5 py-4 shadow-lg">
            <div ref={tanya} role="alertdialog" aria-labelledby={idTanya} className="space-y-3">
              <p id={idTanya} className="text-sm font-semibold text-amber-900">
                Ada isian yang belum disimpan. Tutup laci dan buang perubahannya?
              </p>
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button type="button" className="tombol tombol-garis min-h-11" onClick={batalTutup}>
                  Lanjut mengisi
                </button>
                <button
                  type="button"
                  className="tombol tombol-bahaya min-h-11"
                  onClick={() => {
                    setTanyaTutup(false);
                    tutup();
                  }}
                >
                  Buang perubahan
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
  return diPortal ? createPortal(laci, document.body) : laci;
}
