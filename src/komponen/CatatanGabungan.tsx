import { db } from "@/lib/db";
import { saldoAntarPerusahaan } from "@/lib/perusahaan";
import { formatTanggal } from "@/lib/waktu";
import Ikon from "@/komponen/ui/Ikon";
import { Rp } from "@/komponen/ui/Lencana";

export default async function CatatanGabungan({ sampai }: { sampai: Date }) {
  const [saldo, jumlah] = await Promise.all([
    saldoAntarPerusahaan(db, sampai),
    db.perusahaan.count({ where: { OR: [{ aktif: true }, { jurnal: { some: {} } }] } }),
  ]);
  const bermasalah = saldo.masalah.length > 0;
  const berselisih = !bermasalah && !saldo.selisih.isZero();

  return (
    <div className="kartu flex gap-3 !py-4 text-sm text-slate-600" role="note">
      <Ikon nama="hub" className="!text-[20px] text-slate-400 shrink-0 mt-0.5" />
      <div className="space-y-1">
        <p>
          {`Laporan gabungan = penjumlahan ${jumlah} perusahaan. Transaksi antar perusahaan belum dieliminasi. Saldo per ${formatTanggal(sampai)}: `}
          Piutang Antar Perusahaan Rp <Rp nilai={saldo.piutang} />, Hutang Antar Perusahaan Rp <Rp nilai={saldo.hutang} />,{" "}
          {bermasalah ? (
            "selisih belum bisa dihitung karena akun antar perusahaan bermasalah."
          ) : (
            <>
              selisih{" "}
              <span className={berselisih ? "lencana lencana-amber" : ""}>
                Rp <Rp nilai={saldo.selisih} />
              </span>
              .
            </>
          )}
        </p>
        {berselisih && <p className="text-amber-700">Ada transaksi antar perusahaan yang hanya dicatat di satu sisi; periksa jurnal kedua akun itu.</p>}
        {saldo.masalah.map((m) => (
          <p key={m} className="flex gap-1.5 text-rose-700">
            <Ikon nama="error" className="!text-[16px] shrink-0 mt-0.5" />
            <span>{m}</span>
          </p>
        ))}
      </div>
    </div>
  );
}
