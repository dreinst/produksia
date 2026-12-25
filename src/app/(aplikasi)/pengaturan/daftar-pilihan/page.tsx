import Link from "next/link";
import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { punyaHak } from "@/lib/hakAkses";
import { daftarPerusahaan, lingkupPerusahaan, idPerusahaanTerakses } from "@/lib/perusahaan";
import { SUMBER_BAWAAN } from "@/lib/crm/pengaturan";
import { SEKSI_BAWAAN } from "@/lib/penjualan/isianDokumen";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import PengaturanDaftarPemasaran from "@/komponen/pemasaran/PengaturanDaftarPemasaran";
import PesanSuksesHalaman from "@/komponen/PesanSuksesHalaman";
import EditorSumberLead from "@/komponen/pengaturan/EditorSumberLead";
import EditorSeksiDokumen from "@/komponen/pengaturan/EditorSeksiDokumen";

export default async function HalamanDaftarPilihan({ searchParams }: { searchParams: Promise<{ perusahaan?: string | string[] }> }) {
  const pengguna = await wajibHak("pengaturan.tulis");
  const q = await searchParams;
  const pilihan = typeof q.perusahaan === "string" ? q.perusahaan : undefined;
  const [lingkup, aktifSemua, semuaMentah] = await Promise.all([lingkupPerusahaan(), daftarPerusahaan(), daftarPerusahaan(true)]);
  const terakses = await idPerusahaanTerakses();
  const aktif = aktifSemua.filter((x) => !terakses || terakses.includes(x.id));
  const semua = semuaMentah.filter((x) => !terakses || terakses.includes(x.id));
  const diminta = pilihan || lingkup.perusahaanId || undefined;
  const p = diminta ? (aktif.find((x) => x.id === diminta) ?? null) : null;
  const arsip = diminta && !p ? (semua.find((x) => x.id === diminta) ?? null) : null;
  const tidakDikenal = !!pilihan && !p && !arsip;
  const bolehCrm = punyaHak(pengguna, "pengaturan-crm.ubah");

  const [sumber, dokumen] = p
    ? await Promise.all([
        bolehCrm ? db.sumberLead.findMany({ where: { perusahaanId: p.id }, orderBy: [{ urutan: "asc" }, { nama: "asc" }], select: { id: true, nama: true } }) : Promise.resolve([]),
        db.pengaturanDokumenPenjualan.findUnique({
          where: { perusahaanId: p.id },
          select: { daftarSeksi: true, syaratPembayaran: true, tampilanEvent: true, teksPembukaPenawaran: true, teksPenutupPenawaran: true },
        }),
      ])
    : [[], null];
  const daftarSeksi = dokumen?.daftarSeksi.length ? dokumen.daftarSeksi : [...SEKSI_BAWAAN];
  const qp = p ? `?perusahaan=${encodeURIComponent(p.id)}` : "";

  return (
    <div className="space-y-6 max-w-5xl">
      <PesanSuksesHalaman />
      <KepalaHalaman
        jejak={[{ label: "Pengaturan" }, { label: "Daftar Pilihan" }]}
        judul="Daftar Pilihan"
        subjudul="Pilihan yang dipakai formulir modul: sumber lead, jenis dan pilar konten, serta seksi baris dokumen. Berlaku per perusahaan."
      />

      <nav className="flex flex-wrap gap-2" aria-label="Pilih perusahaan">
        {aktif.map((x) => (
          <Link
            key={x.id}
            href={`/pengaturan/daftar-pilihan?perusahaan=${encodeURIComponent(x.id)}`}
            aria-current={x.id === p?.id ? "true" : undefined}
            className={`flex items-center gap-2 rounded border px-3 py-1.5 text-sm ${x.id === p?.id ? "border-blue-300 bg-blue-50 text-blue-800" : "border-slate-200 hover:bg-slate-50"}`}
          >
            <LencanaPerusahaan kode={x.kode} warna={x.warna} />
            <span>{x.nama}</span>
          </Link>
        ))}
      </nav>

      {arsip ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Perusahaan {arsip.nama} sudah diarsipkan. Aktifkan dulu untuk mengubah daftarnya, atau pilih perusahaan lain di atas.
        </p>
      ) : tidakDikenal ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">Perusahaan tidak dikenal. Pilih perusahaan dari daftar di atas.</p>
      ) : !p ? (
        <div className="kartu text-sm text-slate-600">Pilih perusahaan dulu. Daftar pilihan diatur per perusahaan.</div>
      ) : (
        <>
          {bolehCrm && (
            <section className="kartu space-y-3" aria-labelledby="judul-sumber-lead">
              <div className="space-y-1">
                <h2 id="judul-sumber-lead" className="judul-kartu">
                  Sumber lead
                </h2>
                <p className="subjudul-kartu">
                  Pilihan sumber di formulir lead {p.nama}.{" "}
                  {sumber.length ? "" : "Belum diatur, jadi yang tampil adalah daftar bawaan. "}
                  Tahap pipeline diatur di{" "}
                  <Link href={`/crm/pengaturan${qp}`} className="tombol-tautan">
                    Pengaturan CRM
                  </Link>
                  .
                </p>
              </div>
              <EditorSumberLead perusahaan={p} sumber={sumber} bawaan={SUMBER_BAWAAN} />
            </section>
          )}

          <section className="kartu space-y-3" aria-labelledby="judul-daftar-pemasaran">
            <div className="space-y-1">
              <h2 id="judul-daftar-pemasaran" className="judul-kartu">
                Jenis &amp; pilar konten
              </h2>
              <p className="subjudul-kartu">Pilihan jenis dan pilar di formulir Perencana Konten {p.nama}.</p>
            </div>
            <PengaturanDaftarPemasaran key={p.id} perusahaanId={p.id} />
          </section>

          <section className="kartu space-y-3" aria-labelledby="judul-seksi-dokumen">
            <div className="space-y-1">
              <h2 id="judul-seksi-dokumen" className="judul-kartu">
                Seksi baris dokumen
              </h2>
              <p className="subjudul-kartu">
                Pilihan seksi untuk mengelompokkan baris dokumen penjualan {p.nama}.{" "}
                {dokumen?.daftarSeksi.length ? "" : "Belum diatur, jadi yang tampil adalah daftar bawaan. "}
                Teks dokumen dan format nomor cetak diatur di{" "}
                <Link href={`/pengaturan/perusahaan/dokumen${qp}`} className="tombol-tautan">
                  Dokumen &amp; Nomor Cetak
                </Link>
                .
              </p>
            </div>
            <ul className="flex flex-wrap gap-2" aria-label="Seksi baris dokumen">
              {daftarSeksi.map((n, i) => (
                <li key={`${i}-${n}`} className="lencana lencana-slate">
                  {n}
                </li>
              ))}
            </ul>
            <EditorSeksiDokumen perusahaan={p} dokumen={dokumen} />
          </section>
        </>
      )}
    </div>
  );
}
