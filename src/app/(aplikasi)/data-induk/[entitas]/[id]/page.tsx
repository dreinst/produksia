import Link from "next/link";
import { notFound } from "next/navigation";
import FormulirAksi from "@/komponen/FormulirAksi";
import FormulirDataInduk from "@/komponen/data-induk/FormulirDataInduk";
import FormLaporKerusakanInline from "@/komponen/persediaan/FormLaporKerusakanInline";
import { PemilihGudang } from "@/komponen/persediaan/EditorBarisPeminjaman";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import KartuBarangPemasok from "@/komponen/data-induk/KartuBarangPemasok";
import PanelKaryawan from "@/komponen/sdm/PanelKaryawan";
import PemilihFoto from "@/komponen/ui/PemilihFoto";
import { ambilKonfigurasiEntitas, konfigurasiTanpaHarga, rekamanUntukFormulir } from "@/lib/konfigurasiDataInduk";
import { ambilDaftarOpsi, delegasiBaca } from "@/lib/dataInduk";
import { hapusDataIndukFormulir, hapusFotoBarangFormulir, ubahDataIndukFormulir, ubahStokBarangFormulir, unggahFotoBarangFormulir } from "@/lib/aksi/dataInduk";
import { buatLaporanKerusakanFormulir } from "@/lib/aksi/kerusakan";
import { wajibHak } from "@/lib/otentikasi";
import { bolehLihatHarga, hakDataInduk, hanyaTambahBarang, punyaHak } from "@/lib/hakAkses";
import { db } from "@/lib/db";
import PengajuanHargaMinimumMenunggu from "@/komponen/persetujuan/PengajuanHargaMinimumMenunggu";
import { PERUSAHAAN_UTAMA, saringMilikAtauBersama, bolehAksesPerusahaan } from "@/lib/perusahaan";

