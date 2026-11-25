import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { punyaHak } from "@/lib/hakAkses";
import { lingkupPerusahaan, bolehAksesPerusahaan } from "@/lib/perusahaan";
import { daftarAkunKasBank } from "@/lib/baganAkun";
import { bpjsBaris, nilaiPelunasanHonor } from "@/lib/sdm";
import { lunasiHonorEventFormulir } from "@/lib/aksi/penggajian";
import { formatTanggal, hariIniWib } from "@/lib/waktu";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import FormulirAksi from "@/komponen/FormulirAksi";
import { NomorDokumen } from "@/komponen/ui/Lencana";
import { SelPersetujuan } from "@/komponen/KontrolPersetujuan";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";

const rp = (v: { toString(): string } | number) => `Rp ${Number(v).toLocaleString("id-ID")}`;
const METODE: Record<string, string> = {
  TER_A: "TER A",
  TER_B: "TER B",
  TER_C: "TER C",
  PASAL17_TAHUNAN: "Pasal 17 setahun",
  TER_HARIAN: "TER harian",
  PASAL17_50: "Pasal 17 x 50%",
  LEWAT_GAJI: "Lewat gaji bulanan",
};

export default async function HalamanDetailPenggajian({ params }: { params: Promise<{ id: string }> }) {
  const pengguna = await wajibHak("penggajian.lihat");
  const { id } = await params;
  const g = await db.penggajian.findUnique({
    where: { id },
    include: {
      baris: { include: { karyawan: { select: { kode: true, nama: true } }, lunasLewatGaji: { select: { id: true, nomor: true } } }, orderBy: { karyawan: { nama: "asc" } } },
      akunKas: { select: { kode: true, nama: true } },
      proyek: { select: { id: true, kode: true, nama: true } },
      jurnal: { select: { nomor: true } },
      jurnalPelunasan: { select: { nomor: true } },
      jurnalPembalik: { select: { nomor: true } },
      perusahaan: { select: { kode: true, nama: true, warna: true } },
      rekapKehadiran: { select: { absenEventId: true, versi: true } },
      honorDilunasi: { select: { id: true, penggajian: { select: { id: true, nomor: true } } } },
    },
  });
  if (!g || !(await bolehAksesPerusahaan(g.perusahaanId))) notFound();
  const { perusahaanId } = await lingkupPerusahaan();
  if (perusahaanId && perusahaanId !== g.perusahaanId) notFound();
  const honor = g.jenis === "HONOR_EVENT";
  const bolehLunasi = honor && punyaHak(pengguna, "penggajian.buat") && g.statusPersetujuan === "DISETUJUI" && !g.dibatalkanPada && !g.jurnalPelunasanId;
  const nilaiLunas = nilaiPelunasanHonor(g.baris);
  const akunKas = bolehLunasi ? await daftarAkunKasBank(db, g.perusahaanId) : [];
  const hariIni = hariIniWib();
  const asalHonor = [...new Map(g.honorDilunasi.map((b) => [b.penggajian.id, b.penggajian])).values()];

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "SDM" }, { label: "Penggajian", href: "/sdm/penggajian" }, { label: g.nomor }]}
        judul={honor ? `Honor Event ${g.proyek?.kode ?? ""}` : `Gaji ${g.bulan}`}
        subjudul={honor ? `${g.proyek?.nama ?? ""}. Diakui ${formatTanggal(g.tanggal)}; crew lepas dilunasi lewat kas, karyawan inhouse lewat gaji bulanan.` : `Dibayar ${formatTanggal(g.tanggal)} dari ${g.akunKas.kode} - ${g.akunKas.nama}.`}
        aksi={<Link href="/sdm/penggajian" className="tombol tombol-garis">Kembali</Link>}
      />

      <div className="kartu grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
        <div>
          <span className="label">Nomor</span>
          <NomorDokumen nomor={g.nomor} />
        </div>
        <div>
          <span className="label">Perusahaan</span>
          <LencanaPerusahaan kode={g.perusahaan.kode} warna={g.perusahaan.warna} nama={g.perusahaan.nama} />
        </div>
        <div>
          <span className="label">Persetujuan</span>
          {g.dibatalkanPada ? (
            <span className="lencana lencana-rose">Dibatalkan {formatTanggal(g.dibatalkanPada)}</span>
          ) : (
            <SelPersetujuan jenis="penggajian" kode="penggajian" id={g.id} nomor={g.nomor} status={g.statusPersetujuan} diajukanOlehId={g.diajukanOlehId} pengguna={pengguna} catatanPenolakan={g.catatanPenolakan} />
          )}
        </div>
        <div>
          <span className="label">Jurnal</span>
          <span className="mono">{g.jurnal?.nomor ?? "-"}</span>
          {g.jurnalPelunasan && <span className="block mono text-slate-500">Pelunasan {g.jurnalPelunasan.nomor}</span>}
          {g.jurnalPembalik && <span className="block mono text-rose-700">Pembalik {g.jurnalPembalik.nomor}</span>}
        </div>
        <div>
          <span className="label">Bruto</span>
          <span className="angka">{rp(honor ? g.totalUpahEvent : D(g.totalGajiPokok, g.totalTunjangan, g.totalUpahEvent, g.totalBonus))}</span>
        </div>
        <div>
          <span className="label">PPh 21</span>
          <span className="angka">{rp(g.totalPph21)}</span>
        </div>
        <div>
          <span className="label">BPJS karyawan / perusahaan</span>
          <span className="angka">{rp(g.totalBpjsKaryawan)} / {rp(g.totalBpjsPerusahaan)}</span>
        </div>
        <div>
          <span className="label">{honor ? "Dibayar lewat kas" : "Dibayar"}</span>
          <span className="angka font-semibold">{rp(g.totalDibayar)}</span>
        </div>
        {honor && (
          <div className="col-span-2">
            <span className="label">Rekap absen</span>
            <span>{g.rekapKehadiran.length ? g.rekapKehadiran.map((r) => `acara #${r.absenEventId} versi ${r.versi}`).join(", ") : "-"}</span>
          </div>
        )}
        {!honor && asalHonor.length > 0 && (
          <div className="col-span-2">
            <span className="label">Melunasi honor event</span>
            <span className="flex flex-wrap gap-2">
              {asalHonor.map((h) => (
                <Link key={h.id} href={`/sdm/penggajian/${h.id}`} className="mono text-sky-700 hover:underline">{h.nomor}</Link>
              ))}
            </span>
          </div>
        )}
        {g.keterangan && (
          <div className="col-span-2">
            <span className="label">Keterangan</span>
            <span>{g.keterangan}</span>
          </div>
        )}
      </div>

      <div className="kartu kartu-tabel">
        <div className="bungkus-tabel">
          {honor ? (
            <table className="tabel min-w-[56rem] whitespace-nowrap">
              <thead>
                <tr>
                  <th>Karyawan</th>
                  <th>Peran</th>
                  <th className="text-right">Jam dibayar</th>
                  <th className="text-right">Hari</th>
                  <th className="text-right">Honor</th>
                  <th>PPh 21</th>
                  <th className="text-right">Kasbon</th>
                  <th className="text-right">Diterima</th>
                  <th>Pembayaran</th>
                </tr>
              </thead>
              <tbody>
                {g.baris.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <span className="mono text-slate-500">{b.karyawan.kode}</span> {b.karyawan.nama}
                      {b.jenisKaryawan === "INHOUSE" && <span className="lencana lencana-slate ml-2">Inhouse</span>}
                    </td>
                    <td>{b.peran ?? "-"}</td>
                    <td className="text-right angka">{((b.menitDibayar ?? 0) / 60).toLocaleString("id-ID", { maximumFractionDigits: 2 })}</td>
                    <td className="text-right angka">{b.hariKerja ?? "-"}</td>
                    <td className="text-right angka">{rp(b.upahEvent)}</td>
                    <td className="angka whitespace-nowrap">
                      {rp(b.pph21)} <span className="text-xs text-slate-500">{METODE[b.metodePph ?? ""] ?? ""}</span>
                    </td>
                    <td className="text-right angka">{rp(b.kasbon)}</td>
                    <td className="text-right angka font-semibold">{rp(b.diterima)}</td>
                    <td className="text-sm">
                      {b.jenisKaryawan === "INHOUSE" ? (
                        b.lunasLewatGaji ? <Link href={`/sdm/penggajian/${b.lunasLewatGaji.id}`} className="mono text-sky-700 hover:underline">{b.lunasLewatGaji.nomor}</Link> : <span className="text-slate-500">Menunggu gaji bulanan</span>
                      ) : g.jurnalPelunasan ? (
                        <span className="text-emerald-700">Lunas {g.dilunasiPada ? formatTanggal(g.dilunasiPada) : ""}</span>
                      ) : (
                        <span className="text-amber-700">Belum dibayar</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="tabel min-w-[72rem] whitespace-nowrap">
              <thead>
                <tr>
                  <th>Karyawan</th>
                  <th className="text-right">Gaji pokok</th>
                  <th className="text-right">Potongan absen</th>
                  <th className="text-right">Tunjangan</th>
                  <th className="text-right">Upah event</th>
                  <th className="text-right">Bonus</th>
                  <th className="text-right">Bruto pajak</th>
                  <th>PPh 21</th>
                  <th className="text-right">BPJS karyawan</th>
                  <th className="text-right">BPJS perusahaan</th>
                  <th className="text-right">Kasbon</th>
                  <th className="text-right">Potongan lain</th>
                  <th className="text-right">Diterima</th>
                </tr>
              </thead>
              <tbody>
                {g.baris.map((b) => {
                  const bp = bpjsBaris(b);
                  return (
                    <tr key={b.id}>
                      <td><span className="mono text-slate-500">{b.karyawan.kode}</span> {b.karyawan.nama}</td>
                      <td className="text-right angka">{rp(b.gajiPokok)}</td>
                      <td className="text-right angka">{b.alpa ? `${rp(b.potonganAbsen)} (${b.alpa} hari)` : "-"}</td>
                      <td className="text-right angka">{rp(b.tunjangan)}</td>
                      <td className="text-right angka">{rp(b.upahEvent)}</td>
                      <td className="text-right angka">{rp(b.bonus)}</td>
                      <td className="text-right angka">{b.metodePph ? rp(b.brutoPajak) : "-"}</td>
                      <td className="angka whitespace-nowrap">{rp(b.pph21)} <span className="text-xs text-slate-500">{METODE[b.metodePph ?? ""] ?? ""}</span></td>
                      <td className="text-right angka">{rp(bp.karyawan)}</td>
                      <td className="text-right angka">{rp(bp.perusahaan)}</td>
                      <td className="text-right angka">{rp(b.kasbon)}</td>
                      <td className="text-right angka" title={b.keteranganPotongan ?? undefined}>{rp(D(b.potonganLain, sisaTanpaRincian(b)))}</td>
                      <td className="text-right angka font-semibold">{rp(b.diterima)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {bolehLunasi && nilaiLunas.gt(0) && (
        <FormulirAksi aksi={lunasiHonorEventFormulir} className="kartu grid grid-cols-1 md:grid-cols-3 gap-4 items-end max-w-3xl" pesanKonfirmasi={`Bayar honor crew lepas ${rp(nilaiLunas)} dari kas yang dipilih?`}>
          <input type="hidden" name="id" value={g.id} />
          <div className="md:col-span-3">
            <h2 className="judul-kartu">Lunasi honor crew lepas</h2>
            <p className="subjudul-kartu">Jurnal Dr Hutang Gaji dan Upah / Cr Kas-Bank {rp(nilaiLunas)}, bertanda proyek.</p>
          </div>
          <div className="bidang">
            <label className="label" htmlFor="akunKasId">Dibayar dari *</label>
            <select id="akunKasId" name="akunKasId" className="isian" defaultValue={g.akunKasId} required>
              {akunKas.map((a) => (
                <option key={a.id} value={a.id}>{a.kode} - {a.nama}</option>
              ))}
            </select>
          </div>
          <div className="bidang">
            <label className="label" htmlFor="tanggal">Tanggal bayar *</label>
            <input id="tanggal" name="tanggal" type="date" className="isian" defaultValue={hariIni} max={hariIni} min={g.tanggal.toISOString().slice(0, 10)} required />
          </div>
          <button type="submit" className="tombol tombol-utama">Lunasi</button>
        </FormulirAksi>
      )}
    </div>
  );
}

function D(...nilai: { toString(): string }[]) {
  return nilai.reduce<number>((s, v) => s + Number(v), 0);
}

function sisaTanpaRincian(b: { potongan: { toString(): string }; pph21: { toString(): string }; kasbon: { toString(): string }; potonganLain: { toString(): string } } & Parameters<typeof bpjsBaris>[0]) {
  return Number(b.potongan) - Number(b.pph21) - Number(bpjsBaris(b).karyawan) - Number(b.kasbon) - Number(b.potonganLain);
}
