"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import type { StatusFormulir } from "@/lib/statusFormulir";
import { SARAN_VERSI_BARU, galatVersiLama } from "@/lib/galatVersi";
import type { Verifikasi } from "@/lib/verifikasi";
import DialogVerifikasi, { type RingkasanVerifikasi } from "@/komponen/ui/DialogVerifikasi";
import { umumkanPesanSukses, useSaluranPesanSukses } from "@/komponen/PesanSuksesHalaman";
import { subtotalKlien, type AngkaKlien } from "@/lib/hitungDokumenKlien";

type Props = {
  aksi: (sebelumnya: StatusFormulir, dataFormulir: FormData) => Promise<StatusFormulir>;
  children: ReactNode;
  className?: string;
  pesanKonfirmasi?: string;
  pesanSukses?: string;
  pesanSuksesHalaman?: string;
  verifikasi?: Verifikasi;
  alihkanKe?: string;
};

const rupiah = (n: number) => n.toLocaleString("id-ID");

function ringkasBaris(form: HTMLFormElement, mentah: string): string {
  let daftar: Record<string, unknown>[];
  try {
    daftar = JSON.parse(mentah);
  } catch {
    return "-";
  }
  if (!Array.isArray(daftar)) return "-";
  const teksOpsi = (id: unknown) => form.querySelector<HTMLOptionElement>(`option[value="${CSS.escape(String(id))}"]`)?.textContent?.trim() ?? String(id);
  const terisi = daftar.filter((b) => b.barangId || b.akunId || b.karyawanId || b.nama);
  if (terisi.length === 0) return "-";
  if (terisi[0].barangId !== undefined) {
    const penyusunBaru = form.elements.namedItem("jenisFee") !== null;
    const nilai = (b: Record<string, unknown>) => {
      const v = Number(b.jumlah ?? 0) * Number(b.frekuensi || 1) * Number(b.harga ?? 0);
      return b.frekuensi !== undefined || b.nama !== undefined ? Math.round(v * 100) / 100 : v;
    };
    const total = penyusunBaru
      ? subtotalKlien(terisi.map((b) => ({ jumlah: b.jumlah as AngkaKlien, harga: b.harga as AngkaKlien, frekuensi: b.frekuensi as AngkaKlien })))
      : terisi.reduce((s, b) => s + nilai(b), 0);
    const nama = (b: Record<string, unknown>) => (b.barangId ? teksOpsi(b.barangId) : String(b.nama));
    const frek = (b: Record<string, unknown>) => (b.frekuensi ? ` × ${b.frekuensi}${b.satuanFrekuensi ? ` ${b.satuanFrekuensi}` : ""}` : "");
    const rinci = terisi.map((b) => `${rupiah(Number(b.jumlah ?? 0))} × ${nama(b)}${frek(b)}${b.harga !== undefined ? ` @ ${rupiah(Number(b.harga))}` : ""}`);
    return `${rinci.join("\n")}${terisi.some((b) => b.harga !== undefined) ? `\n${penyusunBaru ? "Subtotal baris" : "Total"} Rp ${rupiah(total)}` : ""}`;
  }
  if (terisi[0].karyawanId !== undefined) {
    const diterima = (b: Record<string, unknown>) => Number(b.gajiPokok ?? 0) + Number(b.tunjangan ?? 0) - Number(b.potongan ?? 0);
    const total = terisi.reduce((s, b) => s + diterima(b), 0);
    const rinci = terisi.map((b) => `${teksOpsi(b.karyawanId)}: Rp ${rupiah(diterima(b))}`);
    return `${rinci.join("\n")}\nTotal diterima Rp ${rupiah(total)}`;
  }
  const debit = terisi.reduce((s, b) => s + Number(b.debit ?? 0), 0);
  const kredit = terisi.reduce((s, b) => s + Number(b.kredit ?? 0), 0);
  return `${terisi.length} baris · Debit Rp ${rupiah(debit)} · Kredit Rp ${rupiah(kredit)}`;
}

function ringkasTermin(mentah: string): string {
  try {
    const daftar = JSON.parse(mentah);
    return Array.isArray(daftar) ? `Rencana termin: ${daftar.length} butir` : "-";
  } catch {
    return "-";
  }
}

