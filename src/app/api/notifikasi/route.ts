import { db } from "@/lib/db";
import { penggunaSaatIni } from "@/lib/otentikasi";
import { ringkasNotifikasi } from "@/lib/notifikasi";
import { periksaPengingat } from "@/lib/pengingat";
import { saringAksesAtauBersama } from "@/lib/perusahaan";

export async function GET() {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) return Response.json({ ok: false, galat: "Belum masuk" }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  try {
    await periksaPengingat(pengguna);
    const { belumDibaca, terbaru } = await ringkasNotifikasi(db, pengguna.id, 8, await saringAksesAtauBersama(pengguna));
    return Response.json({ ok: true, belumDibaca, terbaru }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (galat) {
    console.error("[notifikasi]", galat);
    return Response.json({ ok: false, galat: "Terjadi kesalahan. Coba lagi." }, { status: 500, headers: { "Cache-Control": "private, no-store" } });
  }
}
