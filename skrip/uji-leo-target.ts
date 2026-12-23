import assert from "node:assert/strict";
import { angkaTarget, bacaPilihanTarget, peringatanTarget, proyeksiBulanan } from "../src/lib/targetKeuangan";
import { cariTopikLeo, TOPIK_LEO } from "../src/lib/leo";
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
  for(const q of ["", "laba", "pinjam", "faktur", "target"]) for(const t of cariTopikLeo(q,pengguna)) assert.ok(!t.hak || punyaHak(pengguna,t.hak));
  for(const t of TOPIK_LEO) for(const l of t.langkah) assert.ok(l.rute.startsWith("/")&&!l.rute.startsWith("//"));
}
console.log("Leo dan target: validasi periode, uang, forecast rugi/nol, ambang peringatan, 10 peran dan tujuan internal lulus.");
