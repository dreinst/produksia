"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { cariTopikLeo, cocokHalaman, langkahUntukHalaman, type TopikLeo } from "@/lib/leoCari";
import { jawabLeo } from "@/lib/leoObrolan";

type Tabel = { kepala: string[]; baris: string[][] };
type Sumber = { label: string; href: string };
/** Pertanyaan siap tekan dari server, misalnya periode yang mungkin dimaksud. */
/** `isian` dibuat dan diperiksa server; di sini hanya disimpan dan dikirim kembali. */
type Pilihan = { label: string; isian: object };
type Pesan = { dari: "kamu" | "leo"; teks: string; topikId?: string; saran?: string[]; tabel?: Tabel; sumber?: Sumber[]; pilihan?: Pilihan[] };
type Riwayat = { pesan: Pesan[]; buka: boolean; mini: boolean; topikId: string | null; langkah: number; pandu: boolean };
const AWAL: Riwayat = {pesan:[],buka:false,mini:false,topikId:null,langkah:0,pandu:false};
function bacaRiwayat(d: unknown): Riwayat | null {
  const x=d as Partial<Riwayat> | null;
  if(!x || !Array.isArray(x.pesan) || !x.pesan.every(p=>p && ["kamu","leo"].includes(p.dari) && typeof p.teks==="string" && (p.saran===undefined || Array.isArray(p.saran))) || !Number.isInteger(x.langkah) || Number(x.langkah)<0) return null;
  return {...AWAL,...x,pesan:x.pesan.slice(-30).map(p=>({...p,tabel:tabelSah(p.tabel),sumber:sumberSah(p.sumber),pilihan:pilihanSah(p.pilihan)}))};
}
/** Tabel dan tautan dari server atau dari penyimpanan tab: bentuk yang tidak dikenal dibuang, tautan hanya ke dalam aplikasi. */
function tabelSah(x: unknown): Tabel | undefined {
  const t=x as Partial<Tabel> | null | undefined, teks=(b: unknown)=>Array.isArray(b) && b.length>0 && b.every(k=>typeof k==="string");
  return t && teks(t.kepala) && Array.isArray(t.baris) && t.baris.every(teks) ? {kepala:t.kepala!,baris:t.baris.slice(0,12)} : undefined;
}
function sumberSah(x: unknown): Sumber[] | undefined {
  const xs=Array.isArray(x) ? (x as Partial<Sumber>[]).filter((k): k is Sumber=>typeof k?.label==="string" && typeof k.href==="string" && /^\/(?![/\\])/.test(k.href)).slice(0,2) : [];
  return xs.length ? xs : undefined;
}
function pilihanSah(x: unknown): Pilihan[] | undefined {
  const xs=Array.isArray(x) ? (x as Partial<Pilihan>[]).filter((k): k is Pilihan=>typeof k?.label==="string" && k.label.length<=400 && typeof k.isian==="object" && k.isian!==null && JSON.stringify(k.isian).length<=2_000).slice(0,3) : [];
  return xs.length ? xs : undefined;
}
/** Lipatan (details) tertutup yang menyembunyikan elemen ini. Judul lipatannya sendiri tetap tampil. */
function lipatanPenutup(e: HTMLElement): HTMLElement | null {
  const mulai=e.closest("summary")?.parentElement?.parentElement ?? e;
  return mulai.closest<HTMLElement>("details:not([open])");
}
/** Bagian yang benar-benar tampil, menurut urutan pilihan di penanda. Lipatan yang menutupinya dibuka lebih dulu. */
function cariBagian(penanda: string): HTMLElement[] {
  for(const pilihan of penanda.split(", ")){
    const semua=[...document.querySelectorAll<HTMLElement>(pilihan)];
    const tampil=()=>semua.filter(e=>!lipatanPenutup(e) && e.getClientRects().length>0);
    if(semua[0] && !tampil().length) for(let d=lipatanPenutup(semua[0]);d;d=lipatanPenutup(semua[0])) d.setAttribute("open","");
    if(tampil().length) return tampil();
  }
  return [];
}
/** Gulir ke bagian yang disorot, lalu geser lagi bila masih tertutup panel Leo. */
function gulirKe(e: HTMLElement, panel: HTMLElement | null) {
  e.scrollIntoView({behavior:"instant",block:e.offsetHeight>window.innerHeight*0.4?"start":"center"});
  const k=e.getBoundingClientRect(), l=panel?.getBoundingClientRect();
  if(l && k.right>l.left && k.left<l.right && k.bottom>l.top && k.top<l.bottom) e.scrollIntoView({behavior:"instant",block:"start"});
}
/** `topik` sudah disaring menurut hak di server (topikUntuk). */
/** Maskot Leo. Hiasan saja, namanya sudah tertulis di sebelahnya. */
function MaskotLeo({ukuran}: {ukuran: number}) {
  // eslint-disable-next-line @next/next/no-img-element -- SVG kecil, tidak perlu dioptimalkan
  return <img src="/logo/leo.svg" alt="" width={ukuran} height={ukuran} className="shrink-0"/>;
}