export default async function HalamanUbahDataInduk({
  params,
  searchParams,
}: {
  params: Promise<{ entitas: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { entitas, id } = await params;
  const configLengkap = ambilKonfigurasiEntitas(entitas);
  if (!configLengkap) notFound();
  const pengguna = await wajibHak(hakDataInduk(entitas).tulis);
  // Gudang tidak menerima harga sama sekali: isian harga dibuang dan formulir hanya menerima kolom yang ditampilkan
  const lihatHarga = bolehLihatHarga(pengguna);
  const config = lihatHarga ? configLengkap : konfigurasiTanpaHarga(configLengkap);

  const rekaman = await delegasiBaca(config.model).findUnique({ where: { id } });
  if (!rekaman || !(await bolehAksesPerusahaan(typeof rekaman.perusahaanId === "string" ? rekaman.perusahaanId : null))) notFound();
  // Gudang hanya menambah barang (tahap 1 butir 2): data barang tampil baca saja, jasa tidak tampil sama sekali
  const bacaSaja = config.slug === "barang" && hanyaTambahBarang(pengguna);
  if (bacaSaja && rekaman.jenis !== "BARANG") notFound();
  const daftarOpsi = await ambilDaftarOpsi(config);
  // pemilik yang sudah diarsipkan tetap muncul di pilihan supaya tidak tergeser saat data ini disimpan ulang
  const pemilik = typeof rekaman.perusahaanId === "string" ? rekaman.perusahaanId : null;
  if (pemilik && daftarOpsi.perusahaanId && !daftarOpsi.perusahaanId.some((o) => o.id === pemilik)) {
    const arsip = await db.perusahaan.findUnique({ where: { id: pemilik }, select: { id: true, nama: true } });
    if (arsip) daftarOpsi.perusahaanId = [...daftarOpsi.perusahaanId, { id: arsip.id, label: `${arsip.nama} (diarsipkan)` }];
  }
  // stok dan laporan kerusakan barang memakai gudang dan akun milik pemilik barang atau bersama (D1 §3.3)
  const milikBarang = saringMilikAtauBersama(config.slug === "barang" ? (pemilik ?? PERUSAHAAN_UTAMA) : null);
  const judul = String(rekaman.nama ?? rekaman.kode ?? config.label);
  // Hanya id & ukuran; isi (Bytes) dilayani terpisah lewat /api/foto/[id]
  const daftarFoto = config.slug === "barang" ? await db.foto.findMany({ where: { barangId: id }, select: { id: true, ukuran: true, urutan: true }, orderBy: { urutan: "asc" } }) : null;
  const bolehLaporKerusakan = config.slug === "barang" && rekaman.jenis === "BARANG" && punyaHak(pengguna, "kerusakan.buat");
  // "Stok" & "Lapor barang rusak" sama-sama butuh stok per gudang barang ini; satu kueri dipakai berdua.
  const daftarGudangStok = config.slug === "barang" && rekaman.jenis === "BARANG"
    ? await db.gudang.findMany({
        where: milikBarang,
        orderBy: { kode: "asc" },
        select: { id: true, kode: true, nama: true, stok: { where: { barangId: id }, select: { jumlah: true } } },
      })
    : [];
  const paramGudang = (await searchParams).gudang;
  const gudangDipilih = Array.isArray(paramGudang) ? paramGudang[0] : paramGudang;
  const gudangId = daftarGudangStok.find((g) => g.id === gudangDipilih)?.id ?? daftarGudangStok[0]?.id ?? "";
  const stokSaatIni = daftarGudangStok.find((g) => g.id === gudangId)?.stok[0]?.jumlah;
  const daftarAkun = daftarGudangStok.length > 0 ? await db.akun.findMany({ where: { kelompok: false, ...milikBarang }, orderBy: { kode: "asc" }, select: { id: true, kode: true, nama: true } }) : [];

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "Data Induk" }, { label: config.label, href: `/data-induk/${entitas}` }]}
        judul={bacaSaja ? "Detail barang" : `Ubah ${config.label}`}
        subjudul={judul}
        aksi={
          <Link href={`/data-induk/${entitas}`} className="tombol tombol-garis">
            {bacaSaja ? "Kembali" : "Batal"}
          </Link>
        }
      />

      {config.slug === "barang" && lihatHarga && <PengajuanHargaMinimumMenunggu barangId={id} />}

      {bacaSaja ? (
        <RincianBarang rekaman={ambilKolomFisik(rekaman)} kelompok={daftarOpsi.kelompokId?.find((o) => o.id === rekaman.kelompokId)?.label ?? null} />
      ) : (
      <FormulirDataInduk
        config={config}
        daftarOpsi={daftarOpsi}
        nilai={lihatHarga ? rekaman : rekamanUntukFormulir(rekaman, config)}
        kecualiId={id}
        aksi={ubahDataIndukFormulir.bind(null, entitas, id)}
        labelTombol="Simpan perubahan"
        bidangTerkunci={config.bidang.flatMap((b) => (b.hakUbah && !punyaHak(pengguna, b.hakUbah) ? [b.nama] : []))}
      >
        <span className="text-xs text-slate-500">Bidang yang dikosongkan akan dihapus nilainya.</span>
      </FormulirDataInduk>
      )}

      {config.slug === "barang" && !bacaSaja && (
        <FormulirAksi
          aksi={hapusDataIndukFormulir.bind(null, entitas, id)}
          pesanKonfirmasi={`Hapus ${judul}? Tindakan tidak bisa dibatalkan. Barang yang sudah dipakai dokumen tidak bisa dihapus.`}
          alihkanKe={`/data-induk/${entitas}`}
          className="flex flex-wrap items-center gap-3"
        >
          <button type="submit" className="tombol-tautan-bahaya">
            Hapus {judul}
          </button>
        </FormulirAksi>
      )}

      {daftarGudangStok.length > 0 && (
        <div id="stok" className="kartu">
          <div className="kepala-kartu">
            <h2 className="judul-kartu">Stok Barang</h2>
            <p className="subjudul-kartu">Ubah angka di bawah untuk mengoreksi stok; otomatis membuat Penyesuaian Stok berjurnal di belakang layar, jadi jejak akuntansinya tetap ada.</p>
          </div>
          <FormulirAksi aksi={ubahStokBarangFormulir.bind(null, id)} pesanSukses="Stok diperbarui lewat Penyesuaian Stok otomatis." className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {daftarGudangStok.length > 1 ? (
                <div className="bidang">
                  <label className="label" htmlFor="gudangId">Gudang *</label>
                  {/* hanya id, kode, nama: stok bertipe Decimal tidak boleh dikirim ke komponen klien */}
                  <PemilihGudang daftarGudang={daftarGudangStok.map((g) => ({ id: g.id, kode: g.kode, nama: g.nama }))} gudangId={gudangId} />
                </div>
              ) : (
                <input type="hidden" name="gudangId" value={gudangId} />
              )}
              <div className="bidang">
                <label className="label" htmlFor="stok">Stok saat ini *</label>
                <input id="stok" name="stok" type="number" min={0} step="0.01" required defaultValue={stokSaatIni?.toString() ?? "0"} className="isian min-h-11" />
              </div>
              <div className="bidang">
                <label className="label" htmlFor="akunLawanId">Akun Lawan Penyesuaian *</label>
                <select id="akunLawanId" name="akunLawanId" required defaultValue="" className="isian min-h-11">
                  <option value="">-</option>
                  {daftarAkun.map((a) => (
                    <option key={a.id} value={a.id}>{a.kode} - {a.nama}</option>
                  ))}
                </select>
                <span className="petunjuk">Mis. &ldquo;Modal&rdquo; untuk saldo awal, &ldquo;Selisih Persediaan&rdquo; untuk koreksi opname.</span>
              </div>
            </div>
            <button type="submit" className="tombol tombol-utama w-full sm:w-auto min-h-11">Simpan stok</button>
          </FormulirAksi>
        </div>
      )}

      {daftarFoto && (
        <div id="foto" className="kartu">
          <div className="kepala-kartu">
            <h2 className="judul-kartu">Foto barang</h2>
          </div>
          {daftarFoto.length > 0 ? (
            <div className="mb-4 flex flex-wrap gap-4">
              {daftarFoto.map((f) => (
                <div key={f.id} className="flex flex-col items-center gap-1">
                  {/* eslint-disable-next-line @next/next/no-img-element -- foto privat dari API berhak akses, bukan aset statis */}
                  <img src={`/api/foto/${f.id}`} alt="" loading="lazy" className="h-20 w-20 object-cover rounded-lg border" />
                  <span className="text-xs text-slate-500">{Math.round(f.ukuran / 1000)} KB</span>
                  <FormulirAksi aksi={hapusFotoBarangFormulir.bind(null, f.id)} pesanKonfirmasi="Hapus foto ini?" className="inline">
                    <button type="submit" className="tombol-tautan-bahaya">
                      Hapus
                    </button>
                  </FormulirAksi>
                </div>
              ))}
            </div>
          ) : (
            <p className="petunjuk mb-4">Belum ada foto.</p>
          )}
          <FormulirAksi aksi={unggahFotoBarangFormulir.bind(null, id)} pesanSukses="Foto tersimpan" className="space-y-3">
            <PemilihFoto name="foto" maksimal={3} wajib label="Pilih / ambil foto" />
            <button type="submit" className="tombol tombol-utama w-full sm:w-auto min-h-11">
              Unggah foto
            </button>
          </FormulirAksi>
        </div>
      )}

      {config.slug === "pemasok" && <KartuBarangPemasok pemasokId={id} pengguna={pengguna} />}

      {config.slug === "karyawan" && <PanelKaryawan id={id} pengguna={pengguna} />}

      {bolehLaporKerusakan && (
        <div className="kartu">
          <div className="kepala-kartu">
            <h2 className="judul-kartu">Lapor barang rusak</h2>
            <p className="subjudul-kartu">Ketemu barang ini rusak saat cek stok? Lapor langsung di sini, tanpa pindah halaman. Menunggu persetujuan sebelum stok berkurang.</p>
          </div>
          {daftarGudangStok.length === 0 ? (
            <p className="redup">Belum ada gudang. Tambahkan gudang di Data Induk terlebih dulu.</p>
          ) : (
            <FormulirAksi aksi={buatLaporanKerusakanFormulir} pesanSukses="Dicatat sebagai draf. Klik “Ajukan” di halaman Laporan Kerusakan Barang untuk mengirimnya ke persetujuan." className="space-y-4">
              <input type="hidden" name="namaPelapor" value={pengguna.nama} />
              <FormLaporKerusakanInline
                barangId={id}
                daftarGudang={daftarGudangStok.map((g) => ({ id: g.id, kode: g.kode, nama: g.nama, tersedia: Number(g.stok[0]?.jumlah ?? 0) }))}
              />
            </FormulirAksi>
          )}
        </div>
      )}
    </div>
  );
}

