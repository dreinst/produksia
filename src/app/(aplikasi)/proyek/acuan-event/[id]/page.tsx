import Link from "next/link";
import { notFound } from "next/navigation";
import EditorRancangan, { type DataHarga } from "@/komponen/acuan-event/EditorRancangan";
import LencanaRancangan from "@/komponen/acuan-event/LencanaRancangan";
import type { Persetujuan } from "@/komponen/acuan-event/PanelPersetujuan";
import RiwayatPersetujuan from "@/komponen/acuan-event/RiwayatPersetujuan";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import { butirUntukTim, tanggalDariHariH, teksHari, type Butir, type DasarHarga, type HargaResmiTampil, type IsiAcuan } from "@/lib/acuanEvent";
import { db } from "@/lib/db";
import { punyaHak } from "@/lib/hakAkses";
import { wajibHak } from "@/lib/otentikasi";
import { bolehAksesPerusahaan } from "@/lib/perusahaan";
import { hargaTampil, hitungResmi, type ButirPotret } from "@/lib/persetujuanAcuan";
import { D } from "@/lib/uang";
import { formatWaktu } from "@/lib/waktu";

/*
 * Satu rancangan RAB. Yang dikirim ke peramban bergantung pada grade-event.kelola: tanpa hak itu butir dilewatkan
 * butirUntukTim dan bagian harga (NET, grade, margin, total acara nyata, peringatan berisi rupiah, riwayat persetujuan)
 * tidak disusun; yang dikirim hanya harga resmi butir terpilih yang sudah dibulatkan. Selama Pemilik belum memilih grade,
 * harganya belum ada. Sesudah disetujui, harga dibaca dari potret, jadi margin grade yang berubah tidak menggesernya.
 */

