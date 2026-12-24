import { ruteIntegrasi } from "@/lib/integrasi/masuk";
import { terimaRekap } from "@/lib/integrasi/layanan";

export const dynamic = "force-dynamic";

export const POST = ruteIntegrasi(async ({ data }) => terimaRekap(data));
