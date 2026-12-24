import { NextResponse, type NextRequest } from "next/server";
import { NAMA_COOKIE_SESI, jalurPublik } from "@/lib/hakAkses";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (jalurPublik(pathname)) return NextResponse.next();

  if (!request.cookies.has(NAMA_COOKIE_SESI)) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ ok: false, galat: "Belum masuk" }, { status: 401 });
    const tujuan = new URL("/masuk", request.url);
    if (pathname !== "/") tujuan.searchParams.set("kembali", pathname + search);
    return NextResponse.redirect(tujuan);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|manifest\\.webmanifest|api/berkas(?:/|$)|api/cetak(?:/|$)|.*\\.(?:png|jpg|jpeg|svg|webp|woff2?|ico)$).*)"],
};
