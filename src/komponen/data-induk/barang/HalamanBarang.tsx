import Link from "next/link";
import type { Prisma } from "@/prisma-klien/client";
import { db } from "@/lib/db";
import { bacaParamDaftar } from "@/lib/daftar";
import { ambilKonfigurasiEntitas } from "@/lib/konfigurasiDataInduk";
import { ambilDaftarOpsi } from "@/lib/dataInduk";
import { buatDataIndukFormulir } from "@/lib/aksi/dataInduk";
import { bolehLihatHarga, hakDataInduk, hanyaTambahBarang, punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { wajibPengajuan } from "@/lib/pengajuanPerubahan";
import { NILAI_BERSAMA, lingkupPerusahaan, saringMilikAtauBersama } from "@/lib/perusahaan";
import Ikon from "@/komponen/ui/Ikon";
import Laci from "@/komponen/ui/Laci";
import PenampilToast from "@/komponen/ui/Toast";
import PengajuanHargaMinimumMenunggu from "@/komponen/persetujuan/PengajuanHargaMinimumMenunggu";
import DaftarBarang, { type OpsiSaringan } from "@/komponen/data-induk/barang/DaftarBarang";
import FormulirTambahBarang, { type OpsiAkunBarang } from "@/komponen/data-induk/barang/FormulirTambahBarang";

/*
 * Halaman Barang & Jasa (Figma 17:2415 Superadmin dan Pemilik, 17:3192 Gudang, 17:3742 HP). Khusus slug "barang";
 * slug data induk lain tetap memakai tabel generik di [entitas]/page.tsx. Pencarian dan saringan dibaca dari query
 * string (q, jenis, kelompok, status, hal) dan diubah DaftarBarang tanpa memuat ulang halaman. Laci tambah dibuka lewat
 * ?tambah=1 (pola Laci). Peran tanpa harga (Gudang) hanya melihat barang fisik dan tidak menerima kolom harga sama
 * sekali: kolomnya tidak dipilih dari basis data, jadi tidak mungkin ikut ke HTML maupun payload RSC.
 */

const UKURAN = 30;
const JALUR = "/data-induk/barang";
const STATUS: Record<string, { label: string; where: Prisma.BarangWhereInput; harga?: boolean }> = {
  aktif: { label: "Aktif", where: { aktif: true } },
  nonaktif: { label: "Nonaktif", where: { aktif: false } },
  titipan: { label: "Titipan klien", where: { titipanKlien: true }, harga: true },
  "harga-belum": { label: "Harga belum ditetapkan", where: { hargaBelumDitetapkan: true }, harga: true },
};

type Kelompok = { id: string; nama: string; indukId: string | null };

/** Kategori berurut pohon (induk lalu anaknya, menjorok) dan himpunan id keturunan tiap kategori untuk saringan. */
function susunKelompok(semua: Kelompok[]) {
  const anak = new Map<string | null, Kelompok[]>();
  for (const k of semua) anak.set(k.indukId, [...(anak.get(k.indukId) ?? []), k]);
  const urut: { id: string; nama: string; tingkat: number }[] = [];
  const dikunjungi = new Set<string>();
  const jalan = (indukId: string | null, tingkat: number) => {
    for (const k of anak.get(indukId) ?? []) {
      if (dikunjungi.has(k.id)) continue;
      dikunjungi.add(k.id);
      urut.push({ id: k.id, nama: k.nama, tingkat });
      jalan(k.id, tingkat + 1);
    }
  };
  jalan(null, 0);
  // induk yang tidak ada (data rusak) tetap tampil di akhir
  for (const k of semua) if (!dikunjungi.has(k.id)) urut.push({ id: k.id, nama: k.nama, tingkat: 0 });
  const keturunan = (id: string): string[] => [id, ...(anak.get(id) ?? []).flatMap((k) => (k.id === id ? [] : keturunan(k.id)))];
  return { urut, keturunan };
}

const pertama = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const rupiah = (n: number) => n.toLocaleString("id-ID");

export default async function HalamanBarang({ pengguna, searchParams }: { pengguna: PenggunaSesi; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const mentah = await searchParams;
  const param = await bacaParamDaftar(Promise.resolve(mentah), UKURAN);
  const lihatHarga = bolehLihatHarga(pengguna);
  const terbatas = hanyaTambahBarang(pengguna);
  const bolehTambah = punyaHak(pengguna, hakDataInduk("barang").tulis);

  const semuaKelompok = await db.kelompokBarang.findMany({ select: { id: true, nama: true, indukId: true }, orderBy: [{ urutan: "asc" }, { nama: "asc" }] });
  const { urut: kelompokUrut, keturunan } = susunKelompok(semuaKelompok);
  const opsiKelompok = kelompokUrut.map((k) => ({ id: k.id, label: `${"   ".repeat(k.tingkat)}${k.nama}` }));

  const jenisSah = terbatas ? "" : ["BARANG", "JASA"].includes(pertama(mentah.jenis)) ? pertama(mentah.jenis) : "";
  const kelompokSah = semuaKelompok.some((k) => k.id === pertama(mentah.kelompok)) ? pertama(mentah.kelompok) : "";
  const statusMentah = pertama(mentah.status);
  const statusSah = STATUS[statusMentah] && (lihatHarga || !STATUS[statusMentah].harga) ? statusMentah : "";

  const lingkup = await lingkupPerusahaan();
  const dan: Prisma.BarangWhereInput[] = [saringMilikAtauBersama(lingkup.perusahaanId)];
  // Gudang murni urusan fisik: jasa tidak tampil
  if (terbatas) dan.push({ jenis: "BARANG" });
  if (param.q) dan.push({ OR: [{ kode: { contains: param.q, mode: "insensitive" } }, { nama: { contains: param.q, mode: "insensitive" } }] });
  if (jenisSah) dan.push({ jenis: jenisSah as "BARANG" | "JASA" });
  if (kelompokSah) dan.push({ kelompokId: { in: keturunan(kelompokSah) } });
  if (statusSah) dan.push(STATUS[statusSah].where);
  const where: Prisma.BarangWhereInput = { AND: dan };

  const pilihDasar = { id: true, kode: true, nama: true, jenis: true, satuan: true, aktif: true, titipanKlien: true, kelompok: { select: { nama: true } } } as const;
  const [total, daftar] = await Promise.all([
    db.barang.count({ where }),
    db.barang.findMany({
      where,
      // kolom harga hanya dipilih untuk peran yang boleh melihatnya
      select: lihatHarga ? { ...pilihDasar, hargaBeli: true, hargaJual: true, hargaBelumDitetapkan: true } : pilihDasar,
      orderBy: [{ kode: "asc" }],
      skip: param.lewati,
      take: param.ambil,
    }),
  ]);
  type Baris = (typeof daftar)[number] & { hargaBeli?: unknown; hargaJual?: unknown; hargaBelumDitetapkan?: boolean };
  const baris = (daftar as Baris[]).map((b) => {
    const beli = lihatHarga ? Number(b.hargaBeli ?? 0) : 0;
    const jual = lihatHarga ? Number(b.hargaJual ?? 0) : 0;
    return { ...b, beli, jual, margin: beli > 0 && jual > 0 ? Math.round(((jual - beli) / jual) * 100) : null, belum: lihatHarga && !!b.hargaBelumDitetapkan };
  });

  // query string sekarang tanpa laci dan halaman, untuk tautan halaman, tutup laci, dan tombol tambah
  const dasar = new URLSearchParams();
  for (const [k, v] of Object.entries({ q: param.q, jenis: jenisSah, kelompok: kelompokSah, status: statusSah })) if (v) dasar.set(k, v);
  const href = (tambahan: Record<string, string>) => {
    const sp = new URLSearchParams(dasar);
    for (const [k, v] of Object.entries(tambahan)) sp.set(k, v);
    const s = sp.toString();
    return s ? `${JALUR}?${s}` : JALUR;
  };
  const hrefHal = (n: number) => href(n > 1 ? { hal: String(n) } : {});
  const hrefTambah = href({ ...(param.hal > 1 ? { hal: String(param.hal) } : {}), tambah: "1" });
  const tutupHref = hrefHal(param.hal);
  const laciTerbuka = bolehTambah && pertama(mentah.tambah) === "1";

  const jumlahHalaman = Math.max(1, Math.ceil(total / UKURAN));
  const dari = total === 0 ? 0 : param.lewati + 1;
  const sampai = Math.min(param.lewati + UKURAN, total);
  const adaSaringan = !!(param.q || jenisSah || kelompokSah || statusSah);

  const opsiJenis: OpsiSaringan[] = terbatas ? [] : [{ nilai: "BARANG", label: "Jenis: Barang" }, { nilai: "JASA", label: "Jenis: Jasa" }];
  const opsiStatus: OpsiSaringan[] = Object.entries(STATUS)
    .filter(([, s]) => lihatHarga || !s.harga)
    .map(([nilai, s]) => ({ nilai, label: s.label }));

  const tombolTambah = bolehTambah ? (
    <Link href={hrefTambah} scroll={false} className="tombol tombol-utama h-10 whitespace-nowrap">
      <Ikon nama="add" className="!text-[20px]" />
      Tambah barang
    </Link>
  ) : null;

  const lencanaJenis = (jenis: string) =>
    jenis === "JASA" ? <span className="lencana lencana-emerald">Jasa</span> : <span className="lencana lencana-blue">Barang</span>;
  const lencanaStatus = (b: (typeof baris)[number]) => (
    <span className="inline-flex flex-wrap gap-1">
      {b.titipanKlien ? <span className="lencana lencana-slate">Titipan klien</span> : b.aktif ? <span className="lencana lencana-emerald">Aktif</span> : <span className="lencana lencana-slate">Nonaktif</span>}
      {b.belum && <span className="lencana lencana-amber">Harga belum ditetapkan</span>}
    </span>
  );
  const tautanNama = (b: (typeof baris)[number], kelas: string) => (
    !bolehTambah ? (
      <span className={kelas}>{b.nama}</span>
    ) : (
    <Link href={`${JALUR}/${b.id}`} className={`${kelas} hover:underline`}>
      {b.nama}
    </Link>
    )
  );

  // isi laci: Gudang hanya kategori; peran lain juga pemilik dan akun khusus
  let isiLaci: React.ReactNode = null;
  if (laciTerbuka) {
    if (terbatas) {
      isiLaci = <FormulirTambahBarang aksi={buatDataIndukFormulir.bind(null, "barang")} tutupHref={tutupHref} mode="gudang" opsiKelompok={opsiKelompok} perusahaanBawaan={lingkup.perusahaan?.aktif ? lingkup.perusahaanId : null} />;
    } else {
      const config = ambilKonfigurasiEntitas("barang")!;
      const opsi = await ambilDaftarOpsi({ ...config, bidang: config.bidang.filter((b) => b.nama === "perusahaanId" || b.nama.startsWith("akun") && !b.virtual) });
      const opsiAkun = Object.fromEntries(["akunPendapatanId", "akunPersediaanId", "akunHppId", "akunBebanId"].map((k) => [k, opsi[k] ?? []])) as OpsiAkunBarang;
      isiLaci = (
        <FormulirTambahBarang
          aksi={buatDataIndukFormulir.bind(null, "barang")}
          tutupHref={tutupHref}
          mode="lengkap"
          opsiKelompok={opsiKelompok}
          opsiPerusahaan={[...(opsi.perusahaanId ?? []), { id: NILAI_BERSAMA, label: "Bersama (khusus Jasa)" }]}
          perusahaanBawaan={lingkup.perusahaan?.aktif ? lingkup.perusahaanId : null}
          opsiAkun={opsiAkun}
          hargaJualTerkunci={!punyaHak(pengguna, "katalog.kelola")}
          minimumDiajukan={wajibPengajuan(pengguna)}
        />
      );
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="judul-halaman">{terbatas ? "Barang" : "Barang & Jasa"}</h1>
        {tombolTambah && <div className="md:hidden">{tombolTambah}</div>}
      </div>

      {lihatHarga && <PengajuanHargaMinimumMenunggu />}

      <DaftarBarang
        nilai={{ q: param.q, jenis: jenisSah, kelompok: kelompokSah, status: statusSah }}
        opsiJenis={opsiJenis}
        opsiKelompok={opsiKelompok.map((o) => ({ nilai: o.id, label: o.label }))}
        opsiStatus={opsiStatus}
        total={total}
        aksi={tombolTambah}
      >
        <div className="md:overflow-hidden md:rounded-2xl md:border md:border-slate-200/70 md:bg-white md:shadow-[var(--shadow-card)]">
          {/* layar lebar: tabel dengan kepala lengket di dalam kotak gulir */}
          <div className="hidden max-h-[calc(100dvh-17rem)] min-h-[16rem] overflow-auto md:block">
            <table className="tabel">
              <thead className="sticky top-0 z-10 [&_th]:bg-slate-50">
                <tr>
                  <th>Kode</th>
                  <th>Nama</th>
                  <th>Kelompok</th>
                  <th>Jenis</th>
                  <th>Satuan</th>
                  {lihatHarga && <th className="text-right">Harga beli</th>}
                  {lihatHarga && <th className="text-right">Harga jual</th>}
                  {lihatHarga && <th className="text-right">Margin</th>}
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {baris.map((b) => (
                  <tr key={b.id}>
                    <td className="whitespace-nowrap text-slate-500">{b.kode}</td>
                    <td className="min-w-[12rem] max-w-[18rem]">{tautanNama(b, "font-medium text-slate-900")}</td>
                    <td className="text-slate-600">{b.kelompok?.nama ?? "-"}</td>
                    <td>{lencanaJenis(b.jenis)}</td>
                    <td className="text-slate-600">{b.satuan}</td>
                    {lihatHarga && <td className="text-right angka whitespace-nowrap">{b.beli > 0 ? rupiah(b.beli) : "-"}</td>}
                    {lihatHarga && <td className="text-right angka whitespace-nowrap">{b.jual > 0 ? rupiah(b.jual) : "-"}</td>}
                    {lihatHarga && <td className="text-right angka">{b.margin === null ? "-" : `${b.margin}%`}</td>}
                    <td>{lencanaStatus(b)}</td>
                  </tr>
                ))}
                {baris.length === 0 && (
                  <tr>
                    <td colSpan={lihatHarga ? 9 : 6} className="kosong">
                      {adaSaringan ? (
                        <>
                          Tidak ada {terbatas ? "barang" : "barang atau jasa"} yang cocok.{" "}
                          <Link href={JALUR} className="tombol-tautan">
                            Hapus saringan
                          </Link>
                        </>
                      ) : (
                        `Belum ada ${terbatas ? "barang" : "barang atau jasa"}.`
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* HP: kartu, 30 data per halaman */}
          <ul className="space-y-3 md:hidden">
            {baris.map((b) => (
              <li key={b.id} className="space-y-1.5 rounded-2xl border border-slate-200/70 bg-white px-4 py-3.5 shadow-[var(--shadow-card)]">
                <div className="flex items-start justify-between gap-3">
                  {tautanNama(b, "text-[15px] font-semibold leading-snug text-slate-900")}
                  <span className="shrink-0">{lencanaStatus(b)}</span>
                </div>
                <p className="text-xs text-slate-500">
                  {b.kode}
                  {b.kelompok && <> · {b.kelompok.nama}</>}
                </p>
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-xs text-slate-600">
                    {lencanaJenis(b.jenis)} {b.satuan}
                  </span>
                  {lihatHarga && (
                    <span className="whitespace-nowrap text-right">
                      <span className="angka text-[15px] font-semibold text-slate-900">{b.jual > 0 ? `Rp ${rupiah(b.jual)}` : "-"}</span>{" "}
                      <span className={`text-xs ${b.margin === null ? "text-slate-500" : "text-emerald-700"}`}>Margin {b.margin === null ? "-" : `${b.margin}%`}</span>
                    </span>
                  )}
                </div>
              </li>
            ))}
            {baris.length === 0 && (
              <li className="rounded-2xl border border-slate-200/70 bg-white px-4 py-8 text-center text-sm text-slate-400">
                {adaSaringan ? "Tidak ada yang cocok dengan pencarian atau saringan." : `Belum ada ${terbatas ? "barang" : "barang atau jasa"}.`}
              </li>
            )}
          </ul>

          <div className="mt-3 flex flex-col gap-2 px-1 text-xs text-slate-500 sm:flex-row md:mt-0 md:border-t md:border-slate-100 md:px-5 md:py-3 sm:items-center sm:justify-between md:px-5">
            <span>
              Menampilkan {dari} sampai {sampai} dari {total.toLocaleString("id-ID")}.{lihatHarga ? " Harga dalam Rupiah." : ""}
            </span>
            {jumlahHalaman > 1 && (
              <nav aria-label="Halaman" className="flex items-center gap-3">
                {param.hal > 1 ? (
                  <Link href={hrefHal(param.hal - 1)} className="text-slate-700 hover:underline">
                    Sebelumnya
                  </Link>
                ) : (
                  <span className="text-slate-300">Sebelumnya</span>
                )}
                <span className="font-semibold text-slate-900">
                  {param.hal} / {jumlahHalaman}
                </span>
                {param.hal < jumlahHalaman ? (
                  <Link href={hrefHal(param.hal + 1)} className="text-slate-700 hover:underline">
                    Berikutnya
                  </Link>
                ) : (
                  <span className="text-slate-300">Berikutnya</span>
                )}
              </nav>
            )}
          </div>
        </div>
      </DaftarBarang>

      {laciTerbuka && (
        <Laci judul="Tambah barang" subjudul={terbatas ? "Gudang hanya dapat menambah barang." : "Isi data barang atau jasa baru."} tutupHref={tutupHref} lebar="sm">
          {isiLaci}
        </Laci>
      )}
      <PenampilToast />
    </div>
  );
}
