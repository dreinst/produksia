import type { PrismaClient } from "@/prisma-klien/client";
import { PESAN_UANG_DOKUMEN_DITOLAK, bolehLihatHarga, type PenggunaSesi } from "@/lib/hakAkses";
import { pastikanHak } from "@/lib/otentikasi";
import { JENIS_CETAK_KE_LAMPIRAN, JENIS_LAMPIRAN } from "@/lib/lampiran/jenis";
import { simpanBerkas } from "@/lib/lampiran/simpan";
import type { MetaBerkas } from "@/lib/lampiran/akses";
import { HAK_CETAK_PENJUALAN, dataCetakPenjualan, dataCetakUntukPengguna, jenisCetakPenjualanSah, type JenisCetakPenjualan } from "@/lib/dataCetakPenjualan";
import { GalatCetak, GalatIsiTerlaluTinggi, bacaOpsiCetak, renderPdfDokumenPenjualan, type HasilPdf, type OpsiCetak, type Perekam } from "@/lib/cetak";

export function pembacaMinimumLampiran(pengguna: PenggunaSesi, jenis: JenisCetakPenjualan): PenggunaSesi {
  return { ...pengguna, hak: [JENIS_LAMPIRAN[JENIS_CETAK_KE_LAMPIRAN[jenis]].hakLihat] };
}

export async function simpanPdfDokumenPenjualan(klien: PrismaClient, pengguna: PenggunaSesi, jenis: string, id: string, dataFormulir: FormData, opsiUji: { perekam?: Perekam } = {}): Promise<MetaBerkas> {
  if (!jenisCetakPenjualanSah(jenis)) throw new Error("Jenis dokumen tidak dikenal");
  pastikanHak(pengguna, HAK_CETAK_PENJUALAN[jenis]);
  if (!bolehLihatHarga(pengguna)) throw new Error(PESAN_UANG_DOKUMEN_DITOLAK);
  const idDokumen = String(id ?? "");
  let opsi: OpsiCetak;
  try {
    opsi = bacaOpsiCetak(dataFormulir);
  } catch (e) {
    if (e instanceof GalatCetak) throw new Error(e.message);
    throw e;
  }
  const mentah = await dataCetakPenjualan(jenis, idDokumen, klien);
  if (!mentah) throw new Error("Dokumen tidak ditemukan");
  const data = dataCetakUntukPengguna(mentah, pembacaMinimumLampiran(pengguna, jenis));
  let hasil: HasilPdf;
  try {
    hasil = await renderPdfDokumenPenjualan(data, pengguna, { ...opsi, ttd: false }, { perekam: opsiUji.perekam });
  } catch (e) {
    if (e instanceof GalatCetak || e instanceof GalatIsiTerlaluTinggi) throw new Error(e.message);
    console.error("[cetak] simpan PDF dokumen penjualan", e);
    throw new Error("PDF gagal dibuat. Coba lagi atau hubungi admin.");
  }
  return klien.$transaction(
    async (tx) => {
      const simpan = await simpanBerkas(tx, pengguna, {
        berkas: new File([Buffer.from(hasil.isi)], hasil.namaBerkas, { type: "application/pdf" }),
        jenisEntitas: JENIS_CETAK_KE_LAMPIRAN[jenis],
        entitasId: idDokumen,
        tag: "DOKUMEN",
      });
      if (!simpan.ok) throw new Error(simpan.galat);
      return simpan.nilai;
    },
    { timeout: 60_000 },
  );
}
