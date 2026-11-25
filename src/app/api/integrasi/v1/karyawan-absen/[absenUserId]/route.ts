// PUT /api/integrasi/v1/karyawan-absen/{absenUserId}: upsert crew dari dproabsent (internal, HMAC, Idempotency-Key).
import { ruteIntegrasi } from "@/lib/integrasi/masuk";
import { terapkanKaryawanAbsen } from "@/lib/integrasi/layanan";

export const dynamic = "force-dynamic";

export const PUT = ruteIntegrasi<{ absenUserId: string }>(async ({ params, data }) => terapkanKaryawanAbsen(params.absenUserId, data));
