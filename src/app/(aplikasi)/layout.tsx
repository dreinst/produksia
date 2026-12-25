import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { kimiAktif } from "@/lib/ai/kimi";
import { bolehTanyaData, PEMBUKA_DATA } from "@/lib/ai/data/hakData";
import { topikUntuk } from "@/lib/leo";
import KerangkaAplikasi from "@/komponen/KerangkaAplikasi";
import LabelTabelKartu from "@/komponen/ui/LabelTabelKartu";
import { db } from "@/lib/db";
import { penggunaSaatIni, sesiSaatIni } from "@/lib/otentikasi";
import { ambilPengaturanPerusahaan } from "@/lib/pengaturanPerusahaan";
import { PERUSAHAAN_UTAMA, aksesPerusahaan, daftarPerusahaan, lingkupPerusahaan } from "@/lib/perusahaan";
import { tahunIniWib } from "@/lib/waktu";

export default async function TataLetakAplikasi({ children }: { children: ReactNode }) {
  const pengguna = await penggunaSaatIni();
  const sesiLeo = await sesiSaatIni();
  if (!pengguna) redirect("/masuk");
  const [perusahaan, rentang, lingkup, semuaPerusahaan, akses] = await Promise.all([
    ambilPengaturanPerusahaan(),
    db.jurnal.aggregate({ _min: { tanggal: true }, _max: { tanggal: true } }),
    lingkupPerusahaan(),
    daftarPerusahaan(true),
    aksesPerusahaan(pengguna.id),
  ]);
  const perusahaanBoleh = akses ? semuaPerusahaan.filter((p) => akses.has(p.id)) : semuaPerusahaan;
  const tahunIni = tahunIniWib();
  const tahunAwal = rentang._min.tanggal?.getFullYear() ?? tahunIni;
  const tahunAkhir = rentang._max.tanggal?.getFullYear() ?? tahunIni;
  const tahunJurnal = Array.from({ length: Math.max(0, tahunAkhir - tahunAwal + 1) }, (_, i) => tahunAwal + i);
  const daftarTahun = [...new Set([...tahunJurnal, perusahaan.tahunBuku, tahunIni - 1, tahunIni, tahunIni + 1])].sort((a, b) => b - a);
  const namaPerusahaan = lingkup.perusahaanId === null ? "Semua perusahaan" : lingkup.perusahaanId === PERUSAHAAN_UTAMA ? perusahaan.nama : (lingkup.perusahaan?.nama ?? perusahaan.nama);
  return (
    <KerangkaAplikasi
      pengguna={pengguna}
      kunciSesiLeo={sesiLeo?.id ?? pengguna.id}
      topikLeo={topikUntuk(pengguna)}
      leoAi={kimiAktif()}
      leoPembuka={kimiAktif() && bolehTanyaData(pengguna) ? PEMBUKA_DATA : undefined}
      namaPerusahaan={namaPerusahaan}
      tahunBuku={perusahaan.tahunBuku}
      daftarTahun={daftarTahun}
      perusahaanAktif={lingkup.perusahaan}
      daftarPerusahaan={perusahaanBoleh}
      bolehGabungan={lingkup.bolehGabungan}
    >
      {children}
      <LabelTabelKartu />
    </KerangkaAplikasi>
  );
}
