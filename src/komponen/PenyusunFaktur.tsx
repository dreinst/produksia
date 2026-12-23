"use client";

import Link from "next/link";
import { Fragment, useActionState, useMemo, useState } from "react";
import Ikon from "@/komponen/ui/Ikon";
import { NomorDokumen, LencanaStatus } from "@/komponen/ui/Lencana";
import type { StatusFormulir } from "@/lib/statusFormulir";
import { nilaiBarisKlien, ringkasanFakturKlien, type JenisNilaiKlien } from "@/lib/hitungDokumenKlien";
import IsianTeksDokumen, { type KopPilihan, type NilaiTeksDokumen } from "@/komponen/penjualan/IsianTeksDokumen";

export type BarisPenyusun = {
  id: string;
  barangId: string;
  kode: string;
  nama: string;
  satuan: string;
  jumlahDipesan: number;
  sisa: number;
  harga: number;
  hargaBeli: number;
  /** penjualan (D2 §7.4): frekuensi mode event, satuan frekuensi, seksi, dan deskripsi baris pesanan */
  frekuensi?: number;
  satuanFrekuensi?: string | null;
  bagian?: string | null;
  deskripsi?: string | null;
};

/**
 * Props tambahan cabang penjualan (D2 §7.4). Tanpa prop ini komposer berperilaku lama (pembelian tidak pernah
 * mengirimnya). Diskon awal = warisan pesanan (jalur c, tidak dikirim); diubah = jenisDiskon + nilaiDiskon (jalur a).
 * Fee dihitung seperti feeFaktur server dan hanya ditampilkan.
 */
export type PenjualanPenyusun = {
  mode: "STANDAR" | "EVENT";
  diskon: { jenis: JenisNilaiKlien; nilai: number; diskonPesanan: number; diskonLain: number };
  fee: { jenis: JenisNilaiKlien; nilai: number; feePesanan: number; feeLain: number };
  /** Σ nilai semua baris pesanan (dasar prorata) */
  subtotalPesanan: number;
  akunFee: string | null;
  teks: { nilai: NilaiTeksDokumen; daftarKop: KopPilihan[] };
  nomorOtomatis: boolean;
  /** PPN awal komposer dari pesanan (D2 §3.9); undefined = tarif perusahaan seperti semula */
  ppnAwal?: number;
  /** pesanan tanpa termin ber-PPN 0%: komposer tetap mulai dari tarif perusahaan, tetapi memberi peringatan */
  ppnPesananNol?: boolean;
};

export type PropsPenyusun = {
  mode: "penjualan" | "pembelian";
  aksi: (sebelumnya: StatusFormulir, dataFormulir: FormData) => Promise<StatusFormulir>;
  tautanKembali: string;
  tautanDaftar: string;
  nomorBerikut: string;
  tanggal: string;
  jatuhTempo: string;
  pesanan: { id: string; nomor: string; tanggal: string; status: string };
  rekanan: { kode: string; nama: string };
  daftarBaris: BarisPenyusun[];
  /** dokumen tahap sebelumnya: SJ (penjualan) atau TB (pembelian) */
  dokumenSebelumnya: { nomor: string; tanggal: string }[];
  pemetaan: null | {
    akunLawan: string; // Piutang (penjualan) / Hutang (pembelian)
    pendapatanAtauPersediaan: string; // Pendapatan (penjualan) / Barang belum ditagih (pembelian)
    hpp?: string;
    persediaan?: string;
    ppn?: string; // PPN Keluaran (penjualan) / PPN Masukan (pembelian)
    barangTerkirim?: string; // penjualan: lawan HPP untuk barang yang sudah dikirim (SJ)
    uangMuka?: string; // penjualan: Uang Muka Pelanggan
    diskon?: string; // penjualan: Diskon Penjualan (kontra-pendapatan)
  };
  /** status PKP perusahaan & tarif bawaan; non-PKP selalu 0% */
  pajak: { pkp: boolean; tarif: number };
  terminHari: number;
  /** Penjualan: sisa uang muka pesanan yang bisa dipakai mengurangi piutang faktur ini */
  uangMukaTersedia?: number;
  /** Penjualan: event pesanan; pendapatan sebaiknya diakui (difaktur) setelah acara selesai (PSAK 72) */
  event?: { kode: string; nama: string; tanggalSelesai: string | null; selesai: boolean } | null;
  /**
   * Mata uang transaksi yang bisa dipilih (selain rupiah) beserta kurs terakhir yang tercatat.
   * Nilai baris faktur tetap diisi dalam RUPIAH; mata uang + kurs dipakai untuk mencatat nilai
   * tagihan dalam mata uang transaksinya (nilaiAsli) dan untuk penilaian kembali piutang/hutang.
   */
  mataUang?: { daftar: { id: string; kode: string; nama: string; kursTerakhir: number | null }[]; bawaanId: string | null };
  penjualan?: PenjualanPenyusun;
};

