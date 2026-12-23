import assert from "node:assert/strict";
import { angkaTarget, bacaPilihanTarget, peringatanTarget, proyeksiBulanan } from "../src/lib/targetKeuangan";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { TOPIK_LEO, topikUntuk } from "../src/lib/leo";
import { cariTopikLeo, cocokHalaman, langkahUntukHalaman } from "../src/lib/leoCari";
import { DAFTAR_PERAN, hitungHak, punyaHak, type PenggunaSesi } from "../src/lib/hakAkses";
import { menuBagian } from "../src/lib/menu";
import { D } from "../src/lib/uang";

assert.equal(bacaPilihanTarget({periode:"KUARTAL",nomor:"4",tahun:"2026"},2026).awal,10);
assert.equal(bacaPilihanTarget({periode:"KUARTAL",nomor:"4",tahun:"2026"},2026).akhir,12);
for(const p of [{tahun:"NaN"},{periode:"BULAN",nomor:"13"},{periode:"TAHUN",nomor:"2"},{dasar:"INJEKSI"},{periode:"KUARTAL",nomor:"1.5"}]) assert.throws(()=>bacaPilihanTarget(p,2026));
assert.equal(angkaTarget("100,25","Laba").toString(),"100.25");
for(const x of ["", "-1", "NaN", "1.000.000", "1e9", "1.234", "Infinity"]) assert.throws(()=>angkaTarget(x,"Laba"));
assert.throws(()=>angkaTarget("100","Margin",true));
assert.equal(proyeksiBulanan([],[]).bulan.length,0);
const p=proyeksiBulanan([D(0),D(30),D(60)],[]);
assert.equal(p.rata.toString(),"30");assert.equal(p.bulan[0].nilai.toString(),"30");
assert.equal(p.bulan[0].bawah.toString(),"-10");assert.equal(p.bulan[0].atas.toString(),"70");
assert.equal(proyeksiBulanan([D(-20),D(-20),D(-20)],[]).bulan[0].nilai.toString(),"-20");
assert.equal(peringatanTarget(D(30),D(100),0.5,[D(3),D(2),D(1)],D(149),D(150)).length,3);
assert.equal(peringatanTarget(D(40),D(100),0.5,[D(3),D(2),D(2)],D(150),D(150)).length,0);
assert.equal(peringatanTarget(D(0),D(0),1,[],D(0),D(0)).length,0);
assert.equal(new Set(TOPIK_LEO.map(t=>t.id)).size,TOPIK_LEO.length);
for(const peran of DAFTAR_PERAN) {
  const pengguna: PenggunaSesi={id:"uji",nama:"Uji",namaPengguna:"uji",email:null,nomorTelepon:null,peran,hak:hitungHak(peran,[{hak:"target-keuangan.kelola",boleh:true}])};
  const tertinggi=["SUPERADMIN","PEMILIK"].includes(peran);
  assert.equal(punyaHak(pengguna,"target-keuangan.kelola"),tertinggi,`${peran}: target tertutup walau diberi hak tambahan`);
  const menu=menuBagian(pengguna).bagian.flatMap(b=>b.grup.flatMap(g=>g.tautan));
  assert.equal(menu.some(t=>t.href==="/target-forecast"),tertinggi);
  const milik=topikUntuk(pengguna);
  for(const t of milik) assert.ok(TOPIK_LEO.find(x=>x.id===t.id)!.hak.every(h=>punyaHak(pengguna,h)));
  assert.ok(milik.every(t=>!("hak" in t)),"keterangan hak tidak ikut terkirim");
  assert.ok(cariTopikLeo("",milik).length>0,`${peran}: ada saran awal`);
  if(!tertinggi) for(const kata of [/margin/i,/\bNET\b/,/\bgrade\b/i,/rp\s?\d/i]) assert.ok(!kata.test(JSON.stringify(milik)),`${peran}: topik memuat ${kata}`);
}

// Alamat, penanda, dan pencarian
const berkas=(dir: string): string[]=>readdirSync(dir,{withFileTypes:true}).flatMap(d=>d.isDirectory()?(d.name==="prisma-klien"?[]:berkas(join(dir,d.name))):/\.tsx$/.test(d.name)?[join(dir,d.name)]:[]);
const sumber=berkas("src").map(f=>readFileSync(f,"utf8")).join("\n");
const adaHalaman=(rute: string)=>existsSync(join("src/app/(aplikasi)",rute.replace(":id","[id]"),"page.tsx")) || (/^\/data-induk\/[a-z-]+$/.test(rute) && existsSync("src/app/(aplikasi)/data-induk/[entitas]/page.tsx"));
for(const t of TOPIK_LEO) for(const [i,l] of t.langkah.entries()) {
  assert.ok(adaHalaman(l.rute) && !l.rute.includes(":"),`${t.id} langkah ${i+1}: ${l.rute}`);
  if(l.pola) assert.ok(adaHalaman(l.pola),`${t.id} langkah ${i+1}: ${l.pola}`);
  for(const [,atribut,nilai] of (l.penanda??"").matchAll(/\[(data-leo|data-panel)='([^']+)'\]/g)) assert.ok(new RegExp(`${atribut}="${nilai}"`).test(sumber),`${t.id} langkah ${i+1}: penanda ${nilai} tidak ada di kode`);
  for(const [,id] of (l.penanda??"").matchAll(/#([a-zA-Z0-9-]+)/g)) assert.ok(sumber.includes(`id="${id}"`)||/^(tambah|ubah)-pemasok-|^barang-pinjam-/.test(id),`${t.id} langkah ${i+1}: #${id} tidak ada di kode`);
}
assert.ok(!/from "@\/lib\/leo"/.test(readFileSync("src/komponen/Leo.tsx","utf8")),"isi topik tidak boleh ikut ke berkas browser");
assert.ok(cocokHalaman({teks:"",rute:"/a",pola:"/a/:id"},"/a/x1"));
assert.ok(!cocokHalaman({teks:"",rute:"/a",pola:"/a/:id"},"/a/baru"));
const fj=TOPIK_LEO.find(t=>t.id==="faktur")!.langkah;
assert.equal(langkahUntukHalaman(fj,0,"/penjualan/faktur/baru"),1);
assert.equal(langkahUntukHalaman(fj,2,"/penjualan/faktur/baru"),2);
assert.equal(langkahUntukHalaman(fj,3,"/penjualan/faktur"),4);
assert.equal(langkahUntukHalaman(fj,3,"/profil"),3);
const admin=topikUntuk({id:"uji",nama:"Uji",namaPengguna:"uji",email:null,nomorTelepon:null,peran:"ADMIN",hak:hitungHak("ADMIN",[])});
for(const [q,id] of [["cara tambah vendor","tambah-vendor"],["ganti nomor vendor","ubah-vendor"],["vendor LED siapa","cari-vendor"],["gimana susun acuan rab","susun-acuan"],["ajukan ke owner","ajukan-acuan"],["buat faktur","faktur"],["catat dp","dp"],["pelunasan","penerimaan"],["bikin penawaran","penawaran"],["pinjam barang","pinjam"],["harga jual rancangan sesudah disetujui","lihat-acuan"],["ubah penawaran jadi pesanan","pesanan"],["lupa sandi","sandi"]]) assert.equal(cariTopikLeo(q,admin)[0]?.id,id,q);
for(const q of ["margin","net","xyzabc","???"]) assert.equal(cariTopikLeo(q,admin).length,0,q);
console.log("Leo dan target: validasi periode, uang, forecast rugi/nol, ambang peringatan, 10 peran dan tujuan internal lulus.");
