import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { bolehAksesPerusahaan } from "@/lib/perusahaan";
import { wajibHak } from "@/lib/otentikasi";
import { punyaHak, type Hak } from "@/lib/hakAkses";
import { ringkasanKeuanganProyek, type RingkasanKeuangan } from "@/lib/keuanganProyek";
import { simpanLaporanKeuanganKeBerkasFormulir } from "@/lib/aksi/laporanKeuanganProyek";
import { bolehAksesBerkas } from "@/lib/lampiran/akses";
import FormulirAksi from "@/komponen/FormulirAksi";
import Ikon from "@/komponen/ui/Ikon";
import KartuKpi from "@/komponen/ui/KartuKpi";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import { LencanaStatus } from "@/komponen/ui/Lencana";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import TabTautan from "@/komponen/ui/TabTautan";
import LampiranBerkas from "@/komponen/berkas/LampiranBerkas";
import TitikWarnaProyek from "@/komponen/proyek/TitikWarnaProyek";
import PanelHargaJualUsulan from "@/komponen/proyek/PanelHargaJualUsulan";
import { rp, teksPersen, ambilTeks } from "./teksKeuangan";
import { TabRingkasan } from "./TabRingkasan";
import { TabAnggaran } from "./TabAnggaran";
import { TabBiaya } from "./TabBiaya";
import { TabPendapatan } from "./TabPendapatan";
import { TabBagiHasil } from "./TabBagiHasil";

type Tab = "ringkasan" | "anggaran" | "biaya" | "pendapatan" | "bagi-hasil";
const TAB: Tab[] = ["ringkasan", "anggaran", "biaya", "pendapatan", "bagi-hasil"];

const JUDUL_PENDAPATAN: Record<RingkasanKeuangan["sumberPendapatan"], string> = {
  KONTRAK: "Nilai kontrak",
  FAKTUR: "Ditagih (belum ada kontrak)",
  PENAWARAN: "Penawaran (belum disetujui)",
  MANUAL: "Nilai kontrak (isian manual)",
  TIDAK_ADA: "Pendapatan",
};