const format = (n: number) => n.toLocaleString("id-ID");
const tanggalId = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });

export default function PenyusunFaktur(p: PropsPenyusun) {
  const adalahPenjualan = p.mode === "penjualan";
  const pj = adalahPenjualan ? p.penjualan : undefined;
  const event = pj?.mode === "EVENT";
  // diskon cabang penjualan baru: null = warisan pesanan (tidak dikirim, server jalur c)
  const [diskonIsian, setDiskonIsian] = useState<{ jenis: JenisNilaiKlien; nilai: string } | null>(null);
  const [status, aksiFormulir, sedangProses] = useActionState(p.aksi, { galat: null });
  const [isian, setIsian] = useState(p.daftarBaris.map((b) => ({ barangId: b.barangId, jumlah: b.sisa, harga: b.harga })));
  const [ppnPersen, setPpnPersen] = useState(p.pajak.pkp ? (pj?.ppnAwal ?? p.pajak.tarif) : 0);
  // penjualan: tarif pesanan yang berbeda dari tarif sekarang (mis. 11 lawan 12) ikut ditawarkan; pembelian tetap 0 dan tarif
  const opsiPpn = [...new Set([0, p.pajak.tarif, ...(pj?.ppnAwal !== undefined ? [pj.ppnAwal] : [])])];
  const uangMukaTersedia = adalahPenjualan ? (p.uangMukaTersedia ?? 0) : 0;
  const [uangMukaInput, setUangMukaInput] = useState(uangMukaTersedia);
  const [diskonInput, setDiskonInput] = useState(0);
  const daftarMataUang = p.mataUang?.daftar ?? [];
  const [mataUangId, setMataUangId] = useState(p.mataUang?.bawaanId ?? "");
  const mataUangDipilih = daftarMataUang.find((m) => m.id === mataUangId) ?? null;
  const [kursInput, setKursInput] = useState(mataUangDipilih?.kursTerakhir ?? 0);

  const hitung = useMemo(() => {
    if (pj) {
      // angka sama dengan server: sen bulat, diskon dan fee prorata pesanan (hitungDokumenKlien.ts)
      const r = ringkasanFakturKlien({
        baris: isian.map((x, i) => ({ jumlah: x.jumlah, harga: x.harga, frekuensi: p.daftarBaris[i].frekuensi })),
        menutup: isian.every((x, i) => x.jumlah >= p.daftarBaris[i].sisa),
        subtotalPesanan: pj.subtotalPesanan,
        pesanan: { jenisDiskon: pj.diskon.jenis, nilaiDiskon: pj.diskon.nilai, diskon: pj.diskon.diskonPesanan, jenisFee: pj.fee.jenis, nilaiFee: pj.fee.nilai, fee: pj.fee.feePesanan },
        diskonLain: pj.diskon.diskonLain,
        feeLain: pj.fee.feeLain,
        diskonIsian,
        ppnPersen,
      });
      const hargaPokok = isian.reduce((s, r, i) => s + r.jumlah * p.daftarBaris[i].hargaBeli, 0);
      const jumlahValid = isian.every((r, i) => r.jumlah >= 0 && r.jumlah <= p.daftarBaris[i].sisa) && isian.some((r) => r.jumlah > 0);
      const uangMuka = Math.max(0, Math.min(uangMukaInput, uangMukaTersedia, r.total));
      const piutang = Math.round((r.total - uangMuka) * 100) / 100;
      return { ...r, hargaPokok, uangMuka, piutang, jumlahValid, banyakBaris: isian.filter((x) => x.jumlah > 0).length };
    }
    const subtotal = isian.reduce((s, r) => s + r.jumlah * r.harga, 0);
    const hargaPokok = isian.reduce((s, r, i) => s + r.jumlah * p.daftarBaris[i].hargaBeli, 0);
    const jumlahValid = isian.every((r, i) => r.jumlah >= 0 && r.jumlah <= p.daftarBaris[i].sisa) && isian.some((r) => r.jumlah > 0);
    // Diskon faktur (penjualan): DPP PPN = subtotal − diskon; pendapatan tetap dijurnal bruto, diskon ke akun kontra
    const diskon = adalahPenjualan ? Math.max(0, Math.min(diskonInput, subtotal)) : 0;
    const dpp = subtotal - diskon;
    const ppn = Math.round(dpp * ppnPersen) / 100;
    const total = dpp + ppn;
    const uangMuka = Math.max(0, Math.min(uangMukaInput, uangMukaTersedia, total));
    return { subtotal, diskon, fee: 0, dpp, hargaPokok, ppn, total, uangMuka, piutang: total - uangMuka, jumlahValid, banyakBaris: isian.filter((r) => r.jumlah > 0).length, galat: null as string | null };
  }, [isian, ppnPersen, p.daftarBaris, uangMukaInput, uangMukaTersedia, diskonInput, adalahPenjualan, pj, diskonIsian]);
  const labelFee = pj ? (pj.fee.jenis === "PERSEN" ? `Management fee ${pj.fee.nilai.toLocaleString("id-ID")}%` : "Management fee") : "";
  const akunFee = pj ? (pj.akunFee ?? p.pemetaan?.pendapatanAtauPersediaan ?? "Pendapatan Penjualan") : "";

  const ubahJumlah = (i: number, jumlah: number) => setIsian((sebelumnya) => sebelumnya.map((r, k) => (k === i ? { ...r, jumlah } : r)));

  const teks = adalahPenjualan
    ? { judul: "Buat Faktur Penjualan (FJ)", modul: "Penjualan", daftar: "Faktur Penjualan", rekanan: "Pelanggan", akunLawan: "Akun Piutang", sebelumnya: "Surat Jalan (SJ)", kirim: "Terbitkan Faktur & Jurnal", alur: "PSJ → SJ → FJ", catatanStok: "Stok dipotong saat Pengiriman (SJ), bukan saat faktur" }
    : { judul: "Buat Faktur Pembelian (FB)", modul: "Pembelian", daftar: "Faktur Pembelian", rekanan: "Pemasok", akunLawan: "Akun Utang", sebelumnya: "Penerimaan Barang (TB)", kirim: "Terbitkan Faktur & Jurnal", alur: "PSB → TB → FB", catatanStok: "Stok bertambah saat Penerimaan Barang (TB), bukan saat faktur" };

  const barisJurnalPratinjau = adalahPenjualan
    ? [
        { akun: p.pemetaan?.akunLawan ?? "Piutang Usaha", catatan: hitung.uangMuka > 0 ? "Tagihan bruto (DPP + PPN) dikurangi uang muka" : "Tagihan bruto pelanggan (DPP + PPN)", debit: hitung.piutang, kredit: 0 },
        { akun: p.pemetaan?.uangMuka ?? "Uang Muka Pelanggan", catatan: "DP pesanan yang dipakai mengurangi piutang", debit: hitung.uangMuka, kredit: 0 },
        { akun: p.pemetaan?.diskon ?? "Diskon Penjualan", catatan: "Potongan harga di faktur (kontra-pendapatan; pendapatan tetap bruto)", debit: hitung.diskon, kredit: 0 },
        { akun: p.pemetaan?.hpp ?? "HPP", catatan: "Harga pokok barang yang sudah dikirim (dari surat jalan; perkiraan)", debit: hitung.hargaPokok, kredit: 0 },
        { akun: p.pemetaan?.pendapatanAtauPersediaan ?? "Pendapatan Penjualan", catatan: "Pendapatan diakui (akun per barang bila diatur)", debit: 0, kredit: hitung.subtotal },
        ...(pj ? [{ akun: akunFee, catatan: "Pendapatan fee manajemen (masuk DPP)", debit: 0, kredit: hitung.fee }] : []),
        { akun: p.pemetaan?.ppn ?? "PPN Keluaran", catatan: `PPN dipungut ${ppnPersen}%`, debit: 0, kredit: hitung.ppn },
        { akun: p.pemetaan?.barangTerkirim ?? "Barang Terkirim Belum Ditagih", catatan: "Menutup nilai barang yang sudah keluar di SJ (persediaan sudah dikredit saat kirim)", debit: 0, kredit: hitung.hargaPokok },
      ].filter((r) => r.debit > 0 || r.kredit > 0 || hitung.subtotal === 0)
    : [
        { akun: p.pemetaan?.pendapatanAtauPersediaan ?? "Barang Diterima Belum Ditagih", catatan: "Menutup nilai Terima Barang (baris jasa → beban)", debit: hitung.subtotal, kredit: 0 },
        { akun: p.pemetaan?.ppn ?? "PPN Masukan", catatan: `PPN masukan ${ppnPersen}%`, debit: hitung.ppn, kredit: 0 },
        { akun: p.pemetaan?.akunLawan ?? "Hutang Usaha", catatan: "Kewajiban ke pemasok (DPP + PPN)", debit: 0, kredit: hitung.total },
      ].filter((r) => r.debit > 0 || r.kredit > 0 || hitung.subtotal === 0);
  const totalDebit = barisJurnalPratinjau.reduce((s, r) => s + r.debit, 0);
  const totalKredit = barisJurnalPratinjau.reduce((s, r) => s + r.kredit, 0);
  // penjualan baru: dibandingkan per sen supaya sisa pembulatan float tidak memberi tanda "Tidak seimbang"
  const seimbang = pj ? Math.round(totalDebit * 100) === Math.round(totalKredit * 100) : totalDebit === totalKredit;

  const pengaman = [
    { ok: hitung.jumlahValid, teks: "Semua kuantitas valid (≤ sisa pesanan, minimal 1 baris > 0)" },
    { ok: !!p.pemetaan, teks: p.pemetaan ? "Pemetaan akun terpasang (5 peran akun)" : "Pemetaan akun belum diatur. Buka Pengaturan, Pemetaan Akun" },
    { ok: true, teks: teks.catatanStok },
    { ok: true, teks: p.pajak.pkp ? `PKP: PPN ${ppnPersen}% dipungut` : "Non-PKP: tanpa PPN" },
    ...(adalahPenjualan
      ? [
          { ok: true, teks: uangMukaTersedia > 0 ? `Uang muka Rp ${format(uangMukaTersedia)}, dipakai Rp ${format(hitung.uangMuka)}, sisa piutang Rp ${format(hitung.piutang)}` : "Tidak ada uang muka" },
          pj
            ? { ok: !hitung.galat, teks: hitung.galat ?? (hitung.diskon > 0 ? `Diskon Rp ${format(hitung.diskon)}: DPP PPN setelah diskon, omzet PPh Final tetap bruto` : "Tanpa diskon") }
            : { ok: diskonInput <= hitung.subtotal, teks: hitung.diskon > 0 ? `Diskon Rp ${format(hitung.diskon)}: DPP PPN setelah diskon, omzet PPh Final tetap bruto` : "Tanpa diskon" },
          ...(pj
            ? [
                { ok: true, teks: hitung.fee > 0 ? `${labelFee} Rp ${format(hitung.fee)}: masuk DPP, dicatat ke ${akunFee}` : "Tanpa management fee" },
                ...(event ? [{ ok: true, teks: "Mode event: frekuensi mengikuti pesanan; stok dan HPP tetap per kuantitas fisik" }] : []),
              ]
            : []),
          {
            ok: !p.event || p.event.selesai,
            teks: !p.event
              ? "Pesanan tanpa tanda event: faktur tidak masuk Laba Rugi per event / LPJ"
              : p.event.selesai
                ? `Event ${p.event.kode} sudah selesai${p.event.tanggalSelesai ? ` (${p.event.tanggalSelesai})` : ""}: pendapatan boleh diakui`
                : `Event ${p.event.kode} baru selesai ${p.event.tanggalSelesai}: pendapatan sebaiknya diakui setelah acara (PSAK 72). Sebelum itu catat uang klien sebagai Uang Muka`,
          },
        ]
      : []),
  ];
  const bisaKirim = hitung.jumlahValid && !!p.pemetaan && !sedangProses && !hitung.galat;

  return (
    <form
      action={aksiFormulir}
      id="formulir-faktur"
      className="space-y-4"
      aria-busy={sedangProses}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && bisaKirim) (e.currentTarget as HTMLFormElement).requestSubmit();
      }}
    >
      <input type="hidden" name="pesananId" value={p.pesanan.id} />
      {/* penjualan baru: baris per id baris pesanan (jalur ID); tanpa prop penjualan JSON lama */}
      <input type="hidden" name="baris" value={JSON.stringify(pj ? isian.map((r, i) => ({ barisPesananId: p.daftarBaris[i].id, barangId: r.barangId, jumlah: r.jumlah })) : isian)} />
      <input type="hidden" name="ppnPersen" value={ppnPersen} />
      {adalahPenjualan && <input type="hidden" name="uangMuka" value={hitung.uangMuka} />}
      {adalahPenjualan && !pj && <input type="hidden" name="diskon" value={hitung.diskon} />}
      {pj && diskonIsian && <input type="hidden" name="jenisDiskon" value={diskonIsian.jenis} />}
      {pj && diskonIsian && <input type="hidden" name="nilaiDiskon" value={diskonIsian.nilai} />}
      <input type="hidden" name="mataUangId" value={mataUangId} />
      {mataUangDipilih && <input type="hidden" name="kurs" value={kursInput} />}

      {/* Kepala halaman */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="min-w-0">
          <nav className="flex items-center gap-1 text-xs text-slate-500 mb-1" aria-label="Jejak halaman">
            <span>{teks.modul}</span>
            <Ikon nama="chevron_right" className="!text-[14px] text-slate-400" />
            <Link href={p.tautanDaftar} className="hover:text-slate-900">{teks.daftar}</Link>
            <Ikon nama="chevron_right" className="!text-[14px] text-slate-400" />
            <span className="font-semibold text-slate-800">Buat Faktur Baru</span>
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="judul-halaman">{teks.judul}</h1>
            <span className="lencana lencana-amber">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" /> Draf (belum dicatat)
            </span>
            <span className="lencana lencana-slate">
              <Ikon nama="link" className="!text-[14px] text-blue-600" /> Ref Pesanan: <span className="mono">{p.pesanan.nomor}</span>
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start lg:self-center">
          <Link href={p.tautanKembali} className="tombol tombol-garis tombol-kecil">
            <Ikon nama="close" className="!text-[16px]" /> Batal
          </Link>
          <button type="submit" data-leo="simpan-faktur" disabled={!bisaKirim} className="tombol tombol-utama tombol-kecil group">
            <Ikon nama="check_circle" className="!text-[16px] text-emerald-400" />
            {sedangProses ? "Memproses…" : teks.kirim}
            <kbd className="hidden sm:inline-block bg-white/15 px-1 rounded font-mono text-[10px]">Ctrl+Enter</kbd>
          </button>
        </div>
      </div>

      {status.galat && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {status.galat}
        </div>
      )}

      <fieldset disabled={sedangProses} className="contents">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Kiri */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <section className="kartu">
              <div className="kepala-kartu">
                <div className="flex items-center gap-2">
                  <Ikon nama="receipt_long" className="!text-[20px] text-blue-600" />
                  <h2 className="judul-kartu !text-[15px]">Informasi Dokumen &amp; Rekanan</h2>
                </div>
                <span className="petunjuk uppercase">Metode: Akrual • Rp</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                <div className="bidang">
                  <label className="label"><span>No. Faktur</span><span className="petunjuk text-blue-600">Otomatis</span></label>
                  <div className="relative">
                    <input readOnly value={p.nomorBerikut} className="isian isian-kecil mono" />
                    <Ikon nama="lock" className="absolute right-2 top-1.5 !text-[16px] text-slate-400" />
                  </div>
                </div>
                <div className="bidang">
                  <label className="label">Tanggal Transaksi</label>
                  <input readOnly type="date" value={p.tanggal} className="isian isian-kecil" />
                </div>
                <div className="bidang">
                  <label className="label" htmlFor={pj ? "jatuhTempo" : undefined}><span>Jatuh Tempo</span><span className="petunjuk">{p.terminHari} hari</span></label>
                  {pj ? (
                    <input id="jatuhTempo" type="date" name="jatuhTempo" defaultValue={p.jatuhTempo} min={p.tanggal} className="isian isian-kecil" />
                  ) : (
                    <input readOnly type="date" value={p.jatuhTempo} className="isian isian-kecil" />
                  )}
                </div>
                <div className="bidang sm:col-span-2">
                  <label className="label">
                    <span>{teks.rekanan}</span>
                    <span className="petunjuk text-emerald-600 flex items-center gap-0.5"><Ikon nama="verified" className="!text-[14px]" /> dari pesanan</span>
                  </label>
                  <input readOnly value={`${p.rekanan.kode} • ${p.rekanan.nama}`} className="isian isian-kecil" />
                </div>
                <div className="bidang">
                  <label className="label"><span>{teks.akunLawan}</span><span className="petunjuk">Peta Akun</span></label>
                  <div className="relative">
                    <input readOnly value={p.pemetaan?.akunLawan ?? "Belum dipetakan"} className={`isian isian-kecil ${p.pemetaan ? "" : "!text-rose-600"}`} />
                    <Ikon nama="hub" className="absolute right-2 top-1.5 !text-[16px] text-slate-400" />
                  </div>
                </div>
              </div>
            </section>

            <section className="kartu kartu-tabel">
              <div className="kepala-kartu">
                <div className="flex flex-wrap items-center gap-2">
                  <Ikon nama="format_list_bulleted" className="!text-[20px] text-blue-600" />
                  <h2 className="judul-kartu !text-[15px]">Daftar Barang &amp; Jasa Terfaktur</h2>
                  <span className="lencana lencana-slate">{hitung.banyakBaris} baris</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsian(p.daftarBaris.map((b) => ({ barangId: b.barangId, jumlah: b.sisa, harga: b.harga })))}
                  className="tombol tombol-lembut tombol-kecil text-blue-600"
                >
                  <Ikon nama="inventory_2" className="!text-[16px]" /> Isi semua sisa pesanan
                </button>
              </div>
              <div className="bungkus-tabel">
                <table className="tabel min-w-[38rem]">
                  <thead>
                    <tr>
                      <th className="w-8 text-center">#</th>
                      <th>Kode &amp; Nama Barang / Jasa</th>
                      <th className="text-right">Sisa / Pesanan</th>
                      <th className="text-right w-24">Kuantitas Faktur</th>
                      <th className="text-center w-14">Satuan</th>
                      {event && <th className="text-right w-20">Frek</th>}
                      <th className="text-right w-24">Harga</th>
                      <th className="text-right w-28">Total (Rp)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.daftarBaris.map((b, i) => {
                      const r = isian[i];
                      const salah = r.jumlah < 0 || r.jumlah > b.sisa;
                      // mode event: judul seksi disisipkan saat seksi berganti (D2 §7.4)
                      const judulSeksi = event && b.bagian && b.bagian !== p.daftarBaris[i - 1]?.bagian ? b.bagian : null;
                      return (
                        <Fragment key={b.id}>
                        {judulSeksi && (
                          <tr>
                            <td colSpan={8} className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">{judulSeksi}</td>
                          </tr>
                        )}
                        <tr>
                          <td className="text-center mono text-slate-400">{i + 1}</td>
                          <td>
                            <div className="text-[13px] font-semibold text-slate-900">{b.nama}</div>
                            <div className="mono text-slate-500">{b.kode}</div>
                          </td>
                          <td className="text-right angka whitespace-nowrap">
                            {format(b.sisa)} <span className="text-slate-400">/ {format(b.jumlahDipesan)}</span>
                          </td>
                          <td className="text-right">
                            <input
                              type="number"
                              min={0}
                              max={b.sisa}
                              step="0.01"
                              value={r.jumlah}
                              onChange={(e) => ubahJumlah(i, Number(e.target.value))}
                              className={`isian isian-kecil w-20 text-right angka ${salah ? "!border-rose-500" : ""}`}
                              aria-invalid={salah}
                            />
                          </td>
                          <td className="text-center mono text-slate-500">{b.satuan}</td>
                          {event && (
                            <td className="text-right angka whitespace-nowrap">
                              {format(b.frekuensi ?? 1)}
                              {b.satuanFrekuensi && <span className="text-slate-400"> {b.satuanFrekuensi}</span>}
                            </td>
                          )}
                          <td className="text-right angka">{format(b.harga)}</td>
                          <td className="text-right angka font-semibold text-slate-900">{format(pj ? nilaiBarisKlien({ jumlah: r.jumlah, harga: r.harga, frekuensi: b.frekuensi }) : r.jumlah * r.harga)}</td>
                        </tr>
                        </Fragment>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={event ? 7 : 6} className="text-right text-xs uppercase tracking-wider text-slate-500">Subtotal</td>
                      <td className="text-right angka">{format(hitung.subtotal)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>

            <section className="kartu">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[13px] font-semibold text-slate-900 flex items-center gap-2">
                  <Ikon nama="alt_route" className="!text-[18px] text-blue-600" />
                  Alur Terhubung ({teks.alur})
                </h3>
                <span className="petunjuk text-emerald-600">Tautan dokumen tervalidasi</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="ubin flex flex-col gap-1">
                  <span className="petunjuk">1. Pesanan</span>
                  <NomorDokumen nomor={p.pesanan.nomor} />
                  <span className="text-[11px] text-slate-500">{tanggalId(p.pesanan.tanggal)} · <LencanaStatus status={p.pesanan.status} /></span>
                </div>
                <div className="ubin flex flex-col gap-1">
                  <span className="petunjuk">2. {teks.sebelumnya}</span>
                  {p.dokumenSebelumnya.length ? (
                    p.dokumenSebelumnya.map((d) => (
                      <span key={d.nomor} className="flex items-center gap-2 text-[12px]">
                        <NomorDokumen nomor={d.nomor} /> <span className="text-slate-400">{tanggalId(d.tanggal)}</span>
                      </span>
                    ))
                  ) : (
                    <span className="text-[12px] text-amber-600 font-medium">Belum ada. Faktur boleh mendahului</span>
                  )}
                </div>
                <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200 flex flex-col gap-1">
                  <span className="petunjuk text-blue-700">3. Faktur (tahap ini)</span>
                  <span className="mono font-bold text-slate-900">{p.nomorBerikut}</span>
                  <span className="text-[11px] text-blue-700">Sedang dibuat</span>
                </div>
              </div>
            </section>

            {pj && (
              <details className="kartu">
                <summary className="cursor-pointer text-[13px] font-semibold text-slate-900">Tampilan cetak (opsional)</summary>
                <p className="petunjuk mt-2 mb-3">Terisi dari pesanan. Ubah bila faktur perlu teks atau kop lain.</p>
                <IsianTeksDokumen jenis="faktur" nilai={pj.teks.nilai} daftarKop={pj.teks.daftarKop} nomorOtomatis={pj.nomorOtomatis} awalan="faktur" />
              </details>
            )}
          </div>

          {/* Kanan */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <section className="kartu" data-leo="ringkasan-faktur">
              <div className="kepala-kartu">
                <div className="flex items-center gap-2">
                  <Ikon nama="calculate" className="!text-[20px] text-blue-600" />
                  <h2 className="judul-kartu !text-[15px]">Ringkasan Finansial</h2>
                </div>
                <span className={`lencana ${hitung.ppn > 0 ? "lencana-blue" : "lencana-slate"}`}>{hitung.ppn > 0 ? `PPN ${ppnPersen}%` : "Tanpa PPN"}</span>
              </div>
              <div className="flex flex-col gap-2 text-[13px]">
                <div className="flex justify-between text-slate-500"><span>Subtotal ({hitung.banyakBaris} baris)</span><span className="angka text-slate-900">Rp {format(hitung.subtotal)}</span></div>
                <div className="flex justify-between items-center text-slate-500">
                  <label htmlFor="diskonFaktur">Diskon</label>
                  {pj ? (
                    <span className="flex items-center gap-1">
                      <select
                        value={diskonIsian?.jenis ?? pj.diskon.jenis}
                        onChange={(e) => setDiskonIsian({ jenis: e.target.value as JenisNilaiKlien, nilai: diskonIsian?.nilai ?? "0" })}
                        className="isian isian-kecil w-auto"
                        aria-label="Jenis diskon"
                      >
                        <option value="NOMINAL">Rp</option>
                        <option value="PERSEN">%</option>
                      </select>
                      <input
                        id="diskonFaktur"
                        type="number"
                        min={0}
                        step="0.01"
                        value={diskonIsian ? diskonIsian.nilai : pj.diskon.jenis === "PERSEN" ? pj.diskon.nilai : hitung.diskon}
                        onChange={(e) => setDiskonIsian({ jenis: diskonIsian?.jenis ?? pj.diskon.jenis, nilai: e.target.value })}
                        className="isian isian-kecil w-28 text-right"
                        aria-label="Diskon faktur"
                      />
                    </span>
                  ) : adalahPenjualan ? (
                    <input
                      id="diskonFaktur"
                      type="number"
                      min={0}
                      max={hitung.subtotal}
                      step="0.01"
                      value={diskonInput}
                      onChange={(e) => setDiskonInput(Number(e.target.value))}
                      className="isian isian-kecil w-32 text-right"
                      aria-label="Diskon faktur"
                    />
                  ) : (
                    <span className="angka text-slate-400">-</span>
                  )}
                </div>
                {pj && (
                  <div className="flex justify-between text-slate-500">
                    <span>{diskonIsian ? (
                      <button type="button" onClick={() => setDiskonIsian(null)} className="tombol-tautan text-xs">Pakai diskon pesanan</button>
                    ) : (
                      <span className="text-xs">{hitung.diskon > 0 ? "Diskon mengikuti pesanan" : ""}</span>
                    )}</span>
                    <span className="angka text-slate-900">{hitung.diskon > 0 ? `- Rp ${format(hitung.diskon)}` : ""}</span>
                  </div>
                )}
                {pj && (
                  <div className="flex justify-between text-slate-500"><span>{labelFee}</span><span className="angka text-slate-900">{hitung.fee > 0 ? `Rp ${format(hitung.fee)}` : "-"}</span></div>
                )}
                <div className="flex justify-between text-slate-500 pt-1 border-t border-dashed border-slate-200"><span className="font-semibold text-slate-900">Dasar Pengenaan Pajak</span><span className="angka font-semibold text-slate-900">Rp {format(hitung.dpp)}</span></div>
                <div className="flex justify-between items-center text-slate-500">
                  <span>PPN</span>
                  {p.pajak.pkp ? (
                    <span className="flex items-center gap-2">
                      <select value={ppnPersen} onChange={(e) => setPpnPersen(Number(e.target.value))} className="isian isian-kecil w-auto" aria-label="Tarif PPN">
                        {pj ? (
                          opsiPpn.map((t) => (
                            <option key={t} value={t}>
                              {t}%
                            </option>
                          ))
                        ) : (
                          <>
                            <option value={0}>0%</option>
                            <option value={p.pajak.tarif}>{p.pajak.tarif}%</option>
                          </>
                        )}
                      </select>
                      <span className="angka text-slate-900">Rp {format(hitung.ppn)}</span>
                    </span>
                  ) : (
                    <span className="angka text-slate-400">non-PKP</span>
                  )}
                </div>
                {p.pajak.pkp && pj?.ppnPesananNol && ppnPersen !== 0 && (
                  <p className="text-[12px] text-amber-700" role="note">
                    PPN pesanan ini tercatat 0%. Pesanan lama juga bernilai 0%, jadi tarif di atas mulai dari tarif perusahaan. Pilih 0% bila pesanan memang tanpa PPN.
                  </p>
                )}
                {daftarMataUang.length > 0 && (
                  <div className="mt-2 p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-col gap-2">
                    <div className="flex justify-between items-center gap-2">
                      <label htmlFor="pilihMataUang" className="teks-label">Mata uang transaksi</label>
                      <select
                        id="pilihMataUang"
                        value={mataUangId}
                        onChange={(e) => {
                          setMataUangId(e.target.value);
                          setKursInput(daftarMataUang.find((m) => m.id === e.target.value)?.kursTerakhir ?? 0);
                        }}
                        className="isian isian-kecil w-auto"
                      >
                        <option value="">IDR (rupiah)</option>
                        {daftarMataUang.map((m) => (
                          <option key={m.id} value={m.id}>{m.kode}</option>
                        ))}
                      </select>
                    </div>
                    {mataUangDipilih && (
                      <>
                        <div className="flex justify-between items-center gap-2">
                          <label htmlFor="kursDokumen" className="teks-label">Kurs 1 {mataUangDipilih.kode} = Rp</label>
                          <input
                            id="kursDokumen"
                            type="number"
                            min={0}
                            step="0.000001"
                            value={kursInput}
                            onChange={(e) => setKursInput(Number(e.target.value))}
                            className="isian isian-kecil w-32 text-right"
                            aria-label={`Kurs ${mataUangDipilih.kode}`}
                          />
                        </div>
                        <div className="flex justify-between text-slate-500">
                          <span>Nilai tagihan dalam {mataUangDipilih.kode}</span>
                          <span className="angka">{kursInput > 0 ? format(Math.round((hitung.total / kursInput) * 100) / 100) : "-"}</span>
                        </div>
                        <span className="petunjuk">
                          Baris faktur tetap diisi rupiah. Kurs ini disimpan di faktur (snapshot) dan dipakai untuk penilaian kembali piutang/hutang mata uang asing.
                        </span>
                      </>
                    )}
                  </div>
                )}
                <div className="mt-3 p-3 rounded-lg bg-blue-50/60 border border-blue-100 flex flex-col gap-1">
                  <div className="flex justify-between items-baseline">
                    <span className="teks-label">Total Nilai Tagihan</span>
                    <span className="petunjuk font-bold text-blue-600">Rp</span>
                  </div>
                  <div className="font-mono text-xl font-bold tracking-tight text-slate-900">Rp {format(hitung.total)}</div>
                </div>
                {adalahPenjualan && uangMukaTersedia > 0 && (
                  <div className="mt-2 p-3 rounded-lg bg-emerald-50/60 border border-emerald-100 flex flex-col gap-2">
                    <div className="flex justify-between items-center gap-2">
                      <label htmlFor="uangMukaDipakai" className="teks-label">Uang muka dipakai</label>
                      <input
                        id="uangMukaDipakai"
                        type="number"
                        min={0}
                        max={Math.min(uangMukaTersedia, hitung.total)}
                        step="0.01"
                        value={uangMukaInput}
                        onChange={(e) => setUangMukaInput(Number(e.target.value))}
                        className="isian isian-kecil w-32 text-right"
                        aria-label="Uang muka dipakai"
                      />
                    </div>
                    <div className="flex justify-between text-slate-500"><span>Tersedia dari pesanan</span><span className="angka">Rp {format(uangMukaTersedia)}</span></div>
                    <div className="flex justify-between font-semibold text-slate-900 pt-1 border-t border-dashed border-emerald-200"><span>Sisa piutang</span><span className="angka">Rp {format(hitung.piutang)}</span></div>
                  </div>
                )}
              </div>
            </section>

            <section className="kartu">
              <div className="flex items-start justify-between pb-2 mb-2 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-1.5">
                    <Ikon nama="balance" className="!text-[18px] text-blue-600" />
                    <h3 className="text-[13px] font-semibold text-slate-900">Pratinjau Jurnal Otomatis</h3>
                  </div>
                  <span className="petunjuk">Dicatat bersama faktur dalam 1 transaksi</span>
                </div>
                <span className={`lencana ${seimbang ? "lencana-emerald" : "lencana-rose"}`}>
                  <Ikon nama="done_all" className="!text-[14px]" /> {seimbang ? "Seimbang" : "Tidak seimbang"}
                </span>
              </div>
              <div className="rounded border border-slate-200 overflow-hidden">
                <table className="tabel-polos text-[11px]">
                  <thead>
                    <tr>
                      <th>Akun</th>
                      <th className="text-right">Debit</th>
                      <th className="text-right">Kredit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {barisJurnalPratinjau.map((r) => (
                      <tr key={r.akun + r.catatan}>
                        <td>
                          <div className="font-semibold text-slate-900">{r.akun}</div>
                          <div className="text-[10px] text-slate-500">{r.catatan}</div>
                        </td>
                        <td className="text-right angka text-emerald-600">{r.debit ? format(r.debit) : "-"}</td>
                        <td className="text-right angka text-rose-600">{r.kredit ? format(r.kredit) : "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 font-bold">
                      <td>Total (Σ)</td>
                      <td className="text-right angka text-emerald-600">{format(totalDebit)}</td>
                      <td className="text-right angka text-rose-600">{format(totalKredit)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>

            <section className="kartu">
              <h3 className="text-[13px] font-semibold text-slate-900 flex items-center gap-1.5 mb-3">
                <Ikon nama="shield" className="!text-[18px] text-blue-600" /> Pengaman &amp; Validasi
              </h3>
              <div className="space-y-2 text-[13px]">
                {pengaman.map((g) => (
                  <div key={g.teks} className="flex items-start gap-2 text-slate-700">
                    <Ikon nama={g.ok ? "check_circle" : "cancel"} className={`!text-[18px] mt-px ${g.ok ? "text-emerald-500" : "text-rose-500"}`} />
                    <span>{g.teks}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </fieldset>
    </form>
  );
}
