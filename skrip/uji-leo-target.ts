import assert from "node:assert/strict";
import { angkaTarget, bacaPilihanTarget, forecastKas, peringatanTarget, potensiProyek, proyeksiBulanan, ringkasProyek, susunRiwayat, type BulanRiwayat } from "../src/lib/targetKeuangan";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { TOPIK_LEO, topikUntuk } from "../src/lib/leo";
import { cariTopikLeo, cocokHalaman, langkahUntukHalaman, panduanTepat, tawaranLeo } from "../src/lib/leoCari";
import { DAFTAR_PERAN, hitungHak, punyaHak, type PenggunaSesi } from "../src/lib/hakAkses";
import { menuBagian } from "../src/lib/menu";
import { D } from "../src/lib/uang";
import { ARAH_UANG } from "./leo-arah-uang";
import { ujiAngkaUang, ujiPihakAcak } from "./leo-pihak-acak";
import { jawabLeo } from "../src/lib/leoObrolan";
import { ukur, ukurArah } from "./ukur-leo";
import { topikPeran, ukurObrolan } from "./ukur-obrolan";

assert.equal(bacaPilihanTarget({periode:"KUARTAL",nomor:"4",tahun:"2026"},2026).awal,10);
assert.equal(bacaPilihanTarget({periode:"KUARTAL",nomor:"4",tahun:"2026"},2026).akhir,12);
for(const p of [{tahun:"NaN"},{periode:"BULAN",nomor:"13"},{periode:"TAHUN",nomor:"2"},{dasar:"INJEKSI"},{periode:"KUARTAL",nomor:"1.5"}]) assert.throws(()=>bacaPilihanTarget(p,2026));
assert.equal(angkaTarget("100,25","Laba").toString(),"100.25");
for(const x of ["", "-1", "NaN", "1.000.000", "1e9", "1.234", "Infinity"]) assert.throws(()=>angkaTarget(x,"Laba"));
assert.throws(()=>angkaTarget("100","Margin",true));
// Forecast laba: lintas tahun, sejak transaksi pertama, minimal tiga bulan bertransaksi
const br=(tahun: number,bulan: number,laba: number,transaksi=2): BulanRiwayat=>({tahun,bulan,laba:D(laba),transaksi});
const jan27={tahun:2027,bulan:1};
const nol=proyeksiBulanan([],jan27);
assert.equal(nol.cukup,false);assert.equal(nol.kurang,3);assert.equal(nol.bulan.length,0);
const lintas=proyeksiBulanan(susunRiwayat([br(2026,12,60),br(2026,10,0),br(2026,11,30),br(2027,1,999)],jan27),jan27);
assert.equal(lintas.cukup,true,"Januari memakai Oktober sampai Desember tahun lalu");
assert.equal(lintas.rata.toString(),"30","bulan berjalan tidak ikut");
assert.equal(lintas.bulan[0].nilai.toString(),"30");assert.equal(lintas.bulan[0].bawah.toString(),"-10");assert.equal(lintas.bulan[0].atas.toString(),"70");
assert.deepEqual([lintas.bulan[0].tahun,lintas.bulan[0].bulan,lintas.bulan[5].bulan],[2027,1,6]);
const des26={tahun:2026,bulan:12};
const baru=proyeksiBulanan(susunRiwayat([br(2026,10,90),br(2026,11,30)],des26),des26);
assert.equal(baru.cukup,false,"dua bulan bertransaksi belum cukup");assert.equal(baru.kurang,1);assert.equal(baru.bulan.length,0);
assert.equal(susunRiwayat([br(2026,10,90),br(2026,11,30)],des26).length,2,"bulan sebelum transaksi pertama tidak menjadi nol");
const bolong=susunRiwayat([br(2026,7,10),br(2026,8,20),br(2026,9,60),br(2026,11,30)],des26);
assert.deepEqual(bolong.map(b=>`${b.bulan}:${b.laba}`),["7:10","8:20","9:60","10:0","11:30"],"bulan kosong di tengah tetap nol");
assert.equal(proyeksiBulanan(bolong,des26).rata.toString(),"30");
assert.equal(proyeksiBulanan(susunRiwayat([br(2026,1,10),br(2026,2,20),br(2026,3,60)],des26),des26).cukup,false,"tiga bulan terakhir kosong tidak menjadi perkiraan nol");
assert.equal(proyeksiBulanan([br(2026,9,-20),br(2026,10,-20),br(2026,11,-20)],des26).bulan[0].nilai.toString(),"-20");
const setahun=Array.from({length:12},(_,i)=>br(i<1?2025:2026,i<1?12:i,i<1?400:100));
const musim=proyeksiBulanan(setahun,des26);
assert.equal(musim.musiman,true);assert.equal(musim.bulan[0].nilai.toString(),"150","Desember dibatasi 1,5 kali");
assert.equal(musim.bulan[1].nilai.toString(),"80","Januari 100 dibagi rata-rata 125");

