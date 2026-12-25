import Link from "next/link";
import { db } from "@/lib/db";
import { punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { D, type Desimal } from "@/lib/uang";
import { NAMA_TANPA_KATEGORI, type RingkasanKeuangan } from "@/lib/keuanganProyek";
import { siapkanKategoriBawaanFormulir } from "@/lib/aksi/kategoriAnggaran";
import FormulirAksi from "@/komponen/FormulirAksi";
import Ikon from "@/komponen/ui/Ikon";
import { Rp } from "@/komponen/ui/Lencana";
import BilahPersen from "@/komponen/ui/BilahPersen";
import AngkaMargin from "@/komponen/proyek/AngkaMargin";

const pct = (v: Desimal | null) => (v === null ? null : Number(v.toString()));

export async function TabRingkasan({ r, pengguna }: { r: RingkasanKeuangan; pengguna: PenggunaSesi }) {
  const ubahKategori = punyaHak(pengguna, "kategori-anggaran.ubah");
  const adaKategori = (await db.kategoriAnggaran.count()) > 0;
  const adaTanpaKategori = r.kategori.some((k) => k.kategoriId === null && k.nama === NAMA_TANPA_KATEGORI);
  const total = r.kategori.reduce((t, k) => ({ rencana: t.rencana.plus(k.rencana), aktual: t.aktual.plus(k.aktual) }), { rencana: D(0), aktual: D(0) });
  return (
    <section className="space-y-4">
      {!adaKategori && (
        <div role="status" className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 flex flex-wrap items-center gap-3">
          <span>Kategori anggaran belum disiapkan.</span>
          {ubahKategori && (
            <FormulirAksi aksi={siapkanKategoriBawaanFormulir} pesanSukses="Kategori bawaan disiapkan." className="inline">
              <button type="submit" className="tombol tombol-garis tombol-kecil">
                <Ikon nama="category" className="!text-[16px]" />
                Siapkan kategori bawaan
              </button>
            </FormulirAksi>
          )}
        </div>
      )}
      <div className="kartu kartu-tabel">
        <div className="bungkus-tabel">
          <table className="tabel min-w-[48rem]">
            <thead>
              <tr>
                <th>Kategori</th>
                <th className="text-right">Anggaran</th>
                <th className="text-right">Realisasi</th>
                <th className="text-right">Sisa</th>
                <th>Terpakai</th>
                <th>Catatan</th>
              </tr>
            </thead>
            <tbody>
              {r.kategori.length === 0 ? (
                <tr>
                  <td colSpan={6} className="kosong">
                    Belum ada anggaran maupun biaya untuk dibandingkan.
                  </td>
                </tr>
              ) : (
                r.kategori.map((k) => (
                  <tr key={k.kategoriId ?? "tanpa"}>
                    <td className="font-semibold text-slate-800">{k.nama}</td>
                    <td className="text-right">
                      <Rp nilai={k.rencana} />
                    </td>
                    <td className="text-right">
                      <Rp nilai={k.aktual} />
                    </td>
                    <td className="text-right">
                      <AngkaMargin nilai={k.sisa} />
                    </td>
                    <td>
                      <BilahPersen persen={pct(k.persenTerpakai)} lebih={k.lebih} />
                    </td>
                    <td>
                      {k.lebih && <span className="lencana lencana-rose">Lebih anggaran</span>}
                      {k.tanpaAnggaran && <span className="lencana lencana-amber">Tanpa anggaran</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {r.kategori.length > 0 && (
              <tfoot>
                <tr>
                  <th className="text-left">Total</th>
                  <th className="text-right">
                    <Rp nilai={total.rencana} />
                  </th>
                  <th className="text-right">
                    <Rp nilai={total.aktual} />
                  </th>
                  <th className="text-right">
                    <AngkaMargin nilai={total.rencana.minus(total.aktual)} />
                  </th>
                  <th colSpan={2} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
      {adaTanpaKategori && (
        <p className="petunjuk">
          Akun beban yang belum dipetakan ke kategori masuk ke {NAMA_TANPA_KATEGORI}. Atur di{" "}
          {ubahKategori ? (
            <Link href="/pengaturan/kategori-anggaran" className="tombol-tautan">
              Pengaturan › Kategori Anggaran Proyek
            </Link>
          ) : (
            "Pengaturan › Kategori Anggaran Proyek"
          )}
          .
        </p>
      )}
    </section>
  );
}
