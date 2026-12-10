import Link from "next/link";
import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { peranTertinggi, punyaHak } from "@/lib/hakAkses";
import { JENIS_PENGAJUAN_ITEM_BIAYA, ringkasanPengajuan } from "@/lib/pengajuanPerubahan";
import { LABEL_HARGA_NOL, LABEL_STATUS_ITEM, PANJANG_CATATAN_ITEM, PANJANG_NAMA_ITEM, PANJANG_SATUAN_ITEM, SATUAN_BAKU, hargaNol, teksAktif } from "@/lib/katalogBiaya";
import { hapusItemBiayaFormulir, tambahItemBiayaFormulir, ubahHargaItemBiayaFormulir, ubahItemBiayaFormulir, verifikasiItemBiayaFormulir } from "@/lib/aksi/katalogBiaya";
import { D } from "@/lib/uang";
import FormulirAksi from "@/komponen/FormulirAksi";
import Ikon from "@/komponen/ui/Ikon";
import GulirKeSini from "@/komponen/ui/GulirKeSini";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import { NomorDokumen, Rp } from "@/komponen/ui/Lencana";

/*
 * Data Induk › Katalog Biaya (src/lib/katalogBiaya.ts): item biaya baku per kategori anggaran dengan satuan dan harga
 * paten, dipilih di Baris Anggaran proyek. Pemegang hak lihat anggaran proyek melihat katalog. Pemegang
 * katalog-biaya.kelola menambah item dan mengubah harga: Pemilik/Superadmin langsung, peran lain lewat pengajuan ke
 * Pemilik (halaman Persetujuan). Satu panel ubah (harga, rincian, atau riwayat) tampil di atas daftar lewat parameter
 * alamat, supaya item yang ada di beberapa kategori tidak menggandakan formulirnya.
 */

const JALUR = "/data-induk/katalog-biaya";
const STATUS_SARING = ["semua", "aktif", "menunggu", "nonaktif", "harga0"] as const;
type SaringStatus = (typeof STATUS_SARING)[number];
const LABEL_SARING: Record<SaringStatus, string> = { semua: "Semua item", aktif: "Siap dipakai", menunggu: "Menunggu verifikasi / ditolak", nonaktif: "Nonaktif", harga0: "Harga 0, perlu dicek" };

const teks = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim() : "");
const tanggal = (d: Date) => d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
const kelasStatus: Record<string, string> = { MENUNGGU: "lencana-amber", TERVERIFIKASI: "lencana-emerald", DITOLAK: "lencana-rose" };

