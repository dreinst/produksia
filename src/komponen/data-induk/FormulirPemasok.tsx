"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { umumkanPesanSukses } from "@/komponen/PesanSuksesHalaman";
import type { StatusFormulir } from "@/lib/statusFormulir";

type Aksi = (sebelumnya: StatusFormulir, dataFormulir: FormData) => Promise<StatusFormulir>;
export type NilaiPemasok = { kode: string; nama: string; usaha: string | null; kontak: string | null; bidang: string | null; telepon: string | null; alamat: string | null; mataUangId: string | null; alias: string[]; tanda: string };

/**
 * Formulir tambah dan ubah pemasok. Dikirim lewat onSubmit (bukan prop `action`) karena React mengosongkan isian sesudah
 * `action` selesai, termasuk saat galat. Pasang ulang dengan `key={nilai.tanda}` supaya isian mengikuti data tersimpan.
 */
export default function FormulirPemasok({ aksi, nilai, opsiMataUang }: { aksi: Aksi; nilai?: NilaiPemasok; opsiMataUang: { id: string; label: string }[] }) {
  const [versi, setVersi] = useState(0);
  // isian yang berhasil ditambahkan dikosongkan dengan memasang ulang formulirnya
  return <Isian key={versi} aksi={aksi} nilai={nilai} opsiMataUang={opsiMataUang} selesai={() => setVersi((v) => v + 1)} />;
}

function Isian({ aksi, nilai, opsiMataUang, selesai }: { aksi: Aksi; nilai?: NilaiPemasok; opsiMataUang: { id: string; label: string }[]; selesai: () => void }) {
  const [alias, setAlias] = useState(nilai?.alias ?? []);
  const [aliasBaru, setAliasBaru] = useState("");
  const [status, kirim, sedangProses] = useActionState(async (sebelumnya: StatusFormulir, data: FormData) => {
    const alamat = umumkanPesanSukses(null);
    const hasil = await aksi(sebelumnya, data);
    if (hasil.ok && !hasil.galat) {
      umumkanPesanSukses(nilai ? "Perubahan tersimpan." : `Pemasok ${String(data.get("nama")).trim()} ditambahkan.`, alamat);
      window.scrollTo({ top: 0 }); // pesannya di atas halaman, tombol simpannya di bawah
      if (!nilai) selesai();
    }
    return hasil;
  }, { galat: null });
  const refGalat = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (status.galat) refGalat.current?.scrollIntoView({ block: "center" });
  }, [status]);

  const tambahAlias = () => {
    const a = aliasBaru.trim().replace(/\s+/g, " ");
    if (a && !alias.some((x) => x.toLowerCase() === a.toLowerCase())) setAlias([...alias, a]);
    setAliasBaru("");
  };
  const idAwal = nilai ? "ubah-pemasok" : "tambah-pemasok";
  const isian = (nama: "kode" | "nama" | "usaha" | "kontak" | "bidang" | "telepon" | "alamat", label: string, petunjuk?: string, wajib = false) => (
    <div className="bidang">
      <label className="label" htmlFor={`${idAwal}-${nama}`}><span>{label}{wajib && <span className="text-rose-500"> *</span>}</span></label>
      <input id={`${idAwal}-${nama}`} name={nama} type={nama === "telepon" ? "tel" : "text"} required={wajib} maxLength={200} defaultValue={nilai?.[nama] ?? ""} className="isian min-h-11" />
      {petunjuk && <span className="petunjuk">{petunjuk}</span>}
    </div>
  );

  return (
    <form
      className="kartu max-w-3xl"
      aria-busy={sedangProses}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => kirim(data));
      }}
    >
      <fieldset disabled={sedangProses} className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {status.galat && <div ref={refGalat} role="alert" className="muncul rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 md:col-span-2">{status.galat}</div>}
        {nilai && <input type="hidden" name="tanda" value={nilai.tanda} />}
        {isian("nama", "Nama", undefined, true)}
        {isian("usaha", "Dari vendor / usaha", "Nama usaha atau vendor asalnya")}
        {isian("bidang", "Bidang usaha", "Pisahkan dengan koma, misalnya LED, lighting")}
        {isian("kontak", "Nama kontak", "Orang yang dihubungi")}
        {isian("telepon", "Telepon")}
        {isian("alamat", "Alamat")}
        <div className="bidang md:col-span-2">
          <label className="label" htmlFor={`${idAwal}-alias`}>Nama lain</label>
          {alias.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {alias.map((a) => (
                <li key={a} className="inline-flex min-h-11 items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 pl-3 text-sm text-slate-800">
                  <input type="hidden" name="namaLain" value={a} />
                  <span className="break-words">{a}</span>
                  <button type="button" onClick={() => setAlias(alias.filter((x) => x !== a))} aria-label={`Lepas nama lain ${a}`} className="tombol-tautan-bahaya min-h-11 pr-3">Lepas</button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            {/* bernama sama dengan yang di atas, jadi yang sudah diketik tetapi belum ditekan Tambahkan ikut tersimpan */}
            <input
              id={`${idAwal}-alias`} name="namaLain" value={aliasBaru} maxLength={200} className="isian min-h-11"
              onChange={(e) => setAliasBaru(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && aliasBaru.trim()) { e.preventDefault(); tambahAlias(); } }}
            />
            <button type="button" onClick={tambahAlias} className="tombol tombol-garis min-h-11">Tambahkan</button>
          </div>
          <span className="petunjuk">Ejaan lain di RAB. Nama yang dilepas tidak dikenali lagi di RAB dan bisa dipakai pemasok lain.</span>
        </div>
        {isian("kode", "Kode", nilai ? undefined : "Kosongkan untuk kode otomatis", Boolean(nilai))}
        <div className="bidang">
          <label className="label" htmlFor={`${idAwal}-mataUangId`}>Mata uang bawaan</label>
          <select id={`${idAwal}-mataUangId`} name="mataUangId" defaultValue={nilai?.mataUangId ?? ""} className="isian min-h-11">
            <option value="">-</option>
            {opsiMataUang.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <button type="submit" data-leo="simpan-pemasok" className="tombol tombol-utama min-h-11">{sedangProses ? "Menyimpan…" : nilai ? "Simpan perubahan" : "Simpan pemasok"}</button>
        </div>
      </fieldset>
    </form>
  );
}