// Forecast kas: utang lewat tempo keluar di minggu pertama, piutang lewat tempo tidak masuk
const h0=new Date("2026-12-23T00:00:00+07:00"), hari=(n: number)=>new Date(h0.getTime()+n*86400000);
const kas=forecastKas(D(1000),h0,[{jatuhTempo:hari(-5),sisa:D(500)},{jatuhTempo:hari(8),sisa:D(70)},{jatuhTempo:null,sisa:D(9)}],[{jatuhTempo:hari(-1),sisa:D(300)},{jatuhTempo:hari(-90),sisa:D(100)},{jatuhTempo:hari(0),sisa:D(50)},{jatuhTempo:hari(60),sisa:D(1)}]);
assert.equal(kas.utangLewatTempo.toString(),"400");assert.equal(kas.saldoSesudahLewatTempo.toString(),"600");
assert.equal(kas.piutangLewatTempo.toString(),"500");
assert.deepEqual(kas.minggu.map(m=>m.saldo.toString()),["550","620","620","620","620","620","620","620"]);

// Proyek tanpa anggaran biaya tidak pernah tampak bermargin 100%
const pr=(pendapatan: number,anggaran: number,ditagih=0,sumber="KONTRAK",biaya=anggaran)=>({pendapatanRencana:D(pendapatan),anggaran:D(anggaran),ditagih:D(ditagih),marginRencana:D(pendapatan-anggaran),marginPerkiraan:D(pendapatan-biaya),sumberPendapatan:sumber});
assert.equal(potensiProyek(pr(1000,0)).laba,null);
assert.equal(potensiProyek(pr(1000,800,500)).laba!.toString(),"100");
assert.equal(potensiProyek(pr(1000,800,0,"PENAWARAN")).laba!.toString(),"60");
assert.equal(potensiProyek(pr(1000,800,500,"KONTRAK",900)).laba!.toString(),"50","biaya di atas anggaran menurunkan potensi");
assert.equal(potensiProyek(pr(1000,800,500,"KONTRAK",1200)).laba!.toString(),"-100","biaya di atas pendapatan membuat potensi minus");
const rk=ringkasProyek([pr(1000,800,500),pr(5000,0),pr(3000,0)]);
assert.equal(rk.potensi.toString(),"100");assert.equal(rk.margin!.toString(),"20");assert.equal(rk.tanpaAnggaran,2);assert.equal(rk.nilaiTanpaAnggaran.toString(),"8000");
assert.equal(ringkasProyek([pr(5000,0)]).margin,null,"margin 100% palsu");
assert.equal(peringatanTarget(D(0),D(0),1,[],D(0),null).length,0,"tanpa target tidak ada peringatan kas");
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
  for(const t of milik) assert.ok(t.id.startsWith("menu:")?menu.some(m=>m.href===t.langkah[0].rute):TOPIK_LEO.find(x=>x.id===t.id)!.hak.every(h=>punyaHak(pengguna,h)),`${peran}: ${t.id}`);
  assert.equal(new Set(milik.map(t=>t.id)).size,milik.length,`${peran}: id ganda`);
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
for(const [q,id] of [["cara tambah vendor","tambah-vendor"],["ganti nomor vendor","ubah-vendor"],["vendor LED siapa","cari-vendor"],["gimana susun acuan rab","susun-acuan"],["ajukan ke owner","ajukan-acuan"],["buat faktur","faktur"],["catat dp klien","dp"],["pelunasan klien","penerimaan"],["bikin penawaran","penawaran"],["pinjam barang","pinjam"],["harga jual rancangan sesudah disetujui","lihat-acuan"],["ubah penawaran jadi pesanan","pesanan"],["lupa sandi","sandi"]]) assert.equal(cariTopikLeo(q,admin)[0]?.id,id,q);
// Admin di produksi kehilangan enam hak lewat Pengaturan Hak Akses. Panduannya harus ikut menyusut.
const cabut=(["anggaran-proyek.buat","anggaran-proyek.hapus","anggaran-proyek.lihat","anggaran-proyek.ubah","bagi-hasil.lihat","katalog-biaya.kelola"] as const).map(hak=>({hak,boleh:false}));
const milikAdmin=(h: Parameters<typeof hitungHak>[1])=>topikUntuk({id:"uji",nama:"Uji",namaPengguna:"uji",email:null,nomorTelepon:null,peran:"ADMIN",hak:hitungHak("ADMIN",h)});
assert.ok(!/anggaran proyek|Terapkan|diterapkan|bagi hasil|katalog biaya/i.test(JSON.stringify(milikAdmin(cabut).filter(t=>!["hapus-vendor","kategori-anggaran"].includes(t.id)))),"Admin tanpa hak anggaran masih diarahkan ke Terapkan ke anggaran");
assert.equal(milikAdmin(cabut).some(t=>t.id==="terapkan-acuan"),false);
assert.equal(topikUntuk({id:"uji",nama:"Uji",namaPengguna:"uji",email:null,nomorTelepon:null,peran:"PEMILIK",hak:hitungHak("PEMILIK",[])}).some(t=>t.id==="terapkan-acuan"),true);
assert.equal(admin.some(t=>t.id==="hapus-vendor"),false,"Admin tidak boleh menghapus pemasok");
const pemilik=topikUntuk({id:"uji",nama:"Uji",namaPengguna:"uji",email:null,nomorTelepon:null,peran:"PEMILIK",hak:hitungHak("PEMILIK",[])});
assert.equal(cariTopikLeo("cara hapus pemasok",pemilik)[0].id,"hapus-vendor");assert.ok(panduanTepat("cara hapus pemasok",pemilik.find(t=>t.id==="hapus-vendor")!));
const adminNyata=milikAdmin(cabut);
for(const q of ["cara hapus pemasok","hapus gudang","hapus proyek","ubah harga vendor","terapkan ke anggaran proyek","margin proyek","cetak surat jalan","xyz qwe faktur"]) {const h=cariTopikLeo(q,adminNyata);assert.ok(!h[0]||!panduanTepat(q,h[0]),`${q}: dijawab ${h[0]?.id} seolah-olah tepat`);}
for(const q of ["cara tambah vendor","vendor LED siapa","ganti nomor vendor","buat faktur","catat dp klien","bikin penawaran","pinjam barang","ubah penawaran jadi pesanan","lupa sandi","gimana susun acuan rab","ajukan ke owner","pelunasan klien","harga jual rancangan sesudah disetujui"]) assert.ok(panduanTepat(q,cariTopikLeo(q,admin)[0]),`${q}: seharusnya dijawab langsung`);
for(const q of ["margin","net","xyzabc","???","siapa presiden"]) {const h=cariTopikLeo(q,admin);assert.deepEqual(h.map(t=>t.id),["cari-dokumen"],`${q}: yang ditawarkan harus pencarian menu`);assert.ok(!panduanTepat(q,h[0]),q);}
for(const [q,id] of [["jika aku ingin cek preview di daerah mana?","pdf"],["print invoice","pdf-faktur"],["ganti perusahaan","ganti-perusahaan"],["hapus faktur penjualan","ubah-faktur"],["batalkan penawaran","hapus-penawaran"],["penwaran baru","penawaran"]]) {const h=cariTopikLeo(q,admin);assert.equal(h[0].id,id,q);assert.ok(panduanTepat(q,h[0]),q);}
// Judul tiap topik dan pertanyaan paling pendek harus langsung dijawab
for(const t of admin) {const h=cariTopikLeo(t.tanya,admin);assert.equal(h[0].id,t.id,t.tanya);assert.ok(panduanTepat(t.tanya,h[0]),t.tanya);}
for(const b of ["buat","bikin","input"]) for(const [q,id] of [["penawaran","penawaran"],["quotation","penawaran"],["invoice","faktur"],["dp klien","dp"],["dp vendor","dp-vendor"],["surat jalan","kirim"],["vendor","tambah-vendor"],["barang","barang"],["event","proyek"],["rab","susun-acuan"],["po","beli"]]) {const h=cariTopikLeo(`${b} ${q}`,admin);assert.equal(h[0].id,id,`${b} ${q}`);assert.ok(panduanTepat(`${b} ${q}`,h[0]),`${b} ${q}`);}
// Cetak tertutup bagi peran tanpa harga walau diberi hak lihat, dan menu tanpa panduan hanya milik yang berhak
const gudang=topikUntuk({id:"uji",nama:"Uji",namaPengguna:"uji",email:null,nomorTelepon:null,peran:"GUDANG",hak:hitungHak("GUDANG",[{hak:"penawaran.lihat",boleh:true},{hak:"faktur.lihat",boleh:true}])});
assert.equal(gudang.some(t=>t.id.startsWith("pdf")),false,"Gudang ditawari cetak");
assert.ok(pemilik.some(t=>t.id==="menu:/pengaturan/grade-event"));
assert.equal(milikAdmin(cabut).some(t=>/grade|target|keuangan|katalog-biaya|sdm/.test(t.id)),false,"menu tertutup muncul di Leo Admin");
// Arah uang: tidak satu pun dijawab dengan arah terbalik, dan yang tidak jelas ditawari kedua arah
for(const peran of ["ADMIN","PEMILIK","SUPERADMIN","KASIR"] as const) {const n=ukurArah(false,peran);assert.ok(n.jumlah>=150);assert.equal(n.salahArah,0,`${peran}: salah arah uang`);if(peran!=="KASIR") assert.equal(n.tawaranKurang,0,`${peran}: arah tidak jelas harus ditawari kedua arah`);}
for(const peran of DAFTAR_PERAN) {const milik=topikUntuk({id:"uji",nama:"Uji",namaPengguna:"uji",email:null,nomorTelepon:null,peran,hak:hitungHak(peran,[])});
  const tinggi=["SUPERADMIN","PEMILIK"].includes(peran), punya=(id: string)=>milik.some(t=>t.id===id);
  assert.equal(punya("gaji"),tinggi,`${peran}: panduan gaji`);assert.equal(punya("gaji-tertutup"),!tinggi);
  assert.equal(punya("tutup-buku-langsung"),tinggi,`${peran}: tutup buku langsung`);assert.ok(!(punya("tutup-buku")&&tinggi));
  assert.ok(!/ atau Admin/.test(milik.find(t=>t.id==="sandi")!.jawab),"Admin tidak bisa membuat tautan kata sandi");}
