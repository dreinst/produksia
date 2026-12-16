import Link from "next/link";
import { db } from "@/lib/db";
import { hakDataInduk, hanyaTambahBarang, punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { aturAktifKategoriBarangFormulir, gabungKategoriBarangFormulir, tambahKategoriBarangFormulir } from "@/lib/aksi/kategoriBarang";
import Ikon from "@/komponen/ui/Ikon";
import Laci from "@/komponen/ui/Laci";
import PenampilToast from "@/komponen/ui/Toast";
import FormulirAksi from "@/komponen/FormulirAksi";
import DaftarBarang, { type OpsiSaringan } from "@/komponen/data-induk/barang/DaftarBarang";
import FormulirLaci from "@/komponen/data-induk/kategori/FormulirLaci";

/*
 * Kategori Barang & Jasa dalam satu daftar (Figma 18:3, laci 18:589, toast 18:631). Barang dan jasa sudah memakai satu
 * model KelompokBarang, jadi tidak ada migrasi. Jumlah di kategori induk sudah termasuk semua anaknya. Peran yang hanya
 * menambah barang (Gudang) melihat jumlah barang saja dan tidak bisa menggabung kategori.
 */

const UKURAN = 30;
const JALUR = "/data-induk/kelompok-barang";
const pertama = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

type Baris = { id: string; nama: string; jalur: string; tingkat: number; aktif: boolean; barang: number; jasa: number };

export default async function HalamanKategori({ pengguna, searchParams }: { pengguna: PenggunaSesi; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = pertama(sp.q).trim();
  const status = ["aktif", "nonaktif"].includes(pertama(sp.status)) ? pertama(sp.status) : "";
  const hal = Math.max(1, Number.parseInt(pertama(sp.hal), 10) || 1);
  const terbatas = hanyaTambahBarang(pengguna);
  const bolehTulis = punyaHak(pengguna, hakDataInduk("kelompok-barang").tulis);

  const [semua, hitung] = await Promise.all([
    db.kelompokBarang.findMany({ select: { id: true, nama: true, indukId: true, aktif: true, urutan: true }, orderBy: [{ urutan: "asc" }, { nama: "asc" }] }),
    db.barang.groupBy({ by: ["kelompokId", "jenis"], _count: { _all: true }, where: { kelompokId: { not: null } } }),
  ]);

  // susun pohon: induk lalu anaknya; jumlah induk = miliknya sendiri + semua keturunan
  const anak = new Map<string | null, typeof semua>();
  for (const k of semua) anak.set(k.indukId, [...(anak.get(k.indukId) ?? []), k]);
  const milik = new Map<string, { barang: number; jasa: number }>();
  for (const h of hitung) {
    const m = milik.get(h.kelompokId!) ?? { barang: 0, jasa: 0 };
    if (h.jenis === "JASA") m.jasa += h._count._all;
    else m.barang += h._count._all;
    milik.set(h.kelompokId!, m);
  }
  const urut: Baris[] = [];
  const dikunjungi = new Set<string>();
  const jalan = (indukId: string | null, tingkat: number, jalurInduk: string): { barang: number; jasa: number } => {
    const total = { barang: 0, jasa: 0 };
    for (const k of anak.get(indukId) ?? []) {
      if (dikunjungi.has(k.id)) continue;
      dikunjungi.add(k.id);
      const baris: Baris = { id: k.id, nama: k.nama, jalur: jalurInduk ? `${jalurInduk} › ${k.nama}` : k.nama, tingkat, aktif: k.aktif, barang: 0, jasa: 0 };
      urut.push(baris);
      const sub = jalan(k.id, tingkat + 1, baris.jalur);
      baris.barang = (milik.get(k.id)?.barang ?? 0) + sub.barang;
      baris.jasa = (milik.get(k.id)?.jasa ?? 0) + sub.jasa;
      total.barang += baris.barang;
      total.jasa += baris.jasa;
    }
    return total;
  };
  jalan(null, 0, "");
  for (const k of semua) if (!dikunjungi.has(k.id)) urut.push({ id: k.id, nama: k.nama, jalur: k.nama, tingkat: 0, aktif: k.aktif, barang: milik.get(k.id)?.barang ?? 0, jasa: milik.get(k.id)?.jasa ?? 0 });

  const kata = q.toLowerCase();
  // saat mencari, baris tampil rata dengan jalur lengkap supaya induknya tetap terbaca
  const tersaring = urut.filter((b) => (!kata || b.nama.toLowerCase().includes(kata)) && (!status || b.aktif === (status === "aktif")));
  const rata = Boolean(kata) || Boolean(status);
  const total = tersaring.length;
  const jumlahHalaman = Math.max(1, Math.ceil(total / UKURAN));
  const halaman = Math.min(hal, jumlahHalaman);
  const tampil = tersaring.slice((halaman - 1) * UKURAN, halaman * UKURAN);
  const dari = total === 0 ? 0 : (halaman - 1) * UKURAN + 1;
  const sampai = Math.min(total, halaman * UKURAN);

  const sisa = new URLSearchParams();
  if (q) sisa.set("q", q);
  if (status) sisa.set("status", status);
  const href = (tambah: Record<string, string>) => {
    const s = new URLSearchParams(sisa);
    for (const [k, v] of Object.entries(tambah)) s.set(k, v);
    return `${JALUR}?${s.toString()}`;
  };
  const tutupHref = sisa.toString() ? `${JALUR}?${sisa.toString()}` : JALUR;
  const hrefHal = (n: number) => href({ hal: String(n) });
  const laciTambah = bolehTulis && pertama(sp.tambah) === "1";
  const gabungId = bolehTulis && !terbatas ? pertama(sp.gabung) : "";
  const asalGabung = gabungId ? urut.find((b) => b.id === gabungId) : undefined;

  const opsiStatus: OpsiSaringan[] = [
    { nilai: "aktif", label: "Aktif" },
    { nilai: "nonaktif", label: "Nonaktif" },
  ];
  const judul = terbatas ? "Kategori Barang" : "Kategori Barang & Jasa";
  const tombolTambah = bolehTulis ? (
    <Link href={href({ tambah: "1" })} scroll={false} className="tombol tombol-utama h-10 whitespace-nowrap">
      <Ikon nama="add" className="!text-[20px]" />
      Tambah kategori
    </Link>
  ) : null;
  const lencanaStatus = (b: Baris) => (b.aktif ? <span className="lencana lencana-emerald">Aktif</span> : <span className="lencana lencana-slate">Nonaktif</span>);
  const angka = (n: number, warna: string) => <span className={`lencana ${n > 0 ? warna : "lencana-slate"} min-w-[1.75rem] justify-center`}>{n}</span>;
  const aksiBaris = (b: Baris) =>
    bolehTulis ? (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-semibold">
        <Link href={`${JALUR}/${b.id}`} className="text-navy-800 hover:underline">
          Ubah
        </Link>
        {!terbatas && (
          <Link href={href({ gabung: b.id })} scroll={false} className="text-navy-800 hover:underline">
            Gabung
          </Link>
        )}
        <FormulirAksi
          aksi={aturAktifKategoriBarangFormulir.bind(null, b.id, !b.aktif)}
          pesanKonfirmasi={b.aktif ? `Nonaktifkan kategori ${b.nama}? Barang di dalamnya tidak berubah.` : undefined}
          pesanSukses="Status kategori diperbarui"
          className="inline"
        >
          <button type="submit" className={b.aktif ? "text-rose-600 hover:underline" : "text-emerald-700 hover:underline"}>
            {b.aktif ? "Nonaktifkan" : "Aktifkan"}
          </button>
        </FormulirAksi>
      </div>
    ) : null;
  const punyaAnak = new Set(semua.flatMap((k) => (k.indukId ? [k.indukId] : [])));
  const namaBaris = (b: Baris) => (rata ? b.jalur : b.nama);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="judul-halaman">{judul}</h1>
        {tombolTambah && <div className="md:hidden">{tombolTambah}</div>}
      </div>
      <p className="rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-800">
        {terbatas
          ? "Jumlah di kategori induk sudah termasuk semua anaknya."
          : "Barang dan Jasa memakai satu daftar kategori. Jumlah di kategori induk sudah termasuk semua anaknya."}
      </p>

      <DaftarBarang
        nilai={{ q, jenis: "", kelompok: "", status }}
        opsiJenis={[]}
        opsiKelompok={[]}
        opsiStatus={opsiStatus}
        total={total}
        aksi={tombolTambah}
        placeholder="Cari kategori"
        satuanHasil="kategori"
      >
        <div className="md:overflow-hidden md:rounded-2xl md:border md:border-slate-200/70 md:bg-white md:shadow-[var(--shadow-card)]">
          <div className="hidden max-h-[calc(100dvh-19rem)] min-h-[16rem] overflow-auto md:block">
            <table className="tabel">
              <thead className="sticky top-0 z-10 [&_th]:bg-slate-50">
                <tr>
                  <th>Nama kategori</th>
                  <th className="text-right">Barang</th>
                  {!terbatas && <th className="text-right">Jasa</th>}
                  <th>Status</th>
                  {bolehTulis && <th>Aksi</th>}
                </tr>
              </thead>
              <tbody>
                {tampil.map((b) => (
                  <tr key={b.id} className={b.aktif ? undefined : "text-slate-400"}>
                    <td>
                      <span className="flex items-center gap-2" style={rata ? undefined : { paddingLeft: `${b.tingkat * 1.75}rem` }}>
                        <Ikon nama={!rata && punyaAnak.has(b.id) ? "expand_more" : "chevron_right"} className="!text-[18px] text-slate-400" />
                        <span className={b.tingkat === 0 && !rata ? "font-medium text-slate-900" : "text-slate-700"}>{namaBaris(b)}</span>
                      </span>
                    </td>
                    <td className="text-right">{angka(b.barang, "lencana-blue")}</td>
                    {!terbatas && <td className="text-right">{angka(b.jasa, "lencana-emerald")}</td>}
                    <td>{lencanaStatus(b)}</td>
                    {bolehTulis && <td>{aksiBaris(b)}</td>}
                  </tr>
                ))}
                {tampil.length === 0 && (
                  <tr>
                    <td colSpan={5} className="kosong">
                      {q || status ? (
                        <>
                          Tidak ada kategori yang cocok.{" "}
                          <Link href={JALUR} className="tombol-tautan">
                            Hapus saringan
                          </Link>
                        </>
                      ) : (
                        "Belum ada kategori."
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* HP: kartu, 30 data per halaman */}
          <ul className="space-y-3 md:hidden">
            {tampil.map((b) => (
              <li key={b.id} className="space-y-2 rounded-2xl border border-slate-200/70 bg-white px-4 py-3.5 shadow-[var(--shadow-card)]">
                <div className="flex items-start justify-between gap-3">
                  <span className={`text-[15px] font-semibold leading-snug ${b.aktif ? "text-slate-900" : "text-slate-400"}`}>{b.jalur}</span>
                  <span className="shrink-0">{lencanaStatus(b)}</span>
                </div>
                <p className="flex items-center gap-2 text-xs text-slate-600">
                  {angka(b.barang, "lencana-blue")} barang
                  {!terbatas && (
                    <>
                      {angka(b.jasa, "lencana-emerald")} jasa
                    </>
                  )}
                </p>
                {aksiBaris(b)}
              </li>
            ))}
            {tampil.length === 0 && <li className="rounded-2xl border border-slate-200/70 bg-white px-4 py-8 text-center text-sm text-slate-400">{q || status ? "Tidak ada kategori yang cocok." : "Belum ada kategori."}</li>}
          </ul>

          <div className="mt-3 flex flex-col gap-2 px-1 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between md:mt-0 md:border-t md:border-slate-100 md:px-5 md:py-3">
            <span>
              Menampilkan {dari} sampai {sampai} dari {total.toLocaleString("id-ID")}.
            </span>
            {jumlahHalaman > 1 && (
              <nav aria-label="Halaman" className="flex items-center gap-3">
                {halaman > 1 ? <Link href={hrefHal(halaman - 1)} className="text-slate-700 hover:underline">Sebelumnya</Link> : <span className="text-slate-300">Sebelumnya</span>}
                <span className="font-semibold text-slate-900">
                  {halaman} / {jumlahHalaman}
                </span>
                {halaman < jumlahHalaman ? <Link href={hrefHal(halaman + 1)} className="text-slate-700 hover:underline">Berikutnya</Link> : <span className="text-slate-300">Berikutnya</span>}
              </nav>
            )}
          </div>
        </div>
      </DaftarBarang>

      {laciTambah && (
        <Laci judul="Tambah kategori" subjudul={terbatas ? "Kategori ini dipakai barang." : "Kategori ini dipakai Barang dan Jasa."} tutupHref={tutupHref} lebar="sm">
          <FormulirLaci aksi={tambahKategoriBarangFormulir} tutupHref={tutupHref} pesanSukses="Kategori tersimpan">
            <div>
              <label className="label" htmlFor="kategori-nama">
                <span>
                  Nama kategori<span className="text-rose-500"> *</span>
                </span>
              </label>
              <input id="kategori-nama" name="nama" required maxLength={120} placeholder="Contoh: Perlengkapan Panggung" className="isian h-10" />
            </div>
            <div>
              <label className="label" htmlFor="kategori-induk">
                Kategori induk
              </label>
              <select id="kategori-induk" name="indukId" defaultValue="" className="isian h-10">
                <option value="">Tanpa induk (kategori utama)</option>
                {urut
                  .filter((b) => b.tingkat === 0)
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nama}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="kategori-aktif">
                Status
              </label>
              <select id="kategori-aktif" name="aktif" defaultValue="1" className="isian h-10">
                <option value="1">Aktif</option>
                <option value="0">Nonaktif</option>
              </select>
            </div>
          </FormulirLaci>
        </Laci>
      )}

      {asalGabung && (
        <Laci judul={`Gabung ${asalGabung.nama}`} subjudul="Barang, jasa, dan subkategorinya pindah ke kategori tujuan, lalu kategori ini dihapus." tutupHref={tutupHref} lebar="sm">
          <FormulirLaci aksi={gabungKategoriBarangFormulir.bind(null, asalGabung.id)} tutupHref={tutupHref} pesanSukses="Kategori digabung" labelTombol="Gabung">
            <p className="text-sm text-slate-600">
              {asalGabung.jalur} berisi {asalGabung.barang} barang dan {asalGabung.jasa} jasa.
            </p>
            <div>
              <label className="label" htmlFor="kategori-tujuan">
                <span>
                  Gabung ke<span className="text-rose-500"> *</span>
                </span>
              </label>
              <select id="kategori-tujuan" name="tujuanId" required defaultValue="" className="isian h-10">
                <option value="" disabled>
                  Pilih kategori tujuan
                </option>
                {urut
                  .filter((b) => b.id !== asalGabung.id && !b.jalur.startsWith(`${asalGabung.jalur} › `))
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.jalur}
                    </option>
                  ))}
              </select>
            </div>
          </FormulirLaci>
        </Laci>
      )}
      <PenampilToast />
    </div>
  );
}
