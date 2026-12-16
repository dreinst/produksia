import type { ReactNode } from "react";
import Link from "next/link";
import { db } from "@/lib/db";
import { idPerusahaanTerakses } from "@/lib/perusahaan";
import { wajibHak } from "@/lib/otentikasi";
import { punyaHak } from "@/lib/hakAkses";
import { periksaKonsistensiPerusahaan, periksaKonsumsiSj, periksaSinkron, type HasilSinkron, type Perbandingan } from "@/lib/sinkron";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import Ikon from "@/komponen/ui/Ikon";
import { periksaSubledgerGaji, type BarisSubledger } from "@/lib/integritasGaji";
import { periksaTanpaProyekNegatif } from "@/lib/alokasiBiaya";

const KOLOM: { kunci: Exclude<keyof HasilSinkron, "pemetaanAda" | "seimbang" | "totalDebit" | "totalKredit">; label: string }[] = [
  { kunci: "persediaan", label: "Persediaan" },
  { kunci: "piutang", label: "Piutang" },
  { kunci: "hutang", label: "Hutang" },
  { kunci: "barangBelumDitagih", label: "Barang belum ditagih" },
  { kunci: "barangTerkirim", label: "Barang terkirim" },
  { kunci: "uangMuka", label: "Uang muka" },
  { kunci: "hutangMitra", label: "Hutang mitra" },
];

function Cocok() {
  return (
    <span className="relative inline-flex text-emerald-600" title="Cocok">
      <Ikon nama="check_circle" className="!text-[18px]" />
      <span className="sr-only">Cocok</span>
    </span>
  );
}

function SelPerbandingan({ hasil }: { hasil: Perbandingan }) {
  if (hasil.sinkron) return <Cocok />;
  return <span className="angka font-semibold text-rose-700" title={`Buku besar ${Number(hasil.bukuBesar).toLocaleString("id-ID")}, dokumen ${Number(hasil.dokumen).toLocaleString("id-ID")}`}>Rp {Number(hasil.selisih).toLocaleString("id-ID")}</span>;
}

function BarisSinkron({ label, hasil, tebal }: { label: ReactNode; hasil: HasilSinkron | null; tebal?: boolean }) {
  if (!hasil) {
    return (
      <tr className={tebal ? "bg-slate-50/70 font-semibold" : undefined}>
        <td>{label}</td>
        <td colSpan={KOLOM.length + 1} className="text-rose-700">Gagal diperiksa, lihat log server</td>
      </tr>
    );
  }
  return (
    <tr className={tebal ? "bg-slate-50/70 font-semibold" : undefined}>
      <td>{label}</td>
      <td className="text-center">
        {hasil.seimbang ? <Cocok /> : <span className="angka font-semibold text-rose-700">Rp {Number(hasil.totalDebit.minus(hasil.totalKredit)).toLocaleString("id-ID")}</span>}
      </td>
      {hasil.pemetaanAda ? (
        KOLOM.map((k) => (
          <td key={k.kunci} className="text-center">
            <SelPerbandingan hasil={hasil[k.kunci]} />
          </td>
        ))
      ) : (
        <td colSpan={KOLOM.length} className="text-amber-700">Pemetaan akun belum diatur</td>
      )}
    </tr>
  );
}

/** Jalankan satu pemeriksaan; galatnya dicetak ke log server dan hasilnya null, supaya baris lain tetap tampil. */
async function cobaPeriksa<T>(nama: string, kerja: () => Promise<T>): Promise<T | null> {
  try {
    return await kerja();
  } catch (e) {
    console.error(`[integritas] pemeriksaan ${nama} gagal`, e);
    return null;
  }
}