/** `ai`: pertanyaan dijawab lewat /api/leo. Tanpa itu, dan bila rute itu gagal, dijawab dari panduan di browser. */
export default function Leo({topik, penggunaId, kunciSesi, ai=false, pembuka}: {topik: TopikLeo[]; penggunaId: string; kunciSesi: string; ai?: boolean; pembuka?: string}) {
  const router=useRouter(), path=usePathname();
  const [s,setS]=useState<Riwayat>(AWAL), [teks,setTeks]=useState("");
  const [siap,setSiap]=useState(false), [menunggu,setMenunggu]=useState(false);
  const [arahan,setArahan]=useState(0), [belumTampil,setBelumTampil]=useState(false);
  const kanal=useRef<BroadcastChannel|null>(null), terkini=useRef(s), siarkan=useRef(false);
  /** Menambah percakapan. Hanya percakapan yang dibagi ke tab lain; panel dan langkah milik tab masing-masing. */
  function ubahPesan(fn: (v:Riwayat)=>Riwayat) { siarkan.current=true; setS(fn); }
  const topikAwal=useRef(topik), aiAwal=useRef(ai);
  const input=useRef<HTMLInputElement>(null), tombol=useRef<HTMLButtonElement>(null), kotak=useRef<HTMLElement>(null);
  const kunci=`produksia-leo:${penggunaId}:${kunciSesi}`;
  useEffect(()=>{
    let awal=AWAL;
    try {
      // Riwayat pengguna atau sesi lain yang tertinggal di browser ini dibuang.
      for(const k of Object.keys(sessionStorage)) if(k.startsWith("produksia-leo:") && k!==kunci) sessionStorage.removeItem(k);
      awal=bacaRiwayat(JSON.parse(sessionStorage.getItem(kunci)??"null"))??AWAL;
    } catch { /* Penyimpanan browser bisa dinonaktifkan; panduan tetap berfungsi. */ }
    // Memulihkan state browser sesudah hidrasi, bukan membaca storage pada render server.
    // Halaman dimuat ulang sebelum jawabannya datang: pertanyaan terakhir dijawab dari panduan, tidak dibiarkan kosong.
    const akhir=awal.pesan.at(-1);
    if(akhir?.dari==="kamu"){const j=jawabLeo(akhir.teks,topikAwal.current,{ai:aiAwal.current});awal={...awal,pesan:[...awal.pesan,{dari:"leo",teks:j.teks,topikId:j.topikId,saran:j.saran.length?j.saran:undefined}]};}
    setS(awal); setSiap(true);
  },[kunci]);
  useEffect(()=>{
    terkini.current=s;
    if(siap) try {sessionStorage.setItem(kunci,JSON.stringify(s));} catch {}
    if(siap && siarkan.current){kanal.current?.postMessage({jenis:"pesan",data:s.pesan});siarkan.current=false;}
  },[kunci,s,siap]);
  useEffect(()=>{
    if(!siap || typeof BroadcastChannel==="undefined")return;
    const bc=new BroadcastChannel(kunci);kanal.current=bc;
    bc.onmessage=e=>{
      if(e.data?.jenis==="minta")if(terkini.current.pesan.length)bc.postMessage({jenis:"pesan",data:terkini.current.pesan});
      if(e.data?.jenis==="pesan"){const data=bacaRiwayat({pesan:e.data.data,langkah:0});if(data)setS(v=>({...v,pesan:data.pesan}));}
      if(e.data?.jenis==="hapus"){setS(AWAL);try{sessionStorage.removeItem(kunci);}catch{}}
    };
    const hapus=()=>{bc.postMessage({jenis:"hapus"});try{sessionStorage.removeItem(kunci);}catch{}};
    window.addEventListener("produksia-keluar",hapus);bc.postMessage({jenis:"minta"});
    return ()=>{window.removeEventListener("produksia-keluar",hapus);bc.close();kanal.current=null;};
  },[kunci,siap]);
  const aktif=topik.find(t=>t.id===s.topikId);
  const langkah=aktif?.langkah[Math.min(s.langkah,aktif.langkah.length-1)];
  const diHalaman=!!langkah && cocokHalaman(langkah,path);
  // Pengguna pindah halaman sendiri (menekan tombol yang disorot, atau formulirnya tersimpan): langkahnya menyusul.
  const pathLama=useRef(path);
  useEffect(()=>{
    if(pathLama.current===path) return;
    pathLama.current=path;
    if(!s.pandu || !aktif) return;
    const n=langkahUntukHalaman(aktif.langkah,s.langkah,path);
    // Menyamakan langkah dengan alamat browser, yaitu keadaan di luar React.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if(n!==s.langkah) setS(v=>({...v,langkah:n}));
  },[path,s.pandu,s.langkah,aktif]);
  useEffect(()=>{
    if(!s.pandu || !s.buka || !langkah?.penanda || !diHalaman) return;
    let disorot: HTMLElement[]=[];
    const sorot=()=>{
      const calon=cariBagian(langkah.penanda!).slice(0,langkah.semua?undefined:1);
      if(calon.length) setBelumTampil(false);
      if(calon.length===disorot.length && calon.every((e,i)=>e===disorot[i])) return;
      disorot.forEach(e=>e.removeAttribute("data-leo-sorot"));
      const pertama=calon[0]!==disorot[0]; disorot=calon;
      calon.forEach(e=>e.setAttribute("data-leo-sorot","true"));
      if(calon[0] && pertama) gulirKe(calon[0],kotak.current);
    };
    sorot(); const observer=new MutationObserver(sorot); observer.observe(document.body,{childList:true,subtree:true});
    const tunggu=setTimeout(()=>setBelumTampil(!disorot.length),2500);
    return ()=>{clearTimeout(tunggu);observer.disconnect();disorot.forEach(e=>e.removeAttribute("data-leo-sorot"));setBelumTampil(false);};
  },[s.pandu,s.buka,langkah,diHalaman,arahan]);
  // Tombol di pojok kanan bawah naik ke atas bilah simpan selama bilah itu ada di dasar layar, supaya Simpan dan totalnya terbaca.
  useEffect(()=>{
    if(!siap || s.buka) return;
    const akar=document.documentElement; let bingkai=0;
    const ukur=()=>{
      bingkai=0;
      const dasar=Math.max(0,...[...document.querySelectorAll<HTMLElement>(".bilah-simpan")].map(e=>{
        const k=e.getBoundingClientRect();
        return k.height && k.top<innerHeight && k.bottom>innerHeight-72 ? innerHeight-k.top : 0;
      }));
      akar.style.setProperty("--leo-tombol",`${Math.round(dasar)}px`);
    };
    const jadwal=()=>{if(!bingkai)bingkai=requestAnimationFrame(ukur);};
    ukur();
    const ukuran=new ResizeObserver(jadwal);ukuran.observe(document.body);
    const isi=new MutationObserver(jadwal);isi.observe(document.body,{childList:true,subtree:true});
    window.addEventListener("scroll",jadwal,{passive:true});window.addEventListener("resize",jadwal);
    return ()=>{cancelAnimationFrame(bingkai);ukuran.disconnect();isi.disconnect();window.removeEventListener("scroll",jadwal);window.removeEventListener("resize",jadwal);akar.style.removeProperty("--leo-tombol");};
  },[siap,s.buka]);
  // Panel duduk di atas bilah simpan yang menempel di bawah layar, dan halaman diberi ruang gulir setinggi keduanya.
  useEffect(()=>{
    const panel=kotak.current, akar=document.documentElement;
    if(!s.buka || !panel) return;
    const ukur=()=>{
      const bilah=Math.max(0,...[...document.querySelectorAll<HTMLElement>(".bilah-simpan")].map(e=>e.offsetHeight));
      akar.style.setProperty("--leo-dasar",`${bilah}px`);
      akar.style.setProperty("--leo-tinggi",`${panel.offsetHeight}px`);
    };
    const ukuran=new ResizeObserver(ukur), pantau=()=>{document.querySelectorAll(".bilah-simpan").forEach(e=>ukuran.observe(e));ukur();};
    ukuran.observe(panel);pantau();
    const isi=new MutationObserver(pantau);isi.observe(document.body,{childList:true,subtree:true});
    return ()=>{ukuran.disconnect();isi.disconnect();akar.style.removeProperty("--leo-dasar");akar.style.removeProperty("--leo-tinggi");};
  },[s.buka]);
  const obrolan=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    // Tampilkan mulai dari pertanyaan terakhir, supaya jawaban terbaiknya langsung terbaca.
    const isi=obrolan.current, tanya=isi?.querySelectorAll<HTMLElement>("[data-dari='kamu']");
    if(isi && tanya?.length) isi.scrollTop+=tanya[tanya.length-1].getBoundingClientRect().top-isi.getBoundingClientRect().top-12;
  },[s.pesan,s.buka,s.mini]);
  useEffect(()=>{if(s.buka&&!s.mini) input.current?.focus();},[s.buka,s.mini]);
  function tutup(){flushSync(()=>setS(v=>({...v,buka:false})));tombol.current?.focus();} // tombolnya baru bisa difokuskan sesudah tampil lagi
  function pilih(id: string){
    const t=topik.find(t=>t.id===id);if(!t)return;
    ubahPesan(v=>({...v,topikId:id,langkah:0,pandu:false,pesan:[...v.pesan,{dari:"kamu",teks:t.tanya},{dari:"leo",teks:t.jawab,topikId:id}].slice(-30) as Pesan[]}));
  }
  type Jawaban = { teks: string; topikId?: string; langkah?: number; saran: string[]; tabel?: Tabel; sumber?: Sumber[]; pilihan?: Pilihan[] };
  /** Menaruh jawaban tepat di bawah pertanyaannya. Bila percakapannya sudah dihapus, jawabannya dibuang. */
  function taruhJawaban(q: string, j: Jawaban, bukaLangkah: boolean){
    ubahPesan(v=>{
      const i=v.pesan.findLastIndex(p=>p.dari==="kamu" && p.teks===q);
      if(i<0) return v;
      const pesan=[...v.pesan.slice(0,i+1),{dari:"leo" as const,teks:j.teks,topikId:j.topikId,saran:j.saran.length?j.saran:undefined,tabel:j.tabel,sumber:j.sumber,pilihan:j.pilihan},...v.pesan.slice(i+1)].slice(-30);
      // Pengguna yang sudah memilih topik lain sambil menunggu tidak dipindahkan.
      if(i<v.pesan.length-1) return {...v,pesan};
      const sama=!bukaLangkah && (!j.topikId || j.topikId===v.topikId);
      return {...v,pesan,...(sama?{}:{topikId:bukaLangkah?j.topikId??null:null,langkah:bukaLangkah&&j.langkah!==undefined?j.langkah:j.topikId?0:v.langkah,pandu:false})};
    });
  }
  async function kirim(isi=teks,isian?: object){
    const q=isi.trim().slice(0,ai?500:300);if(!q || menunggu)return;
    // "lanjut" dan "ga ngerti" merujuk ke panduan terakhir di percakapan, walau panelnya sudah tertutup.
    const topikTerakhir=[...s.pesan].reverse().find(p=>p.topikId)?.topikId;
    const opsi={topikTerakhir,langkah:!s.topikId||topikTerakhir===s.topikId?s.langkah:0};
    const jawabanAkhir=s.pesan.at(-1), sesudahSandi=jawabanAkhir?.dari==="leo" && (jawabanAkhir.topikId==="sandi" || !!jawabanAkhir.saran?.includes("sandi"));
    if(isi===teks) setTeks("");
    ubahPesan(v=>({...v,pesan:[...v.pesan,{dari:"kamu" as const,teks:q}].slice(-30)}));
    if(!ai) return taruhJawaban(q,jawabLeo(q,topik,opsi),true);
    setMenunggu(true);
    let j: Jawaban | null=null;
    try {
      // sedikit lebih lama dari batas server, supaya jawaban cadangan server tetap sempat sampai
      const r=await fetch("/api/leo",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({tanya:q,path,sesudahSandi,isian,...opsi}),signal:AbortSignal.timeout(28_000)});
      const d=await r.json() as Partial<Jawaban> & {ok?: boolean};
      if(r.ok && d.ok && typeof d.teks==="string" && Array.isArray(d.saran)) j={teks:d.teks,topikId:d.topikId,langkah:d.langkah,saran:d.saran,tabel:tabelSah(d.tabel),sumber:sumberSah(d.sumber),pilihan:pilihanSah(d.pilihan)};
    } catch { /* Jaringan putus atau terlalu lama: dijawab dari panduan di bawah. */ }
    taruhJawaban(q,j??(isian?{teks:"Angkanya belum bisa dibaca. Coba tekan lagi sebentar lagi.",saran:[]}:jawabLeo(q,topik,{...opsi,ai})),!!j?.langkah);
    setMenunggu(false);
  }
  function arah(n: number){
    if(!aktif)return;
    const i=Math.max(0,Math.min(n,aktif.langkah.length-1)), tuju=aktif.langkah[i];
    setArahan(v=>v+1);
    setS(v=>({...v,langkah:i,pandu:true,mini:true}));
    if(cocokHalaman(tuju,path)) return;
    // Langkah di halaman dokumen: dokumennya dipilih pengguna sendiri, jadi antar ke daftarnya saja.
    if(path!==tuju.rute) router.push(tuju.rute,{scroll:false});
  }
  return <>
    {siap && <button ref={tombol} type="button" data-leo-tombol className={`tombol tombol-utama fixed right-4 z-[25] !h-12 !rounded-full !pl-2 !pr-5 shadow-xl print:hidden ${s.buka?"!hidden":""}`} aria-expanded={s.buka} onClick={()=>setS(v=>({...v,buka:true}))}><MaskotLeo ukuran={34}/>Tanya Leo</button>}
    {s.buka && <section ref={kotak} data-leo-panel aria-label="Panduan Leo" className="fixed right-4 z-[25] flex w-96 max-w-[calc(100vw-2rem)] flex-col rounded-2xl border border-orange-200 bg-white shadow-xl print:hidden" onKeyDown={e=>{if(e.key==="Escape")tutup();}}>
      <div className="flex items-center gap-2 p-4 border-b"><MaskotLeo ukuran={36}/><b className="flex-1">Leo · Panduan Produksia</b><button className="tombol tombol-kecil" aria-label={s.mini?"Buka panel Leo":"Ciutkan Leo"} onClick={()=>setS(v=>({...v,mini:!v.mini}))}>{s.mini?"Buka":"Ciutkan"}</button><button aria-label="Tutup Leo" className="tombol tombol-kecil" onClick={tutup}>×</button></div>
      {!s.mini && <div ref={obrolan} className="min-h-0 flex-1 p-4 space-y-3 max-h-[48dvh] overflow-y-auto">
        <p className="text-sm text-slate-500">{pembuka??(ai?"Aku memakai AI Kimi untuk menjawab cara memakai Produksia. Pertanyaanmu dikirim ke sana, jadi jangan menulis data rahasia. Aku tidak melihat data transaksi.":"Aku membantu cara memakai Produksia dari panduan, tanpa AI. Aku tidak melihat data transaksi.")}</p>
        <div role="log" aria-live="polite" className="space-y-3">{s.pesan.map((p,i)=><div key={i} data-dari={p.dari} className={`rounded-xl p-3 text-sm ${p.dari==="kamu"?"bg-orange-50":"bg-slate-50"}`}><b>{p.dari==="kamu"?"Kamu":"Leo"}</b><p className="whitespace-pre-line break-words">{p.teks}</p>
          {p.tabel && <table className="mt-2 w-full text-left"><thead><tr>{p.tabel.kepala.map((k,n)=><th key={n} scope="col" className={`border-b border-slate-300 py-1 font-semibold ${n?"pl-3 text-right":""}`}>{k}</th>)}</tr></thead><tbody>{p.tabel.baris.map((b,m)=><tr key={m}>{b.map((k,n)=><td key={n} className={`border-b border-slate-200 py-1 align-top ${n?"pl-3 text-right tabular-nums whitespace-nowrap":"[overflow-wrap:anywhere]"}`}>{k}</td>)}</tr>)}</tbody></table>}
          {p.pilihan && <div className="mt-2 flex flex-col gap-2" data-leo-pilihan>{p.pilihan.map(k=><button key={k.label} type="button" className="tombol tombol-garis tombol-kecil !h-auto !justify-start !whitespace-normal !py-2 !text-left" disabled={menunggu} onClick={()=>void kirim(k.label,k.isian)}>{k.label}</button>)}</div>}
          {p.sumber && <p className="mt-2 flex flex-wrap gap-x-3">{p.sumber.map(k=><Link key={k.href} href={k.href} className="tombol-tautan" onClick={()=>setS(v=>({...v,mini:true}))}>Buka {k.label}</Link>)}</p>}
          {p.topikId && topik.some(t=>t.id===p.topikId) && <button className="tombol-tautan mt-2" onClick={()=>setS(v=>({...v,topikId:p.topikId!,langkah:0,pandu:false}))}>Lihat langkah</button>}{p.saran && <div className="mt-2 flex flex-wrap gap-2">{p.saran.flatMap(id=>topik.filter(t=>t.id===id)).map(t=><button key={t.id} className="tombol tombol-garis tombol-kecil" onClick={()=>pilih(t.id)}>{t.tanya}</button>)}</div>}</div>)}{menunggu && <p role="status" data-leo-mengetik className="px-3 text-sm text-slate-500 motion-safe:animate-pulse">Leo sedang mengetik…</p>}</div>
        {!s.pesan.length && <div className="flex flex-wrap gap-2">{cariTopikLeo("",topik).map(t=><button key={t.id} className="tombol tombol-garis tombol-kecil" onClick={()=>pilih(t.id)}>{t.tanya}</button>)}</div>}
      </div>}
      {aktif && langkah && <div className="p-4 bg-orange-50 text-sm space-y-2"><p className="font-semibold">Langkah {s.langkah+1} dari {aktif.langkah.length}</p><p>{langkah.teks}</p>{s.pandu && !diHalaman && langkah.pola && <p role="status" className="text-xs text-slate-600">Bagian ini ada di halaman dokumennya. Pilih dulu dari daftar, nanti panduannya menyusul.</p>}{s.pandu && diHalaman && belumTampil && <p role="status" className="text-xs text-slate-600">Bagian ini belum tampil di halaman. Bisa jadi belum ada dokumen yang siap untuk langkah ini.</p>}<div className="flex flex-wrap gap-2"><button className="tombol tombol-kecil tombol-utama" onClick={()=>arah(s.langkah)}>Arahkan saya</button>{s.langkah>0&&<button className="tombol tombol-kecil" onClick={()=>arah(s.langkah-1)}>Sebelumnya</button>}{s.langkah<aktif.langkah.length-1?<button className="tombol tombol-kecil" onClick={()=>arah(s.langkah+1)}>Lanjut</button>:<button className="tombol tombol-kecil" onClick={()=>setS(v=>({...v,topikId:null,pandu:false}))}>Selesai</button>}</div></div>}
      {!s.mini&&<form className="p-3 flex gap-2" onSubmit={e=>{e.preventDefault();void kirim();}}><input ref={input} className="isian min-w-0 flex-1" value={teks} maxLength={ai?500:300} placeholder="Tanya cara memakai Produksia" aria-label="Pertanyaan untuk Leo" onChange={e=>setTeks(e.target.value)}/><button className="tombol tombol-utama" disabled={menunggu || !teks.trim()}>Kirim</button></form>}
    </section>}
  </>;
}