export default async function HalamanKatalogBiaya({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const pengguna = await wajibHak("anggaran-proyek.lihat");
  const sp = await searchParams;
  const kelola = punyaHak(pengguna, "katalog-biaya.kelola");
  const tertinggi = peranTertinggi(pengguna.peran);
  const cari = teks(sp.q).slice(0, 100);
  const saringKategori = teks(sp.kategori);
  const saringStatus: SaringStatus = (STATUS_SARING as readonly string[]).includes(teks(sp.status)) ? (teks(sp.status) as SaringStatus) : "semua";
  const panelHarga = teks(sp.harga);
  const panelUbah = teks(sp.ubah);
  const panelRiwayat = teks(sp.riwayat);

  const [kategori, item] = await Promise.all([
    db.kategoriAnggaran.findMany({ orderBy: [{ urutan: "asc" }, { nama: "asc" }], select: { id: true, nama: true } }),
    db.itemBiaya.findMany({
      where: {
        ...(cari ? { nama: { contains: cari, mode: "insensitive" as const } } : {}),
        ...(saringStatus === "aktif" ? { aktif: true, status: "TERVERIFIKASI" as const } : saringStatus === "menunggu" ? { status: { not: "TERVERIFIKASI" as const } } : saringStatus === "nonaktif" ? { aktif: false } : saringStatus === "harga0" ? { harga: 0, status: { not: "DITOLAK" as const } } : {}),
      },
      orderBy: { nama: "asc" },
      select: {
        id: true,
        nama: true,
        satuan: true,
        harga: true,
        aktif: true,
        status: true,
        catatan: true,
        dibuatOleh: true,
        kategori: { select: { kategoriId: true } },
        pengajuan: {
          where: { statusPersetujuan: "MENUNGGU", jenis: { in: [...JENIS_PENGAJUAN_ITEM_BIAYA] } },
          select: { nomor: true, jenis: true, sasaran: true, tahun: true, nilaiLama: true, nilaiBaru: true, teksLama: true, teksBaru: true, diajukanOleh: { select: { nama: true } } },
          orderBy: { tanggal: "asc" },
        },
        _count: { select: { barisAnggaran: true } },
      },
    }),
  ]);
  const namaKategori = new Map(kategori.map((k) => [k.id, k.nama]));
  const grup = kategori
    .filter((k) => !saringKategori || k.id === saringKategori)
    .map((k) => ({ ...k, item: item.filter((i) => i.kategori.some((x) => x.kategoriId === k.id)) }))
    .filter((g) => g.item.length > 0);
  const menungguAju = item.reduce((n, i) => n + i.pengajuan.length, 0);
  const perluVerifikasi = item.filter((i) => i.status !== "TERVERIFIKASI" && i.pengajuan.length === 0).length;
  // dihitung tanpa saringan supaya spanduk tetap memberi tahu walau daftar sedang disaring
  const jumlahHargaNol = await db.itemBiaya.count({ where: { harga: 0, status: { not: "DITOLAK" } } });

  // panel di atas daftar: item dicari ulang tanpa saringan supaya panel tetap tampil walau item tersaring
  const idPanel = panelHarga || panelUbah || panelRiwayat;
  const itemPanel = idPanel
    ? await db.itemBiaya.findUnique({
        where: { id: idPanel },
        select: {
          id: true,
          nama: true,
          satuan: true,
          harga: true,
          aktif: true,
          status: true,
          catatan: true,
          kategori: { select: { kategoriId: true } },
          pengajuan: { where: { statusPersetujuan: "MENUNGGU" }, select: { nomor: true } },
          riwayatHarga: { orderBy: { waktu: "desc" }, take: 20, select: { id: true, hargaLama: true, hargaBaru: true, penggunaNama: true, keterangan: true, waktu: true, pengajuan: { select: { nomor: true } } } },
        },
      })
    : null;
  const qsSaring = new URLSearchParams({ ...(cari ? { q: cari } : {}), ...(saringKategori ? { kategori: saringKategori } : {}), ...(saringStatus !== "semua" ? { status: saringStatus } : {}) }).toString();
  const alamatDaftar = `${JALUR}${qsSaring ? `?${qsSaring}` : ""}`;
  const alamatPanel = (jenis: "harga" | "ubah" | "riwayat", id: string) => `${JALUR}?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(qsSaring)), [jenis]: id }).toString()}#panel-item`;

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "Data Induk" }]}
        judul="Katalog Biaya"
        subjudul="Item biaya baku per kategori anggaran beserta satuan dan harga paten. Item yang sudah terverifikasi muncul di pilihan Baris Anggaran proyek; harga di baris disalin saat item dipilih."
      />

      {(menungguAju > 0 || (tertinggi && perluVerifikasi > 0) || jumlahHargaNol > 0) && (
        <div role="status" className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 space-y-1">
          {menungguAju > 0 && (
            <p>
              {menungguAju} pengajuan Katalog Biaya menunggu keputusan Pemilik.{" "}
              <Link href="/persetujuan#pengajuan-pemilik" className="font-semibold underline">
                Buka Persetujuan
              </Link>
            </p>
          )}
          {jumlahHargaNol > 0 && (
            <p>
              {jumlahHargaNol} item berharga Rp 0 dan perlu dicek. Isi harga yang benar supaya tandanya hilang.{" "}
              <Link href={`${JALUR}?status=harga0`} className="font-semibold underline">
                Tampilkan
              </Link>
            </p>
          )}
          {tertinggi && perluVerifikasi > 0 && (
            <p>
              {perluVerifikasi} item belum terverifikasi tanpa pengajuan (mis. hasil impor yang perlu dicek). Periksa lalu tekan Verifikasi.{" "}
              <Link href={`${JALUR}?status=menunggu`} className="font-semibold underline">
                Tampilkan
              </Link>
            </p>
          )}
        </div>
      )}

      {itemPanel && (
        <div id="panel-item" className="kartu space-y-4 scroll-mt-20">
          <GulirKeSini key={`${panelHarga ? "harga" : panelUbah ? "ubah" : "riwayat"}-${itemPanel.id}`} />
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="judul-kartu">{itemPanel.nama}</h2>
              <p className="text-sm text-slate-500">
                <Rp nilai={itemPanel.harga} /> per {itemPanel.satuan} · {LABEL_STATUS_ITEM[itemPanel.status]}
                {hargaNol(itemPanel.harga) && <span className="lencana lencana-amber ml-2">{LABEL_HARGA_NOL}</span>}
                {!itemPanel.aktif && " · nonaktif"}
              </p>
            </div>
            <Link href={alamatDaftar} className="tombol tombol-garis tombol-kecil">
              Tutup
            </Link>
          </div>

          {panelHarga && kelola && (
            <FormulirAksi
              aksi={ubahHargaItemBiayaFormulir.bind(null, itemPanel.id)}
              pesanSukses={tertinggi ? "Harga diubah." : "Pengajuan harga dikirim ke Pemilik."}
              alihkanKe={alamatDaftar}
              verifikasi={{ judul: tertinggi ? "Ubah harga baku?" : "Ajukan perubahan harga ke Pemilik?" }}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <input type="hidden" name="hargaDilihat" value={D(itemPanel.harga).toFixed(2)} />
              <div className="space-y-1">
                <span className="label">Harga sekarang</span>
                <div className="isian flex items-center bg-slate-50">
                  <Rp nilai={itemPanel.harga} />
                </div>
              </div>
              <div className="space-y-1">
                <label htmlFor="harga-baru" className="label">
                  Harga baru (Rp) per {itemPanel.satuan} *
                </label>
                <input id="harga-baru" name="harga" type="number" inputMode="decimal" min="0" step="0.01" required className="isian angka" />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label htmlFor="harga-alasan" className="label">
                  {tertinggi ? "Keterangan (tercatat di riwayat)" : "Keterangan untuk Pemilik"}
                </label>
                <input id="harga-alasan" name="catatan" maxLength={PANJANG_CATATAN_ITEM} className="isian" />
              </div>
              <div className="md:col-span-2 space-y-2">
                {!tertinggi && <p className="text-sm text-slate-600">Harga baru berlaku setelah Pemilik menyetujui. Nilai lama dan baru tampil di halaman Persetujuan.</p>}
                {itemPanel.pengajuan.length > 0 && <p className="text-sm text-amber-700">Item ini masih punya pengajuan {itemPanel.pengajuan.map((p) => p.nomor).join(", ")} yang menunggu.</p>}
                <button type="submit" className="tombol tombol-utama min-h-11 w-full sm:w-auto">
                  {tertinggi ? "Simpan harga" : "Ajukan perubahan harga"}
                </button>
              </div>
            </FormulirAksi>
          )}

          {panelUbah && kelola && (
            <FormulirAksi
              aksi={ubahItemBiayaFormulir.bind(null, itemPanel.id)}
              pesanSukses={tertinggi ? "Item disimpan." : "Disimpan. Perubahan nama, satuan, atau status aktif dikirim ke Pemilik."}
              alihkanKe={alamatDaftar}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <input type="hidden" name="namaDilihat" value={itemPanel.nama} />
              <input type="hidden" name="satuanDilihat" value={itemPanel.satuan} />
              <input type="hidden" name="aktifDilihat" value={teksAktif(itemPanel.aktif)} />
              {tertinggi || itemPanel.status === "TERVERIFIKASI" ? (
                <>
                  <IsianNama awal={itemPanel.nama} idAwalan="ubah" />
                  <IsianSatuan awal={itemPanel.satuan} idAwalan="ubah" />
                  <label className="flex items-center gap-2 text-sm md:col-span-2">
                    <input id="ubah-aktif" type="checkbox" name="aktif" defaultChecked={itemPanel.aktif} />
                    Aktif (muncul di pilihan baris anggaran)
                  </label>
                  {!tertinggi && (
                    <p className="text-sm text-slate-600 md:col-span-2">
                      Perubahan nama, satuan, atau status aktif dikirim ke Pemilik dan baru berlaku setelah disetujui; nilai lama dan baru tampil di halaman
                      Persetujuan. Kategori dan catatan langsung tersimpan.
                    </p>
                  )}
                </>
              ) : (
                <>
                  <input type="hidden" name="nama" value={itemPanel.nama} />
                  <input type="hidden" name="satuan" value={itemPanel.satuan} />
                  {itemPanel.aktif && <input type="hidden" name="aktif" value="on" />}
                  <p className="text-sm text-slate-600 md:col-span-2">Nama, satuan, dan harga item ini ikut diputuskan saat Pemilik memverifikasinya.</p>
                </>
              )}
              <PilihKategori kategori={kategori} terpilih={itemPanel.kategori.map((k) => k.kategoriId)} idAwalan="ubah" />
              <IsianCatatan awal={itemPanel.catatan ?? ""} idAwalan="ubah" />
              <div className="md:col-span-2">
                <button type="submit" className="tombol tombol-utama min-h-11 w-full sm:w-auto">
                  Simpan item
                </button>
              </div>
            </FormulirAksi>
          )}

          {panelRiwayat && (
            <div className="bungkus-tabel">
              <table className="tabel min-w-[36rem]">
                <thead>
                  <tr>
                    <th>Waktu</th>
                    <th className="text-right">Harga lama</th>
                    <th className="text-right">Harga baru</th>
                    <th>Oleh</th>
                  </tr>
                </thead>
                <tbody>
                  {itemPanel.riwayatHarga.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="kosong">
                        Belum ada riwayat harga.
                      </td>
                    </tr>
                  ) : (
                    itemPanel.riwayatHarga.map((r) => (
                      <tr key={r.id}>
                        <td className="whitespace-nowrap text-slate-600">{tanggal(r.waktu)}</td>
                        <td className="text-right">{r.hargaLama === null ? "-" : <Rp nilai={r.hargaLama} />}</td>
                        <td className="text-right font-semibold">
                          <Rp nilai={r.hargaBaru} />
                        </td>
                        <td className="text-slate-600">
                          <div>{r.penggunaNama}</div>
                          <div className="text-xs text-slate-500">
                            {r.keterangan}
                            {r.pengajuan && !r.keterangan?.includes(r.pengajuan.nomor) ? ` (${r.pengajuan.nomor})` : ""}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {kelola && (
        <details className="kartu group" open={item.length === 0 && !cari && saringStatus === "semua"}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
            <span className="judul-kartu">Tambah item</span>
            <Ikon nama="expand_more" className="transition-transform group-open:rotate-180" />
          </summary>
          <FormulirAksi
            aksi={tambahItemBiayaFormulir}
            pesanSukses={tertinggi ? "Item ditambahkan." : "Item ditambahkan dan dikirim ke Pemilik untuk diverifikasi."}
            className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <IsianNama idAwalan="baru" />
            <IsianSatuan idAwalan="baru" />
            <div className="space-y-1">
              <label htmlFor="baru-harga" className="label">
                Harga satuan (Rp, tanpa PPN) *
              </label>
              <input id="baru-harga" name="harga" type="number" inputMode="decimal" min="0" step="0.01" required className="isian angka" />
            </div>
            <IsianCatatan idAwalan="baru" />
            <PilihKategori kategori={kategori} terpilih={saringKategori ? [saringKategori] : []} idAwalan="baru" />
            <div className="md:col-span-2 space-y-2">
              {!tertinggi && <p className="text-sm text-slate-600">Item baru menunggu verifikasi Pemilik dan belum muncul di pilihan baris anggaran sampai disetujui.</p>}
              <button type="submit" className="tombol tombol-utama min-h-11 w-full sm:w-auto">
                <Ikon nama="add" className="!text-[18px]" />
                {tertinggi ? "Tambah item" : "Tambah dan ajukan verifikasi"}
              </button>
            </div>
          </FormulirAksi>
        </details>
      )}

      <form method="get" action={JALUR} className="kartu grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
        <div className="space-y-1">
          <label htmlFor="cari-item" className="label">
            Cari item
          </label>
          <input id="cari-item" name="q" type="search" defaultValue={cari} placeholder="Nama item" className="isian" />
        </div>
        <div className="space-y-1">
          <label htmlFor="saring-kategori" className="label">
            Kategori
          </label>
          <select id="saring-kategori" name="kategori" defaultValue={saringKategori} className="isian">
            <option value="">Semua kategori</option>
            {kategori.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="saring-status" className="label">
            Status
          </label>
          <select id="saring-status" name="status" defaultValue={saringStatus} className="isian">
            {STATUS_SARING.map((s) => (
              <option key={s} value={s}>
                {LABEL_SARING[s]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="tombol tombol-garis min-h-11">
          <Ikon nama="search" className="!text-[18px]" />
          Tampilkan
        </button>
      </form>

      {grup.length === 0 ? (
        <div className="kartu text-sm text-slate-500">{item.length === 0 && !cari && saringStatus === "semua" ? "Katalog Biaya masih kosong." : "Tidak ada item yang cocok dengan saringan."}</div>
      ) : (
        grup.map((g) => (
          <section key={g.id} className="kartu kartu-tabel" aria-labelledby={`kat-${g.id}`}>
            <div className="kepala-kartu">
              <h2 id={`kat-${g.id}`} className="judul-kartu">
                {g.nama} <span className="text-sm font-normal text-slate-500">· {g.item.length} item</span>
              </h2>
            </div>
            <div className="bungkus-tabel">
              <table className="tabel min-w-[30rem]">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th className="w-36 text-right">Harga baku</th>
                    <th className="th-lekat w-64" aria-label="Aksi" />
                  </tr>
                </thead>
                <tbody>
                  {g.item.map((i) => {
                    const lain = i.kategori.filter((k) => k.kategoriId !== g.id).map((k) => namaKategori.get(k.kategoriId) ?? "-");
                    const aju = i.pengajuan[0];
                    return (
                      <tr key={i.id} data-item={i.nama}>
                        <td>
                          <div className="font-semibold text-slate-800">{i.nama}</div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-slate-500">
                            <span>per {i.satuan}</span>
                            {i.status !== "TERVERIFIKASI" && <span className={`lencana ${kelasStatus[i.status]}`}>{LABEL_STATUS_ITEM[i.status]}</span>}
                            {hargaNol(i.harga) && i.status !== "DITOLAK" && (
                              <span className="lencana lencana-amber" title="Harga Rp 0. Isi harga yang benar">
                                {LABEL_HARGA_NOL}
                              </span>
                            )}
                            {!i.aktif && <span className="lencana lencana-slate">Nonaktif</span>}
                            {lain.length > 0 && <span>· juga di {lain.join(", ")}</span>}
                          </div>
                          {i.catatan && <div className="text-xs text-slate-500">{i.catatan}</div>}
                          {i.pengajuan.map((a) => (
                            <div key={a.nomor} className="mt-1 text-xs text-amber-700">
                              <NomorDokumen nomor={a.nomor} /> menunggu Pemilik: {ringkasanPengajuan(a)}
                              {a.diajukanOleh ? ` (oleh ${a.diajukanOleh.nama})` : ""}
                            </div>
                          ))}
                        </td>
                        <td className="whitespace-nowrap text-right font-semibold">
                          <Rp nilai={i.harga} />
                        </td>
                        <td className="td-lekat">
                          <span className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
                            {kelola && i.status === "TERVERIFIKASI" && (
                              <Link href={alamatPanel("harga", i.id)} className="tombol-tautan whitespace-nowrap">
                                {tertinggi ? "Ubah harga" : "Ajukan harga"}
                              </Link>
                            )}
                            {kelola && (
                              <Link href={alamatPanel("ubah", i.id)} className="tombol-tautan">
                                Ubah
                              </Link>
                            )}
                            <Link href={alamatPanel("riwayat", i.id)} className="tombol-tautan">
                              Riwayat
                            </Link>
                            {kelola && tertinggi && i.status !== "TERVERIFIKASI" && !aju && (
                              <FormulirAksi aksi={verifikasiItemBiayaFormulir.bind(null, i.id)} pesanKonfirmasi={`Verifikasi ${i.nama} dengan harga Rp ${D(i.harga).toNumber().toLocaleString("id-ID")} per ${i.satuan}?`} className="inline">
                                <button type="submit" className="tombol-tautan">
                                  Verifikasi
                                </button>
                              </FormulirAksi>
                            )}
                            {kelola && tertinggi && i._count.barisAnggaran === 0 && !aju && (
                              <FormulirAksi aksi={hapusItemBiayaFormulir.bind(null, i.id)} pesanKonfirmasi={`Hapus ${i.nama} dari Katalog Biaya?`} className="inline">
                                <button type="submit" className="tombol-tautan-bahaya">
                                  Hapus
                                </button>
                              </FormulirAksi>
                            )}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ))
      )}
    </div>
  );
}

function IsianNama({ awal, idAwalan }: { awal?: string; idAwalan: string }) {
  return (
    <div className="space-y-1">
      <label htmlFor={`${idAwalan}-nama`} className="label">
        Nama item *
      </label>
      <input id={`${idAwalan}-nama`} name="nama" required maxLength={PANJANG_NAMA_ITEM} defaultValue={awal ?? ""} placeholder="Sewa sound system 5000 watt" className="isian" />
    </div>
  );
}

function IsianSatuan({ awal, idAwalan }: { awal?: string; idAwalan: string }) {
  return (
    <div className="space-y-1">
      <label htmlFor={`${idAwalan}-satuan`} className="label">
        Satuan *
      </label>
      <input id={`${idAwalan}-satuan`} name="satuan" required maxLength={PANJANG_SATUAN_ITEM} list={`${idAwalan}-daftar-satuan`} defaultValue={awal ?? ""} placeholder="paket" className="isian" />
      <datalist id={`${idAwalan}-daftar-satuan`}>
        {SATUAN_BAKU.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </div>
  );
}

function IsianCatatan({ awal, idAwalan }: { awal?: string; idAwalan: string }) {
  return (
    <div className="space-y-1">
      <label htmlFor={`${idAwalan}-catatan`} className="label">
        Catatan
      </label>
      <input id={`${idAwalan}-catatan`} name="catatan" maxLength={PANJANG_CATATAN_ITEM} defaultValue={awal ?? ""} className="isian" />
    </div>
  );
}

function PilihKategori({ kategori, terpilih, idAwalan }: { kategori: { id: string; nama: string }[]; terpilih: string[]; idAwalan: string }) {
  return (
    <fieldset className="md:col-span-2 space-y-2">
      <legend className="label">Kategori * (boleh lebih dari satu)</legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {kategori.map((k) => (
          <label key={k.id} htmlFor={`${idAwalan}-kat-${k.id}`} className="flex min-h-11 items-center gap-2 rounded border border-slate-200 px-3 text-sm">
            <input id={`${idAwalan}-kat-${k.id}`} type="checkbox" name="kategoriId" value={k.id} defaultChecked={terpilih.includes(k.id)} />
            {k.nama}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
