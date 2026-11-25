import FormulirAksi from "@/komponen/FormulirAksi";
import { hapusDokumenFormulir, hapusDokumenLaluKembaliFormulir, type JenisDokumen } from "@/lib/aksi/hapusDokumen";

/**
 * Tombol "Hapus" untuk dokumen transaksi: membalik stok, jurnal, dan status dokumen induk dalam satu transaksi.
 * `kembaliKeDaftar` (halaman detail dokumen penjualan) mengalihkan ke daftar jenisnya sesudah berhasil.
 */
export default function TombolHapusDokumen({
  jenis,
  id,
  nomor,
  boleh,
  pesanKonfirmasi,
  className,
  kembaliKeDaftar = false,
  label = "Hapus",
}: {
  jenis: JenisDokumen;
  id: string;
  nomor: string;
  boleh: boolean;
  pesanKonfirmasi?: string;
  className?: string;
  kembaliKeDaftar?: boolean;
  /** Teks tombol; "Batalkan" untuk dokumen yang dibalik dengan jurnal pembalik, bukan dihapus. */
  label?: string;
}) {
  if (!boleh) return null;
  return (
    <FormulirAksi
      aksi={(kembaliKeDaftar ? hapusDokumenLaluKembaliFormulir : hapusDokumenFormulir).bind(null, jenis, id)}
      pesanKonfirmasi={pesanKonfirmasi ?? `Hapus ${nomor}? Stok, jurnal, dan status dokumen terkait akan dibalik. Tindakan ini dicatat di log aktivitas.`}
      className="inline"
    >
      <button type="submit" className={`tombol-tautan-bahaya ${className ?? ""}`}>
        {label}
      </button>
    </FormulirAksi>
  );
}
