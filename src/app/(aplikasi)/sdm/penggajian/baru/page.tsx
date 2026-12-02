import { wajibHak } from "@/lib/otentikasi";
import { daftarAkunKasBank } from "@/lib/baganAkun";
import { akunGajiBawaan } from "@/lib/sdm";
import { siapkanGajiBulanan } from "@/lib/penggajianSiapkan";
import { daftarProyekAktif } from "@/lib/proyek";
import { buatGajiBulananFormulir, pratinjauGajiBulanan } from "@/lib/aksi/penggajian";
import { PERINGATAN_TANPA_EVENT } from "@/lib/verifikasi";
import FormulirAksi from "@/komponen/FormulirAksi";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import EditorGajiBulanan from "@/komponen/sdm/EditorGajiBulanan";
import Link from "next/link";
import { bulanIniWib, hariIniWib } from "@/lib/waktu";
import KolomPerusahaan from "@/komponen/KolomPerusahaan";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import { db } from "@/lib/db";
import { PERUSAHAAN_UTAMA, daftarPerusahaanTerakses, lingkupPerusahaan, perusahaanFormulir } from "@/lib/perusahaan";

export default async function HalamanPenggajianBaru({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await wajibHak("penggajian.buat");
  // Satu proses gaji = karyawan satu perusahaan (D1 §2.4.3, KONTRAK-TAMBAHAN P18). Lingkup satu perusahaan aktif:
  // perusahaan lingkup (utama hanya isian tersembunyi, pola formulir halaman lama). Gabungan dan lingkup arsip:
  // pemilih perusahaan (GET ?perusahaan=) dulu, supaya daftar karyawan, akun kas, dan event yang terisi awal milik
  // perusahaan itu saja. Server tetap memvalidasi (pastikanKaryawanMilik, pastikanAkunMilik).
  const [lingkup, semuaPerusahaan, sp] = await Promise.all([lingkupPerusahaan(), daftarPerusahaanTerakses(), searchParams]);
  const p = perusahaanFormulir(lingkup);
  const mentah = Array.isArray(sp.perusahaan) ? sp.perusahaan[0] : sp.perusahaan;
  const dipilih = p ? null : (semuaPerusahaan.find((x) => x.id === mentah) ?? null);
  const pf = p ?? dipilih?.id ?? null;
  const bulanIni = bulanIniWib();
  const hariIni = hariIniWib();
  const periodeMentah = Array.isArray(sp.periode) ? sp.periode[0] : sp.periode;
  const periode = periodeMentah && /^\d{4}-(0[1-9]|1[0-2])$/.test(periodeMentah) && periodeMentah <= bulanIni ? periodeMentah : bulanIni;
  const [daftarAkunKas, daftarProyek, gaji] = pf ? await Promise.all([daftarAkunKasBank(db, pf), daftarProyekAktif(db, pf), akunGajiBawaan()]) : [[], [], await akunGajiBawaan()];
  // baris awal dihitung dengan rumus yang sama dengan saat disimpan (src/lib/penggajianSiapkan.ts)
  let siap: Awaited<ReturnType<typeof pratinjauGajiBulanan>> | null = null;
  if (pf) {
    // tanpa isian: semua karyawan yang memenuhi syarat dengan isian bawaan
    try {
      const awal = await siapkanGajiBulanan(db, pf, periode);
      siap = await pratinjauGajiBulanan(pf, periode, awal.baris.map((b) => ({ karyawanId: b.karyawan.id, alpa: b.hasil.alpa, bulanTerakhir: b.hasil.metodePph === "PASAL17_TAHUNAN" })));
    } catch (e) {
      siap = { ok: false, galat: e instanceof Error ? e.message : String(e) };
    }
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <KepalaHalaman
        jejak={[{ label: "SDM" }, { label: "Penggajian", href: "/sdm/penggajian" }]}
        judul="Proses Gaji Baru"
        subjudul="Satu proses per bulan untuk karyawan inhouse dengan komponen gaji yang disetujui Owner. PPh 21 TER (bulan terakhir: Pasal 17 setahun), kasbon, dan honor event inhouse dihitung otomatis."
      />

      {!gaji.bebanGaji && (
        <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Akun Beban Gaji belum ada. Terapkan Bagan Akun Standar di Pengaturan → Bagan Akun Standar (akun 5-2100 Gaji Pokok), atau atur sendiri di Pengaturan → Pemetaan Akun → Pemetaan tambahan (&quot;bebanGaji&quot;).
        </div>
      )}

      {!p && (
        <form method="get" className="kartu flex flex-wrap items-end gap-3 max-w-2xl">
          <div className="bidang flex-1 min-w-[16rem]">
            <label className="label" htmlFor="pilih-perusahaan">Perusahaan *</label>
            <select id="pilih-perusahaan" name="perusahaan" required defaultValue={dipilih?.id ?? ""} className="isian">
              <option value="">Pilih perusahaan…</option>
              {semuaPerusahaan.map((x) => (
                <option key={x.id} value={x.id}>{`${x.kode} - ${x.nama}`}</option>
              ))}
            </select>
            <span className="petunjuk">
              {lingkup.perusahaan && !lingkup.perusahaan.aktif ? `${lingkup.perusahaan.nama} sudah diarsipkan. ` : ""}
              Satu proses gaji untuk karyawan satu perusahaan.{" "}
              {dipilih ? `Formulir di bawah untuk ${dipilih.nama}. Ganti perusahaan lalu tekan Tampilkan karyawan.` : "Karyawan, akun kas, dan event di bawah mengikuti perusahaan yang dipilih."}
            </span>
          </div>
          <button type="submit" className="tombol tombol-garis">Tampilkan karyawan</button>
        </form>
      )}

      {pf && (
        <form method="get" className="kartu flex flex-wrap items-end gap-3 max-w-2xl">
          {dipilih && <input type="hidden" name="perusahaan" value={dipilih.id} />}
          <div className="bidang">
            <label className="label" htmlFor="pilih-periode">Periode *</label>
            <input id="pilih-periode" name="periode" type="month" required defaultValue={periode} max={bulanIni} className="isian" />
          </div>
          <button type="submit" className="tombol tombol-garis">Hitung periode ini</button>
          <Link href="/sdm/komponen-gaji" className="tombol tombol-garis">Komponen Gaji</Link>
        </form>
      )}

      {siap && !siap.ok && <div className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{siap.galat}</div>}
      {siap?.ok && siap.peringatan.length > 0 && (
        <ul className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 list-disc pl-6">
          {siap.peringatan.map((p) => <li key={p}>{p}</li>)}
        </ul>
      )}

      {pf && siap?.ok && (
      <FormulirAksi
        aksi={buatGajiBulananFormulir}
        className="kartu grid grid-cols-1 md:grid-cols-2 gap-4"
        verifikasi={{ judul: "Periksa proses gaji", peringatan: [PERINGATAN_TANPA_EVENT] }}
      >
        {dipilih ? (
          // tinjauan P18 R2: perusahaan formulir tampil di dalam formulir, supaya tidak tertukar dengan pemilih di atas
          <>
            <div className="bidang">
              <input type="hidden" name="perusahaanId" value={dipilih.id} />
              <span className="label">Perusahaan</span>
              <div className="isian flex items-center gap-2 bg-slate-50 text-slate-700" aria-readonly="true">
                <LencanaPerusahaan kode={dipilih.kode} warna={dipilih.warna} />
                <span className="truncate">{dipilih.nama}</span>
              </div>
            </div>
            <div className="hidden md:block" />
          </>
        ) : lingkup.perusahaanId === PERUSAHAAN_UTAMA ? (
          <input type="hidden" name="perusahaanId" value={pf} />
        ) : (
          <>
            <KolomPerusahaan lingkup={lingkup} daftar={semuaPerusahaan} />
            <div className="hidden md:block" />
          </>
        )}
        <div className="bidang">
          <span className="label">Periode</span>
          <input type="hidden" name="periode" value={periode} />
          <div className="isian bg-slate-50 text-slate-700 mono" aria-readonly="true">{periode}</div>
          <span className="petunjuk">Satu proses per bulan; koreksi = batalkan lalu proses ulang.</span>
        </div>
        <div className="bidang">
          <label className="label" htmlFor="tanggal">Tanggal pembayaran *</label>
          <input id="tanggal" name="tanggal" type="date" required defaultValue={hariIni} max={hariIni} className="isian" />
        </div>
        <div className="bidang">
          <label className="label" htmlFor="akunKasId">Dibayar dari *</label>
          <select id="akunKasId" name="akunKasId" required className="isian">
            <option value="">-</option>
            {daftarAkunKas.map((a) => (
              <option key={a.id} value={a.id}>{a.kode} - {a.nama}</option>
            ))}
          </select>
        </div>
        <div className="bidang">
          <label className="label" htmlFor="proyekId">Proyek / Event</label>
          <select id="proyekId" name="proyekId" className="isian" defaultValue="">
            <option value="">Tanpa event</option>
            {daftarProyek.map((p) => (
              <option key={p.id} value={p.id}>{p.kode} - {p.nama}</option>
            ))}
          </select>
          <span className="petunjuk">Isi bila gaji ini seluruhnya beban satu event (mis. kru lepas khusus event itu).</span>
        </div>
        <div className="bidang md:col-span-2">
          <label className="label" htmlFor="keterangan">Keterangan</label>
          <input id="keterangan" name="keterangan" className="isian" placeholder="mis. Gaji bulan berjalan" />
        </div>

        <EditorGajiBulanan key={`${pf}-${periode}`} perusahaanId={pf} bulan={periode} barisAwal={siap.baris} />

        <div className="md:col-span-2">
          <button type="submit" className="tombol tombol-utama">
            Proses Gaji
          </button>
        </div>
      </FormulirAksi>
      )}
    </div>
  );
}