export default async function HalamanDetailKeuanganProyek({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const pengguna = await wajibHak("anggaran-proyek.lihat");
  const boleh = (h: Hak) => punyaHak(pengguna, h);
  const { id } = await params;
  const sp = await searchParams;
  const lihatBagi = boleh("bagi-hasil.lihat");
  const tabMentah = ambilTeks(sp.tab) as Tab;
  const tab: Tab = TAB.includes(tabMentah) && (tabMentah !== "bagi-hasil" || lihatBagi) ? tabMentah : "ringkasan";

  const milik = await db.proyek.findUnique({ where: { id }, select: { perusahaanId: true } });
  if (!milik || !(await bolehAksesPerusahaan(milik.perusahaanId))) notFound();
  const kp = await ringkasanKeuanganProyek(db, id, { denganBagiHasil: lihatBagi && tab === "bagi-hasil" });
  if (!kp) notFound();
  const { proyek, ringkasan: r } = kp;
  const dasar = `/proyek/${proyek.id}/keuangan`;

  const tabs = [
    { kunci: "ringkasan", label: "Anggaran vs realisasi", href: dasar },
    { kunci: "anggaran", label: "Anggaran", href: `${dasar}?tab=anggaran` },
    { kunci: "biaya", label: "Biaya aktual", href: `${dasar}?tab=biaya` },
    { kunci: "pendapatan", label: "Pendapatan", href: `${dasar}?tab=pendapatan` },
    ...(lihatBagi ? [{ kunci: "bagi-hasil", label: "Bagi hasil", href: `${dasar}?tab=bagi-hasil` }] : []),
  ];
  const piutangNegatif = r.piutang.lt(0);

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "Keuangan Proyek", href: "/proyek/keuangan" }, { label: proyek.kode }]}
        judul={`Keuangan ${proyek.kode} · ${proyek.nama}`}
        subjudul={`${proyek.klien ?? "Tanpa klien"} · ${proyek.perusahaan.nama} · Pendapatan dihitung tanpa PPN.`}
        lencana={
          <span className="flex items-center gap-2">
            <TitikWarnaProyek warna={proyek.warna} />
            <LencanaStatus status={proyek.status} />
            <LencanaPerusahaan kode={proyek.perusahaan.kode} warna={proyek.perusahaan.warna} nama={proyek.perusahaan.nama} />
          </span>
        }
        aksi={
          <>
            <a href={`/cetak/proyek/${proyek.id}/keuangan`} target="_blank" rel="noopener" className="tombol tombol-garis">
              <Ikon nama="open_in_new" className="!text-[18px]" />
              Pratinjau PDF
            </a>
            <a href={`/cetak/proyek/${proyek.id}/keuangan?unduh=1`} className="tombol tombol-garis">
              <Ikon nama="picture_as_pdf" className="!text-[18px]" />
              Unduh PDF
            </a>
            {bolehAksesBerkas(pengguna, { jenisEntitas: "laporan-keuangan-proyek" }, "unggah") && (
              <FormulirAksi aksi={simpanLaporanKeuanganKeBerkasFormulir.bind(null, proyek.id)} pesanSukses="Laporan disimpan ke Berkas proyek" className="inline">
                <button type="submit" className="tombol tombol-garis">
                  <Ikon nama="attach_file" className="!text-[18px]" />
                  Simpan PDF ke berkas
                </button>
              </FormulirAksi>
            )}
            {boleh("rekonsiliasi.lihat") && (
              <Link href={`/rekonsiliasi/event/${proyek.id}`} className="tombol tombol-garis">
                <Ikon nama="fact_check" className="!text-[18px]" />
                LPJ
              </Link>
            )}
            {boleh("proyek.lihat") && (
              <Link href={`/proyek/${proyek.id}`} className="tombol tombol-garis">
                <Ikon nama="event_note" className="!text-[18px]" />
                Ringkasan proyek
              </Link>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KartuKpi judul={JUDUL_PENDAPATAN[r.sumberPendapatan]} ikon="savings" nilai={rp(r.pendapatanRencana)} sub={`Ditagih ${rp(r.ditagih)} · Diterima ${rp(r.diterima)}`} />
        <KartuKpi judul="Anggaran" ikon="category" nilai={rp(r.anggaran)} sub={r.anggaran.gt(0) ? `${teksPersen(r.persenTerpakai)} terpakai` : "Belum ada anggaran"} />
        <KartuKpi
          judul="Biaya aktual"
          ikon="account_balance_wallet"
          nilai={rp(r.aktual)}
          sub={r.sisaAnggaran.lt(0) ? `Lebih anggaran ${rp(r.sisaAnggaran.neg())}` : `Sisa ${rp(r.sisaAnggaran)}`}
          lencana={r.sisaAnggaran.lt(0) ? { teks: "Lebih", cls: "lencana-rose" } : undefined}
        />
        <KartuKpi judul={`Margin kas (${teksPersen(r.persenMarginKas)})`} ikon="pie_chart" nilai={rp(r.marginKas)} sub="Diterima dikurangi biaya aktual, dasar bagi hasil" />
        <KartuKpi judul={`Margin rencana (${teksPersen(r.persenMarginRencana)})`} ikon="pie_chart" nilai={rp(r.marginRencana)} sub="Kontrak dikurangi anggaran" />
        <KartuKpi judul={`Margin perkiraan (${teksPersen(r.persenMarginPerkiraan)})`} ikon="pie_chart" nilai={rp(r.marginPerkiraan)} sub="Kontrak dikurangi nilai terbesar antara anggaran dan aktual per kategori" />
        <KartuKpi
          judul="Piutang"
          ikon="payments"
          nilai={piutangNegatif ? "Rp 0" : rp(r.piutang)}
          sub={piutangNegatif ? `Uang muka diterima lebih dulu ${rp(r.piutang.neg())}` : r.belumDitagih.gt(0) ? `Belum ditagih ${rp(r.belumDitagih)}` : r.ditagih.gt(0) ? "Semua sudah ditagih" : "Belum ada kontrak yang disepakati"}
        />
      </div>

      <PanelHargaJualUsulan proyekId={proyek.id} anggaran={r.anggaran} pengguna={pengguna} />

      <p className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
        Biaya aktual {rp(r.aktual)} + bagi hasil mitra dibayar {rp(r.bagiHasilDibayar)} = total beban di LPJ {rp(r.aktual.plus(r.bagiHasilDibayar))}
        {boleh("rekonsiliasi.lihat") && (
          <>
            {" "}
            <Link href={`/rekonsiliasi/event/${proyek.id}`} className="tombol-tautan">
              Buka LPJ
            </Link>
          </>
        )}
      </p>

      {!proyek.perusahaan.aktif && (boleh("talangan-mitra.buat") || boleh("pembayaran-mitra.buat")) && (
        <p role="status" className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Perusahaan {proyek.perusahaan.nama} sudah diarsipkan; aktifkan dulu untuk mencatat dokumen mitra.
        </p>
      )}

      <TabTautan aktif={tab} daftar={tabs} label="Bagian keuangan proyek" />

      {tab === "ringkasan" && <TabRingkasan r={r} pengguna={pengguna} />}
      {tab === "anggaran" && <TabAnggaran proyek={proyek} pengguna={pengguna} sp={sp} />}
      {tab === "biaya" && <TabBiaya proyek={proyek} r={r} pengguna={pengguna} searchParams={searchParams} lihatBagi={lihatBagi} />}
      {tab === "pendapatan" && <TabPendapatan proyek={proyek} pengguna={pengguna} />}
      {tab === "bagi-hasil" && kp.bagiHasil && <TabBagiHasil proyek={proyek} r={r} bh={kp.bagiHasil} pengguna={pengguna} sp={sp} />}

      <LampiranBerkas
        jenisEntitas="laporan-keuangan-proyek"
        entitasId={proyek.id}
        judul="Laporan tersimpan"
        bolehUnggah={false}
        kosong="Belum ada laporan yang disimpan. Pakai Simpan PDF ke berkas di atas."
      />
    </div>
  );
}