const teksTanggal = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default async function HalamanRancangan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pengguna = await wajibHak("acuan-event.kelola");
  const r = await db.rancanganEvent.findUnique({ where: { id }, include: { acuan: { select: { nama: true, isi: true, jumlahContoh: true, contohDenganNet: true } }, proyek: { select: { id: true, kode: true } }, perusahaan: { select: { nama: true } }, diajukanOleh: { select: { nama: true } }, ditolakOleh: { select: { nama: true } } } });
  if (!r || !(await bolehAksesPerusahaan(r.perusahaanId, pengguna))) notFound();
  const isi = r.acuan.isi as unknown as IsiAcuan;
  const butir = r.butir as unknown as Butir[];
  const lihatNet = punyaHak(pengguna, "grade-event.kelola");
  const hariH = r.tanggalAcara?.toISOString().slice(0, 10) ?? null;
  const namaAcara = new Map(isi.proyek.map((p) => [p.kunci, p.nama]));

  // potret versi terbesar berlaku selama statusnya DISETUJUI; sesudah dibuka untuk revisi, semuanya tinggal riwayat
  const riwayat = await db.persetujuanRancangan.findMany({ where: { rancanganId: id }, orderBy: { versi: "desc" } });
  const berlaku = r.statusPersetujuan === "DISETUJUI" ? riwayat[0] : undefined;
  const grade = await db.gradeEvent.findMany({ orderBy: { kode: "asc" }, select: { kode: true, margin: true } });

  let resmi: HargaResmiTampil | null = null;
  if (berlaku) resmi = hargaTampil({ butir: berlaku.butir as unknown as ButirPotret[], tanpaHarga: [], totalHarga: D(berlaku.totalHarga) });
  else if (r.gradeKode) resmi = hargaTampil(hitungResmi(butir, r.dasarHarga as DasarHarga, grade.find((g) => g.kode === r.gradeKode)!.margin));

  let harga: DataHarga | null = null;
  let terap: Persetujuan["terap"] = null;
  if (lihatNet) {
    harga = {
      dasarHarga: r.dasarHarga as DasarHarga,
      gradeKode: r.gradeKode ?? "",
      grade: grade.map((g) => ({ kode: g.kode, margin: Number(g.margin) })),
      marginDisetujui: berlaku ? Number(berlaku.marginPersen) : null,
      peringatan: isi.peringatan,
      acaraNyata: isi.proyek.filter((p) => p.totalNet).map((p) => ({ nama: p.nama, peserta: p.skala.peserta, hari: p.skala.hari, titik: p.skala.titik, totalNet: p.totalNet! })),
      butir: Object.fromEntries(butir.map((b) => [b.kunci, { harga: b.harga, netIsi: b.netIsi }])),
    };
    const bolehTerap = !!berlaku && !r.diterapkanPada && punyaHak(pengguna, "anggaran-proyek.buat");
    const proyek = bolehTerap ? await db.proyek.findMany({ where: { status: { in: ["BERJALAN", "DITUNDA"] }, perusahaanId: r.perusahaanId }, orderBy: { kode: "desc" }, select: { id: true, kode: true, nama: true } }) : [];
    const isiProyek = new Map((bolehTerap ? await db.barisAnggaranProyek.groupBy({ by: ["proyekId"], where: { proyekId: { in: proyek.map((p) => p.id) } }, _count: { _all: true }, _sum: { rencana: true } }) : []).map((g) => [g.proyekId, g]));
    terap = {
      perusahaan: r.perusahaan.nama,
      grade: berlaku?.gradeKode ?? null,
      proyek: proyek.map((p) => ({ ...p, baris: isiProyek.get(p.id)?._count._all ?? 0, total: Number(isiProyek.get(p.id)?._sum.rencana ?? 0) })),
      bisaDibatalkan: r.penerapan !== null && punyaHak(pengguna, "anggaran-proyek.hapus"),
      jumlahBaris: berlaku ? (berlaku.butir as unknown[]).length : 0,
    };
  }
  const jejak = (nama: string | null | undefined, waktu: Date | null) => (waktu ? `oleh ${nama ?? "pengguna yang sudah dihapus"}, ${formatWaktu(waktu)}` : null);
  const persetujuan: Persetujuan = {
    status: r.statusPersetujuan,
    diajukan: jejak(r.diajukanOleh?.nama, r.diajukanPada),
    disetujui: jejak(berlaku?.disetujuiOlehNama, r.disetujuiPada),
    dikembalikan: jejak(r.ditolakOleh?.nama, r.ditolakPada),
    catatan: r.catatanPenolakan,
    diterapkan: jejak(r.diterapkanOlehNama, r.diterapkanPada),
    terap,
  };

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "Proyek & Event", href: "/proyek" }, { label: "Acuan RAB Event", href: "/proyek/acuan-event" }]}
        judul={r.nama}
        subjudul={`${r.acuan.nama}. Acuan dari ${r.acuan.jumlahContoh} acara, ${r.acuan.contohDenganNet} di antaranya punya harga per item.`}
        lencana=<LencanaRancangan status={r.statusPersetujuan} diterapkan={!!r.diterapkanPada} />
        aksi={r.proyek && punyaHak(pengguna, "anggaran-proyek.lihat") ? <Link href={`/proyek/${r.proyek.id}/keuangan?tab=anggaran`} className="tombol tombol-garis">Buka anggaran {r.proyek.kode}</Link> : undefined}
      />

      <EditorRancangan
        key={r.versi}
        id={r.id}
        versi={r.versi}
        terkunci={!!r.diterapkanPada || r.statusPersetujuan === "DISETUJUI" || (r.statusPersetujuan === "MENUNGGU" && !lihatNet)}
        bolehHapus={riwayat.length === 0}
        kepala={{ nama: r.nama, peserta: r.peserta, hari: r.hari, titik: r.titik, tanggalAcara: hariH ?? "" }}
        butir={butir.map(butirUntukTim)}
        harga={harga}
        resmi={resmi}
        persetujuan={persetujuan}
      />

      {lihatNet && riwayat.length > 0 && <RiwayatPersetujuan riwayat={riwayat} berlakuId={berlaku?.id ?? null} />}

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
