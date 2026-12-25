import FormulirAksi from "@/komponen/FormulirAksi";
import { hapusDokumenFormulir, hapusDokumenLaluKembaliFormulir } from "@/lib/aksi/hapusDokumen";
import type { JenisDokumen } from "@/lib/hapus/bersama";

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