/**
 * Integritas per perusahaan (D1 §7.2, R4, R6): periksaSinkron untuk tiap perusahaan aktif dan perusahaan arsip yang
 * punya jurnal, lalu gabungan; plus periksaKonsistensiPerusahaan yang dihitung langsung (tanpa simpanan beranda) dan
 * invarian catatan konsumsi surat jalan (periksaKonsumsiSj, tinjauan perbaikan P27 R4).
 * Biaya periksaSinkron dikali jumlah perusahaan, jadi hanya dijalankan di halaman ini. Pemeriksaan dijalankan satu
 * per satu (paralelisme di dalam satu periksaSinkron sudah cukup mengisi pool koneksi), dan galat satu pemeriksaan
 * hanya menandai barisnya (tinjauan P19 temuan 1).
 */
export default async function HalamanIntegritasPerusahaan() {
  const pengguna = await wajibHak("buku-besar.lihat");
  // tautan ke Perusahaan & Pajak hanya untuk yang boleh membukanya (ADMIN punya buku-besar.lihat tanpa pengaturan.tulis)
  const bolehPengaturan = punyaHak(pengguna, "pengaturan.tulis");
  // pengguna dengan akses terbatas hanya melihat perusahaannya; pemeriksaan gabungan dan lintas perusahaan (yang bisa
  // menyebut nomor dokumen perusahaan lain) hanya untuk akses semua perusahaan (temuan tinjau T1 no. 1)
  const terakses = await idPerusahaanTerakses();
  const aksesPenuh = !terakses;
  const daftar = await db.perusahaan.findMany({
    where: { OR: [{ aktif: true }, { jurnal: { some: {} } }], ...(terakses ? { id: { in: terakses } } : {}) },
    orderBy: [{ urutan: "asc" }, { nama: "asc" }],
    select: { id: true, kode: true, nama: true, warna: true, aktif: true },
  });
  const perPerusahaan: (HasilSinkron | null)[] = [];
  for (const p of daftar) perPerusahaan.push(await cobaPeriksa(`sinkron ${p.kode}`, () => periksaSinkron(db, { perusahaanId: p.id })));
  const gabungan = aksesPenuh ? await cobaPeriksa("sinkron gabungan", () => periksaSinkron(db)) : null;
  const konsistensi = aksesPenuh ? await cobaPeriksa("konsistensi perusahaan", () => periksaKonsistensiPerusahaan(db)) : null;
  const konsumsiSj = aksesPenuh ? await cobaPeriksa("catatan konsumsi surat jalan", () => periksaKonsumsiSj(db)) : null;
  const subledger: (BarisSubledger[] | null)[] = [];
  for (const p of daftar) subledger.push(await cobaPeriksa(`subledger gaji ${p.kode}`, () => periksaSubledgerGaji(db, p.id)));
  const subledgerGabungan = aksesPenuh ? await cobaPeriksa("subledger gaji gabungan", () => periksaSubledgerGaji(db)) : null;
  // tinjauan akhir no. 2: akun beban yang sudah dialokasikan ke proyek tidak boleh bersaldo tanpa proyek negatif
  const tanpaProyekNegatif = await cobaPeriksa("beban tanpa proyek negatif", async () => {
    const temuan = await periksaTanpaProyekNegatif(db, daftar.map((p) => p.id));
    const akun = await db.akun.findMany({ where: { id: { in: temuan.map((t) => t.akunId) } }, select: { id: true, kode: true, nama: true } });
    return temuan.map((t) => ({ ...t, akun: akun.find((a) => a.id === t.akunId), perusahaan: daftar.find((p) => p.id === t.perusahaanId) }));
  });
  const kolomSubledger = (subledgerGabungan ?? subledger.find((x) => x) ?? []).map((b) => ({ kunci: b.kunci, label: b.label, kode: b.kode }));

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={
          bolehPengaturan
            ? [{ label: "Pengaturan" }, { label: "Perusahaan & Pajak", href: "/pengaturan/perusahaan" }, { label: "Integritas" }]
            : [{ label: "Dashboard", href: "/" }, { label: "Integritas" }]
        }
        judul="Integritas per Perusahaan"
        subjudul="Kecocokan buku besar dengan dokumen dan stok untuk tiap perusahaan, plus pemeriksaan bahwa setiap dokumen, jurnal, dan rujukannya berada di perusahaan yang sama."
        aksi={<Link href={bolehPengaturan ? "/pengaturan/perusahaan" : "/"} className="tombol tombol-garis">Kembali</Link>}
      />

      <div className="kartu kartu-tabel">
        <div className="kepala-kartu">
          <div>
            <h2 className="judul-kartu">Buku besar dan dokumen</h2>
            <p className="subjudul-kartu">Tanda centang berarti cocok (toleransi Rp 1 per pemeriksaan). Angka merah adalah selisih buku besar dikurangi dokumen.</p>
          </div>
        </div>
        <div className="bungkus-tabel">
          <table className="tabel min-w-[58rem]">
            <thead>
              <tr>
                <th>Perusahaan</th>
                <th className="text-center">Jurnal seimbang</th>
                {KOLOM.map((k) => (
                  <th key={k.kunci} className="text-center">{k.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {daftar.map((p, i) => (
                <BarisSinkron
                  key={p.id}
                  hasil={perPerusahaan[i]}
                  label={
                    <span className="flex flex-wrap items-center gap-2">
                      <LencanaPerusahaan kode={p.kode} warna={p.warna} nama={p.nama} />
                      <span>{p.nama}</span>
                      {!p.aktif && <span className="lencana lencana-slate">Diarsipkan</span>}
                    </span>
                  }
                />
              ))}
              {aksesPenuh && <BarisSinkron label="Gabungan" hasil={gabungan} tebal />}
            </tbody>
          </table>
        </div>
      </div>

      <div className="kartu kartu-tabel">
        <div className="kepala-kartu">
          <div>
            <h2 className="judul-kartu">Subledger penggajian</h2>
            <p className="subjudul-kartu">Saldo akun dibandingkan dengan dokumen sumbernya: penggajian dan honor event yang disetujui, pelunasan honor, serta kas masuk dan kas keluar (setoran pajak, kasbon). Jurnal umum ke akun ini muncul sebagai selisih.</p>
          </div>
        </div>
        <div className="bungkus-tabel">
          <table className="tabel min-w-[44rem]">
            <thead>
              <tr>
                <th>Perusahaan</th>
                {kolomSubledger.map((k) => (
                  <th key={k.kunci} className="text-center">
                    {k.label}
                    {k.kode && <span className="block text-xs font-normal text-slate-500 mono">{k.kode}</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...daftar.map((p, i) => ({ id: p.id, label: <span className="flex flex-wrap items-center gap-2"><LencanaPerusahaan kode={p.kode} warna={p.warna} nama={p.nama} /><span>{p.nama}</span></span>, hasil: subledger[i], tebal: false })), ...(aksesPenuh ? [{ id: "gabungan", label: <span>Gabungan</span>, hasil: subledgerGabungan, tebal: true }] : [])].map((r) => (
                <tr key={r.id} className={r.tebal ? "bg-slate-50/70 font-semibold" : undefined}>
                  <td>{r.label}</td>
                  {!r.hasil ? (
                    <td colSpan={Math.max(1, kolomSubledger.length)} className="text-rose-700">Gagal diperiksa, lihat log server</td>
                  ) : (
                    r.hasil.map((b) => (
                      <td key={b.kunci} className="text-center">
                        {!b.kode ? (
                          <span className="text-amber-700 text-sm">Akun belum ada</span>
                        ) : b.sinkron ? (
                          <span className="inline-flex flex-col items-center gap-0.5">
                            <Cocok />
                            <span className="angka text-xs text-slate-500">Rp {Number(b.bukuBesar).toLocaleString("id-ID")}</span>
                          </span>
                        ) : (
                          <span className="angka font-semibold text-rose-700" title={`Buku besar ${Number(b.bukuBesar).toLocaleString("id-ID")}, dokumen ${Number(b.dokumen).toLocaleString("id-ID")}`}>
                            Rp {Number(b.selisih).toLocaleString("id-ID")}
                          </span>
                        )}
                      </td>
                    ))
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="kartu space-y-3">
        <div>
          <h2 className="judul-kartu">Beban tanpa proyek negatif</h2>
          <p className="subjudul-kartu">Akun beban yang pernah dipindah ke proyek lewat Alokasi Biaya Proyek. Saldo bagian tanpa proyek, dihitung sejak 1 Januari, tidak boleh negatif di tanggal mana pun dalam tahun itu.</p>
        </div>
        {!tanpaProyekNegatif ? (
          <p className="flex items-center gap-2 text-sm font-semibold text-rose-700">
            <Ikon nama="error" className="!text-[18px]" />
            Gagal diperiksa, lihat log server
          </p>
        ) : tanpaProyekNegatif.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-emerald-700">
            <Ikon nama="check_circle" className="!text-[18px]" />
            Tidak ada beban tanpa proyek yang negatif
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 text-sm">
            {tanpaProyekNegatif.map((t) => (
              <li key={`${t.perusahaanId}-${t.akunId}-${t.tahun}`} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
                <span className="min-w-0 text-rose-700">
                  {t.perusahaan?.kode ?? t.perusahaanId} · {t.akun ? `${t.akun.kode} ${t.akun.nama}` : t.akunId} · tahun {t.tahun}
                </span>
                <span className="angka font-semibold text-rose-700">Rp {Number(t.saldo).toLocaleString("id-ID")}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {aksesPenuh && (
        <>
        <div className="kartu space-y-3">
          <div>
            <h2 className="judul-kartu">Konsistensi perusahaan</h2>
            <p className="subjudul-kartu">Jumlah data yang perusahaannya tidak cocok dengan jurnal, induk, akun, gudang, proyek, barang, karyawan, atau data yang dilampirinya. Semua harus 0.</p>
          </div>
          {!konsistensi ? (
            <p className="flex items-center gap-2 text-sm font-semibold text-rose-700">
              <Ikon nama="error" className="!text-[18px]" />
              Gagal diperiksa, lihat log server
            </p>
          ) : konsistensi.konsisten ? (
            <p className="flex items-center gap-2 text-sm text-emerald-700">
              <Ikon nama="check_circle" className="!text-[18px]" />
              Semua dokumen dan jurnal konsisten per perusahaan
            </p>
          ) : (
            <p className="flex items-center gap-2 text-sm font-semibold text-rose-700">
              <Ikon nama="error" className="!text-[18px]" />
              {konsistensi.total} temuan
            </p>
          )}
          {konsistensi && (
            <ul className="divide-y divide-slate-100 text-sm">
              {konsistensi.rincian.map((r) => (
                <li key={r.kode} className="flex items-center justify-between gap-3 py-2">
                  <span className={r.jumlah > 0 ? "text-rose-700" : "text-slate-600"}>{r.label}</span>
                  <span className={`angka ${r.jumlah > 0 ? "font-semibold text-rose-700" : "text-slate-500"}`}>{r.jumlah}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="kartu space-y-3">
          <div>
            <h2 className="judul-kartu">Catatan konsumsi surat jalan</h2>
            <p className="subjudul-kartu">Kecocokan faktur penjualan dengan baris surat jalan yang HPP-nya sudah diakui. Semua harus 0.</p>
          </div>
          {!konsumsiSj ? (
            <p className="flex items-center gap-2 text-sm font-semibold text-rose-700">
              <Ikon nama="error" className="!text-[18px]" />
              Pemeriksaan catatan konsumsi gagal, lihat log server
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {konsumsiSj.rincian.map((r) => (
                <li key={r.kode} className="flex items-center justify-between gap-3 py-2">
                  <span className={r.jumlah > 0 ? "text-rose-700" : "text-slate-600"}>
                    {r.label}
                    {r.contoh.length > 0 && <span className="block text-xs text-slate-500">Contoh dokumen: {r.contoh.join(", ")}</span>}
                  </span>
                  <span className={`angka ${r.jumlah > 0 ? "font-semibold text-rose-700" : "text-slate-500"}`}>{r.jumlah}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        </>
      )}
    </div>
  );
}
