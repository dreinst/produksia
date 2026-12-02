import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { berAksesPenuh } from "@/lib/perusahaan";
import { TABEL_PPH } from "@/lib/penggajianTarif";
import { KUNCI_PARAMETER_PPH } from "@/lib/penggajianHitung";
import { simpanParameterPphFormulir, simpanVersiTabelPphFormulir } from "@/lib/aksi/tarifPph";
import { hariIniWib } from "@/lib/waktu";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import FormulirAksi from "@/komponen/FormulirAksi";

const LABEL_TABEL: Record<string, string> = {
  TER_A: "TER bulanan kategori A (TK/0, TK/1, K/0)",
  TER_B: "TER bulanan kategori B (TK/2, TK/3, K/1, K/2)",
  TER_C: "TER bulanan kategori C (K/3)",
  TER_HARIAN: "TER harian pekerja lepas",
  PASAL17: "Pasal 17 (lapisan PKP setahun)",
};
const LABEL_PARAM: Record<string, string> = {
  PTKP_DIRI: "PTKP wajib pajak sendiri (setahun)",
  PTKP_KAWIN: "PTKP tambahan kawin",
  PTKP_TANGGUNGAN: "PTKP per tanggungan (maks 3)",
  PTKP_ISTRI_DIGABUNG: "PTKP istri penghasilan digabung",
  BIAYA_JABATAN_PERSEN: "Biaya jabatan (%)",
  BIAYA_JABATAN_MAKS_BULAN: "Batas biaya jabatan per bulan",
  AMBANG_HARIAN_LEPAS: "Ambang rata-rata harian TER harian",
  DPP_LEPAS_PERSEN: "DPP pekerja lepas di atas ambang (%)",
  PENGALI_TANPA_NPWP_PERSEN: "Pengali tanpa NPWP/NIK (%)",
};
const tgl = (d: Date) => d.toISOString().slice(0, 10);
const angka = (v: { toString(): string } | null) => (v === null ? "-" : Number(v.toString()).toLocaleString("id-ID", { maximumFractionDigits: 4 }));

/**
 * Tarif PPh 21 berversi (keputusan user sesudah tahap 2 no. 3). Semua pengguna pengaturan bisa melihat; hanya Owner
 * berakses penuh yang bisa menyimpan versi baru. Versi yang berlaku hari ini ditandai; versi lama tetap sebagai riwayat.
 */
