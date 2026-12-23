import assert from "node:assert/strict";
import { db } from "../src/lib/db";
import { muatTargetKeuangan } from "../src/lib/dataTargetKeuangan";
import { hitungLabaRugiBulanan } from "../src/lib/laporan";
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
  try {
    const data=await muatTargetKeuangan(perusahaan.id,2199,"PROYEK",new Date("2199-04-15T12:00:00Z"));
    assert.equal(data.bulan[0].laba.toString(),"0","31 Jan UTC sore masuk Februari WIB");
    assert.equal(data.bulan[1].laba.toString(),"100.25");
    assert.equal(data.selesai,3);assert.equal(data.proyeksi.bulan.length,6);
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
    const target=await db.targetKeuangan.create({data:{lingkup:"utama",perusahaanId:"utama",tahun:2199,periode:"TAHUN",nomorPeriode:1,dasar:"PROYEK",laba:1000000,margin:20,batasKas:1000000000}});
    try {
      const kini=new Date("2199-07-15T12:00:00Z");
      assert.equal(await pengingatTarget(p,kini),1,"Pemilik mendapat satu peringatan");
      assert.equal(await pengingatTarget(p,kini),0,"Peringatan harian tidak ganda");
      const notif=await db.notifikasi.findFirstOrThrow({where:{penggunaId:p.id,kunci:{startsWith:`target:${target.id}:`}}});
      assert.equal(notif.perusahaanId,"utama");
    } finally {
      await db.notifikasi.deleteMany({where:{kunci:{startsWith:`target:${target.id}:`}}});
      await db.targetKeuangan.delete({where:{id:target.id}});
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
    await db.barisJurnal.deleteMany({where:{jurnalId:jurnal.id}});
    await db.jurnal.delete({where:{id:jurnal.id}});
    await db.proyek.delete({where:{id:proyek.id}});
  }
}
main().finally(()=>db.$disconnect());
