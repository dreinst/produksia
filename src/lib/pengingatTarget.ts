import { db } from "@/lib/db";
import { punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { aksesPerusahaan } from "@/lib/perusahaan";
import { kirimNotifikasi } from "@/lib/notifikasi";
import { muatTargetKeuangan } from "@/lib/dataTargetKeuangan";
import { bacaPilihanTarget, peringatanTarget } from "@/lib/targetKeuangan";
import { jumlahkan } from "@/lib/uang";

const diperiksa = new Map<string, string>();
/** Mengikuti pengingat malas lonceng. Satu notifikasi ringkasan per target per hari, tanpa pengiriman keluar. */
export async function pengingatTarget(p: PenggunaSesi, sekarang: Date) {
  if (!punyaHak(p,"target-keuangan.kelola")) return 0;
  const hari = sekarang.toLocaleDateString("en-CA",{timeZone:"Asia/Jakarta"});
  const tahun = Number(sekarang.toLocaleDateString("en-CA",{timeZone:"Asia/Jakarta",year:"numeric"}));
  if(diperiksa.get(p.id)===hari)return 0;
  const akses=await aksesPerusahaan(p.id);
  const targets=await db.targetKeuangan.findMany({where:{tahun,...(akses?{perusahaanId:{in:[...akses]}}:{})}});
  let jumlah=0;
  for(const target of targets){
    const pilihan=bacaPilihanTarget({tahun:String(tahun),periode:target.periode,nomor:String(target.nomorPeriode),dasar:target.dasar},tahun);
    const {awal,akhir}=pilihan;
    const dari=new Date(`${tahun}-${String(awal).padStart(2,"0")}-01T00:00:00+07:00`);
    const sampai=new Date(`${akhir===12?tahun+1:tahun}-${String(akhir===12?1:akhir+1).padStart(2,"0")}-01T00:00:00+07:00`);
    if(sekarang<dari||sekarang>=sampai)continue;
    const data=await muatTargetKeuangan(target.perusahaanId,tahun,pilihan.dasar,sekarang);
    const laba=jumlahkan(data.bulan.slice(awal-1,akhir).map(b=>b.laba));
    const pesan=peringatanTarget(laba,target.laba,(sekarang.getTime()-dari.getTime())/(sampai.getTime()-dari.getTime()),data.bulan.slice(0,data.selesai).map(b=>b.laba),data.kasAwal,target.batasKas);
    if(!pesan.length)continue;
    jumlah+=await kirimNotifikasi(db,{penggunaIds:[p.id],jenis:"STATUS",judul:"Peringatan Target & Forecast",isi:pesan.join(" "),perusahaanId:target.perusahaanId,tautan:`/target-forecast?tahun=${tahun}&periode=${target.periode}&nomor=${target.nomorPeriode}&dasar=${target.dasar}`,kunci:`target:${target.id}:${hari}`});
  }
  diperiksa.set(p.id,hari);
  return jumlah;
}
