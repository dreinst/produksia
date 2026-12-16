import { db } from "@/lib/db";
import { lingkupArsip, lingkupPerusahaan, saringMilikAtauBersama } from "@/lib/perusahaan";
import { wajibHak } from "@/lib/otentikasi";
import { bolehLihatHarga } from "@/lib/hakAkses";
import { buatPenyesuaianPersediaanFormulir } from "@/lib/aksi/persediaan";
import FormulirAksi from "@/komponen/FormulirAksi";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import EditorBarisPenyesuaian from "@/komponen/persediaan/EditorBarisPenyesuaian";
import PesanLingkupArsip from "@/komponen/PesanLingkupArsip";

export default async function HalamanPenyesuaianBaru({ searchParams }: { searchParams: Promise<{ gudangId?: string }> }) {
  const pengguna = await wajibHak("penyesuaian.buat");
  // Gudang tidak menerima harga: harga pokok tidak dikirim, server yang menilai selisihnya (src/lib/aksi/persediaan.ts)
  const lihatHarga = bolehLihatHarga(pengguna);
  const { gudangId } = await searchParams;
  // Dokumen persediaan milik pemilik barang (P13): lingkup satu perusahaan = barang, gudang, dan akun lawan miliknya atau
  // bersama; gabungan = semua, yang berpemilik diberi akhiran kode. Barang perusahaan arsip tidak ditawarkan (ditolak server).
  const lingkup = await lingkupPerusahaan();
  const p = lingkup.perusahaanId;
  const arsip = lingkupArsip(lingkup);
  const [daftarGudang, daftarBarang, daftarAkun, pemetaan] = await Promise.all([
    db.gudang.findMany({ where: saringMilikAtauBersama(p), include: { perusahaan: { select: { kode: true } } }, orderBy: { kode: "asc" } }),
    db.barang.findMany({ where: { jenis: "BARANG", ...(p ? { perusahaanId: p } : {}), perusahaan: { aktif: true } }, include: { perusahaan: { select: { kode: true } } }, orderBy: { kode: "asc" } }),
    db.akun.findMany({ where: { kelompok: false, jenis: { in: ["MODAL", "BEBAN", "PENDAPATAN"] }, ...saringMilikAtauBersama(p) }, include: { perusahaan: { select: { kode: true } } }, orderBy: { kode: "asc" } }),
    db.pemetaanAkun.findUnique({ where: { id: "default" } }),
  ]);
  // stok hanya untuk gudang dan barang yang ditawarkan, supaya angka perusahaan lain tidak ikut terkirim (tinjauan P16 R3)
  const daftarStok = await db.stokBarang.findMany({ where: { gudangId: { in: daftarGudang.map((g) => g.id) }, barangId: { in: daftarBarang.map((b) => b.id) } } });
  const akhiran = (milik: { kode: string } | null) => (!p && milik ? ` · ${milik.kode}` : "");
  const gudangTerpilih = daftarGudang.find((g) => g.id === gudangId) ?? daftarGudang[0];
  const petaStok: Record<string, Record<string, number>> = {};
  for (const s of daftarStok) (petaStok[s.gudangId] ??= {})[s.barangId] = Number(s.jumlah);
  const akunModal = daftarAkun.find((a) => a.jenis === "MODAL");
  const akunLawanBawaan = pemetaan?.selisihPersediaanId ?? akunModal?.id ?? "";

  return (
    <div className="space-y-6 max-w-4xl">
      <KepalaHalaman
        jejak={[{ label: "Persediaan" }, { label: "Penyesuaian Stok", href: "/persediaan/penyesuaian" }]}
        judul="Penyesuaian Stok Baru"
        subjudul={`Isi jumlah sesudah penyesuaian; selisihnya dinilai dengan harga pokok${lihatHarga ? "" : " oleh sistem"} dan dijurnal ke akun lawan. Jumlah stok mencakup barang yang sedang dipinjam ke lokasi event, jadi saat opname hitung fisik di gudang ditambah yang masih di luar. Barang pinjaman yang hilang dikurangi di sini lalu ditautkan ke dokumen peminjamannya.`}
      />

      {arsip ? (
        <div className="kartu">
          <PesanLingkupArsip perusahaan={arsip} />
        </div>
      ) : !gudangTerpilih ? (
        <div className="kartu">
          <p className="redup">Belum ada gudang. Buat gudang dulu di Data Induk → Gudang.</p>
        </div>
      ) : (
        <FormulirAksi aksi={buatPenyesuaianPersediaanFormulir} className="kartu grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bidang">
            <label className="label" htmlFor="gudangId">Gudang *</label>
            {/* ganti gudang = muat ulang halaman agar stok sekarang ikut berubah */}
            <select id="gudangId" name="gudangId" required className="isian" defaultValue={gudangTerpilih.id} key={gudangTerpilih.id}>
              {daftarGudang.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.kode} - {g.nama}
                  {akhiran(g.perusahaan)}
                </option>
              ))}
            </select>
            {daftarGudang.length > 1 && (
              <span className="petunjuk">
                Stok sekarang mengikuti gudang {gudangTerpilih.nama}; untuk gudang lain buka{" "}
                {daftarGudang.filter((g) => g.id !== gudangTerpilih.id).map((g, i) => (
                  <span key={g.id}>
                    {i > 0 && ", "}
                    <a className="text-blue-600 hover:underline" href={`/persediaan/penyesuaian/baru?gudangId=${g.id}`}>{g.nama}</a>
                  </span>
                ))}
              </span>
            )}
          </div>

          <div className="bidang">
            <label className="label" htmlFor="akunLawanId">Akun lawan *</label>
            <select id="akunLawanId" name="akunLawanId" required className="isian" defaultValue={akunLawanBawaan}>
              <option value="">-</option>
              {daftarAkun.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.kode} - {a.nama}
                  {akhiran(a.perusahaan)}
                </option>
              ))}
            </select>
            <span className="petunjuk">Saldo awal → Modal (3-1000); opname/koreksi → Selisih Persediaan (5-1400)</span>
          </div>

          <div className="bidang md:col-span-2">
            <label className="label" htmlFor="keterangan">Keterangan</label>
            <input id="keterangan" name="keterangan" className="isian" placeholder="mis. Saldo awal persediaan / Opname September" />
          </div>

          <EditorBarisPenyesuaian
            gudangId={gudangTerpilih.id}
            petaStok={petaStok}
            daftarBarang={daftarBarang.map((b) => ({ id: b.id, kode: b.kode, nama: `${b.nama}${akhiran(b.perusahaan)}`, satuan: b.satuan, ...(lihatHarga ? { hargaBeli: Number(b.hargaBeli) } : {}) }))}
            tanpaHarga={!lihatHarga}
          />

          <div className="md:col-span-2">
            <button type="submit" className="tombol tombol-utama">
              Simpan Penyesuaian
            </button>
          </div>
        </FormulirAksi>
      )}
    </div>
  );
}
