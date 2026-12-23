"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import Leo from "@/komponen/Leo";
import type { TopikLeo } from "@/lib/leoCari";
import BilahSamping from "@/komponen/BilahSamping";
import BilahAtas from "@/komponen/BilahAtas";
import type { PenggunaSesi } from "@/lib/hakAkses";
import type { RingkasPerusahaan } from "@/lib/perusahaan";
import KakiHalaman from "@/komponen/ui/KakiHalaman";

/**
 * Kerangka aplikasi: sidebar tetap 16rem di desktop / drawer di mobile, topbar lengket,
 * kanvas konten maks 80rem. State drawer dipegang di sini agar BilahAtas bisa membukanya.
 */
export default function KerangkaAplikasi({
  pengguna,
  kunciSesiLeo,
  topikLeo,
  leoAi,
  leoPembuka,
  namaPerusahaan,
  tahunBuku,
  daftarTahun,
  perusahaanAktif,
  daftarPerusahaan,
  bolehGabungan,
  children,
}: {
  pengguna: PenggunaSesi;
  kunciSesiLeo: string;
  topikLeo: TopikLeo[];
  /** true bila Kimi dipasang di server */
  leoAi: boolean;
  /** kalimat pembuka Leo; kosong berarti kalimat bawaan */
  leoPembuka?: string;
  namaPerusahaan: string;
  tahunBuku: number;
  daftarTahun: number[];
  /** lingkup perusahaan aktif; null = gabungan semua perusahaan */
  perusahaanAktif: RingkasPerusahaan | null;
  daftarPerusahaan: RingkasPerusahaan[];
  bolehGabungan: boolean;
  children: ReactNode;
}) {
  const [lacaTerbuka, setLacaTerbuka] = useState(false);

  return (
    <div className="min-h-screen bg-canvas">
      <Leo topik={topikLeo} penggunaId={pengguna.id} kunciSesi={kunciSesiLeo} ai={leoAi} pembuka={leoPembuka} />
      <div className="aurora" aria-hidden="true" />
      <BilahSamping
        pengguna={pengguna}
        namaPerusahaan={namaPerusahaan}
        tahunBuku={tahunBuku}
        daftarTahun={daftarTahun}
        perusahaanAktif={perusahaanAktif}
        daftarPerusahaan={daftarPerusahaan}
        bolehGabungan={bolehGabungan}
        open={lacaTerbuka}
        saatTutup={() => setLacaTerbuka(false)}
      />
      <div data-isi-aplikasi className="md:pl-64 min-h-screen flex flex-col">
        <BilahAtas pengguna={pengguna} saatMenu={() => setLacaTerbuka(true)} />
        <main className="animasi-masuk w-full max-w-7xl mx-auto flex-1 px-4 md:px-8 py-5 md:py-7 space-y-6 min-w-0">{children}</main>
        <KakiHalaman className="px-4 md:px-8 pb-6" />
      </div>
    </div>
  );
}