/** Hanya kolom fisik barang yang diteruskan, supaya harga dan akun tidak ikut ke pohon render. */
function ambilKolomFisik(r: Record<string, unknown>): Record<string, unknown> {
  const { kode, nama, jenis, satuan, warna, stokMinimum, deskripsi } = r;
  return { kode, nama, jenis, satuan, warna, stokMinimum: Number(String(stokMinimum ?? 0)), deskripsi };
}

/**
 * Data barang baca saja untuk peran yang hanya menambah barang (Gudang). Hanya kolom fisik yang dibaca dari rekaman,
 * jadi harga dan akun khusus tidak ikut dirender.
 */
function RincianBarang({ rekaman, kelompok }: { rekaman: Record<string, unknown>; kelompok: string | null }) {
  const teks = (v: unknown) => (v === null || v === undefined || v === "" ? "-" : String(v));
  const isi: [string, string][] = [
    ["Kode", teks(rekaman.kode)],
    ["Nama", teks(rekaman.nama)],
    ["Jenis", rekaman.jenis === "JASA" ? "Jasa" : "Barang"],
    ["Kelompok", teks(kelompok)],
    ["Satuan", teks(rekaman.satuan)],
    ["Warna", teks(rekaman.warna)],
    ["Stok minimum", Number(String(rekaman.stokMinimum ?? 0)).toLocaleString("id-ID")],
    ["Deskripsi", teks(rekaman.deskripsi)],
  ];
  return (
    <div className="kartu max-w-2xl space-y-4">
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
        {isi.map(([label, nilai]) => (
          <div key={label} className={label === "Deskripsi" ? "sm:col-span-2" : undefined}>
            <dt className="text-xs font-semibold text-slate-500">{label}</dt>
            <dd className="mt-0.5 whitespace-pre-line break-words text-sm text-slate-900">{nilai}</dd>
          </div>
        ))}
      </dl>
      <p className="petunjuk">Data barang diubah Pemilik atau Superadmin. Stok tetap bisa dikoreksi di kartu Stok Barang di bawah.</p>
    </div>
  );
}
