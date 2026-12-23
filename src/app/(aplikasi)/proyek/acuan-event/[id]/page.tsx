import Link from "next/link";
import { notFound } from "next/navigation";
import EditorRancangan, { type DataHarga } from "@/komponen/acuan-event/EditorRancangan";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import { butirUntukTim, jualUntukTim, tanggalDariHariH, teksHari, type Butir, type DasarHarga, type IsiAcuan, type JualTim } from "@/lib/acuanEvent";
import { db } from "@/lib/db";
import { punyaHak } from "@/lib/hakAkses";
import { wajibHak } from "@/lib/otentikasi";
import { bolehAksesPerusahaan, saringAksesPerusahaan } from "@/lib/perusahaan";

/*
 * Satu rancangan RAB. Yang dikirim ke peramban bergantung pada grade-event.kelola: tanpa hak itu butir dilewatkan
 * butirUntukTim dan bagian harga (NET, grade, margin, total acara nyata, peringatan berisi rupiah) tidak disusun,
 * diganti harga jual hasil hitungan server. Selama Pemilik belum memilih grade, dipakai margin tertinggi.
 */

const teksTanggal = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default async function HalamanRancangan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pengguna = await wajibHak("acuan-event.kelola");
  const r = await db.rancanganEvent.findUnique({ where: { id }, include: { acuan: { select: { nama: true, isi: true, jumlahContoh: true, contohDenganNet: true } }, proyek: { select: { id: true, kode: true } } } });
  if (!r || !(await bolehAksesPerusahaan(r.perusahaanId, pengguna))) notFound();
  const isi = r.acuan.isi as unknown as IsiAcuan;
  const butir = r.butir as unknown as Butir[];
  const lihatNet = punyaHak(pengguna, "grade-event.kelola");
  const hariH = r.tanggalAcara?.toISOString().slice(0, 10) ?? null;
  const namaAcara = new Map(isi.proyek.map((p) => [p.kunci, p.nama]));

  let harga: DataHarga | null = null;
  let jual: JualTim | null = null;
  if (lihatNet) {
    const [grade, proyek] = await Promise.all([
      db.gradeEvent.findMany({ orderBy: { kode: "asc" }, select: { kode: true, margin: true } }),
      db.proyek.findMany({ where: { status: { in: ["BERJALAN", "DITUNDA"] }, ...(await saringAksesPerusahaan(pengguna)) }, orderBy: { kode: "desc" }, select: { id: true, kode: true, nama: true } }),
    ]);
    harga = {
      dasarHarga: r.dasarHarga as DasarHarga,
      gradeKode: r.gradeKode ?? "",
      grade: grade.map((g) => ({ kode: g.kode, margin: Number(g.margin) })),
      proyek: punyaHak(pengguna, "anggaran-proyek.buat") ? proyek : [],
      peringatan: isi.peringatan,
      acaraNyata: isi.proyek.filter((p) => p.totalNet).map((p) => ({ nama: p.nama, peserta: p.skala.peserta, hari: p.skala.hari, titik: p.skala.titik, totalNet: p.totalNet! })),
      butir: Object.fromEntries(butir.map((b) => [b.kunci, { harga: b.harga, netIsi: b.netIsi }])),
    };
  } else {
    const grade = await db.gradeEvent.findMany({ select: { kode: true, margin: true } });
    const margin = r.gradeKode ? grade.find((g) => g.kode === r.gradeKode)?.margin : grade.map((g) => g.margin).sort((a, b) => b.comparedTo(a))[0];
    if (margin !== undefined) jual = jualUntukTim(butir, r.dasarHarga as DasarHarga, Number(margin), !r.gradeKode);
  }

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "Proyek & Event", href: "/proyek" }, { label: "Acuan RAB Event", href: "/proyek/acuan-event" }]}
        judul={r.nama}
        subjudul={`${r.acuan.nama}. Acuan dari ${r.acuan.jumlahContoh} acara, ${r.acuan.contohDenganNet} di antaranya punya harga per item.`}
        lencana={r.diterapkanPada ? <span className="lencana lencana-emerald">Diterapkan</span> : <span className="lencana lencana-amber">Rancangan</span>}
        aksi={r.proyek && punyaHak(pengguna, "anggaran-proyek.lihat") ? <Link href={`/proyek/${r.proyek.id}/keuangan?tab=anggaran`} className="tombol tombol-garis">Buka anggaran {r.proyek.kode}</Link> : undefined}
      />

      <EditorRancangan
        key={r.versi}
        id={r.id}
        versi={r.versi}
        terkunci={!!r.diterapkanPada}
        kepala={{ nama: r.nama, peserta: r.peserta, hari: r.hari, titik: r.titik, tanggalAcara: hariH ?? "" }}
        butir={butir.map(butirUntukTim)}
        harga={harga}
        jual={jual}
      />

      <div className="kartu kartu-tabel">
        <div className="kepala-kartu">
          <h2 className="judul-kartu">Timeline</h2>
          <p className="subjudul-kartu">{hariH ? `Dihitung mundur dari hari H, ${teksTanggal(hariH)}.` : "Isi hari H lalu simpan untuk melihat tanggalnya."} Baris bertanda usulan bukan catatan acara nyata, jadi cek dulu sebelum dipakai.</p>
        </div>
        <div className="bungkus-tabel">
          <table className="tabel tabel-kartu min-w-[40rem]">
            <thead><tr><th>Tahap</th><th>Waktu</th>{hariH && <th>Tanggal</th>}<th>Jam</th><th>Penanggung jawab (usulan)</th><th>Dasar</th></tr></thead>
            <tbody>
              {isi.timeline.map((t, i) => (
                <tr key={i}>
                  <td>{t.tahap}</td>
                  <td className="whitespace-nowrap">{teksHari(t.hMulai)}{t.hSelesai !== t.hMulai ? ` sampai ${teksHari(t.hSelesai)}` : ""}</td>
                  {hariH && <td>{teksTanggal(tanggalDariHariH(hariH, t.hMulai))}{t.hSelesai !== t.hMulai ? ` sampai ${teksTanggal(tanggalDariHariH(hariH, t.hSelesai))}` : ""}</td>}
                  <td>{t.jam ?? "-"}</td>
                  <td>{t.penanggungJawab ?? "-"}</td>
                  <td>{t.dasar === "fakta" ? `Acara ${namaAcara.get(t.proyek ?? "") ?? "nyata"}` : <span className="lencana lencana-slate">Usulan</span>}</td>
                </tr>
              ))}
              {isi.timeline.length === 0 && <tr><td colSpan={hariH ? 6 : 5} className="kosong">Belum ada data timeline untuk jenis event ini.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="kartu">
          <h2 className="judul-kartu">Ceklis (usulan)</h2>
          {isi.ceklis.length ? <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">{isi.ceklis.map((c, i) => <li key={i}>{c.teks}</li>)}</ul> : <p className="redup mt-3">Belum ada ceklis untuk jenis event ini.</p>}
        </div>
        <div className="kartu">
          <h2 className="judul-kartu">Jumlah kru di acara sebelumnya</h2>
          {isi.kru.length ? (
            <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
              {isi.kru.map((k, i) => <li key={i}><span className="font-semibold">{k.peran}</span>: {Object.entries(k.jumlah).map(([p, n]) => `${namaAcara.get(p) ?? p} ${Number(n).toLocaleString("id-ID")}`).join(", ")}</li>)}
            </ul>
          ) : <p className="redup mt-3">Belum ada catatan jumlah kru.</p>}
        </div>
      </div>
    </div>
  );
}
