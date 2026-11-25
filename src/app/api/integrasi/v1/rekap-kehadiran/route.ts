// POST /api/integrasi/v1/rekap-kehadiran: rekap upah yang disahkan di dproabsent masuk penampung RekapKehadiranMasuk.
import { ruteIntegrasi } from "@/lib/integrasi/masuk";
import { terimaRekap } from "@/lib/integrasi/layanan";

export const dynamic = "force-dynamic";

export const POST = ruteIntegrasi(async ({ data }) => terimaRekap(data));
