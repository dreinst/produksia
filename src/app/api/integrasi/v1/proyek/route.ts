// GET /api/integrasi/v1/proyek?status=&diubahSejak= untuk pilihan proyek di form acara dproabsent (internal, HMAC).
import { ruteIntegrasi } from "@/lib/integrasi/masuk";
import { daftarProyek } from "@/lib/integrasi/layanan";

export const dynamic = "force-dynamic";

export const GET = ruteIntegrasi(async ({ url }) => daftarProyek(url));