for(const [q,id] of [["ganti harga penawaran","ubah-dokumen"],["ubah harga di katalog","katalog"],["cara input gaji kru","gaji-tertutup"],["saldo bank sekarang berapa","mutasi"]]) {const h=cariTopikLeo(q,adminNyata);assert.equal(h[0].id,id,q);assert.ok(panduanTepat(q,h[0]),q);}
for(const q of ["kenapa ga bisa input tanggal bulan lalu","siapa yang ngubah data ini kemarin","tambah tugas buat tim","absen crew","kasih akses karyawan baru","kasbon kru"]) assert.ok(!panduanTepat(q,cariTopikLeo(q,adminNyata)[0]),`${q}: dijawab seolah-olah tepat`);
// Pembetulan dokumen: dijawab langsung hanya bila jenis dokumen dan sisinya disebut.
for(const [id,kalimat] of Object.entries({
  "ubah-faktur":"ubah harga di faktur penjualan|invoice klien salah harga|faktur customer salah nominal|hapus faktur penjualan|klien minta invoice diubah",
  "ubah-pesanan":"ubah harga pesanan penjualan|batalin pesanan klien|sales order salah harga|edit so",
  "ubah-po":"harga pesanan pembelian salah|pesanan pembelian salah harga|salah harga di PO|po salah harga|harga po salah|ubah po|hapus po|revisi purchase order|pesanan ke vendor salah harga",
  "ubah-faktur-beli":"faktur vendor salah harga|invoice supplier salah|faktur pembelian salah harga|hapus faktur pembelian|tagihan vendor salah nominal",
  "ubah-dokumen":"penawaran salah harga|revisi quotation","hapus-penawaran":"hapus penawaran","hapus-dp":"salah catat dp klien|hapus uang muka pelanggan",
  "hapus-penerimaan":"salah input pembayaran klien|hapus pelunasan customer","hapus-bayar-vendor":"salah input pembayaran vendor|hapus pembayaran supplier","hapus-surat-jalan":"hapus surat jalan",
  "hapus-terima-barang":"hapus penerimaan barang","hapus-kas-keluar":"salah input kas keluar","pesanan":"bikin sales order|buat pesanan penjualan|buat so","kru-event":"masukin kru ke event|tambah crew ke acara",
})) for(const q of kalimat.split("|")) {const h=cariTopikLeo(q,adminNyata);assert.equal(h[0].id,id,q);assert.ok(panduanTepat(q,h[0]),`${q}: seharusnya dijawab`);}
for(const [q,pilihan] of [["ubah harga di faktur","ubah-faktur,ubah-faktur-beli"],["salah harga di invoice","ubah-faktur,ubah-faktur-beli"],["hapus faktur","ubah-faktur,ubah-faktur-beli"],["ubah harga pesanan","ubah-pesanan,ubah-po"],["pesanan salah","ubah-pesanan,ubah-po"],["siapa aja yang belum bayar","piutang,hutang,penerimaan,bayar-vendor"],["batal dp klien","refund-dp,hapus-dp,hapus-penerimaan"],["salah transfer ke vendor","hapus-bayar-vendor,kas-masuk"],["klien bayar dobel","hapus-penerimaan,refund-dp"],["terima dp dari vendor","kas-masuk,retur-beli"],["tenant bayar sewa booth","penerimaan,kas-masuk,bayar-vendor,kas"],["fotografer minta dp","dp-vendor,kas,dp,kas-masuk"],["sisa bayar venue","bayar-vendor,kas,penerimaan,kas-masuk"],["bayar dp percetakan","dp-vendor,kas,dp,kas-masuk"],["sponsor minta dp dikembalikan","refund-dp,kas,kas-masuk"],["minta dp ke sponsor","dp,kas-masuk"],["kasih dp artis","dp-vendor,kas"],["termin terakhir tenda belum kita bayar","dp-vendor,kas"],["pelunasan sewa lampu","bayar-vendor,kas,penerimaan,kas-masuk"],["kasbon dibalikin karyawan","kas-masuk,kas"],["terima uang dari sponsor","penerimaan,kas-masuk"],["sponsor transfer uang","penerimaan,kas-masuk,bayar-vendor,kas"]]) {const h=cariTopikLeo(q,adminNyata);assert.equal(h.map(t=>t.id).join(),pilihan,q);assert.ok(!panduanTepat(q,h[0]),`${q}: harus berupa pilihan`);assert.ok(tawaranLeo(q,adminNyata),`${q}: pembuka pilihan`);}
for(const q of ["klien minta dp dikembalikan","klien minta refund"]) {const h=cariTopikLeo(q,adminNyata);assert.ok(h[0].id==="refund-dp"&&panduanTepat(q,h[0]),q);}
for(const id of ["dp","penerimaan","bayar-vendor","dp-vendor","refund-dp"]) assert.match(adminNyata.find(t=>t.id===id)!.tanya,/^Uang (masuk dari pelanggan|keluar ke (vendor|pelanggan)): /);
// tombol pilihan tidak membungkus baris, jadi judulnya harus muat di layar 390 px
for(const t of topikUntuk({id:"uji",nama:"Uji",namaPengguna:"uji",email:null,nomorTelepon:null,peran:"SUPERADMIN",hak:hitungHak("SUPERADMIN",[])})) assert.ok(t.tanya.length<=45,`judul terlalu panjang: ${t.tanya}`);
// "pesanan pembelian" dan "faktur vendor" tidak pernah dijawab atau ditawari dokumen penjualan
for(const benda of ["pesanan pembelian","po","purchase order","faktur pembelian","faktur vendor","invoice supplier","pembayaran vendor","retur pembelian"]) for(const pola of ["X","buat X","cek X","X salah","hapus X","ubah harga X","X dimana","lihat X","X belum disetujui"]) for(const t of cariTopikLeo(pola.replace("X",benda),adminNyata)) assert.ok(!t.langkah[0].rute.startsWith("/penjualan"),`${pola.replace("X",benda)} => ${t.id}`);
for(const milik of [adminNyata,topikUntuk({id:"uji",nama:"Uji",namaPengguna:"uji",email:null,nomorTelepon:null,peran:"PEMILIK",hak:hitungHak("PEMILIK",[])})]) {const n=ujiPihakAcak(milik);assert.ok(n.jumlah>4000);assert.deepEqual({...n,jumlah:0},{jumlah:0,dijawab:0,arahTerbalik:0,kosong:0,satuSisi:0});}
// Obrolan umum: maksudnya benar, jawabannya pendek, tidak bertanya balik, dan tombolnya hanya topik yang dimiliki perannya.
for(const b of ["setel","kedua","ketiga"] as const) {const n=ukurObrolan(b,true);assert.equal(n.benar,n.jumlah,`obrolan ${b}`);}
for(const peran of DAFTAR_PERAN) {const milik=topikPeran(peran), punya=new Set(milik.map(t=>t.id));
  for(const terakhir of [null,...milik]) for(const q of terakhir?["ga ngerti","lanjut","ulangi","oke"]:["kamu bisa apa saja","ini apa","kamu siapa","halo","makasih","maaf","oke","ga ngerti","ulangi","lanjut","error terus","ga bisa login","lemot","ngaco","mau ngomong sama admin","admin baru","omzet bulan ini berapa","stok LED sisa berapa","cuaca besok","apa itu","blablabla xyz"]) for(const langkah of terakhir?[0,terakhir.langkah.length-1]:[0]) {
    const j=jawabLeo(q,milik,{topikTerakhir:terakhir?.id,langkah});
    assert.ok(j.teks&&j.saran.every(x=>punya.has(x))&&(!j.topikId||punya.has(j.topikId)),`${peran}: ${q}`);
    if(q==="ulangi"&&terakhir) assert.equal(j.teks,terakhir.jawab);else assert.ok(j.teks.split(/\s+/).length<=60&&!j.teks.includes("?"),`${peran}: ${q}: ${j.teks}`);
    if(!terakhir) assert.ok(j.maksud==="alur"||(j.teks.match(/[.:](\s|$)/g)??[]).length<=3,`${q}: ${j.teks}`);
    if(terakhir&&(q==="ga ngerti"||q==="ulangi")) assert.equal(j.topikId,terakhir.id);}}
