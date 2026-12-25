import Link from "next/link";
import { catatanTanpaHarga } from "@/lib/catatanAnggaran";
import { db } from "@/lib/db";
import { punyaHak, type Hak, type PenggunaSesi } from "@/lib/hakAkses";
import { D } from "@/lib/uang";
import type { ProyekKeuangan } from "@/lib/keuanganProyek";
import { statusSinkronAnggaran } from "@/lib/sinkronAnggaran";
import { hapusBarisAnggaranFormulir, samakanAnggaranBiayaProyekFormulir, sinkronAnggaranDariDokumenFormulir, tambahBarisAnggaranFormulir, ubahBarisAnggaranFormulir } from "@/lib/aksi/anggaranProyek";
import { muatPilihanKatalogBiaya } from "@/lib/katalogBiaya";
import IsianBarisAnggaran from "@/komponen/proyek/IsianBarisAnggaran";
import FormulirAksi from "@/komponen/FormulirAksi";
import Ikon from "@/komponen/ui/Ikon";
import { Rp } from "@/komponen/ui/Lencana";
import { rp, ambilTeks } from "./teksKeuangan";

function bannerSinkron(sp: Record<string, string | string[] | undefined>): string[] | null {
  const nomor = ambilTeks(sp.sinkron);
  if (!nomor) return null;
  const n = (k: string) => Math.max(0, Number.parseInt(ambilTeks(sp[k]), 10) || 0);
  const [a, u, h, k] = [n("tambah"), n("ubah"), n("hapus"), n("kategoriBaru")];
  const pesan =
    ambilTeks(sp.pertama) === "1"
      ? `${a} baris diimpor dari ${nomor}. Isi rencana biaya tiap baris.`
      : a + u + h === 0
        ? `Anggaran sudah sesuai dengan ${nomor}.`
        : `Anggaran diperbarui dari ${nomor}: ${u} harga berubah, ${a} ditambah, ${h} tidak ada lagi di dokumen. Rencana biaya yang sudah diisi tidak berubah.`;
  return k > 0 ? [pesan, `${k} kategori baru dibuat dari bagian dokumen; petakan akun bebannya di Pengaturan › Kategori Anggaran Proyek.`] : [pesan];
}

