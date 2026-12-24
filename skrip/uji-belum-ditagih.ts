process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { D } from "../src/lib/uang";
import { hitungRingkasanKeuangan, type MasukanKeuangan } from "../src/lib/keuanganProyek";
import HalamanKeuanganProyek from "../src/app/(aplikasi)/proyek/[id]/keuangan/page";
import { pastikan } from "./bantuan";

const KODE = "UJI-BELUM-DITAGIH";
const kosong: MasukanKeuangan = {
  pesanan: [], penawaran: [], faktur: [], uangMuka: [], terminDitagih: new Map(), faktorDppUangMuka: D(1), nilaiKontrakManual: null,
  rencana: [], bebanPerAkun: [], akunBagiHasilId: null, kategoriUntukAkun: () => null, namaKategori: new Map(),
};
const faktur = (dpp: number) => ({ pesananId: "p", dpp: D(dpp), total: D(dpp), uangMuka: D(0), dibayar: D(0), returDpp: D(0) });
const penawaran = { id: "q", tanggal: new Date(), total: D(700), status: "DRAF", statusKomersial: null, punyaPesanan: false };

function teksSub(simpul: unknown, hasil: string[] = []): string[] {
  if (Array.isArray(simpul)) for (const x of simpul) teksSub(x, hasil);
  else if (simpul && typeof simpul === "object" && "props" in simpul) {
    const { props } = simpul as { props: Record<string, unknown> };
    if (props.judul === "Piutang") hasil.push(String(props.sub));
    for (const x of Object.values(props)) if (x && typeof x === "object") teksSub(x, hasil);
  }
  return hasil;
}
const kartu = async (id: string) => teksSub(await HalamanKeuanganProyek({ params: Promise.resolve({ id }), searchParams: Promise.resolve({}) } as never)).join("|");

async function main() {
  const manual = hitungRingkasanKeuangan({ ...kosong, nilaiKontrakManual: D(1000) });
  pastikan(manual.belumDitagih.equals(1000), "kontrak isian manual tanpa pesanan: seluruhnya belum ditagih");
  pastikan(manual.kontrak.isZero() && manual.pendapatanRencana.equals(1000) && manual.marginRencana.equals(1000) && manual.piutang.isZero(), "kontrak, pendapatan rencana, margin, dan piutang tidak berubah");
  const pesanan = { ...kosong, pesanan: [{ id: "p", total: D(1000) }] };
  pastikan(hitungRingkasanKeuangan({ ...pesanan, faktur: [faktur(400)] }).belumDitagih.equals(600), "kontrak dari pesanan dikurangi yang sudah difakturkan");
  pastikan(hitungRingkasanKeuangan({ ...pesanan, faktur: [faktur(1000)], nilaiKontrakManual: D(5000) }).belumDitagih.isZero(), "pesanan yang habis difakturkan: nol, isian manual tidak dihitung lagi");
  pastikan(hitungRingkasanKeuangan({ ...kosong, penawaran: [penawaran], nilaiKontrakManual: D(1000) }).belumDitagih.isZero(), "penawaran yang belum disepakati tidak dihitung belum ditagih");

  const hapus = () => db.proyek.deleteMany({ where: { kode: { startsWith: KODE } } });
  await hapus();
  try {
    const p = await db.proyek.create({ data: { kode: KODE, nama: "Uji Belum Ditagih", perusahaanId: "utama", nilaiKontrak: 25_000_000 } });
    const isi = await kartu(p.id);
    pastikan(/^Belum ditagih Rp\s?25\.000\.000/.test(isi), `halaman proyek menulis "${isi}"`);
    await db.proyek.update({ where: { id: p.id }, data: { nilaiKontrak: null } });
    const tanpa = await kartu(p.id);
    pastikan(tanpa === "Belum ada kontrak yang disepakati", `proyek tanpa kontrak menulis "${tanpa}"`);
  } finally {
    await hapus();
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
