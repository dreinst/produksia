import Link from "next/link";
import { db } from "@/lib/db";
import { punyaHak, type Hak, type PenggunaSesi } from "@/lib/hakAkses";
import { D, type Desimal } from "@/lib/uang";
import { formatTanggal } from "@/lib/waktu";
import type { ProyekKeuangan } from "@/lib/keuanganProyek";
import { progresTermin } from "@/lib/rencanaTermin";
import { LencanaPersetujuan, LencanaStatus, NomorDokumen, Rp } from "@/komponen/ui/Lencana";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";

export async function TabPendapatan({ proyek, pengguna }: { proyek: ProyekKeuangan; pengguna: PenggunaSesi }) {
  const boleh = (h: Hak) => punyaHak(pengguna, h);
  const lihatBayar = boleh("uang-muka.lihat") && boleh("penerimaan.lihat");
  type PerusahaanDok = { id: string; kode: string; nama: string; warna: string | null };
  type Dok = { kunci: string; href: string; nomor: string; jenis: string; status: string; persetujuan?: boolean; tanggal: Date; nilai: Desimal; catatan?: string; perusahaan: PerusahaanDok };
  const pilihPerusahaan = { select: { id: true, kode: true, nama: true, warna: true } } as const;
  const dok: Dok[] = [];
  if (boleh("penawaran.lihat"))
    for (const d of await db.penawaranPenjualan.findMany({ where: { proyekId: proyek.id }, orderBy: [{ tanggal: "desc" }, { nomor: "desc" }], select: { id: true, nomor: true, status: true, tanggal: true, total: true, perusahaan: pilihPerusahaan } }))
      dok.push({ kunci: `pnw-${d.id}`, href: `/penjualan/penawaran/${d.id}`, nomor: d.nomor, jenis: "Penawaran", status: d.status, tanggal: d.tanggal, nilai: D(d.total), perusahaan: d.perusahaan });
  const pesanan = boleh("pesanan.lihat")
    ? await db.pesananPenjualan.findMany({ where: { proyekId: proyek.id }, orderBy: [{ tanggal: "desc" }, { nomor: "desc" }], select: { id: true, nomor: true, status: true, tanggal: true, total: true, perusahaan: pilihPerusahaan } })
    : [];
  for (const d of pesanan) dok.push({ kunci: `psj-${d.id}`, href: `/penjualan/pesanan/${d.id}`, nomor: d.nomor, jenis: "Pesanan", status: d.status, tanggal: d.tanggal, nilai: D(d.total), catatan: d.status === "DIBATALKAN" ? "tidak dihitung" : undefined, perusahaan: d.perusahaan });
  if (boleh("faktur.lihat"))
    for (const d of await db.fakturPenjualan.findMany({ where: { pesanan: { proyekId: proyek.id } }, orderBy: [{ tanggal: "desc" }, { nomor: "desc" }], select: { id: true, nomor: true, status: true, statusPersetujuan: true, tanggal: true, dpp: true, perusahaan: pilihPerusahaan } }))
      dok.push({ kunci: `fj-${d.id}`, href: `/penjualan/faktur/${d.id}`, nomor: d.nomor, jenis: "Faktur", status: d.status, tanggal: d.tanggal, nilai: D(d.dpp), catatan: d.statusPersetujuan === "DISETUJUI" ? undefined : "tidak dihitung", perusahaan: d.perusahaan });
  if (boleh("uang-muka.lihat"))
    for (const d of await db.uangMukaPelanggan.findMany({ where: { pesanan: { proyekId: proyek.id } }, orderBy: [{ tanggal: "desc" }, { nomor: "desc" }], select: { id: true, nomor: true, tanggal: true, jumlah: true, statusPersetujuan: true, hangus: { select: { id: true } }, rencanaTermin: { select: { label: true } }, perusahaan: pilihPerusahaan } }))
      dok.push({ kunci: `um-${d.id}`, href: `/penjualan/uang-muka/${d.id}`, nomor: d.nomor, jenis: "Uang muka", status: d.statusPersetujuan, persetujuan: true, tanggal: d.tanggal, nilai: D(d.jumlah), catatan: d.hangus ? "menjadi pendapatan karena pesanannya batal" : d.rencanaTermin ? `termin ${d.rencanaTermin.label}, termasuk PPN` : "termasuk PPN", perusahaan: d.perusahaan });
  const termin: { pesanan: { id: string; nomor: string }; butir: NonNullable<Awaited<ReturnType<typeof progresTermin>>>["butir"] }[] = [];
  for (const p of pesanan) {
    const pr = await progresTermin(db, p.id);
    if (pr && pr.butir.length > 0) termin.push({ pesanan: p, butir: pr.butir });
  }
  return (
    <section className="space-y-4">
      <p className="text-sm text-slate-600">Nilai tanpa PPN. Faktur yang belum disetujui tidak dihitung sebagai ditagih.</p>
      {dok.some((d) => d.perusahaan.id !== proyek.perusahaan.id) && (
        <p role="status" className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Dokumen berlencana kode perusahaan milik perusahaan lain, bukan {proyek.perusahaan.nama}. Dokumen itu tetap dihitung di ringkasan, tetapi tidak bisa diimpor ke anggaran.
        </p>
      )}
      <div className="kartu kartu-tabel">
        <div className="bungkus-tabel">
          <table className="tabel min-w-[44rem]">
            <thead>
              <tr>
                <th>Dokumen</th>
                <th>Jenis</th>
                <th>Status</th>
                <th>Tanggal</th>
                <th className="text-right">Nilai (tanpa PPN)</th>
              </tr>
            </thead>
            <tbody>
              {dok.length === 0 ? (
                <tr>
                  <td colSpan={5} className="kosong">
                    Belum ada penawaran, pesanan, atau faktur untuk proyek ini.
                  </td>
                </tr>
              ) : (
                dok.map((d) => (
                  <tr key={d.kunci}>
                    <td>
                      <span className="inline-flex flex-wrap items-center gap-2">
                        <Link href={d.href} className="hover:underline">
                          <NomorDokumen nomor={d.nomor} />
                        </Link>
                        {d.perusahaan.id !== proyek.perusahaan.id && <LencanaPerusahaan kode={d.perusahaan.kode} warna={d.perusahaan.warna} nama={`Milik ${d.perusahaan.nama}, bukan perusahaan proyek`} />}
                      </span>
                    </td>
                    <td className="text-slate-600">{d.jenis}</td>
                    <td>{d.persetujuan ? <LencanaPersetujuan status={d.status} /> : <LencanaStatus status={d.status} />}</td>
                    <td className="whitespace-nowrap text-slate-500">{formatTanggal(d.tanggal)}</td>
                    <td className="text-right">
                      <Rp nilai={d.nilai} />
                      {d.catatan && <div className="text-xs text-slate-500">{d.catatan}</div>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      {termin.map((t) => (
        <div key={t.pesanan.id} className="kartu kartu-tabel">
          <div className="kepala-kartu">
            <h2 className="judul-kartu">Termin {t.pesanan.nomor}</h2>
          </div>
          <div className="bungkus-tabel">
            <table className="tabel min-w-[40rem]">
              <thead>
                <tr>
                  <th>Termin</th>
                  <th className="text-right">Jumlah (tanpa PPN)</th>
                  <th>Jatuh tempo</th>
                  <th>Ditagih</th>
                  {lihatBayar && <th className="text-right">Dibayar</th>}
                </tr>
              </thead>
              <tbody>
                {t.butir.map((b) => (
                  <tr key={b.id}>
                    <td className="font-semibold text-slate-800">{b.label}</td>
                    <td className="text-right">
                      <Rp nilai={b.jumlah} />
                    </td>
                    <td className="whitespace-nowrap text-slate-500">{b.jatuhTempo ? formatTanggal(b.jatuhTempo) : "-"}</td>
                    <td className="whitespace-nowrap text-slate-500">{b.ditagihPada ? formatTanggal(b.ditagihPada) : "-"}</td>
                    {lihatBayar && (
                      <td className="text-right">
                        <Rp nilai={b.dibayar} />
                        <div className="text-xs text-slate-500">{b.status}</div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </section>
  );
}
