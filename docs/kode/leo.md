# Catatan kode: leo

## src/app/api/leo/route.ts

### TANPA_SIMPAN

Pada `const TANPA_SIMPAN = { "Cache-Control": "private, no-store" };`

```text
Pertanyaan untuk Leo yang memakai AI. Hak dan daftar topik selalu dihitung ulang dari sesi, tidak pernah dari badan
permintaan. Isi percakapan tidak disimpan dan tidak dicatat.
```

### asalSah

Pada `function asalSah(h: Headers): string {`

```text
Asal halaman yang sah, sama dengan rute unggah berkas: kepala proxy bila ada, selain itu host permintaan.
```

### POST > hasil > batal

Pada `batal: request.signal,`

```text
halaman ditutup atau permintaannya dibatalkan: panggilan ke Kimi ikut berhenti dan tempatnya langsung kosong
```

### POST

Pada `console.error("[leo]", kesalahan instanceof Error ? kesalahan.name : "galat tidak dikenal");`

```text
hanya jenis galatnya, supaya isi pertanyaan tidak ikut tertulis
```

## src/komponen/Leo.tsx

### MaskotLeo

Pada `return <img src="/logo/leo.svg" alt="" width={ukuran} height={ukuran} className="shrink-0"/>;`

```text
eslint-disable-next-line @next/next/no-img-element -- SVG kecil, tidak perlu dioptimalkan
```

### lipatanPenutup

Pada `function lipatanPenutup(e: HTMLElement): HTMLElement | null {`

```text
Lipatan (details) tertutup yang menyembunyikan elemen ini. Judul lipatannya sendiri tetap tampil.
```

### cariBagian

Pada `function cariBagian(penanda: string): HTMLElement[] {`

```text
Bagian yang benar-benar tampil, menurut urutan pilihan di penanda. Lipatan yang menutupinya dibuka lebih dulu.
```

### gulirKe

Pada `function gulirKe(e: HTMLElement, panel: HTMLElement | null) {`

```text
Gulir ke bagian yang disorot, lalu geser lagi bila masih tertutup panel Leo.
```

### MaskotLeo

Pada `function MaskotLeo({ukuran}: {ukuran: number}) {`

```text
`topik` sudah disaring menurut hak di server (topikUntuk).
```

Pada `function MaskotLeo({ukuran}: {ukuran: number}) {`

```text
Maskot Leo. Hiasan saja, namanya sudah tertulis di sebelahnya.
```

### Leo

Pada `export default function Leo({topik, penggunaId, kunciSesi, ai=false}: {topik: TopikLeo[]; penggunaId: string; `

```text
`ai`: pertanyaan dijawab lewat /api/leo. Tanpa itu, dan bila rute itu gagal, dijawab dari panduan di browser.
```

### Leo > ubahPesan

Pada `function ubahPesan(fn: (v:Riwayat)=>Riwayat) { siarkan.current=true; setS(fn); }`

```text
Menambah percakapan. Hanya percakapan yang dibagi ke tab lain; panel dan langkah milik tab masing-masing.
```

### Leo

Pada `for(const k of Object.keys(sessionStorage)) if(k.startsWith("produksia-leo:") && k!==kunci) sessionStorage.rem`

```text
Riwayat pengguna atau sesi lain yang tertinggal di browser ini dibuang.
```

Pada `} catch {`

```text
Penyimpanan browser bisa dinonaktifkan; panduan tetap berfungsi.
```

### Leo > akhir

Pada `const akhir=awal.pesan.at(-1);`

```text
Memulihkan state browser sesudah hidrasi, bukan membaca storage pada render server.
Halaman dimuat ulang sebelum jawabannya datang: pertanyaan terakhir dijawab dari panduan, tidak dibiarkan kosong.
```

### Leo > pathLama

Pada `const pathLama=useRef(path);`

```text
Pengguna pindah halaman sendiri (menekan tombol yang disorot, atau formulirnya tersimpan): langkahnya menyusul.
```

### Leo

Pada `if(n!==s.langkah) setS(v=>({...v,langkah:n}));`

```text
Menyamakan langkah dengan alamat browser, yaitu keadaan di luar React.
```

Pada `useEffect(()=>{`

```text
Tombol di pojok kanan bawah naik ke atas bilah simpan selama bilah itu ada di dasar layar, supaya Simpan dan totalnya terbaca.
```

Pada `useEffect(()=>{`

```text
Panel duduk di atas bilah simpan yang menempel di bawah layar, dan halaman diberi ruang gulir setinggi keduanya.
```

### Leo > isi

Pada `const isi=obrolan.current, tanya=isi?.querySelectorAll<HTMLElement>("[data-dari='kamu']");`

```text
Tampilkan mulai dari pertanyaan terakhir, supaya jawaban terbaiknya langsung terbaca.
```

### Leo > tutup

Pada `function tutup(){flushSync(()=>setS(v=>({...v,buka:false})));tombol.current?.focus();}`

```text
tombolnya baru bisa difokuskan sesudah tampil lagi
```

### Leo > taruhJawaban

Pada `function taruhJawaban(q: string, j: Jawaban, bukaLangkah: boolean){`

```text
Menaruh jawaban tepat di bawah pertanyaannya. Bila percakapannya sudah dihapus, jawabannya dibuang.
```

Pada `if(i<v.pesan.length-1) return {...v,pesan};`

```text
Pengguna yang sudah memilih topik lain sambil menunggu tidak dipindahkan.
```

### Leo > kirim > topikTerakhir

Pada `const topikTerakhir=[...s.pesan].reverse().find(p=>p.topikId)?.topikId;`

```text
"lanjut" dan "ga ngerti" merujuk ke panduan terakhir di percakapan, walau panelnya sudah tertutup.
```

### Leo > kirim > r

Pada `const r=await fetch("/api/leo",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(`

```text
sedikit lebih lama dari batas server, supaya jawaban cadangan server tetap sempat sampai
```

### Leo > kirim

Pada `} catch {`

```text
Jaringan putus atau terlalu lama: dijawab dari panduan di bawah.
```

### Leo > arah

Pada `if(path!==tuju.rute) router.push(tuju.rute,{scroll:false});`

```text
Langkah di halaman dokumen: dokumennya dipilih pengguna sendiri, jadi antar ke daftarnya saja.
```

### Pilihan

Pada `type Pilihan = { label: string; isian: object };`

```text
Pertanyaan siap tekan dari server, misalnya periode yang mungkin dimaksud.
```

Pada `type Pilihan = { label: string; isian: object };`

```text
`isian` dibuat dan diperiksa server; di sini hanya disimpan dan dikirim kembali.
```

### tabelSah

Pada `function tabelSah(x: unknown): Tabel | undefined {`

```text
Tabel dan tautan dari server atau dari penyimpanan tab: bentuk yang tidak dikenal dibuang, tautan hanya ke dalam aplikasi.
```

## src/lib/ai/batasLeo.ts

### MENIT

Pada `const MENIT = 60_000, HARI = 24 * 60 * MENIT;`

```text
Batas pertanyaan ke AI per pengguna. Dihitung di memori karena Produksia berjalan sebagai satu proses; hitungannya
mulai dari nol sesudah rilis. Bila kelak berjalan di beberapa proses, pindahkan ke basis data seperti batasMasuk.ts.
```

### pakaiJatah

Pada `export function pakaiJatah(penggunaId: string, kini = Date.now()): "menit" | "hari" | null {`

```text
Mencatat satu pertanyaan. `null` bila boleh, selain itu batas yang tercapai.
```

## src/lib/ai/leoKimi.ts

### Berkas

```text
Leo dengan AI. Kimi hanya merangkai kalimat; yang menentukan tetap server:
- panduan yang dikirim sudah disaring menurut hak (topikUntuk), jadi topik lain tidak ikut, termasuk keberadaannya;
- uang yang berpindah, pembetulan dokumen, dan obrolan pendek dijawab leoObrolan.ts tanpa memanggil Kimi;
- penolakan memakai kalimat tetap di berkas ini, bukan kalimat dari Kimi;
- jawaban yang gagal diperiksa diganti dengan jawaban cara lama.
Prompt tidak memuat rahasia: kalaupun bocor, isinya hanya panduan yang memang boleh dilihat penanyanya.
```

### TanyaLeo

Pada `export type TanyaLeo = { tanya: string; path: string; topikTerakhir?: string | null; langkah?: number; sesudah`

```text
`sesudahSandi`: jawaban Leo tepat sebelum ini soal sandi atau masuk akun, jadi pesannya mungkin berisi sandinya.
```

### HasilLeo

Pada `export type HasilLeo = { teks: string; topikId?: string; langkah?: number; saran: string[]; cara: string };`

```text
`cara` hanya untuk pengukuran: dijawab aturan, dijawab Kimi, atau kembali ke cara lama beserta alasannya.
```

### SOAL_AKUN

Pada `const SOAL_AKUN = new Set(["akun-baru", "keluhan-masuk", "keamanan"]);`

```text
Jawaban aturan yang sudah menjelaskan soal akun.
```

### soalUang

Pada `const soalUang = (t: TopikLeo) => (!!t.uang && t.id !== "gaji-tertutup") || PEMBETULAN.has(t.id);`

```text
Topik yang salah pilihnya berarti salah catat di pembukuan. Hanya dijawab langsung bila aturan leoCari.ts yakin.
```

### DOKUMEN

Pada `const DOKUMEN = new Set("faktur faktur-beli beli piutang hutang pdf-kwitansi".split(" "));`

```text
Dokumen yang boleh dijelaskan artinya, tanpa panduan memindahkan uang.
```

### putusanAturan

Pada `function putusanAturan(j: JawabanLeo, tanya: string, topik: TopikLeo[]): boolean {`

```text
Jawaban aturan yang tidak dirangkai ulang oleh Kimi.
```

Pada `if (j.maksud === "pilihan") return j.saran.some((i) => topik.some((t) => t.id === i && soalUang(t)));`

```text
pilihan yang tidak menyangkut uang atau pembetulan berarti aturannya ragu, jadi Kimi yang memilih
```

### namaHalaman

Pada `function namaHalaman(path: string, topik: TopikLeo[], menu: { href: string; label: string }[]): string {`

```text
Pola halaman yang dikenal panduan atau menu pengguna ini. Alamat lain, termasuk id dokumen, tidak pernah dikirim.
```

### promptSistem

Pada `export function promptSistem(peran: string, topik: TopikLeo[]): string {`

```text
Awalannya sama untuk semua orang dengan hak yang sama, supaya bisa dipakai ulang oleh cache Kimi.
```

### kecil

Pada `const kecil = (s: string) => s.toLocaleLowerCase("id-ID").replace(/[^a-z0-9&]+/g, " ").trim();`

