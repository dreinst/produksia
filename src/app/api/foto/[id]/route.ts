import { db } from "@/lib/db";
import { bolehAksesPerusahaan } from "@/lib/perusahaan";
import { penggunaSaatIni } from "@/lib/otentikasi";
import { punyaHak } from "@/lib/hakAkses";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) return Response.json({ ok: false, galat: "Belum masuk" }, { status: 401 });

  const { id } = await params;
  const foto = await db.foto.findUnique({ where: { id }, select: { id: true, tipe: true, ukuran: true, isi: true, barangId: true, peminjamanId: true, kerusakanId: true, penggunaId: true, barang: { select: { perusahaanId: true } }, peminjaman: { select: { perusahaanId: true } }, kerusakan: { select: { perusahaanId: true } } } });
  const pemilik = foto?.barang?.perusahaanId ?? foto?.peminjaman?.perusahaanId ?? foto?.kerusakan?.perusahaanId ?? null;
  if (!foto || !(await bolehAksesPerusahaan(pemilik, pengguna))) return Response.json({ ok: false, galat: "Foto tidak ditemukan" }, { status: 404 });

  if (!foto.penggunaId) {
    const hak = foto.barangId ? "persediaan.lihat" : foto.kerusakanId ? "kerusakan.lihat" : "peminjaman.lihat";
    if (!punyaHak(pengguna, hak)) return Response.json({ ok: false, galat: "Tidak berhak melihat foto ini" }, { status: 403 });
  }

  const etag = `"${foto.id}"`;
  const kepala: Record<string, string> = { "Cache-Control": "private, max-age=31536000, immutable", ETag: etag };
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: kepala });

  return new Response(new Uint8Array(foto.isi), {
    headers: { ...kepala, "Content-Type": foto.tipe, "Content-Length": String(foto.ukuran) },
  });
}