export default async function HalamanTarifPph21() {
  const pengguna = await wajibHak("pengaturan.tulis");
  const bolehUbah = (pengguna.peran === "PEMILIK" || pengguna.peran === "SUPERADMIN") && (await berAksesPenuh(pengguna));
  const hariIni = hariIniWib();
  const acuan = new Date(`${hariIni}T00:00:00Z`);
  const [lapisan, parameter, log] = await Promise.all([
    db.lapisanTarifPph.findMany({ orderBy: [{ tabel: "asc" }, { berlakuMulai: "desc" }, { urutan: "asc" }] }),
    db.parameterPph21.findMany({ orderBy: [{ kunci: "asc" }, { berlakuMulai: "desc" }] }),
    db.logAktivitas.findMany({ where: { jenis: "Tarif PPh 21" }, orderBy: { waktu: "desc" }, take: 20, select: { id: true, waktu: true, penggunaNama: true, keterangan: true } }),
  ]);

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "Pengaturan" }]}
        judul="Tarif PPh 21"
        subjudul="Tabel TER, Pasal 17, PTKP, biaya jabatan, dan TER harian dibaca per tanggal dokumen. Versi baru berlaku mulai tanggal yang dipilih dan tidak boleh mundur sebelum gaji atau honor yang sudah disetujui. D'Production tidak memotong BPJS."
      />
      {!bolehUbah && <p className="kartu text-sm text-slate-600">Hanya Owner yang berakses ke semua perusahaan yang bisa menyimpan versi baru.</p>}

      {TABEL_PPH.map((tabel) => {
        const baris = lapisan.filter((l) => l.tabel === tabel);
        const versi = [...new Set(baris.map((b) => tgl(b.berlakuMulai)))];
        const berlakuIni = versi.find((v) => v <= hariIni) ?? null;
        const isiBerlaku = baris.filter((b) => tgl(b.berlakuMulai) === berlakuIni);
        return (
          <div key={tabel} className="kartu kartu-tabel">
            <div className="kepala-kartu">
              <div>
                <h2 className="judul-kartu">{LABEL_TABEL[tabel]}</h2>
                <p className="subjudul-kartu">Berlaku hari ini: versi {berlakuIni ?? "-"}. Riwayat versi: {versi.join(", ") || "-"}.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-4">
              <div className="bungkus-tabel max-h-80 overflow-y-auto">
                <table className="tabel-polos">
                  <thead>
                    <tr>
                      <th className="text-right">Batas atas</th>
                      <th className="text-right">Persen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isiBerlaku.map((b) => (
                      <tr key={b.id}>
                        <td className="text-right angka">{b.batasAtas === null ? "dan seterusnya" : angka(b.batasAtas)}</td>
                        <td className="text-right angka">{angka(b.persen)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {bolehUbah && (
                <FormulirAksi aksi={simpanVersiTabelPphFormulir} className="space-y-3" pesanSukses={`Versi ${tabel} tersimpan`} pesanKonfirmasi={`Simpan versi baru ${tabel}? Perubahan tercatat di log.`}>
                  <input type="hidden" name="tabel" value={tabel} />
                  <div className="bidang">
                    <label className="label" htmlFor={`berlaku-${tabel}`}>Berlaku mulai *</label>
                    <input id={`berlaku-${tabel}`} name="berlakuMulai" type="date" className="isian" required min={hariIni} defaultValue={hariIni} />
                  </div>
                  <div className="bidang">
                    <label className="label" htmlFor={`lapisan-${tabel}`}>Lapisan (satu per baris: batas atas, spasi, persen; baris terakhir pakai &quot;-&quot;)</label>
                    <textarea
                      id={`lapisan-${tabel}`}
                      name="lapisanTeks"
                      className="isian h-auto min-h-48 py-2 mono text-sm"
                      rows={8}
                      required
                      defaultValue={isiBerlaku.map((b) => `${b.batasAtas === null ? "-" : Number(b.batasAtas.toString())} ${Number(b.persen.toString())}`).join("\n")}
                    />
                  </div>
                  <button type="submit" className="tombol tombol-utama">Simpan versi {tabel}</button>
                </FormulirAksi>
              )}
            </div>
          </div>
        );
      })}

      <div className="kartu kartu-tabel">
        <div className="kepala-kartu">
          <h2 className="judul-kartu">Parameter</h2>
        </div>
        <div className="bungkus-tabel">
          <table className="tabel min-w-[48rem]">
            <thead>
              <tr>
                <th>Parameter</th>
                <th className="text-right">Nilai berlaku</th>
                <th>Sejak</th>
                <th>Riwayat</th>
              </tr>
            </thead>
            <tbody>
              {KUNCI_PARAMETER_PPH.map((k) => {
                const semua = parameter.filter((p) => p.kunci === k);
                const kini = semua.find((p) => p.berlakuMulai <= acuan) ?? null;
                return (
                  <tr key={k}>
                    <td>{LABEL_PARAM[k] ?? k}<span className="block mono text-xs text-slate-500">{k}</span></td>
                    <td className="text-right angka">{kini ? angka(kini.nilai) : "-"}</td>
                    <td className="mono">{kini ? tgl(kini.berlakuMulai) : "-"}</td>
                    <td className="text-xs text-slate-500">{semua.map((p) => `${tgl(p.berlakuMulai)}: ${angka(p.nilai)}`).join("; ")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {bolehUbah && (
          <FormulirAksi aksi={simpanParameterPphFormulir} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end p-4" pesanSukses="Parameter tersimpan" pesanKonfirmasi="Simpan versi baru parameter ini? Perubahan tercatat di log.">
            <div className="bidang">
              <label className="label" htmlFor="kunci">Parameter *</label>
              <select id="kunci" name="kunci" className="isian" required defaultValue="">
                <option value="">-</option>
                {KUNCI_PARAMETER_PPH.map((k) => <option key={k} value={k}>{LABEL_PARAM[k] ?? k}</option>)}
              </select>
            </div>
            <div className="bidang">
              <label className="label" htmlFor="nilai">Nilai baru *</label>
              <input id="nilai" name="nilai" className="isian" inputMode="decimal" required />
            </div>
            <div className="bidang">
              <label className="label" htmlFor="berlakuMulaiParam">Berlaku mulai *</label>
              <input id="berlakuMulaiParam" name="berlakuMulai" type="date" className="isian" required min={hariIni} defaultValue={hariIni} />
            </div>
            <button type="submit" className="tombol tombol-utama">Simpan parameter</button>
          </FormulirAksi>
        )}
      </div>

      <div className="kartu kartu-tabel">
        <div className="kepala-kartu">
          <h2 className="judul-kartu">Log perubahan</h2>
        </div>
        <div className="bungkus-tabel">
          <table className="tabel min-w-[40rem]">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Oleh</th>
                <th>Perubahan</th>
              </tr>
            </thead>
            <tbody>
              {log.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap">{l.waktu.toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" })}</td>
                  <td>{l.penggunaNama}</td>
                  <td className="text-sm">{l.keterangan}</td>
                </tr>
              ))}
              {log.length === 0 && <tr><td colSpan={3} className="kosong">Belum ada perubahan tarif.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