// Aturan uang dan pembetulan tidak berubah saat lewat pintu jawabLeo
for(const {tanya} of ARAH_UANG) {const h=cariTopikLeo(tanya,adminNyata), j=jawabLeo(tanya,adminNyata);if(panduanTepat(tanya,h[0])) assert.equal(j.maksud==="data"?h[0].id:j.topikId,h[0].id,tanya);else assert.deepEqual([j.topikId,j.saran],[undefined,h.map(t=>t.id)],tanya);}
// Kalimat uang yang ditambah "berapa", "total", atau "sisa" tetap mengikuti aturan uang
for(const peran of ["ADMIN","KASIR"] as const) {const n=ujiAngkaUang(topikPeran(peran),true);assert.ok(n.jumlah>15000);assert.deepEqual({...n,jumlah:0},{jumlah:0,hilang:0,sisiLain:0,terlaluYakin:0,bukanUang:0},peran);}
for(const [q,harap] of Object.entries({"vendor belum dibayar berapa":"hutang,bayar-vendor","faktur vendor belum lunas berapa":"hutang,bayar-vendor","berapa tagihan vendor yang belum dibayar":"hutang,bayar-vendor,faktur-beli","berapa sisa tagihan vendor":"hutang,faktur-beli","total bayar vendor bulan ini":"bayar-vendor,hutang,dp-vendor","sisa bayar vendor berapa":"hutang,bayar-vendor,dp-vendor","berapa dp klien":"dp,piutang","berapa refund klien":"refund-dp","sisa bayar klien berapa":"piutang,penerimaan,refund-dp","salah nominal faktur berapa":"ubah-faktur,ubah-faktur-beli","transaksi salah":"ubah-faktur,ubah-faktur-beli,hapus-dokumen"})) assert.equal(jawabLeo(q,adminNyata).saran.join(","),harap,q);
for(const [q,maksud] of Object.entries({"rusak":"panduan","aplikasinya rusak":"keluhan-galat","login pegawai baru":"akun-baru","sewa film":"belum","bola lampu":"belum","skor bola":"luar","siapa yang bikin kamu":"siapa","siapa yang buat faktur":"panduan","datanya aman ga":"keamanan"})) assert.equal(jawabLeo(q,adminNyata).maksud,maksud,q);
assert.equal(jawabLeo("siapa yang bikin kamu",adminNyata).teks,"Aku dibuat untuk tim D'Production.");
for(const [q,peran] of [["berapa laba","SOSMED"],["target tahun ini berapa","ADMIN"]] as const) assert.match(jawabLeo(q,topikPeran(peran)).teks,/tidak terbuka untuk peranmu/);
// Kalimat dari audit Leo AI yang jawabannya berasal dari aturan ini
for(const [q,peran,harap] of [["klien nolak penawaran, harganya mau kuturunin","ADMIN","ubah-dokumen"],["penawaran udah dikirim tapi harganya mau diturunin, gimana","ADMIN","ubah-dokumen"],["harga faktur mau dikurangin","ADMIN","ubah-faktur,ubah-faktur-beli"],["aku mau tau tenda paling sering disewa dari siapa","ADMIN","cari-vendor"],["PT A bayarin tagihan PT B, nyatetnya gimana","ADMIN","antar-perusahaan,penerimaan,bayar-vendor"],["barang yang dateng kurang dari pesenan, isinya gimana","ADMIN","terima-barang"],["barang dari vendor udah nyampe","GUDANG","terima-barang"],["dp klien kelebihan catat","ADMIN","hapus-dp"],["aku talangin dulu gaji crew pake duitku","PEMILIK","gaji,kas-masuk,kas"],["talangin gaji pake duitku","PEMILIK","gaji,kas-masuk,kas"],["nombokin parkir pake duit pribadi, minta ganti","KASIR","kas,kas-masuk"],["beli galon","KASIR","kas,beli"],["mau liat siapa yang ngubah harga kemarin","ADMIN","log"],["owner ambil uang buat pribadi","PEMILIK","prive"]] as const) {const j=jawabLeo(q,topikPeran(peran));assert.equal(j.topikId??j.saran.join(","),harap,q);}
// Kalimat dari audit ulang: orang yang memberi uang, benda tahan lama, meminjam antar-perusahaan, dan membaca laporan
for(const [q,peran,harap] of [["pemilik ngasih uang buat nambah kas","KASIR","kas-masuk,kas"],["mobil operasional baru dicatat di mana","ADMIN","aset"],["kantor pusat minjem duit ke cabang perusahaan lain, catetnya","ADMIN","antar-perusahaan,kas-masuk,kas"],["bos transfer uang ke vendor","PEMILIK","bayar-vendor,dp-vendor"],["owner ambil uang buat pribadi","PEMILIK","prive"],["beli laptop kantor masuk aset","ADMIN","aset"]] as const) {const j=jawabLeo(q,topikPeran(peran));assert.equal(j.topikId??j.saran.join(),harap,q);}
for(const q of ["mau bandingin uang masuk sama biaya satu event","apa bedanya uang muka sama penerimaan"]) assert.equal(jawabLeo(q,adminNyata).maksud,"belum",q);
for(const q of ["salah masukin rekening pas catat pembayaran klien"]) assert.ok(jawabLeo(q,adminNyata).saran.concat(jawabLeo(q,adminNyata).topikId??[]).includes("hapus-penerimaan"),q);
assert.equal(jawabLeo("uang muka klien kelebihan catat",topikPeran("KASIR")).maksud,"tertutup");
// Batas mutu pencarian dari kumpulan pertanyaan Admin: salah topik lebih buruk daripada mengaku
for(const [bagian,benar,salah] of [["setel",0.96,0],["akhir",0.91,0],["kedua",0.86,0]] as const) {const n=ukur(bagian);assert.ok(n.benar/n.jumlah>=benar&&n.salah<=salah,`${bagian}: ${JSON.stringify(n)}`);assert.equal(n.tidakDijawab,n.tapiDitawari,`${bagian}: topik yang benar harus ikut ditawarkan`);}
console.log("Leo dan target: validasi periode, uang, forecast rugi/nol, ambang peringatan, 10 peran dan tujuan internal lulus.");
