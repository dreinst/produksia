import { ruteIntegrasi } from "@/lib/integrasi/masuk";
import { terapkanKaryawanAbsen } from "@/lib/integrasi/layanan";

export const dynamic = "force-dynamic";

export const PUT = ruteIntegrasi<{ absenUserId: string }>(async ({ params, data }) => terapkanKaryawanAbsen(params.absenUserId, data));
