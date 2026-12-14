import Link from "next/link";
import { db } from "@/lib/db";
import { punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { KODE_GRADE, hitungHargaJualUsulan, teksMargin } from "@/lib/gradeEvent";
import { tetapkanGradeProyekFormulir } from "@/lib/aksi/gradeEvent";
import type { Desimal } from "@/lib/uang";
import FormulirAksi from "@/komponen/FormulirAksi";
import Ikon from "@/komponen/ui/Ikon";

/*
 * Panel "Harga jual usulan" di keuangan proyek (src/lib/gradeEvent.ts). Hanya untuk pemegang grade-event.kelola
 * (Superadmin dan Pemilik); bagi peran lain komponen ini tidak memuat apa pun, jadi grade dan margin tidak ikut
 * terkirim ke peramban. Biaya = total anggaran proyek (ringkasan.anggaran dari ringkasanKeuanganProyek, baris anggaran
 * tanpa PPN). Grade dipilih di panel ini juga, bukan di formulir data induk Proyek yang dipakai Admin. Usulan dihitung
 * saat halaman dibuka dan tidak mengubah penawaran, faktur, atau nilai kontrak.
 */

const rp = (v: { toString(): string }) => `Rp ${Number(v.toString()).toLocaleString("id-ID", { maximumFractionDigits: 2 })}`;

export default async function PanelHargaJualUsulan({ proyekId, anggaran, pengguna }: { proyekId: string; anggaran: Desimal; pengguna: PenggunaSesi }) {
  if (!punyaHak(pengguna, "grade-event.kelola")) return null;
  const [gradeProyek, daftarGrade] = await Promise.all([
    db.gradeProyek.findUnique({ where: { proyekId }, select: { kode: true, diubahOlehNama: true, grade: { select: { margin: true } } } }),
    db.gradeEvent.findMany({ orderBy: { kode: "asc" }, select: { kode: true, margin: true } }),
  ]);
  const usulan = gradeProyek && anggaran.gt(0) ? hitungHargaJualUsulan(anggaran, gradeProyek.grade.margin) : null;
  const marginPer = new Map(daftarGrade.map((g) => [g.kode, g.margin]));

  return (
    <section className="kartu space-y-4" aria-labelledby="judul-harga-usulan" data-panel="harga-jual-usulan">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h2 id="judul-harga-usulan" className="judul-kartu flex items-center gap-2">
            <Ikon nama="trending_up" className="!text-[18px] text-slate-500" />
            Harga jual usulan
          </h2>
          <p className="subjudul-kartu">
            Dari total anggaran dan margin grade. Hanya usulan: penawaran, faktur, dan nilai kontrak tidak berubah. Hanya terlihat oleh Superadmin dan Pemilik.
          </p>
        </div>
        <FormulirAksi aksi={tetapkanGradeProyekFormulir.bind(null, proyekId)} pesanSukses="Grade proyek tersimpan" className="flex items-end gap-2 shrink-0">
          <div className="bidang">
            <label className="label" htmlFor="grade-proyek">Grade proyek</label>
            <select id="grade-proyek" name="grade" className="isian w-48" defaultValue={gradeProyek?.kode ?? ""}>
              <option value="">Belum digrade</option>
              {KODE_GRADE.map((k) => (
                <option key={k} value={k}>
                  Grade {k}{marginPer.has(k) ? ` (${teksMargin(marginPer.get(k)!)})` : ""}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="tombol tombol-garis">Simpan grade</button>
        </FormulirAksi>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="ubin">
          <div className="text-xs font-semibold text-slate-500">Total biaya anggaran</div>
          <div className="font-heading text-xl font-bold text-slate-900 angka" data-angka="biaya">{anggaran.gt(0) ? rp(anggaran) : "Belum ada anggaran"}</div>
          <div className="text-[11px] text-slate-500">Jumlah rencana baris anggaran, tanpa PPN</div>
        </div>
        <div className="ubin">
          <div className="text-xs font-semibold text-slate-500">Grade dan margin</div>
          <div className="font-heading text-xl font-bold text-slate-900" data-angka="grade">
            {gradeProyek ? `Grade ${gradeProyek.kode} · ${teksMargin(gradeProyek.grade.margin)}` : "Belum digrade"}
          </div>
          <div className="text-[11px] text-slate-500">Margin dihitung dari harga jual</div>
        </div>
        <div className="ubin">
          <div className="text-xs font-semibold text-slate-500">Harga jual usulan</div>
          <div className="font-heading text-xl font-bold text-slate-900 angka" data-angka="harga-jual">{usulan ? rp(usulan.hargaJual) : "-"}</div>
          <div className="text-[11px] text-slate-500">Biaya ÷ (1 − margin), dibulatkan ke rupiah</div>
        </div>
        <div className="ubin">
          <div className="text-xs font-semibold text-slate-500">Laba kotor</div>
          <div className="font-heading text-xl font-bold text-slate-900 angka" data-angka="laba-kotor">{usulan ? rp(usulan.labaKotor) : "-"}</div>
          <div className="text-[11px] text-slate-500">Harga jual usulan dikurangi biaya</div>
        </div>
      </div>

      {!usulan && (
        <p role="status" className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800" data-keterangan="usulan">
          {!gradeProyek && anggaran.gt(0) && "Proyek ini belum digrade. Pilih grade di atas untuk melihat harga jual usulan."}
          {gradeProyek && !anggaran.gt(0) && "Anggaran proyek masih kosong, jadi harga jual usulan belum bisa dihitung. Isi baris anggaran di tab Anggaran dulu."}
          {!gradeProyek && !anggaran.gt(0) && "Proyek ini belum digrade dan anggarannya masih kosong. Pilih grade dan isi baris anggaran di tab Anggaran untuk melihat harga jual usulan."}
        </p>
      )}
      <p className="text-xs text-slate-500">
        Margin per grade diatur di{" "}
        <Link href="/pengaturan/grade-event" className="tombol-tautan">
          Pengaturan › Grade Event
        </Link>
        {gradeProyek?.diubahOlehNama ? `. Grade terakhir ditetapkan oleh ${gradeProyek.diubahOlehNama}.` : "."}
      </p>
    </section>
  );
}