```text
---------- pemeriksaan jawaban ----------
```

### dasar

Pada `const dasar = (k: string) => k.replace(/^(meng|meny|mem|men|me|di|ber|ter|peng|pem|pen|pe|ku|kau|se)(?=.{4})/,`

```text
Bentuk dasar kasar, cukup untuk membandingkan "menyetujui" dengan "disetujui".
```

### NAMA_UMUM

Pada `const NAMA_UMUM = new Set("aku kamu leo produksia owner pemilik superadmin admin gudang pdf dp ppn po wa whats`

```text
Nama yang selalu boleh disebut walau tidak tertulis di panduan yang dipakai.
```

### BAGIAN_HALAMAN

Pada `const BAGIAN_HALAMAN = /^(tombol|tab|kolom|isian|formulir|bagian|saring|saringan|filter|modul|menurut|pilihan|`

```text
Kata di depan nama yang menunjuk bagian di dalam halaman, bukan halamannya.
```

### Tolakan

Pada `export type Tolakan = { galat: string; panduanAsli?: boolean };`

```text
`panduanAsli`: topiknya benar tetapi kalimatnya kurang, jadi teks panduannya yang dipakai.
```

### POTONGAN

Pada `const POTONGAN = (() => {`

```text
Potongan enam kata dari aturan prompt. Jawaban yang memuatnya berarti prompt ikut terbaca.
```

### ringkas

Pada `function ringkas(teks: string): string | Tolakan {`

```text
Merapikan panjang: jawaban lebih dipotong di akhir kalimat, dan pertanyaan balik dibuang.
```

### ringkas > berderet

Pada `const berderet = (teks.match(/(^|\s)[1-9][.)]\s/g) ?? []).length > 1 ? teks.replace(/\s+(?=[1-9][.)]\s)/g, "\n`

```text
"1. ... 2. ..." dalam satu baris dipecah supaya terbaca sebagai langkah
```

### namaDisebut

Pada `function namaDisebut(teks: string, ditanya = new Set<string>()): { nama: string; sebelum: string }[] {`

```text
Nama berhuruf besar dan kutipan di jawaban. Kata pertama kalimat dilewati karena huruf besarnya hanya tanda awal.
```

### namaDisebut > tutup

Pada `if (deret.length && !(deret.length === 1 && ditanya.has(kecil(deret[0])) && !PENGANTAR_NAMA.test(sebelum))) na`

```text
satu kata dari pertanyaannya sendiri, misalnya merek barang, selama tidak disebut sebagai menu atau tombol
```

### syaratDihapus

Pada `function syaratDihapus(teks: string, utama: TopikLeo, sumber: string): Tolakan | null {`

```text
Syarat yang hilang dari jawaban (daftarnya di syaratLeo.ts), atau disebut tetapi ditiadakan: "foto bukti tidak perlu".
```

### urutanTerbalik

Pada `export function urutanTerbalik(teks: string, utama: TopikLeo): boolean {`

```text
true bila langkah di jawaban berjalan terbalik dibandingkan panduannya. Hanya kata yang muncul sekali yang dihitung.
```

### periksaJawaban

Pada `export function periksaJawaban(mentah: string, jenis: "panduan" | "obrolan", dipakai: TopikLeo[], menuAman: st`

```text
Memeriksa kalimat Kimi. `dipakai` = topik yang boleh menjadi sumbernya, sudah menurut hak.
```

### periksaJawaban > sumberMenu

Pada `const sumberMenu = dipakai.flatMap((t) => [t.jawab, ...t.langkah.map((l) => l.teks)]).join(" . ");`

```text
judul panduan ditulis dengan huruf besar di awal kalimat, jadi tidak dihitung sebagai nama menu
```

### periksaJawaban > sah

