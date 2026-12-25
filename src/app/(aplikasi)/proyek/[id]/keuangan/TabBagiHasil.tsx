import Link from "next/link";
import { db } from "@/lib/db";
import { punyaHak, type Hak, type PenggunaSesi } from "@/lib/hakAkses";
import { D, type Desimal } from "@/lib/uang";
import { formatTanggal } from "@/lib/waktu";
import { daftarDokumenMitra, type BagiHasilProyek, type ProyekKeuangan, type RingkasanKeuangan } from "@/lib/keuanganProyek";
import { hapusMitraProyekFormulir, pindahUrutanMitraFormulir, tambahMitraProyekFormulir, ubahMitraProyekFormulir } from "@/lib/aksi/bagiHasil";
import FormulirAksi from "@/komponen/FormulirAksi";
import { SelPersetujuan } from "@/komponen/KontrolPersetujuan";
import TombolHapusDokumen from "@/komponen/TombolHapusDokumen";
import Ikon from "@/komponen/ui/Ikon";
import KartuKpi from "@/komponen/ui/KartuKpi";
import { LencanaStatus, NomorDokumen, Rp } from "@/komponen/ui/Lencana";
import AngkaMargin from "@/komponen/proyek/AngkaMargin";
import { rp, ambilTeks } from "./teksKeuangan";

