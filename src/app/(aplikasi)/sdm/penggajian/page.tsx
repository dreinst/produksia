import Link from "next/link";
import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { punyaHak } from "@/lib/hakAkses";
import { bacaParamDaftar, cocokTeks } from "@/lib/daftar";
import KontrolDaftar from "@/komponen/ui/KontrolDaftar";
import TombolHapusDokumen from "@/komponen/TombolHapusDokumen";
import { NomorDokumen } from "@/komponen/ui/Lencana";
import { SelPersetujuan } from "@/komponen/KontrolPersetujuan";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import { lingkupPerusahaan } from "@/lib/perusahaan";
import BagianRekapAbsen, { rekapAbsen } from "@/komponen/sdm/BagianRekapAbsen";
import { formatTanggal } from "@/lib/waktu";

const rp = (v: { toString(): string } | number) => `Rp ${Number(v).toLocaleString("id-ID")}`;

export default async function HalamanPenggajian({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const pengguna = await wajibHak("penggajian.lihat");
  const bolehBuat = punyaHak(pengguna, "penggajian.buat");
  const bolehHapus = punyaHak(pengguna, "penggajian.hapus");
  const param = await bacaParamDaftar(searchParams);
  // Lingkup perusahaan (D1 §7.4, §8.4): satu perusahaan = penggajiannya saja; gabungan = kueri lama + kolom Perusahaan
  const { perusahaanId } = await lingkupPerusahaan();
  const cari = param.q ? { OR: [{ nomor: cocokTeks(param.q) }, { bulan: cocokTeks(param.q) }, { keterangan: cocokTeks(param.q) }] } : undefined;
  const where = perusahaanId ? { AND: [cari ?? {}, { perusahaanId }] } : cari;
  // Rekap absen (Honor Event selalu di DPRO): tampil untuk pengguna berakses DPRO dengan lingkup DPRO atau semua
  const rekap = await rekapAbsen(perusahaanId);
  const [total, daftar] = await Promise.all([
    db.penggajian.count({ where }),
    db.penggajian.findMany({
      where,
      include: { akunKas: true, proyek: { select: { kode: true } }, jurnal: { select: { nomor: true } }, jurnalPembalik: { select: { nomor: true } }, baris: { select: { id: true } }, perusahaan: { select: { kode: true, nama: true, warna: true } } },
      // bulan, bukan kunci periode (perusahaan selain utama berakhiran @id); periode hanya pemecah seri
      orderBy: [{ bulan: "desc" }, { periode: "desc" }],
      skip: param.lewati,
      take: param.ambil,
    }),
  ]);

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "SDM" }]}
        judul="Penggajian"
        subjudul="Gaji bulanan (satu dokumen per periode) dan Honor Event (satu dokumen per proyek dari rekap absen). Selama alur persetujuan menyala, jurnalnya baru dicatat setelah dokumen disetujui pengguna lain."
        aksi={bolehBuat && (
          <div className="flex flex-wrap gap-2">
            <Link href="/sdm/komponen-gaji" className="tombol tombol-garis">
              Komponen Gaji
            </Link>
            <Link href="/sdm/penggajian/baru" className="tombol tombol-utama">
              + Proses Gaji
            </Link>
          </div>
        )}
      />

      {rekap && <BagianRekapAbsen rekap={rekap} bolehBuat={bolehBuat} />}

      <div className="kartu kartu-tabel">
        <KontrolDaftar param={param} total={total} placeholder="Cari nomor / periode / keterangan…" />
        <div className="bungkus-tabel">
          <table className="tabel tabel-kartu min-w-[84rem]">
            <thead>
              <tr>
                <th>No</th>
                {!perusahaanId && <th>Perusahaan</th>}
                <th>Periode / proyek</th>
                <th>Tanggal</th>
                <th className="text-right">Karyawan</th>
                <th className="text-right">Gaji pokok / honor</th>
                <th className="text-right">Tunjangan</th>
                <th className="text-right">Potongan</th>
                <th className="text-right">Dibayar</th>
                <th>Dari</th>
                <th>Event</th>
                <th>Jurnal</th>
                <th>Persetujuan</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {daftar.map((p) => (
                <tr key={p.id} className={p.dibatalkanPada ? "opacity-60" : undefined}>
                  <td className="whitespace-nowrap">
                    <Link href={`/sdm/penggajian/${p.id}`} className="hover:underline">
                      <NomorDokumen nomor={p.nomor} />
                    </Link>
                    <span className="block text-xs text-slate-500">{p.jenis === "HONOR_EVENT" ? "Honor Event" : "Gaji bulanan"}</span>
                    {p.dibatalkanPada && <span className="block text-xs text-rose-700">Dibatalkan</span>}
                  </td>
                  {!perusahaanId && <td><LencanaPerusahaan kode={p.perusahaan.kode} warna={p.perusahaan.warna} nama={p.perusahaan.nama} /></td>}
                  <td className="mono">{p.jenis === "HONOR_EVENT" ? (p.proyek?.kode ?? "-") : p.bulan}</td>
                  <td className="text-slate-500 whitespace-nowrap">{p.tanggal.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}</td>
                  <td className="text-right angka">{p.baris.length}</td>
                  <td className="text-right angka">{rp(p.jenis === "HONOR_EVENT" ? p.totalUpahEvent : p.totalGajiPokok)}</td>
                  <td className="text-right angka">{rp(p.totalTunjangan)}</td>
                  <td className="text-right angka">{rp(p.totalPotongan)}</td>
                  <td className="text-right angka font-semibold whitespace-nowrap">{rp(p.totalDibayar)}</td>
                  <td className="text-slate-500 whitespace-nowrap">{p.akunKas.kode} - {p.akunKas.nama}</td>
                  <td className="text-slate-500">{p.proyek?.kode ?? "-"}</td>
                  <td className="mono text-slate-500 whitespace-nowrap">{p.jurnal?.nomor ?? "-"}</td>
                  <td>
                    {p.dibatalkanPada ? (
                      <span className="lencana lencana-rose whitespace-nowrap" title={`Dibatalkan ${formatTanggal(p.dibatalkanPada)} oleh ${p.dibatalkanOlehNama ?? "-"}${p.jurnalPembalik ? `, jurnal pembalik ${p.jurnalPembalik.nomor}` : ""}`}>
                        Dibatalkan
                      </span>
                    ) : (
                    <SelPersetujuan
                      jenis="penggajian"
                      kode="penggajian"
                      id={p.id}
                      nomor={p.nomor}
                      status={p.statusPersetujuan}
                      diajukanOlehId={p.diajukanOlehId}
                      pengguna={pengguna}
                      catatanPenolakan={p.catatanPenolakan}
                    />
                    )}
                  </td>
                  <td className="text-right">
                    {p.dibatalkanPada ? null : p.statusPersetujuan === "DISETUJUI" && p.jurnal ? (
                      <TombolHapusDokumen
                        jenis="penggajian"
                        id={p.id}
                        nomor={p.nomor}
                        boleh={bolehHapus}
                        label="Batalkan"
                        pesanKonfirmasi={`Batalkan ${p.nomor}? Jurnal ${p.jurnal.nomor} tidak dihapus, tetapi dibalik oleh jurnal pembalik bertanggal hari ini. Dokumen tetap tersimpan bertanda dibatalkan, dan bulan ${p.bulan} bisa diproses ulang.`}
                      />
                    ) : (
                      <TombolHapusDokumen jenis="penggajian" id={p.id} nomor={p.nomor} boleh={bolehHapus} />
                    )}
                  </td>
                </tr>
              ))}
              {daftar.length === 0 && <tr><td colSpan={perusahaanId ? 13 : 14} className="kosong">{param.q ? "Tidak ada yang cocok." : "Belum ada penggajian."}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