export async function TabAnggaran({ proyek, pengguna, sp }: { proyek: ProyekKeuangan; pengguna: PenggunaSesi; sp: Record<string, string | string[] | undefined> }) {
  const boleh = (h: Hak) => punyaHak(pengguna, h);
  const [buat, ubah, hapus] = [boleh("anggaran-proyek.buat"), boleh("anggaran-proyek.ubah"), boleh("anggaran-proyek.hapus")];
  const lihatPnw = boleh("penawaran.lihat");
  const lihatPsj = boleh("pesanan.lihat");
  const semuaBaris = await db.barisAnggaranProyek.findMany({
    where: { proyekId: proyek.id },
    orderBy: [{ kategori: { urutan: "asc" } }, { kategori: { nama: "asc" } }, { dibuatPada: "asc" }, { id: "asc" }],
    include: { kategori: { select: { nama: true } }, sumberPenawaran: { select: { nomor: true } }, sumberPesanan: { select: { nomor: true } } },
  });
  const baris = boleh("grade-event.kelola") ? semuaBaris : semuaBaris.map((b) => ({ ...b, catatan: catatanTanpaHarga(b.catatan) }));
  const pilihan = await muatPilihanKatalogBiaya(db, [...new Set(baris.flatMap((b) => (b.itemBiayaId ? [b.itemBiayaId] : [])))]);
  const status = await statusSinkronAnggaran(db, proyek.id);
  const sumberDok = [
    ...(lihatPnw ? (await db.penawaranPenjualan.findMany({ where: { proyekId: proyek.id, perusahaanId: proyek.perusahaan.id }, orderBy: [{ tanggal: "desc" }, { nomor: "desc" }], select: { id: true, nomor: true, status: true } })).map((d) => ({ ...d, jenis: "penawaran" as const, label: "Penawaran" })) : []),
    ...(lihatPsj ? (await db.pesananPenjualan.findMany({ where: { proyekId: proyek.id, perusahaanId: proyek.perusahaan.id }, orderBy: [{ tanggal: "desc" }, { nomor: "desc" }], select: { id: true, nomor: true, status: true } })).map((d) => ({ ...d, jenis: "pesanan" as const, label: "Pesanan" })) : []),
  ];
  const basi = [...status.values()].filter((s) => s.basi && (s.jenis === "penawaran" ? lihatPnw : lihatPsj));
  const totalRencana = baris.reduce((t, b) => t.plus(D(b.rencana)), D(0));
  const ubahId = ambilTeks(sp.ubahBaris);
  const banner = bannerSinkron(sp);
  const anggaranLpj = (await db.proyek.findUnique({ where: { id: proyek.id }, select: { anggaranBiaya: true } }))?.anggaranBiaya ?? null;
  const tampilSamakan = baris.length > 0 && ubah && boleh("data-induk.tulis") && (anggaranLpj === null || !D(anggaranLpj).equals(totalRencana));

  return (
    <section className="space-y-4">
      {banner && (
        <div role="status" className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 space-y-1">
          {banner.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      )}
      {basi.map((s) => (
        <div key={`${s.jenis}:${s.id}`} role="status" className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 flex flex-wrap items-center gap-3">
          <span>
            {s.nomor} berubah sejak anggaran terakhir diimpor ({s.jumlahBaris.toLocaleString("id-ID")} baris).
          </span>
          {buat && (
            <FormulirAksi aksi={sinkronAnggaranDariDokumenFormulir.bind(null, proyek.id)} className="inline">
              <input type="hidden" name="sumber" value={`${s.jenis}:${s.id}`} />
              <button type="submit" className="tombol tombol-garis tombol-kecil">
                <Ikon nama="sync" className="!text-[16px]" />
                Perbarui anggaran
              </button>
            </FormulirAksi>
          )}
        </div>
      ))}

      {buat && sumberDok.length > 0 && (
        <div className="kartu space-y-3">
          <h2 className="judul-kartu">Impor dari penawaran / pesanan</h2>
          <FormulirAksi aksi={sinkronAnggaranDariDokumenFormulir.bind(null, proyek.id)} className="flex flex-wrap items-end gap-3">
            <div className="space-y-1 w-full min-w-0 sm:w-auto">
              <label htmlFor="sumber-anggaran" className="label">
                Dokumen sumber
              </label>
              <select id="sumber-anggaran" name="sumber" required className="isian w-full sm:w-96">
                {sumberDok.map((d) => {
                  const st = status.get(`${d.jenis}:${d.id}`);
                  return (
                    <option key={`${d.jenis}:${d.id}`} value={`${d.jenis}:${d.id}`}>
                      {`${d.nomor} · ${d.label} · ${d.status}${st ? (st.basi ? " · perlu diperbarui" : " · sudah diimpor") : ""}`}
                    </option>
                  );
                })}
              </select>
            </div>
            <button type="submit" className="tombol tombol-garis">
              <Ikon nama="sync" className="!text-[18px]" />
              Impor / perbarui
            </button>
          </FormulirAksi>
        </div>
      )}

      {buat && (
        <div className="kartu space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="judul-kartu">Tambah baris anggaran</h2>
            <Link href="/data-induk/katalog-biaya" className="tombol-tautan text-sm">
              Lihat Katalog Biaya
            </Link>
          </div>
          <FormulirAksi aksi={tambahBarisAnggaranFormulir.bind(null, proyek.id)} pesanSukses="Baris anggaran ditambahkan" className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <IsianBarisAnggaran pilihan={pilihan} idAwalan="baru" />
            <div className="md:col-span-2">
              <button type="submit" className="tombol tombol-utama min-h-11 w-full sm:w-auto">
                <Ikon nama="add" className="!text-[18px]" />
                Tambah baris
              </button>
            </div>
          </FormulirAksi>
        </div>
      )}

      <div className="kartu kartu-tabel">
        <div className="bungkus-tabel">
          <table className="tabel min-w-[52rem]">
            <thead>
              <tr>
                <th>Kategori</th>
                <th>Uraian</th>
                <th>Vendor</th>
                <th className="text-right">Harga dokumen</th>
                <th className="text-right">Rencana</th>
                <th className="th-lekat" aria-label="Aksi" />
              </tr>
            </thead>
            <tbody>
              {baris.length === 0 ? (
                <tr>
                  <td colSpan={6} className="kosong">
                    Belum ada baris anggaran.
                  </td>
                </tr>
              ) : (
                baris.map((b) => {
                  const nomorSumber = b.sumberPenawaran?.nomor ?? b.sumberPesanan?.nomor ?? null;
                  if (ubah && ubahId === b.id)
                    return (
                      <tr key={b.id}>
                        <td colSpan={6}>
                          <FormulirAksi aksi={ubahBarisAnggaranFormulir.bind(null, proyek.id, b.id)} className="grid grid-cols-1 md:grid-cols-2 gap-4 py-2">
                            <IsianBarisAnggaran
                              pilihan={pilihan}
                              idAwalan={`ubah-${b.id}`}
                              awal={{
                                kategoriId: b.kategoriId,
                                deskripsi: b.deskripsi,
                                rencana: D(b.rencana).toFixed(2),
                                vendor: b.vendor ?? "",
                                catatan: b.catatan ?? "",
                                itemBiayaId: b.itemBiayaId,
                                satuan: b.satuan,
                                jumlah: b.jumlah === null ? null : D(b.jumlah).toFixed(2),
                                hargaSatuan: b.hargaSatuan === null ? null : D(b.hargaSatuan).toFixed(2),
                              }}
                            />
                            <div className="md:col-span-2 flex flex-wrap gap-3">
                              <button type="submit" className="tombol tombol-utama">
                                Simpan baris
                              </button>
                              <Link href={`/proyek/${proyek.id}/keuangan?tab=anggaran`} className="tombol tombol-garis">
                                Batal
                              </Link>
                            </div>
                          </FormulirAksi>
                        </td>
                      </tr>
                    );
                  return (
                    <tr key={b.id}>
                      <td className="text-slate-600">{b.kategori.nama}</td>
                      <td>
                        <div className="font-semibold text-slate-800">{b.deskripsi}</div>
                        {b.itemBiayaId && b.hargaSatuan !== null && D(b.hargaSatuan).isZero() && (
                          <span className="lencana lencana-amber my-0.5" title="Harga satuan Rp 0. Periksa harga item di Katalog Biaya">
                            Perlu dicek
                          </span>
                        )}
                        {b.itemBiayaId && b.jumlah !== null && b.hargaSatuan !== null && (
                          <div className="text-xs text-slate-500">
                            <span className="lencana lencana-blue mr-1">Katalog</span>
                            {D(b.jumlah).toNumber().toLocaleString("id-ID")} {b.satuan} × <Rp nilai={b.hargaSatuan} />
                          </div>
                        )}
                        {nomorSumber && <div className="text-xs text-slate-500">dari {nomorSumber}</div>}
                        {b.dihapusDariSumber && nomorSumber && <span className="lencana lencana-amber mt-1">Tidak ada lagi di {nomorSumber}</span>}
                        {b.catatan && <div className="text-xs text-slate-500">{b.catatan}</div>}
                      </td>
                      <td className="text-slate-600">{b.vendor ?? "-"}</td>
                      <td className="text-right">{b.nilaiAcuan === null ? "-" : <Rp nilai={b.nilaiAcuan} />}</td>
                      <td className="text-right">
                        <Rp nilai={b.rencana} />
                      </td>
                      <td className="td-lekat whitespace-nowrap">
                        <span className="flex items-center gap-3">
                          {ubah && (
                            <Link href={`/proyek/${proyek.id}/keuangan?tab=anggaran&ubahBaris=${b.id}`} className="tombol-tautan">
                              Ubah
                            </Link>
                          )}
                          {hapus && (
                            <FormulirAksi aksi={hapusBarisAnggaranFormulir.bind(null, proyek.id, b.id)} pesanKonfirmasi={`Hapus baris anggaran ${b.deskripsi}?`} className="inline">
                              <button type="submit" className="tombol-tautan-bahaya">
                                Hapus
                              </button>
                            </FormulirAksi>
                          )}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {baris.length > 0 && (
              <tfoot>
                <tr>
                  <th colSpan={4} className="text-left">
                    Total anggaran
                  </th>
                  <th className="text-right">
                    <Rp nilai={totalRencana} />
                  </th>
                  <th />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {tampilSamakan && (
        <div className="kartu flex flex-wrap items-center gap-3 text-sm">
          <span>
            Anggaran biaya event di LPJ {anggaranLpj === null ? "belum diisi" : rp(anggaranLpj)}, total anggaran per kategori {rp(totalRencana)}.
          </span>
          <FormulirAksi aksi={samakanAnggaranBiayaProyekFormulir.bind(null, proyek.id)} pesanSukses="Anggaran biaya LPJ disamakan." className="inline">
            <button type="submit" className="tombol tombol-garis tombol-kecil">
              Samakan anggaran biaya LPJ
            </button>
          </FormulirAksi>
        </div>
      )}
    </section>
  );
}
