// PUT /api/integrasi/v1/acara-absen/{absenEventId}: tautan acara absen ke Proyek; proyekId null melepas tautan.
import { ruteIntegrasi } from "@/lib/integrasi/masuk";
import { terapkanAcaraAbsen } from "@/lib/integrasi/layanan";

export const dynamic = "force-dynamic";

export const PUT = ruteIntegrasi<{ absenEventId: string }>(async ({ params, data }) => terapkanAcaraAbsen(params.absenEventId, data));
