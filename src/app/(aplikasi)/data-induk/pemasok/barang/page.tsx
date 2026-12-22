import Link from "next/link";
import { notFound } from "next/navigation";
import TabelBarangPemasok from "@/komponen/data-induk/TabelBarangPemasok";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import KontrolDaftar from "@/komponen/ui/KontrolDaftar";
import { bolehLihatNetBarang, muatBarangPemasok, totalNetPasti } from "@/lib/barangPemasok";
import { bacaParamDaftar, normalkanKataCari } from "@/lib/daftar";
import { db } from "@/lib/db";
import { hakDataInduk } from "@/lib/hakAkses";
import { wajibHak } from "@/lib/otentikasi";

/*
 * Barang per pemasok: cari nama barang untuk melihat pemasoknya, atau buka satu pemasok (?pemasok=id) untuk melihat
 * daftar barangnya. Kolom NET hanya untuk Superadmin dan Pemilik (src/lib/barangPemasok.ts).
 */
export default async function HalamanBarangPemasok({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const pengguna = await wajibHak(hakDataInduk("pemasok").lihat);
  const mentah = await searchParams;
  const param = { ...(await bacaParamDaftar(searchParams)), q: normalkanKataCari(mentah.q) };
  const pemasokId = typeof mentah.pemasok === "string" && mentah.pemasok ? mentah.pemasok : undefined;
  const pemasok = pemasokId ? await db.pemasok.findUnique({ where: { id: pemasokId }, select: { id: true, nama: true } }) : null;
  if (pemasokId && !pemasok) notFound();
  const denganNet = bolehLihatNetBarang(pengguna);
  const semua = await muatBarangPemasok(db, pengguna, { q: param.q, pemasokId });
  const perPemasok = new Map<string, { id: string; nama: string; jumlah: number }>();
  for (const b of semua) perPemasok.set(b.pemasokId, { id: b.pemasokId, nama: b.pemasok, jumlah: (perPemasok.get(b.pemasokId)?.jumlah ?? 0) + 1 });
  const total = totalNetPasti(semua);

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "Data Induk" }, { label: "Pemasok", href: "/data-induk/pemasok" }, ...(pemasok ? [{ label: "Barang per Pemasok", href: "/data-induk/pemasok/barang" }] : [])]}
        judul={pemasok ? `Barang dari ${pemasok.nama}` : "Barang per Pemasok"}
        subjudul={pemasok ? "Barang dan jasa yang pernah diambil dari pemasok ini menurut RAB." : "Cari nama barang, misalnya LED, untuk melihat siapa saja yang pernah menyediakannya menurut RAB."}
      />
      {param.q && !pemasok && perPemasok.size > 0 && (
        <div className="kartu" data-panel="ringkas-pemasok">
          <h2 className="judul-kartu">{perPemasok.size} pemasok pernah menyediakan &ldquo;{param.q}&rdquo;</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {[...perPemasok.values()].sort((a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama, "id")).map((p) => (
              <li key={p.id}><Link href={`/data-induk/pemasok/barang?pemasok=${p.id}`} className="tombol tombol-garis min-h-11">{p.nama} ({p.jumlah})</Link></li>
            ))}
          </ul>
        </div>
      )}
      <div className="kartu kartu-tabel">
        <KontrolDaftar param={param} total={semua.length} placeholder="Cari nama barang…" tambahan={{ pemasok: pemasokId }} />
        <TabelBarangPemasok baris={semua.slice(param.lewati, param.lewati + param.ambil)} denganNet={denganNet} denganPemasok={!pemasok} kosong={param.q ? "Tidak ada barang yang cocok." : "Belum ada barang tercatat."} />
      </div>
      {denganNet && pemasok && total.dihitung > 0 && (
        <p className="text-sm text-slate-600" data-angka="total-net-pemasok">
          NET yang pasti untuk pemasok ini Rp {total.total.toLocaleString("id-ID", { maximumFractionDigits: 2 })} dari {total.dihitung} baris.
          {total.dilewati > 0 && ` ${total.dilewati} baris tidak dijumlahkan karena NET kosong, dipakai bersama pemasok lain, atau perlu dicek.`}
        </p>
      )}
    </div>
  );
}
