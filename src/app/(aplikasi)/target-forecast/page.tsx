import Link from "next/link";
import Laci from "@/komponen/ui/Laci";
import GrafikTarget from "@/komponen/GrafikTarget";
import { db } from "@/lib/db";
import { wajibHak } from "@/lib/otentikasi";
import { lingkupPerusahaan, wajibAksesPenuh } from "@/lib/perusahaan";
import { ambilPengaturanPerusahaan } from "@/lib/pengaturanPerusahaan";
import { bacaPilihanTarget, peringatanTarget } from "@/lib/targetKeuangan";
import { muatTargetKeuangan } from "@/lib/dataTargetKeuangan";
import { simpanTargetKeuangan } from "@/lib/aksi/targetKeuangan";
import { D, jumlahkan } from "@/lib/uang";
import FormulirAksi from "@/komponen/FormulirAksi";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";
import TargetSkenario from "@/komponen/TargetSkenario";

const rp = (n: { toString(): string }) => `Rp ${Number(n.toString()).toLocaleString("id-ID", {maximumFractionDigits:0})}`;
/** Kolom pertama rata kiri, angka rata kanan tanpa terpotong; di HP tabelnya digeser ke samping. */
const TABEL_ANGKA = "w-full text-sm [&_td]:whitespace-nowrap [&_td]:px-2 [&_td]:py-1.5 [&_td]:text-right [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-right [&_th:first-child]:text-left";
const bulanNama = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
export default async function TargetForecast({ searchParams }: { searchParams: Promise<Record<string,string|undefined>> }) {
  const pengguna = await wajibHak("target-keuangan.kelola");
  const [{ perusahaanId, perusahaan }, pengaturan, params] = await Promise.all([lingkupPerusahaan(), ambilPengaturanPerusahaan(), searchParams]);
  if (!perusahaanId) await wajibAksesPenuh(pengguna);
  let pilihan;
  try { pilihan = bacaPilihanTarget(params, pengaturan.tahunBuku); }
  catch { return <div className="kartu p-6"><h1>Periode tidak sah</h1><Link href="/target-forecast">Kembali ke Target & Forecast</Link></div>; }
  const {tahun, periode, nomorPeriode, dasar, awal, akhir} = pilihan;
  const tautan = `/target-forecast?tahun=${tahun}&periode=${periode}&nomor=${nomorPeriode}&dasar=${dasar}`;
  const [data, target] = await Promise.all([
    muatTargetKeuangan(perusahaanId, tahun, dasar),
    db.targetKeuangan.findUnique({ where: {lingkup_tahun_periode_nomorPeriode_dasar:{lingkup:perusahaanId ?? "semua", tahun, periode, nomorPeriode, dasar}} }),
  ]);
  const terpilih = data.bulan.slice(awal-1,akhir);
  const laba = jumlahkan(terpilih.map(b => b.laba)), pendapatan = jumlahkan(terpilih.map(b => b.pendapatan));
  const targetLaba = target?.laba ?? D(0);
  const sekarang = new Date();
  const dari = new Date(`${tahun}-${String(awal).padStart(2,"0")}-01T00:00:00+07:00`);
  const sampai = new Date(`${akhir === 12 ? tahun+1 : tahun}-${String(akhir === 12 ? 1 : akhir+1).padStart(2,"0")}-01T00:00:00+07:00`);
  const kemajuan = Math.max(0,Math.min(1,(sekarang.getTime()-dari.getTime())/(sampai.getTime()-dari.getTime())));
  const peringatan = peringatanTarget(laba,targetLaba,kemajuan,data.bulan.slice(0,data.selesai).map(b=>b.laba),data.kasAwal,target?.batasKas ?? D(150000000));
  const margin = pendapatan.gt(0) ? laba.div(pendapatan).mul(100) : null;
  const max = Math.max(1,...data.bulan.map(b=>Math.abs(Number(b.laba))),Number(targetLaba.div(akhir-awal+1)));
  const diBawah = data.proyek.filter(p => p.grade && p.ringkasan.persenMarginPerkiraan && p.ringkasan.persenMarginPerkiraan.lt(p.grade.margin));
  return <>
    <KepalaHalaman aksi={<Link className="tombol tombol-utama" href={`${tautan}&atur=1`}>Atur target</Link>} judul="Target & Forecast" jejak={[{label:"Keuangan"}]} subjudul={`${perusahaan?.nama ?? "Semua perusahaan"} · Basis akrual · ${dasar === "PROYEK" ? "Laba dari jurnal bertanda proyek" : "Laba bersih dari seluruh jurnal"}.`} />
    <form className="kartu p-4 flex flex-wrap gap-3 items-end">
      <label className="bidang">Dasar hitung<select className="isian" name="dasar" defaultValue={dasar}><option value="PROYEK">Laba proyek</option><option value="BERSIH">Laba bersih perusahaan</option></select></label>
      <label className="bidang">Tahun<input className="isian w-28" name="tahun" type="number" min="2000" max="2200" defaultValue={tahun}/></label>
      <label className="bidang">Periode<select className="isian" name="periode" defaultValue={periode}><option value="TAHUN">Tahun</option><option value="KUARTAL">Kuartal</option><option value="BULAN">Bulan</option></select></label>
      <label className="bidang">Nomor periode<input className="isian w-28" name="nomor" type="number" min="1" max="12" defaultValue={nomorPeriode}/></label><button className="tombol tombol-utama">Tampilkan</button>
    </form>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{[["Target laba",target ? rp(targetLaba):"Belum diatur"],["Realisasi",rp(laba)],["Margin",margin ? `${margin.toFixed(2)}%`:"Belum ada pendapatan"],["Saldo kas saat ini",rp(data.kasAwal)]].map(([label,nilai])=><div key={label} className="kartu p-4"><p className="redup">{label}</p><p className="text-xl font-semibold">{nilai}</p></div>)}</div>
    <section className="kartu p-5 space-y-3" aria-label="Peringatan keuangan"><h2 className="judul-kartu">Peringatan</h2>
      {peringatan.length ? peringatan.map(p=><p key={p} className="text-amber-800">{p}</p>):<p className="redup">Belum ada peringatan dari batas yang diperiksa.</p>}
      {target && margin && margin.lt(target.margin) && <p>Margin realisasi di bawah target {target.margin.toString()}%.</p>}
      <p className="redup">Peringatan target membandingkan realisasi dengan target yang diprorata menurut hari berjalan. Saldo kas memakai posisi hari ini.</p>
    </section>
    {dasar === "BERSIH" && <section className="kartu p-5 space-y-3"><h2 className="judul-kartu">Rincian per perusahaan</h2><p className="redup">Pendapatan, seluruh beban dan laba bersih periode terpilih berasal dari jurnal masing-masing perusahaan, tanpa pembagian biaya menurut porsi.</p><div className="overflow-x-auto"><table className={TABEL_ANGKA}><thead><tr><th>Perusahaan</th><th>Pendapatan</th><th>Beban</th><th>Laba bersih</th></tr></thead><tbody>{data.rincianPerusahaan.map(p=>{const b=p.laporan.bulan.slice(awal-1,akhir), pend=jumlahkan(b.map(x=>x.pendapatan)), laba=jumlahkan(b.map(x=>x.labaBersih));return <tr key={p.id}><th>{p.nama}</th><td>{rp(pend)}</td><td>{rp(pend.minus(laba))}</td><td>{rp(laba)}</td></tr>})}</tbody></table></div></section>}
    <section className="kartu p-5 space-y-4"><h2 className="judul-kartu">Tren target dan realisasi {tahun}</h2>
      <GrafikTarget label="Tren laba: oranye realisasi, putus-putus target" bulan={bulanNama} nilai={data.bulan.map(b=>Number(b.laba))} target={data.bulan.map(b=>b.bulan>=awal&&b.bulan<=akhir?Number(targetLaba.div(akhir-awal+1)):0)}/><p className="redup">Oranye: realisasi. Garis putus-putus: target bulanan.</p>
      <div className="overflow-x-auto"><table className={TABEL_ANGKA}><caption className="sr-only">Realisasi bulanan dan target merata per bulan</caption><thead><tr><th>Bulan</th><th>Realisasi laba</th><th>Target laba</th><th aria-label="Grafik laba"/></tr></thead><tbody>{data.bulan.map(b=><tr key={b.bulan}><th>{bulanNama[b.bulan-1]}</th><td>{rp(b.laba)}</td><td>{target && b.bulan>=awal && b.bulan<=akhir ? rp(targetLaba.div(akhir-awal+1)):"-"}</td><td className="w-1/3"><div className={`h-3 rounded ${b.laba.lt(0)?"bg-red-400":"bg-orange-400"}`} style={{width:`${Math.abs(Number(b.laba))/max*100}%`}}/></td></tr>)}</tbody></table></div>
      <p className="redup">Bulan berjalan belum final. Laba proyek hanya memuat jurnal bertanda proyek; biaya tanpa tanda proyek masuk laba bersih perusahaan.</p>
    </section>
    {params.atur === "1" && <Laci judul="Atur target" tutupHref={tautan}><FormulirAksi aksi={simpanTargetKeuangan} pesanSukses="Target tersimpan." className="mt-4 grid gap-4 md:grid-cols-2">
      {Object.entries({lingkup:perusahaanId??"semua",tahun,periode,nomor:nomorPeriode,dasar,revisi:target?.revisi??0}).map(([k,v])=><input key={k} name={k} type="hidden" value={v}/>)}
      <p className="md:col-span-2">{dasar === "PROYEK" ? "Laba proyek":"Laba bersih perusahaan"}, {periode.toLowerCase()} {nomorPeriode}, {tahun}. Target gabungan disimpan terpisah dari target tiap perusahaan.</p>
      <label className="bidang">Target laba (Rp)<input required className="isian" name="laba" inputMode="decimal" defaultValue={target?.laba.toString()??"0"}/></label>
      <label className="bidang">Target margin (%)<input required className="isian" name="margin" inputMode="decimal" defaultValue={target?.margin.toString()??"0"}/></label>
      <label className="bidang">Batas aman kas (Rp)<input required className="isian" name="batasKas" inputMode="decimal" defaultValue={target?.batasKas.toString()??"150000000"}/></label><p className="redup">Isi tanpa pemisah ribuan. Target tidak mengubah jurnal atau anggaran.</p><button className="tombol tombol-utama" type="submit">Simpan target</button>
    </FormulirAksi></Laci>}
    <section className="kartu p-5 space-y-3"><h2 className="judul-kartu">Forecast enam bulan</h2><p className="redup">Rata-rata tiga bulan selesai terakhir, penyesuaian musiman dibatasi 0,5 sampai 1,5 kali bila tahun lalu tersedia. Rentang memakai dua kali simpangan absolut rata-rata, bukan jaminan hasil.</p>
      <GrafikTarget label="Forecast enam bulan dengan rentang perkiraan" bulan={data.proyeksi.bulan.map((_,i)=>`${bulanNama[(data.selesai+i)%12]} ${tahun+Math.floor((data.selesai+i)/12)}`)} nilai={data.proyeksi.bulan.map(b=>Number(b.nilai))} bawah={data.proyeksi.bulan.map(b=>Number(b.bawah))} atas={data.proyeksi.bulan.map(b=>Number(b.atas))}/>
      {!data.selesai ? <p>Belum ada bulan selesai untuk tahun ini. Forecast belum dapat dihitung.</p>:<div className="overflow-x-auto"><table className={TABEL_ANGKA}><thead><tr><th>Bulan</th><th>Batas bawah</th><th>Perkiraan laba</th><th>Batas atas</th></tr></thead><tbody>{data.proyeksi.bulan.map((b,i)=><tr key={i}><th>{bulanNama[(data.selesai+i)%12]} {tahun+Math.floor((data.selesai+i)/12)}</th><td>{rp(b.bawah)}</td><td>{rp(b.nilai)}</td><td>{rp(b.atas)}</td></tr>)}</tbody></table></div>}
      <p>Dasar data: {data.selesai} bulan selesai, {data.proyek.length} proyek dimuat. {data.adaMusim ? "Pola tahun lalu digunakan.":"Pola musiman belum tersedia."} Biaya yang belum dibukukan dapat membuat estimasi laba terlalu tinggi.</p>
      {data.terpotong && <p className="text-amber-800">Daftar proyek dibatasi 500; rincian grade dan pipeline belum mencakup semua proyek. Tren jurnal tetap mencakup seluruh lingkup.</p>}
      <h3 className="font-semibold">Potensi pipeline proyek berjalan</h3><p className="redup">Terpisah dari forecast historis agar tidak menghitung pendapatan dua kali. Bobot penawaran 30%, kontrak/pesanan 100%. Potensi memakai sisa yang belum ditagih dan rasio margin rencana. Belum dikurangi biaya operasional perusahaan; bukan realisasi atau janji pendapatan.</p>
      {data.proyek.filter(p=>p.status==="BERJALAN").slice(0,30).map(p=>{const r=p.ringkasan, peluang=r.sumberPendapatan==="PENAWARAN"?D("0.3"):r.sumberPendapatan==="TIDAK_ADA"?D(0):D(1), sisa=r.pendapatanRencana.minus(r.ditagih), potensi=r.pendapatanRencana.gt(0)&&sisa.gt(0)?sisa.mul(r.marginRencana.div(r.pendapatanRencana)).mul(peluang):D(0);return <p key={p.id}><Link className="tombol-tautan" href={`/proyek/${p.id}/keuangan`}>{p.kode}</Link> · bobot {peluang.mul(100).toString()}% · potensi laba proyek {rp(potensi)} · {p.tanggalSelesai?`rencana selesai ${p.tanggalSelesai.toLocaleDateString("id-ID")}`:"tanggal selesai belum diisi"}{r.anggaran.isZero()?" · anggaran biaya belum lengkap":""}</p>})}
      <p className="redup">Ditampilkan maksimal 30 proyek berjalan. Periksa tanggal selesai dan kelengkapan biaya sebelum memakai potensi ini untuk keputusan.</p>
    </section>
    <section className="kartu p-5 space-y-3"><h2 className="judul-kartu">Margin per grade dan proyek di bawah target</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{["A","B","C","D"].map(k=>{const ps=data.proyek.filter(p=>p.grade?.kode===k), pend=jumlahkan(ps.map(p=>p.ringkasan.pendapatanRencana)), laba=jumlahkan(ps.map(p=>p.ringkasan.marginPerkiraan));return <div key={k}><b>Grade {k}</b><p>{ps.length} proyek · margin perkiraan {pend.gt(0)?`${laba.div(pend).mul(100).toFixed(2)}%`:"belum tersedia"}</p></div>})}</div>
      {diBawah.length ? diBawah.map(p=><p key={p.id}><Link className="tombol-tautan" href={`/proyek/${p.id}/keuangan`}>{p.kode} · {p.nama}</Link> · perkiraan {p.ringkasan.persenMarginPerkiraan?.toFixed(2)}%, target {p.grade?.margin.toString()}%</p>):<p className="redup">Tidak ada proyek bergrade dengan margin perkiraan di bawah target.</p>}
      <p className="redup">Rincian proyek memakai posisi kumulatif saat ini, seluruh periode. Margin perkiraan memakai pendapatan rencana dan perkiraan biaya, berbeda dari laba jurnal periode terpilih.</p>
    </section>
    <section className="kartu p-5 space-y-3"><h2 className="judul-kartu">Forecast kas delapan minggu dari hari ini</h2><div className="overflow-x-auto"><table className={TABEL_ANGKA}><thead><tr><th>Minggu mulai</th><th>Piutang jatuh tempo</th><th>Utang jatuh tempo</th><th>Saldo perkiraan</th></tr></thead><tbody>{data.minggu.map(m=><tr key={m.dari.toISOString()}><th>{m.dari.toLocaleDateString("id-ID",{timeZone:"Asia/Jakarta"})}</th><td>{rp(m.masuk)}</td><td>{rp(m.keluar)}</td><td>{rp(m.saldo)}</td></tr>)}</tbody></table></div>
      <p className="redup">Asumsi semua tagihan dibayar saat jatuh tempo. Belum termasuk gaji mendatang, rencana belanja, pajak, dan dokumen tanpa jatuh tempo ({data.tanpaJatuhTempo}). Piutang lewat tempo {rp(data.lewatTempo)} tidak diasumsikan pasti masuk.</p>
    </section>
    <TargetSkenario pendapatan={Number(pendapatan)} biaya={Number(pendapatan.minus(laba))}/>
  </>;
}
