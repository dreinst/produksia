import { redirect } from "next/navigation";
import { penggunaSaatIni } from "@/lib/otentikasi";
import { punyaHak } from "@/lib/hakAkses";
import { buatCsv, buatXlsx } from "@/lib/lembarKerja";
import { lembarTemplat } from "@/lib/imporKaryawan";

/** Templat impor karyawan (CSV atau XLSX) berisi kepala kolom dan satu baris contoh. Hak sama dengan halaman impor. */
export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const pengguna = await penggunaSaatIni();
  if (!pengguna) redirect(`/masuk?kembali=${encodeURIComponent(url.pathname + url.search)}`);
  if (!punyaHak(pengguna, "sdm.tulis")) return new Response("Anda tidak punya hak impor karyawan", { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const csv = url.searchParams.get("format") === "csv";
  const isi = csv ? Buffer.from(buatCsv(lembarTemplat()), "utf8") : buatXlsx(lembarTemplat(), "Karyawan");
  return new Response(new Uint8Array(isi), {
    headers: {
      "Content-Type": csv ? "text/csv; charset=utf-8" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="templat-impor-karyawan.${csv ? "csv" : "xlsx"}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
