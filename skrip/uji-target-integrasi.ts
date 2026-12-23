import assert from "node:assert/strict";
import { db } from "../src/lib/db";
import { muatTargetKeuangan } from "../src/lib/dataTargetKeuangan";
import { hitungLabaRugiBulanan } from "../src/lib/laporan";
import { potensiProyek } from "../src/lib/targetKeuangan";
import { D, jumlahkan } from "../src/lib/uang";
import { simpanTargetKeuangan } from "../src/lib/aksi/targetKeuangan";
import { formulir } from "./bantuan";
import { pengingatTarget } from "../src/lib/pengingatTarget";
import { hitungHak, type PenggunaSesi } from "../src/lib/hakAkses";

process.env.UJI_TANPA_SESI="1";
const kode=`UJTF-${Date.now()}`;
async function main(){
  const perusahaan=await db.perusahaan.findFirstOrThrow({where:{id:"utama"}});
  const proyek=await db.proyek.create({data:{kode,nama:"Uji target terisolasi",perusahaanId:perusahaan.id}});
  const akun=await db.akun.findFirstOrThrow({where:{jenis:"PENDAPATAN",kelompok:false}});
  const kas=await db.akun.findFirstOrThrow({where:{kasBank:true,kelompok:false}});
  const jurnal=await db.jurnal.create({data:{nomor:kode,tanggal:new Date("2199-01-31T18:00:00Z"),perusahaanId:perusahaan.id,baris:{create:[{akunId:akun.id,kredit:"100.25",proyekId:proyek.id},{akunId:kas.id,debit:"100.25",proyekId:proyek.id}]}}});
  const lama: string[]=[];
  try {
    // Januari 2199: riwayatnya Oktober sampai Desember 2198, bukan nol
    for(const [i,nilai] of [[10,"10"],[11,"20"],[12,"60"]] as const){
      const j=await db.jurnal.create({data:{nomor:`${kode}-${i}`,tanggal:new Date(`2198-${i}-15T05:00:00Z`),perusahaanId:perusahaan.id,baris:{create:[{akunId:akun.id,kredit:nilai,proyekId:proyek.id},{akunId:kas.id,debit:nilai,proyekId:proyek.id}]}}});lama.push(j.id);
    }
    const januari=await muatTargetKeuangan(perusahaan.id,2199,"PROYEK",new Date("2199-01-15T12:00:00Z"));
    assert.equal(januari.proyeksi.bulan.length,6,"forecast Januari memakai riwayat tahun lalu");
    assert.equal(januari.proyeksi.rata.toString(),"30");
    // Biaya tercatat melewati anggaran: potensi ikut turun
    const kategori=await db.kategoriAnggaran.upsert({where:{namaKunci:"uji target"},update:{},create:{nama:"Uji target",namaKunci:"uji target"}});
    await db.proyek.update({where:{id:proyek.id},data:{nilaiKontrak:1000}});
    await db.barisAnggaranProyek.create({data:{proyekId:proyek.id,kategoriId:kategori.id,deskripsi:"Uji",rencana:800}});
    const potensi=async()=>potensiProyek((await muatTargetKeuangan(perusahaan.id,2199,"PROYEK",new Date("2199-04-15T12:00:00Z"))).proyek.find(x=>x.id===proyek.id)!.ringkasan).laba!.toString();
    assert.equal(await potensi(),"200");
    const beban=await db.akun.findFirstOrThrow({where:{jenis:"BEBAN",kelompok:false}});
    const jb=await db.jurnal.create({data:{nomor:`${kode}-B`,tanggal:new Date("2198-01-15T05:00:00Z"),perusahaanId:perusahaan.id,baris:{create:[{akunId:beban.id,debit:1500,proyekId:proyek.id},{akunId:kas.id,kredit:1500}]}}});lama.push(jb.id);
    assert.ok(Number(await potensi())<=-500,"biaya 1500 di atas anggaran 800 membuat potensi minus");
    const data=await muatTargetKeuangan(perusahaan.id,2199,"PROYEK",new Date("2199-04-15T12:00:00Z"));
    assert.equal(data.bulan[0].laba.toString(),"0","31 Jan UTC sore masuk Februari WIB");
    assert.equal(data.bulan[1].laba.toString(),"100.25");
    assert.equal(data.selesai,3);assert.equal(data.proyeksi.bulan.length,6);assert.equal(data.proyeksi.rata.toFixed(2),"33.42","Januari sampai Maret 2199");
    const bersih=await muatTargetKeuangan(perusahaan.id,2199,"BERSIH",new Date("2199-04-15T12:00:00Z"));
    const lr=await hitungLabaRugiBulanan(db,2199,{perusahaanId:perusahaan.id});
    assert.equal(jumlahkan(bersih.bulan.map(b=>b.laba)).toString(),lr.total.labaBersih.toString(),"Realisasi cocok persis laporan");
    const gabungan=await muatTargetKeuangan(null,2199,"BERSIH",new Date("2199-04-15T12:00:00Z"));
    assert.equal(jumlahkan(gabungan.rincianPerusahaan.map(p=>p.laporan.total.labaBersih)).toString(),jumlahkan(gabungan.bulan.map(b=>b.laba)).toString(),"Rincian perusahaan cocok gabungan");
    const lain=await db.perusahaan.findFirstOrThrow({where:{id:{not:perusahaan.id}}});
    const terpisah=await muatTargetKeuangan(lain.id,2199,"PROYEK",new Date("2199-04-15T12:00:00Z"));
    assert.equal(jumlahkan(terpisah.bulan.map(b=>b.laba)).toString(),"0","Perusahaan lain tidak tercampur");
    const pemilik=await db.pengguna.findFirstOrThrow({where:{peran:"PEMILIK",aktif:true}});
    const p: PenggunaSesi={...pemilik,hak:hitungHak(pemilik.peran)};
    const kunci="target:2199-07-15", kini=new Date("2199-07-15T12:00:00Z"), dibuat: string[]=[];
    const buat=async (periode: "TAHUN"|"KUARTAL"|"BULAN",nomorPeriode: number)=>{const t=await db.targetKeuangan.create({data:{lingkup:"utama",perusahaanId:"utama",tahun:2199,periode,nomorPeriode,dasar:"PROYEK",laba:1000000,margin:20,batasKas:"1000000000000"}});dibuat.push(t.id);};
    try {
      await buat("TAHUN",1);await buat("KUARTAL",3);
      assert.equal(await pengingatTarget(p,kini),1,"dua target tetap satu notifikasi per penerima per hari");
      assert.equal(await pengingatTarget(p,kini),0,"Peringatan harian tidak ganda");
      const cari=()=>db.notifikasi.findMany({where:{penggunaId:p.id,kunci}});
      let notif=await cari();
      assert.equal(notif.length,1);assert.equal(notif[0].perusahaanId,"utama");
      for(const t of ["tahun 2199","kuartal 3 2199","laba proyek",perusahaan.nama]) assert.ok(notif[0].isi!.includes(t),`isi menyebut ${t}`);
      await db.notifikasi.update({where:{id:notif[0].id},data:{dibaca:true}});
      await buat("BULAN",7);
      assert.equal(await pengingatTarget(p,kini),0,"target baru tidak menambah notifikasi kedua");
      notif=await cari();
      assert.equal(notif.length,1);assert.ok(notif[0].isi!.includes("Juli 2199"),"target yang baru dibuat langsung diperiksa");assert.equal(notif[0].dibaca,false);
      for(let i=1;i<=6;i++){await db.targetKeuangan.create({data:{lingkup:i%2?"utama":"semua",perusahaanId:i%2?"utama":null,tahun:2199,periode:i<3?"TAHUN":i<5?"KUARTAL":"BULAN",nomorPeriode:i<3?1:i<5?3:7,dasar:"BERSIH",laba:1000000,margin:20,batasKas:"1000000000000"}}).then(t=>dibuat.push(t.id));}
      await pengingatTarget(p,kini);notif=await cari();
      assert.equal(notif.length,1);assert.ok(notif[0].judul.includes("9 target")&&/\d target lain/.test(notif[0].isi!)&&notif[0].isi!.length<=500,"daftar panjang diringkas");
      assert.equal(notif[0].tautan,"/target-forecast");
    } finally {
      await db.notifikasi.deleteMany({where:{kunci}});
      await db.targetKeuangan.deleteMany({where:{id:{in:dibuat}}});
    }
    for(const peran of ["ADMIN","GUDANG","KRU","GUEST"]){
      process.env.UJI_PERAN=peran;
      const r=await simpanTargetKeuangan({galat:null},formulir({lingkup:"utama",tahun:2199,periode:"TAHUN",nomor:1,dasar:"BERSIH",laba:100,margin:10,batasKas:150,revisi:0}));
      assert.ok(r.galat,`${peran} tidak dapat simpan target lewat aksi server`);
    }
    process.env.UJI_PERAN="SUPERADMIN";
    await assert.rejects(()=>db.targetKeuangan.create({data:{lingkup:perusahaan.id,perusahaanId:lain.id,tahun:2199,periode:"TAHUN",nomorPeriode:1,dasar:"PROYEK",laba:D(0),margin:D(0),batasKas:D(0)}}),"DB menolak lingkup berbeda perusahaan");
    console.log("Integrasi target: tanggal WIB, desimal, kecocokan laba rugi/gabungan, isolasi perusahaan, aksi server 4 peran, dan batas DB lulus.");
  } finally {
    delete process.env.UJI_PERAN;
    await db.barisJurnal.deleteMany({where:{jurnalId:{in:[jurnal.id,...lama]}}});
    await db.jurnal.deleteMany({where:{id:{in:[jurnal.id,...lama]}}});
    await db.proyek.delete({where:{id:proyek.id}});
    await db.kategoriAnggaran.deleteMany({where:{namaKunci:"uji target"}});
  }
}
main().finally(()=>db.$disconnect());
