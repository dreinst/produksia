import { punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import TombolHapusDokumen from "@/komponen/TombolHapusDokumen";
import KontrolDaftar from "@/komponen/ui/KontrolDaftar";
import { bacaParamDaftar, cocokTeks } from "@/lib/daftar";
import { db } from "@/lib/db";
import { daftarAkunKasBank } from "@/lib/baganAkun";
import { NomorDokumen } from "@/komponen/ui/Lencana";
import DaftarDokumenKasDraf from "@/komponen/kas-bank/DaftarDokumenKasDraf";
import FormulirAksi from "@/komponen/FormulirAksi";
import KolomPerusahaan from "@/komponen/KolomPerusahaan";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";
import { PERUSAHAAN_UTAMA, daftarPerusahaan, lingkupPerusahaan, perusahaanFormulir, saringMilikAtauBersama } from "@/lib/perusahaan";
import { PERINGATAN_PENDAPATAN_TANPA_FAKTUR, PERINGATAN_TANPA_EVENT } from "@/lib/verifikasi";
import { buatKasKeluarFormulir, buatKasMasukFormulir } from "@/lib/aksi/jurnal";
import RincianProyekKas from "@/komponen/kas-bank/RincianProyekKas";

const JENIS_KAS = {
  MASUK: {
    dokumen: "kas-masuk",
    sumber: "KAS_MASUK",
    awalan: "KM",
    judul: "Kas Masuk",
    sebutan: "kas masuk",
    aksi: buatKasMasukFormulir,
    peringatan: [PERINGATAN_PENDAPATAN_TANPA_FAKTUR, PERINGATAN_TANPA_EVENT],
    labelAkunKas: "Akun Kas/Bank Penerima *",
    labelAkunLawan: "Akun Lawan (sumber dana) *",
    petunjukKaryawan: "Wajib bila akun lawan 1-1700 Piutang Lain-lain (pengembalian kasbon tunai); kosongkan untuk akun lain.",
    petunjukProyek: "Dipakai untuk Laba Rugi per event dan LPJ. Ikut ke semua dokumen turunannya.",
    bagiProyek: false,
    kolomLawan: "Dari Akun",
    sisiKas: "debit",
    sisiLawan: "kredit",
  },
  KELUAR: {
    dokumen: "kas-keluar",
    sumber: "KAS_KELUAR",
    awalan: "KK",
    judul: "Kas Keluar",
    sebutan: "kas keluar",
    aksi: buatKasKeluarFormulir,
    peringatan: [PERINGATAN_TANPA_EVENT],
    labelAkunKas: "Akun Kas/Bank Sumber *",
    labelAkunLawan: "Akun Lawan (tujuan/beban) *",
    petunjukKaryawan: "Wajib bila akun lawan 1-1700 Piutang Lain-lain (kasbon diberikan); kosongkan untuk akun lain.",
    petunjukProyek: "Dipakai untuk Laba Rugi per event dan LPJ. Untuk satu pembayaran beberapa event, pakai Bagi ke beberapa proyek.",
    bagiProyek: true,
    kolomLawan: "Ke Akun",
    sisiKas: "kredit",
    sisiLawan: "debit",
  },
} as const;

export default async function HalamanKas({ jenis, pengguna, searchParams }: { jenis: keyof typeof JENIS_KAS; pengguna: PenggunaSesi; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const kas = JENIS_KAS[jenis];
  const bolehHapus = punyaHak(pengguna, `${kas.dokumen}.hapus`);
  const bolehBuat = punyaHak(pengguna, `${kas.dokumen}.buat`);
  const param = await bacaParamDaftar(searchParams);
  const lingkup = await lingkupPerusahaan();
  const p = lingkup.perusahaanId;
  const pf = perusahaanFormulir(lingkup);
  const cari = { sumber: kas.sumber, ...(param.q ? { OR: [{ nomor: cocokTeks(param.q) }, { keterangan: cocokTeks(param.q) }] } : {}) };
  const where = p ? { AND: [cari, { perusahaanId: p }] } : cari;
  const [daftarAkunKas, daftarAkun, total, daftarJurnal, daftarProyek, semuaPerusahaan, daftarKaryawanKasbon] = await Promise.all([
    daftarAkunKasBank(db, pf),
    db.akun.findMany({ where: { kelompok: false, ...saringMilikAtauBersama(pf) }, orderBy: { kode: "asc" } }),
    db.jurnal.count({ where }),
    db.jurnal.findMany({ where, include: { baris: { include: { akun: true } }, perusahaan: { select: { kode: true, nama: true, warna: true } } }, orderBy: { tanggal: "desc" }, skip: param.lewati, take: param.ambil }),
    db.proyek.findMany({ where: { status: { notIn: ["BATAL", "DIARSIP"] }, ...(pf ? { perusahaanId: pf } : {}) }, orderBy: { kode: "asc" }, select: { id: true, kode: true, nama: true, perusahaanId: true } }),
    daftarPerusahaan(true),
    db.karyawan.findMany({ where: { status: "AKTIF", ...(pf ? { perusahaanId: pf } : {}) }, orderBy: { nama: "asc" }, select: { id: true, kode: true, nama: true } }),
  ]);
  const kodePerusahaan = new Map(semuaPerusahaan.map((x) => [x.id, x.kode]));
  const akhiran = (milik: string | null) => (!pf && milik ? ` · ${kodePerusahaan.get(milik) ?? milik}` : "");

  return (
    <div className="space-y-8">
      <h1 className="judul-halaman">{kas.judul}</h1>

      {bolehBuat && (
      <FormulirAksi aksi={kas.aksi} verifikasi={{ judul: `Periksa ${kas.sebutan}`, peringatan: [...kas.peringatan] }} className="kartu grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
        {pf === PERUSAHAAN_UTAMA ? (
          <input type="hidden" name="perusahaanId" value={pf} />
        ) : (
          <>
            <KolomPerusahaan lingkup={lingkup} daftar={semuaPerusahaan.filter((x) => x.aktif)} />
            <div className="hidden md:block" />
          </>
        )}
        <div className="bidang">
          <label className="label" htmlFor="akunKasId">{kas.labelAkunKas}</label>
          <select id="akunKasId" name="akunKasId" required className="isian">
            <option value="">-</option>
            {daftarAkunKas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.kode} - {a.nama}
                {akhiran(a.perusahaanId)}
              </option>
            ))}
          </select>
        </div>

        <div className="bidang">
          <label className="label" htmlFor="akunLawanId">{kas.labelAkunLawan}</label>
          <select id="akunLawanId" name="akunLawanId" required className="isian">
            <option value="">-</option>
            {daftarAkun.map((a) => (
              <option key={a.id} value={a.id} data-jenis={a.jenis}>
                {a.kode} - {a.nama}
                {akhiran(a.perusahaanId)}
              </option>
            ))}
          </select>
        </div>

        <div className="bidang">
          <label className="label" htmlFor="karyawanId">Karyawan (khusus kasbon)</label>
          <select id="karyawanId" name="karyawanId" className="isian" defaultValue="">
            <option value="">Bukan kasbon</option>
            {daftarKaryawanKasbon.map((k) => (
              <option key={k.id} value={k.id}>
                {k.kode} - {k.nama}
              </option>
            ))}
          </select>
          <span className="petunjuk">{kas.petunjukKaryawan}</span>
        </div>

        <div className="bidang">
          <label className="label" htmlFor="jumlah">Jumlah *</label>
          <input id="jumlah" type="number" name="jumlah" step="0.01" min={0} required className="isian" />
        </div>

        <div className="bidang">
          <label className="label" htmlFor="keterangan">Keterangan</label>
          <input id="keterangan" type="text" name="keterangan" className="isian" />
        </div>
        <div className="bidang">
          <label className="label" htmlFor="proyekId">Proyek / Event</label>
          <select id="proyekId" name="proyekId" className="isian" defaultValue="">
            <option value="">Tanpa event</option>
            {daftarProyek.map((pr) => (
              <option key={pr.id} value={pr.id}>
                {pr.kode} - {pr.nama}
                {akhiran(pr.perusahaanId)}
              </option>
            ))}
          </select>
          <span className="petunjuk">{kas.petunjukProyek}</span>
        </div>

        {kas.bagiProyek && <RincianProyekKas daftarProyek={daftarProyek.map((pr) => ({ id: pr.id, label: `${pr.kode} - ${pr.nama}${akhiran(pr.perusahaanId)}` }))} />}

        <div className="md:col-span-2">
          <button type="submit" className="tombol tombol-utama">
            {`Catat ${kas.judul}`}
          </button>
        </div>
      </FormulirAksi>
      )}

      <DaftarDokumenKasDraf jenis={jenis} pengguna={pengguna} bolehHapus={bolehHapus} perusahaanId={p} />

      <div className="kartu kartu-tabel">
        <KontrolDaftar param={param} total={total} placeholder={`Cari nomor ${kas.awalan} / keterangan…`} />
        <div className="bungkus-tabel">
        <table className="tabel tabel-kartu min-w-[36rem]">
        <thead>
          <tr>
            <th>No</th>
            {!p && <th>Perusahaan</th>}
            <th>Tanggal</th>
            <th>Akun Kas/Bank</th>
            <th>{kas.kolomLawan}</th>
            <th className="text-right angka">Jumlah</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {daftarJurnal.map((e) => {
            const cashLine = e.baris.find((l) => Number(l[kas.sisiKas]) > 0);
            const counterLine = e.baris.find((l) => Number(l[kas.sisiLawan]) > 0);
            return (
              <tr key={e.id}>
                <td><NomorDokumen nomor={e.nomor} /></td>
                {!p && <td><LencanaPerusahaan kode={e.perusahaan.kode} warna={e.perusahaan.warna} nama={e.perusahaan.nama} /></td>}
                <td className="text-slate-500 whitespace-nowrap">{e.tanggal.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}</td>
                <td>{cashLine?.akun.nama}</td>
                <td>{counterLine?.akun.nama}</td>
                <td className="text-right angka">
                  {Number(cashLine?.[kas.sisiKas] ?? 0).toLocaleString("id-ID")}
                </td>
                <td className="text-right"><TombolHapusDokumen jenis="jurnal" id={e.id} nomor={e.nomor} boleh={bolehHapus} /></td>
              </tr>
            );
          })}
          {daftarJurnal.length === 0 && (
            <tr>
              <td colSpan={p ? 6 : 7} className="kosong">
                {param.q ? "Tidak ada yang cocok dengan pencarian." : `Belum ada ${kas.sebutan}.`}
              </td>
            </tr>
          )}
        </tbody>
        </table>
      </div></div>
    </div>
  );
}
