import Link from "next/link";
import { db } from "@/lib/db";
import { punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { saringAksesPerusahaan } from "@/lib/perusahaan";
import { LABEL_JENIS_PENGAJUAN, jenisTeksItem, ringkasanPengajuan } from "@/lib/pengajuanPerubahan";
import { LABEL_HARGA_NOL, hargaNol, teksAktif } from "@/lib/katalogBiaya";
import { SelPersetujuan } from "@/komponen/KontrolPersetujuan";
import { NomorDokumen } from "@/komponen/ui/Lencana";
import { D, format, type Desimal } from "@/lib/uang";

/** Pengajuan yang sudah diputuskan tetap tampil sekian hari supaya pengaju sempat melihat hasilnya. */
const HARI_RIWAYAT = 30;

const tanggal = (d: Date) => d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
const rp = (v: Desimal | null) => `Rp ${format(D(v ?? 0))}`;

/**
 * Kartu "Pengajuan ke Pemilik" di halaman Persetujuan (src/lib/pengajuanPerubahan.ts): Harga Minimum, tutup/buka
 * tahun buku, serta item baru, harga, nama, satuan, dan status aktif Katalog Biaya dari selain Pemilik. Nilai lama dan nilai yang diajukan tampil berdampingan, ditambah nilai sekarang bila
 * sudah berubah sejak diajukan (persetujuannya akan ditolak sistem). Pemegang perubahan-owner.lihat melihat semua
 * pengajuan perusahaan yang boleh diaksesnya; pengguna lain hanya pengajuannya sendiri. Tombol Setujui dan Tolak
 * memakai kontrol persetujuan yang sama dengan dokumen; haknya perubahan-owner.setujui (hanya Pemilik/Superadmin).
 */
/** Pengajuan yang tampil di kartu: semua yang menunggu dan yang diputuskan HARI_RIWAYAT hari terakhir. */
export async function muatPengajuanPemilik(pengguna: PenggunaSesi, sekarang: Date = new Date()) {
  const sejak = new Date(sekarang.getTime() - HARI_RIWAYAT * 24 * 60 * 60 * 1000);
  const lihatSemua = punyaHak(pengguna, "perubahan-owner.lihat") || punyaHak(pengguna, "perubahan-owner.setujui");
  const daftar = await db.pengajuanPerubahan.findMany({
    where: {
      AND: [
        await saringAksesPerusahaan(),
        lihatSemua ? {} : { diajukanOlehId: pengguna.id },
        { OR: [{ statusPersetujuan: "MENUNGGU" }, { disetujuiPada: { gte: sejak } }, { ditolakPada: { gte: sejak } }] },
      ],
    },
    include: {
      barang: { select: { hargaMinimum: true } },
      itemBiaya: { select: { harga: true, status: true, nama: true, satuan: true, aktif: true } },
      diajukanOleh: { select: { nama: true } },
      disetujuiOleh: { select: { nama: true } },
      ditolakOleh: { select: { nama: true } },
    },
    orderBy: { tanggal: "desc" },
    take: 50,
  });
  return daftar;
}

export default async function KartuPengajuanPemilik({ pengguna }: { pengguna: PenggunaSesi }) {
  const daftar = await muatPengajuanPemilik(pengguna);
  if (daftar.length === 0) return null;
  // urutan: menunggu dulu, lalu yang terbaru
  daftar.sort((a, b) => (a.statusPersetujuan === b.statusPersetujuan ? 0 : a.statusPersetujuan === "MENUNGGU" ? -1 : b.statusPersetujuan === "MENUNGGU" ? 1 : 0));
  const tahunDitutup = new Set(
    (await db.tutupBuku.findMany({ where: { tahun: { in: daftar.flatMap((p) => (p.tahun ? [p.tahun] : [])) } }, select: { tahun: true } })).map((t) => t.tahun),
  );
  const menunggu = daftar.filter((p) => p.statusPersetujuan === "MENUNGGU").length;

  return (
    <div className="kartu kartu-tabel" id="pengajuan-pemilik">
      <div className="kepala-kartu">
        <h2 className="judul-kartu">{menunggu} pengajuan menunggu Pemilik</h2>
        <p className="subjudul-kartu">
          Harga Minimum, tutup atau buka kembali tahun buku, serta item baru, harga, nama, satuan, dan status aktif Katalog Biaya dari selain Pemilik baru berlaku setelah Pemilik menyetujui. Keputusan {HARI_RIWAYAT} hari terakhir ikut tampil.
        </p>
      </div>
      <div className="bungkus-tabel">
        <table className="tabel min-w-[46rem]">
          <thead>
            <tr>
              <th>No</th>
              <th>Perubahan</th>
              <th>Nilai lama</th>
              <th>Nilai diajukan</th>
              <th>Diajukan oleh</th>
              <th>Status &amp; tindakan</th>
            </tr>
          </thead>
          <tbody>
            {daftar.map((p) => {
              const harga = p.jenis === "HARGA_MINIMUM" || p.jenis === "HARGA_ITEM_BIAYA";
              const itemBaru = p.jenis === "ITEM_BIAYA_BARU";
              const katalog = harga && p.jenis === "HARGA_ITEM_BIAYA";
              // nilai sekarang di sasaran: Harga Minimum barang, harga item katalog, atau harga item baru yang diajukan
              const sekarang = p.jenis === "HARGA_MINIMUM" ? (p.barang ? D(p.barang.hargaMinimum) : null) : katalog || itemBaru ? (p.itemBiaya ? D(p.itemBiaya.harga) : null) : null;
              const acuan = itemBaru ? D(p.nilaiBaru ?? 0) : D(p.nilaiLama ?? 0);
              // nama, satuan, dan status aktif: nilai teks sekarang dibandingkan dengan teksLama
              const teksItem = jenisTeksItem(p.jenis);
              const teksSekarang = !p.itemBiaya
                ? null
                : p.jenis === "NAMA_ITEM_BIAYA"
                  ? p.itemBiaya.nama
                  : p.jenis === "SATUAN_ITEM_BIAYA"
                    ? p.itemBiaya.satuan
                    : teksAktif(p.itemBiaya.aktif);
              const usang =
                p.statusPersetujuan === "MENUNGGU" &&
                (teksItem
                  ? teksSekarang !== p.teksLama
                  : (harga || itemBaru) && (sekarang === null || !sekarang.eq(acuan) || (itemBaru && p.itemBiaya?.status === "TERVERIFIKASI")));
              const lama = teksItem ? (p.teksLama ?? "-") : harga ? rp(p.nilaiLama) : itemBaru ? "Belum ada di katalog" : p.jenis === "TUTUP_BUKU" ? "Terbuka" : "Ditutup";
              const baru = teksItem ? (p.teksBaru ?? "-") : harga ? rp(p.nilaiBaru) : itemBaru ? rp(p.nilaiBaru) : p.jenis === "TUTUP_BUKU" ? "Ditutup" : "Terbuka";
              const hargaNolDiajukan = (katalog || itemBaru) && hargaNol(p.nilaiBaru);
              const pesanUsang = teksItem
                ? teksSekarang === null
                  ? "Item sudah dihapus dari katalog"
                  : `Sekarang ${teksSekarang}, sudah berubah sejak diajukan`
                : sekarang === null
                  ? katalog || itemBaru
                    ? "Item sudah dihapus dari katalog"
                    : "Barang sudah dihapus"
                  : itemBaru && p.itemBiaya?.status === "TERVERIFIKASI"
                    ? "Item sudah diverifikasi langsung"
                    : `Sekarang ${rp(sekarang)}, sudah berubah sejak diajukan`;
              const statusTahun = p.tahun ? (tahunDitutup.has(p.tahun) ? "ditutup" : "terbuka") : null;
              return (
                <tr key={p.id}>
                  <td className="whitespace-nowrap">
                    <NomorDokumen nomor={p.nomor} />
                  </td>
                  <td>
                    <div className="font-medium text-slate-700">{LABEL_JENIS_PENGAJUAN[p.jenis]}</div>
                    <div className="text-xs text-slate-500">
                      {p.tahun ? (
                        <Link href={`/buku-besar/tutup-buku?tahun=${p.tahun}`} className="hover:underline">
                          {p.sasaran} (lihat pratinjau)
                        </Link>
                      ) : p.itemBiayaId ? (
                        <Link href={`/data-induk/katalog-biaya?riwayat=${p.itemBiayaId}#panel-item`} className="hover:underline">
                          {p.sasaran}
                        </Link>
                      ) : (
                        p.sasaran
                      )}
                    </div>
                  </td>
                  <td className="whitespace-nowrap text-slate-600">{lama}</td>
                  <td className="whitespace-nowrap">
                    <strong className="text-slate-800">{baru}</strong>
                    {hargaNolDiajukan && <span className="lencana lencana-amber ml-2">{LABEL_HARGA_NOL}</span>}
                    {usang && (
                      <div className="text-xs text-amber-700">
                        {pesanUsang}
                      </div>
                    )}
                    {p.statusPersetujuan === "MENUNGGU" && statusTahun && <div className="text-xs text-slate-500">Sekarang {statusTahun}</div>}
                  </td>
                  <td className="text-slate-500">
                    <div>{p.diajukanOleh?.nama ?? "-"}</div>
                    <div className="text-xs">{tanggal(p.diajukanPada ?? p.tanggal)}</div>
                  </td>
                  <td>
                    <SelPersetujuan
                      jenis="pengajuanPerubahan"
                      kode="perubahan-owner"
                      id={p.id}
                      nomor={p.nomor}
                      status={p.statusPersetujuan}
                      diajukanOlehId={p.diajukanOlehId}
                      pengguna={pengguna}
                      catatanPenolakan={p.catatanPenolakan}
                      konfirmasiSetujui={`Setujui ${p.nomor}? ${ringkasanPengajuan(p)}. Perubahan langsung berlaku.`}
                    />
                    {p.statusPersetujuan === "DISETUJUI" && p.disetujuiOleh && <div className="mt-1 text-xs text-slate-500">oleh {p.disetujuiOleh.nama}</div>}
                    {p.statusPersetujuan === "DITOLAK" && p.ditolakOleh && <div className="mt-1 text-xs text-slate-500">oleh {p.ditolakOleh.nama}</div>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
