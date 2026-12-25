import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { bolehAksesPerusahaan } from "@/lib/perusahaan";
import { penggunaSaatIni } from "@/lib/otentikasi";
import { bolehLihatHarga, punyaHak } from "@/lib/hakAkses";
import { catatAktivitas } from "@/lib/log";
import { kepalaDisposisi } from "@/lib/tipeBerkas";
import { GalatIsiTerlaluTinggi } from "@/lib/cetak";
import { namaBerkasAman } from "@/lib/cetak/format";
import { SISI_RETUR } from "@/lib/pengembalianRetur";
import { buatPdfBuktiPengembalian, dataBuktiPengembalian } from "@/lib/pdf/buktiPengembalian";

export const runtime = "nodejs";

const teks = (status: number, pesan: string) => new Response(pesan, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" } });

export async function GET(request: Request, { params }: { params: Promise<{ sisi: string; id: string }> }) {
  const { sisi, id } = await params;
  const url = new URL(request.url);
  const pengguna = await penggunaSaatIni();
  if (!pengguna) redirect(`/masuk?kembali=${encodeURIComponent(url.pathname + url.search)}`);
  if (sisi !== "jual" && sisi !== "beli") return teks(404, "Jenis dokumen tidak dikenal");
  const s = SISI_RETUR[sisi];
  if (!punyaHak(pengguna, `${s.hak}.lihat`)) return teks(403, "Anda tidak punya hak melihat dokumen ini");
  if (!bolehLihatHarga(pengguna)) return teks(403, "Cetakan dokumen ini memuat harga dan hanya untuk peran yang melihat harga");
  try {
    const data = await dataBuktiPengembalian(db, sisi, id);
    if (!data || !(await bolehAksesPerusahaan(data.perusahaanId, pengguna))) return teks(404, "Dokumen tidak ditemukan");
    const isi = await buatPdfBuktiPengembalian(data, sisi);
    const unduh = url.searchParams.get("unduh") === "1";
    if (unduh) {
      try {
        await catatAktivitas(db, pengguna, { aksi: "CETAK", jenis: s.label, nomor: data.nomor, keterangan: "Unduh PDF", modul: "dokumen", entitasId: data.id, perusahaanId: data.perusahaanId });
      } catch (e) {
        console.error("[cetak] log gagal", e);
      }
    }
    return new Response(Buffer.from(isi), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": kepalaDisposisi(unduh ? "attachment" : "inline", namaBerkasAman("Bukti Pengembalian", data.nomor, !data.sah)),
        "Content-Length": String(isi.byteLength),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    if (e instanceof GalatIsiTerlaluTinggi) return teks(400, e.message);
    console.error("[cetak]", e);
    return teks(500, "PDF gagal dibuat. Coba lagi atau hubungi admin.");
  }
}
