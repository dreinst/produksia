import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { berAksesPenuh } from "@/lib/perusahaan";
import { KODE_GRADE, hitungHargaJualUsulan, isianMargin } from "@/lib/gradeEvent";
import { simpanMarginGradeFormulir } from "@/lib/aksi/gradeEvent";
import FormulirAksi from "@/komponen/FormulirAksi";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import IsianMargin from "@/komponen/pengaturan/IsianMargin";

/*
 * Pengaturan › Grade Event: margin yang dicari per grade A sampai D (src/lib/gradeEvent.ts). Halaman dan aksinya hanya
 * untuk pemegang grade-event.kelola (Superadmin dan Pemilik); peran lain dialihkan ke /tanpa-akses oleh wajibHak.
 * Margin berlaku untuk semua perusahaan, jadi hanya pengguna berakses penuh yang bisa menyimpan (seperti tarif PPh 21).
 * Mengubah margin tidak mengubah proyek yang sudah digrade; panel harga jual usulan di keuangan proyek dihitung ulang
 * saat dibuka.
 */

const CONTOH_BIAYA = 1_000_000;
const rp = (v: { toString(): string }) => `Rp ${Number(v.toString()).toLocaleString("id-ID")}`;
const waktu = (d: Date) => d.toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });

export default async function HalamanGradeEvent() {
  const pengguna = await wajibHak("grade-event.kelola");
  const [bolehUbah, grade, pemakaian, log] = await Promise.all([
    berAksesPenuh(pengguna),
    db.gradeEvent.findMany({ orderBy: { kode: "asc" }, select: { kode: true, margin: true, diubahOlehNama: true, diubahPada: true } }),
    db.gradeProyek.groupBy({ by: ["kode"], _count: { _all: true } }),
    db.logAktivitas.findMany({ where: { modul: "grade-event", jenis: "Grade Event" }, orderBy: [{ waktu: "desc" }, { id: "desc" }], take: 20, select: { id: true, waktu: true, penggunaNama: true, keterangan: true } }),
  ]);
  const jumlahProyek = new Map(pemakaian.map((p) => [p.kode, p._count._all]));
  const perKode = new Map(grade.map((g) => [g.kode, g]));
  const lengkap = KODE_GRADE.every((k) => perKode.has(k));

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "Pengaturan" }]}
        judul="Grade Event"
        subjudul="Margin yang dicari untuk tiap grade proyek. Margin dihitung dari harga jual: harga jual = biaya ÷ (1 − margin), dibulatkan ke rupiah. Hanya Superadmin dan Pemilik yang melihat halaman ini."
      />

      {!lengkap && (
        <p role="alert" className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          Data grade belum lengkap di basis data. Jalankan migrasi terbaru (20261214090000_grade_event).
        </p>
      )}
      {!bolehUbah && <p className="kartu text-sm text-slate-600">Margin berlaku untuk semua perusahaan. Hanya pengguna yang berakses ke semua perusahaan yang bisa menyimpan perubahan.</p>}

      <div className="kartu kartu-tabel">
        <div className="kepala-kartu">
          <div>
            <h2 className="judul-kartu">Margin per grade</h2>
            <p className="subjudul-kartu">Angka 0 sampai kurang dari 100, paling banyak dua angka di belakang koma. Mengubah margin tidak mengubah faktur, penawaran, atau nilai kontrak; hanya usulan harga di keuangan proyek yang ikut berubah.</p>
          </div>
        </div>
        {/* Pesan galat dan sukses FormulirAksi diberi jarak dari tepi kartu, karena tabelnya rata tepi */}
        <FormulirAksi
          aksi={simpanMarginGradeFormulir}
          pesanSukses="Margin grade tersimpan"
          pesanKonfirmasi="Simpan margin grade? Perubahan tercatat di log aktivitas."
          className="[&>[role=alert]]:m-4 [&>[role=status]]:m-4"
        >
          <div className="bungkus-tabel">
            <table className="tabel">
              <thead>
                <tr>
                  <th className="w-16">Grade</th>
                  <th>Margin</th>
                  <th className="hidden sm:table-cell text-right">Contoh dari biaya {rp(CONTOH_BIAYA)}</th>
                  <th className="hidden md:table-cell">Diubah terakhir</th>
                </tr>
              </thead>
              <tbody>
                {KODE_GRADE.map((kode) => {
                  const g = perKode.get(kode);
                  const contoh = g ? hitungHargaJualUsulan(CONTOH_BIAYA, g.margin) : null;
                  const dipakai = jumlahProyek.get(kode) ?? 0;
                  return (
                    <tr key={kode}>
                      <td>
                        <span className="text-lg font-semibold">{kode}</span>
                        <div className="text-xs text-slate-500 whitespace-nowrap">{dipakai.toLocaleString("id-ID")} proyek</div>
                      </td>
                      <td>
                        {g && <input type="hidden" name={`lama-${kode}`} value={isianMargin(g.margin)} />}
                        <label className="sr-only" htmlFor={`margin-${kode}`}>Margin grade {kode} (persen)</label>
                        <div className="flex items-center gap-2">
                          <IsianMargin kode={kode} awal={g ? isianMargin(g.margin) : ""} nonaktif={!bolehUbah || !g} />
                          <span className="text-slate-500">%</span>
                        </div>
                        {contoh && (
                          <div className="sm:hidden mt-1 text-xs text-slate-500">
                            Biaya {rp(CONTOH_BIAYA)} jadi <span className="angka text-slate-700">{rp(contoh.hargaJual)}</span>
                          </div>
                        )}
                      </td>
                      <td className="hidden sm:table-cell text-right">
                        {contoh ? (
                          <>
                            <div className="angka whitespace-nowrap">{rp(contoh.hargaJual)}</div>
                            <div className="text-xs text-slate-500 whitespace-nowrap">laba kotor {rp(contoh.labaKotor)}</div>
                          </>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="hidden md:table-cell text-sm text-slate-600">
                        {g ? (g.diubahOlehNama ? `${g.diubahOlehNama}, ${waktu(g.diubahPada)}` : "Nilai awal") : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {bolehUbah && lengkap && (
            <div className="p-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
              <button type="submit" className="tombol tombol-utama">Simpan margin</button>
              <span className="text-sm text-slate-500">Contoh di tabel memakai margin yang sudah tersimpan.</span>
            </div>
          )}
        </FormulirAksi>
      </div>

      <div className="kartu kartu-tabel">
        <div className="kepala-kartu">
          <h2 className="judul-kartu">Riwayat perubahan margin</h2>
        </div>
        <div className="bungkus-tabel">
          <table className="tabel">
            <thead>
              <tr>
                <th>Waktu</th>
                <th className="hidden sm:table-cell">Oleh</th>
                <th>Perubahan</th>
              </tr>
            </thead>
            <tbody>
              {log.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap align-top">
                    {waktu(l.waktu)}
                    <div className="sm:hidden text-xs text-slate-500">{l.penggunaNama}</div>
                  </td>
                  <td className="hidden sm:table-cell align-top">{l.penggunaNama}</td>
                  <td className="text-sm align-top">{l.keterangan}</td>
                </tr>
              ))}
              {log.length === 0 && (
                <tr>
                  <td colSpan={3} className="kosong">Belum ada perubahan margin yang tercatat.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
