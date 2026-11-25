import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { bolehAksesPerusahaan } from "@/lib/perusahaan";
import { wajibHak } from "@/lib/otentikasi";
import { LABEL_PERAN, PERAN_DAPAT_DIATUR, hakDataInduk, labelPeranPengguna, punyaHak } from "@/lib/hakAkses";
import { hitungModulProyek, penghitungTerlihat } from "@/lib/hitunganModulProyek";
import { PANJANG_NAMA_KLIEN_PROYEK, labelKlienProyek } from "@/lib/proyek";
import { formatTanggal, tanggalIso } from "@/lib/waktu";
import { hapusPenugasanFormulir, tambahPenugasanFormulir } from "@/lib/aksi/penugasan";
import { ubahTampilanProyekFormulir } from "@/lib/aksi/proyek";
import { bukaPembatasanProyekFormulir, simpanAksesBerkasProyekFormulir } from "@/lib/aksi/berkas";
import FormulirAksi from "@/komponen/FormulirAksi";
import LampiranBerkas from "@/komponen/berkas/LampiranBerkas";
import Ikon from "@/komponen/ui/Ikon";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import { LencanaStatus } from "@/komponen/ui/Lencana";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import PilihWarnaProyek from "@/komponen/proyek/PilihWarnaProyek";
import TitikWarnaProyek from "@/komponen/proyek/TitikWarnaProyek";

/*
 * Ringkasan satu proyek (D5 §7.2): pekerjaan per modul, tampilan dan klien, akses berkas proyek (D7 §3.3.7), dan berkas
 * proyek, tanpa angka keuangan. Halaman detail memakai perusahaan proyek itu sendiri, bukan lingkup aktif (D5 §4.7).
 * Kartu Dokumen mitra memberi jalan membuat talangan dan pembayaran bagi peran yang diberi hak dokumennya walau tidak
 * melihat halaman keuangan (D5 §7.2).
 */

function jadwal(mulai: Date | null, selesai: Date | null): string {
  if (mulai && selesai) return `${formatTanggal(mulai)} s.d. ${formatTanggal(selesai)}`;
  if (mulai) return formatTanggal(mulai);
  if (selesai) return formatTanggal(selesai);
  return "Tanpa jadwal";
}

// tinjauan P37 R2: aksi buat dokumen mitra mengalihkan ke sini bila pembuatnya tidak boleh membuka detail dokumen
const PESAN_TERSIMPAN: Record<string, string> = { talangan: "Talangan mitra tersimpan.", bayar: "Pembayaran ke mitra tersimpan." };

