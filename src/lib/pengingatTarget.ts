import { db } from "@/lib/db";
import { punyaHak, type PenggunaSesi } from "@/lib/hakAkses";
import { aksesPerusahaan } from "@/lib/perusahaan";
import { kirimNotifikasi, PANJANG_ISI_NOTIFIKASI } from "@/lib/notifikasi";
import { muatTargetKeuangan } from "@/lib/dataTargetKeuangan";
import { bacaPilihanTarget, peringatanTarget } from "@/lib/targetKeuangan";
import { jumlahkan } from "@/lib/uang";

const NAMA_BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
/** Pemeriksaan terakhir per pengguna. Isinya memuat revisi tiap target, jadi target baru atau yang diubah langsung diperiksa lagi. */
const diperiksa = new Map<string, string>();
/** Mengikuti pengingat malas lonceng. Satu notifikasi per penerima per hari untuk semua targetnya, tanpa pengiriman keluar. */
export async function pengingatTarget(p: PenggunaSesi, sekarang: Date) {
  if (!punyaHak(p,"target-keuangan.kelola")) return 0;
  const hari = sekarang.toLocaleDateString("en-CA",{timeZone:"Asia/Jakarta"});
  const tahun = Number(hari.slice(0,4));
  const akses=await aksesPerusahaan(p.id);
  const targets=await db.targetKeuangan.findMany({where:{tahun,...(akses?{perusahaanId:{in:[...akses]}}:{})},include:{perusahaan:{select:{nama:true}}},orderBy:[{lingkup:"asc"},{dasar:"asc"},{periode:"asc"},{nomorPeriode:"asc"}]});
  const tanda=[hari,...targets.map(t=>`${t.id}:${t.revisi}`)].join("|");
  if(diperiksa.get(p.id)===tanda)return 0;
  const kena: { teks: string; tautan: string; perusahaanId: string | null }[]=[];
  for(const target of targets){
    const {awal,akhir,dasar,periode,nomorPeriode}=bacaPilihanTarget({tahun:String(tahun),periode:target.periode,nomor:String(target.nomorPeriode),dasar:target.dasar},tahun);
    const dari=new Date(`${tahun}-${String(awal).padStart(2,"0")}-01T00:00:00+07:00`);
    const sampai=new Date(`${akhir===12?tahun+1:tahun}-${String(akhir===12?1:akhir+1).padStart(2,"0")}-01T00:00:00+07:00`);
    if(sekarang<dari||sekarang>=sampai)continue;
    const data=await muatTargetKeuangan(target.perusahaanId,tahun,dasar,sekarang);
    const laba=jumlahkan(data.bulan.slice(awal-1,akhir).map(b=>b.laba));
    const pesan=peringatanTarget(laba,target.laba,(sekarang.getTime()-dari.getTime())/(sampai.getTime()-dari.getTime()),data.tren,data.kasAwal,target.batasKas);
    if(!pesan.length)continue;
    const waktu=periode==="BULAN"?`${NAMA_BULAN[awal-1]} ${tahun}`:periode==="KUARTAL"?`kuartal ${nomorPeriode} ${tahun}`:`tahun ${tahun}`;
    kena.push({teks:`${target.perusahaan?.nama??"Semua perusahaan"}, ${dasar==="PROYEK"?"laba proyek":"laba bersih"} ${waktu}: ${pesan.join(" ")}`,tautan:`/target-forecast?tahun=${tahun}&periode=${periode}&nomor=${nomorPeriode}&dasar=${dasar}`,perusahaanId:target.perusahaanId});
  }
  let jumlah=0;
  if(kena.length){
    // Isi dipotong per target utuh, sisanya disebut jumlahnya.
    let muat=kena.length;
    const isiSampai=(n: number)=>kena.slice(0,n).map(k=>k.teks).join("\n")+(n<kena.length?`\n${kena.length-n} target lain ada di Target & Forecast.`:"");
    while(muat>1 && isiSampai(muat).length>PANJANG_ISI_NOTIFIKASI)muat--;
    const isi=isiSampai(muat).slice(0,PANJANG_ISI_NOTIFIKASI), kunci=`target:${hari}`, tautan=kena.length===1?kena[0].tautan:"/target-forecast";
    // Notifikasi hanya dibatasi ke satu perusahaan bila semua targetnya memang dari perusahaan itu.
    const perusahaanId=kena.every(k=>k.perusahaanId===kena[0].perusahaanId)?kena[0].perusahaanId:null;
    const judul=`Peringatan Target & Forecast: ${kena.length} target`;
    jumlah=await kirimNotifikasi(db,{penggunaIds:[p.id],jenis:"STATUS",judul,isi,perusahaanId,tautan,kunci});
    // Sudah ada notifikasi hari ini dan daftarnya berubah: isinya diperbarui, tidak menambah yang kedua.
    if(!jumlah)await db.notifikasi.updateMany({where:{penggunaId:p.id,kunci,isi:{not:isi}},data:{judul,isi,tautan,perusahaanId,dibaca:false,dibacaPada:null}});
  }
  diperiksa.set(p.id,tanda);
  return jumlah;
}