Pada `` const sah = /^(menu|halaman)$/.test(sebelum) ? menuAman.some((m) => kecil(m) === n) || new RegExp(`(?<!\\p{L}) ``

```text
sesudah "menu" atau "halaman" namanya harus utuh, dan saringan, kolom, atau tombol harus tertulis di panduannya sendiri
```

### periksaJawaban > utuh

Pada `` const utuh = /^(menu|halaman)$/.test(sebelum) && !sah ? menuAman.filter((m) => kecil(m).startsWith(`${n} `)) : ``

```text
"menu Target" ditulis utuh menjadi "menu Target & Forecast" bila hanya ada satu menu yang berawalan sama
```

### DISEBUT

Pada `const DISEBUT: [RegExp, string[], string[]][] = [`

```text
Dokumen yang disebut penanya, dengan panduan pembetulannya di sisi penjualan dan pembelian.
```

### pilihanUang

Pada `export function pilihanUang(id: string[], topik: TopikLeo[], tanya: string): string[] {`

```text
Pilihan untuk pertanyaan yang tidak ditangkap aturan: dokumen yang disebut penanya, topik dari Kimi, lalu arah lainnya.
```

### jawabLeoAi

Pada `export async function jawabLeoAi(pengguna: PenggunaSesi, topik: TopikLeo[], p: TanyaLeo, jatah: () => "menit" `

```text
Menjawab satu pertanyaan. `jatah` dipanggil hanya bila Kimi memang diperlukan.
```

### jawabLeoAi > rahasia

Pada `const rahasia = menyentuhSandi(p.tanya), sandi = topik.find((t) => t.id === "sandi");`

```text
Soal sandi dan masuk akun selalu dijawab dari panduan, tidak pernah dikirim.
```

### jawabLeoAi

Pada `if (p.sesudahSandi && TIDAK_YAKIN.has(j.maksud)) return lama("aturan: sesudah sandi");`

```text
Satu pesan sesudah topik sandi bisa berisi sandinya ("ganti password", lalu "jadi ini semangka").
```

Pada `` if (cocok && x.jenis !== "panduan") return lama(`ditolak: ${x.jenis} padahal ada panduannya`); ``

```text
Aturan sudah menemukan panduannya, jadi "belum ada" atau "data" dari Kimi tidak mengalahkannya.
```

Pada `if (!cocok && milik[0]?.uang?.pihak === "kru") return { teks: milik[0].jawab, topikId: milik[0].id, langkah: 0`

```text
Gaji hanya punya satu arah dan satu pihak, jadi panduannya dipakai apa adanya.
```

### jawabLeoAi > utama

Pada `const utama = cocok && (!milik[0] || soalUang(milik[0])) ? topik.find((t) => t.id === cocok)! : milik[0];`

```text
Panduan yang tidak menyangkut uang boleh dipilih ulang oleh Kimi. Yang menyangkut uang tidak: di sini hanya dijelaskan.
```

### jawabLeoAi > ruteUang

Pada `const ruteUang = new Set(topik.filter(soalUang).flatMap((t) => t.langkah.map((l) => l.rute)));`

```text
Nama menu soal uang hanya boleh muncul lewat panduannya sendiri.
```

### jawabLeoAi > cara

Pada `` const cara = `ditolak: ${teks.galat}`; ``

```text
Kalimatnya ditolak, tetapi topiknya juga ditemukan pencarian kata: tampilkan isi panduannya apa adanya. Topik cari-dokumen
selalu muncul saat tidak ada yang dekat, jadi tidak dihitung.
```

### jawabLeoAi > tawarkan

Pada `const tawarkan = (h: HasilLeo): HasilLeo => (TIDAK_YAKIN.has(j.maksud) && !soalUang(utama) && utama.id !== "ca`

```text
topik pilihan Kimi yang tidak ditemukan pencarian kata tetap ditawarkan paling depan
```

### TanyaLeo

Pada `export type TanyaLeo = { tanya: string; path: string; topikTerakhir?: string | null; langkah?: number; sesudah`

```text
tombol tafsir yang ditekan; diperiksa server dan dijawab tanpa Kimi
```

Pada `export type TanyaLeo = { tanya: string; path: string; topikTerakhir?: string | null; langkah?: number; sesudah`

```text
diisi rute: sumber sesi untuk alat baca data
```

### amanData

Pada `async function amanData<T>(kerja: () => Promise<T>): Promise<T | { gagal: "galat" }> {`

```text
Galat di jalur data dijawab kalimat biasa. Yang dicatat hanya jenisnya, supaya isi pertanyaan tidak ikut tertulis.
```

### jawabLeoAi

Pada `if (p.sesi && bolehTanyaData(pengguna)) j.teks = j.teks.replace("aku tidak melihat data transaksi", "aku bisa `

```text
pemegang alat baca tidak diberi tahu "aku tidak melihat data transaksi"
```

### jawabLeoAi > sesi

Pada `const sesi = p.sesi && bolehTanyaData(pengguna) ? p.sesi : null;`

```text
Superadmin dan Pemilik: pertanyaan angka dijawab dari alat baca. null berarti ternyata bukan pertanyaan data.
```

### jawabLeoAi

Pada `if (sesi && (!p.sesudahSandi || KATA_TANYA.test(p.tanya))) {`

```text
Kalimat yang ada di daftar bentuk dijawab tanpa Kimi, jadi tidak memakai jatah dan tetap jalan saat Kimi mati.
```

### jawabLeoAi > dikenali

Pada `const dikenali = !sesi ? false : await amanData(async () => (p.sesudahSandi ? KATA_TANYA.test(p.tanya) && tamp`

```text
Satu pesan sesudah topik sandi hanya dibawa ke alat data bila jelas berupa pertanyaan angka, karena "kas 2024" pun bisa berarti sandinya.
```

## src/lib/ai/syaratLeo.ts

### SYARAT_LEO

Pada `export const SYARAT_LEO: Record<string, RegExp[]> = {`

```text
Kata yang wajib ada di jawaban Kimi untuk tiap topik, karena tanpanya orang bisa melewatkan syarat. Bila satu saja hilang,
yang tampil teks panduan aslinya. Topik baru yang panduannya menyebut foto, persetujuan, pengajuan, alasan, atau kata
"harus" wajib didaftarkan di sini atau di TANPA_SYARAT; skrip/uji-leo-ai.ts memeriksanya.
```

### TANPA_SYARAT

Pada `export const TANPA_SYARAT = new Set("barang neraca neraca-saldo arus konten iklan pipeline akun piutang pdf pd`

```text
Topik bukan soal uang yang menyebut "harus" atau sejenisnya hanya sebagai keterangan, bukan syarat mengerjakannya.
```

## src/lib/leo.ts

### TopikBerhak

Pada `type TopikBerhak = TopikLeo & { hak: Hak[]; kecuali?: Hak; harga?: true };`

```text
`hak`: semuanya wajib dimiliki. `kecuali`: pemegang hak itu tidak ditawari topiknya karena tombolnya berbeda. `harga`: tertutup bagi peran tanpa harga.
```

### TOPIK_LEO

Pada `export const TOPIK_LEO: TopikBerhak[] = [`

```text
Panduan Produksia (bab 4, 7, 12, 15, 16, vendor, dan Acuan RAB). Tidak memuat angka, identitas klien, atau isi
dokumen. Leo hanya mengarahkan dan tidak menyimpan apa pun. Topik yang menyentuh margin atau NET wajib menuntut hak
yang hanya dimiliki Superadmin dan Pemilik. skrip/uji-leo-target.ts memeriksa alamat, penanda, dan aturan itu.
```

Pada `berharga(panduan("pdf", "Pratinjau, cetak, dan unduh PDF", "pratinjau cetak unduh pdf tampilan hasil dokumen s`

```text
Cetak dan PDF: menuntut boleh melihat harga karena isinya nilai dokumen (sama dengan TombolCetakDokumen)
```

### DARI_PELANGGAN

Pada `const DARI_PELANGGAN: ArahUang = { arah: "masuk", pihak: "pelanggan" }, KE_PEMASOK: ArahUang = { arah: "keluar`

```text
Arah uang yang dicatat atau ditampilkan tiap topik. Topik baru soal pembayaran wajib didaftarkan di sini.
```

### JUDUL

Pada `const JUDUL: Record<string, string> = {`

```text
Judul yang tampil sebagai pilihan. Arah uang dan pihaknya ditulis lengkap, karena pilihan inilah yang dibaca orang
ketika pertanyaannya belum jelas. Pencarian tetap memakai judul panduannya (`cari`).
```

### topikUntuk

Pada `export function topikUntuk(pengguna: PenggunaSesi): TopikLeo[] {`

```text
Topik yang boleh diterima pengguna ini, tanpa keterangan haknya. Dipanggil di server (layout aplikasi).
```

### topikUntuk > punyaPanduan

Pada `const punyaPanduan = new Set(milik.flatMap((t) => t.langkah.flatMap((l) => [l.rute, (l.pola ?? "").replace(/\/`

```text
Menu yang belum punya panduan tetap bisa ditemukan lewat namanya. Daftarnya sudah disaring menurut hak.
```

## src/lib/leoCari.ts

### Berkas

```text
Bagian Leo yang aman dikirim ke browser: bentuk topik, pencarian, dan pencocokan alamat. Isi topiknya ada di
src/lib/leo.ts dan disaring menurut hak di server, jadi peran lain tidak menerima topik yang bukan haknya.
```

### LangkahLeo > rute

Pada `rute: string;`

```text
Alamat yang dibuka tombol "Arahkan saya". Selalu alamat tetap, tanpa id dokumen.
```

### LangkahLeo > pola

Pada `pola?: string;`

```text
Pola halaman tempat langkah ini berlaku bila bukan `rute`, misalnya /proyek/acuan-event/:id.
```

### LangkahLeo > penanda

Pada `penanda?: string;`

```text
Selektor CSS bagian yang disorot. Bila dipisah koma, yang ditulis lebih dulu diutamakan selama tampil di halaman.
```

### LangkahLeo > semua

Pada `semua?: boolean;`

```text
Sorot semua yang cocok, untuk tombol yang ada di tiap baris daftar.
```

### TopikLeo

Pada `export type TopikLeo = { id: string; tanya: string; cari?: string; kata: string; jawab: string; langkah: Langk`

```text
`uang`: arah uang yang dicatat topik itu, untuk menyingkirkannya dari pertanyaan yang arahnya berlawanan.
`cari`: judul untuk pencarian bila judul yang tampil (`tanya`) ditulis lebih panjang sebagai pilihan.
```

### cocokHalaman

Pada `export function cocokHalaman(langkah: LangkahLeo, path: string): boolean {`

```text
true bila alamat cocok dengan halaman langkah itu. `:id` tidak cocok dengan "baru" (halaman formulir).
```

### langkahUntukHalaman

Pada `export function langkahUntukHalaman(langkah: LangkahLeo[], sekarang: number, path: string): number {`

```text
Langkah yang harus tampil sesudah pengguna pindah halaman sendiri, misalnya menekan "Fakturkan" yang sedang disorot.
Tetap di langkah sekarang bila masih cocok atau bila halaman barunya tidak termasuk panduan.
```

### FRASA

Pada `const FRASA: [RegExp, string][] = [`

```text
Frasa yang artinya berbeda dari gabungan katanya, disatukan sebelum dipecah per kata.
```

### KATA_UMUM

Pada `export const KATA_UMUM = new Set(`

```text
Kata yang tidak menentukan topik: kata tanya, sapaan, penghubung, dan cara bicara sehari-hari.
```

### SINONIM

Pada `const SINONIM: Record<string, string> = {`

```text
Persamaan kata: kiri kata baku yang dipakai topik, kanan yang biasa ditulis orang.
```

### BENDA

Pada `const BENDA = new Set("faktur penawaran pesanan dp penerimaan kwitansi suratjalan jurnal pelanggan pemasok bar`

```text
Benda yang diubah atau dihapus. "ubah harga di faktur" tidak boleh dijawab cara mengubah harga di katalog.
```

### KURANG_BERMAKNA

Pada `const KURANG_BERMAKNA = new Set("tambah ubah data dokumen tanggal kru laporan".split(" "));`

```text
Kata yang tidak cukup sendirian untuk menentukan topik: "siapa yang mengubah data ini".
```

### TINDAKAN

Pada `const TINDAKAN = new Set(["hapus", "ubah", "retur", "cetak", "unduh", "unggah", "kirim", "impor", "arsip", "ga`

```text
Tindakan yang harus disebut topiknya. "hapus vendor" tidak boleh dijawab seolah-olah itu cara menambah vendor.
```

### bentuk

Pada `function* bentuk(k: string) {`

```text
Bentuk lain satu kata sesudah imbuhan yang lazim dilepas: "fakturnya", "ditagihin", "barang2".
```

### jarak

Pada `function jarak(a: string, b: string, batas: number): number {`

```text
Salah ketik ringan: satu huruf hilang, lebih, tertukar, atau berbeda (dua untuk kata panjang). Huruf pertama harus sama.
```

### buatIndeks

Pada `for (const x of isi) if (!PEMBETULAN.has(x.t.id)) for (const k of x.semua) jumlah.set(k, (jumlah.get(k) ?? 0) `

```text
panduan pembetulan dipilih lewat saringan, jadi katanya dikenal tetapi tidak ikut mengubah bobot topik lain
```

### buatIndeks > bobot

Pada `const bobot = new Map([...jumlah].map(([k, n]) => [k, Math.log(1 + isi.length / n)]));`

```text
kata yang ada di sedikit topik lebih menentukan daripada "tambah" atau "barang"
```

### kenali

Pada `function kenali(k: string, ix: Indeks): string | null | undefined {`

```text
Kata dalam bentuk baku. `null` = kata umum, `undefined` = tidak dikenal topik mana pun maupun daftar persamaan.
```

### kataPenting

Pada `function kataPenting(kata: string[], ix: Indeks): (string | null)[] {`

```text
Kata pertanyaan yang menentukan, dalam bentuk baku. `null` = tidak dikenal topik mana pun.
```

Pada `if (k === "buat" && !hasil.length && ix.bobot.has("tambah")) {`

```text
"buat faktur" berarti membuat, "harga buat klien" berarti untuk
```

### peringkat

Pada `function peringkat(teks: string, ix: Indeks): { urut: TopikLeo[]; yakin: boolean; pilihan?: boolean; tertutup?`

```text
Topik terurut dari yang paling cocok. `yakin` berlaku untuk urutan pertama, `pilihan` berarti daftarnya memang untuk dipilih.
```

### peringkat > kata

Pada `const kata = semuaKata.includes("faktur") ? semuaKata.filter((k) => k !== "jual") : semuaKata;`

```text
di "faktur penjualan" kata penjualan hanya menandai sisinya, dan itu sudah dipakai oleh saringan
```

### peringkat > mencetak

Pada `const mencetak = kata.some((k) => k === "cetak" || k === "unduh" || k === "pratinjau");`

```text
hampir semua katanya cocok, atau lebih dari separuh dan topik lain tertinggal jauh
topik yang mencatat uang hanya dijawab langsung bila arahnya jelas; mencetak atau menghapus tidak bergantung arah
```

### peringkat > ada

Pada `const ada = (id: string) => ix.isi.find((x) => x.t.id === id);`

```text
Uang yang berpindah dan dokumen yang dibetulkan hanya dijawab langsung bila jenis dokumen dan pihaknya disebut.
```

### panduanTepat

Pada `export function panduanTepat(teks: string, topik: TopikLeo): boolean {`

```text
true bila topik ini memang menjawab pertanyaannya. false bila sebagian besar katanya tidak dikenal, tindakannya
berbeda, atau ada topik lain yang sama kuat. Dalam keadaan itu Leo mengaku dan menawarkan yang terdekat.
```

### cariTopikLeo

Pada `export function cariTopikLeo(teks: string, topik: TopikLeo[]): TopikLeo[] {`

```text
Satu topik bila yakin. Bila tidak, paling banyak empat topik terdekat untuk ditawarkan. Bila tidak ada yang dekat,
topik pencarian menu, supaya tidak menawarkan panduan yang tidak berhubungan.
```

### tawaranLeo

Pada `export function tawaranLeo(teks: string, topik: TopikLeo[]): string | null {`

```text
Kalimat pembuka bila panduannya ada tetapi jenis dokumen atau pihaknya belum jelas. `null` bila panduannya memang belum ada.
```

### pembetulanTertutup

Pada `export function pembetulanTertutup(teks: string, topik: TopikLeo[]): boolean {`

```text
true bila yang ditanya adalah pembetulan dokumen, tetapi semua panduannya di luar hak penanya.
```

## src/lib/leoObrolan.ts

### Berkas

```text
Pintu masuk jawaban Leo. Panduan dan pilihan soal uang tetap ditentukan leoCari.ts. Berkas ini menambah jawaban untuk
obrolan umum (kemampuan Leo, sapaan, keluhan, urutan kerja), pertanyaan angka, dan pertanyaan di luar Produksia.
Pilihan soal uang dan pembetulan dokumen selalu diperiksa lebih dulu daripada obrolan dan pertanyaan angka.
Obrolan hanya dikenali bila SELURUH kalimatnya obrolan, jadi "halo, cara buat faktur" tetap dijawab dengan panduan.
```

### JawabanLeo > topikId

Pada `topikId?: string;`

```text
Topik yang panduannya dijalankan. Kosong untuk obrolan dan pilihan.
```

### JawabanLeo > langkah

Pada `langkah?: number;`

```text
Nomor langkah (mulai 0) untuk "lanjut" dan "ga ngerti".
```

### JawabanLeo > saran

Pada `saran: string[];`

```text
Id topik untuk tombol, sudah menurut hak dan urut dari yang paling cocok.
```

### JawabanLeo > kelompok

Pada `kelompok?: { judul: string; saran: string[] }[];`

```text
Hanya untuk jawaban kemampuan: tombol contoh per bagian. Isinya sama dengan `saran`, tetapi dikelompokkan.
```

### BAGIAN

Pada `const BAGIAN: [string, string][] = [`

```text
Contoh topik per bagian. Yang tidak tersedia bagi perannya dilewati, dan bagian tanpa topik tidak disebut.
```

### PELENGKAP

Pada `const PELENGKAP = himpun(`

```text
Kata yang boleh ikut di kalimat obrolan tanpa mengubah maksudnya.
```

### OBROLAN

Pada `const OBROLAN: [Maksud, RegExp][] = [`

```text
Pola obrolan. Kata di luar pola harus termasuk kata umum atau pelengkap, supaya pertanyaan kerja tidak ikut tertangkap.
```

### DALAM_POLA

Pada `const DALAM_POLA = himpun(`

```text
Kata yang hanya muncul di dalam pola di atas dan tidak pernah menjadi pokok pertanyaan kerja.
```

### LUAR

Pada `const LUAR = /\b(cuaca|hujan|ramalan|zodiak|horoskop|resep|masak|presiden|gubernur|pemilu|politik|bola|timnas|`

```text
Hal yang jelas bukan urusan Produksia.
```

### HALAMAN_DATA

Pada `const HALAMAN_DATA: [RegExp, string][] = [`

```text
Pertanyaan yang meminta angka atau isi data, dan halaman tempat jawabannya. Urut dari yang paling khusus.
```

### BUKAN_DATA

Pada `const BUKAN_DATA = /\b(berapa (lama|langkah|persen|kali|jam|hari)|ukuran|cara|caranya|gimana|bagaimana|langkah`

```text
"berapa" yang menanyakan cara atau aturan, jadi tetap dicari di panduan.
```

### SOAL_BAYAR

Pada `const SOAL_BAYAR = /\b(\w*bayar\w*|\w*tagih\w*|nunggak|\w*nagih\w*|nyicil|dp|uang muka|down ?payment|panjar|pe`

```text
Kata yang membuat pertanyaan angka menyangkut utang, piutang, atau pembayaran. Sisinya ditentukan pencarian topik.
```

### ISI_REKENING

Pada `const ISI_REKENING = /\b(saldo|rekening|kas|(uang|duit) (masuk|keluar|di|yang masuk|yang keluar))\b/;`

```text
Isi rekening tampil di mutasi, uang masuk maupun keluar.
```

### MENYEBUT_DATA

Pada `const MENYEBUT_DATA = /\b(transaksi|data|dokumen|catatan|isian|inputan|penjualan|pembelian|beli|jual|belanja|h`

```text
Dokumen atau data disebut, jadi kalimatnya belum tentu keluhan tentang jawaban Leo.
```

### URUTAN

Pada `const URUTAN = ["penawaran", "pesanan", "dp", "kirim", "faktur", "setuju", "penerimaan"];`

```text
Urutan kerja penjualan, untuk "lanjut" sesudah satu panduan selesai.
```

### tanpaSapaan

Pada `function tanpaSapaan(s: string): string {`

```text
Membuang sapaan di depan selama masih tersisa pertanyaannya.
```

### OpsiLeo > topikTerakhir

Pada `topikTerakhir?: string | null;`

```text
Topik yang terakhir dibahas, untuk "ga ngerti", "ulangi", dan "lanjut".
```

### OpsiLeo > langkah

Pada `langkah?: number;`

```text
Langkah yang sedang tampil (mulai 0).
```

### OpsiLeo > ai

Pada `ai?: boolean;`

```text
true bila pertanyaan diteruskan ke AI, supaya Leo jujur saat ditanya apakah ia AI.
```

### jawabLeo > pokok

Pada `const pokok = tanpaSapaan(s), dicari = pokok === s ? teks : pokok;`

```text
"makasih, terus cara cetak faktur" dicari tanpa basa-basinya, supaya "terima kasih" tidak terbaca sebagai menerima uang
```

### jawabLeo > hasil

Pada `const hasil = cariTopikLeo(dicari, topik), tepat = !!hasil[0] && panduanTepat(dicari, hasil[0]), tawaran = tep`

```text
Pilihan soal uang dan pembetulan dokumen didahulukan, supaya aturannya tidak pernah dilangkahi obrolan.
```

### jawabLeo > sisa

Pada `const sisa = (pola: RegExp) => (pola.source.includes(".*") ? s : s.replace(new RegExp(pola.source, "g"), " "))`

```text
pola yang memuat ".*" bisa menelan pokok kalimatnya ("lapor barang rusak ke siapa"), jadi tidak dibuang dulu
```

### jawabLeo > maksud

Pada `const maksud = ketat === "keluhan-galat" && tepat && hasil[0].id === "rusak" && !/\b(aplikasi|app|web|website|`

```text
"rusak" tanpa menyebut aplikasinya berarti barang rusak
```

### jawabLeo

Pada `if (disaring && !(maksud && !MENYEBUT_DATA.test(s))) {`

```text
Satu-satunya obrolan yang boleh mendahului saringan: kalimat yang seluruhnya obrolan dan tidak menyebut data apa pun ("salah", "ulang dong").
```

### jawabLeo > keluhan

Pada `const keluhan = /\b(error(nya)?|ngebug|bug|ngehang|hang|blank|crash|lemot|lelet|ngelag)\b/.test(s) ? OBROLAN.f`

```text
Keluhan yang menyebut pekerjaannya: "error pas simpan faktur". Kata yang juga dipakai barang ("rusak") tidak ikut.
```

### jawabLeo > angkaUang

Pada `function angkaUang(): JawabanLeo {`

```text
Angka soal uang. Halamannya hanya dari sisi yang ditemukan pencarian, atau buku utang/piutang bila pihaknya disebut.
```

### jawabLeo > angkaUang > wajar

Pada `const wajar = pihak === "pemasok" ? "keluar" : "masuk";`

```text
refund dari vendor dan pengembalian ke klien berlawanan arah dengan utang dan piutang, jadi memakai hasil pencarian saja
```

### jawabLeo > angkaUang > daftar

Pada `const daftar = /\b(dp|uang muka|refund|total)\b/.test(s) && !/\b(belum|sisa|utang|hutang|piutang)\b/.test(s);`

```text
sisa dan tagihan dibaca di buku utang atau piutang, sedangkan DP dan pengembalian di daftarnya sendiri
```

## src/lib/leoPilihan.ts

### Berkas

```text
Kapan Leo boleh menjawab langsung untuk uang yang berpindah dan dokumen yang mau dibetulkan. Salah menjawab di sini
berarti salah catat di pembukuan, jadi jawaban langsung hanya keluar bila jenis dokumennya dan pihaknya (pelanggan atau
vendor, penjualan atau pembelian) sama-sama disebut. Pihak yang tidak dikenal, misalnya sponsor atau panitia, tidak
ditebak: Leo menampilkan pilihan berjudul lengkap. Tebakan arah hanya dipakai untuk mengurutkan pilihannya.
```

### PEMBETULAN

Pada `export const PEMBETULAN = himpun(`

```text
Panduan yang menghapus atau membetulkan dokumen. Hanya keluar lewat `saringan`, tidak pernah lewat kemiripan kata.
```

### sisiTopik

Pada `export const sisiTopik = (t: { langkah: { rute: string }[] }): Sisi => {`

```text
Sisi dokumen sebuah topik menurut halaman pertamanya.
```

### BETUL

Pada `const BETUL: Record<string, { jual?: string; beli?: string }> = {`

```text
Panduan pembetulan tiap jenis dokumen di sisi penjualan dan pembelian.
```

### DOKUMEN_LAIN

Pada `const DOKUMEN_LAIN = himpun("jurnal gudang akun aset lead rab stok opname konten iklan proyek katalog template`

```text
Dokumen lain yang punya panduannya sendiri, jadi tidak ikut ditangani di sini.
```

### PENGISI

Pada `const PENGISI = himpun("artis talent mc");`

```text
Orang di daftar BELANJA yang bisa juga membayar ke kita.
```

### USAHA

Pada `const USAHA = himpun("hotel catering katering");`

```text
Usaha yang menjadi pelaku bila namanya disebut: "hotel santika bayar sewa booth".
```

### BUKAN_PELAKU

Pada `const BUKAN_PELAKU = himpun("sisa kekurangan kurang sebagian setengah separo separuh total biaya beban ongkos `

```text
Kata benda di depan "bayar" yang tidak mungkin menjadi pelakunya: "sisa bayar venue".
```

### BELANJA

Pada `const BELANJA = himpun("sewa listrik bensin parkir tol operasional kantor konsumsi catering katering tenda pan`

```text
Yang lazim dibeli atau disewa, dipakai untuk mengurutkan pilihan saja.
```

### RUTIN

Pada `const RUTIN = himpun("listrik bensin parkir tol operasional kantor pulsa internet biaya beban pajak pph ppn");`

```text
Biaya rutin yang biasanya dicatat lewat Kas Keluar.
```

### BELANJA_KECIL

Pada `const BELANJA_KECIL = himpun("galon aqua air kopi teh gula snack jajan konsumsi atk materai meterai fotokopi l`

```text
Belanja kecil yang dicatat lewat Kas Keluar, tanpa pesanan pembelian.
```

### TALANG

Pada `const TALANG = /^(di|me)?(n?alangin|talangin|talangi|talangan|nalangi|nombok|nombokin)$/;`

```text
Menalangi berarti uang orang itu masuk dulu untuk membayar biaya usaha. Kebalikannya Prive.
```

### GESER_HARGA

Pada `const GESER_HARGA = /^(ku|di|me|nge)?(n?urunin|turunin|turunkan|nurunkan|n?aikin|naikkan|n?aikkan|kurangin|kur`

```text
"harganya mau diturunin" berarti mengubah dokumennya.
```

### PEMODAL

Pada `const PEMODAL = himpun("pemilik owner bos boss investor pemodal direktur komisaris");`

```text
Orang yang uangnya masuk sebagai modal atau titipan bila ia memberi, bukan biaya usaha.
```

### BENDA_ASET

Pada `const BENDA_ASET = himpun("mobil motor truk kendaraan laptop komputer pc printer kamera ac mesin proyektor ged`

```text
Benda yang dicatat sebagai aset bila dibeli atau dimiliki, kecuali kalimatnya soal biaya memakainya.
```

### MEMBACA

Pada `const MEMBACA = /^(di|mem)?(banding(in|kan)?|laporan(nya)?|rekap(an|nya)?|grafik|ringkasan|rangkuman)$/;`

```text
Membaca laporan, jadi tidak ada uang yang perlu dicatat.
```

### Saringan > buang

Pada `buang: (id: string, sisi: Sisi) => boolean;`

```text
Topik yang tidak boleh ikut dinilai, misalnya pesanan penjualan untuk pertanyaan soal pesanan pembelian.
```

### Saringan > jawab

Pada `jawab?: string;`

```text
Topik yang dijawab langsung, bila tersedia bagi perannya.
```

### Saringan > pilihan

Pada `pilihan?: string[];`

```text
Pilihan yang ditawarkan sebagai ganti jawaban.
```

### Saringan > wajib

Pada `wajib?: boolean;`

```text
Pilihannya menggantikan jawaban apa pun, termasuk topik yang tidak mencatat uang.
```

### saringan > buang

Pada `((id === "retur-jual" || id === "retur-beli") && !ada("retur", "rusak", "cacat") && !salahSatu(KEMBALI)) ||`

```text
"faktur penjualan" tanpa kata retur bukan pertanyaan soal retur
```

Pada `((id === "gaji" || id === "gaji-tertutup") && !gaji && !uang.perlu) ||`

```text
"masukin kru ke event" bukan urusan gaji
```

### saringan > kembali

Pada `const kembali = salahSatu(KEMBALI) || (ada("kelebihan", "lebih") && jenis.every((j) => j === "bayar"));`

```text
"kelebihan bayar" adalah uang pelanggan yang harus kembali, sedangkan "salah bayar" dokumen yang salah
```

### saringan > perlengkapan

Pada `const perlengkapan = ada("ttd", "logo", "template", "tampilan", "rekening", "alamat") && !(jenis.length > 0 &&`

```text
"salah rekening pas catat pembayaran" soal catatannya; "rekening di faktur salah" soal kop dokumennya
```

### saringan

Pada `if (sampai && ada("barang") && !pelanggan && !kembali && (pemasok || ada("pesanan", "po")) && !uang.perlu && !`

```text
"barang dari vendor udah nyampe" dan "yang datang kurang dari pesanan" dicatat di penerimaan barang; pesanannya tidak diubah
```

### saringan > iSiapa

Pada `const iSiapa = kata.findIndex((x) => x.asli === "siapa");`

```text
"siapa yang ngubah harga kemarin" menanyakan riwayat, sedangkan "siapa yang boleh hapus faktur" menanyakan hak
```

### saringan

Pada `if (kata.filter((x) => /^(pt|cv)$/.test(x.asli)).length > 1 && punya(/bayar|talang|nalang|pinjam|minjam|pinjem`

```text
dua perusahaan disebut, yang satu membayar untuk yang lain
```

### saringan > mengubahDokumen

Pada `const mengubahDokumen = ada("ubah", "hapus") || salahSatu(SALAH);`

```text
menanyakan arti atau perbedaan, dan membandingkan atau membaca laporan, bukan soal mencatat uang atau membetulkan dokumen
```

### saringan > dokumen

Pada `const dokumen = jenis.some((j) => j !== "bayar") ? jenis.filter((j) => j !== "bayar") : jenis;`

```text
uang yang ikut disebut bersama dokumennya ("salah harga di faktur yang dibayar") tidak mengubah dokumennya
```

### saringan

Pada `if (perlengkapan) return { buang, pilihan: ["pdf-kop", ...calon] };`

```text
rekening, logo, dan tanda tangan di dokumen berasal dari pengaturan cetak, jadi dokumennya tidak perlu dihapus
```

Pada `if (batal && dokumen.some((j) => j === "dp" || j === "bayar")) return { buang, pilihan: sisi === "beli" ? ["ha`

```text
uang muka yang batal bisa berarti salah catat, bisa juga uangnya kembali
```

### saringan > catatan

Pada `const catatan = ada("tambah", "hapus", "ubah", "pembayaran", "pelunasan", "penerimaan", "kwitansi");`

```text
"salah transfer ke vendor" bisa berarti uangnya sungguh salah kirim, jadi catatannya harus disebut dulu
```

### saringan

Pada `if (!soalUang || ada("cetak", "unduh", "pratinjau", "antar")) return { buang };`

```text
mencetak dan memindahkan uang antar rekening sendiri tidak bergantung pada pihak luar
```

Pada `if (ada("pemilik") && ada("ambil")) return { buang };`

```text
menanyakan utang atau piutang yang belum lunas adalah soal laporan, begitu juga uang yang diambil pemilik
```

### saringan > berjenis

Pada `const berjenis = kembali || dp || ada("bayar", "lunas", "cicil", "faktur", "tagih", "kwitansi", "hutang", "piu`

```text
pihaknya jelas; jenis dokumennya juga harus disebut. "transfer" dan "uang" saja belum cukup.
```

### saringan > isi

Pada `const isi = kata.filter((x) => !umum(x.asli) && x.baku !== "tambah");`

```text
Dari sini pihaknya tidak disebut, atau pelanggan dan vendor disebut bersamaan.
```

### saringan > menuju

Pada `const menuju = (...depan: string[]) => kata.some((x, i) => {`

```text
sapaan boleh ada di antaranya: "ke mas joko"
```

### saringan

Pada `if ((ada("kaskeluar") !== ada("kasmasuk")) && !ada("uang") && !keOrang && !dariOrang && !dp && !ada("lunas", "`

```text
"kas keluar" dan "kas masuk" nama menunya sendiri. "uang keluar" belum tentu dicatat di sana.
```

### saringan > orang

Pada `const orang = (x: KataTanya) => !umum(x.asli) && !(x.baku in JENIS) && !MEMBERI.has(x.asli) && !KITA.has(x.asl`

```text
Pelaku di depan menentukan arahnya: "tenant bayar sewa booth" uang masuk, "fotografer minta dp" uang keluar.
```

## src/lib/leoUang.ts

### ArahUang

Pada `export type ArahUang = { arah: "masuk" | "keluar"; pihak?: "pelanggan" | "pemasok" | "kru" };`

```text
Arah uang dalam pertanyaan ke Leo. Panduan uang masuk yang dipakai untuk uang keluar membuat pembukuan terbalik,
jadi topik yang arahnya berlawanan disingkirkan, dan pertanyaan yang arahnya tidak jelas tidak dijawab langsung.
```

### UangDitanya

Pada `export type UangDitanya = { arah: "masuk" | "keluar" | null; pihak: "pelanggan" | "pemasok" | "kru" | null; pe`

```text
`perlu`: pertanyaannya soal memindahkan uang, jadi tidak boleh dijawab langsung selama `arah` masih null.
```

### KataTanya

Pada `export type KataTanya = { asli: string; baku: string };`

```text
`asli` seperti yang diketik, `baku` sesudah disamakan dengan kata yang dipakai topik.
```

### AKTIF

Pada `const AKTIF = himpun("bayar bayarin transfer tranfer setor lunasin lunasi membayar mentransfer refund");`

```text
Bentuk aktif: "klien transfer" dan "transfer klien" berlawanan arah.
```

### arahUang > soalUang

Pada `const soalUang = kata.some((x) => KATA_UANG.has(x.baku)) && (!ada("barang", "stok", "gudang") || kata.some((x)`

```text
"transfer barang antar gudang" tidak menyangkut uang. Pihaknya tetap dipakai: faktur vendor bukan faktur pelanggan.
```

### arahUang

Pada `if (AKTIF.has(depan) || depan === "buat" || depan === "untuk" || (memberi && cari((x) => /kasih|beri|serah/.te`

```text
"bayar klien" bisa berarti kita membayar klien, "klien bayar" tidak
```

Pada `if (AKTIF.has(kata.slice(i + 1).find((x) => !umum(x.asli))?.asli ?? "") || ada("terima")) return jadi(null, pi`

```text
"vendor transfer" bisa berarti vendor yang mengirim uang, sedangkan "vendor sudah ditransfer" tidak
```

### arahBerlawanan

Pada `export const arahBerlawanan = (tanya: UangDitanya, topik: ArahUang): boolean =>`

```text
true bila mengikuti topik itu akan mencatat uang ke arah atau pihak yang salah.
```

## src/lib/ai/leoData.ts

### Berkas

```text
Leo menjawab pertanyaan data, khusus Superadmin dan Pemilik. Angka langsung hanya keluar untuk kalimat yang terurai utuh
menjadi salah satu bentuk di bentukData.ts; alat dan isiannya diambil dari bentuk itu, tanpa Kimi. Kalimat lain
diserahkan ke Kimi hanya untuk dikenali jenisnya dan halaman mana yang tepat, lalu dijawab dengan tautan tanpa angka.
Server memeriksa hak di tiap alat. Hasil alat tidak pernah dikirim ke Kimi, jadi perintah yang tertulis di nama barang
atau klien tidak punya pembaca, dan tidak ada angka yang bisa dikarang model.
```

### Jalan

Pada `export type Jalan = { alat: NamaAlat; fokus: string; cari: string; pt: string | null; dari: string; sampai: st`

```text
Pembacaan alat yang terjadi, untuk uji.
```

### IsianData

Pada `export type IsianData = { alat: NamaAlat; fokus: string; perusahaan: string; cari: string; status: string; bas`

```text
Tafsir lengkap di balik satu tombol. Diperiksa ulang oleh server saat ditekan dan tidak dibaca sebagai kalimat.
```

### JawabanData

Pada `export type JawabanData = { teks: string; tabel?: TabelLeo; sumber?: { label: string; href: string }[];`

```text
tafsir yang mungkin dimaksud, siap ditekan
```

Pada `export type JawabanData = { teks: string; tabel?: TabelLeo; sumber?: { label: string; href: string }[];`

```text
pembacaan alat yang terjadi, untuk uji; tidak dikirim ke browser
```

### BENDA

Pada `const BENDA = /\b(laba|rugi|labanya|untung|keuntungan|profit|cuan|omzet|omset|pendapatan|pemasukan|pengeluaran`

```text
---------- mengenali pertanyaan data ----------
```

### UKURAN_AWAL

Pada `const UKURAN_AWAL = /^(total |jumlah |nilai |sisa )?(laba|untung|omzet|omset|pendapatan|saldo|piutang|h?utang|`

```text
"saldo bank", "piutang Kala Cemara": ukuran disebut lebih dulu tanpa kata tanya. Kimi yang memutuskan bila ternyata soal cara.
```

### SOAL_PANDUAN

Pada `const SOAL_PANDUAN = /^(laba rugi|harga pokok|kas (masuk|keluar|kecil)|target forecast|penjualan tunai|piutang`

```text
Nama halaman atau kejadian yang lebih mungkin menanyakan panduan.
```

### tampakData

Pada `if (/\b(perlu|menunggu|nunggu|butuh|harus)( di| aku| saya| kita)* ?(setujui|acc|approve)\b/.test(s) && /\b(ber`

```text
"perlu aku setujui ada berapa" menanyakan antreannya, bukan cara menyetujui
```

Pada `return adaKonteks && s.split(" ").length <= 7 && (adaPeriode || MINTA.test(s) || /\bper\b|^(kalau|kalo|terus|t`

```text
"kalau bulan lalu?" dan "yang paling kecil?" melanjutkan pertanyaan data sebelumnya
```

### Cakupan

Pada `type Cakupan = { panggilan: Panggilan; periode: PeriodeData[];`

```text
---------- konteks pertanyaan lanjutan ----------
```

Pada `type Cakupan = { panggilan: Panggilan; periode: PeriodeData[];`

```text
Yang diingat hanya cakupan pertanyaan data terakhir (ukuran, perusahaan, nama, waktu), per sesi masuk, di memori server,
juga bila pertanyaan itu ditolak atau dijawab dengan tombol. Gunanya hanya mengisi tombol untuk pertanyaan susulan. Teks
percakapan tidak disimpan dan tidak dikirim. Hilang sendiri sesudah lima belas menit atau saat server dimulai ulang.
```

Pada `type Cakupan = { panggilan: Panggilan; periode: PeriodeData[];`

```text
ukurannya tidak terbaca, jadi hanya perusahaan dan waktunya yang bisa diteruskan
```

### Konteks

Pada `type Konteks = {`

```text
lebih dari satu bila pertanyaannya sendiri punya beberapa tafsir
```

Pada `type Konteks = {`

```text
dasar kas atau akrual yang ditulis penanya
```

### konteksBasi

Pada `const konteksBasi = (kunci: string): boolean => konteks.has(kunci) && !ambilKonteks(kunci);`

```text
Pernah ada pertanyaan data di percakapan ini, tetapi sudah lama atau cakupan yang terakhir tidak jelas.
```

### JENIS

Pada `const JENIS = ["data", "bukan_data", "rahasia", "ubah", "aturan", "tidak_ada"] as const;`

```text
---------- permintaan ke Kimi ----------
```

### Panggilan

Pada `type Panggilan = ParamAlat & { alat: NamaAlat; perusahaan: string; banding: (typeof BANDING)[number]; bagi: (t`

```text
perusahaan yang disebut untuk dibandingkan
```

Pada `type Panggilan = ParamAlat & { alat: NamaAlat; perusahaan: string; banding: (typeof BANDING)[number]; bagi: (t`

```text
perusahaannya dijajarkan dengan "dan", tidak dibandingkan
```

Pada `type Panggilan = ParamAlat & { alat: NamaAlat; perusahaan: string; banding: (typeof BANDING)[number]; bagi: (t`

```text
hanya bulan atau perusahaan yang rugi, atau yang untung
```

### bacaIsian

Pada `export function bacaIsian(v: unknown, h: HakBaca, kini: string): { c: Panggilan; periode: PeriodeData[] } | nu`

```text
Isian tombol datang dari peramban, jadi satu nilai saja di luar daftarnya membuat semuanya ditolak.
```

### bacaPilihan

Pada `export function bacaPilihan(isi: string): { jenis: (typeof JENIS)[number]; alat: NamaAlat } | null {`

```text
Keluaran Kimi tidak dipercaya: yang di luar daftar ditolak.
```

### Perusahaan

Pada `type Perusahaan = { id: string; nama: string };`

```text
---------- menjalankan alat ----------
```

### HakBaca

Pada `export type HakBaca = { daftar: Perusahaan[]; bolehGabungan: boolean; aktif: string | null };`

```text
Yang boleh dibaca penanya, dihitung ulang dari basis data.
```

### SumberSesi

Pada `export type SumberSesi = { pengguna: () => Promise<PenggunaSesi | null>; aktif: () => Promise<string | null>;`

```text
pembeda konteks lanjutan: satu sesi masuk
```

### jalankanAlat

Pada `export async function jalankanAlat(sesi: SumberSesi, klien: PrismaClient, alat: NamaAlat, p: ParamAlat, perusa`

```text
Satu alat, satu perusahaan, satu periode. Hak dan perusahaan selalu diperiksa di sini, bukan hanya di awal percakapan.
```

### bacaSaja

Pada `export const bacaSaja = <T,>(kerja: (klien: PrismaClient) => Promise<T>): Promise<T> =>`

```text
Transaksi hanya baca: PostgreSQL sendiri yang menolak tulisan, dan kueri yang lama dihentikan.
```

### SEUMUR

Pada `const SEUMUR = new Set<NamaAlat>(["proyek", "laba_proyek"]);`

```text
Alat proyek menghitung seumur proyeknya bila periodenya tidak disebut.
```

### Tolak

Pada `type Tolak = { alasan: string;`

```text
periode yang mungkin dimaksud
```

Pada `type Tolak = { alasan: string;`

```text
cara baca kalimat waktunya; satu isi bisa dua periode yang dibandingkan
```

### HasilPeriode

Pada `export type HasilPeriode = { xs: PeriodeData[];`

```text
periode sebelum dipecah per bulan atau diberi pembanding
```

### tidakYakin

Pada `const tidakYakin = (w: Waktu): Tolak => ({ alasan: w.calon?.length ? "Waktunya bisa dibaca lebih dari satu car`

```text
Tombolnya hanya cara baca kalimat itu sendiri. Periode umum yang tidak ditanya tidak ditawarkan.
```

### pilihPeriode

Pada `export function pilihPeriode(c: Panggilan, w: Waktu, kini: string): HasilPeriode {`

```text
Periode yang dipakai alat, dari yang paling lama, dibaca dari tulisan penanya. Bila tidak cocok dengan kemampuan
alatnya, hasilnya penolakan beserta periode yang bisa: tidak ada periode pengganti yang dipakai diam-diam.
```

### pilihPeriode > mulaiNanti

Pada `const mulaiNanti = c.alat === "proyek" && /^(jumlah|kontrak|anggaran|margin|margin_persen)$/.test(c.fokus);`

```text
acara yang mulai bulan depan sudah tercatat; transaksi dan saldonya belum
```

### pilihPeriode > xs > sampai

Pada `` const sampai = x.bentuk === "awal" ? new Date(Date.parse(`${x.dari}T00:00:00Z`) - 86_400_000).toISOString().sl ``

```text
saldo awal tahun sama dengan saldo akhir hari sebelumnya
```

### pilihPeriode

Pada `if (ws.length > 1 && (c.bagi === "perusahaan" || c.daftar)) return { alasan: "Rinciannya hanya bisa kutampilka`

```text
satu tabel hanya untuk satu periode
```

### gabungTotal

Pada `function gabungTotal(w: Waktu, s: string, kini: string): Waktu {`

```text
Beberapa periode bersambung yang diminta totalnya menjadi satu rentang.
```

Pada `return { ...w, periode: [{ ...satu, bentuk: "rentang", induk: satu }], kata: w.kata.map((t, i) => (t.k === "da`

```text
"dan" di antara bulan yang dijumlahkan ikut terpakai
```

### kecil

Pada `const kecil = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);`

```text
---------- menulis jawaban ----------
```

### sebut

Pada `const sebut = (f: Fakta) => {`

```text
"faktur belum lunas 14 faktur" ditulis "14 faktur belum lunas"
```

### selisih > beda

Pada `const beda = D(baru.angka).minus(lama.angka), rugi = baru.angka < 0 || lama.angka < 0, arah = beda.gt(0) ? (ru`

```text
"naik" di sebelah angka rugi mudah disalahartikan sebagai ruginya yang naik
```

### selisih > persen

Pada `` const persen = lama.angka > 0 ? ` (${format(beda.abs().div(lama.angka).mul(100).toDecimalPlaces(1))}%)` : ""; ``

```text
persentase dari dasar nol atau minus menyesatkan, jadi hanya disebut bila dasarnya untung
```

### HasilAlat

Pada `type HasilAlat = { kalimat: string[]; catatan: string[]; tabel?: TabelLeo; sumber: { label: string; href: stri`

```text
ukuran, dasar, tanggal, dan perusahaan, tanpa angkanya
```

Pada `type HasilAlat = { kalimat: string[]; catatan: string[]; tabel?: TabelLeo; sumber: { label: string; href: stri`

```text
ada angka yang bisa ditampilkan
```

### kerjakan > perBulan

Pada `const perBulan = !perPt && c.bagi === "bulan" && jalan.length > 2;`

```text
per bulan: tautannya untuk seluruh rentang, bukan bulan terakhirnya saja
```

### kerjakan

Pada `if (waktunya.bawaan && sifat.waktu === "rentang" && !SEUMUR.has(c.alat)) catatan.push("Periodenya tidak disebu`

```text
tahun berjalan hanya dipakai bila penanya memang tidak menyebut waktu, dan itu dikatakan
```

### kerjakan > terang

Pada `const terang = (label: string) => {`

```text
Tiap angka menyebut dasarnya. Nama dan status yang menyaring ikut disebut bila labelnya belum memuatnya.
```

### kerjakan

Pada `if (perPt || ((hasil.length > 2 || c.syarat) && c.bagi === "bulan")) {`

```text
per bulan atau per perusahaan: sebut yang paling atas, lalu tabelnya
```

### kerjakan > barisnya

Pada `const barisnya = perPt ? [...xs.map((x) => [x.nama, x.teks]), ...(c.antara ? hasil.filter((x) => !xs.some((y) `

```text
tabel bulan urut waktu dan lengkap; bulan tanpa transaksi tetap tampak
```

### kerjakan > kosongnya

Pada `const kosongnya = perPt ? hasil.filter((x) => !xs.some((y) => y.nama === x.label)).map((x) => x.label) : [], b`

```text
perusahaan yang ditanyakan tetapi tidak punya transaksi ikut disebut, supaya "terkecil" tidak menyesatkan
```

### kerjakan > kena

Pada `const kena = isi.filter((x) => (c.syarat === "rugi" ? x.nilai < 0 : x.nilai > 0)), apa = perPt ? "perusahaan" `

```text
semua yang rugi (atau untung) disebut menurut urutan waktunya, tidak hanya yang paling besar
```

### kerjakan > banyaknya

Pada `const banyaknya = c.alat === "proyek" && c.fokus === "jumlah";`

```text
yang ditanya acara apa saja: banyaknya dulu, baru nilainya
```

### kerjakan

Pada `` if (polos || (c.cari && xs.length === 1)) return { kalimat: [angka, ...(xs.length > 5 ? [`Yang tampil 5 dari $ ``

```text
satu nama yang dicari sudah terjawab oleh angkanya
```

### kerjakan > hitungan

Pada `const hitungan = REKANAN.has(c.alat) && c.fokus.startsWith("jumlah_"), pendamping = akhir.isi.pendamping.filte`

```text
"berapa klien yang belum bayar" meminta banyaknya, jadi rupiahnya tidak ikut
```

### Cocok

Pada `type Cocok = Map<JenisNama, { nama: string; pt?: string }[]>;`

```text
---------- nama ----------
```

### ALAT_NAMA

Pada `const ALAT_NAMA: [JenisNama, NamaAlat[]][] = [["klien", ["piutang", "penjualan"]], ["vendor", ["utang", "pembe`

```text
Alat yang dipakai untuk memeriksa hak membaca nama jenis itu.
```

### CARI_SENDIRI

Pada `const CARI_SENDIRI = new Set<NamaAlat>(["rancangan", "vendor_barang", "saldo_kas"]);`

```text
Alat yang mencari namanya sendiri dan mengaku bila tidak ada.
```

### sekata

Pada `const sekata = (nama: string, cari: string) => { const utuh = pecahNama(nama); return pecahNama(cari).every((k`

```text
Potongan nama baru dipercaya sejak lima huruf: "jam" tidak berarti Jamuan, "kira" tidak berarti Kirana.
```

### bacaNama

Pada `async function bacaNama(klien: PrismaClient, pengguna: PenggunaSesi, h: HakBaca, cari: string): Promise<Cocok>`

```text
Mencari satu nama di semua jenis yang boleh dibaca penanya.
```

### KATA_UMUM

Pada `const KATA_UMUM = new Set("production productions produksi event events organizer eo music musik food foods me`

```text
Kata di nama perusahaan yang juga kata sehari-hari atau nama jenis usaha. Sendirian, kata ini tidak menunjuk perusahaan mana pun.
```

### sebutPerusahaan

Pada `function sebutPerusahaan(kata: Waktu["kata"], h: HakBaca): Map<number, string> {`

```text
Kata di pertanyaan yang menyebut perusahaan sendiri, misalnya "SMARA" atau "d'pro".
```

### sebutPerusahaan > pendek

Pada `const pendek = nama[0]?.length === 1 ? 4 : 5, awalan = (k: string, n: number) => k.length >= n && utuh.startsW`

```text
"dpro" cukup empat huruf karena huruf depannya sendiri sudah khas; "saha" belum tentu Sahara
```

### Calon

Pada `type Calon = { c: Panggilan; nama: string[]; w: Waktu; ragu?: boolean; mirip?: boolean };`

```text
---------- tafsir ----------
```

### isianDari

Pada `function isianDari(c: Panggilan, hp: Exclude<HasilPeriode, Tolak>, h: HakBaca): IsianData {`

```text
Isian tombol: semua yang tadinya bawaan ditulis tegas, supaya artinya tidak berubah saat ditekan.
```

### cakupanDari

Pada `const cakupanDari = (x: Siap, h: HakBaca): Cakupan => ({ panggilan: x.c.perusahaan === "aktif" && !x.c.antara `

```text
Perusahaannya ditulis dengan id, supaya tidak ikut berganti saat penanya berpindah perusahaan.
```

### susunPilihan

Pada `async function susunPilihan(sesi: SumberSesi, klien: PrismaClient, h: HakBaca, calon: Calon[], kini: string, k`

```text
Paling banyak tiga tombol. Tiap tafsir dijalankan dulu, jadi yang ditawarkan pasti punya angka.
```

### jawabSiap

Pada `simpanKonteks(kunci, { cakupan: siap.map((x) => cakupanDari(x, h)), dasar });`

```text
yang diingat periode yang ditanya, sebelum dipecah per bulan atau ditambah pembandingnya
```

### bacaTercatat

Pada `async function bacaTercatat(pengguna: PenggunaSesi, h: HakBaca, panggilan: Panggilan[], kerja: (klien: PrismaC`

```text
Catatan wajib tersimpan sebelum datanya dibaca; isinya hanya alat dan perusahaan, tanpa isi percakapan.
```

### jenisCari

Pada `const jenisCari = (c: Pick<Panggilan, "alat" | "fokus">): JenisNama | undefined => ({ laba_rugi: "akun", piuta`

```text
Jenis nama yang dicari satu panggilan.
```

### jawabIsian

Pada `export async function jawabIsian(sesi: SumberSesi, isian: unknown, kini = hariIniWib()): Promise<JawabanData |`

```text
Tombol tafsir ditekan: isiannya diperiksa lalu dijalankan, tanpa Kimi dan tanpa membaca kalimat.
```

### tautanBila

Pada `const tautanBila = (pengguna: PenggunaSesi, hak: readonly string[], label: string, href: string) => (hak.every`

```text
---------- kalimat menjadi angka ----------
```

### halamanAlat

Pada `function halamanAlat(pengguna: PenggunaSesi, h: HakBaca, alat: NamaAlat, w: Waktu, kini: string) {`

```text
Halaman alatnya, tanpa menjalankan alat itu, dan hanya bagi yang boleh membukanya.
```

### waktuPas

Pada `const waktuPas = (b: Terbaca, w: Waktu, x: Kalimat, warisan = false): boolean => {`

```text
Banyaknya waktu di kalimat harus sama dengan yang dibutuhkan bentuknya; satu waktu yang tidak terpakai membatalkannya.
```

Pada `if (n === 1 && b.isi.every((i) => !i.waktu && (SIFAT[i.alat].waktu === "titik" ? w.periode[0].bentuk === "rent`

```text
"utang september sampai desember" dan "laba per februari": keadaan punya satu tanggal, gerak punya awal dan akhir
```

Pada `if (n === 1 && b.isi.some((i) => i.bagi === "bulan") && w.periode[0].dari.slice(0, 7) === w.periode[0].sampai.`

```text
"terbesar bulan ini bulan apa": satu bulan tidak punya bulan yang dibandingkan
```

### ujung

Pada `const ujung = (p: SatuWaktu): string => (p.bentuk === "sampai" ? [p.sampai, p.penuh ?? "", p.induk.penuh ?? p.`

```text
Akhir yang ditulis penanya, walau belum tiba: "sampai akhir bulan ini" berakhir tanggal 31.
```

### tambahTahun

Pada `const tambahTahun = (iso: string, n: number): string => {`

```text
Tanggal yang sama beberapa tahun kemudian; akhir bulan tetap akhir bulan.
```

### terdekat

Pada `function terdekat(w: Waktu, kini: string): Waktu[] {`

```text
Jatuh tempo pada bulan tanpa tahun: tahun yang bulannya paling dekat dengan hari ini, ke depan atau ke belakang. Yang sama jauh dikembalikan dua-duanya.
```

### waktuUntuk

Pada `function waktuUntuk(i: Isi, w: Waktu, kini: string): Waktu | null {`

```text
Waktu menurut arti bentuknya. null bila waktu itu tidak bisa berarti satu hal saja.
```

### waktuUntuk > akhir

Pada `const akhir = ujung(p), dari = p.bentuk === "sampai" || (i.waktu === "mau" && p.dari < kini && !(p.terdekat &&`

```text
"yang harus dibayar oktober" di bulan Desember: Oktober yang baru lewat, jadi seluruh bulannya
```

### POTONG

Pada `const POTONG = (x: Kalimat, dari: number, sampai = x.tok.length): Kalimat => { const tok = x.tok.slice(dari, s`

```text
---------- pertanyaan susulan ----------
```

### YANG_DITUNJUK

Pada `const YANG_DITUNJUK: Record<string, JenisNama> = { acara: "acara", klien: "klien", vendor: "vendor", barang: "`

```text
Yang ditunjuk "itu": "acara itu" hanya sah bila pertanyaan sebelumnya memang soal satu acara.
```

### Rujukan

Pada `type Rujukan = {`

```text
kalimat tanpa kata tunjuknya
```

Pada `type Rujukan = {`

```text
"acara itu" dan sejenisnya
```

### NYA_BIASA

Pada `const NYA_BIASA = new Set("punya hanya biasanya akhirnya sebenarnya seharusnya harusnya semestinya mestinya ru`

```text
Berakhiran "nya" tetapi memang satu kata. Kata lain yang berakhiran "nya" selalu dianggap menunjuk ke pertanyaan sebelumnya.
```

### KATA_SEBAB

Pada `const KATA_SEBAB = new Set("kenapa mengapa knp kok bisa jadi turun naik menurun meningkat anjlok merosot jeblo`

```text
Kata tanya sebab dan arah. Kalimatnya tetap ditolak, tetapi tanpa kata ini ukuran dan cakupannya bisa dibaca untuk susulannya.
```

### bacaRujukan

Pada `function bacaRujukan(x: Kalimat, w: Waktu, jenisLalu?: JenisNama): Rujukan {`

```text
Memisahkan kata tunjuk ("itu", "tadi", "yang sama") dan benda yang ditunjuknya dari kalimat.
```

Pada `if (berNya(w.kata[t.a].k) && jenisLalu && YANG_DITUNJUK[t.k] === jenisLalu) { jenis.push(YANG_DITUNJUK[t.k]); `

```text
"acaranya" sesudah "laba Kirana Expo" acara itu; sesudah "laba SMARA" acara-acara milik SMARA
```

### Susulan

Pada `type Susulan = {`

```text
kalimat utuh sesudah yang diwarisi ditulis kembali
```

### TENTANG_BENDA

Pada `const TENTANG_BENDA: ReadonlySet<string> = new Set(["stok", "vendor_barang", "rancangan", "menunggu_persetujua`

```text
Alat yang menjawab tentang benda atau dokumen, tidak tentang keuangan perusahaan.
```

### gantiSatuHal

Pada `function gantiSatuHal(x: Kalimat, w: Waktu, lalu: Warisan, kini: string): { c: Panggilan; w: Waktu } | null {`

```text
"kalau bulan lalu?", "kalau SMARA?", "per bulan?", "terkecil?": mengubah satu hal, selebihnya sama dengan pertanyaan sebelumnya.
```

### gantiSatuHal > [p]

Pada `const [p] = lama.periode;`

```text
"bulan lalu" sesudah "laba oktober" bisa September atau November; yang ditawarkan menurut hari ini, dan tombolnya menulis bulannya
```

### gantiSatuHal

Pada `if (urut) return (c.daftar || c.bagi !== "tidak") && !c.syarat && c.fokus !== "rugi" ? { c: { ...c, urut: urut`

```text
sesudah "bulan yang rugi", "yang terbesar" bisa rugi terbesar, bisa laba terbesar
```

### wariskan

Pada `function wariskan(r: Rujukan, w: Waktu, lalu: Warisan): Susulan | null {`

```text
"omzetnya?", "kalau biaya november?", "piutangnya berapa?": ukurannya baru, sedangkan perusahaan, nama, waktu, dasar, dan
pembagiannya diambil dari pertanyaan sebelumnya. Kalimatnya disusun utuh lalu dicocokkan lagi ke daftar bentuk, jadi yang
tidak punya bentuk ("saldo kas acara Kirana Expo") tidak bisa dijawab. null berarti warisannya tidak bisa dipakai utuh.
```

### wariskan > menyambung

Pada `const menyambung = /^(?:yang|jatuh tempo|harus|akan)(?: |$)/.test(x.s) && REKANAN.has(c.alat);`

```text
"yang jatuh tempo minggu ini?" sesudah utang
```

### wariskan

Pada `if (!pakaiW && lalu.periode.length && b.isi.some((i) => SIFAT[i.alat].waktu !== SIFAT[c.alat].waktu && (SIFAT[`

```text
keadaan satu tanggal atau rentang jatuh tempo tidak bisa menjadi periode laba, dan sebaliknya saldo tidak punya jatuh tempo
```

Pada `if (b.isi.some((y) => y.alat !== c.alat && (TENTANG_BENDA.has(c.alat) || (c.daftar && (REKANAN.has(c.alat) || `

```text
"marginnya?" sesudah stok atau rancangan menunjuk bendanya, dan "utangnya?" sesudah daftar klien menunjuk kliennya
```

Pada `if (c.daftar) { if (!(REKANAN.has(c.alat) && REKANAN.has(i.alat) && i.fokus === "total") || pakaiW) return nul`

```text
utang dan piutang berpasangan: "terus piutangnya?" sesudah utang yang jatuh tempo minggu ini tetap yang jatuh tempo minggu ini
```

### waktuTertulis

Pada `const waktuTertulis = (lalu: Warisan, w: Waktu, pakaiW: boolean): Waktu => (pakaiW ? w : { ...waktuDari(lalu.p`

```text
Waktu pertanyaan sebelumnya, seolah-olah ditulis lagi.
```

### SATU_AKUN

Pada `const SATU_AKUN = "biaya: satu akun";`

```text
Bentuk yang isinya hanya nama jenis biaya, jadi paling mudah tertukar dengan kalimat lain.
```

### jawabBentuk

Pada `export async function jawabBentuk(sesi: SumberSesi, kalimat: string, kini = hariIniWib()): Promise<JawabanData`

```text
Menjawab kalimat yang ada di daftar bentuk, dan menolak yang tidak pernah boleh dijawab. Tidak memakai Kimi.
null berarti kalimatnya di luar daftar.
```

### jawabBentuk > waktuItu

Pada `let waktuItu = "";`

```text
"di bulan yang sama" menunjuk seperti "di bulan itu"; waktunya selalu diambil dari cakupan yang diingat
```

### jawabBentuk > lambang

Pada `const lambang = [...tanya.toLowerCase().matchAll(/([\p{L}\d]*)\s*[+&=<>*]\s*([\p{L}\d]*)/gu)], utuh = (b: Terb`

```text
"omzet + SMARA": tanda hubung hilang saat kalimat dipecah menjadi kata, jadi hanya boleh berada di dalam nama ("Andi & Sari")
```

### jawabBentuk > bacaBertumpuk

Pada `async function bacaBertumpuk(pakai: (k: string) => boolean): Promise<{ bertumpuk: Bacaan[]; lebihPanjang: bool`

```text
"piutang SMARA Wedding Organizer": nama tercatat yang memuat nama perusahaan sendiri. Nama terpanjang yang cocok menang.
```

### jawabBentuk > bacaBertumpuk > namaPenuh

Pada `const namaPenuh = h.daftar.some((p) => p.id === pt.get(run[0]) && polos(p.nama) === polos(kata.join(" ")));`

```text
"laba SMARA" tetap perusahaannya walau ada acara "SMARA Night"; "piutang SMARA" bisa piutang ke klien bernama itu
```

### jawabBentuk > mentah

Pada `const mentah = w.kata.map((t) => t.k), diDalamK = (i: number) => x.tok.some((t) => /^[KPS]$/.test(t.k) && t.a `

```text
Yang menunjuk ke pertanyaan sebelumnya dibaca dari kata aslinya, supaya kata tunjuk yang tidak dikenal polanya pun tetap terhitung
```

### jawabBentuk > golongkan

Pada `function golongkan(y: Kalimat, tumpuk: Bacaan[], panjang: boolean) {`

```text
Bacaan kalimatnya sendiri, dan apakah kalimat itu bergantung pada pertanyaan sebelumnya.
```

### jawabBentuk > teruskan

Pada `async function teruskan(g: Golongan, pakai: (k: string) => boolean = semuaKata): Promise<Calon[]> {`

```text
Isi tombol susulan: ukuran, nama, perusahaan, dan waktu yang tidak ditulis diambil dari tiap cakupan yang diingat.
```

Pada `if (!g.berWaktu && !waktuItu && l.periode.length && SIFAT[l.panggilan.alat].waktu === "rentang") calon.push(..`

```text
"saldo kasnya?" sesudah "laba oktober": saldo akhir Oktober atau saldo sekarang
```

### jawabBentuk > ditolak

Pada `async function ditolak(j: JawabanData | null): Promise<JawabanData | null> {`

```text
Mengingat cakupan kalimat data yang tidak berujung angka. Yang cakupannya tidak jelas dilupakan, supaya tidak ada tombol yang menebak.
```

### jawabBentuk > sambungan

Pada `const sambungan = g.bacaan.length > 0 || (BENDA.test(s) && (menunjuk || berAkhiran)) || (/(?<=^| )[WP](?= |$)/`

```text
"kalau oktober?" atau "labanya berapa" tanpa pertanyaan sebelumnya yang jelas: diminta lengkap, tidak ditebak
```

### jawabBentuk > susunCalon

Pada `async function susunCalon(semua: Bacaan[]): Promise<{ tolak: JawabanData } | { calon: Calon[]; kedua?: Isi; se`

```text
Bacaan menjadi panggilan: nama diperiksa ke data, waktu disesuaikan dengan arti bentuknya.
```

### jawabBentuk > susunCalon > lepas

Pada `const lepas = (i: number) => !!kataAsal[i] && !kataAsal[i].pakai && NETRAL.has(kataAsal[i].k);`

```text
"piutang Halo Nusantara": kata sapaan yang menempel bisa bagian dari nama yang tercatat
```

### jawabBentuk > susunCalon

Pada `if (!harusTercatat && pt.has(b.nama[0] - 1)) {`

```text
"piutang Tapussa Jaya": menempel pada nama perusahaan, jadi mungkin satu nama utuh. "Jaya" saja tidak cukup untuk dianggap klien lain
```

Pada `if (REKANAN.has(i.alat) && /^(total|akan_jatuh_tempo)$/.test(i.fokus) && !i.daftar && p?.bentuk === "sampai" &`

```text
"utang (yang harus dibayar) sampai akhir bulan ini": yang jatuh tempo mulai hari ini, ditambah yang sudah lewat
```

Pada `if (isi.jenis === "acara" && nama.length === 1 && !nama[0].toLowerCase().includes(cari.toLowerCase())) c.cari `

```text
"expo kirana": halaman acara mencari potongan yang berurutan, jadi dipakai ejaan yang tercatat
```

### jawabBentuk > susunCalon > milik

Pada `const milik = [...new Set(dipakai.map((n) => n.pt))];`

```text
acara milik satu perusahaan: angkanya diambil dari pemiliknya, dan nama perusahaannya ditulis di jawaban
```

### jawabBentuk > diwarisi

Pada `let diwarisi = !!lalu && !g.susulan && !g.lengkap && !g.berPt && lalu.cakupan.some((q) => !!q.panggilan.cari |`

```text
"utang berapa" sesudah "laba SMARA": bisa pertanyaan baru, bisa masih soal SMARA. Dua-duanya ditawarkan bila angkanya memang berbeda
```

### jawabBentuk > mirip

Pada `const mirip = calon.filter((y) => y.mirip).length;`

```text
susulan tidak pernah langsung menjadi angka, sepasti apa pun bacaannya
```

### jawabBentuk

Pada `if (!g.susulan && !alasan && ada.length === 1 && ada[0].siap.c === satu.c && !satu.ragu && !(mirip && tunjuk) `

```text
tafsir lain tidak punya angka, jadi yang tersisa hanya arti kalimatnya sendiri
```

### kataNama

Pada `const kataNama = (k: string) => /\p{L}{3}/u.test(k) && !KOSAKATA.has(k) && !KOSAKATA.has(k.replace(/(?<=.{3})n`

```text
Kata yang bisa membedakan satu nama; "biayanya" dan "terus" bukan nama siapa pun.
```

### polos

Pada `const polos = (n: string) => pecahNama(n).filter((k) => !/^(pt|cv|ud)$/.test(k)).join(" ");`

```text
Nama tanpa bentuk badan usahanya: "CV Tapussa Jaya" dan "tapussa jaya" sama.
```

### rentetan

Pada `function rentetan(pt: Map<number, string>): number[][] {`

```text
Nomor kata nama perusahaan, dikelompokkan per sebutan yang bersambung.
```

### PAJAK

Pada `const PAJAK = /(?<!\btahun )\bfiskal\b|\b(?:kena|sebelum|sesudah|setelah) pajak\b/;`

```text
Laba menurut pajak tidak dihitung aplikasi. "tahun fiskal 2026" hanya sebutan tahun.
```

### jawabData

Pada `export async function jawabData(sesi: SumberSesi, t: TanyaData, kini = hariIniWib()): Promise<JawabanData | nu`

```text
Kalimat di luar daftar bentuk: tidak pernah menjadi angka. null berarti ini bukan pertanyaan data, jadi dijawab lewat jalur panduan.
```

Pada `if (menyentuhSandi(t.tanya)) return { teks: TETAP.rahasia, cara: "data: rahasia" };`

```text
soal sandi dan masuk akun tidak pernah dikirim
```

### sesiPermintaan

Pada `export const sesiPermintaan = (pengguna: () => Promise<PenggunaSesi | null>): SumberSesi => ({ pengguna, aktif`

```text
Sumber sesi sungguhan untuk rute; uji memakai penggantinya.
```