export default async function HalamanRingkasanProyek({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tersimpan?: string | string[] }> }) {
  const pengguna = await wajibHak("proyek.lihat");
  const boleh = (h: Parameters<typeof punyaHak>[1]) => punyaHak(pengguna, h);
  const { id } = await params;
  const tersimpan = (await searchParams).tersimpan;
  const pesanTersimpan = typeof tersimpan === "string" ? (PESAN_TERSIMPAN[tersimpan] ?? null) : null;
  const aksesPenuh = boleh("berkas.akses-penuh");
  const proyek = await db.proyek.findUnique({
    where: { id },
    select: {
      id: true,
      perusahaanId: true,
      kode: true,
      nama: true,
      status: true,
      warna: true,
      namaKlien: true,
      tanggalMulai: true,
      tanggalSelesai: true,
      pelanggan: { select: { nama: true } },
      perusahaan: { select: { kode: true, nama: true, warna: true, aktif: true } },
    },
  });
  if (!proyek || !(await bolehAksesPerusahaan(proyek.perusahaanId))) notFound();
  const penghitung = penghitungTerlihat((h) => boleh(h));
  const [hitungan, akses, penggunaAktif] = await Promise.all([
    hitungModulProyek(db, [proyek.id], penghitung),
    aksesPenuh ? db.aksesBerkasProyek.findUnique({ where: { proyekId: proyek.id }, select: { peranBoleh: true, pengguna: { select: { penggunaId: true } } } }) : null,
    aksesPenuh ? db.pengguna.findMany({ where: { aktif: true }, orderBy: [{ nama: "asc" }, { id: "asc" }], select: { id: true, nama: true, peran: true, peranTambahan: true } }) : [],
  ]);
  const hitung = hitungan.get(proyek.id) ?? {};
  // Penugasan crew (PenugasanProyek). Honor hanya untuk yang berhak SDM.
  const lihatHonor = boleh("sdm.lihat");
  const isiHonor = boleh("sdm.tulis");
  const [penugasan, pilihanKaryawan] = await Promise.all([
    db.penugasanProyek.findMany({
      where: { proyekId: proyek.id },
      orderBy: [{ mulai: "asc" }, { karyawan: { nama: "asc" } }],
      select: { id: true, peran: true, mulai: true, selesai: true, honor: lihatHonor, catatan: true, karyawan: { select: { kode: true, nama: true, perusahaan: { select: { kode: true } } } } },
    }),
    boleh(hakDataInduk("proyek").tulis)
      ? db.karyawan.findMany({ where: { status: "AKTIF" }, orderBy: [{ nama: "asc" }, { kode: "asc" }], select: { id: true, kode: true, nama: true, perusahaan: { select: { kode: true } } } })
      : Promise.resolve([]),
  ]);
  const klien = labelKlienProyek(proyek);
  const ubahTampilan = boleh(hakDataInduk("proyek").tulis);
  const penggunaTerpilih = new Set(akses?.pengguna.map((p) => p.penggunaId) ?? []);

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "Proyek & Event", href: "/proyek" }, { label: proyek.kode }]}
        judul={proyek.nama}
        subjudul={`${proyek.kode} · ${klien ?? "Tanpa klien"} · ${proyek.perusahaan.nama} · ${jadwal(proyek.tanggalMulai, proyek.tanggalSelesai)}`}
        lencana={
          <span className="flex items-center gap-2">
            <TitikWarnaProyek warna={proyek.warna} />
            <LencanaStatus status={proyek.status} />
            <LencanaPerusahaan kode={proyek.perusahaan.kode} warna={proyek.perusahaan.warna} nama={proyek.perusahaan.nama} />
            {aksesPenuh && akses && (
              <span className="lencana lencana-amber inline-flex items-center gap-1">
                <Ikon nama="lock" className="!text-[14px]" />
                Berkas dibatasi
              </span>
            )}
          </span>
        }
        aksi={
          <>
            {boleh("anggaran-proyek.lihat") && (
              <Link href={`/proyek/${proyek.id}/keuangan`} className="tombol tombol-garis">
                <Ikon nama="savings" className="!text-[18px]" />
                Keuangan
              </Link>
            )}
            {boleh("rekonsiliasi.lihat") && (
              <Link href={`/rekonsiliasi/event/${proyek.id}`} className="tombol tombol-garis">
                <Ikon nama="fact_check" className="!text-[18px]" />
                LPJ
              </Link>
            )}
            {ubahTampilan && boleh(hakDataInduk("proyek").lihat) && (
              <Link href={`/data-induk/proyek/${proyek.id}`} className="tombol tombol-garis">
                <Ikon nama="edit_note" className="!text-[18px]" />
                Ubah data proyek
              </Link>
            )}
          </>
        }
      />

      {pesanTersimpan && (
        <p role="status" className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {pesanTersimpan}
        </p>
      )}

      {penghitung.length > 0 && (
        <section className="kartu space-y-4" aria-labelledby="judul-modul">
          <h2 id="judul-modul" className="judul-kartu">
            Pekerjaan per modul
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            {penghitung.map((h) => {
              const n = hitung[h.kunci] ?? { total: 0, terbuka: 0 };
              const isi = (
                <>
                  <div className="teks-label">{h.label}</div>
                  <div className="font-heading text-2xl font-bold angka mt-1 text-slate-900">{n.terbuka.toLocaleString("id-ID")}</div>
                  <div className="text-xs text-slate-500">terbuka, dari {n.total.toLocaleString("id-ID")}</div>
                </>
              );
              return h.tautan ? (
                <Link key={h.kunci} href={h.tautan(proyek.id)} className="rounded-lg border border-slate-200 p-3 hover:border-slate-400">
                  {isi}
                </Link>
              ) : (
                <div key={h.kunci} className="rounded-lg border border-slate-200 p-3">
                  {isi}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="kartu kartu-tabel" aria-labelledby="judul-penugasan">
        <div className="kepala-kartu">
          <h2 id="judul-penugasan" className="judul-kartu flex items-center gap-2">
            <Ikon nama="person" className="!text-[20px]" />
            Crew dan penugasan
          </h2>
          <p className="subjudul-kartu">Karyawan perusahaan mana pun boleh ditugaskan; crew dicatat di D&apos;Production dan biayanya ditagih antar perusahaan.</p>
        </div>
        <div className="bungkus-tabel">
          <table className="tabel min-w-[36rem]">
            <thead>
              <tr>
                <th>Karyawan</th>
                <th>Peran</th>
                <th>Jadwal</th>
                {lihatHonor && <th className="text-right">Honor</th>}
                <th>Catatan</th>
                {ubahTampilan && <th />}
              </tr>
            </thead>
            <tbody>
              {penugasan.map((t) => (
                <tr key={t.id}>
                  <td>
                    <span className="font-medium text-slate-900">{t.karyawan.nama}</span>
                    <span className="block text-xs text-slate-500">
                      {t.karyawan.kode} · {t.karyawan.perusahaan.kode}
                    </span>
                  </td>
                  <td>{t.peran}</td>
                  <td className="text-slate-500 whitespace-nowrap">{t.mulai || t.selesai ? jadwal(t.mulai, t.selesai) : "-"}</td>
                  {lihatHonor && <td className="text-right angka">{t.honor ? Number(t.honor).toLocaleString("id-ID") : "-"}</td>}
                  <td className="text-slate-500">{t.catatan ?? "-"}</td>
                  {ubahTampilan && (
                    <td className="text-right">
                      <FormulirAksi aksi={hapusPenugasanFormulir.bind(null, proyek.id, t.id)} pesanKonfirmasi={`Lepas ${t.karyawan.nama} (${t.peran}) dari proyek ini?`} className="inline">
                        <button type="submit" className="tombol-tautan-bahaya min-h-11 md:min-h-0">
                          Lepas
                        </button>
                      </FormulirAksi>
                    </td>
                  )}
                </tr>
              ))}
              {penugasan.length === 0 && (
                <tr>
                  <td colSpan={4 + (lihatHonor ? 1 : 0) + (ubahTampilan ? 1 : 0)} className="kosong">
                    Belum ada crew yang ditugaskan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {ubahTampilan && (
          <FormulirAksi aksi={tambahPenugasanFormulir.bind(null, proyek.id)} pesanSukses="Penugasan ditambahkan" className="px-4 pb-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
              <div className="bidang md:col-span-2">
                <label className="label" htmlFor="penugasan-karyawan">Karyawan *</label>
                <select id="penugasan-karyawan" name="karyawanId" required className="isian" defaultValue="">
                  <option value="" disabled>
                    Pilih karyawan
                  </option>
                  {pilihanKaryawan.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama} ({k.kode} · {k.perusahaan.kode})
                    </option>
                  ))}
                </select>
              </div>
              <div className="bidang">
                <label className="label" htmlFor="penugasan-peran">Peran *</label>
                <input id="penugasan-peran" name="peran" required maxLength={60} defaultValue="Crew" className="isian" />
              </div>
              <div className="bidang">
                <label className="label" htmlFor="penugasan-mulai">Mulai</label>
                <input id="penugasan-mulai" name="mulai" type="date" defaultValue={proyek.tanggalMulai ? tanggalIso(proyek.tanggalMulai) : ""} className="isian" />
              </div>
              <div className="bidang">
                <label className="label" htmlFor="penugasan-selesai">Selesai</label>
                <input id="penugasan-selesai" name="selesai" type="date" defaultValue={proyek.tanggalSelesai ? tanggalIso(proyek.tanggalSelesai) : ""} className="isian" />
              </div>
              {isiHonor ? (
                <div className="bidang">
                  <label className="label" htmlFor="penugasan-honor">Honor (Rp)</label>
                  <input id="penugasan-honor" name="honor" inputMode="decimal" className="isian" placeholder="ikut tarif" />
                </div>
              ) : (
                <div />
              )}
              <div className="bidang md:col-span-5">
                <label className="label" htmlFor="penugasan-catatan">Catatan</label>
                <input id="penugasan-catatan" name="catatan" maxLength={500} className="isian" />
              </div>
              <button type="submit" className="tombol tombol-utama min-h-11 md:min-h-0">
                Tugaskan
              </button>
            </div>
          </FormulirAksi>
        )}
      </section>

      {(boleh("talangan-mitra.buat") || boleh("pembayaran-mitra.buat")) && (
        <section className="kartu space-y-3" aria-labelledby="judul-dokumen-mitra">
          <h2 id="judul-dokumen-mitra" className="judul-kartu flex items-center gap-2">
            <Ikon nama="handshake" className="!text-[20px] text-slate-500" />
            Dokumen mitra
          </h2>
          {/* tinjauan P37 S2: dokumen mitra tidak bisa dicatat untuk perusahaan yang diarsipkan */}
          {proyek.perusahaan.aktif ? (
            <div className="flex flex-wrap gap-3">
              {boleh("talangan-mitra.buat") && (
                <Link href={`/proyek/${proyek.id}/keuangan/talangan/baru`} className="tombol tombol-garis">
                  <Ikon nama="add" className="!text-[18px]" />
                  Catat talangan mitra
                </Link>
              )}
              {boleh("pembayaran-mitra.buat") && (
                <Link href={`/proyek/${proyek.id}/keuangan/bayar/baru`} className="tombol tombol-garis">
                  <Ikon nama="account_balance_wallet" className="!text-[18px]" />
                  Bayar mitra
                </Link>
              )}
            </div>
          ) : (
            <p role="status" className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Perusahaan {proyek.perusahaan.nama} sudah diarsipkan; aktifkan dulu untuk mencatat dokumen mitra.
            </p>
          )}
        </section>
      )}

      <section className="kartu space-y-4" aria-labelledby="judul-tampilan">
        <h2 id="judul-tampilan" className="judul-kartu flex items-center gap-2">
          <Ikon nama="palette" className="!text-[20px] text-slate-500" />
          Tampilan &amp; klien
        </h2>
        {ubahTampilan ? (
          <FormulirAksi aksi={ubahTampilanProyekFormulir.bind(null, proyek.id)} pesanSukses="Tampilan proyek disimpan" className="space-y-4">
            <PilihWarnaProyek nilai={proyek.warna} />
            <div className="space-y-1 max-w-xl">
              <label htmlFor="nama-klien" className="label">
                Nama klien (teks bebas)
              </label>
              <input id="nama-klien" name="namaKlien" defaultValue={proyek.namaKlien ?? ""} maxLength={PANJANG_NAMA_KLIEN_PROYEK} className="isian" />
              <p className="petunjuk">Dipakai bila proyek belum ditautkan ke data Pelanggan.</p>
            </div>
            <button type="submit" className="tombol tombol-utama w-fit">
              Simpan tampilan
            </button>
          </FormulirAksi>
        ) : (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="teks-label">Warna</dt>
              <dd className="mt-1 flex items-center gap-2">
                <TitikWarnaProyek warna={proyek.warna} />
                {proyek.warna ? <span className="mono">{proyek.warna}</span> : "Tanpa warna"}
              </dd>
            </div>
            <div>
              <dt className="teks-label">Klien</dt>
              <dd className="mt-1">{klien ?? "Tanpa klien"}</dd>
            </div>
          </dl>
        )}
      </section>

      {aksesPenuh && (
        <section className="kartu space-y-4" aria-labelledby="judul-akses">
          <div>
            <h2 id="judul-akses" className="judul-kartu flex items-center gap-2">
              <Ikon nama="lock" className="!text-[20px] text-slate-500" />
              Akses berkas proyek
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Berkas proyek ini (termasuk PDF penawaran, faktur, dan kuitansinya) tidak terlihat oleh siapa pun selain yang dipilih: di halaman Berkas, pencarian, lampiran, dan log aktivitas.
            </p>
          </div>
          <p className="text-sm">{akses ? <span className="lencana lencana-amber">Terbatas</span> : <span className="lencana lencana-slate">Terbuka</span>}</p>
          <FormulirAksi aksi={simpanAksesBerkasProyekFormulir.bind(null, proyek.id)} pesanSukses="Pembatasan proyek tersimpan." className="space-y-4">
            <fieldset className="space-y-2">
              <legend className="label">Peran yang boleh</legend>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {PERAN_DAPAT_DIATUR.map((p) => (
                  <label key={p} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="peran" value={p} defaultChecked={akses?.peranBoleh.includes(p) ?? false} className="h-4 w-4 rounded border-slate-300" />
                    {LABEL_PERAN[p]}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="label">Pengguna yang boleh</legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-72 overflow-y-auto">
                {penggunaAktif.map((u) => (
                  <label key={u.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="pengguna" value={u.id} defaultChecked={penggunaTerpilih.has(u.id)} className="h-4 w-4 rounded border-slate-300" />
                    <span className="min-w-0">
                      {u.nama} <span className="text-xs text-slate-500">· {labelPeranPengguna(u)}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="petunjuk">Tidak ada yang dipilih: hanya Pemilik dan Superadmin yang bisa membuka berkas proyek ini.</p>
            <button type="submit" className="tombol tombol-utama w-fit">
              <Ikon nama="lock" className="!text-[18px]" />
              Simpan pembatasan
            </button>
          </FormulirAksi>
          {akses && (
            <FormulirAksi aksi={bukaPembatasanProyekFormulir.bind(null, proyek.id)} pesanSukses="Pembatasan proyek dibuka.">
              <button type="submit" className="tombol tombol-garis w-fit">
                Buka pembatasan
              </button>
            </FormulirAksi>
          )}
        </section>
      )}

      <LampiranBerkas jenisEntitas="proyek" entitasId={proyek.id} judul="Berkas proyek" kosong="Belum ada berkas untuk proyek ini." />
    </div>
  );
}