export async function TabBagiHasil({ proyek, r, bh, pengguna, sp }: { proyek: ProyekKeuangan; r: RingkasanKeuangan; bh: BagiHasilProyek; pengguna: PenggunaSesi; sp: Record<string, string | string[] | undefined> }) {
  const boleh = (h: Hak) => punyaHak(pengguna, h);
  const [buatMitra, ubahMitra, hapusMitra] = [boleh("bagi-hasil.buat"), boleh("bagi-hasil.ubah"), boleh("bagi-hasil.hapus")];
  const aktif = proyek.perusahaan.aktif;
  const bayar = boleh("pembayaran-mitra.buat") && aktif;
  const lihatTalangan = boleh("talangan-mitra.lihat");
  const lihatBayar = boleh("pembayaran-mitra.lihat");
  const catatan = new Map((await db.mitraProyek.findMany({ where: { proyekId: proyek.id }, select: { id: true, catatan: true } })).map((m) => [m.id, m.catatan]));
  const daftarMitraInduk = buatMitra || ubahMitra ? await db.mitra.findMany({ where: { aktif: true }, select: { id: true, nama: true }, orderBy: { nama: "asc" }, take: 500 }) : [];
  const dokumen = lihatTalangan || lihatBayar ? await daftarDokumenMitra(db, proyek.id) : { talangan: [], pembayaran: [] };
  const ubahId = ambilTeks(sp.ubahMitra);
  const mitraBaru = ambilTeks(sp.mitraBaru) === "1";
  const ps = bh.penyelesaian;
  const modalMitra = bh.mitra.reduce((t, m) => t.plus(m.modalMasuk), D(0));
  const persenKembali = Number(ps.persenModalKembali.toString());
  const totalModalMasuk = modalMitra.plus(bh.perusahaan.modalMasuk);
  const totalModalKembali = ps.modalKembaliMitra.plus(bh.perusahaan.modalKembali);
  const totalLaba = ps.labaMitra.plus(bh.perusahaan.realisasi);
  const ketentuan = (m: { mode: string; nilai: Desimal }) => (m.mode === "NOMINAL" ? `${rp(m.nilai)} tetap` : `${Number(m.nilai.toString()).toLocaleString("id-ID")}% dari sisa`);

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KartuKpi judul="Margin dibagi" ikon="pie_chart" nilai={rp(ps.marginDibagi)} sub={`Diterima ${rp(ps.diterima)} dikurangi biaya aktual ${rp(ps.biayaAktual)}`} />
        <KartuKpi
          judul="Modal kembali ke mitra"
          ikon="handshake"
          nilai={rp(ps.modalKembaliMitra)}
          sub={ps.danaMitra.gt(0) ? `Mitra menalangi ${rp(ps.danaMitra)} dari biaya${persenKembali < 100 ? ` · ${ps.persenModalKembali.toString().replace(".", ",")}% kembali` : ""}` : "Tidak ada biaya yang ditalangi mitra"}
        />
        <KartuKpi judul="Laba untuk mitra" ikon="savings" nilai={rp(ps.labaMitra)} sub={`Perusahaan menyimpan laba ${rp(bh.perusahaan.realisasi)}`} />
        <KartuKpi judul="Sisa yang harus dibayar" ikon="account_balance_wallet" nilai={rp(bh.terutangTotal)} sub={`Sudah dibayar ${rp(bh.dibayarTotal)} dari ${rp(ps.totalHakMitra)}`} />
      </div>
      <p className="text-sm text-slate-600">Perkiraan (kontrak dikurangi anggaran): {rp(r.marginRencana)}. Hanya untuk rencana; yang dibayarkan hanya bagian dari margin kas.</p>
      {bh.peringatan.length > 0 && (
        <div role="status" className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 space-y-1">
          {bh.peringatan.map((p) => (
            <p key={p} className="flex items-start gap-2">
              <Ikon nama="error" className="!text-[18px]" />
              {p}
            </p>
          ))}
        </div>
      )}

      <div className="kartu kartu-tabel">
        <div className="kepala-kartu flex flex-wrap items-center justify-between gap-3">
          <h2 className="judul-kartu">Mitra dan pembagian</h2>
          {daftarMitraInduk.length > 0 && <DaftarMitraInduk daftar={daftarMitraInduk} />}
          {buatMitra && !mitraBaru && (
            <Link href={`/proyek/${proyek.id}/keuangan?tab=bagi-hasil&mitraBaru=1`} className="tombol tombol-garis">
              <Ikon nama="add" className="!text-[18px]" />
              Tambah mitra
            </Link>
          )}
        </div>
        {buatMitra && mitraBaru && (
          <div className="px-4 pb-4 space-y-2">
            <FormulirAksi aksi={tambahMitraProyekFormulir.bind(null, proyek.id)} pesanSukses="Mitra ditambahkan" className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <IsianMitra idAwalan="baru" />
              <div className="md:col-span-2 flex flex-wrap gap-3">
                <button type="submit" className="tombol tombol-utama">
                  Simpan mitra
                </button>
                <Link href={`/proyek/${proyek.id}/keuangan?tab=bagi-hasil`} className="tombol tombol-garis">
                  Tutup
                </Link>
              </div>
            </FormulirAksi>
            <p className="petunjuk">Nominal tetap dibayar lebih dulu sesuai urutan. Persen dihitung dari sisa setelah nominal tetap, dan sisanya untuk perusahaan.</p>
          </div>
        )}
        <div className="bungkus-tabel">
          <table className="tabel min-w-[72rem]">
            <thead>
              <tr>
                <th>No</th>
                <th>Mitra</th>
                <th>Ketentuan</th>
                <th className="text-right">Modal masuk</th>
                <th className="text-right">Modal kembali</th>
                <th className="text-right">Bagian laba</th>
                <th className="text-right">Total hak</th>
                <th className="text-right">Dibayar</th>
                <th className="text-right">Terutang</th>
                <th>Status</th>
                <th className="th-lekat" aria-label="Aksi" />
              </tr>
            </thead>
            <tbody>
              {bh.mitra.length === 0 && (
                <tr>
                  <td colSpan={11} className="kosong">
                    Belum ada mitra untuk proyek ini. Seluruh margin tetap milik perusahaan.
                  </td>
                </tr>
              )}
              {bh.mitra.map((m, i) =>
                ubahMitra && ubahId === m.id ? (
                  <tr key={m.id}>
                    <td colSpan={11}>
                      <FormulirAksi aksi={ubahMitraProyekFormulir.bind(null, proyek.id, m.id)} className="grid grid-cols-1 md:grid-cols-2 gap-4 py-2">
                        <IsianMitra idAwalan={`ubah-${m.id}`} awal={{ nama: m.nama, mode: m.mode, nilai: m.nilai.toFixed(2), catatan: catatan.get(m.id) ?? "" }} />
                        <div className="md:col-span-2 flex flex-wrap gap-3">
                          <button type="submit" className="tombol tombol-utama">
                            Simpan mitra
                          </button>
                          <Link href={`/proyek/${proyek.id}/keuangan?tab=bagi-hasil`} className="tombol tombol-garis">
                            Batal
                          </Link>
                        </div>
                      </FormulirAksi>
                    </td>
                  </tr>
                ) : (
                  <tr key={m.id}>
                    <td className="angka">{i + 1}</td>
                    <td>
                      <div className="font-semibold text-slate-800">{m.nama}</div>
                      {catatan.get(m.id) && <div className="text-xs text-slate-500">{catatan.get(m.id)}</div>}
                    </td>
                    <td className="text-slate-600 whitespace-nowrap">{ketentuan(m)}</td>
                    <td className="text-right">
                      <Rp nilai={m.modalMasuk} />
                    </td>
                    <td className="text-right">
                      <Rp nilai={m.modalKembali} />
                    </td>
                    <td className="text-right">
                      <Rp nilai={m.realisasi} />
                      <div className="text-xs text-slate-500">perk. {rp(m.estimasi)}</div>
                    </td>
                    <td className="text-right font-semibold">
                      <Rp nilai={m.totalHak} />
                    </td>
                    <td className="text-right">
                      <Rp nilai={m.dibayar} />
                    </td>
                    <td className="text-right">
                      <AngkaMargin nilai={m.terutang} />
                    </td>
                    <td>
                      <LencanaStatus status={m.status} />
                    </td>
                    <td className="td-lekat whitespace-nowrap">
                      <span className="flex items-center gap-2">
                        {bayar && (
                          <Link href={`/proyek/${proyek.id}/keuangan/bayar/baru?mitra=${m.id}`} className="tombol-tautan">
                            Bayar
                          </Link>
                        )}
                        {ubahMitra && (
                          <>
                            <Link href={`/proyek/${proyek.id}/keuangan?tab=bagi-hasil&ubahMitra=${m.id}`} className="tombol-tautan">
                              Ubah
                            </Link>
                            <FormulirAksi aksi={pindahUrutanMitraFormulir.bind(null, proyek.id, m.id, "naik")} className="inline">
                              <button type="submit" aria-label="Naikkan urutan" title="Naikkan urutan" className="tombol tombol-garis tombol-kecil disabled:opacity-40" disabled={i === 0}>
                                <Ikon nama="arrow_upward" className="!text-[18px]" />
                              </button>
                            </FormulirAksi>
                            <FormulirAksi aksi={pindahUrutanMitraFormulir.bind(null, proyek.id, m.id, "turun")} className="inline">
                              <button type="submit" aria-label="Turunkan urutan" title="Turunkan urutan" className="tombol tombol-garis tombol-kecil disabled:opacity-40" disabled={i === bh.mitra.length - 1}>
                                <Ikon nama="arrow_downward" className="!text-[18px]" />
                              </button>
                            </FormulirAksi>
                          </>
                        )}
                        {hapusMitra && (
                          <FormulirAksi aksi={hapusMitraProyekFormulir.bind(null, proyek.id, m.id)} pesanKonfirmasi={`Hapus mitra ${m.nama}?`} className="inline">
                            <button type="submit" className="tombol-tautan-bahaya">
                              Hapus
                            </button>
                          </FormulirAksi>
                        )}
                      </span>
                    </td>
                  </tr>
                ),
              )}
              <tr>
                <td />
                <td className="font-semibold text-slate-800">Perusahaan (sisa)</td>
                <td className="text-slate-600">sisa</td>
                <td className="text-right">
                  <Rp nilai={bh.perusahaan.modalMasuk} />
                </td>
                <td className="text-right">
                  <Rp nilai={bh.perusahaan.modalKembali} />
                </td>
                <td className="text-right">
                  <Rp nilai={bh.perusahaan.realisasi} />
                  <div className="text-xs text-slate-500">perk. {rp(bh.perusahaan.estimasi)}</div>
                </td>
                <td className="text-right font-semibold">
                  <Rp nilai={bh.perusahaan.total} />
                </td>
                <td />
                <td />
                <td />
                <td className="td-lekat" />
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <th colSpan={3} className="text-left">
                  Total
                </th>
                <th className="text-right">
                  <Rp nilai={totalModalMasuk} />
                </th>
                <th className="text-right">
                  <Rp nilai={totalModalKembali} />
                </th>
                <th className="text-right">
                  <Rp nilai={totalLaba} />
                </th>
                <th className="text-right">
                  <Rp nilai={ps.totalTerdistribusi} />
                </th>
                <th className="text-right">
                  <Rp nilai={bh.dibayarTotal} />
                </th>
                <th className="text-right">
                  <Rp nilai={bh.terutangTotal} />
                </th>
                <th colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="px-4 py-3 text-sm text-slate-600">
          Total hak = modal kembali + bagian laba. Terdistribusi {rp(ps.totalTerdistribusi)} dari {rp(ps.diterima)} yang diterima.
          {ps.biayaAktual.gt(0) ? ` Modal kembali ${ps.persenModalKembali.toString().replace(".", ",")}%.` : ""}
        </p>
      </div>
      <p className="text-sm text-slate-600">
        Urutan pembagian: modal setiap pemodal dikembalikan lebih dulu (pro rata bila uang yang diterima belum menutup biaya); mitra nominal tetap dibayar sesuai urutan, masing-masing paling banyak sebesar sisa; mitra persen mendapat persennya dari sisa setelah nominal tetap; sisanya bagian perusahaan. Rugi tidak dibagi.
      </p>

      {lihatTalangan && (
        <div className="kartu kartu-tabel">
          <div className="kepala-kartu flex flex-wrap items-center justify-between gap-3">
            <h2 className="judul-kartu">Talangan mitra</h2>
            {boleh("talangan-mitra.buat") && aktif && (
              <Link href={`/proyek/${proyek.id}/keuangan/talangan/baru`} className="tombol tombol-garis">
                <Ikon nama="add" className="!text-[18px]" />
                Catat talangan
              </Link>
            )}
          </div>
          <div className="bungkus-tabel">
            <table className="tabel min-w-[64rem]">
              <thead>
                <tr>
                  <th>Nomor</th>
                  <th>Tanggal</th>
                  <th>Mitra</th>
                  <th>Akun beban</th>
                  <th>Uraian</th>
                  <th className="text-right">Jumlah</th>
                  <th>Status</th>
                  <th className="th-lekat" aria-label="Aksi" />
                </tr>
              </thead>
              <tbody>
                {dokumen.talangan.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="kosong">
                      Belum ada talangan mitra.
                    </td>
                  </tr>
                ) : (
                  dokumen.talangan.map((d) => (
                    <tr key={d.id}>
                      <td>
                        <Link href={`/proyek/${proyek.id}/keuangan/talangan/${d.id}`} className="hover:underline">
                          <NomorDokumen nomor={d.nomor} />
                        </Link>
                      </td>
                      <td className="whitespace-nowrap text-slate-500">{formatTanggal(d.tanggal)}</td>
                      <td className="text-slate-700">{d.mitra.nama}</td>
                      <td className="text-slate-600 whitespace-nowrap">
                        <span className="mono text-xs">{d.akunBeban.kode}</span> {d.akunBeban.nama}
                      </td>
                      <td className="text-slate-600">
                        {d.deskripsi}
                        {d.vendor && <div className="text-xs text-slate-500">{d.vendor}</div>}
                      </td>
                      <td className="text-right">
                        <Rp nilai={d.jumlah} />
                        {d.statusPersetujuan !== "DISETUJUI" && <div className="text-xs text-slate-500">belum dihitung</div>}
                      </td>
                      <td>
                        <SelPersetujuan jenis="talanganMitra" kode="talangan-mitra" id={d.id} nomor={d.nomor} status={d.statusPersetujuan} diajukanOlehId={d.diajukanOlehId} pengguna={pengguna} catatanPenolakan={d.catatanPenolakan} />
                      </td>
                      <td className="td-lekat whitespace-nowrap">
                        <span className="flex items-center gap-3">
                          <Link href={`/proyek/${proyek.id}/keuangan/talangan/${d.id}`} className="tombol-tautan">
                            Lihat
                          </Link>
                          <TombolHapusDokumen jenis="talanganMitra" id={d.id} nomor={d.nomor} boleh={boleh("talangan-mitra.hapus")} />
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {lihatBayar && (
        <div className="kartu kartu-tabel">
          <div className="kepala-kartu flex flex-wrap items-center justify-between gap-3">
            <h2 className="judul-kartu">Pembayaran ke mitra</h2>
            {bayar && bh.mitra.length > 0 && (
              <Link href={`/proyek/${proyek.id}/keuangan/bayar/baru`} className="tombol tombol-garis">
                <Ikon nama="account_balance_wallet" className="!text-[18px]" />
                Bayar mitra
              </Link>
            )}
          </div>
          <div className="bungkus-tabel">
            <table className="tabel min-w-[60rem]">
              <thead>
                <tr>
                  <th>Nomor</th>
                  <th>Tanggal</th>
                  <th>Mitra</th>
                  <th>Jenis</th>
                  <th>Catatan</th>
                  <th className="text-right">Jumlah</th>
                  <th>Status</th>
                  <th className="th-lekat" aria-label="Aksi" />
                </tr>
              </thead>
              <tbody>
                {dokumen.pembayaran.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="kosong">
                      Belum ada pembayaran ke mitra.
                    </td>
                  </tr>
                ) : (
                  dokumen.pembayaran.map((d) => (
                    <tr key={d.id}>
                      <td>
                        <Link href={`/proyek/${proyek.id}/keuangan/bayar/${d.id}`} className="hover:underline">
                          <NomorDokumen nomor={d.nomor} />
                        </Link>
                      </td>
                      <td className="whitespace-nowrap text-slate-500">{formatTanggal(d.tanggal)}</td>
                      <td className="text-slate-700">{d.mitra.nama}</td>
                      <td className="text-slate-600">{d.jenis === "MODAL" ? "Pengembalian modal" : "Bagi laba"}</td>
                      <td className="text-slate-600">{d.catatan ?? "-"}</td>
                      <td className="text-right">
                        <Rp nilai={d.jumlah} />
                        {d.statusPersetujuan !== "DISETUJUI" && <div className="text-xs text-slate-500">belum dihitung</div>}
                      </td>
                      <td>
                        <SelPersetujuan jenis="pembayaranMitra" kode="pembayaran-mitra" id={d.id} nomor={d.nomor} status={d.statusPersetujuan} diajukanOlehId={d.diajukanOlehId} pengguna={pengguna} catatanPenolakan={d.catatanPenolakan} />
                      </td>
                      <td className="td-lekat whitespace-nowrap">
                        <span className="flex items-center gap-3">
                          <Link href={`/proyek/${proyek.id}/keuangan/bayar/${d.id}`} className="tombol-tautan">
                            Lihat
                          </Link>
                          <TombolHapusDokumen jenis="pembayaranMitra" id={d.id} nomor={d.nomor} boleh={boleh("pembayaran-mitra.hapus")} />
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="kartu space-y-3">
        <h2 className="judul-kartu">Penyelesaian</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
          {(
            [
              ["Uang diterima", ps.diterima],
              ["Biaya aktual", ps.biayaAktual],
              ["Dana perusahaan", ps.danaPerusahaan],
              ["Dana mitra (talangan)", ps.danaMitra],
              ["Margin dibagi", ps.marginDibagi],
              ["Modal belum kembali", ps.modalBelumKembali],
              ["Modal kembali ke mitra", ps.modalKembaliMitra],
              ["Laba untuk mitra", ps.labaMitra],
              ["Total hak mitra", ps.totalHakMitra],
              ["Total perusahaan", ps.totalPerusahaan],
              ["Total terdistribusi", ps.totalTerdistribusi],
            ] as const
          ).map(([label, nilai]) => (
            <div key={label}>
              <dt className="teks-label">{label}</dt>
              <dd className="mt-1 font-semibold angka">{rp(nilai)}</dd>
            </div>
          ))}
          <div>
            <dt className="teks-label">Modal kembali</dt>
            <dd className="mt-1 font-semibold angka">{ps.persenModalKembali.toString().replace(".", ",")}%</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

const ID_DAFTAR_MITRA = "daftar-mitra-induk";

function DaftarMitraInduk({ daftar }: { daftar: { id: string; nama: string }[] }) {
  return (
    <datalist id={ID_DAFTAR_MITRA}>
      {daftar.map((m) => (
        <option key={m.id} value={m.nama} />
      ))}
    </datalist>
  );
}

function IsianMitra({ idAwalan, awal }: { idAwalan: string; awal?: { nama: string; mode: string; nilai: string; catatan: string } }) {
  return (
    <>
      <div className="space-y-1">
        <label htmlFor={`${idAwalan}-nama`} className="label">
          Nama mitra *
        </label>
        <input id={`${idAwalan}-nama`} name="nama" required maxLength={120} defaultValue={awal?.nama ?? ""} list={ID_DAFTAR_MITRA} autoComplete="off" className="isian" />
        <span className="petunjuk">Pilih mitra yang sudah ada, atau ketik nama baru untuk menambah data induk Mitra.</span>
      </div>
      <div className="space-y-1">
        <label htmlFor={`${idAwalan}-mode`} className="label">
          Jenis bagian
        </label>
        <select id={`${idAwalan}-mode`} name="mode" defaultValue={awal?.mode ?? "PERSEN"} className="isian">
          <option value="PERSEN">Persen dari laba</option>
          <option value="NOMINAL">Nominal tetap (Rp)</option>
        </select>
      </div>
      <div className="space-y-1">
        <label htmlFor={`${idAwalan}-nilai`} className="label">
          Nilai *
        </label>
        <input id={`${idAwalan}-nilai`} name="nilai" type="number" min="0.01" step="0.01" required defaultValue={awal?.nilai ?? ""} className="isian angka" />
        <p className="petunjuk">Persen bila jenisnya persen, rupiah bila nominal tetap</p>
      </div>
      <div className="space-y-1">
        <label htmlFor={`${idAwalan}-catatan`} className="label">
          Catatan
        </label>
        <input id={`${idAwalan}-catatan`} name="catatan" maxLength={500} defaultValue={awal?.catatan ?? ""} className="isian" />
      </div>
    </>
  );
}
