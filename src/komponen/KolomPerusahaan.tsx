import type { Lingkup, RingkasPerusahaan } from "@/lib/perusahaan";
import LencanaPerusahaan from "@/komponen/ui/LencanaPerusahaan";

export default function KolomPerusahaan({
  lingkup,
  daftar,
  nama = "perusahaanId",
  label = "Perusahaan",
  selaluPilih = false,
}: {
  lingkup: Lingkup;
  daftar: RingkasPerusahaan[];
  nama?: string;
  label?: string;
  selaluPilih?: boolean;
}) {
  const aktif = daftar.filter((p) => p.aktif);
  const satu = lingkup.perusahaan && aktif.some((p) => p.id === lingkup.perusahaan?.id) ? lingkup.perusahaan : null;

  if (satu && !selaluPilih) {
    return (
      <div className="bidang">
        <input type="hidden" name={nama} value={satu.id} />
        <span className="label">{label}</span>
        <div className="isian flex items-center gap-2 bg-slate-50 text-slate-700" aria-readonly="true">
          <LencanaPerusahaan kode={satu.kode} warna={satu.warna} />
          <span className="truncate">{satu.nama}</span>
        </div>
        <span className="petunjuk">Ganti lewat pemilih perusahaan di bilah samping</span>
      </div>
    );
  }

  return (
    <div className="bidang">
      <label className="label" htmlFor={nama}>
        {label} *
      </label>
      <select id={nama} name={nama} required defaultValue={satu?.id ?? ""} className="isian">
        <option value="">Pilih perusahaan…</option>
        {aktif.map((p) => (
          <option key={p.id} value={p.id}>
            {`${p.kode} - ${p.nama}`}
          </option>
        ))}
      </select>
      {lingkup.perusahaan && !lingkup.perusahaan.aktif && (
        <span className="petunjuk">{`${lingkup.perusahaan.nama} sudah diarsipkan; dokumen baru dibuat untuk perusahaan aktif yang dipilih`}</span>
      )}
    </div>
  );
}