function susunRingkasan(form: HTMLFormElement, v: Verifikasi): RingkasanVerifikasi {
  const baris: { label: string; nilai: string }[] = [];
  for (const el of Array.from(form.elements)) {
    if (!(el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement)) continue;
    if (!el.name || el.disabled) continue;
    if (el instanceof HTMLInputElement && el.type === "hidden") {
      if (el.name === "baris") baris.push({ label: "Baris", nilai: ringkasBaris(form, el.value) });
      else if (el.name === "rencanaTermin" && el.value) baris.push({ label: "Termin", nilai: ringkasTermin(el.value) });
      continue;
    }
    if (el instanceof HTMLInputElement && ["submit", "button", "checkbox", "radio"].includes(el.type)) continue;
    const label = (el.id && form.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.textContent?.replace(/\s*\*\s*$/, "").trim()) || el.name;
    let nilai = "";
    if (el instanceof HTMLSelectElement) nilai = el.value ? (el.selectedOptions[0]?.textContent?.trim() ?? el.value) : "";
    else if (el instanceof HTMLInputElement && el.type === "number") nilai = el.value ? rupiah(Number(el.value)) : "";
    else if (el instanceof HTMLInputElement && el.type === "date") nilai = el.value ? new Date(`${el.value}T00:00:00`).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : "";
    else nilai = el.value;
    baris.push({ label, nilai: nilai || "-" });
  }
  const peringatan: string[] = [];
  for (const aturan of v.peringatan ?? []) {
    const el = form.elements.namedItem(aturan.bidang);
    if (!(el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement)) continue;
    if ("bilaKosong" in aturan) {
      if (!el.value) peringatan.push(aturan.bilaKosong);
    } else if (el instanceof HTMLSelectElement && el.selectedOptions[0]?.dataset[aturan.bilaAtribut.nama] === aturan.bilaAtribut.nilai) {
      peringatan.push(aturan.pesan);
    }
  }
  return { judul: v.judul ?? "Periksa sebelum disimpan", baris, peringatan };
}

export default function FormulirAksi({ aksi, children, className, pesanKonfirmasi, pesanSukses, pesanSuksesHalaman, verifikasi, alihkanKe }: Props) {
  const saluranPesan = useSaluranPesanSukses();
  const tahanIsian = useRef(false);
  const kirim = async (sebelumnya: StatusFormulir, dataFormulir: FormData): Promise<StatusFormulir> => {
    try {
      return await aksi(sebelumnya, dataFormulir);
    } catch (galat) {
      if (!galatVersiLama(galat)) throw galat;
      tahanIsian.current = true;
      return { galat: SARAN_VERSI_BARU, versiLama: true };
    }
  };
  const aksiDipakai = pesanSuksesHalaman
    ? async (sebelumnya: StatusFormulir, dataFormulir: FormData) => {
        const alamatAwal = umumkanPesanSukses(null);
        const hasil = await kirim(sebelumnya, dataFormulir);
        if (hasil.ok && !hasil.galat) umumkanPesanSukses(pesanSuksesHalaman, alamatAwal, saluranPesan);
        return hasil;
      }
    : kirim;
  const [status, aksiFormulir, sedangProses] = useActionState(aksiDipakai, { galat: null });
  const [ringkasan, setRingkasan] = useState<RingkasanVerifikasi | null>(null);
  const [statusTerakhir, setStatusTerakhir] = useState(status);
  const [kunciIsian, setKunciIsian] = useState(0);
  if (status !== statusTerakhir) {
    setStatusTerakhir(status);
    if (status.ok) setKunciIsian((k) => k + 1);
  }
  const router = useRouter();
  useEffect(() => {
    if (alihkanKe && status.ok && !status.galat) router.push(alihkanKe);
  }, [status, alihkanKe, router]);
  const formRef = useRef<HTMLFormElement>(null);
  const refGalat = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = refGalat.current;
    if (!status.galat || !el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) el.scrollIntoView({ block: "center" });
  }, [status]);
  const sudahDiverifikasi = useRef(false);
  const pengirim = useRef<HTMLElement | null>(null);
  const kelas = className?.replace(/(^|\s)space-y-(\d+(?:\.\d+)?)(?=\s|$)/g, "$1flex flex-col gap-$2");

  return (
    <>
      <form
        ref={formRef}
        action={aksiFormulir}
        className={kelas}
        onReset={(e) => {
          if (tahanIsian.current && e.target === e.currentTarget) e.preventDefault();
          tahanIsian.current = false;
        }}
        onSubmit={(e) => {
          if (pesanKonfirmasi && !window.confirm(pesanKonfirmasi)) {
            e.preventDefault();
            return;
          }
          if (verifikasi && !sudahDiverifikasi.current) {
            e.preventDefault();
            pengirim.current = ((e.nativeEvent as SubmitEvent).submitter as HTMLElement | null) ?? null;
            setRingkasan(susunRingkasan(e.currentTarget, verifikasi));
            return;
          }
          sudahDiverifikasi.current = false;
        }}
        aria-busy={sedangProses}
      >
        {status.galat && (
          <div ref={refGalat} role="alert" className="muncul md:col-span-2 rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {status.galat}
            {status.versiLama && (
              <button type="button" onClick={() => window.location.reload()} className="tombol tombol-utama mt-2 flex">
                Muat ulang
              </button>
            )}
          </div>
        )}
        {pesanSukses && status.ok && !status.galat && (
          <div role="status" className="muncul md:col-span-2 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            {pesanSukses}
          </div>
        )}
        <fieldset key={kunciIsian} disabled={sedangProses} className="contents">
          {children}
        </fieldset>
      </form>
      {ringkasan && (
        <DialogVerifikasi
          ringkasan={ringkasan}
          onBatal={() => setRingkasan(null)}
          onLanjut={() => {
            setRingkasan(null);
            sudahDiverifikasi.current = true;
            formRef.current?.requestSubmit(pengirim.current ?? undefined);
          }}
        />
      )}
    </>
  );
}
