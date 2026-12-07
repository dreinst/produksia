import Link from "next/link";
import { db } from "@/lib/db";
import { saringAksesPerusahaan } from "@/lib/perusahaan";
import { D, format } from "@/lib/uang";

/**
 * Penanda pengajuan Harga Minimum yang masih menunggu Pemilik (src/lib/pengajuanPerubahan.ts), di daftar Barang & Jasa
 * dan di formulir ubah satu barang. Selama menunggu, Harga Minimum barang masih nilai lama.
 */
export default async function PengajuanHargaMinimumMenunggu({ barangId }: { barangId?: string }) {
  const daftar = await db.pengajuanPerubahan.findMany({
    where: { AND: [await saringAksesPerusahaan(), { jenis: "HARGA_MINIMUM", statusPersetujuan: "MENUNGGU" }, barangId ? { barangId } : {}] },
    select: { id: true, nomor: true, sasaran: true, nilaiLama: true, nilaiBaru: true, diajukanOleh: { select: { nama: true } } },
    orderBy: { tanggal: "desc" },
    take: 10,
  });
  if (daftar.length === 0) return null;
  return (
    <div role="status" className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
      <p className="font-medium">
        {barangId ? "Perubahan Harga Minimum barang ini menunggu persetujuan Pemilik." : `${daftar.length} pengajuan Harga Minimum menunggu persetujuan Pemilik.`} Selama menunggu,
        Harga Minimum yang berlaku masih nilai lama.
      </p>
      <ul className="mt-1 space-y-0.5">
        {daftar.map((p) => (
          <li key={p.id}>
            <span className="mono">{p.nomor}</span> {p.sasaran}: Rp {format(D(p.nilaiLama ?? 0))} menjadi Rp {format(D(p.nilaiBaru ?? 0))}
            {p.diajukanOleh ? `, diajukan ${p.diajukanOleh.nama}` : ""}
          </li>
        ))}
      </ul>
      <Link href="/persetujuan#pengajuan-pemilik" className="mt-1 inline-block font-medium underline">
        Lihat di Persetujuan
      </Link>
    </div>
  );
}
