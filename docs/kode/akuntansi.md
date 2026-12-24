# Catatan kode: akuntansi

## src/app/(aplikasi)/aset-tetap/[id]/lepas/page.tsx

### HalamanLepasAset > [akunKas, akunLabaRugi]

Pada `const [akunKas, akunLabaRugi] = await Promise.all([`

```text
Dokumen anak (D1 §7.4 butir 3): jurnal pelepasan milik perusahaan aset, jadi akun kas dan akun laba/rugi yang
ditawarkan milik perusahaan itu atau bersama, apa pun lingkupnya. Server memeriksa ulang (pastikanAkunMilik).
```

### HalamanLepasAset

Pada `lingkup.perusahaanId !== aset.perusahaanId ? (`

```text
perusahaan aset tampil bila berbeda dari lingkup (mis. gabungan); lingkup yang sama tetap seperti dulu
```

## src/app/(aplikasi)/aset-tetap/baru/page.tsx

### HalamanAsetTetapBaru > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Dokumen akar (D1 §7.4 butir 2, KONTRAK-TAMBAHAN P18): lingkup satu perusahaan = akun milik perusahaan itu atau
bersama; gabungan dan lingkup arsip = semua akun, yang berpemilik diberi akhiran kode. Server tetap memvalidasi.
```

### HalamanAsetTetapBaru > [daftarAkun, semuaPerusahaan]

Pada `db.akun.findMany({ where: { kelompok: false, ...(p ? saringMilikAtauBersama(p) : { OR: [{ perusahaanId: null }`

```text
gabungan dan lingkup arsip: akun milik perusahaan arsip tidak ditawarkan, karena pasti ditolak server (tinjauan P18 R3)
```

### HalamanAsetTetapBaru

Pada `{lingkup.perusahaanId === PERUSAHAAN_UTAMA && p ? (`

```text
pola formulir akar halaman lama (KONTRAK-TAMBAHAN): utama hanya isian tersembunyi supaya tampilan peran lama
tetap sama; lingkup lain bidang baca saja; gabungan dan lingkup arsip pilihan wajib
```

## src/app/(aplikasi)/aset-tetap/page.tsx

### HalamanAsetTetap > { perusahaanId }

Pada `const { perusahaanId } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4, §8.4): satu perusahaan = asetnya saja; gabungan = kueri lama + kolom Perusahaan
```

## src/app/(aplikasi)/aset-tetap/penyusutan/page.tsx

### HalamanPenyusutan > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §4.4, §8.4): daftar dan aksi penyusutan hanya untuk aset perusahaan lingkup; gabungan =
semua aset, satu jurnal per perusahaan, dengan kolom Perusahaan
```

## src/app/(aplikasi)/buku-besar/alokasi-proyek/page.tsx

### HalamanAlokasiBiayaProyek

Pada `export default async function HalamanAlokasiBiayaProyek() {`

```text
Alokasi Biaya Proyek (tahap 3, KEBIJAKAN-AKUNTANSI.md "Dimensi proyek"). Memindahkan biaya yang sudah tercatat tanpa
proyek di satu akun beban ke beberapa proyek lewat satu jurnal JU-ALB, dengan alur persetujuan. Pilihan akun
menampilkan biaya tanpa proyek tahun berjalan sebagai batas atas.
```

## src/app/(aplikasi)/buku-besar/antar-perusahaan/baru/page.tsx

### kelompokkan

Pada `function kelompokkan(daftar: Pilihan[], perusahaan: RingkasPerusahaan[]) {`

```text
Pilihan dikelompokkan: "Bersama" (tanpa pemilik) lalu satu kelompok per perusahaan (kode). Kelompok kosong dibuang.
```

### HalamanAntarPerusahaanBaru

Pada `export default async function HalamanAntarPerusahaanBaru() {`

```text
Formulir Transaksi Antar Perusahaan (D1 §7.2). Pemberi mengikuti pola dokumen akar (KolomPerusahaan: baca saja di
lingkup satu perusahaan, pilihan wajib di gabungan). Penerima selalu pilihan wajib (KolomPerusahaan selaluPilih,
kontrak P24) tanpa bawaan, supaya tidak sama dengan pemberi. Akun dan event dikelompokkan per perusahaan; server
memeriksa pemiliknya terhadap perusahaan yang dipilih.
```

### HalamanAntarPerusahaanBaru > pf

Pada `const pf = perusahaanFormulir(lingkup);`

```text
lingkup perusahaan arsip diperlakukan seperti gabungan (tinjauan P17 butir 4)
```

### HalamanAntarPerusahaanBaru > [semuaPerusahaan, akun, proyek, akunAp]

Pada `akunAntarPerusahaan(db).then(`

```text
akun yang ada tetapi tidak sah membuat aksi menolak dengan pesan yang sama; di sini ditampilkan sebagai peringatan
```

### HalamanAntarPerusahaanBaru > idAkunAp

Pada `const idAkunAp = new Set([akunAp.piutang?.id, akunAp.hutang?.id].filter((x): x is string => !!x));`

```text
akun antar perusahaan ditambahkan sistem, jadi tidak ditawarkan sebagai akun lawan
```

### HalamanAntarPerusahaanBaru

Pada `<KolomPerusahaan lingkup={{ perusahaanId: null, perusahaan: null, bolehGabungan: lingkup.bolehGabungan }} daft`

```text
penerima tanpa bawaan (lingkup dikosongkan) supaya tidak otomatis sama dengan pemberi
```

## src/app/(aplikasi)/buku-besar/antar-perusahaan/page.tsx

### HalamanAntarPerusahaan

Pada `export default async function HalamanAntarPerusahaan({ searchParams }: { searchParams: Promise<Record<string, `

```text
Daftar Transaksi Antar Perusahaan (D1 §7.2). Lingkup satu perusahaan menampilkan transaksi yang perusahaan itu
menjadi pemberi ATAU penerima; gabungan menampilkan semua. Hapus lewat hapusDokumen("antarPerusahaan") membalik
kedua jurnalnya.
```

## src/app/(aplikasi)/buku-besar/arus-kas/page.tsx

### HalamanArusKas > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4 butir 4). Subjudul diawali nama perusahaan atau "Gabungan {n} perusahaan", kecuali di
utama supaya tampilan peran lama tetap sama (penyimpangan P17).
```

## src/app/(aplikasi)/buku-besar/jurnal/baru/page.tsx

### HalamanJurnalBaru > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Dokumen akar (D1 §7.4 butir 2, §8.4): lingkup satu perusahaan = akun milik perusahaan itu atau bersama dan
proyeknya; gabungan = semua, yang berpemilik diberi akhiran kode perusahaan. Server tetap memvalidasi (P13).
```

### HalamanJurnalBaru > p

Pada `const p = perusahaanFormulir(lingkup);`

```text
lingkup perusahaan arsip diperlakukan seperti gabungan (tinjauan P17 butir 4)
```

### HalamanJurnalBaru

Pada `{p === PERUSAHAAN_UTAMA ? (`

```text
utama: hanya isian tersembunyi supaya formulir peran lama tetap sama (penyimpangan P17); lingkup lain dan
gabungan: KolomPerusahaan (pilihan wajib di gabungan, supaya Pemilik bisa mencatat lagi)
```

## src/app/(aplikasi)/buku-besar/jurnal/page.tsx

### HalamanJurnal > { perusahaanId }

Pada `const { perusahaanId } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4): satu perusahaan = jurnal miliknya; gabungan = kueri lama dengan lencana perusahaan
```

## src/app/(aplikasi)/buku-besar/laba-rugi/page.tsx

### HalamanLabaRugi > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4 butir 4, §8.4; R15): proyek dan jurnal perusahaan lingkup. Subjudul diawali nama
perusahaan atau "Gabungan {n} perusahaan", kecuali di utama supaya tampilan peran lama tetap sama.
```

## src/app/(aplikasi)/buku-besar/mutasi/page.tsx

### HalamanBukuBesarMutasi > { perusahaanId: p }

Pada `const { perusahaanId: p } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §8.4): akun milik perusahaan itu atau bersama, dan mutasi hanya dari jurnal perusahaan itu
sehingga saldo berjalan akun bersama = saldo di buku perusahaan lingkup. Gabungan = semua jurnal.
```

### HalamanBukuBesarMutasi > isian

Pada `const isian = daftarBaris.reduce<(typeof daftarBaris[number] & { runningBalance: number })[]>((acc, l) => {`

```text
saldo berjalan: akumulasi tanpa mutasi variabel luar (aturan lint react-hooks/immutability)
```

## src/app/(aplikasi)/buku-besar/neraca-saldo/page.tsx

### HalamanNeracaSaldo > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4 butir 4). Subjudul diawali nama perusahaan atau "Gabungan {n} perusahaan", kecuali di
utama supaya tampilan peran lama tetap sama (penyimpangan P17).
```

### HalamanNeracaSaldo > daftarAkun > include

Pada `include: { barisJurnal: { where: { jurnal: { tanggal: { gte: periode.dari, lte: periode.sampai }, sumber: { no`

```text
neraca saldo sebelum penutupan: jurnal penutup tahun (JU-TUTUP) tidak disertakan
```

### HalamanNeracaSaldo > dasar

Pada `const dasar: BarisNeraca[] = daftarAkun.map((a) => {`

```text
Saldo akun rinci dari jurnalnya; akun kelompok = jumlah seluruh keturunannya
```

## src/app/(aplikasi)/buku-besar/neraca/page.tsx

### HalamanNeraca > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4 butir 4). Subjudul diawali nama perusahaan atau "Gabungan {n} perusahaan", kecuali di
utama supaya tampilan peran lama tetap sama (penyimpangan P17).
```

## src/app/(aplikasi)/buku-besar/pajak/page.tsx

### peringatanAkun

Pada `const peringatanAkun = (perusahaanId: string, nama: string) => (`

```text
Tautan langsung ke isian pajak perusahaan itu, karena akun pajak sekarang diatur per perusahaan (tinjauan P19 temuan 4).
```

### TabelMasaPajak

Pada `function TabelMasaPajak(p: { r: RingkasanPajak; pengaturan: PengaturanPajak; perusahaanId: string; namaPerusah`

```text
Tabel per masa pajak SATU perusahaan. Tombol Catat mengirim perusahaanId tersembunyi, jadi angka di konfirmasi
sama dengan yang dibukukan catatPphFinal (pengaturan, omzet, dan tarif perusahaan itu). `namaPerusahaan` hanya
diisi di gabungan, untuk membedakan konfirmasi antar perusahaan. Perusahaan yang diarsipkan (`aktif` false) tidak
mendapat tombol Catat karena catatPphFinal menolaknya; Hapus tetap ada.
```

### HalamanPajak > global

Pada `const global = await ambilPengaturanPerusahaan(db);`

```text
tahun buku global (baris default); pengaturan pajak lain dibaca per perusahaan
```

### HalamanPajakGabungan

Pada `async function HalamanPajakGabungan(p: { tahun: number; navigasiTahun: ReactNode; bolehTulis: boolean; bolehHa`

```text
Lingkup gabungan: ringkasan dijumlah dari semua perusahaan (PPh Final = jumlah PPh Final per perusahaan), lalu satu
tabel per perusahaan yang punya angka pajak tahun itu, ditambah utama. Catat dan Hapus dilakukan per perusahaan.
```

Pada `<CatatanGabungan sampai={sampaiCatatan} />`

```text
saldo antar perusahaan per akhir tahun itu, atau hari ini untuk tahun berjalan (D1 §7.4, KONTRAK-TAMBAHAN P17)
```

### CatatanPajak

Pada `function CatatanPajak({ pphFinalPersen, tautKasKeluar }: { pphFinalPersen: string | null; tautKasKeluar: boole`

```text
Kas Keluar ditaut hanya bagi yang boleh membuka halamannya (kas-keluar.lihat) dan membuat setoran (kas-keluar.buat).
```

## src/app/(aplikasi)/buku-besar/tutup-buku/page.tsx

### HalamanTutupBuku > lewatPengajuan

Pada `const lewatPengajuan = wajibPengajuan(pengguna);`

```text
selain Pemilik/Superadmin, tombol tutup dan buka mengirim pengajuan ke Pemilik (src/lib/pengajuanPerubahan.ts)
```

### [pengaturan, pemetaan, daftarTutupSemua, batasJurnal, teraks > include > rincianPerusahaan

Pada `rincianPerusahaan: {`

```text
urutan tetap antar muat (tinjauan P17): mengikuti urutan perusahaan, lalu kodenya
```

### HalamanTutupBuku > terlihat

Pada `const terlihat = (perusahaanId: string) => !terakses || terakses.includes(perusahaanId);`

```text
Saring per akses (temuan tinjau T2 no. 7): pengguna berakses sebagian hanya melihat laba dan jurnal tutup buku
perusahaan yang boleh ia akses. Laba bersih per tahun dijumlah ulang dari rincian yang terlihat; tutup buku lama
tanpa rincian (milik utama) hanya tampil bila utama boleh diakses.
```

### HalamanTutupBuku > [pratinjauSemua, semuaPerusahaan]

Pada `const [pratinjauSemua, semuaPerusahaan] = await Promise.all([pratinjauTutupBuku(db, tahunDipilih), daftarPerus`

```text
Tutup buku tidak mengikuti lingkup (D1 §7.4, §8.4): pratinjau per perusahaan bersaldo dari pratinjauTutupBuku,
sama dengan yang dibukukan tutupTahun. Ringkasan gabungan tidak dipakai untuk baris karena akun bersama yang
saldonya saling meniadakan antar perusahaan tetap dinolkan di jurnal masing-masing (tinjauan P12 R4).
```

### HalamanTutupBuku > nomorTutup

Pada `const nomorTutup = new Map<string, string>();`

```text
nomor JU-TUTUP per perusahaan; tutup buku lama tanpa rincian memakai TutupBuku.jurnal (milik utama)
```

### HalamanTutupBuku

Pada `{tutup && tutup.rincianPerusahaan.length > 0 && (`

```text
rincian per perusahaan yang tersimpan saat ditutup (D1 §8.4): kode, laba, nomor JU-TUTUP
```

### TabelPenutupan

Pada `function TabelPenutupan({`

```text
Baris jurnal penutup satu perusahaan (pratinjau, atau yang sudah dibuat bila `nomor` ada).
```

## src/app/(aplikasi)/cari/page.tsx

### HalamanCari > term

Pada `const term = normalkanKataCari((await searchParams).q);`

```text
Dinormalkan sekali (larik, byte NUL, panjang). Kueri lama di bawah tetap memakai contains biasa, jadi `%` dan `_`
berlaku sebagai wildcard di kelompok lama seperti sebelum peleburan. Nomor penawaran, faktur, dan penerimaan
(syaratNomorDokumen) serta kartu Pekerjaan & Berkas mencocokkannya apa adanya.
```

### HalamanCari > [akses, aksesBersama]

Pada `const [akses, aksesBersama] = await Promise.all([saringAksesPerusahaan(pengguna), saringAksesAtauBersama(pengg`

```text
Kelompok lama lintas perusahaan, tetapi hanya perusahaan yang boleh diakses pengguna (temuan tinjau T1 no. 1).
Barang dan akun boleh milik bersama (perusahaanId null), jadi yang bersama tetap tampil.
```

### HalamanCari > [sq, so, dov, inv, rcp, ret, po, gr, pinv, pp, pret, ju, daf

Pada `const [sq, so, dov, inv, rcp, ret, po, gr, pinv, pp, pret, ju, daftarPelanggan, daftarPemasok, daftarBarang, d`

```text
Tiap kelompok hasil hanya dikueri bila pemanggil punya hak-lihat modul terkait,
supaya /cari tidak membocorkan dokumen (mis. jurnal & mutasi kas) ke peran yang dilarang.
Kelompok lama tetap lintas perusahaan (DESAIN G12); penawaran, faktur, dan penerimaan juga dicari lewat nomor cetak
(D2 §8.3) dan menaut ke halaman detailnya.
```

### HalamanCari > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Kelompok "Pekerjaan & Berkas" (D7 §3.6): mengikuti lingkup aktif, minimal MIN_KATA_CARI karakter
```

### KartuPekerjaan

Pada `function KartuPekerjaan({`

```text
Kartu ketiga "Pekerjaan & Berkas": hasil cariPekerjaan per jenis, dengan lencana jenis dan perusahaan (gabungan).
```

## src/app/(aplikasi)/crm/dasbor/page.tsx

### HalamanDasborCrm

Pada `export default async function HalamanDasborCrm() {`

```text
Dasbor CRM (D4 §7.2, §7.5): statistik lead menurut lingkup perusahaan (gabungan = penjumlahan).
```

## src/app/(aplikasi)/crm/lead/[id]/konversi/page.tsx

### HalamanKonversiLead

Pada `export default async function HalamanKonversiLead({ params, searchParams }: { params: Promise<{ id: string }>;`

```text
Jadikan pelanggan (D4 §3.7, §7.2): data yang disalin, pelanggan yang mirip (tautkan), dan formulir pelanggan baru.
Lead yang sudah berpelanggan langsung diarahkan (idempoten), ke penawaran baru bila ?lanjut=penawaran. Lanjut ke
penawaran tidak dijalankan bila perusahaan lead bukan perusahaan lingkup aktif atau sudah diarsipkan (tinjauan P32
S1): halaman ini dan detail lead menampilkan keterangannya.
```

### HalamanKonversiLead > penjualPic

Pada `const penjualPic = lead.pic?.karyawan.find((k) => k.perusahaanId === lead.perusahaanId) ?? lead.pic?.karyawan[`

```text
karyawan per perusahaan: penjual = karyawan PIC di perusahaan lead, kalau tidak ada yang pertama (sama dengan aksi)
```

## src/app/(aplikasi)/crm/lead/[id]/page.tsx

### HalamanDetailLead

Pada `export default async function HalamanDetailLead({ params }: { params: Promise<{ id: string }> }) {`

```text
Detail lead (D4 §7.2): kepala dengan tahap dan aksi, kolom kiri (pindah tahap, rincian, dokumen penjualan), kolom
kanan (pengingat tindak lanjut, riwayat aktivitas). Lead terarsip tetap bisa dibuka pemegang lead.lihat, dengan
spanduk arsip; semua formulir ubah disembunyikan. Lead perusahaan lain boleh dibuka (D4 §3.13 no. 5).
```

### HalamanDetailLead > halangan

Pada `const halangan = halanganPenawaranLead(lead.perusahaan, perusahaanFormulir(lingkup));`

```text
Buat penawaran (D4 §3.8): berpelanggan langsung ke formulir; belum lewat konversi bila boleh; selain itu nonaktif.
Formulir penawaran baru hanya menerima lead perusahaan lingkup aktif (tinjauan P32 S1), jadi lead perusahaan
lain atau perusahaan arsip mendapat tombol nonaktif dengan keterangan.
```

## src/app/(aplikasi)/crm/lead/[id]/ubah/page.tsx

### HalamanUbahLead

Pada `export default async function HalamanUbahLead({ params }: { params: Promise<{ id: string }> }) {`

```text
Ubah lead (D4 §7.2, §3.4). Tanpa tahap dan perusahaan. PIC yang sudah tidak memenuhi syarat tetap tampil
"(nonaktif)" dan dikirim kosong (PIC tetap); sumber yang sudah dihapus dari daftar tetap bisa dipertahankan.
```

## src/app/(aplikasi)/crm/lead/baru/page.tsx

### HalamanLeadBaru

Pada `export default async function HalamanLeadBaru({ searchParams }: { searchParams: Promise<{ perusahaan?: string `

```text
Lead baru (D4 §7.2, §3.13 no. 3). Tahap dan sumber bergantung perusahaan, jadi gabungan (dan lingkup arsip) memilih
perusahaan lebih dulu lewat ?perusahaan=; ?pilih=1 menampilkan pilihan lagi. Aksi tetap memakai
perusahaanDokumenBaru atas isian tersembunyi perusahaanId.
```

## src/app/(aplikasi)/crm/lead/page.tsx

### satu

Pada `const satu = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim() || undefined : undefined)`

```text
Daftar lead (D4 §7.2, §3.10): saringan tahap, status, sumber, PIC, tag, urutan, dan arsip (hanya lead.hapus),
menurut lingkup perusahaan. Gabungan menambah kolom perusahaan.
```

## src/app/(aplikasi)/crm/page.tsx

### HalamanCrm

Pada `export default async function HalamanCrm() {`

```text
/crm mengalihkan ke dasbor CRM (DESAIN R2).
```

## src/app/(aplikasi)/crm/pengaturan/page.tsx

### HalamanPengaturanCrm

Pada `export default async function HalamanPengaturanCrm({ searchParams }: { searchParams: Promise<{ perusahaan?: st`

```text
Pengaturan CRM per perusahaan (D4 §7.2, §3.2, DESAIN R3): tahap pipeline (ubah nama dan jenis, geser, hapus,
tambah) dan sumber lead (tambah, hapus). ?perusahaan= memilih perusahaan aktif; kosong = lingkup aktif, gabungan =
perusahaan pertama. Invarian tahap diperiksa ulang di server (periksaInvarianTahap).
```

### HalamanPengaturanCrm > terakses

Pada `const terakses = await idPerusahaanTerakses();`

```text
hanya perusahaan yang boleh diakses pengguna; id lain diperlakukan sama dengan id tak dikenal (temuan tinjau T1 no. 1)
```

## src/app/(aplikasi)/crm/pipeline/page.tsx

### MAKS_KARTU

Pada `const MAKS_KARTU = 100;`

```text
Pipeline lead (D4 §3.11, §7.2): satu perusahaan per papan karena tahap tiap perusahaan berbeda; gabungan memilih
lewat ?perusahaan= (bawaan perusahaan pertama). Ringkasan kolom dihitung dari SEMUA lead yang cocok saringan,
kartu paling banyak 100 terbaru per kolom dengan tautan sisanya ke daftar lead (membawa saringan yang aktif).
```

## src/app/(aplikasi)/crm/tindak-lanjut/page.tsx

### STATUS

Pada `const STATUS: { nilai: string; label: string }[] = [`

```text
Tindak lanjut (D4 §7.2, §3.5): pengingat baru tanpa lead, saringan status (bawaan Menunggu), milik (bawaan saya),
dan jatuh tempo, paginasi 50. Tindak lanjut milik lead terarsip tidak tampil. Lingkup satu perusahaan menyaring
perusahaan tindak lanjut; gabungan menampilkan semua dengan lencana perusahaan.
```

## src/app/(aplikasi)/data-induk/[entitas]/[id]/page.tsx

### HalamanUbahDataInduk

Pada `` <img src={`/api/foto/${f.id}`} alt="" loading="lazy" className="h-20 w-20 object-cover rounded-lg border" /> ``

```text
eslint-disable-next-line @next/next/no-img-element -- foto privat dari API berhak akses, bukan aset statis
```

### HalamanUbahDataInduk > lihatHarga

Pada `const lihatHarga = bolehLihatHarga(pengguna);`

```text
Gudang tidak menerima harga sama sekali: isian harga dibuang dan formulir hanya menerima kolom yang ditampilkan
```

### HalamanUbahDataInduk > bacaSaja

Pada `const bacaSaja = config.slug === "barang" && hanyaTambahBarang(pengguna);`

```text
Gudang hanya menambah barang (tahap 1 butir 2): data barang tampil baca saja, jasa tidak tampil sama sekali
```

### HalamanUbahDataInduk > pemilik

Pada `const pemilik = typeof rekaman.perusahaanId === "string" ? rekaman.perusahaanId : null;`

```text
pemilik yang sudah diarsipkan tetap muncul di pilihan supaya tidak tergeser saat data ini disimpan ulang
```

### HalamanUbahDataInduk > milikBarang

Pada `const milikBarang = saringMilikAtauBersama(config.slug === "barang" ? (pemilik ?? PERUSAHAAN_UTAMA) : null);`

```text
stok dan laporan kerusakan barang memakai gudang dan akun milik pemilik barang atau bersama (D1 §3.3)
```

### HalamanUbahDataInduk > daftarFoto

Pada `const daftarFoto = config.slug === "barang" ? await db.foto.findMany({ where: { barangId: id }, select: { id: `

```text
Hanya id & ukuran; isi (Bytes) dilayani terpisah lewat /api/foto/[id]
```

### HalamanUbahDataInduk > daftarGudangStok

Pada `const daftarGudangStok = config.slug === "barang" && rekaman.jenis === "BARANG"`

```text
"Stok" & "Lapor barang rusak" sama-sama butuh stok per gudang barang ini; satu kueri dipakai berdua.
```

### HalamanUbahDataInduk

Pada `<PemilihGudang daftarGudang={daftarGudangStok.map((g) => ({ id: g.id, kode: g.kode, nama: g.nama }))} gudangId`

```text
hanya id, kode, nama: stok bertipe Decimal tidak boleh dikirim ke komponen klien
```

### ambilKolomFisik

Pada `function ambilKolomFisik(r: Record<string, unknown>): Record<string, unknown> {`

```text
Hanya kolom fisik barang yang diteruskan, supaya harga dan akun tidak ikut ke pohon render.
```

### RincianBarang

Pada `function RincianBarang({ rekaman, kelompok }: { rekaman: Record<string, unknown>; kelompok: string | null }) {`

```text
Data barang baca saja untuk peran yang hanya menambah barang (Gudang). Hanya kolom fisik yang dibaca dari rekaman,
jadi harga dan akun khusus tidak ikut dirender.
```

## src/app/(aplikasi)/data-induk/[entitas]/page.tsx

### HalamanDataInduk

Pada `if (entitas === "barang") return <HalamanBarang pengguna={pengguna} searchParams={searchParams} />;`

```text
Barang & Jasa punya halaman sendiri sesuai Figma (tabel, saringan, laci tambah); slug lain tetap tabel generik
```

Pada `if (entitas === "kelompok-barang") return <HalamanKategori pengguna={pengguna} searchParams={searchParams} />;`

```text
Kategori Barang & Jasa: satu daftar pohon untuk barang dan jasa (Figma 18:3)
```

Pada `if (entitas === "pemasok") return <HalamanPemasok pengguna={pengguna} searchParams={searchParams} />;`

```text
Pemasok: bidang usaha, nama lain, dan barangnya ikut tampil dan ikut dicari
```

### HalamanDataInduk > lihatHarga

Pada `const lihatHarga = bolehLihatHarga(pengguna);`

```text
Gudang tidak menerima harga sama sekali: kolom dan isian harga dibuang sebelum dirender (src/lib/hakAkses.ts)
```

### HalamanDataInduk > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
data induk berpemilik disaring lingkup perusahaan aktif (D1 §3.2, §3.5); gabungan tanpa saringan
```

### HalamanDataInduk

Pada `if (kolom.key === "perusahaan.kode" && mentah == null) {`

```text
pemilik kosong pada akun, gudang, dan jasa berarti dipakai bersama semua perusahaan
```

## src/app/(aplikasi)/data-induk/katalog-biaya/page.tsx

### JALUR

Pada `const JALUR = "/data-induk/katalog-biaya";`

```text
Data Induk › Katalog Biaya (src/lib/katalogBiaya.ts): item biaya baku per kategori anggaran dengan satuan dan harga
paten, dipilih di Baris Anggaran proyek. Pemegang hak lihat anggaran proyek melihat katalog. Pemegang
katalog-biaya.kelola menambah item dan mengubah harga: Pemilik/Superadmin langsung, peran lain lewat pengajuan ke
Pemilik (halaman Persetujuan). Satu panel ubah (harga, rincian, atau riwayat) tampil di atas daftar lewat parameter
alamat, supaya item yang ada di beberapa kategori tidak menggandakan formulirnya.
```

### HalamanKatalogBiaya > jumlahHargaNol

Pada `const jumlahHargaNol = await db.itemBiaya.count({ where: { harga: 0, status: { not: "DITOLAK" } } });`

```text
dihitung tanpa saringan supaya spanduk tetap memberi tahu walau daftar sedang disaring
```

### HalamanKatalogBiaya > idPanel

Pada `const idPanel = panelHarga || panelUbah || panelRiwayat;`

```text
panel di atas daftar: item dicari ulang tanpa saringan supaya panel tetap tampil walau item tersaring
```

## src/app/(aplikasi)/data-induk/pemasok/[id]/page.tsx

### HalamanUbahPemasok

Pada `export default async function HalamanUbahPemasok({ params }: { params: Promise<{ id: string }> }) {`

```text
Ubah satu pemasok: isian, nama lain, hapus, dan ringkasan barangnya.
```

## src/app/(aplikasi)/data-induk/pemasok/barang/page.tsx

### HalamanBarangPemasok

Pada `export default async function HalamanBarangPemasok({ searchParams }: { searchParams: Promise<Record<string, st`

```text
Barang per pemasok: cari nama barang untuk melihat pemasoknya, atau buka satu pemasok (?pemasok=id) untuk melihat
daftar barangnya. Kolom NET hanya untuk Superadmin dan Pemilik (src/lib/barangPemasok.ts).
```

## src/app/(aplikasi)/data-induk/pemasok/pesanan-wa/page.tsx

### HalamanPesananWa

Pada `export default async function HalamanPesananWa({ searchParams }: { searchParams: Promise<Record<string, string`

```text
Pesanan ke vendor yang dibaca bot dari WhatsApp (skrip/impor-pesanan-wa.ts). Sumbernya chat pribadi, jadi hanya untuk
Superadmin dan Pemilik lewat hak grade-event.kelola yang terkunci. Hash chat tidak dibaca dari basis data.
```

## src/app/(aplikasi)/kas-bank/keluar/page.tsx

### HalamanKasKeluar > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4, §8.4): satu perusahaan = jurnal miliknya, akun milik perusahaan itu atau bersama, dan
proyeknya; gabungan = kueri lama ditambah kolom Perusahaan, pilihan berpemilik diberi akhiran kode perusahaan.
```

### HalamanKasKeluar > pf

Pada `const pf = perusahaanFormulir(lingkup);`

```text
pilihan formulir: lingkup perusahaan arsip diperlakukan seperti gabungan (tinjauan P17 butir 4); daftar tetap memakai p
```

### HalamanKasKeluar

Pada `{pf === PERUSAHAAN_UTAMA ? (`

```text
utama: hanya isian tersembunyi supaya formulir peran lama tetap sama (penyimpangan P17); lingkup lain dan
gabungan: KolomPerusahaan (pilihan wajib di gabungan, supaya Pemilik bisa mencatat lagi)
```

## src/app/(aplikasi)/kas-bank/prive/page.tsx

### HalamanPrive > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4, §8.4): pola daftar dan formulir akar seperti Kas Masuk
```

### HalamanPrive > pf

Pada `const pf = perusahaanFormulir(lingkup);`

```text
pilihan formulir: lingkup perusahaan arsip diperlakukan seperti gabungan (tinjauan P17 butir 4); daftar tetap memakai lp
```

### HalamanPrive > akunPriveBawaan

Pada `const akunPriveBawaan = (akunPrivePemetaan && daftarAkunModal.some((a) => a.id === akunPrivePemetaan.id) ? aku`

```text
akun prive: dari Pemetaan Akun (tambahan "prive") bila ada, kalau tidak cari akun modal bernama Prive
```

### HalamanPrive

Pada `{pf === PERUSAHAAN_UTAMA ? (`

```text
utama: hanya isian tersembunyi supaya formulir peran lama tetap sama (penyimpangan P17); lingkup lain dan
gabungan: KolomPerusahaan (pilihan wajib di gabungan, supaya Pemilik bisa mencatat lagi)
```

## src/app/(aplikasi)/laporan/hutang/page.tsx

### HalamanPemasokUmur > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4 butir 4). Subjudul diawali nama perusahaan atau "Gabungan {n} perusahaan", kecuali di
utama supaya tampilan peran lama tetap sama (penyimpangan P17).
```

## src/app/(aplikasi)/laporan/pendapatan/page.tsx

### HalamanRingkasanPendapatan > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4 butir 4). Subjudul diawali nama perusahaan atau "Gabungan {n} perusahaan", kecuali di
utama supaya tampilan peran lama tetap sama (penyimpangan P17).
```

## src/app/(aplikasi)/laporan/perubahan-modal/page.tsx

### HalamanPerubahanModal > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4 butir 4). Subjudul diawali nama perusahaan atau "Gabungan {n} perusahaan", kecuali di
utama supaya tampilan peran lama tetap sama (penyimpangan P17).
```

### HalamanPerubahanModal > [lr, neracaAwal, neracaAkhir]

Pada `const [lr, neracaAwal, neracaAkhir] = await Promise.all([`

```text
perusahaan yang SAMA di keempat panggilan (D1 §4.6, S08 §3.2)
```

## src/app/(aplikasi)/laporan/piutang/page.tsx

### HalamanPelangganUmur > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4 butir 4). Subjudul diawali nama perusahaan atau "Gabungan {n} perusahaan", kecuali di
utama supaya tampilan peran lama tetap sama (penyimpangan P17).
```

## src/app/(aplikasi)/laporan/prive/page.tsx

### HalamanLaporanPrive > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4 butir 4). Subjudul diawali nama perusahaan atau "Gabungan {n} perusahaan", kecuali di
utama supaya tampilan peran lama tetap sama (penyimpangan P17).
```

## src/app/(aplikasi)/layout.tsx

### TataLetakAplikasi

Pada `export default async function TataLetakAplikasi({ children }: { children: ReactNode }) {`

```text
Semua halaman aplikasi berada di bawah grup rute ini: butuh sesi yang sah.
Layout tidak dirender ulang di setiap navigasi klien, jadi tiap halaman TETAP memanggil
wajibHak/wajibMasuk sendiri; di sini hanya untuk memasang kerangka dengan identitas pengguna.
```

### TataLetakAplikasi > [perusahaan, rentang, lingkup, semuaPerusahaan, akses]

Pada `db.jurnal.aggregate({ _min: { tanggal: true }, _max: { tanggal: true } }),`

```text
MIN/MAX memakai indeks Jurnal(tanggal): konstan, tidak memindai seluruh jurnal tiap permintaan
```

### TataLetakAplikasi > perusahaanBoleh

Pada `const perusahaanBoleh = akses ? semuaPerusahaan.filter((p) => akses.has(p.id)) : semuaPerusahaan;`

```text
pemilih lingkup hanya menawarkan perusahaan yang boleh diakses (AksesPerusahaan)
```

### TataLetakAplikasi > namaPerusahaan

Pada `const namaPerusahaan = lingkup.perusahaanId === null ? "Semua perusahaan" : lingkup.perusahaanId === PERUSAHAA`

```text
Perusahaan utama memakai nama dari baris pengaturan "default", sama dengan tampilan lama. Sejak P19 ubahPerusahaan
menyalin nama utama ke baris itu dan ke tabel Perusahaan sekaligus, jadi keduanya sama sesudah simpan pertama.
Perusahaan lain memakai namanya sendiri, gabungan "Semua perusahaan".
```

## src/app/(aplikasi)/loading.tsx

### Memuat

Pada `export default function Memuat() {`

```text
Kerangka halaman saat data dimuat: bentuk kepala halaman, tiga kartu ringkasan, dan satu tabel.
```

## src/app/(aplikasi)/notifikasi/page.tsx

### HalamanNotifikasi

Pada `export default async function HalamanNotifikasi({ searchParams }: { searchParams: Promise<Record<string, strin`

```text
Semua notifikasi milik pengguna yang masuk, lintas perusahaan (D7 §7.5). Tidak ada di menu; dibuka dari lonceng.
```

### HalamanNotifikasi > saringAkses

Pada `const saringAkses = await saringAksesAtauBersama(pengguna);`

```text
notifikasi perusahaan yang tidak boleh diakses tidak ditampilkan (temuan tinjau T1 no. 1)
```

## src/app/(aplikasi)/page.tsx

### Beranda

Pada `if (pengguna.peran === "GUDANG") redirect("/data-induk/barang");`

```text
Gudang murni input/output stok; Beranda (ringkasan keuangan) di luar fokusnya (permintaan pemilik).
```

Pada `if (pengguna.peran === "KRU" || pengguna.peran === "GUEST") redirect("/persediaan/peminjaman");`

```text
Kru/Guest cuma punya hak Peminjaman Barang; Beranda tidak berguna baginya dan haknya tidak cukup untuk memuat data di halaman ini.
```

### Beranda > daftarTab

Pada `const daftarTab = tabBeranda(pengguna);`

```text
Beranda per tab (D7 §3.5): tab ditentukan hak. Tab keuangan hanya bagi pemegang beranda-keuangan.lihat
(bawaan Admin, Kasir, Pemilik, Superadmin). Tab lain kembali lebih awal, sebelum kueri keuangan dijalankan.
```

### Beranda > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §3.2): gabungan = angka persis seperti sebelum multi perusahaan;
satu perusahaan = dokumen, jurnal, stok, dan akun kas disaring perusahaanId.
```

### Beranda > [pengaturan, permintaanLupa]

Pada `const [pengaturan, permintaanLupa] = await Promise.all([`

```text
Kartu Integritas & Sinkronisasi tidak lagi di Dashboard (tahap 1 butir 6); pemeriksaannya tetap di
Pengaturan > Perusahaan > Integritas (/pengaturan/perusahaan/integritas).
```

### Beranda > barisPiutang

Pada `const barisPiutang = fakturJualBelumLunas.map((i) => ({`

```text
---- KPI 1: Piutang ----
```

### Beranda > barisUtang

Pada `const barisUtang = fakturBeliBelumLunas.map((i) => ({`

```text
---- KPI 2: Utang ----
```

### Beranda > jumlahPerAkun

Pada `const jumlahPerAkun = new Map(agregatAkun.map((g) => [g.akunId, { debit: Number(g._sum.debit ?? 0), kredit: Nu`

```text
---- Saldo per akun & KPI 3: Kas & Bank (akun ASET bernama kas/bank) ----
```

### Beranda > bertanda

Pada `const bertanda = saldoAkun.filter((a) => a.kasBank && !a.kelompok && akunDalamLingkup(a, lingkupId));`

```text
akun bertanda kas/bank; kalau belum ada yang ditandai, tebak dari nama
dalam lingkup satu perusahaan hanya akun kas milik perusahaan itu atau bersama
```

### Beranda > akunKasTampil

Pada `const akunKasTampil = urutkanAkunKas(akunKas, lingkupId);`

```text
rincian kartu: di lingkup satu perusahaan rekening milik perusahaan itu tampil lebih dulu
```

### Beranda > nilaiPersediaan

Pada `const nilaiPersediaan = daftarStok.reduce((s, st) => s + Number(st.jumlah) * Number(st.barang.hargaBeli), 0);`

```text
---- KPI 4: Persediaan ----
```

### Beranda > totalDebit

Pada `const totalDebit = saldoAkun.reduce((s, a) => s + a.debit, 0);`

```text
---- Neraca saldo cepat ----
```

### Beranda > totalPenawaran

Pada `const totalPenawaran = penawaranDraf.reduce((s, q) => s + Number(q.total), 0);`

```text
---- Alur dokumen ----
```

### Beranda > peringatan

Pada `const peringatan = daftarStok`

```text
---- Peringatan stok: rasio jumlah / min terendah ----
```

### Beranda > kunciPeriode

Pada `` const kunciPeriode = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`; ``

```text
---- Penyusutan bulan ini ----
```

### Beranda > terbaru

Pada `const terbaru: Terbaru[] = [`

```text
---- Transaksi terbaru (gabungan) ----
```

### Beranda

Pada `<div className="kartu space-y-6">`

```text
Hero
```

Pada `<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">`

```text
Ringkasan angka
```

Pada `<div className="kartu">`

```text
Alur dokumen
```

Pada `<div className="lg:col-span-8 space-y-7">`

```text
Kiri
```

Pada `<div className="lg:col-span-4 space-y-7">`

```text
Kanan
```

## src/app/(aplikasi)/pemasaran/desain/page.tsx

### Tampilan

Pada `type Tampilan = "kanban" | "daftar";`

```text
Tugas Desain (D6 §7.4): papan kanban (bawaan) dan daftar tugas desain menurut lingkup perusahaan aktif, dengan laci
?tugas= untuk permintaan baru dan detail (D6 §7.5). Seret ke kolom Revisi oleh peninjau meminta catatan revisi
lewat dialog; pengguna lain mendapat galat dari server.
```

## src/app/(aplikasi)/pemasaran/iklan/[id]/page.tsx

### rupiah

Pada `const rupiah = (n: { toString(): string }) => Number(n.toString()).toLocaleString("id-ID");`

```text
Detail kampanye iklan (D6 §7.8): KPI, set iklan, iklan, laporan harian, lampiran kampanye, dan tugas desain terkait.
kampanyeLengkap menyaring berkas kreatif dan tugas desain menurut hak pembaca (perbaikan tinjauan P41 R4), dan pilihan
kreatif hanya memuat berkas yang terlihat (daftarBerkasTerlihat). Formulir per baris berada di <details> dengan id
isian berawalan unik (spec/06 §7.2). Kampanye milik perusahaan di luar lingkup aktif hanya memberi pemberitahuan.
```

### HalamanDetailKampanye

Pada `return (`

```text
nama kampanye perusahaan lain tidak ditampilkan, sama seperti laci konten dan tugas (perbaikan tinjauan P43 R1)
```

### HalamanDetailKampanye > [lampiran, ...hasilTugas]

Pada `const [lampiran, ...hasilTugas] = await Promise.all([`

```text
pilihan kreatif: lampiran kampanye dan berkas hasil tugas desain yang menaut kampanye ini, hanya yang terlihat
```

## src/app/(aplikasi)/pemasaran/iklan/[id]/ubah/page.tsx

### HalamanUbahKampanye

Pada `export default async function HalamanUbahKampanye({ params }: { params: Promise<{ id: string }> }) {`

```text
Ubah kampanye (D6 §7.7). Perusahaan kampanye tidak bisa diganti, jadi pilihan proyek hanya proyek perusahaan itu
(ditambah proyek sekarang walau sudah batal atau diarsipkan). Kampanye milik perusahaan di luar lingkup aktif hanya
memberi pemberitahuan (D6 §3.0 no. 5).
```

## src/app/(aplikasi)/pemasaran/iklan/baru/page.tsx

### HalamanKampanyeBaru

Pada `export default async function HalamanKampanyeBaru({ searchParams }: { searchParams: Promise<Record<string, str`

```text
Kampanye baru (D6 §7.7). Nilai awal: tujuan Prospek, anggaran 0, status Direncanakan, proyek dari saringan halaman
daftar (?proyek=) bila proyek itu aktif di lingkup. Di lingkup gabungan perusahaan wajib dipilih, dan pilihan proyek
diberi kode perusahaan (server menolak proyek milik perusahaan lain).
```

## src/app/(aplikasi)/pemasaran/iklan/page.tsx

### HalamanIklanMeta

Pada `export default async function HalamanIklanMeta({ searchParams }: { searchParams: Promise<Record<string, string`

```text
Perencana Iklan Meta (D6 §7.6): enam KPI ringkasanIklan dan tabel kampanye per lingkup perusahaan aktif, dengan
saringan proyek dan status. Data iklan dicatat manual tanpa integrasi API Meta.
```

## src/app/(aplikasi)/pemasaran/konten/page.tsx

### Tampilan

Pada `type Tampilan = "kalender" | "kanban" | "daftar";`

```text
Perencana Konten (D6 §7.2): tampilan kalender (bawaan), kanban, dan daftar konten media sosial menurut lingkup
perusahaan aktif, dengan laci ?konten= untuk konten baru dan detail (D6 §7.3). Semua saringan berupa parameter URL,
jadi tautan, tombol tutup laci, dan isian `kembali` formulir mempertahankan tampilan yang sedang dibuka.
```

### judulBulan

Pada `function judulBulan(bulan: string): string {`

```text
"2026-11" menjadi "November 2026".
```

### HalamanPerencanaKonten > dasar

Pada `const dasar: Record<string, string> = {`

```text
parameter tampilan yang dipertahankan semua tautan halaman ini
```

### HalamanPerencanaKonten > bolehAturDaftar

Pada `const bolehAturDaftar = punyaHak(pengguna, "pengaturan.tulis");`

```text
"Atur daftar" (P44, D6 §7.9) menaut Daftar Pilihan, yang hanya terbuka bagi pengaturan.tulis
```

## src/app/(aplikasi)/pembelian/faktur/baru/page.tsx

### HalamanFakturPembelianBaru > pesanan

Pada `const pesanan = pesananMentah && (await bolehAksesPerusahaan(pesananMentah.perusahaanId)) ? pesananMentah : nu`

```text
dokumen perusahaan yang tidak boleh diakses diperlakukan sama dengan id yang tidak ada (temuan tinjau T1 no. 1)
```

### HalamanFakturPembelianBaru > pengaturan

Pada `const pengaturan = await ambilPengaturanPerusahaan(db, pesanan.perusahaanId);`

```text
PPN, termin, dan akun pajak dari perusahaan pesanan, sama dengan yang dipakai aksi (D1 §7.4 butir 3, P13)
```

### HalamanFakturPembelianBaru

Pada `if (lingkup.perusahaanId === pesanan.perusahaanId) return penyusun;`

```text
Perusahaan pesanan ditampilkan bila berbeda dari lingkup (mis. gabungan), karena PPN, termin, dan akun pajak di
formulir ini milik perusahaan itu (tinjauan P16 R4). PenyusunFaktur milik P26, jadi keterangannya di luar komponen.
```

## src/app/(aplikasi)/pembelian/faktur/page.tsx

### HalamanFakturPembelian > lihatHarga

Pada `const lihatHarga = bolehLihatHarga(pengguna);`

```text
peran tanpa harga yang diberi hak dokumen: kolom uang tidak dirender (tahap 1 butir 7)
```

### HalamanFakturPembelian > { perusahaanId }

Pada `const { perusahaanId } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4): satu perusahaan = dokumen miliknya saja; gabungan = kueri lama + kolom Perusahaan
```

## src/app/(aplikasi)/pembelian/pembayaran/baru/page.tsx

### HalamanPembayaranPembelianBaru > faktur

Pada `const faktur = fakturMentah && (await bolehAksesPerusahaan(fakturMentah.perusahaanId)) ? fakturMentah : null;`

```text
dokumen perusahaan yang tidak boleh diakses diperlakukan sama dengan id yang tidak ada (temuan tinjau T1 no. 1)
```

### HalamanPembayaranPembelianBaru > [daftarAkun, pengaturan]

Pada `const [daftarAkun, pengaturan] = await Promise.all([daftarAkunKasBank(db, faktur.perusahaanId), ambilPengatura`

```text
Akun kas dan pengaturan pajak dari perusahaan faktur (D1 §7.4 butir 3), sama dengan yang dipakai aksi (P13)
```

### HalamanPembayaranPembelianBaru

Pada `{lingkup.perusahaanId !== faktur.perusahaanId && (`

```text
perusahaan dokumen tampil bila berbeda dari lingkup (mis. gabungan); lingkup yang sama tetap seperti dulu
```

## src/app/(aplikasi)/pembelian/pembayaran/page.tsx

### HalamanPembayaranPembelian > lihatHarga

Pada `const lihatHarga = bolehLihatHarga(pengguna);`

```text
peran tanpa harga yang diberi hak dokumen: kolom uang tidak dirender (tahap 1 butir 7)
```

### HalamanPembayaranPembelian > { perusahaanId }

Pada `const { perusahaanId } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4): satu perusahaan = dokumen miliknya saja; gabungan = kueri lama + kolom Perusahaan
```

## src/app/(aplikasi)/pembelian/penerimaan-barang/baru/page.tsx

### HalamanPenerimaanBarangBaru > pesanan

Pada `const pesanan = pesananMentah && (await bolehAksesPerusahaan(pesananMentah.perusahaanId)) ? pesananMentah : nu`

```text
dokumen perusahaan yang tidak boleh diakses diperlakukan sama dengan id yang tidak ada (temuan tinjau T1 no. 1)
```

### HalamanPenerimaanBarangBaru > daftarGudang

Pada `const daftarGudang = await db.gudang.findMany({ where: saringMilikAtauBersama(pesanan.perusahaanId), orderBy: `

```text
Gudang milik perusahaan dokumen induk atau bersama (D1 §7.4 butir 3); server tetap menolak gudang perusahaan lain (P13)
```

### HalamanPenerimaanBarangBaru

Pada `{lingkup.perusahaanId !== pesanan.perusahaanId && (`

```text
perusahaan dokumen tampil bila berbeda dari lingkup (mis. gabungan); lingkup yang sama tetap seperti dulu
```

## src/app/(aplikasi)/pembelian/penerimaan-barang/page.tsx

### HalamanPenerimaanBarang > { perusahaanId }

Pada `const { perusahaanId } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4): satu perusahaan = dokumen miliknya saja; gabungan = kueri lama + kolom Perusahaan
```

### HalamanPenerimaanBarang > [total, daftarPenerimaan, antrean]

Pada `bolehBuat ? pesananMenungguDiterima(perusahaanId) : null,`

```text
Antrean kerja: jalan masuk Gudang ke formulir Terima Barang, karena halaman Pesanan Pembelian bukan haknya
```

## src/app/(aplikasi)/pembelian/pesanan/baru/page.tsx

### HalamanPesananPembelianBaru > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Dokumen akar (D1 §7.4 butir 2): lingkup satu perusahaan = barang milik perusahaan itu atau bersama dan proyeknya;
gabungan = semua pilihan, yang berpemilik diberi akhiran kode perusahaan. Server tetap memvalidasi (P13).
Lingkup perusahaan arsip diperlakukan seperti gabungan karena dokumennya dibuat untuk perusahaan aktif lain.
```

### HalamanPesananPembelianBaru > [daftarPemasok, daftarBarang, daftarProyek, perusahaanAktif]

Pada `db.proyek.findMany({ where: { status: { notIn: ["BATAL", "DIARSIP"] }, ...saringPerusahaan(p) }, orderBy: { ko`

```text
sama dengan daftarProyekAktif(db, p), ditambah kode perusahaan untuk akhiran di gabungan
```

### HalamanPesananPembelianBaru

Pada `{lingkup.perusahaanId === PERUSAHAAN_UTAMA && p ? (`

```text
pola formulir akar halaman lama (KONTRAK-TAMBAHAN): utama hanya isian tersembunyi supaya tampilan peran lama
tetap sama; lingkup lain bidang baca saja; gabungan dan lingkup arsip pilihan wajib
```

## src/app/(aplikasi)/pembelian/pesanan/page.tsx

### HalamanPesananPembelian > lihatHarga

Pada `const lihatHarga = bolehLihatHarga(pengguna);`

```text
peran tanpa harga yang diberi hak dokumen: kolom uang tidak dirender (tahap 1 butir 7)
```

### HalamanPesananPembelian > { perusahaanId }

Pada `const { perusahaanId } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4): satu perusahaan = dokumen miliknya saja; gabungan = kueri lama + kolom Perusahaan
```

## src/app/(aplikasi)/pembelian/retur/baru/page.tsx

### HalamanReturPembelianBaru > faktur

Pada `const faktur = fakturMentah && (await bolehAksesPerusahaan(fakturMentah.perusahaanId)) ? fakturMentah : null;`

```text
dokumen perusahaan yang tidak boleh diakses diperlakukan sama dengan id yang tidak ada (temuan tinjau T1 no. 1)
```

### HalamanReturPembelianBaru > daftarGudang

Pada `const daftarGudang = await db.gudang.findMany({ where: saringMilikAtauBersama(faktur.perusahaanId), orderBy: {`

```text
Gudang milik perusahaan dokumen induk atau bersama (D1 §7.4 butir 3); server tetap menolak gudang perusahaan lain (P13)
```

### HalamanReturPembelianBaru

Pada `{lingkup.perusahaanId !== faktur.perusahaanId && (`

```text
perusahaan dokumen tampil bila berbeda dari lingkup (mis. gabungan); lingkup yang sama tetap seperti dulu
```

## src/app/(aplikasi)/pembelian/retur/page.tsx

### HalamanReturPembelian > { perusahaanId }

Pada `const { perusahaanId } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4): satu perusahaan = dokumen miliknya saja; gabungan = kueri lama + kolom Perusahaan
```

## src/app/(aplikasi)/pengaturan/bagan-akun/page.tsx

### HalamanBaganAkunStandar > akunAda

Pada `const akunAda = new Map(daftarAda.map((a) => [a.kode, a]));`

```text
kode standar yang sudah dipakai akun lain dengan jenis atau tanda kelompok berbeda (tidak diubah saat diterapkan)
```

## src/app/(aplikasi)/pengaturan/daftar-pilihan/page.tsx

### HalamanDaftarPilihan

Pada `export default async function HalamanDaftarPilihan({ searchParams }: { searchParams: Promise<{ perusahaan?: st`

```text
Daftar Pilihan (D7 §3.8, §7.7, D6 §7.9, DESAIN R11): satu halaman untuk daftar pilihan per perusahaan yang
datanya milik domain masing-masing. Jenis dan pilar konten memakai editor D6 (PengaturanDaftarPemasaran). Sumber
lead (D4, EditorSumberLead, hanya bagi pemegang pengaturan-crm.ubah) dan seksi baris dokumen (D2, EditorSeksiDokumen)
punya editor tertanam yang memanggil aksi dan hak halaman asalnya (Pengaturan CRM dan Dokumen & Nomor Cetak). Halaman
ini tidak punya aksi server sendiri dan tidak menulis data (bawaan hanya ditampilkan).
?perusahaan= memilih perusahaan aktif; kosong = lingkup aktif, gabungan = "Pilih perusahaan dulu", perusahaan arsip
atau id tak dikenal = kotak amber tanpa editor.
```

### HalamanDaftarPilihan > terakses

Pada `const terakses = await idPerusahaanTerakses();`

```text
hanya perusahaan yang boleh diakses pengguna; id lain diperlakukan sama dengan id tak dikenal (temuan tinjau T1 no. 1)
```

### HalamanDaftarPilihan > diminta

Pada `const diminta = pilihan || lingkup.perusahaanId || undefined;`

```text
?perusahaan= yang diisi tidak pernah jatuh ke lingkup: perusahaan arsip atau id tak dikenal memberi kotak amber
(perbaikan tinjauan P44 R1). Tanpa ?perusahaan= atau dengan nilai kosong, lingkup aktif dipakai; lingkup perusahaan
arsip juga diberi tahu.
```

## src/app/(aplikasi)/pengaturan/grade-event/page.tsx

### CONTOH_BIAYA

Pada `const CONTOH_BIAYA = 1_000_000;`

```text
Pengaturan › Grade Event: margin yang dicari per grade A sampai D (src/lib/gradeEvent.ts). Halaman dan aksinya hanya
untuk pemegang grade-event.kelola (Superadmin dan Pemilik); peran lain dialihkan ke /tanpa-akses oleh wajibHak.
Margin berlaku untuk semua perusahaan, jadi hanya pengguna berakses penuh yang bisa menyimpan (seperti tarif PPh 21).
Mengubah margin tidak mengubah proyek yang sudah digrade; panel harga jual usulan di keuangan proyek dihitung ulang
saat dibuka.
```

### HalamanGradeEvent

Pada `<FormulirAksi`

```text
Pesan galat dan sukses FormulirAksi diberi jarak dari tepi kartu, karena tabelnya rata tepi
```

## src/app/(aplikasi)/pengaturan/kategori-anggaran/page.tsx

### MAKS_TINGKAT

Pada `const MAKS_TINGKAT = 20;`

```text
Kategori Anggaran Proyek (D5 §7.2): kategori dan pemetaan akun beban ke kategori. Kategori dan pemetaan berlaku
untuk semua perusahaan (bagan akun bersama), jadi halaman ini tidak mengikuti lingkup. Akun berkode pemetaan bawaan
yang dilewati karena jenis, bentuk, atau namanya berbeda dari bagan standar tampil sebagai daftar periksa.
```

### HalamanKategoriAnggaran > efektif

Pada `const efektif = (id: string): { kategori: string; dari: string | null } | null => {`

```text
Kategori efektif dan akun asal pemetaannya (padanan penentuKategori, ditambah sumbernya untuk tampilan).
```

## src/app/(aplikasi)/pengaturan/log-aktivitas/page.tsx

### pasanganMeta

Pada `function pasanganMeta(meta: Prisma.JsonValue): [string, string][] {`

```text
Rincian meta log sebagai pasangan kunci dan nilai.
```

### HalamanLogAktivitas

Pada `if (lingkup.perusahaanId) saringan.perusahaan = null;`

```text
di lingkup satu perusahaan, saringan perusahaan tidak ditampilkan, jadi tidak boleh ikut menyaring diam-diam
```

Pada `if (saringan.modul && saringan.modul !== NILAI_MODUL_UMUM && !modulBoleh.includes(saringan.modul)) saringan.mo`

```text
modul yang tidak boleh dilihat tidak punya pilihan di formulir; jangan biarkan ia menyaring diam-diam dari URL
```

### HalamanLogAktivitas > ruang

Pada `const ruang = await ruangTersembunyi(db, pengguna);`

```text
log berkas di folder atau proyek yang tersembunyi bagi pengguna ikut tersembunyi (D7 §3.7.4)
```

## src/app/(aplikasi)/pengaturan/mata-uang/page.tsx

### hariIni

Pada `const hariIni = () => new Date().toISOString().slice(0, 10);`

```text
Pengaturan › Mata Uang & Kurs.

IDR adalah mata uang fungsional: buku besar selalu rupiah. Halaman ini mengatur daftar mata uang
transaksi (yang boleh dipakai di faktur, pelanggan, pemasok) dan riwayat kursnya terhadap rupiah,
serta menjalankan penilaian kembali saldo piutang/hutang mata uang asing di akhir periode.
```

### FAKTUR_VALAS_LAIN

Pada `const FAKTUR_VALAS_LAIN = { statusPersetujuan: "DISETUJUI", mataUangId: { not: null }, perusahaanId: { not: PE`

```text
Faktur disetujui bermata uang asing milik perusahaan selain utama (sumber penilaian kembali di luar lingkup utama).
```

### HalamanMataUang > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Penilaian kembali mengikuti lingkup (D1 §4.4, §8.4): satu perusahaan = faktur perusahaan itu, gabungan = semua
perusahaan dengan satu jurnal per perusahaan. Di lingkup utama petunjuk hanya tampil bila ada faktur mata uang asing
milik perusahaan lain yang tidak ikut dinilai (tinjauan P18 S1), jadi tampilan peran lama tetap sama.
```

### HalamanMataUang

Pada `<div className="kartu kartu-tabel">`

```text
---------- Daftar mata uang ----------
```

Pada `<FormulirAksi aksi={tambahMataUangFormulir} pesanSukses="Mata uang ditambahkan." className="kartu grid grid-co`

```text
---------- Tambah mata uang ----------
```

Pada `<FormulirAksi aksi={catatKursFormulir} pesanSukses="Kurs tersimpan." className="kartu grid grid-cols-1 md:grid`

```text
---------- Catat kurs ----------
```

Pada `<div className="kartu kartu-tabel">`

```text
---------- Riwayat kurs ----------
```

Pada `<FormulirAksi`

```text
---------- Penilaian kembali ----------
```

## src/app/(aplikasi)/pengaturan/pemetaan-akun/page.tsx

### HalamanPemetaanAkun > labelAkun

Pada `` const labelAkun = (a: { kode: string; nama: string; perusahaan?: { kode: string } | null }) => `${a.kode} - ${ ``

```text
Pemetaan berlaku untuk semua perusahaan, jadi server hanya menerima akun bersama (P19). Pilihan disaring ke akun
bersama; akun berpemilik yang sedang tersimpan tetap ditampilkan (bertanda) supaya nilainya tidak hilang diam-diam
dan pesan penolakan server menjelaskannya saat disimpan (tinjauan P19).
```

## src/app/(aplikasi)/pengaturan/perusahaan/[id]/page.tsx

### HalamanUbahPerusahaan

Pada `export default async function HalamanUbahPerusahaan({ params }: { params: Promise<{ id: string }> }) {`

```text
Ubah satu perusahaan (D1 §7.2): identitas, kontak, rekening cetak, penanda tangan, dan pajak. Untuk utama, isian
nama, pajak, dan akun pajak sama dengan halaman Perusahaan & Pajak lama dan tetap tersimpan di baris "default".
```

### HalamanUbahPerusahaan > [pengaturan, semuaAkun, tanpaPengaturan]

Pada `db.akun.findMany({`

```text
akun pajak milik perusahaan ini atau bersama; akun perusahaan lain ditolak saat simpan
```

Pada `utama ? db.perusahaan.count({ where: { id: { not: PERUSAHAAN_UTAMA }, pengaturan: { is: null } } }) : Promise.`

```text
perusahaan lain (termasuk arsip) yang masih memakai baris "default"; aturannya sama dengan pastikanAkunPajakSah
```

### HalamanUbahPerusahaan > hanyaBersama

Pada `const hanyaBersama = utama && tanpaPengaturan > 0;`

```text
Selama baris "default" masih dipakai perusahaan lain, server menolak akun milik utama sebagai akun pajak utama.
Pilihan dibatasi ke akun bersama ditambah akun yang sedang tersimpan (tinjauan P19 temuan 3).
```

### HalamanUbahPerusahaan > nama

Pada `nama: utama ? pengaturan.nama : perusahaan.nama,`

```text
utama: nama dari baris pengaturan "default", sama dengan kartu bilah samping dan halaman lama
```

### HalamanUbahPerusahaan

Pada `<div className="kartu space-y-2">`

```text
tautan pengaturan cetak lain ditambahkan paket pemiliknya (P32, P44) saat halamannya ada
```

## src/app/(aplikasi)/pengaturan/perusahaan/baru/page.tsx

### HalamanPerusahaanBaru

Pada `export default async function HalamanPerusahaanBaru() {`

```text
Perusahaan baru (D1 §7.2). Nilai awal pajak dari pengaturan utama. Pilihan akun pajak hanya akun bersama, karena
perusahaan yang belum ada tidak punya akun sendiri; akun yang dikosongkan disalin dari baris "default" oleh aksi.
```

### HalamanPerusahaanBaru > akunUtama

Pada `const akunUtama = Object.fromEntries(`

```text
akun pajak utama yang bukan akun bersama tidak ditawarkan (aksi juga tidak menyalinnya)
```

## src/app/(aplikasi)/pengaturan/perusahaan/integritas/page.tsx

### cobaPeriksa

Pada `async function cobaPeriksa<T>(nama: string, kerja: () => Promise<T>): Promise<T | null> {`

```text
Jalankan satu pemeriksaan; galatnya dicetak ke log server dan hasilnya null, supaya baris lain tetap tampil.
```

### HalamanIntegritasPerusahaan

Pada `export default async function HalamanIntegritasPerusahaan() {`

```text
Integritas per perusahaan (D1 §7.2, R4, R6): periksaSinkron untuk tiap perusahaan aktif dan perusahaan arsip yang
punya jurnal, lalu gabungan; plus periksaKonsistensiPerusahaan yang dihitung langsung (tanpa simpanan beranda) dan
invarian catatan konsumsi surat jalan (periksaKonsumsiSj, tinjauan perbaikan P27 R4).
Biaya periksaSinkron dikali jumlah perusahaan, jadi hanya dijalankan di halaman ini. Pemeriksaan dijalankan satu
per satu (paralelisme di dalam satu periksaSinkron sudah cukup mengisi pool koneksi), dan galat satu pemeriksaan
hanya menandai barisnya (tinjauan P19 temuan 1).
```

### HalamanIntegritasPerusahaan > bolehPengaturan

Pada `const bolehPengaturan = punyaHak(pengguna, "pengaturan.tulis");`

```text
tautan ke Perusahaan & Pajak hanya untuk yang boleh membukanya (ADMIN punya buku-besar.lihat tanpa pengaturan.tulis)
```

### HalamanIntegritasPerusahaan > terakses

Pada `const terakses = await idPerusahaanTerakses();`

```text
pengguna dengan akses terbatas hanya melihat perusahaannya; pemeriksaan gabungan dan lintas perusahaan (yang bisa
menyebut nomor dokumen perusahaan lain) hanya untuk akses semua perusahaan (temuan tinjau T1 no. 1)
```

### HalamanIntegritasPerusahaan > tanpaProyekNegatif

Pada `const tanpaProyekNegatif = await cobaPeriksa("beban tanpa proyek negatif", async () => {`

```text
tinjauan akhir no. 2: akun beban yang sudah dialokasikan ke proyek tidak boleh bersaldo tanpa proyek negatif
```

## src/app/(aplikasi)/pengaturan/perusahaan/page.tsx

### HalamanPengaturanPerusahaan

Pada `export default async function HalamanPengaturanPerusahaan() {`

```text
Perusahaan & Pajak (D1 §7.2): daftar perusahaan grup, pengaturan umum yang berlaku untuk semua perusahaan (tahun
buku dan wajib persetujuan), akun antar perusahaan, dan tautan integritas. Nama, pajak, dan akun pajak tiap
perusahaan (termasuk utama) diubah di /pengaturan/perusahaan/[id].
```

### HalamanPengaturanPerusahaan > terakses

Pada `const terakses = await idPerusahaanTerakses();`

```text
hanya perusahaan yang boleh diakses pengguna (temuan tinjau T1 no. 1)
```

### HalamanPengaturanPerusahaan > pajakPer

Pada `const pajakPer = new Map(barisPengaturan.map((b) => [b.perusahaanId, b]));`

```text
perusahaan tanpa baris pengaturan memakai bawaan: non-PKP, termin 14 hari (D1 §3.6)
```

### HalamanPengaturanPerusahaan > nama

Pada `const nama = p.id === PERUSAHAAN_UTAMA ? pengaturanUtama.nama : p.nama;`

```text
utama: nama dari baris pengaturan "default", sama dengan kartu bilah samping
```

## src/app/(aplikasi)/pengaturan/tarif-pph21/page.tsx

### HalamanTarifPph21

Pada `export default async function HalamanTarifPph21() {`

```text
Tarif PPh 21 berversi (keputusan user sesudah tahap 2 no. 3). Semua pengguna pengaturan bisa melihat; hanya Owner
berakses penuh yang bisa menyimpan versi baru. Versi yang berlaku hari ini ditandai; versi lama tetap sebagai riwayat.
```

## src/app/(aplikasi)/penjualan/_detail/bagian.tsx

### DaftarInfo

Pada `export function DaftarInfo({ isi }: { isi: readonly (readonly [string, ReactNode])[] }) {`

```text
Potongan tata letak bersama lima halaman detail dokumen penjualan (P27). Folder berawalan garis bawah tidak menjadi
rute Next.js.
```

Pada `export function DaftarInfo({ isi }: { isi: readonly (readonly [string, ReactNode])[] }) {`

```text
Daftar label dan nilai dua kolom; isian kosong (null, undefined, "") tidak dirender.
```

### Kartu

Pada `export function Kartu({ judul, aksi, children, className = "" }: { judul: string; aksi?: ReactNode; children: `

```text
Kartu ber-judul dengan isi bebas.
```

### KartuTeksSurat

Pada `export function KartuTeksSurat({ teks }: { teks: TeksSurat }) {`

```text
infoBank lama tidak ditampilkan lagi: rekening dokumen selalu rekening perusahaan penerbit (src/lib/tujuanDokumen.ts)
```

Pada `export function KartuTeksSurat({ teks }: { teks: TeksSurat }) {`

```text
Kartu "Teks surat" (D2 §7.3); tidak dirender bila semua teks kosong.
```

### nomorTampil

Pada `export const nomorTampil = (d: { nomor: string; nomorCetak?: string | null }) => d.nomorCetak || d.nomor;`

```text
Nomor tampil dokumen: nomor cetak bila ada, kalau tidak nomor internal.
```

### BarisTurunan

Pada `export function BarisTurunan({ jenis, nomor, nomorCetak, tanggal, href, children }: { jenis: string; nomor: st`

```text
Satu baris daftar "Dokumen turunan": tautan hanya bila halaman tujuan ada dan pengguna berhak melihatnya.
```

## src/app/(aplikasi)/penjualan/_tampilan/bagian.tsx

### LABEL_JENIS_TAMPILAN

Pada `export const LABEL_JENIS_TAMPILAN: Record<JenisDokumenPenjualan, { daftar: string; href: string }> = {`

```text
Potongan bersama halaman Ubah tampilan dokumen penjualan (P28, D2 §7.1). Folder berawalan garis bawah tidak menjadi
rute. Semua formulir memakai ubahTampilanDokumenFormulir: hanya kolom daftar putih KOLOM_TAMPILAN yang ditulis,
jadi nilai uang tidak pernah berubah lewat halaman ini.
```

### KepalaTampilan

Pada `export function KepalaTampilan({ jenis, id, tampil }: { jenis: JenisDokumenPenjualan; id: string; tampil: stri`

```text
Kepala halaman tampilan dengan jejak ke daftar dan detail dokumen.
```

### muatOpsiTampilan

Pada `export async function muatOpsiTampilan(perusahaanId: string) {`

```text
Kop surat (belum dihapus, bawaan dulu) dan daftar seksi perusahaan dokumen.
```

### barisTeksAwal

Pada `export function barisTeksAwal(baris: readonly BarisPrisma[]): BarisTeksAwal[] {`

```text
Baris dokumen menjadi nilai awal EditorTeksBaris. Baris JASA-LAIN tidak menampilkan kode sistemnya.
```

### IsianEvent

Pada `export function IsianEvent({ nilai }: { nilai: { tampilanEvent: string; namaEvent: string | null; venue: strin`

```text
Isian event (namaEvent, venue, tanggalEvent, tampilanEvent) untuk dokumen bermode event.
```

### FormulirTampilanSurat

Pada `export function FormulirTampilanSurat({`

```text
Formulir tampilan penawaran, pesanan, dan faktur: isian khusus jenis (`tambahan`), isian event bila mode event,
teks surat (`IsianTeksDokumen`), dan teks baris (`EditorTeksBaris`). Nomor cetak kosong berarti nomor internal,
karena ubah tampilan tidak mengalokasikan nomor otomatis.
```

## src/app/(aplikasi)/penjualan/faktur/[id]/page.tsx

### HalamanDetailFaktur

Pada `export default async function HalamanDetailFaktur({ params }: { params: Promise<{ id: string }> }) {`

```text
Detail faktur penjualan (D2 §7.3): persetujuan, uang muka terpakai, penerimaan, dan retur. Terima Bayar dan Retur
memakai syarat daftar faktur (hanya faktur DISETUJUI). Ubah tampilan dipasang P28; tombol Cetak (pratinjau, unduh, simpan PDF ke lampiran) dari TombolCetakDokumen.
```

Pada `if (!bolehLihatHarga(pengguna)) return <DokumenFisik jenis="faktur" id={id} />;`

```text
peran tanpa harga yang diberi hak lihat dokumen: hanya sisi fisik, tanpa angka uang (tahap 1 butir 7)
```

### HalamanDetailFaktur > pemakaian

Pada `const pemakaian = [...f.pemakaianUangMuka].sort((a, b) => a.uangMuka.tanggal.getTime() - b.uangMuka.tanggal.ge`

```text
urut tanggal kuitansi DP, sama dengan data cetak faktur
```

### HalamanDetailFaktur

Pada `["Kepada", tujuanOtomatis(f, f.pelanggan).kepada],`

```text
otomatis, sama dengan dokumen cetak (src/lib/tujuanDokumen.ts)
```

Pada `{(lihatPenerimaan || lihatRetur) && (`

```text
rincian penerimaan dan retur hanya untuk pemegang hak lihat jenisnya; angka agregat tetap di Ringkasan (tinjauan P27 R3)
```

## src/app/(aplikasi)/penjualan/faktur/[id]/tampilan/page.tsx

### HalamanTampilanFaktur

Pada `export default async function HalamanTampilanFaktur({ params }: { params: Promise<{ id: string }> }) {`

```text
Ubah tampilan faktur penjualan (D2 §7.1): teks surat, kop, nomor cetak, jatuh tempo, isian event, dan teks baris.
Nomor cetak faktur yang sudah disetujui hanya bisa diganti pemegang faktur.setujui (diperiksa server).
```

## src/app/(aplikasi)/penjualan/faktur/baru/page.tsx

### eventSudahSelesai

Pada `function eventSudahSelesai(tanggalSelesai: Date | null) {`

```text
Pendapatan diakui setelah acara (PSAK 72): event tanpa tanggal selesai dianggap boleh difaktur.
```

### HalamanFakturPenjualanBaru > pesanan

Pada `const pesanan = pesananMentah && (await bolehAksesPerusahaan(pesananMentah.perusahaanId)) ? pesananMentah : nu`

```text
dokumen perusahaan yang tidak boleh diakses diperlakukan sama dengan id yang tidak ada (temuan tinjau T1 no. 1)
```

### HalamanFakturPenjualanBaru > perusahaanId

Pada `const perusahaanId = pesanan.perusahaanId;`

```text
dokumen anak (D1 §8.4): pajak, termin, kop, dan nomor cetak dari perusahaan pesanan
```

### HalamanFakturPenjualanBaru > iso

Pada `const iso = (d: Date) => tanggalIso(d);`

```text
tanggal kalender lokal (B-11): toISOString memberi tanggal UTC yang salah antara 00.00 dan 07.00 WIB
```

### HalamanFakturPenjualanBaru > teksWarisan

Pada `const teksWarisan: Record<string, string | null> = { kopSuratId: pesanan.kopSuratId };`

```text
teks surat warisan pesanan; syarat pembayaran kosong memakai bawaan perusahaan (sama dengan bacaTeksDokumen server)
```

### HalamanFakturPenjualanBaru > ppnAwalPesanan

Pada `const ppnAwalPesanan = pesanan.rencanaTermin.length > 0 || Number(pesanan.ppnPersen) > 0 ? Number(pesanan.ppnP`

```text
PPN awal komposer = PPN pesanan (D2 §3.9) bila pesanan bertermin (termin bruto dan batas uang muka dihitung dengan
PPN itu) atau PPN-nya bukan 0. Pesanan lama tanpa termin bernilai 0 bawaan migrasi, jadi tetap mulai dari tarif
perusahaan seperti semula.
```

### HalamanFakturPenjualanBaru > ppnPesananNol

Pada `ppnPesananNol: ppnAwalPesanan === undefined,`

```text
pesanan baru yang sengaja 0% tidak bisa dibedakan dari pesanan lama (bawaan 0): cukup diberi peringatan
```

## src/app/(aplikasi)/penjualan/faktur/page.tsx

### HalamanFakturPenjualan > lihatHarga

Pada `const lihatHarga = bolehLihatHarga(pengguna);`

```text
peran tanpa harga yang diberi hak dokumen: kolom uang tidak dirender (tahap 1 butir 7)
```

### HalamanFakturPenjualan > lihatProyek

Pada `const lihatProyek = punyaHak(pengguna, "proyek.lihat");`

```text
Lingkup perusahaan (D1 §7.4); saringan proyek lewat pesanan (faktur tanpa pesanan = tanpa proyek, D5 §7.3);
pencarian juga mencocokkan nomor cetak (D2 §7.1)
```

### HalamanFakturPenjualan > [total, daftarFaktur, daftarProyek]

Pada `lihatProyek ? db.proyek.findMany({ where: saringPerusahaan(perusahaanId), orderBy: { kode: "asc" }, select: { `

```text
pilihan saringan proyek hanya untuk pemegang proyek.lihat; ?proyek= tetap menyaring tanpa hak itu
```

## src/app/(aplikasi)/penjualan/katalog/item/[id]/page.tsx

### HalamanItemKatalog

Pada `export default async function HalamanItemKatalog({ params }: { params: Promise<{ id: string }> }) {`

```text
Ubah item katalog, dengan riwayat harga dan paket yang memakai item ini.
```

### HalamanItemKatalog > ada

Pada `const ada = new Set(pilihan.pilihanKomponen.map((p) => p.id));`

```text
komponen lama yang kini nonaktif tetap bisa dipertahankan
```

## src/app/(aplikasi)/penjualan/katalog/item/baru/page.tsx

### HalamanItemKatalogBaru

Pada `export default async function HalamanItemKatalogBaru({ searchParams }: { searchParams: Promise<{ kategori?: st`

```text
Tambah item katalog. ?kategori=<id> memilih kategori awal (tombol "+ Item" di halaman katalog).
```

### HalamanItemKatalogBaru > boleh

Pada `const boleh = perusahaan.filter((p) => !terakses || terakses.includes(p.id));`

```text
perusahaan lingkup aktif di urutan pertama, sisanya perusahaan aktif yang boleh diakses
```

## src/app/(aplikasi)/penjualan/katalog/page.tsx

### HalamanKatalog

Pada `export default async function HalamanKatalog() {`

```text
Katalog harga (hak katalog.kelola): kategori dua tingkat dan item untuk penyusunan proposal. Item = Barang & Jasa
yang sama dengan data induk, jadi barang stok lama ikut tampil (tanpa kategori bila belum dikelompokkan). Item
semua perusahaan yang boleh diakses ditampilkan dengan lencananya, supaya urutan satu kategori selalu lengkap.
```

## src/app/(aplikasi)/penjualan/penawaran/[id]/page.tsx

### HalamanDetailPenawaran

Pada `export default async function HalamanDetailPenawaran({ params }: { params: Promise<{ id: string }> }) {`

```text
Detail penawaran penjualan (D2 §7.3). Tidak mengikuti lingkup perusahaan (lingkup hanya pilihan tampilan, D1).
Ubah (draf) dan Ubah tampilan dipasang P28; tombol Cetak dari TombolCetakDokumen.
```

Pada `if (!bolehLihatHarga(pengguna)) return <DokumenFisik jenis="penawaran" id={id} />;`

```text
peran tanpa harga yang diberi hak lihat dokumen: hanya sisi fisik, tanpa angka uang (tahap 1 butir 7)
```

Pada `["Kepada", tujuanOtomatis(p, p.pelanggan).kepada],`

```text
otomatis, sama dengan dokumen cetak (src/lib/tujuanDokumen.ts)
```

## src/app/(aplikasi)/penjualan/penawaran/[id]/tampilan/page.tsx

### HalamanTampilanPenawaran

Pada `export default async function HalamanTampilanPenawaran({ params }: { params: Promise<{ id: string }> }) {`

```text
Ubah tampilan penawaran (D2 §7.1), juga untuk penawaran yang sudah dikonversi: teks, kop, nomor cetak, add on, baris.
```

## src/app/(aplikasi)/penjualan/penawaran/[id]/ubah/page.tsx

### HalamanUbahPenawaran

Pada `export default async function HalamanUbahPenawaran({ params }: { params: Promise<{ id: string }> }) {`

```text
Ubah penawaran draf (D2 §7.1): FormulirDokumenPenjualan terisi nilai tersimpan dengan ubahPenawaranFormulir. Formulir
selalu mengirim seluruh isian (kontrak P25), jadi baris, rencana termin, dan teks diganti seluruhnya. Penawaran yang
sudah dikonversi hanya mendapat kartu info dan tautan ke Ubah tampilan.
```

Pada `if (p.proyek && !opsi.daftarProyek.some((x) => x.id === p.proyek!.id)) opsi.daftarProyek.push({ id: p.proyek.i`

```text
pilihan yang tersimpan tetapi tidak ada di daftar (proyek selesai atau arsip, barang yang sudah tidak ditawarkan)
tetap ditampilkan supaya tidak hilang diam-diam saat disimpan; server tetap memvalidasi kepemilikannya
```

### penyusun > baris > barangId

Pada `barangId: b.barang.kode === KODE_BARANG_LAIN ? PILIHAN_BEBAS : b.barangId,`

```text
baris JASA-LAIN = item bebas; kirimannya barangId kosong dan nama, sama seperti saat dibuat
```

### penyusun > rencanaTermin > nilai

Pada `nilai: i === terakhir ? "" : b.nilai.toString(),`

```text
butir terakhir selalu menutup sisa, nilainya tidak diisi
```

## src/app/(aplikasi)/penjualan/penawaran/baru/page.tsx

### HalamanPenawaranBaru > pilihan

Pada `const pilihan = typeof q.perusahaan === "string" ? q.perusahaan : undefined;`

```text
parameter berulang (?leadId=a&leadId=b) berupa larik dan diabaikan, supaya tidak masuk ke penyaring Prisma
```

### HalamanPenawaranBaru > p

Pada `const p = perusahaanFormulir(lingkup);`

```text
lingkup satu perusahaan aktif = perusahaan itu; gabungan dan lingkup arsip memilih perusahaan penerbit (D2 §7.1)
```

### HalamanPenawaranBaru > lead

Pada `const lead =`

```text
prapengisian dari lead CRM (D4 §8 no. 16): lead aktif yang sudah berpelanggan, milik perusahaan lingkup bila satu
perusahaan; di gabungan perusahaan penerbit = perusahaan lead
```

### HalamanPenawaranBaru

Pada `tampilPerusahaan={p === PERUSAHAAN_UTAMA ? "tersembunyi" : p ? "bacaSaja" : { gantiHref: lead ? null : "/penju`

```text
pola formulir akar halaman lama (KONTRAK-TAMBAHAN): utama hanya isian tersembunyi
```

Pada `lead={lead ? { id: lead.id, nama: lead.nama, namaUsaha: lead.namaUsaha, pelangganId: lead.pelangganId!, href: `

```text
tautan ke halaman lead hanya untuk pemegang lead.lihat; lead di atas sudah disaring ke lingkup dan perusahaan aktif
```

## src/app/(aplikasi)/penjualan/penawaran/page.tsx

### HalamanPenawaran > lihatHarga

Pada `const lihatHarga = bolehLihatHarga(pengguna);`

```text
peran tanpa harga yang diberi hak dokumen: kolom uang tidak dirender (tahap 1 butir 7)
```

### HalamanPenawaran > lihatProyek

Pada `const lihatProyek = punyaHak(pengguna, "proyek.lihat");`

```text
Lingkup perusahaan (D1 §7.4): satu perusahaan = dokumen miliknya; gabungan = semua + kolom Perusahaan.
Saringan proyek ?proyek= (D5 §7.3); pencarian juga mencocokkan nomor cetak (D2 §7.1).
```

### HalamanPenawaran > [total, daftarPenawaran, daftarProyek]

Pada `lihatProyek ? db.proyek.findMany({ where: saringPerusahaan(perusahaanId), orderBy: { kode: "asc" }, select: { `

```text
pilihan saringan proyek hanya untuk pemegang proyek.lihat; ?proyek= tetap menyaring tanpa hak itu
```

## src/app/(aplikasi)/penjualan/penerimaan/[id]/page.tsx

### HalamanDetailPenerimaan

Pada `export default async function HalamanDetailPenerimaan({ params }: { params: Promise<{ id: string }> }) {`

```text
Detail penerimaan penjualan sebagai kuitansi (D2 §7.3) dengan lampiran bukti transfer. Terima dari dan keperluan
kosong memakai bawaan data cetak kuitansi. Ubah tampilan dipasang P28; tombol Cetak mencetak kwitansi lewat TombolCetakDokumen.
```

Pada `if (!bolehLihatHarga(pengguna)) return <DokumenFisik jenis="penerimaan" id={id} />;`

```text
peran tanpa harga yang diberi hak lihat dokumen: hanya sisi fisik, tanpa angka uang (tahap 1 butir 7)
```

## src/app/(aplikasi)/penjualan/penerimaan/[id]/tampilan/page.tsx

### HalamanTampilanPenerimaan

Pada `export default async function HalamanTampilanPenerimaan({ params }: { params: Promise<{ id: string }> }) {`

```text
Ubah tampilan kuitansi penerimaan (D2 §7.1): judul, nomor kuitansi, terima dari, digunakan untuk, kop, catatan.
```

## src/app/(aplikasi)/penjualan/penerimaan/baru/page.tsx

### HalamanPenerimaanPenjualanBaru > faktur

Pada `const faktur = fakturMentah && (await bolehAksesPerusahaan(fakturMentah.perusahaanId)) ? fakturMentah : null;`

```text
dokumen perusahaan yang tidak boleh diakses diperlakukan sama dengan id yang tidak ada (temuan tinjau T1 no. 1)
```

### HalamanPenerimaanPenjualanBaru > perusahaanId

Pada `const perusahaanId = faktur?.perusahaanId ?? PERUSAHAAN_UTAMA;`

```text
dokumen anak (D1 §8.4): kas milik perusahaan faktur atau bersama, akun PPh 23 dan kop dari perusahaan faktur
```

## src/app/(aplikasi)/penjualan/penerimaan/page.tsx

### HalamanPenerimaanPenjualan > lihatHarga

Pada `const lihatHarga = bolehLihatHarga(pengguna);`

```text
peran tanpa harga yang diberi hak dokumen: kolom uang tidak dirender (tahap 1 butir 7)
```

### HalamanPenerimaanPenjualan > lihatProyek

Pada `const lihatProyek = punyaHak(pengguna, "proyek.lihat");`

```text
Lingkup perusahaan (D1 §7.4); saringan proyek lewat faktur lalu pesanan (D5 §7.3), tidak dipasang bila "semua";
pencarian juga mencocokkan nomor kuitansi (nomor cetak)
```

### HalamanPenerimaanPenjualan > [total, daftarPenerimaan, daftarProyek]

Pada `lihatProyek ? db.proyek.findMany({ where: saringPerusahaan(perusahaanId), orderBy: { kode: "asc" }, select: { `

```text
pilihan saringan proyek hanya untuk pemegang proyek.lihat; ?proyek= tetap menyaring tanpa hak itu
```

## src/app/(aplikasi)/penjualan/pengiriman/baru/page.tsx

### HalamanPengirimanBaru > pesanan

Pada `const pesanan = pesananMentah && (await bolehAksesPerusahaan(pesananMentah.perusahaanId)) ? pesananMentah : nu`

```text
dokumen perusahaan yang tidak boleh diakses diperlakukan sama dengan id yang tidak ada (temuan tinjau T1 no. 1)
```

### HalamanPengirimanBaru > daftarGudang

Pada `const daftarGudang = await db.gudang.findMany({ where: saringMilikAtauBersama(pesanan?.perusahaanId), orderBy:`

```text
dokumen anak (D1 §8.4): gudang milik perusahaan pesanan atau bersama
```

### HalamanPengirimanBaru > barisUntukPemilih > labelBarang

Pada `` labelBarang: `${l.barang.kode} - ${l.nama ?? l.barang.nama}${l.bagian ? ` · ${l.bagian}` : ""}`, ``

```text
nama tampil dan seksi (D2 §8.3); baris lama tanpa nama dan seksi memberi teks yang sama
```

## src/app/(aplikasi)/penjualan/pengiriman/page.tsx

### HalamanPengiriman > { perusahaanId }

Pada `const { perusahaanId } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4): satu perusahaan = dokumen miliknya; gabungan = semua + kolom Perusahaan
```

### HalamanPengiriman > [total, daftarPengiriman, antrean]

Pada `bolehBuat ? pesananMenungguDikirim(perusahaanId) : null,`

```text
Antrean kerja: jalan masuk Gudang ke formulir Kirim, karena halaman Pesanan Penjualan bukan haknya
```

## src/app/(aplikasi)/penjualan/pesanan/[id]/page.tsx

### HalamanDetailPesanan

Pada `export default async function HalamanDetailPesanan({ params, searchParams }: { params: Promise<{ id: string }>`

```text
Detail pesanan penjualan (D2 §7.3) dengan termin pembayaran. Tombol Kirim, Uang Muka, dan Fakturkan memakai syarat
yang sama dengan daftar pesanan. Ubah tampilan dan ubah termin dipasang P28; Cetak tagihan ada di panel termin untuk butir yang sudah ditagih.

Pesanan tidak punya dokumen cetak sendiri; yang dikirim ke klien adalah tagihan termin. Unduh PDF, Cetak, dan kartu
pratinjau memakai butir termin pilihan (?termin=id), bawaan butir terakhir yang sudah ditagih, kalau belum ada butir
pertama (tercetak DRAF). Pesanan tanpa termin hanya menampilkan keterangan.
```

Pada `if (!bolehLihatHarga(pengguna)) return <DokumenFisik jenis="pesanan" id={id} />;`

```text
peran tanpa harga yang diberi hak lihat dokumen: hanya sisi fisik, tanpa angka uang (tahap 1 butir 7)
```

### HalamanDetailPesanan > terkirimSemua

Pada `const terkirimSemua = p.baris.every((l) => Number(l.jumlahTerkirim) >= Number(l.jumlah));`

```text
syarat tombol sama dengan daftar pesanan (src/app/(aplikasi)/penjualan/pesanan/page.tsx)
```

### HalamanDetailPesanan > adaTurunan

Pada `const adaTurunan =`

```text
dihitung dari daftar yang sudah disaring hak, supaya kartu tidak tampil kosong (tinjauan P27 R5)
```

### HalamanDetailPesanan

Pada `["Kepada", tujuanOtomatis(p, p.pelanggan).kepada],`

```text
otomatis, sama dengan dokumen cetak (src/lib/tujuanDokumen.ts)
```

## src/app/(aplikasi)/penjualan/pesanan/[id]/tampilan/page.tsx

### HalamanTampilanPesanan

Pada `export default async function HalamanTampilanPesanan({ params }: { params: Promise<{ id: string }> }) {`

```text
Ubah tampilan pesanan penjualan (D2 §7.1): teks surat, kop, isian event, dan teks baris. Pesanan tidak punya nomor cetak.
```

## src/app/(aplikasi)/penjualan/pesanan/[id]/termin/page.tsx

### HalamanTerminPesanan

Pada `export default async function HalamanTerminPesanan({ params }: { params: Promise<{ id: string }> }) {`

```text
Ubah rencana termin pesanan (D2 §7.1, §3.8). Basis = total pesanan sebelum PPN, PPN = PPN pesanan. Rencana hanya
bisa diganti selama belum ada butir yang ditagih atau dibayar; server memeriksa ulang di dalam transaksi.
```

### HalamanTerminPesanan > nilaiAwal > nilai

Pada `nilai: i === terakhir ? "" : b.nilai.toString(),`

```text
butir terakhir selalu menutup sisa, nilainya tidak diisi
```

## src/app/(aplikasi)/penjualan/pesanan/baru/page.tsx

### HalamanPesananPenjualanBaru > p

Pada `const p = perusahaanFormulir(lingkup);`

```text
lingkup satu perusahaan aktif = perusahaan itu; gabungan dan lingkup arsip memilih perusahaan penerbit (D2 §7.1)
```

### HalamanPesananPenjualanBaru

Pada `tampilPerusahaan={p === PERUSAHAAN_UTAMA ? "tersembunyi" : p ? "bacaSaja" : { gantiHref: "/penjualan/pesanan/b`

```text
pola formulir akar halaman lama (KONTRAK-TAMBAHAN): utama hanya isian tersembunyi
```

## src/app/(aplikasi)/penjualan/pesanan/page.tsx

### terminLunas

Pada `function terminLunas(rencana: readonly { no: number; jumlah: Desimal; uangMuka: { jumlah: Desimal }[] }[], ppn`

```text
Butir termin lunas: Σ uang muka butir >= nilai butir termasuk PPN (brutoRencana, sama dengan progres termin).
```

### HalamanPesananPenjualan > lihatHarga

Pada `const lihatHarga = bolehLihatHarga(pengguna);`

```text
peran tanpa harga yang diberi hak dokumen: kolom uang tidak dirender (tahap 1 butir 7)
```

### HalamanPesananPenjualan > lihatProyek

Pada `const lihatProyek = punyaHak(pengguna, "proyek.lihat");`

```text
Lingkup perusahaan (D1 §7.4) dan saringan proyek ?proyek= (D5 §7.3); pencarian tidak berubah (D2 §7.1)
```

### HalamanPesananPenjualan > [total, daftarPesanan, daftarProyek]

Pada `lihatProyek ? db.proyek.findMany({ where: saringPerusahaan(perusahaanId), orderBy: { kode: "asc" }, select: { `

```text
pilihan saringan proyek hanya untuk pemegang proyek.lihat; ?proyek= tetap menyaring tanpa hak itu
```

## src/app/(aplikasi)/penjualan/retur/baru/page.tsx

### HalamanReturPenjualanBaru > faktur

Pada `const faktur = fakturMentah && (await bolehAksesPerusahaan(fakturMentah.perusahaanId)) ? fakturMentah : null;`

```text
dokumen perusahaan yang tidak boleh diakses diperlakukan sama dengan id yang tidak ada (temuan tinjau T1 no. 1)
```

### HalamanReturPenjualanBaru > daftarGudang

Pada `const daftarGudang = await db.gudang.findMany({ where: saringMilikAtauBersama(faktur?.perusahaanId), orderBy: `

```text
dokumen anak (D1 §8.4): gudang milik perusahaan faktur atau bersama
```

### HalamanReturPenjualanBaru > sisa

Pada `const sisa = sisaReturPerBaris(faktur.baris, faktur.retur.flatMap((r) => r.baris));`

```text
per baris faktur (D2 §7.6): retur menunjuk barisFakturId, sisa sudah dikurangi retur sebelumnya
```

## src/app/(aplikasi)/penjualan/retur/page.tsx

### HalamanReturPenjualan > { perusahaanId }

Pada `const { perusahaanId } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4): satu perusahaan = dokumen miliknya; gabungan = semua + kolom Perusahaan
```

## src/app/(aplikasi)/penjualan/uang-muka/[id]/page.tsx

### HalamanDetailUangMuka

Pada `export default async function HalamanDetailUangMuka({ params }: { params: Promise<{ id: string }> }) {`

```text
Detail uang muka pelanggan sebagai kuitansi DP (D2 §7.3): termin yang dibayar, pemakaian di faktur, dan lampiran
bukti transfer. Keperluan kosong memakai bawaan data cetak kuitansi DP. Ubah tampilan dipasang P28; tombol Cetak mencetak kwitansi DP lewat TombolCetakDokumen.
```

Pada `if (!bolehLihatHarga(pengguna)) return <DokumenFisik jenis="uang-muka" id={id} />;`

```text
peran tanpa harga yang diberi hak lihat dokumen: hanya sisi fisik, tanpa angka uang (tahap 1 butir 7)
```

### HalamanDetailUangMuka > keperluan

Pada `` const keperluan = u.keperluan || (u.rencanaTermin ? `Pembayaran ${u.rencanaTermin.label}${u.pesanan.namaEvent  ``

```text
sama dengan keperluan bawaan kuitansi DP di dataCetakPenjualan
```

## src/app/(aplikasi)/penjualan/uang-muka/[id]/tampilan/page.tsx

### HalamanTampilanUangMuka

Pada `export default async function HalamanTampilanUangMuka({ params }: { params: Promise<{ id: string }> }) {`

```text
Ubah tampilan kuitansi uang muka (D2 §7.1): judul, nomor kuitansi, terima dari, digunakan untuk, kop.
```

## src/app/(aplikasi)/penjualan/uang-muka/baru/page.tsx

### HalamanUangMukaBaru > pesananId

Pada `const pesananId = typeof q.pesananId === "string" ? q.pesananId : undefined;`

```text
parameter berulang berupa larik dan diabaikan, supaya tidak masuk ke penyaring Prisma
```

### HalamanUangMukaBaru > pesanan

Pada `const pesanan = pesananMentah && (await bolehAksesPerusahaan(pesananMentah.perusahaanId)) ? pesananMentah : nu`

```text
dokumen perusahaan yang tidak boleh diakses diperlakukan sama dengan id yang tidak ada (temuan tinjau T1 no. 1)
```

### HalamanUangMukaBaru > perusahaanId

Pada `const perusahaanId = pesanan?.perusahaanId ?? PERUSAHAAN_UTAMA;`

```text
dokumen anak (D1 §8.4): kas milik perusahaan pesanan atau bersama, pajak dan kop dari perusahaan pesanan
```

### HalamanUangMukaBaru > nilaiBruto

Pada `const nilaiBruto = progres`

```text
batas sama dengan buatUangMuka: pesanan bertermin memakai PPN pesanan dan nilai kontrak termin, tanpa termin rumus lama
```

### HalamanUangMukaBaru > butirTerpilih

Pada `const butirTerpilih = progres?.butir.find((b) => b.id === rencanaTerminId) ?? null;`

```text
butir termin terpilih (?rencanaTerminId): jumlah bawaan = sisa butir, dibatasi batas pesanan
```

### HalamanUangMukaBaru

Pada `<input id="jumlah" type="number" name="jumlah" step="0.01" min={0} max={batas} defaultValue={maks} required cl`

```text
batas peramban = batas pesanan, karena pilihan termin bisa diganti; batas per butir diperiksa server
```

## src/app/(aplikasi)/penjualan/uang-muka/page.tsx

### HalamanUangMuka > lihatHarga

Pada `const lihatHarga = bolehLihatHarga(pengguna);`

```text
peran tanpa harga yang diberi hak dokumen: kolom uang tidak dirender (tahap 1 butir 7)
```

### HalamanUangMuka > { perusahaanId }

Pada `const { perusahaanId } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4); pencarian juga mencocokkan nomor kuitansi (nomor cetak)
```

## src/app/(aplikasi)/persediaan/kerusakan/page.tsx

### PilihanProyek

Pada `function PilihanProyek({ id, daftarProyek, nilai }: { id: string; daftarProyek: Proyek[]; nilai?: string | nul`

```text
Pilihan event opsional; disembunyikan bila belum ada proyek aktif.
```

### FormUbahData

Pada `function FormUbahData({ p, daftarProyek }: { p: DokumenUbah; daftarProyek: Proyek[] }) {`

```text
Ubah metadata (bukan jumlah barang, tidak menyentuh stok): boleh selama tidak MENUNGGU.
```

### HalamanKerusakanBarang > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4, §8.4): dokumen milik perusahaan lingkup; pilihan gudang dan barang tersaring, yang
berpemilik diberi akhiran kode di gabungan. Proyek tidak disaring: peminjaman dan kerusakan boleh melayani event
perusahaan lain (catatan B D1 §3.3).
```

### HalamanKerusakanBarang > [daftarGudang, daftarProyek, daftarBarang, daftarStok, diaju

Pada `db.barang.findMany({ where: { jenis: "BARANG", ...milik, perusahaan: { aktif: true } }, orderBy: { kode: "asc"`

```text
barang perusahaan arsip ditolak server (P13), jadi tidak ditawarkan
```

### HalamanKerusakanBarang > diLuarGudang

Pada `const diLuarGudang = await petaDiLuar(db, { gudangId });`

```text
barang yang sedang dipinjam keluar tidak ada di rak, jadi tidak bisa dilaporkan rusak dari gudang ini
```

### HalamanKerusakanBarang

Pada `<div className="md:hidden divide-y divide-slate-100">`

```text
Mobile (< md): kartu per dokumen
```

Pada `<div className="hidden md:block bungkus-tabel">`

```text
Desktop (md+): tabel
```

### AksiRiwayat

Pada `function AksiRiwayat({`

```text
Aksi di baris Riwayat: tautkan PS (opsional, jejak akuntansi tambahan), kelola foto bukti dan hapus (Admin ke atas).
```

## src/app/(aplikasi)/persediaan/page.tsx

### HalamanPersediaan > lihatHarga

Pada `const lihatHarga = bolehLihatHarga(pengguna);`

```text
Gudang tidak menerima harga: kolom harga, margin, dan nilai rupiah persediaan tidak dihitung maupun dirender
```

### HalamanPersediaan > { perusahaanId }

Pada `const { perusahaanId } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4, §8.4): stok menurut pemilik barang; gabungan = kueri lama + kolom Perusahaan
```

## src/app/(aplikasi)/persediaan/peminjaman/page.tsx

### labelFoto

Pada `function labelFoto(foto: Foto[]): { id: string; label: string }[] {`

```text
Label per tahap ("Keluar 1", "Kembali 2"); dipakai TautanFoto dan Kelola foto supaya nomornya sama.
```

### FormUbahData

Pada `function FormUbahData({ p, daftarProyek }: { p: DokumenUbah; daftarProyek: Proyek[] }) {`

```text
Ubah metadata (bukan jumlah barang, stok tidak tersentuh): boleh selama tidak MENUNGGU/ditutup.
```

### PilihanProyek

Pada `function PilihanProyek({ id, daftarProyek, nilai }: { id: string; daftarProyek: Proyek[]; nilai?: string | nul`

```text
Pilihan event opsional; disembunyikan bila belum ada proyek aktif.
```

### HalamanPeminjamanBarang > bolehLihatSemua

Pada `const bolehLihatSemua = !hanyaPeminjamanSendiri(pengguna);`

```text
Kru & Guest fokus HANYA di form ajukan pinjam/kembali dan status pengajuan sendiri. Kartu "Menunggu persetujuan"
dan "Sedang di luar" mereka hanya memuat peminjaman yang dicatatnya sendiri (saringPeminjamanSendiri), dan
"Riwayat" (data semua pengguna) cuma untuk Gudang/Pemilik/Superadmin.
```

### HalamanPeminjamanBarang > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4, §8.4): dokumen milik perusahaan lingkup; pilihan gudang dan barang tersaring, yang
berpemilik diberi akhiran kode di gabungan. Proyek tidak disaring: peminjaman dan kerusakan boleh melayani event
perusahaan lain (catatan B D1 §3.3).
```

### HalamanPeminjamanBarang > [daftarGudang, daftarProyek, daftarBarang, daftarStok, saran

Pada `daftarProyekAktif(),`

```text
Tanpa cek hak data-induk: GUDANG tidak punya hak Proyek, tetapi kru perlu menandai event yang dilayani.
```

Pada `db.barang.findMany({ where: { jenis: "BARANG", ...milik, perusahaan: { aktif: true } }, orderBy: { kode: "asc"`

```text
barang perusahaan arsip ditolak server (P13), jadi tidak ditawarkan
```

### HalamanPeminjamanBarang > diLuarGudang

Pada `const diLuarGudang = await petaDiLuar(db, { gudangId });`

```text
Tersedia = StokBarang.jumlah dikurangi yang sedang dipinjam dari gudang ini (peminjaman tidak mengurangi StokBarang)
```

### HalamanPeminjamanBarang

Pada `{bolehBuat && bolehLihatSemua && <FormUbahData p={p} daftarProyek={daftarProyek} />}`

```text
Sesudah disetujui, data pinjaman hanya diubah peran yang mengurus semua peminjaman; Kru dan Guest cukup mengajukan kembali
```

Pada `<div className="md:hidden divide-y divide-slate-100">`

```text
Mobile (< md): kartu per dokumen
```

Pada `<div className="hidden md:block bungkus-tabel">`

```text
Desktop (md+): tabel
```

### AksiRiwayat

Pada `function AksiRiwayat({`

```text
Aksi di baris Riwayat: tautkan PS (SELISIH), kelola foto bukti dan hapus (Admin ke atas).
```

Pada `{daftarPs.filter((ps) => ps.gudangId === p.gudangId && ps.perusahaanId === p.perusahaanId).map((ps) => (`

```text
Hanya PS gudang dokumen ini; PS gudang lain tidak mengurangi stok gudang yang kehilangan barang
```

## src/app/(aplikasi)/persediaan/penyesuaian/baru/page.tsx

### HalamanPenyesuaianBaru > lihatHarga

Pada `const lihatHarga = bolehLihatHarga(pengguna);`

```text
Gudang tidak menerima harga: harga pokok tidak dikirim, server yang menilai selisihnya (src/lib/aksi/persediaan.ts)
```

### HalamanPenyesuaianBaru > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Dokumen persediaan milik pemilik barang (P13): lingkup satu perusahaan = barang, gudang, dan akun lawan miliknya atau
bersama; gabungan = semua, yang berpemilik diberi akhiran kode. Barang perusahaan arsip tidak ditawarkan (ditolak server).
```

### HalamanPenyesuaianBaru > daftarStok

Pada `const daftarStok = await db.stokBarang.findMany({ where: { gudangId: { in: daftarGudang.map((g) => g.id) }, ba`

```text
stok hanya untuk gudang dan barang yang ditawarkan, supaya angka perusahaan lain tidak ikut terkirim (tinjauan P16 R3)
```

### HalamanPenyesuaianBaru

Pada `<select id="gudangId" name="gudangId" required className="isian" defaultValue={gudangTerpilih.id} key={gudangT`

```text
ganti gudang = muat ulang halaman agar stok sekarang ikut berubah
```

## src/app/(aplikasi)/persediaan/penyesuaian/page.tsx

### HalamanPenyesuaianPersediaan > lihatHarga

Pada `const lihatHarga = bolehLihatHarga(pengguna);`

```text
Gudang tidak menerima nilai rupiah penyesuaian (src/lib/hakAkses.ts, bolehLihatHarga)
```

### HalamanPenyesuaianPersediaan > { perusahaanId }

Pada `const { perusahaanId } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4): satu perusahaan = dokumen miliknya saja; gabungan = kueri lama + kolom Perusahaan
```

## src/app/(aplikasi)/persediaan/pindah/baru/page.tsx

### HalamanPindahBarangBaru > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Dokumen persediaan milik pemilik barang (P13): lingkup satu perusahaan = barang dan gudang miliknya (gudang bersama
ikut); gabungan = semua, yang berpemilik diberi akhiran kode. Barang perusahaan arsip tidak ditawarkan (ditolak server).
```

### HalamanPindahBarangBaru > daftarStok

Pada `const daftarStok = await db.stokBarang.findMany({ where: { gudangId: { in: daftarGudang.map((g) => g.id) }, ba`

```text
stok hanya untuk gudang dan barang yang ditawarkan, supaya angka perusahaan lain tidak ikut terkirim (tinjauan P16 R3)
```

### HalamanPindahBarangBaru > diLuar

Pada `const diLuar = await petaDiLuar(db, { barangIds: daftarBarang.map((b) => b.id) });`

```text
tersedia untuk dipindah = stok dikurangi yang sedang dipinjam dari gudang itu
```

## src/app/(aplikasi)/persediaan/pindah/page.tsx

### HalamanPindahBarang > { perusahaanId }

Pada `const { perusahaanId } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4): satu perusahaan = dokumen miliknya saja; gabungan = kueri lama + kolom Perusahaan
```

## src/app/(aplikasi)/proyek/[id]/keuangan/bayar/[dokId]/page.tsx

### HalamanDetailBayarMitra

Pada `export default async function HalamanDetailBayarMitra({ params }: { params: Promise<{ id: string; dokId: strin`

```text
Detail Pembayaran ke Mitra (D5 §7.2): rincian, alur persetujuan, hapus, dan bukti transfer. Dokumen yang tidak milik
proyek di URL memberi 404. Sesudah dihapus, pengguna dibawa ke tab Bagi hasil (atau halaman yang boleh ia buka).
```

## src/app/(aplikasi)/proyek/[id]/keuangan/bayar/baru/page.tsx

### HalamanBayarMitraBaru

Pada `export default async function HalamanBayarMitraBaru({ params, searchParams }: { params: Promise<{ id: string }`

```text
Formulir Pembayaran ke Mitra (D5 §7.2): pengembalian modal atau bagi laba. Angka hak dan terutang mitra (nilai bawaan
jenis dan jumlah) hanya dimuat untuk pemegang bagi-hasil.lihat; tanpa hak itu isian tetap bisa dipakai tanpa nilai
bawaan. Akun kas/bank disaring perusahaan proyek. Aksi buatPembayaranMitra memvalidasi ulang semuanya.
```

Pada `if (!proyek.perusahaan.aktif)`

```text
tinjauan P37 S2: perusahaan proyek yang diarsipkan tidak menerima dokumen mitra baru, jadi formulir tidak dijalankan
```

### HalamanBayarMitraBaru > sisaServer

Pada `const sisaServer = new Map<string, number>();`

```text
tinjauan P37 S1: sisa modal sama dengan batas server buatPembayaranMitra (draf dan pengajuan MODAL yang belum ditolak
ikut memesan sisa), tanpa kunci karena halaman hanya membaca
```

## src/app/(aplikasi)/proyek/[id]/keuangan/page.tsx

### Tab

Pada `type Tab = "ringkasan" | "anggaran" | "biaya" | "pendapatan" | "bagi-hasil";`

```text
Detail keuangan satu proyek (D5 §7.2): tujuh KPI, rekonsiliasi dengan LPJ, lalu tab Anggaran vs realisasi, Anggaran,
Biaya aktual, Pendapatan, dan Bagi hasil. Halaman detail memakai perusahaan proyek itu sendiri, bukan lingkup aktif
(D5 §4.7). Tab Bagi hasil dan data mitra hanya dimuat untuk pemegang bagi-hasil.lihat; tab Biaya membuang baris bagi
laba per mitra bagi yang tidak memegangnya (tinjauan P35 R4). Kepala halaman memuat Pratinjau PDF, Unduh PDF
(/cetak/proyek/[id]/keuangan), dan Simpan PDF ke berkas bagi yang boleh mengunggah lampiran laporan keuangan proyek;
laporan yang sudah disimpan tampil di kartu Laporan tersimpan di bawah tab.
```

### HalamanDetailKeuanganProyek > milik

Pada `const milik = await db.proyek.findUnique({ where: { id }, select: { perusahaanId: true } });`

```text
proyek perusahaan yang tidak boleh diakses diperlakukan sama dengan proyek yang tidak ada (temuan tinjau T1 no. 1)
```

### HalamanDetailKeuanganProyek

Pada `<PanelHargaJualUsulan proyekId={proyek.id} anggaran={r.anggaran} pengguna={pengguna} />`

```text
Grade event dan harga jual usulan: komponen kosong bagi yang tidak memegang grade-event.kelola
```

Pada `<LampiranBerkas`

```text
Laporan yang disimpan lewat "Simpan PDF ke berkas". Hak lihat jenis, folder terbatas, dan proyek terbatas dinilai LampiranBerkas.
```

### TabRingkasan

Pada `async function TabRingkasan({ r, pengguna }: { r: RingkasanKeuangan; pengguna: PenggunaSesi }) {`

```text
---------- Anggaran vs realisasi ----------
```

### bannerSinkron

Pada `function bannerSinkron(sp: Record<string, string | string[] | undefined>): string[] | null {`

```text
---------- Anggaran ----------
```

### TabAnggaran > baris

Pada `const baris = boleh("grade-event.kelola") ? semuaBaris : semuaBaris.map((b) => ({ ...b, catatan: catatanTanpaH`

```text
catatan hasil impor memuat NET dan harga jual per satuan, jadi disaring untuk peran tanpa grade-event.kelola
```

### TabAnggaran > pilihan

Pada `const pilihan = await muatPilihanKatalogBiaya(db, [...new Set(baris.flatMap((b) => (b.itemBiayaId ? [b.itemBia`

```text
kategori dan item Katalog Biaya dimuat sekali untuk semua formulir baris, lalu disaring di klien
```

### TabAnggaran > tampilSamakan

Pada `const tampilSamakan = baris.length > 0 && ubah && boleh("data-induk.tulis") && (anggaranLpj === null || !D(ang`

```text
kontrak perbaikan P34 R3: tombol Samakan hanya bila proyek sudah punya baris anggaran
```

### TabAnggaran

Pada `{b.itemBiayaId && b.hargaSatuan !== null && D(b.hargaSatuan).isZero() && (`

```text
baris sendiri di bawah uraian supaya tetap terlihat di HP, tidak tertutup kolom aksi yang lengket
```

### TabBiaya

Pada `async function TabBiaya({`

```text
---------- Biaya aktual ----------
```

### TabBiaya > bolehTalangan

Pada `const bolehTalangan = punyaHak(pengguna, "talangan-mitra.buat") && proyek.perusahaan.aktif;`

```text
tinjauan P37 S2: dokumen mitra tidak bisa dicatat untuk perusahaan yang diarsipkan, jadi tombolnya disembunyikan
```

### TabPendapatan

Pada `async function TabPendapatan({ proyek, pengguna }: { proyek: ProyekKeuangan; pengguna: PenggunaSesi }) {`

```text
---------- Pendapatan ----------
```

### TabPendapatan > PerusahaanDok

Pada `type PerusahaanDok = { id: string; kode: string; nama: string; warna: string | null };`

```text
tinjauan P37 R5: dokumen perusahaan lain yang masih menaut proyek tetap dihitung (sama dengan ringkasan), tetapi diberi
lencana perusahaannya supaya bedanya dengan kartu impor di tab Anggaran terlihat
```

### TabBagiHasil

Pada `async function TabBagiHasil({ proyek, r, bh, pengguna, sp }: { proyek: ProyekKeuangan; r: RingkasanKeuangan; b`

```text
---------- Bagi hasil ----------
```

### TabBagiHasil > aktif

Pada `const aktif = proyek.perusahaan.aktif;`

```text
tinjauan P37 S2: pembuat dokumen mitra disembunyikan bila perusahaan proyek diarsipkan
```

### TabBagiHasil > daftarMitraInduk

Pada `const daftarMitraInduk = buatMitra || ubahMitra ? await db.mitra.findMany({ where: { aktif: true }, select: { `

```text
pilihan data induk Mitra untuk isian nama (nama yang sudah ada dipakai ulang, nama baru membuat mitra baru)
```

### DaftarMitraInduk

Pada `function DaftarMitraInduk({ daftar }: { daftar: { id: string; nama: string }[] }) {`

```text
Pilihan data induk Mitra untuk isian nama mitra (satu datalist per halaman, dipakai formulir tambah dan ubah).
```

## src/app/(aplikasi)/proyek/[id]/keuangan/talangan/[dokId]/page.tsx

### HalamanDetailTalangan

Pada `export default async function HalamanDetailTalangan({ params }: { params: Promise<{ id: string; dokId: string `

```text
Detail Talangan Mitra (D5 §7.2): rincian, alur persetujuan, hapus, dan bukti. Dokumen yang tidak milik proyek di URL
memberi 404. Sesudah dihapus, pengguna dibawa ke tab Bagi hasil (atau halaman yang boleh ia buka).
```

## src/app/(aplikasi)/proyek/[id]/keuangan/talangan/baru/page.tsx

### HalamanTalanganBaru

Pada `export default async function HalamanTalanganBaru({ params }: { params: Promise<{ id: string }> }) {`

```text
Formulir Talangan Mitra (D5 §7.2): biaya proyek yang dibayar mitra dengan uangnya sendiri. Akun beban dikelompokkan
per kategori anggaran, tanpa akun kelompok dan akun Bagi Hasil Mitra Proyek, dan hanya akun milik perusahaan proyek
atau akun bersama. Aksi buatTalanganMitra memvalidasi ulang semuanya di server.
```

Pada `if (!proyek.perusahaan.aktif)`

```text
tinjauan P37 S2: perusahaan proyek yang diarsipkan tidak menerima dokumen mitra baru, jadi formulir tidak dijalankan
```

## src/app/(aplikasi)/proyek/[id]/page.tsx

### jadwal

Pada `function jadwal(mulai: Date | null, selesai: Date | null): string {`

```text
Ringkasan satu proyek (D5 §7.2): pekerjaan per modul, tampilan dan klien, akses berkas proyek (D7 §3.3.7), dan berkas
proyek, tanpa angka keuangan. Halaman detail memakai perusahaan proyek itu sendiri, bukan lingkup aktif (D5 §4.7).
Kartu Dokumen mitra memberi jalan membuat talangan dan pembayaran bagi peran yang diberi hak dokumennya walau tidak
melihat halaman keuangan (D5 §7.2).
```

### PESAN_TERSIMPAN

Pada `const PESAN_TERSIMPAN: Record<string, string> = { talangan: "Talangan mitra tersimpan.", bayar: "Pembayaran ke`

```text
tinjauan P37 R2: aksi buat dokumen mitra mengalihkan ke sini bila pembuatnya tidak boleh membuka detail dokumen
```

### HalamanRingkasanProyek > lihatHonor

Pada `const lihatHonor = boleh("sdm.lihat");`

```text
Penugasan crew (PenugasanProyek). Honor hanya untuk yang berhak SDM.
```

### HalamanRingkasanProyek

Pada `{proyek.perusahaan.aktif ? (`

```text
tinjauan P37 S2: dokumen mitra tidak bisa dicatat untuk perusahaan yang diarsipkan
```

## src/app/(aplikasi)/proyek/acuan-event/[id]/page.tsx

### KATEGORI

Pada `const KATEGORI = ["Produksi", "Vendor", "Logistik", "Talent / Artis", "Kru / Tenaga Kerja", "Pemasaran", "Venu`

```text
Satu rancangan RAB. Yang dikirim ke peramban bergantung pada grade-event.kelola: tanpa hak itu butir dilewatkan
butirUntukTim dan bagian harga (NET, grade, margin, total acara nyata, peringatan berisi rupiah, riwayat persetujuan)
tidak disusun; yang dikirim hanya harga resmi butir terpilih yang sudah dibulatkan. Selama Pemilik belum memilih grade,
harganya belum ada. Sesudah disetujui, harga dibaca dari potret, jadi margin grade yang berubah tidak menggesernya.

Rancangan berbentuk tabel (kolom tabel terisi) memakai TabelRab; bentuk lama tetap dibuka dengan EditorRancangan.
```

Pada `const KATEGORI = ["Produksi", "Vendor", "Logistik", "Talent / Artis", "Kru / Tenaga Kerja", "Pemasaran", "Venu`

```text
Kategori yang selalu ditawarkan, selain yang sudah dipakai di rancangannya.
```

### HalamanRancangan > riwayat

Pada `const riwayat = await db.persetujuanRancangan.findMany({ where: { rancanganId: id }, orderBy: { versi: "desc" `

```text
potret versi terbesar berlaku selama statusnya DISETUJUI; sesudah dibuka untuk revisi, semuanya tinggal riwayat
```

### HalamanRancangan > timeline

Pada `const timeline = (`

```text
data-label ditulis di sini, tidak menunggu LabelTabelKartu, karena isi tab ikut dihidrasi bersama TabelRab
```

## src/app/(aplikasi)/proyek/acuan-event/page.tsx

### tanggal

Pada `const tanggal = (d: Date | null) => (d ? d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year:`

```text
Acuan RAB per jenis event: pilih jenis dan satu RAB acara lama, lalu tabelnya disalin menjadi rancangan. Kelengkapan
NET dan catatan sumber tiap contoh, juga jumlah acuan ber-NET, hanya disusun untuk pemegang grade-event.kelola. Urutan
contohnya menurut jumlah barang, sama untuk semua peran, jadi tidak membocorkan kelengkapan NET.
```

### teksBulan

Pada `` const teksBulan = (t: string) => new Date(`${t.slice(0, 7)}-01T00:00:00Z`).toLocaleDateString("id-ID", { month ``

```text
"2026-04-23" atau "2026-12" menjadi "April 2026".
```

## src/app/(aplikasi)/proyek/keuangan/page.tsx

### rp

Pada `` const rp = (v: { toString(): string }) => `Rp ${Number(v.toString()).toLocaleString("id-ID")}`; ``

```text
Keuangan Proyek (D5 §7.2): anggaran, biaya aktual, dan margin semua proyek dalam lingkup perusahaan. Saringan status
bawaan "Semua status" (P-60). Total dihitung dari semua proyek tersaring (paling banyak 500), tabel dipaginasi 25.
Angka dari daftarKeuanganProyek, fungsi yang sama dengan panel Keuangan Proyek di beranda.
```

## src/app/(aplikasi)/proyek/page.tsx

### SEMUA

Pada `const SEMUA = "semua";`

```text
Proyek & Event (D5 §7.2): daftar proyek dalam lingkup perusahaan beserta jumlah pekerjaan per modul yang boleh
dilihat pengguna, tanpa angka keuangan. Saringan status bawaan menyembunyikan proyek diarsipkan. Tautan Keuangan
(halaman keuangan proyek, P37) hanya untuk pemegang anggaran-proyek.lihat.
```

Pada `const SEMUA = "semua";`

```text
Nilai saringan status: kosong = semua kecuali diarsipkan, "semua" = semua status, selain itu satu status.
```

## src/app/(aplikasi)/rekonsiliasi/event/[id]/page.tsx

### HalamanLpjEvent > milik

Pada `const milik = await db.proyek.findUnique({ where: { id }, select: { perusahaanId: true } });`

```text
proyek perusahaan yang tidak boleh diakses diperlakukan sama dengan proyek yang tidak ada (temuan tinjau T1 no. 1)
```

### HalamanLpjEvent > [pemilik, talangan, modalKembali]

Pada `const [pemilik, talangan, modalKembali] = await Promise.all([`

```text
perusahaan proyek (D1 §8.4) dan sisa hutang mitra proyek: talangan disetujui dikurangi pengembalian modal disetujui (D5 §8 no. 24)
```

### HalamanLpjEvent

Pada `<div className="space-y-4">`

```text
===== PEMASUKAN =====
```

Pada `<div className="space-y-4">`

```text
===== PENGELUARAN =====
```

## src/app/(aplikasi)/rekonsiliasi/kas-bank/page.tsx

### HalamanRekonsiliasiKasBank > { perusahaanId: p }

Pada `const { perusahaanId: p } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §8.4, R-12): pilihan akun = akun kas/bank milik perusahaan lingkup atau bersama. Perhitungan
per akun TIDAK disaring perusahaan, karena saldo rekening koran mencakup semua jurnal akun itu.
```

### HalamanRekonsiliasiKasBank > terlihat

Pada `const terlihat = (perusahaanId: string) => !terakses || terakses.includes(perusahaanId);`

```text
Akun bersama (keputusan user sesudah tahap 2 no. 5, temuan tinjau T2 no. 2): jurnal perusahaan yang tidak boleh
diakses tetap dihitung di saldo dan tampil sebagai baris, tetapi nomor, keterangan, dan kode perusahaannya disamarkan
dan tidak bisa dipilih untuk dicocokkan.
```

### HalamanRekonsiliasiKasBank > [mutasi, baris, saldoBukuAgg, saldoTerakhir, jurnalLainUtama

Pada `p === PERUSAHAAN_UTAMA && !akun.perusahaanId`

```text
Di lingkup utama, akun bersama baru perlu catatan bila memang ada jurnal perusahaan lain di akun ini (tinjauan P18 S1)
```

### HalamanRekonsiliasiKasBank > dipakaiLain

Pada `const dipakaiLain = !akun.perusahaanId && (p !== PERUSAHAAN_UTAMA || jurnalLainUtama > 0);`

```text
R-12: rekening bersama tidak bisa direkonsiliasi per perusahaan. Di lingkup utama catatan hanya tampil bila akun ini
juga dipakai perusahaan lain, jadi tampilan peran lama (semua jurnal milik utama) tetap sama.
```

### HalamanRekonsiliasiKasBank > nomorJurnal

Pada `const nomorJurnal = (j: { nomor: string; perusahaanId: string }) =>`

```text
Nomor jurnal milik perusahaan di luar lingkup tunggal diberi akhiran kode perusahaannya
```

## src/app/(aplikasi)/rekonsiliasi/mutasi/page.tsx

### HalamanImporMutasi > { perusahaanId: p }

Pada `const { perusahaanId: p } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §8.4): pilihan akun dan berkas yang sudah diimpor hanya untuk akun kas/bank milik perusahaan
lingkup atau bersama; gabungan = semua, akun berpemilik diberi akhiran kode
```

## src/app/(aplikasi)/rekonsiliasi/page.tsx

### HalamanRekonsiliasi > { perusahaanId }

Pada `const { perusahaanId } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §8.4): satu perusahaan = event miliknya saja; gabungan = semua event dengan kolom Perusahaan
```

## src/app/(aplikasi)/sdm/karyawan/impor/templat/route.ts

### runtime

Pada `export const runtime = "nodejs";`

```text
Templat impor karyawan (CSV atau XLSX) berisi kepala kolom dan satu baris contoh. Hak sama dengan halaman impor.
```

## src/app/(aplikasi)/sdm/komponen-gaji/page.tsx

### HalamanKomponenGaji

Pada `export default async function HalamanKomponenGaji() {`

```text
Komponen gaji berversi (karyawan inhouse): pengajuan oleh pemegang hak Penggajian, keputusan oleh Owner. Versi
berlaku di bulan P = versi disetujui dengan bulan mulai paling akhir yang <= P. Riwayat tidak pernah ditimpa.
```

## src/app/(aplikasi)/sdm/penggajian/baru/page.tsx

### HalamanPenggajianBaru > [lingkup, semuaPerusahaan, sp]

Pada `const [lingkup, semuaPerusahaan, sp] = await Promise.all([lingkupPerusahaan(), daftarPerusahaanTerakses(), sea`

```text
Satu proses gaji = karyawan satu perusahaan (D1 §2.4.3, KONTRAK-TAMBAHAN P18). Lingkup satu perusahaan aktif:
perusahaan lingkup (utama hanya isian tersembunyi, pola formulir halaman lama). Gabungan dan lingkup arsip:
pemilih perusahaan (GET ?perusahaan=) dulu, supaya daftar karyawan, akun kas, dan event yang terisi awal milik
perusahaan itu saja. Server tetap memvalidasi (pastikanKaryawanMilik, pastikanAkunMilik).
```

### HalamanPenggajianBaru > siap

Pada `let siap: Awaited<ReturnType<typeof pratinjauGajiBulanan>> | null = null;`

```text
baris awal dihitung dengan rumus yang sama dengan saat disimpan (src/lib/penggajianSiapkan.ts)
```

### HalamanPenggajianBaru

Pada `try {`

```text
tanpa isian: semua karyawan yang memenuhi syarat dengan isian bawaan
```

Pada `<>`

```text
tinjauan P18 R2: perusahaan formulir tampil di dalam formulir, supaya tidak tertukar dengan pemilih di atas
```

## src/app/(aplikasi)/sdm/penggajian/honor/baru/page.tsx

### HalamanHonorEventBaru

Pada `export default async function HalamanHonorEventBaru({ searchParams }: { searchParams: Promise<Record<string, s`

```text
Honor Event baru untuk satu proyek, dari rekap kehadiran absen yang belum dipakai. Honor selalu dibukukan di DPRO
(keputusan user sesudah tahap 2 no. 1); syarat akses dan lingkup diperiksa pratinjauHonorEvent dan ditampilkan
sebagai galat.
```

### akhirBulanTeks

Pada `function akhirBulanTeks(bulan: string) {`

```text
Tanggal terakhir bulan YYYY-MM sebagai teks YYYY-MM-DD.
```

## src/app/(aplikasi)/sdm/penggajian/page.tsx

### HalamanPenggajian > { perusahaanId }

Pada `const { perusahaanId } = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4, §8.4): satu perusahaan = penggajiannya saja; gabungan = kueri lama + kolom Perusahaan
```

### HalamanPenggajian > rekap

Pada `const rekap = await rekapAbsen(perusahaanId);`

```text
Rekap absen (Honor Event selalu di DPRO): tampil untuk pengguna berakses DPRO dengan lingkup DPRO atau semua
```

### HalamanPenggajian > [total, daftar] > orderBy

Pada `orderBy: [{ bulan: "desc" }, { periode: "desc" }],`

```text
bulan, bukan kunci periode (perusahaan selain utama berakhiran @id); periode hanya pemecah seri
```

## src/app/(aplikasi)/sdm/penggajian/rekap/[id]/page.tsx

### HalamanRekapKehadiran

Pada `export default async function HalamanRekapKehadiran({ params }: { params: Promise<{ id: string }> }) {`

```text
Rincian satu rekap kehadiran dari dproabsent: per crew menit dibayar, lembur, hari kapten, alpa (sesi), upah, dan
status rekening. Hanya untuk pengguna berakses DPRO (Honor Event selalu di DPRO); proyek perusahaan lain disamarkan.
```

## src/app/(aplikasi)/sdm/setoran-pph21/page.tsx

### HalamanSetoranPph21

Pada `export default async function HalamanSetoranPph21() {`

```text
Setoran PPh 21 per masa pajak (keputusan user sesudah tahap 2 no. 4). Ringkasan per masa membandingkan PPh 21
terutang (penggajian disetujui) dengan yang sudah disetor; pembatalan penggajian di masa yang sudah disetor ditolak.
```

## src/app/(aplikasi)/target-forecast/page.tsx

### TABEL_ANGKA

Pada `const TABEL_ANGKA = "w-full text-sm [&_td]:whitespace-nowrap [&_td]:px-2 [&_td]:py-1.5 [&_td]:text-right [&_th`

```text
Kolom pertama rata kiri, angka rata kanan tanpa terpotong; di HP tabelnya digeser ke samping.
```

## src/app/api/notifikasi/route.ts

### GET

Pada `export async function GET() {`

```text
Data lonceng notifikasi (D7 §6.2): jalankan pengingat malas, lalu jumlah belum dibaca dan 8 notifikasi terbaru.
```

### GET > { belumDibaca, terbaru }

Pada `const { belumDibaca, terbaru } = await ringkasNotifikasi(db, pengguna.id, 8, await saringAksesAtauBersama(peng`

```text
notifikasi perusahaan yang tidak boleh diakses tidak ditampilkan (temuan tinjau T1 no. 1)
```

## src/komponen/GrafikTarget.tsx

### GrafikTarget

Pada `export default function GrafikTarget({label,bulan,nilai,target,bawah,atas}:{label:string;bulan:string[];nilai:`

```text
Uang tetap desimal pada sumber; konversi ke number hanya untuk koordinat grafik. Tabel mendampingi grafik.
```

### GrafikTarget > titik

Pada `const titik=(target??[]).flatMap((v,i)=>v===null?[]:[{i,v}]), nilaiTarget=titik.map(t=>t.v);`

```text
Bulan di luar periode target bernilai null dan tidak digambar.
```

## src/komponen/KerangkaAplikasi.tsx

### KerangkaAplikasi

Pada `export default function KerangkaAplikasi({`

```text
Kerangka aplikasi: sidebar tetap 16rem di desktop / drawer di mobile, topbar lengket,
kanvas konten maks 80rem. State drawer dipegang di sini agar BilahAtas bisa membukanya.
```

### KerangkaAplikasi > leoAi

Pada `leoAi: boolean;`

```text
true bila Kimi dipasang di server
```

### KerangkaAplikasi > perusahaanAktif

Pada `perusahaanAktif: RingkasPerusahaan | null;`

```text
lingkup perusahaan aktif; null = gabungan semua perusahaan
```

### KerangkaAplikasi > leoPembuka

Pada `leoPembuka?: string;`

```text
kalimat pembuka Leo; kosong berarti kalimat bawaan
```

## src/komponen/buku-besar/EditorAlokasiProyek.tsx

### EditorAlokasiProyek

Pada `export default function EditorAlokasiProyek({`

```text
Baris proyek tujuan Alokasi Biaya Proyek; dikirim sebagai JSON di isian `baris`.
```

## src/komponen/buku-besar/EditorBarisJurnal.tsx

### Row

Pada `type Row = { akunId: string; debit: number; kredit: number; keterangan: string; proyekId: string };`

```text
proyekId: kosong = ikut proyek kepala formulir, "tanpa" = tanpa proyek, selain itu id proyek (tahap 3).
```

### EditorBarisJurnal

Pada `export default function EditorBarisJurnal({ daftarAkun, daftarProyek }: { daftarAkun: OpsiAkun[]; daftarProyek`

```text
`daftarProyek` diisi: tampil kolom Proyek per baris, yang menimpa proyek kepala jurnal untuk baris itu.
```

## src/komponen/buku-besar/TabelLaporan.tsx

### TabelLaporan

Pada `export default function TabelLaporan({ judul, baris, labelTotal, total, kelasTotal }: { judul: string; baris: `

```text
Tabel satu bagian laporan (mis. Pendapatan) dengan baris berjenjang dan baris total.
```

## src/komponen/iklan/FormulirLaporanIklan.tsx

### NilaiLaporan > hasil

Pada `hasil: number | null;`

```text
null = otomatis
```

### FormulirLaporanIklan

Pada `export default function FormulirLaporanIklan({`

```text
Formulir laporan hasil harian (D6 §7.8 no. 5). Tanggal laporan baru bawaan hari ini menurut ZONA_WAKTU
(tanggalIso(new Date())). Kotak CTR, CPC, dan CPM hanya berisi angka manual (kosong = dihitung otomatis), jadi mengubah
belanja atau klik selalu memperbarui hitungannya. `aturan` = kolom dasar hasil otomatis tujuan kampanye (aturanHasil),
null untuk tujuan tanpa hitungan otomatis.
```

## src/komponen/iklan/TabelLaporanIklan.tsx

### duaDesimal

Pada `export function duaDesimal(n: { toString(): string } | number): string {`

```text
Angka desimal dua digit gaya Indonesia (CTR, ROAS), mis. "2,11".
```

### SALURAN_LAPORAN

Pada `const SALURAN_LAPORAN = "laporan-iklan";`

```text
Tabel laporan hasil harian kampanye (D6 §7.8 no. 5): satu baris per tanggal (terbaru dulu) dengan nilai turunan,
tanda "manual" untuk CTR, CPC, CPM, dan hasil yang diketik, baris kaki Total dari jumlah angka dasar, serta aksi Ubah
(formulir dalam <details>, id isian berawalan unik) dan Hapus menurut hak. Pesan "Laporan dihapus." memakai saluran
sendiri yang ditampilkan di atas tabel, bukan di kartu Berkas kampanye (perbaikan tinjauan P43 R3).
```

## src/komponen/kas-bank/RincianProyekKas.tsx

### RincianProyekKas

Pada `export default function RincianProyekKas({ daftarProyek }: { daftarProyek: OpsiProyek[] }) {`

```text
Rincian Kas Keluar per proyek (tahap 3): satu pembayaran dibagi ke beberapa proyek. Tiap rincian menjadi satu baris
jurnal akun lawan dengan proyeknya; baris kas tetap satu supaya cocok dengan satu mutasi bank. Dikirim sebagai JSON
di isian `rincianProyek`; kosong = tidak dibagi (Proyek / Event di atas berlaku untuk seluruh jumlah).
```

## src/komponen/laporan/TabelUmur.tsx

### TabelUmur

Pada `export default function TabelUmur({`

```text
Tabel umur piutang/hutang: subtotal per rekanan + rincian faktur. `perusahaan` hanya dikirim di lingkup gabungan:
setiap faktur diberi lencana perusahaannya (D1 §8.4). Tanpa prop itu tampilannya sama dengan sebelumnya.
```

## src/komponen/notifikasi/LoncengNotifikasi.tsx

### LoncengNotifikasi

Pada `export default function LoncengNotifikasi() {`

```text
Lonceng notifikasi di bilah atas (D7 §7.5). Data dari GET /api/notifikasi: saat dipasang, saat panel dibuka,
tiap 2 menit selama tab terlihat, dan saat tab kembali terlihat. Galat muat diabaikan diam-diam.
```

### LoncengNotifikasi > muat

Pada `, []);`

```text
jaringan putus atau server sibuk: coba lagi pada putaran berikutnya
```

### LoncengNotifikasi > awal

Pada `const awal = window.setTimeout(() => void muat(), 0);`

```text
muat pertama ditunda ke putaran berikutnya supaya setState tidak terjadi langsung di dalam efek
```

### LoncengNotifikasi > tandaiSemua

Pada `await muat();`

```text
diabaikan; daftar dimuat ulang di bawah
```

## src/komponen/rekonsiliasi/ImporMutasi.tsx

### ImporMutasi

Pada `export default function ImporMutasi({ daftarAkun, contohCsv }: { daftarAkun: Akun[]; contohCsv: string }) {`

```text
Dua langkah: pilih berkas lalu lihat pratinjau, kemudian simpan.
```

## src/lib/aksi/alokasiBiaya.ts

### buatAlokasiBiayaProyek

Pada `export async function buatAlokasiBiayaProyek(dataFormulir: FormData) {`

```text
Buat Alokasi Biaya Proyek (tahap 3). Satu akun beban sumber, minimal satu proyek tujuan dengan nominal positif,
proyek tidak berulang dan milik perusahaan dokumen. Selama alur persetujuan menyala dokumen dibuat sebagai draf dan
jurnalnya dicatat saat disetujui pengguna lain; saldo tanpa proyek diperiksa lagi saat itu.
```

Pada `for (const b of baris) {`

```text
proyek perusahaan yang tidak boleh diakses diperlakukan seperti tidak ada (sama dengan bacaProyekId di formulir lain)
```

## src/lib/aksi/asetTetap.ts

### perusahaanAsetBaru

Pada `async function perusahaanAsetBaru(dataFormulir: FormData, akunIds: string[]): Promise<string> {`

```text
Perusahaan aset baru: isian perusahaanId, kalau kosong lingkup aktif (D1 §8.3). Formulir aset mengirim perusahaan
sejak P18 (pilihan wajib di gabungan). Pemanggil tanpa isian di lingkup gabungan (mis. skrip) tetap memakai pemilik
akun yang dipilih, dan utama bila semua akunnya bersama (perilaku sebelum multi perusahaan). Akun milik dua
perusahaan berbeda ditolak pastikanAkunMilik sesudahnya.
```

Pada `return perusahaanDokumenBaru(dariAkun);`

```text
memeriksa perusahaan ada dan aktif
```

### buatAsetTetap > akunPembayaranId

Pada `const akunPembayaranId = String(dataFormulir.get("akunPembayaranId") ?? "") || null;`

```text
opsional: Kas/Bank atau Hutang yang dikredit, kosong berarti aset sudah tercatat, tidak dijurnal lagi
```

### buatAsetTetap > perusahaanId

Pada `const perusahaanId = await perusahaanAsetBaru(dataFormulir, semuaAkun);`

```text
D1 §8.3: aset milik satu perusahaan; keempat akunnya bersama atau milik perusahaan itu
```

### buatAsetTetap > perluPersetujuan

Pada `const perluPersetujuan = await persetujuanWajib(db);`

```text
Alur persetujuan: aset dicatat sebagai DRAFT dulu; jurnal perolehannya baru dibuat saat disetujui,
dan penyusutan bulanan hanya menghitung aset yang sudah DISETUJUI.
```

### jalankanPenyusutanBulanan > periode

Pada `` const periode = new Date(`${teksPeriode}-01T00:00:00.000Z`); ``

```text
Kunci periode di PenyusutanAset tetap tanggal 1 UTC (data lama memakai bentuk ini)
```

### jalankanPenyusutanBulanan > tanggalJurnal

Pada `const tanggalJurnal = akhirPeriode(teksPeriode);`

```text
Jurnal bertanggal hari terakhir periode (jam 12 waktu server, sama dengan tanggal penggajian), bukan hari klik
```

### jalankanPenyusutanBulanan > daftarAset

Pada `const daftarAset = await db.asetTetap.findMany({`

```text
Aset yang masih DRAFT/MENUNGGU/DITOLAK belum masuk buku besar, jadi belum boleh disusutkan.
Lingkup satu perusahaan hanya menyusutkan aset perusahaan itu; gabungan semua perusahaan (D1 §4.4).
```

### jalankanPenyusutanBulanan > sudahDiperoleh

Pada `const sudahDiperoleh = daftarAset.filter((a) => bulanPerolehan(a.tanggalPerolehan) <= teksPeriode);`

```text
Aset yang baru diperoleh sesudah periode ini belum disusutkan di periode ini
```

### jalankanPenyusutanBulanan > tertinggal

Pada `const tertinggal: string[] = [];`

```text
Periode harus berurutan per aset: periode pertama = bulan perolehan, berikutnya = bulan sesudah periode terakhir.
Aset yang sudah habis disusutkan tidak menahan periode berikutnya. Aset yang tertinggal dilewati dengan peringatan,
supaya satu aset tidak menahan penyusutan aset lain dan perusahaan lain (temuan tinjau T1 no. 8). Bila semua
aset yang akan diproses tertinggal, prosesnya ditolak seperti sebelumnya.
```

### jalankanPenyusutanBulanan > urutBenar

Pada `const urutBenar = tidakTertinggal.filter((a) => !a.penyusutan.some((d) => d.periode.getTime() > periode.getTim`

```text
Aset dengan periode lebih baru yang sudah diproses tidak diisi mundur
```

### jalankanPenyusutanBulanan > Kelompok

Pada `type Kelompok = { kode: string; daftarBaris: { akunId: string; debit: Desimal; kredit: Desimal; keterangan: st`

```text
satu jurnal JU-PNY per perusahaan aset (D1 §4.4); urutan kelompok mengikuti urutan perusahaan
```

### jalankanPenyusutanBulanan > dasarPenyusutan

Pada `const dasarPenyusutan = D(aset.hargaPerolehan).minus(aset.nilaiSisa);`

```text
garis lurus: (harga perolehan - nilai sisa) / umur; bulan terakhir mengambil sisa agar total pas
```

### jalankanPenyusutanBulanan

Pada `await pastikanAkunRinci(tx, berisi.flatMap(([, k]) => k.daftarBaris.map((b) => b.akunId)));`

```text
urutan pemeriksaan sama dengan sebelumnya: akun rinci dulu, lalu tahun buku
```

Pada `await pastikanTahunTerbuka(tx, tanggalJurnal);`

```text
tahun buku dicek memakai tanggal jurnal (akhir periode), bukan hari ini
```

### jalankanPenyusutanBulanan > jurnal

Pada `const jurnal = await tx.jurnal.create({`

```text
keterangan utama sama persis dengan sebelum multi perusahaan; perusahaan lain diberi kodenya
```

### bulanPerolehan

Pada `function bulanPerolehan(t: Date): string {`

```text
"YYYY-MM" bulan perolehan menurut jam dinding server (tanggal isian disimpan sebagai tengah malam UTC).
```

### akhirPeriode

Pada `function akhirPeriode(p: string): Date {`

```text
Hari terakhir periode "YYYY-MM", jam 12 waktu server.
```

### buatAsetTetapFormulir

Pada `export async function buatAsetTetapFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {`

```text
---------- Varian untuk <FormulirAksi> (mengembalikan pesan error, bukan throw) ----------
```

### lepasAset

Pada `export async function lepasAset(dataFormulir: FormData) {`

```text
---------- Pelepasan aset (dijual / dihapusbukukan) ----------
```

Pada `export async function lepasAset(dataFormulir: FormData) {`

```text
Mengeluarkan aset dari pembukuan: Dr Kas/Bank (harga jual) · Dr Akumulasi Penyusutan (yang sudah disusutkan)
· Dr/Cr akun laba-rugi pelepasan (selisih harga jual vs nilai buku) · Cr akun Aset (harga perolehan).
Status aset menjadi DIJUAL/DIHAPUS sehingga tidak ikut penyusutan berikutnya.
```

Pada `await pastikanTerakses(aset, PESAN_DATA_TIDAK_ADA);`

```text
aset perusahaan lain diperlakukan seperti tidak ada, dengan pesan P2025 yang sama (temuan tinjau T1 no. 1)
```

Pada `await pastikanAkunMilik(tx, baris.map((b) => b.akunId), aset.perusahaanId);`

```text
pelepasan mewarisi perusahaan aset (D1 §8.3)
```

## src/lib/aksi/bagiHasil.ts

### MODUL

Pada `const MODUL = "bagi-hasil" as const;`

```text
Aksi mitra proyek, Talangan Mitra, dan Pembayaran ke Mitra (D5 §3.9 sampai §3.11, §6.2). Jurnalnya dicatat
src/lib/jurnalMitra.ts: langsung di transaksi buat bila persetujuan mati, atau saat disetujui lewat BERKAS.

Urutan kunci keuangan proyek (KONTRAK-TAMBAHAN, tinjauan P33 S1): baris dokumen, lalu Proyek (kunciBarisProyek,
FOR NO KEY UPDATE), lalu MitraProyek (kunciBarisMitra). Ubah daftar mitra mengunci proyek (total persen, urutan)
lalu mitra. Buat dokumen mitra hanya mengunci mitra (dokumennya belum ada, total persen tidak tersentuh). Tidak ada
jalur di sini yang menyisipkan baris ber-FK ke penawaran atau pesanan, jadi kunci dokumen sumber tidak diperlukan.

Rute /proyek/{id}/keuangan dan halaman dokumen mitra dibuat paket halaman keuangan proyek. Sampai halaman Persetujuan
memuat dokumen mitra, aksi buat dokumen mitra tidak dipasang di UI (kontrak P35).
```

### alihkanSesudahBuat

Pada `function alihkanSesudahBuat(pengguna: PenggunaSesi, proyekId: string, hakLihat: Hak, detail: string, jenis: "t`

```text
Tujuan sesudah dokumen mitra dibuat (tinjauan P37 R2). Detail dokumen butuh hak lihat jenisnya, jadi pemegang hak buat
saja dikembalikan ke ringkasan proyek dengan pesan sukses (?tersimpan=), atau tetap di formulir (pesan sukses
FormulirAksi) bila ringkasan proyek pun tidak boleh dibuka.
```

### ambilProyek

Pada `return pastikanTerakses(await db.proyek.findUnique({ where: { id: String(proyekId ?? "") }, select: { id: true`

```text
proyek perusahaan lain = tidak ditemukan (temuan tinjau T1 no. 1); mitra dan dokumen mitra ikut proyeknya
```

### IsianMitra

Pada `type IsianMitra = { nama: string; mode: "PERSEN" | "NOMINAL"; nilai: Desimal; catatan: string | null };`

```text
---------- Mitra proyek (D5 §3.9) ----------
```

### pastikanTotalPersen

Pada `async function pastikanTotalPersen(tx: Tx, proyekId: string, isian: IsianMitra, kecuali?: string) {`

```text
Total persen mitra proyek ini (tanpa `kecuali`) ditambah nilai baru tidak boleh lebih dari 100%. Di bawah kunci proyek.
```

### tambahMitraProyek > induk

Pada `const induk = await mitraIndukDariNama(tx, isian.nama);`

```text
data induk Mitra: nama yang sama (huruf besar kecil dan spasi diabaikan) memakai mitra yang sudah ada
```

### mitraDiProyek

Pada `async function mitraDiProyek(tx: Tx, proyekId: string, mitraId: string) {`

```text
Mitra dibaca ulang di dalam transaksi sesudah kunci; harus milik proyek dari argumen terikat.
```

### ubahMitraProyek

Pada `export async function ubahMitraProyek(proyekId: string, mitraId: string, dataFormulir: FormData) {`

```text
Ubah nama, jenis bagian, nilai, dan catatan. Tetap boleh walau mitra sudah punya pembayaran (HKA).
```

### pindahUrutanMitra

Pada `export async function pindahUrutanMitra(proyekId: string, mitraId: string, arah: "naik" | "turun") {`

```text
Pindah urutan mitra satu langkah (naik/turun). Urutan nominal tetap menentukan siapa dibayar lebih dulu. Daftar
diurut ulang 1..n supaya urutan kembar (data lama) tetap bisa ditukar; baris mitra ditulis urut id.
```

### hapusMitraProyek

Pada `export async function hapusMitraProyek(proyekId: string, mitraId: string) {`

```text
Hapus mitra yang belum punya dokumen (status apa pun). Pembayaran dicek lebih dulu, lalu talangan (D5 §3.9).
```

Pada `` await tx.$queryRaw`SELECT 1 FROM "MitraProyek" WHERE "id" = ${String(mitraId ?? "")} FOR UPDATE`; ``

```text
DELETE butuh FOR UPDATE; diambil langsung supaya sisipan dokumen baru (KEY SHARE) menunggu sampai hapus selesai
```

### bacaTanggal

Pada `function bacaTanggal(fd: FormData): Date {`

```text
---------- Dokumen mitra (D5 §3.10, §3.11) ----------
```

Pada `function bacaTanggal(fd: FormData): Date {`

```text
Tanggal formulir: kosong = hari ini, siang hari supaya tidak bergeser hari, tidak boleh di masa depan.
```

### pastikanMitraAwal

Pada `async function pastikanMitraAwal(proyekId: string, fd: FormData) {`

```text
Mitra wajib dipilih dan milik proyek ini (pemeriksaan awal, diulang di transaksi sesudah kunci).
```

### buatTalanganMitra

Pada `export async function buatTalanganMitra(proyekId: string, dataFormulir: FormData) {`

```text
Talangan Mitra: biaya proyek yang dibayar mitra dengan uangnya sendiri (D5 §3.10). Perusahaan = perusahaan proyek.
Persetujuan mati: langsung DISETUJUI dan jurnal JU-TLM di transaksi yang sama. Menyala: DRAFT tanpa jurnal.
```

### buatPembayaranMitra

Pada `export async function buatPembayaranMitra(proyekId: string, dataFormulir: FormData) {`

```text
Pembayaran ke Mitra (D5 §3.11). MODAL dibatasi sisa modal mitra: dicek di transaksi buat di bawah kunci baris mitra
(draf yang belum ditolak ikut memesan sisa), lalu dicek ulang saat posting. LABA tidak dibatasi.
```

### buatPembayaranMitra > dok

Pada `if (jenis === "MODAL") {`

```text
sisaModalMitra dengan kunci mengunci baris mitra; LABA cukup kunciBarisMitra (urutan kunci sama)
```

## src/lib/aksi/jurnal.ts

### InputBarisJurnal

Pada `type InputBarisJurnal = { akunId: string; debit: Desimal; kredit: Desimal; keterangan?: string; proyekId?: str`

```text
`proyekId`: tidak diisi = ikut proyek kepala formulir, null = tanpa proyek, teks = proyek baris itu (tahap 3).
```

### bacaBarisJurnal

Pada `...(proyek ? { proyekId: proyek === FILTER_TANPA_PROYEK ? null : proyek } : {}),`

```text
isian proyek baris: kosong = ikut kepala, "tanpa" = tanpa proyek, selain itu id proyek
```

### buatJurnalSeimbang

Pada `async function buatJurnalSeimbang(keterangan: string, daftarBaris: InputBarisJurnal[], sumber: SumberJurnal, p`

```text
Jurnal manual dan kas langsung (D1 §4.1): jalur jurnal.create tanpa catatJurnal, jadi perusahaan dan pemeriksaan
pemilik akun diisi di sini. `perusahaanId` disisipkan sebelum `proyekId` karena fungsi ini privat.
```

### buatJurnalSeimbang > proyekBaris

Pada `const proyekBaris = daftarBaris.map((l) => (l.proyekId === undefined ? proyekId : l.proyekId));`

```text
dimensi proyek per baris (tahap 3): bawaan proyek kepala, baris boleh menimpanya; proyek wajib milik perusahaan jurnal
```

### buatJurnalSeimbang

Pada `return db.$transaction(async (tx) => {`

```text
Pemeriksaan tahun dan pencatatan di satu transaksi supaya kunci tahun (tinjauan P12 R3) dipegang sampai jurnal tersimpan
```

### buatJurnalSeimbang > data > statusPersetujuan

Pada `statusPersetujuan: "DISETUJUI",`

```text
Satu baris Jurnal = sudah masuk buku besar, jadi statusnya selalu DISETUJUI (lihat schema.prisma)
```

### buatJurnalManual

Pada `export async function buatJurnalManual(dataFormulir: FormData) {`

```text
---------- Jurnal Umum (manual) ----------
```

### bacaFormulirKas

Pada `function bacaFormulirKas(dataFormulir: FormData) {`

```text
---------- Kas Masuk / Kas Keluar ----------
```

### periksaKasbon

Pada `async function periksaKasbon(akunLawanId: string, karyawanId: string | null, perusahaanId: string) {`

```text
Kasbon: akun lawan = akun kasbon (pemetaan "piutangKasbon", bawaan 1-1700 Piutang Lain-lain) wajib menyebut
karyawan, supaya subledger kasbon per karyawan selalu cocok dengan saldo akunnya. Karyawan hanya boleh diisi untuk
akun itu.
```

Pada `` if (gaji.hutangPph21?.id === akunLawanId) throw new Error(`Akun ${gaji.hutangPph21.kode} ${gaji.hutangPph21.na ``

```text
setoran PPh 21 wajib lewat dokumen Setoran PPh 21 (keputusan user sesudah tahap 2 no. 4), supaya penjaga pembatalan
penggajian membaca masa yang benar-benar disetor
```

### bacaRincianProyek

Pada `async function bacaRincianProyek(`

```text
Rincian Kas Keluar per proyek (tahap 3) dari isian JSON `rincianProyek`. Kosong = tidak dibagi. Bila diisi: minimal
dua rincian, jumlah tiap rincian positif, totalnya sama dengan jumlah dokumen, proyek tidak berulang, tidak bersama
proyek kepala atau kasbon, dan proyeknya milik perusahaan dokumen.
```

Pada `for (const r of rincian) if (r.proyekId) await bacaProyekId(formulirProyek(r.proyekId), db, ctx.perusahaanId);`

```text
proyek perusahaan yang tidak boleh diakses diperlakukan seperti tidak ada (sama dengan bacaProyekId)
```

### buatDokumenKas

Pada `async function buatDokumenKas(jenis: "MASUK" | "KELUAR", dataFormulir: FormData) {`

```text
Kas Masuk / Kas Keluar.

Dengan alur persetujuan menyala, dokumennya disimpan lebih dulu di DokumenKas (DRAFT) dan BELUM
menjadi baris Jurnal: di Produksia keberadaan satu baris Jurnal berarti sudah masuk buku besar,
jadi draf kas tidak boleh berupa Jurnal. Jurnal KM/KK dibuat saat dokumen disetujui.
Dengan alur persetujuan mati, perilakunya sama seperti sebelumnya: langsung menjadi jurnal.
```

Pada `if (langsung && !karyawanId && rincianProyek.length === 0) {`

```text
kasbon dan Kas Keluar berincian proyek selalu lewat DokumenKas: dokumen itulah subledger kasbon dan tempat rinciannya
```

Pada `await pastikanAkunMilik(db, [akunKasId, akunLawanId], perusahaanId);`

```text
draf dengan akun milik perusahaan lain ditolak sekarang, sama dengan mode langsung, tidak menunggu disetujui
```

Pada `await db.$transaction(async (tx) => {`

```text
Kasbon tanpa alur persetujuan tetap disimpan sebagai DokumenKas (langsung disetujui dan dijurnal), karena
dokumen inilah subledger kasbon per karyawan.
```

### buatJurnalManualFormulir

Pada `export async function buatJurnalManualFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {`

```text
---------- Varian untuk <FormulirAksi> (mengembalikan pesan error, bukan throw) ----------
```

## src/lib/aksi/laporanKeuanganProyek.ts

### simpanLaporanKeuanganKeBerkas

Pada `export async function simpanLaporanKeuanganKeBerkas(proyekId: string): Promise<void> {`

```text
Simpan PDF laporan keuangan proyek ke Berkas (D5 §6.2). Hak lihat anggaran-proyek.lihat lebih dulu; hak unggah
(anggaran-proyek.ubah atau berkas.buat) dan pembatasan folder diperiksa simpanBerkas. Tanpa redirect: formulir
menampilkan pesanSukses "Laporan disimpan ke Berkas proyek".
```

Pada `await pastikanTerakses(await db.proyek.findUnique({ where: { id: String(proyekId ?? "") }, select: { perusahaa`

```text
proyek perusahaan yang tidak boleh diakses pengguna tampil sama dengan yang tidak ada (temuan tinjau T1 no. 1)
```

## src/lib/aksi/mataUang.ts

### HALAMAN

Pada `const HALAMAN = "/pengaturan/mata-uang";`

```text
Pengaturan › Mata Uang & Kurs: daftar mata uang transaksi dan riwayat kursnya terhadap rupiah,
plus tombol menjalankan penilaian kembali piutang/hutang mata uang asing (src/lib/selisihKurs.ts).
Semua aksi di sini butuh hak "pengaturan.tulis", sama seperti Perusahaan & Pajak.
```

### MATA_UANG_STANDAR

Pada `const MATA_UANG_STANDAR = [`

```text
Mata uang standar yang lazim dipakai EO Indonesia; idempoten, yang sudah ada dilewati.
```

### tambahMataUang

Pada `await db.mataUang.create({ data: { kode, nama, simbol, desimal, fungsional: false } });`

```text
Mata uang fungsional ditetapkan sekali (IDR); mata uang baru selalu mata uang transaksi biasa
```

### catatKurs

Pada `await db.kursMataUang.upsert({`

```text
Satu kurs per mata uang per tanggal: mengisi ulang tanggal yang sama = memperbaiki kursnya
```

### jalankanPenilaianKurs

Pada `export async function jalankanPenilaianKurs(dataFormulir: FormData) {`

```text
Penilaian kembali piutang/hutang mata uang asing per tanggal tertentu (biasanya akhir bulan/tahun).
Menghasilkan satu jurnal JU-SK yang seimbang per perusahaan (D1 §4.4): lingkup satu perusahaan hanya menilai faktur
perusahaan itu, lingkup gabungan menilai semua perusahaan. Setiap jurnal dicatat di log aktivitas.
```

### jalankanPenilaianKurs > tanggal

Pada `` const tanggal = new Date(`${tanggalTeks}T23:59:59.999`); ``

```text
Akhir hari: penilaian "per 31 Desember" harus mencakup semua faktur bertanggal 31 Desember itu
```

### hasil > data > keterangan

Pada `` keterangan: `${j.perusahaanId === PERUSAHAAN_UTAMA ? "" : `${j.kode}: `}${r.baris.length} faktur dinilai ulang ``

```text
teks utama sama dengan sebelum multi perusahaan; perusahaan lain diawali kodenya
```

### terapkanMataUangStandarFormulir

Pada `export async function terapkanMataUangStandarFormulir(): Promise<StatusFormulir> {`

```text
---------- Varian untuk <FormulirAksi> ----------
```

## src/lib/aksi/notifikasi.ts

### bukaNotifikasi

Pada `export async function bukaNotifikasi(id: string): Promise<{ tautan: string | null }> {`

```text
Aksi notifikasi (D7 §6.4). Notifikasi milik penerimanya: setiap aksi hanya menyentuh baris milik pengguna yang
masuk, dan id milik orang lain diabaikan tanpa galat. Membaca dan menandai notifikasi tidak dicatat di log.
```

Pada `export async function bukaNotifikasi(id: string): Promise<{ tautan: string | null }> {`

```text
Membuka notifikasi: tandai dibaca, ganti lingkup bila notifikasi merujuk perusahaan lain dari lingkup satu
perusahaan yang aktif (gabungan tidak diganti), lalu kembalikan tautannya. Dipanggil langsung oleh lonceng.
```

Pada `try {`

```text
perusahaan yang sudah diarsipkan tidak bisa menjadi lingkup; notifikasi tetap terbuka di lingkup lama
```

### bukaNotifikasiFormulir

Pada `export async function bukaNotifikasiFormulir(id: string): Promise<StatusFormulir> {`

```text
Tiap butir di /notifikasi; argumen useActionState diabaikan.
```

### tandaiNotifikasiDibaca

Pada `export async function tandaiNotifikasiDibaca(id: string) {`

```text
Menandai satu notifikasi milik pengguna dibaca; milik orang lain atau yang sudah dibaca tidak berubah.
```

### tandaiSemuaNotifikasiDibaca

Pada `export async function tandaiSemuaNotifikasiDibaca() {`

```text
Menandai semua notifikasi pengguna dibaca, lintas perusahaan.
```

## src/lib/aksi/pajak.ts

### catatPphFinal

Pada `export async function catatPphFinal(dataFormulir: FormData) {`

```text
PPh Final UMKM satu bulan: omzet bulan itu × tarif → jurnal JU-PPHF (Dr Beban PPh Final / Cr Hutang PPh Final) bertanggal akhir bulan.
```

### catatPphFinal > perusahaanId

Pada `const perusahaanId = await perusahaanDokumenBaru(dataFormulir);`

```text
PPh Final unik per perusahaan (D1 §2.4.4, §4.7): isian perusahaanId, kalau kosong lingkup aktif; ditolak di gabungan
```

### catatPphFinal > ringkasan

Pada `const ringkasan = await ringkasanPajak(tx, tahun, pengaturan.pphFinalPersen, perusahaanId);`

```text
omzet dan batas dihitung per perusahaan (tiap perusahaan wajib pajak sendiri)
```

### catatPphFinal

Pada `await tx.pphFinalBulanan.create({ data: { periode, perusahaanId, omzet: data.omzet, tarifPersen: pengaturan.pp`

```text
PPh Final bulanan belum ikut alur persetujuan; jurnalnya langsung dicatat
```

## src/lib/aksi/prive.ts

### buatPrive

Pada `export async function buatPrive(dataFormulir: FormData) {`

```text
Prive: pemilik mengambil uang pribadi dari kas/bank. Jurnal PRV: Dr Prive (modal, saldo debit) / Cr Kas/Bank.
```

### buatPrive > perusahaanId

Pada `const perusahaanId = await perusahaanDokumenBaru(dataFormulir);`

```text
dokumen akar (D1 §3.3): perusahaan dari isian atau lingkup; kedua akun milik perusahaan itu atau bersama
```

### buatPrive

Pada `await tx.prive.create({ data: { nomor, perusahaanId, tanggal, pemilikNama, akunKasId, akunPriveId, jumlah, ket`

```text
Prive belum ikut alur persetujuan; jurnalnya langsung dicatat, jadi statusnya langsung DISETUJUI
```

## src/lib/aksi/rekening.ts

### verifikasiRekening

Pada `export async function verifikasiRekening(dataFormulir: FormData) {`

```text
Verifikasi rekening karyawan yang berubah (temuan tinjau T2 no. 4). Hanya pemegang hak SDM ubah, dan bukan pengguna
yang terakhir mengubah rekening itu. Sesudahnya pelunasan honor dan gaji untuk karyawan ini boleh lagi.
```

## src/lib/aksi/rekonsiliasi.ts

### akunTerakses

Pada `async function akunTerakses(akunId: string, pesan: string) {`

```text
Kepemilikan perusahaan (temuan tinjau T1 no. 1): mutasi bank ikut akun kas/bank-nya. Akun milik perusahaan di luar
AksesPerusahaan pengguna diperlakukan seperti tidak ada. Akun bersama boleh, tetapi baris jurnal yang disentuh
(dicocokkan atau dilepas) harus milik perusahaan yang boleh diakses.
```

### barisJurnalTerakses

Pada `async function barisJurnalTerakses(barisJurnalId: string | null): Promise<boolean> {`

```text
true bila baris jurnal (lewat jurnalnya) milik perusahaan yang boleh diakses; null (tidak ada pasangan) selalu boleh.
```

### pratinjauMutasi

Pada `export async function pratinjauMutasi(dataFormulir: FormData) {`

```text
Tahap 1 impor: baca berkas → hasil baca (dipakai halaman pratinjau).
```

### imporMutasi

Pada `export async function imporMutasi(dataFormulir: FormData) {`

```text
Tahap 2 impor: simpan baris terbaca ke MutasiBank; baris yang sidiknya sudah ada dilewati.
```

### cocokkanOtomatis

Pada `export async function cocokkanOtomatis(dataFormulir: FormData) {`

```text
Pencocokan otomatis: mutasi yang belum dicocokkan dipasangkan dengan baris jurnal akun yang sama,
nominal & arah sama (masuk = debit kas, keluar = kredit kas), tanggal selisih ≤ toleransi hari, belum dipakai.
```

### cocokkanOtomatis > saringJurnal

Pada `const saringJurnal = await saringAksesPerusahaan();`

```text
akun bersama: hanya jurnal perusahaan yang boleh diakses yang jadi calon pasangan
```

### cocokkanOtomatis > bedaTanggal

Pada `const bedaTanggal = pilih.jurnal.tanggal.toDateString() !== m.tanggal.toDateString();`

```text
tanggal buku ≠ tanggal rekening → cocok tapi perlu dicek orang (checkbox "Perlu perhatian")
```

### konfirmasiPerhatian

Pada `export async function konfirmasiPerhatian(dataFormulir: FormData) {`

```text
Menyimpan centang "sudah dicek" untuk mutasi yang perlu perhatian (cocok otomatis tapi beda tanggal).
```

### cocokkanManual

Pada `export async function cocokkanManual(dataFormulir: FormData) {`

```text
Pencocokan manual satu mutasi ↔ satu baris jurnal (nominal & arah harus sama).
```

### lepasCocok

Pada `export async function lepasCocok(dataFormulir: FormData) {`

```text
Melepas pencocokan satu mutasi.
```

### hapusMutasi

Pada `export async function hapusMutasi(dataFormulir: FormData) {`

```text
Menghapus mutasi impor (mis. salah berkas); pencocokannya ikut dilepas.
```

Pada `for (const d of daftar) if (!(await barisJurnalTerakses(d.barisJurnalId))) throw new Error("Mutasi tidak ditem`

```text
pencocokan dengan jurnal perusahaan lain (akun bersama) tidak boleh dilepas pengguna ini
```

### StatusPratinjau

Pada `export type StatusPratinjau = StatusFormulir & {`

```text
Hasil pratinjau yang aman dikirim ke komponen klien (tanpa Decimal).
```

## src/lib/aksi/setoranPph21.ts

### buatSetoranPph21

Pada `export async function buatSetoranPph21(dataFormulir: FormData) {`

```text
Buat Setoran PPh 21 satu masa pajak (keputusan user sesudah tahap 2 no. 4). Wajib NTPN (16 huruf/angka) atau rujukan
bukti. Jumlah tidak boleh melebihi PPh 21 terutang masa itu dikurangi setoran lain yang masih berlaku. Selama alur
persetujuan menyala, dokumen dibuat sebagai draf dan jurnalnya dicatat saat disetujui pengguna lain.
```

Pada `` await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`setoran-pph21:${perusahaanId}:${masa}`}))`; ``

```text
satu masa dikunci per perusahaan supaya dua setoran serentak tidak melampaui terutang bersama-sama
```

## src/lib/aksi/tarifPph.ts

### wajibOwner

Pada `async function wajibOwner() {`

```text
Tarif PPh 21 berversi yang bisa diubah Owner (keputusan user sesudah tahap 2 no. 3): tabel TER A/B/C, TER harian,
Pasal 17, dan parameter (PTKP, biaya jabatan, ambang lepas, pengali tanpa NPWP). Versi baru berlaku mulai tanggal
tertentu; versi lama tetap tersimpan sebagai riwayat dan dipakai untuk tanggal sebelum itu. Versi baru ditolak bila
berlaku mulai pada atau sebelum dokumen gaji atau honor yang sudah disetujui (angka dokumen itu tidak boleh berubah
makna). Setiap perubahan dicatat di log aktivitas.
```

### pastikanTidakMundur

Pada `async function pastikanTidakMundur(tx: Prisma.TransactionClient, berlaku: Date) {`

```text
Tolak versi yang berlaku mundur sebelum dokumen gaji/honor disetujui (acuan gaji bulanan = akhir bulannya).
```

### simpanVersiTabelPph

Pada `export async function simpanVersiTabelPph(dataFormulir: FormData) {`

```text
Simpan versi baru satu tabel lapisan. Isian `lapisan` = JSON [{ batasAtas: number|null, persen: number }].
```

Pada `mentah = teks`

```text
satu lapisan per baris: "<batas atas> <persen>", batas "-" untuk lapisan terakhir; titik ribuan dan koma desimal boleh
```

### simpanParameterPph

Pada `export async function simpanParameterPph(dataFormulir: FormData) {`

```text
Simpan versi baru satu parameter PPh 21.
```

## src/lib/aksi/tutupBuku.ts

### pastikanAksesSemua

Pada `async function pastikanAksesSemua(): Promise<void> {`

```text
Tutup buku dan buka kembali menulis jurnal SEMUA perusahaan sekaligus, jadi hanya untuk pengguna yang punya akses ke
semua perusahaan (temuan tinjau T1 no. 1). Berlaku juga untuk yang mengajukannya.
```

### pelakuLangsung

Pada `function pelakuLangsung(pengguna: PenggunaSesi): PelakuTutupBuku {`

```text
Pelaku langsung (Pemilik/Superadmin): pengaju sekaligus penyetuju, seperti dataLangsungDisetujui.
```

### ajukan

Pada `async function ajukan(pengguna: PenggunaSesi, jenis: "TUTUP_BUKU" | "BUKA_BUKU", tahun: number) {`

```text
Selain Pemilik/Superadmin, tutup dan buka kembali tahun buku menjadi pengajuan ke Pemilik (keputusan pemilik sesudah
panduan Admin). Pemeriksaan yang sama dengan aksi langsung dijalankan lebih dulu supaya pengajuan yang pasti gagal
tidak terkirim, lalu diulang saat Pemilik menyetujui (src/lib/pengajuanPerubahan.ts).
```

### tutupTahun

Pada `export async function tutupTahun(dataFormulir: FormData) {`

```text
Menutup tahun buku untuk SEMUA perusahaan sekaligus (inti di tutupTahunDalamTransaksi, src/lib/tutupBukuInti.ts).
Pemilik/Superadmin langsung; peran lain (Admin) mengirim pengajuan yang baru dijalankan saat Pemilik menyetujuinya.
```

### bukaKembaliTahun

Pada `export async function bukaKembaliTahun(dataFormulir: FormData) {`

```text
Membuka kembali tahun yang sudah ditutup (inti di bukaKembaliTahunDalamTransaksi). Pemilik/Superadmin langsung;
peran lain mengirim pengajuan ke Pemilik.
```

## src/lib/akuntansi.ts

### Tx

Pada `type Tx = Prisma.TransactionClient;`

```text
Aturan posting jurnal otomatis. Semua fungsi dipanggil DI DALAM transaksi dokumen,
sehingga dokumen, mutasi stok, dan jurnal selalu tersimpan bersama atau batal bersama.

Akun dipilih per baris: akun khusus di Barang (akunPendapatan/akunHpp/akunPersediaan/akunBeban)
bila diisi, kalau tidak memakai PemetaanAkun. Baris JASA tidak menyentuh persediaan/HPP.
Keterangan jurnal selalu memuat nomor dokumen agar jejaknya bisa ditelusuri dua arah.

Satu jurnal = satu perusahaan (D1 §4.1): catatJurnal mewajibkan opsi.perusahaanId dan menolak akun milik perusahaan
lain. Pembungkus membaca perusahaan dari dokumen yang diterimanya (baris Prisma utuh sudah memuat kolom itu). Tiga
pembungkus yang dipanggil dengan objek literal (retur penjualan, retur pembelian, penyesuaian persediaan) menerima
perusahaanId opsional; bila kosong, perusahaan dibaca dari dokumen itu sendiri lewat nomornya (DESAIN.md G5).
```

### InputBarisJurnal

Pada `export type InputBarisJurnal = { akunId: string; debit: Desimal; kredit: Desimal; keterangan: string; proyekId`

```text
`proyekId` baris (tahap 3): tidak diisi = ikut proyek kepala (opsi.proyekId), null = tanpa proyek, teks = proyek itu.
Laporan proyek membaca baris, jadi satu jurnal boleh membagi biayanya ke beberapa proyek.
```

### BarisDokumen

Pada `export type BarisDokumen = { barangId: string; jumlah: Desimal; harga: Desimal; frekuensi?: Desimal };`

```text
`frekuensi` hanya dipakai jurnal penjualan (mode event, D2 §3.2); kosong = 1. Jurnal pembelian tidak membacanya.
```

### AsliMataUang

Pada `export type AsliMataUang = { mataUangId: string; kurs: Desimal };`

```text
Nilai dokumen dalam mata uang transaksinya, disalin ke setiap baris jurnal sebagai jejak (buku besar tetap IDR).
```

### OpsiJurnal

Pada `export type OpsiJurnal = { tanggal?: Date; proyekId?: string | null; asli?: AsliMataUang | null; perusahaanId?`

```text
Pilihan saat mencatat jurnal otomatis.
`tanggal`: dipakai alur persetujuan supaya jurnal memakai TANGGAL DOKUMEN, bukan tanggal saat disetujui
(kalau tidak, laporan bisa bergeser periode hanya karena pemeriksa menyetujui terlambat).
`proyekId`: dimensi event, menjadi bawaan setiap baris yang tidak mengisi proyeknya sendiri.
`asli`: mata uang & kurs dokumen (lihat AsliMataUang).
`perusahaanId`: pemilik jurnal; wajib di catatJurnal (OpsiJurnalPerusahaan), di pembungkus diambil dari dokumen.
```

### Berperusahaan

Pada `type Berperusahaan = { perusahaanId: string };`

```text
Dokumen yang jurnalnya dicatat pembungkus: pemiliknya menjadi pemilik jurnal.
```

### KUNCI_AKUN_FEE

Pada `export const KUNCI_AKUN_FEE = "pendapatan-fee-manajemen";`

```text
Kunci pemetaan akun tambahan untuk management fee (D2 §4.2). Sama persis dengan bacaKunci("Pendapatan Fee
Manajemen") di halaman Pemetaan Akun, jadi pemilik cukup menambah peran itu tanpa kode UI baru. Ditaruh di sini,
bukan di dokumenPenjualan.ts, supaya akuntansi.ts tidak mengimpor dokumenPenjualan.ts (DESAIN L1).
```

### idBukanOmzetDari

Pada `export function idBukanOmzetDari(daftar: readonly AkunPohon[], m: PemetaanOmzet): Set<string> {`

```text
Akun di kelompok Diskon Penjualan dan Pendapatan Lain-lain dari daftar akun yang sudah dimuat: himpunan yang sama
dengan `bukanOmzet` di pajak.ts. Fungsi murni, dipakai jurnal faktur dan basis kas.
```

### alasanAkunFeeTidakSah

Pada `export function alasanAkunFeeTidakSah(akun: { id: string; jenis: string; kelompok: boolean }, bukanOmzet: Read`

```text
Satu aturan akun fee untuk jurnal faktur (akunFeeManajemen) dan basis kas (tinjauan perbaikan P21 butir 3): akun
rinci jenis Pendapatan di luar kelompok Diskon Penjualan dan Pendapatan Lain-lain. Mengembalikan null bila sah,
selain itu pesan penolakannya.
```

### akunFeeManajemen

Pada `export async function akunFeeManajemen(tx: Tx, m: { pendapatanPenjualanId: string } & PemetaanOmzet): Promise<`

```text
Akun pendapatan management fee (D2 §4.2): pemetaan tambahan KUNCI_AKUN_FEE, kalau tidak ada akun Pendapatan
Penjualan pemetaan (faktur ber-fee tidak terblokir). Akun pemetaan wajib lolos alasanAkunFeeTidakSah, supaya fee
selalu ikut omzet PPh Final.
```

### akunFeeManajemen > alasan

Pada `const alasan = alasanAkunFeeTidakSah(akun, akun.jenis === "PENDAPATAN" && !akun.kelompok ? await idBukanOmzet(`

```text
akun bukan rinci Pendapatan ditolak tanpa memuat daftar akun (urutan pemeriksaan sama dengan sebelumnya)
```

### galatAkunPajak

Pada `async function galatAkunPajak(tx: Tx, label: string, perusahaanId: string): Promise<Error> {`

```text
Galat akun pajak yang belum diatur, dengan nama perusahaan dokumen supaya pengguna tahu baris pengaturan mana yang diubah.
```

### pengumpul

Pada `function pengumpul() {`

```text
Penjumlahan per akun (urutan sisip dipertahankan agar jurnal mudah dibaca).
```

### perusahaanDokumen

Pada `async function perusahaanDokumen(prefix: string, perusahaanId: string | undefined, baca: () => Promise<{ perus`

```text
Perusahaan dokumen untuk pembungkus G5: perusahaanId yang dikirim pemanggil, atau dibaca dari dokumen itu sendiri
lewat nomornya yang unik di transaksi yang sama.
```

### proyekSeragam

Pada `export function proyekSeragam(daftar: readonly (string | null)[]): string | null {`

```text
Proyek yang disimpan di kepala jurnal (Jurnal.proyekId, dipertahankan selama transisi): proyek bersama semua baris,
null bila baris memakai proyek berbeda atau ada baris tanpa proyek.
```

### pastikanProyekMilik

Pada `export async function pastikanProyekMilik(tx: Tx, proyekIds: readonly (string | null | undefined)[], perusahaa`

```text
Proyek dimensi jurnal wajib ada dan milik perusahaan jurnal (keputusan user sesudah tahap 2 no. 1: aturan kepemilikan
proyek per perusahaan). Trigger DB baris_jurnal_proyek_sah dan jurnal_proyek_sah menjaga aturan yang sama.
```

### catatJurnal

Pada `export async function catatJurnal(`

```text
Membuat satu jurnal seimbang milik satu perusahaan; baris bernilai nol dibuang; akun kelompok dan akun milik perusahaan lain ditolak.
```

### catatJurnal > proyekBaris

Pada `const proyekBaris = baris.map((b) => (b.proyekId === undefined ? (opsi.proyekId ?? null) : b.proyekId));`

```text
dimensi proyek per baris: bawaan proyek kepala, baris boleh menimpanya (tahap 3)
```

### catatJurnal > asli

Pada `const asli = opsi.asli && opsi.asli.kurs.gt(0) ? opsi.asli : null;`

```text
Jejak mata uang asal: nilai baris (IDR) dibagi kurs = nilai dalam mata uang transaksi
```

### catatJurnal > data > statusPersetujuan

Pada `statusPersetujuan: "DISETUJUI",`

```text
Satu baris Jurnal = sudah masuk buku besar; statusnya selalu DISETUJUI (lihat schema.prisma)
```

### tandaiProyek

Pada `export async function tandaiProyek(tx: Tx, jurnal: { id: string } | null | undefined, proyekId: string | null `

```text
Menandai jurnal dengan proyek/event asal dokumennya (dimensi Laba Rugi per event & LPJ). Baris yang belum berproyek
diberi proyek ini; baris yang sudah berproyek tidak diubah. Kepala jurnal mengikuti aturan proyekSeragam atas proyek
SEMUA baris (tinjauan akhir no. 8: jurnal berproyek X yang ditandai Y tetap X, bukan dikosongkan). Trigger
jurnal_proyek_ke_baris tidak menyalin kepala kosong ke baris.
```

### hargaPokokBaris

Pada `export function hargaPokokBaris(info: InfoBarang, jumlah: Desimal): Desimal {`

```text
Nilai pokok satu baris: hanya BARANG (jasa tidak punya persediaan).
```

### KonsumsiTransit

Pada `export type KonsumsiTransit = { barangId: string; nilai: Desimal };`

```text
---------- Penjualan ----------
```

Pada `export type KonsumsiTransit = { barangId: string; nilai: Desimal };`

```text
Porsi "Barang Terkirim Belum Ditagih" yang dikonsumsi sebuah faktur, sudah dalam NILAI (rupiah),
bukan jumlah × harga pokok. Nilainya dihitung saat faktur dibuat (dari baris surat jalan yang
dikonsumsi) lalu disimpan di BarisFakturPenjualan.nilaiTransit, supaya jurnal HPP bisa dicatat
belakangan saat faktur disetujui tanpa perlu menghitung ulang harga pokok yang mungkin sudah berubah.
```

### BarisKirim

Pada `export type BarisKirim = { barangId: string; jumlah: Desimal; hargaPokok: Desimal; sudahDifaktur: Desimal };`

```text
Baris surat jalan yang dinilai: harga pokok saat kirim dan porsi yang sudah lebih dulu difaktur.
```

### catatJurnalPengiriman

Pada `export async function catatJurnalPengiriman(tx: Tx, pengiriman: { nomor: string } & Berperusahaan, daftarBaris`

```text
Surat Jalan: Cr Persediaan (qty × harga pokok saat kirim), nilai stok turun bersamaan dengan fisiknya.
Debitnya: HPP untuk porsi yang sudah difaktur lebih dulu, Barang Terkirim Belum Ditagih untuk sisanya
(diakui sebagai HPP nanti saat Faktur Penjualan mengonsumsinya).
```

### catatJurnalFakturPenjualan

Pada `export async function catatJurnalFakturPenjualan(`

```text
Faktur Penjualan: Dr Piutang (total − uang muka) / Cr Pendapatan per akun (bruto, Σ baris) (+ Cr PPN Keluaran).
Diskon faktur: Dr Diskon Penjualan (kontra-pendapatan) sehingga pendapatan bruto tetap terlihat; total = (Σ baris − diskon + fee) + PPN.
Nilai baris = nilaiBaris (jumlah × frekuensi × harga). Management fee > 0: Cr akun fee (akunFeeManajemen), masuk DPP.
HPP diakui untuk barang yang sudah dikirim: Dr HPP / Cr Barang Terkirim Belum Ditagih (nilai dari baris SJ).
Barang yang difaktur sebelum dikirim: HPP-nya diakui nanti saat Surat Jalan.
```

### catatJurnalFakturPenjualan > uangMuka

Pada `const uangMuka = D(faktur.uangMuka ?? 0);`

```text
Uang muka pesanan yang dipakai: mengurangi piutang, membalik kewajiban Uang Muka Pelanggan
```

### catatJurnalFakturPenjualan > fee

Pada `const fee = D(faktur.fee ?? 0);`

```text
management fee (D2 §4.1): satu baris kredit akun fee bila fee > 0; fee 0 = larik baris identik dengan sebelumnya
```

### catatJurnalFakturPenjualan

Pada `pendapatan.tambah(info.akunPendapatanId ?? m.pendapatanPenjualanId, nilaiBaris(b));`

```text
nilaiBaris = kali(jumlah, harga) bila frekuensi kosong atau 1
```

### catatJurnalPenerimaanPenjualan

Pada `export async function catatJurnalPenerimaanPenjualan(`

```text
Penerimaan Penjualan: Dr Kas/Bank pilihan / Cr Piutang.
```

### catatJurnalUangMuka

Pada `export async function catatJurnalUangMuka(tx: Tx, uangMuka: { nomor: string; akunId: string; jumlah: Desimal |`

```text
Uang Muka Pelanggan (JU-UM): Dr Kas/Bank / Cr Uang Muka Pelanggan, kewajiban sampai dipakai faktur.
```

### catatJurnalReturPenjualan

Pada `export async function catatJurnalReturPenjualan(`

```text
Retur Penjualan: kebalikan faktur, Dr Pendapatan per akun (bruto) / Cr Piutang; Dr Persediaan / Cr HPP untuk BARANG (nilai pokok saat ini).
Diskon faktur yang prorata ikut dibalik: Cr Diskon Penjualan. Fee faktur yang prorata ikut dibalik: Dr akun fee.
```

### catatJurnalReturPenjualan > fee

Pada `const fee = retur.fee ?? NOL;`

```text
fee faktur yang ikut dibalik prorata (D2 §4.1); akun fee yang berlaku saat retur dibuat
```

### catatJurnalPenerimaanBarang

Pada `export async function catatJurnalPenerimaanBarang(tx: Tx, penerimaan: { nomor: string } & Berperusahaan, dafta`

```text
---------- Pembelian ----------
```

Pada `export async function catatJurnalPenerimaanBarang(tx: Tx, penerimaan: { nomor: string } & Berperusahaan, dafta`

```text
Terima Barang: Dr Persediaan per akun (harga pesanan) / Cr Barang Diterima Belum Ditagih.
Dengan ini nilai persediaan di buku besar naik bersamaan dengan stok fisik, bukan menunggu faktur.
Baris JASA tidak dijurnal di sini (bebannya diakui saat Faktur Pembelian).
```

### catatJurnalFakturPembelian

Pada `export async function catatJurnalFakturPembelian(`

```text
Faktur Pembelian: BARANG → Dr Barang Diterima Belum Ditagih (harga pesanan) ± selisih harga ke Persediaan;
JASA → Dr Beban (akun barang / pemetaan bebanJasa / HPP); Cr Hutang Usaha (total faktur).
```

### catatJurnalPembayaranPembelian

Pada `export async function catatJurnalPembayaranPembelian(`

```text
Pembayaran Pembelian: Dr Hutang / Cr Kas/Bank pilihan.
```

### catatJurnalReturPembelian

Pada `export async function catatJurnalReturPembelian(`

```text
Retur Pembelian: Dr Hutang (harga faktur); BARANG → Cr Persediaan (harga pokok rata-rata saat ini),
selisih harga faktur vs pokok → Selisih Persediaan; JASA → Cr Beban.
```

### catatJurnalPenyesuaianPersediaan

Pada `export async function catatJurnalPenyesuaianPersediaan(`

```text
---------- Persediaan & Aset Tetap ----------
```

Pada `export async function catatJurnalPenyesuaianPersediaan(`

```text
Penyesuaian stok: naik → Dr Persediaan / Cr akun lawan; turun → Dr akun lawan / Cr Persediaan (nilai = selisih × harga satuan).
```

### catatJurnalPerolehanAset

Pada `export async function catatJurnalPerolehanAset(`

```text
Perolehan aset tetap: Dr Akun Aset / Cr Kas-Bank atau Hutang.
```

## src/lib/alokasiBiaya.ts

### Tx

Pada `type Tx = Prisma.TransactionClient;`

```text
Alokasi Biaya Proyek (tahap 3, KEBIJAKAN-AKUNTANSI.md "Dimensi proyek"). Satu dokumen maker-checker memindahkan biaya
yang sudah tercatat tanpa proyek di satu akun beban ke beberapa proyek. Jurnal JU-ALB: Dr akun beban dengan proyek
tiap baris, Cr akun beban yang sama tanpa proyek sebesar total. Laba rugi perusahaan tidak berubah.

Batas: total tidak boleh melebihi saldo TERENDAH akun itu yang belum berproyek, dihitung kumulatif dari 1 Januari
pada setiap titik antara tanggal dokumen dan 31 Desember (jurnal penutup tidak dihitung). Dengan begitu alokasi
bertanggal mundur tidak bisa memakai biaya yang sudah dialokasikan oleh dokumen bertanggal lebih akhir, dan beban tanpa
proyek tidak pernah negatif di titik mana pun dalam tahun itu (tinjauan akhir no. 1). Diperiksa saat dibuat dan lagi
saat disetujui di bawah kunci per perusahaan dan akun.

Kebalikannya dijaga di hapusDokumen (tinjauan akhir no. 2): menghapus atau membalik jurnal biaya asal yang sudah
dialokasikan ditolak bila membuat saldo tanpa proyek itu negatif (pastikanTanpaProyekTidakNegatif).
```

### saldoBebanTanpaProyek

Pada `export async function saldoBebanTanpaProyek(tx: Tx, perusahaanId: string, akunId: string, tanggal: Date): Prom`

```text
Saldo debit akun beban yang belum berproyek, kumulatif sejak 1 Januari tahun `tanggal`, diambil yang TERENDAH di
antara akhir hari `tanggal` dan akhir setiap hari berjurnal sesudahnya sampai 31 Desember. Itulah batas aman yang masih bisa
dipindahkan ke proyek pada tanggal itu tanpa membuat saldo di tanggal mana pun menjadi negatif.
```

### saldoBebanTanpaProyek > hari

Pada `` const hari = (t: Date) => `${t.getFullYear()}-${t.getMonth()}-${t.getDate()}`; ``

```text
saldo dibaca per AKHIR HARI: dokumen bertanggal (tengah malam) dan jurnal berjam di hari yang sama tidak boleh
dianggap berurutan di dalam hari itu
```

### kunciAlokasi

Pada `export async function kunciAlokasi(tx: Tx, perusahaanId: string, akunId: string): Promise<void> {`

```text
Kunci per perusahaan dan akun supaya dua alokasi serentak tidak melampaui saldo tanpa proyek bersama-sama.
```

### pastikanSaldoCukup

Pada `export async function pastikanSaldoCukup(tx: Tx, d: { perusahaanId: string; akunBebanId: string; tanggal: Date`

```text
Menolak bila total melebihi saldo tanpa proyek terendah akun itu.
```

### akunTeralokasi

Pada `async function akunTeralokasi(tx: Tx, perusahaanId: string, akunIds: string[], tanggal: Date): Promise<string[`

```text
Akun beban yang di tahun `tanggal` pernah dialokasikan ke proyek (ada jurnal ALOKASI_PROYEK di perusahaan itu).
Hanya akun seperti ini yang dijaga; akun lain boleh bersaldo tanpa proyek berapa pun.
```

### jagaTanpaProyek

Pada `export async function jagaTanpaProyek(`

```text
Dipanggil SEBELUM jurnal dihapus atau dibalik (satu transaksi): mengunci akun beban teralokasi yang saldonya tanpa
proyek akan turun karena perubahan itu, dan mengembalikan pemeriksa yang dijalankan SESUDAH perubahan. Pemeriksa
menolak bila saldo tanpa proyek akun itu negatif di titik mana pun dari tanggal jurnal sampai 31 Desember.
```

### jagaTanpaProyek > neto

Pada `const neto = new Map<string, Desimal>();`

```text
hapus jurnal: baris berdebit tanpa proyek hilang. Balik jurnal: baris berdebit tanpa proyek menjadi kredit. Dua-duanya
menurunkan saldo tanpa proyek akun yang neto debitnya positif di jurnal itu.
```

### periksaTanpaProyekNegatif

Pada `export async function periksaTanpaProyekNegatif(tx: Tx, perusahaanIds?: string[]) {`

```text
Kartu Integritas: akun beban teralokasi yang saldo tanpa proyeknya negatif di suatu titik dalam tahun.
```

### postingAlokasiBiayaProyek

Pada `export async function postingAlokasiBiayaProyek(tx: Tx, id: string): Promise<void> {`

```text
Posting saat disetujui (BERKAS.alokasiBiaya) atau langsung saat alur persetujuan mati.
```

## src/lib/arusKas.ts

### KelasArus

Pada `export type KelasArus = "OPERASI" | "INVESTASI" | "PENDANAAN";`

```text
Laporan arus kas metode langsung, langsung dari jurnal: setiap jurnal yang menyentuh akun kas/bank
dipecah menurut akun lawannya (kredit − debit lawan = kas masuk). Karena tiap jurnal seimbang,
Σ arus = perubahan saldo kas/bank, dicek ulang ke buku besar (harus persis sama).
Klasifikasi akun lawan: Modal & kewajiban jangka panjang (2-2xxx) → pendanaan;
aset tetap & investasi (1-2xxx, 1-3xxx) → investasi; selebihnya → operasi.
```

### hitungArusKas

Pada `export async function hitungArusKas(klien: PrismaClient = db, periode: Periode, opsi: OpsiPerusahaan = {}): Pr`

```text
`opsi.perusahaanId` diisi (D1 §4.6): akun kas milik perusahaan itu atau bersama, dan hanya jurnal perusahaan itu,
untuk saldo maupun arus. Karena tiap jurnal seimbang dan milik satu perusahaan, `cocok` tetap berlaku per perusahaan.
Kosong: semua perusahaan, kuerinya sama persis dengan sebelumnya.
```

Pada `if (b.akun.kasBank) continue;`

```text
perpindahan antar kas/bank saling meniadakan
```

## src/lib/baganAkun.ts

### AkunStandarBerbeda

Pada `export type AkunStandarBerbeda = { kode: string; nama: string; jenis: JenisAkun; kelompok: boolean; namaStanda`

```text
Akun yang kodenya sama dengan akun standar tetapi jenis atau tanda kelompoknya berbeda (mis. akun buatan pengguna).
```

### HasilTerapkanBagan > idDibuat

Pada `idDibuat: string[];`

```text
id akun yang baru dibuat di panggilan ini; diteruskan ke terapkanKategoriAnggaranBawaan (tinjauan P36 S1)
```

### bedaDenganStandar

Pada `export function bedaDenganStandar(ada: { kode: string; nama: string; jenis: JenisAkun; kelompok: boolean }, st`

```text
Membandingkan akun yang sudah ada dengan definisi standarnya; null bila jenis dan tanda kelompoknya sama.
```

### terapkanBaganAkunStandar

Pada `export async function terapkanBaganAkunStandar(klien: Klien = db): Promise<HasilTerapkanBagan> {`

```text
Menerapkan Bagan Akun Standar: akun yang kodenya belum ada dibuat (lengkap dengan induk & tanda),
yang sudah ada dibiarkan (nama/tanda buatan pengguna tidak ditimpa; hanya induk yang kosong dilengkapi).
Idempoten, aman dijalankan berkali-kali. Pemetaan akun dibuat bila belum ada. Kode yang sudah ada dengan jenis
atau tanda kelompok berbeda dari standar dilaporkan di `berbeda` (tidak diubah), supaya Pemilik bisa memutuskan.
```

### terapkanBaganAkunStandar > lama

Pada `const lama = (await klien.pemetaanAkun.findUniqueOrThrow({ where: { id: "default" } })) as unknown as Record<s`

```text
Peran yang masih kosong pada pemetaan lama (mis. peran baru setelah pembaruan) diisi dari standar; yang sudah diatur tidak diubah
```

### pastikanAkunRinci

Pada `export async function pastikanAkunRinci(klien: Klien, daftarAkunId: string[]): Promise<void> {`

```text
Menolak jurnal ke akun kelompok (induk). Dipanggil sebelum jurnal apa pun dibuat.
```

### pastikanAkunMilik

Pada `export async function pastikanAkunMilik(klien: Klien, akunIds: string[], perusahaanId: string): Promise<void> `

```text
Menolak akun milik perusahaan lain di pembukuan `perusahaanId` (D1 §3.4). Akun bersama (perusahaanId null) selalu
lolos. Diletakkan di sini, bukan di perusahaan.ts, supaya akuntansi.ts tidak mengimpor modul yang menyentuh sesi;
perusahaan.ts mengekspor ulang.
```

### daftarAkunKasBank

Pada `export async function daftarAkunKasBank(klien: Klien = db, perusahaanId?: string | null) {`

```text
Pilihan akun Kas/Bank: yang ditandai kasBank; bila belum ada yang ditandai, semua akun aset rinci.
`perusahaanId` diisi: hanya akun milik perusahaan itu atau akun bersama. Kosong: semua (perilaku lama).
```

### daftarAkunKasBank > milik

Pada `const milik = perusahaanId ? { OR: [{ perusahaanId }, { perusahaanId: null }] } : {};`

```text
sama dengan saringMilikAtauBersama di perusahaan.ts (tidak diimpor supaya berkas ini bebas sesi)
```

### daftarAkunKasBank

Pada `if (perusahaanId && (await klien.akun.count({ where: { kasBank: true, kelompok: false } })) > 0) return ditand`

```text
cadangan "semua akun aset" hanya bila belum ada satu pun akun bertanda kasBank, supaya perusahaan yang belum
punya rekening sendiri tidak ditawari akun aset biasa sebagai kas
```

### akunPemetaanTambahan

Pada `export async function akunPemetaanTambahan(klien: Klien, kunci: string) {`

```text
Akun dari pemetaan tambahan (Pengaturan, Pemetaan Akun) menurut kuncinya, mis. "prive".
```

## src/lib/baganAkunStandar.ts

### AsalAkun

Pada `export type AsalAkun = "ASLI" | "USUL" | "KEPUTUSAN";`

```text
Bagan Akun Standar untuk usaha Event Organizer / Wedding Organizer (EO/WO).
Hasil kurasi dari catatan tangan pemilik (10 September 2026), lihat BAGAN-AKUN.md untuk
keputusan tiap butir yang semula "pending".

Penomoran format standar: X-YZWW
  X  = jenis (1 Aset, 2 Kewajiban, 3 Ekuitas, 4 Pendapatan, 5 Beban)
  Y  = kelompok (akun induk, tidak bisa dijurnal)
  Z  = akun rinci di bawah kelompok; WW dipakai untuk anak tingkat ketiga
Celah nomor sengaja disisakan agar akun baru bisa disisipkan tanpa menomori ulang.

asal:  ASLI      = persis dari catatan tangan
       USUL      = tambahan/perbaikan sesuai standar akuntansi (SAK EMKM)
       KEPUTUSAN = butir yang semula pending, diputuskan saat kurasi
```

### AkunStandar > induk

Pada `induk?: string;`

```text
kode akun induk; urutan daftar menjamin induk selalu didefinisikan lebih dulu
```

### AkunStandar > kelompok

Pada `kelompok?: boolean;`

```text
akun kelompok: hanya wadah, tidak menerima jurnal
```

### AkunStandar > kasBank

Pada `kasBank?: boolean;`

```text
tampil sebagai pilihan akun Kas/Bank
```

### BAGAN_AKUN_STANDAR

Pada `{ kode: "1-1000", nama: "Aset Lancar", jenis: A, kelompok: true, asal: "ASLI" },`

```text
---------- 1. ASET ----------
```

Pada `{ kode: "2-1000", nama: "Kewajiban Lancar", jenis: K, kelompok: true, asal: "ASLI" },`

```text
---------- 2. KEWAJIBAN ----------
```

Pada `{ kode: "3-1000", nama: "Modal Disetor / Modal Pemilik", jenis: M, asal: "USUL" },`

```text
---------- 3. EKUITAS ----------
```

Pada `{ kode: "4-1000", nama: "Pendapatan Event", jenis: P, kelompok: true, asal: "KEPUTUSAN", keterangan: "Matriks `

```text
---------- 4. PENDAPATAN ----------
```

Pada `{ kode: "5-1000", nama: "Beban Pokok Pendapatan", jenis: B, kelompok: true, asal: "USUL", keterangan: "Biaya y`

```text
---------- 5. BEBAN ----------
```

### PEMETAAN_STANDAR

Pada `export const PEMETAAN_STANDAR = {`

```text
Kode akun yang dipakai pemetaan otomatis Penjualan/Pembelian bila pemetaan belum diatur.
```

### KEPUTUSAN_KURASI

Pada `export const KEPUTUSAN_KURASI: readonly { butir: string; keputusan: string }[] = [`

```text
Butir yang semula "pending" di catatan, beserta keputusan kurasinya (ditampilkan di halaman Bagan Akun).
```

## src/lib/bagiHasil.ts

### ModeMitra

Pada `export type ModeMitra = "PERSEN" | "NOMINAL";`

```text
Algoritma bagi hasil proyek (D5 §3.12, §3.13), persis HKA (_split, _sharing, _payout_status di routes_finance.py).
Murni: tanpa basis data. Pemuatnya (mitra, talangan, pembayaran) ada di src/lib/keuanganProyek.ts.

Urutan pembagian: modal setiap pemodal kembali lebih dulu (pro rata bila uang diterima belum menutup biaya aktual),
lalu bagian nominal tetap sesuai urutan mitra (dibatasi sisa), lalu persen dari sisa setelah nominal tetap (tidak
berantai); sisanya bagian perusahaan. Rugi tidak dibagi. Modal perusahaan = biaya aktual dikurangi talangan mitra.
```

### MitraBagi

Pada `export type MitraBagi = { id: string; nama: string; mode: ModeMitra; nilai: Desimal };`

```text
Mitra sudah urut (urutan, dibuatPada, id).
```

### bagiMargin

Pada `export function bagiMargin(mitra: readonly MitraBagi[], basis: Desimal): { bagian: Map<string, Desimal>; perus`

```text
Pembagian satu basis margin (padanan _split). Basis negatif dianggap 0: rugi tidak dibagi.
```

### statusBayarMitra

Pada `export function statusBayarMitra(hak: Desimal, dibayar: Desimal): StatusBayarMitra {`

```text
Status pembayaran mitra (padanan _payout_status), toleransi 0,5 rupiah, dicek berurutan.
```

### BarisMitraBagiHasil > estimasi

Pada `estimasi: Desimal;`

```text
bagian dari margin rencana
```

### BarisMitraBagiHasil > realisasi

Pada `realisasi: Desimal;`

```text
bagian dari margin kas
```

### BarisMitraBagiHasil > modalMasuk

Pada `modalMasuk: Desimal;`

```text
talangan DISETUJUI mitra ini
```

### BarisMitraBagiHasil > terutang

Pada `terutang: Desimal;`

```text
negatif = lebih bayar
```

### HasilBagiHasil > rasio

Pada `rasio: Desimal;`

```text
diterima / aktual dibatasi 0..1, presisi penuh (tidak dibulatkan)
```

### teksPersen

Pada `function teksPersen(rasio: Desimal): string {`

```text
Persen satu desimal untuk teks (format id-ID tanpa nol desimal: "25", "28,6").
```

### hitungBagiHasil

Pada `export function hitungBagiHasil(`

```text
Bagi hasil satu proyek (padanan _sharing). `angka` dari ringkasan keuangan (D5 §3.7), `modalMasuk` = Σ talangan
DISETUJUI per mitra, `dibayar` = Σ pembayaran DISETUJUI per mitra per jenis. Mitra tanpa entri di peta bernilai 0.
```

Pada `if (modalMitraTotal.gt(0) && aktual.lt(modalMitraTotal)) peringatan.push(PERINGATAN_AKTUAL_KURANG_DARI_TALANGA`

```text
hanya bila ada talangan (tinjauan P35 R1): biaya aktual negatif tanpa talangan tidak menyebut talangan
```

## src/lib/basisKas.ts

### Rekanan

Pada `type Rekanan = { id: string; kode: string; nama: string };`

```text
Sudut pandang KAS untuk laporan manajemen (Laba Rugi basis kas & Ringkasan Pendapatan basis kas).
Buku besar tetap akrual (wajib untuk pembukuan pajak, Penjelasan Pasal 28 ayat (5) UU KUP); laporan ini
membaca ulang jurnal yang menyentuh akun kas/bank, seperti Arus Kas metode langsung, lalu:
- kas dari pelanggan (akun lawan: Piutang Usaha, Uang Muka Pelanggan, akun pendapatan, PPh 23 dibayar dimuka)
  dialokasikan ke akun pendapatan menurut baris faktur (Penerimaan) atau baris pesanan (Uang Muka),
  bagian PPN-nya dipisah sebagai titipan; kas masuk langsung ke akun pendapatan dipakai apa adanya;
  semuanya ditelusuri ke pelanggan dokumennya;
- kas operasi lainnya dikelompokkan per akun lawan: positif = penerimaan lain, negatif = pengeluaran;
- investasi (aset tetap) dan pendanaan (modal, prive, pinjaman) tidak ikut, sama seperti Laba Rugi.
Surplus kas operasi = pendapatan diterima + PPN titipan + penerimaan lain − pengeluaran = arus kas operasi.
```

### CatatanKas

Pada `type CatatanKas = {`

```text
Satu jurnal kas yang sudah dinormalkan.
```

### CatatanKas > pendapatan

Pada `pendapatan: Map<string, Desimal>;`

```text
akunId pendapatan → kas dialokasikan
```

### CatatanKas > lain

Pada `lain: Map<string, Desimal>;`

```text
akun lawan operasi lain → kas masuk (negatif = keluar)
```

### kumpulkanKas > p

Pada `const p = opsi.perusahaanId || null;`

```text
Satu perusahaan (D1 §4.6, §4.8): akun kas milik perusahaan itu atau bersama, jurnal perusahaan itu saja, dan akun
PPh 23 dimuka dari pengaturan SEMUA perusahaan (aman karena jurnalnya sudah tersaring). Tanpa perusahaanId kuerinya
sama persis dengan sebelumnya (pengaturan baris "default" saja).
```

### kumpulkanKas > proyekId

Pada `const proyekId = opsi.proyekId || null;`

```text
Saringan proyek dibaca dari baris jurnal (tahap 3): jurnal kas yang punya baris proyek itu, dan hanya baris proyek
itu yang dihitung. Baris kas sendiri dilewati di bawah, jadi Kas Keluar yang dibagi ke beberapa proyek (satu baris
kas tanpa proyek) tetap terbagi menurut baris lawannya.
```

### kumpulkanKas > bukanOmzet

Pada `const bukanOmzet = idBukanOmzetDari(daftarAkun, { diskonPenjualanId: pemetaan?.diskonPenjualanId ?? null, pend`

```text
akun fee sama dengan jurnal faktur (D2 §4.4); tanpa pemetaan tambahan = akun pendapatan bawaan. Pemetaan yang ditolak
aturan jurnal faktur (alasanAkunFeeTidakSah: bukan akun rinci Pendapatan, atau di kelompok Diskon Penjualan dan
Pendapatan Lain-lain) juga jatuh ke akun bawaan: uang muka pesanan ber-fee tetap tercatat, dan bagian fee kasnya
akan hilang dari pendapatan atau masuk kelompok yang salah bila dialokasikan ke akun itu (tinjauan P21 butir 3 dan
tinjauan perbaikan P21 butir 3).
```

### kumpulkanKas > bobotDokumen

Pada `const bobotDokumen = (baris: { akunId: string | null; nilai: Desimal }[], diskon: Desimal, fee: Desimal) => {`

```text
Bobot alokasi satu dokumen. Tanpa fee persis seperti sebelumnya (diskon tidak menggeser bobot). Dengan fee > 0,
diskon hanya mengurangi baris barang (fee dihitung sesudah diskon), lalu fee menjadi entri terakhir. Entri fee
hanya ditambahkan bila fee > 0, karena entri terakhir di `alokasi` menyerap sisa pembulatan.
```

### kumpulkanKas

Pada `if (!j.penerimaanPenjualan && !j.uangMukaPelanggan) tambah(c.lain, b.akunId, masuk);`

```text
piutang/DP tanpa dokumen (mis. pengembalian DP lewat Kas Keluar)
```

### kumpulkanKas > alokasi

Pada `const alokasi = (bobot: { akunId: string | null; nilai: Desimal }[], kas: Desimal) => {`

```text
Alokasi kas dari pelanggan ke akun pendapatan menurut dokumen asalnya
```

### kumpulkanKas > pesanan

Pada `const pesanan = j.uangMukaPelanggan.pesanan;`

```text
bobotBaris = D(jumlah).mul(harga) bila frekuensi 1
```

### kumpulkanKas

Pada `c.dariPelanggan = jumlahkan(barisPendapatanLangsung.map((b) => b.nilai));`

```text
piutang/DP tanpa dokumen sudah masuk `lain`; jangan dihitung dua kali sebagai kas dari pelanggan
```

### labaRugiKasBulanan

Pada `export async function labaRugiKasBulanan(klien: PrismaClient = db, tahun: number, opsi: OpsiLaporan = {}): Pro`

```text
Kas masuk (dari pelanggan + penerimaan lain) dan kas keluar operasi per bulan satu tahun.
```

## src/lib/berandaKeuangan.ts

### LENCANA

Pada `const LENCANA = { perusahaan: { select: { kode: true, nama: true, warna: true } } } as const;`

```text
Kueri tab keuangan beranda (src/app/(aplikasi)/page.tsx) menurut lingkup perusahaan (D1 §8, baris page.tsx beranda).
perusahaanId null = gabungan: kuerinya persis kueri beranda sebelum multi perusahaan.
Satu perusahaan: dokumen, jurnal, stok, dan barang disaring perusahaanId. Akun tetap semua (saldo akun milik
perusahaan lain otomatis nol karena barisnya disaring lewat jurnal); halaman memilih akun kas milik/bersama sendiri.
Dipisah dari halaman supaya skrip/uji-lingkup-perusahaan.ts bisa membandingkannya dengan kueri lama.
```

### muatDataBerandaKeuangan > [ fakturJualBelumLunas, fakturBeliBelumLunas, daftarAkun, ag

Pada `db.fakturPenjualan.findMany({ where: { status: { not: "LUNAS" }, statusPersetujuan: "DISETUJUI", ...p }, inclu`

```text
KPI piutang/hutang & nilai aset hanya dari dokumen yang sudah DISETUJUI, supaya angkanya sama dengan buku besar
```

### akunDalamLingkup

Pada `export function akunDalamLingkup(akun: { perusahaanId: string | null }, perusahaanId: string | null): boolean `

```text
Akun kas KPI dalam lingkup satu perusahaan: hanya akun milik perusahaan itu atau bersama (D1 §8). Gabungan: semua.
```

### urutkanAkunKas

Pada `export function urutkanAkunKas<T extends { perusahaanId: string | null; balance: number }>(akun: readonly T[],`

```text
Urutan rincian akun kas di kartu "Kas & Bank Tersedia". Gabungan, atau satu perusahaan yang belum punya akun kas
sendiri (sesudah migrasi semua akun lama bersama): urutan semula (kode akun), sama dengan sebelum multi perusahaan.
Satu perusahaan yang punya akun kas sendiri: akun itu lebih dulu, lalu akun bersama bersaldo, lalu akun bersama
bersaldo nol, masing-masing tetap dalam urutan semula, supaya rincian dua baris teratas tidak terisi akun bersama
Rp 0 sementara rekening perusahaan itu sendiri tersembunyi. Daftar dan totalnya tidak berubah.
```

### adaDataPerusahaanLain

Pada `export async function adaDataPerusahaanLain(perusahaanId: string): Promise<boolean> {`

```text
true bila ada jurnal atau barang stok milik perusahaan selain `perusahaanId`. Dulu dipakai beranda untuk
menyembunyikan tren kas dan Integritas di lingkup satu perusahaan; sejak labaRugiKasBulanan dan periksaSinkron
menerima perusahaanId (DF5) beranda tidak memakainya lagi. Dipertahankan karena skrip/uji-lingkup-perusahaan.ts
memanggilnya.
```

## src/lib/dataTargetKeuangan.ts

### muatTargetKeuangan

Pada `export async function muatTargetKeuangan(perusahaanId: string | null, tahun: number, dasar: DasarTarget, sekar`

```text
Realisasi laba proyek = pendapatan dikurangi semua beban bertanda proyek, berdasarkan tanggal jurnal.
Bukan total margin kontrak, sehingga faktur dan termin tidak dihitung ulang sebagai pendapatan.
```

### muatTargetKeuangan > kini

Pada `const kini = { tahun: tahunKini, bulan: tanggalAcuan.getMonth() + 1 };`

```text
Forecast selalu mulai bulan berjalan dan memakai semua bulan selesai, juga yang ada di tahun sebelumnya.
```

### muatTargetKeuangan > tren

Pada `const tren = tahun > tahunKini ? [] : riwayat.filter(b => b.tahun <= tahun).map(b => b.laba);`

```text
Untuk peringatan laba turun: bulan selesai sampai akhir tahun terpilih.
```

### riwayatLaba

Pada `async function riwayatLaba(perusahaanId: string | null, dasar: DasarTarget): Promise<BulanRiwayat[]> {`

```text
Laba per bulan kalender dari jurnal pertama, dijumlahkan di PostgreSQL menurut zona waktu usaha.
```

## src/lib/integrasi/rekonsiliasi.ts

### KUNCI_KLAIM

Pada `const KUNCI_KLAIM = "rekon_absen_terakhir";`

```text
Rekonsiliasi malam dari sisi Produksia (sekitar pukul 03.00 WIB, satu jam setelah dproabsent mengirim ulang
semuanya pukul 02.00): tarik ulang semua crew (GET /crew) dan terapkan sebagai upsert, lalu untuk tiap acara yang
dikenal Produksia tarik GET /acara/{id}/rekap-upah untuk menyamakan tautan proyek dan mencatat rekap yang sudah
disahkan di absen tetapi belum diterima di sini. Rekap tidak dibuat dari tarikan ini: isi rekap sah dibekukan di
absen dan dikirim lewat POST /rekap-kehadiran (antrean kirim ulang absen). Hasil ringkas tanpa data pribadi
disimpan di StatusIntegrasi "rekon_absen_hasil". Satu proses per tanggal lewat klaim UPDATE bersyarat.
```

### HasilRekonsiliasi > acara

Pada `acara: { diperiksa: number; tautanDisamakan: number; tidakAdaDiAbsen: number; gagal: number; rekapBelumDiterim`

```text
tidakAdaDiAbsen: acara yang dikenal Produksia tetapi dijawab 404 oleh absen (dicatat, tidak dianggap galat)
```

### mulaiRekonsiliasiAbsen

Pada `export function mulaiRekonsiliasiAbsen() {`

```text
Dipanggil src/instrumentation.ts. Tanpa env integrasi tidak berbuat apa-apa.
```

## src/lib/jurnalMitra.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Jurnal dokumen mitra proyek (D5 §3.10, §3.11, §4.1, §4.2). Bukan "use server".

Talangan Mitra (TLM): biaya proyek yang dibayar mitra dengan uangnya sendiri, Dr akun beban / Cr Hutang Mitra Proyek.
Pembayaran ke Mitra (BYM): jenis MODAL = Dr Hutang Mitra Proyek / Cr Kas, jenis LABA = Dr Bagi Hasil Mitra Proyek /
Cr Kas. Jurnal dicatat oleh postingTalanganMitra / postingPembayaranMitra, yang dipanggil BERKAS.posting saat dokumen
disetujui dan oleh aksi buat (paket Mitra dan bagi hasil) saat persetujuan mati, jadi logikanya satu.

Perusahaan jurnal = perusahaan proyek. Dokumen yang perusahaannya berbeda dari proyeknya ditolak, bukan dipindah
diam-diam. Akun peran dibaca lewat akunKeuanganProyek (pemetaan tambahan dulu, lalu kode 2-1700 / 5-1700).

Urutan kunci: baris dokumen (BERKAS.kunci) lebih dulu, lalu baris mitra (kunciBarisMitra). Kunci mitra memakai
FOR NO KEY UPDATE: sesamanya saling menunggu, jadi pengembalian modal, hapus talangan, dan persetujuan atas mitra
yang sama berjalan bergiliran, tetapi sisipan dokumen baru (FOR KEY SHARE lewat kunci asing) tidak terhalang dan
tidak membentuk siklus bila transaksi yang sama lalu mengunci mitranya.
```

### kunciBarisMitra

Pada `export async function kunciBarisMitra(tx: Tx, mitraId: string): Promise<void> {`

```text
Mengunci baris mitra (FOR NO KEY UPDATE) sampai transaksi selesai. Lihat catatan urutan kunci di atas.
```

### sisaModalMitra

Pada `export async function sisaModalMitra(klien: KlienTransaksi, mitraId: string, opsi: OpsiSisaModal & { kunci: tr`

```text
Sisa modal mitra = Σ talangan DISETUJUI − Σ pembayaran MODAL (D5 §3.11). `hanyaDisetujui`: saat posting hanya
pembayaran DISETUJUI yang dihitung; saat dibuat semua yang belum DITOLAK ikut memesan sisa. `kecualiPembayaranId`
mengecualikan dokumen yang sedang diposting. `kunci: true` mengunci baris mitra lebih dulu supaya sisa tidak berubah
sampai transaksi selesai, jadi hanya menerima `tx` dari db.$transaction (tsc menolak klien db biasa) dan di runtime
menolak klien yang punya $connect (klien db biasa; tx Prisma 7 tidak punya): tanpa transaksi kuncinya langsung
lepas (tinjauan P33 R2).
```

### sisaModalMitra > talangan

Pada `const talangan = await klien.talanganMitra.aggregate({ where: { mitraId, statusPersetujuan: "DISETUJUI" }, _su`

```text
berurutan, bukan Promise.all: klien biasanya tx interaktif yang menjalankan satu kueri sekali jalan
```

### akunPeranMitra

Pada `export async function akunPeranMitra(klien: Klien, peran: Peran): Promise<{ id: string; kode: string; nama: st`

```text
Akun peran keuangan proyek untuk jurnal mitra; melempar galat yang menyebut cara memperbaikinya bila belum ada, atau
yang menyebut kode akun dan syaratnya bila akun yang dipetakan jenisnya salah atau akun kelompok (D5 §4.2).
```

### pastikanSatuProyek

Pada `function pastikanSatuProyek(dok: { nomor: string; perusahaanId: string; proyekId: string; mitra: { proyekId: s`

```text
Dokumen mitra harus milik perusahaan proyeknya, dan mitranya milik proyek itu (data dari luar aplikasi ditolak).
```

Pada `` if (!dok.proyek.perusahaan.aktif) throw new Error(`Perusahaan ${dok.proyek.perusahaan.nama} sudah diarsipkan;  ``

```text
sama dengan pastikanPerusahaanAktif saat buat (tinjauan P35 R2, pola persetujuan.ts untuk penyesuaian stok): draf
yang dibuat sebelum perusahaan proyeknya diarsipkan tidak boleh dijurnal ke buku perusahaan arsip saat disetujui
```

### postingTalanganMitra

Pada `export async function postingTalanganMitra(tx: Tx, id: string): Promise<void> {`

```text
Jurnal Talangan Mitra (JU-TLM, D5 §4.1). Menyimpan jurnalId di dokumen. Dokumen yang sudah dijurnal ditolak.
```

### postingTalanganMitra > hutang

Pada `const hutang = await akunPeranMitra(tx, "hutangMitra");`

```text
berurutan: tx interaktif menjalankan satu kueri sekali jalan
```

### pesanModalMelebihi

Pada `export function pesanModalMelebihi(namaMitra: string, sisa: Desimal): string {`

```text
Pesan pengembalian modal yang melebihi sisa (D5 §3.11), sama saat dibuat dan saat posting.
```

### postingPembayaranMitra

Pada `export async function postingPembayaranMitra(tx: Tx, id: string): Promise<void> {`

```text
Jurnal Pembayaran ke Mitra (JU-BYM, D5 §4.1). Jenis MODAL mengunci baris mitra lalu memeriksa ulang sisa modal (hanya
dokumen DISETUJUI, dokumen ini dikecualikan), karena talangan bisa dihapus atau pengembalian lain disetujui lebih dulu
sejak draf dibuat. Menyimpan jurnalId di dokumen.
```

### pastikanTalanganBolehDihapus

Pada `export async function pastikanTalanganBolehDihapus(tx: Tx, d: { id: string; nomor: string; mitraId: string; mi`

```text
Pemeriksaan hapus Talangan Mitra yang sudah DISETUJUI (D5 §4.6): baris mitra dikunci, lalu Σ talangan DISETUJUI
tanpa dokumen ini dikurangi Σ pengembalian modal DISETUJUI tidak boleh negatif.
```

## src/lib/keuanganProyek.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Keuangan proyek (D5 §3.7, §3.8, §6.3), bagian baca saja: rumus ringkasan murni dan pemuatnya. Bukan "use server".
Biaya aktual dibaca dari baris jurnal akun BEBAN yang jurnalnya bertanda proyek dan bukan jurnal penutup, persis
seperti ringkasanProyek LPJ (src/lib/proyek.ts). Peta akun ke kategori anggaran dari src/lib/kategoriAnggaran.ts.
Posting talangan dan pembayaran mitra ada di src/lib/jurnalMitra.ts, algoritma bagi hasil di src/lib/bagiHasil.ts.
Berkas ini memuat angkanya untuk halaman keuangan proyek: ringkasan beserta bagi hasil, rincian realisasi (tab Biaya),
dokumen mitra (tab Bagi Hasil), dan data daftar /proyek dengan hitungan per modul.
```

### persen

Pada `export function persen(a: Desimal, b: Desimal): Desimal | null {`

```text
Persen satu desimal setengah ke atas; null bila penyebut nol (D5 §3.7).
```

### MasukanKeuangan > terminDitagih

Pada `terminDitagih: Map<string, Desimal>;`

```text
per pesananId
```

### MasukanKeuangan > bebanPerAkun

Pada `bebanPerAkun: { akunId: string; nilai: Desimal }[];`

```text
semua akun BEBAN, termasuk bagi hasil
```

### hitungRingkasanKeuangan

Pada `export function hitungRingkasanKeuangan(m: MasukanKeuangan): RingkasanKeuangan {`

```text
Rumus ringkasan keuangan satu proyek (D5 §3.7, §3.8). Murni; setiap hasil antara dibulatkan uang().
```

### hitungRingkasanKeuangan > penawaranDiterimaTanpaPesanan

Pada `const penawaranDiterimaTanpaPesanan = m.penawaran.filter((q) => q.statusKomersial === "DITERIMA" && !q.punyaPe`

```text
Pendapatan
```

### hitungRingkasanKeuangan > rencanaPer

Pada `const rencanaPer = new Map<string, Desimal>();`

```text
Biaya per kategori
```

### akunKeuanganProyek

Pada `export async function akunKeuanganProyek(klien: Klien): Promise<{ hutangMitra: AkunRingkas | null; bebanBagiHa`

```text
Akun peran keuangan proyek (D5 §4.2): pemetaan tambahan dulu, lalu kode Bagan Akun Standar. Akun yang jenisnya salah
atau akun kelompok dianggap belum ada.
```

### kunciBarisProyek

Pada `export async function kunciBarisProyek(tx: Prisma.TransactionClient, proyekId: string): Promise<void> {`

```text
Kunci baris proyek (FOR NO KEY UPDATE) sampai transaksi pemanggil selesai: menyerialkan sinkron anggaran dan
perubahan mitra satu proyek tanpa menghalangi sisipan baris anak ber-FK (KEY SHARE dari Jurnal ber-proyekId).
Urutan kunci keuangan proyek: baris dokumen, lalu Proyek, lalu MitraProyek (KONTRAK-TAMBAHAN, tinjauan P33).
```

### BATAS_PROYEK_MUAT

Pada `export const BATAS_PROYEK_MUAT = 500;`

```text
Batas proyek per panggilan, seperti overview HKA.
```

### muatMasukanKeuangan

Pada `export async function muatMasukanKeuangan(klien: Klien, proyekIds: string[]): Promise<Map<string, MasukanKeuan`

```text
Masukan ringkasan untuk banyak proyek sekaligus dengan jumlah kueri tetap (D5 §6.3).
```

### muatMasukanKeuangan > pengaturan

Pada `const pengaturan = await Promise.all(perusahaanIds.map((id) => ambilPengaturanPerusahaan(klien, id)));`

```text
pengaturan pajak per perusahaan proyek (D1 §3.6); perusahaan tanpa baris pengaturan = bawaan non-PKP
```

### muatBagiHasil

Pada `export async function muatBagiHasil(klien: Klien, proyekId: string, ringkasan: Pick<RingkasanKeuangan, "margin`

```text
Bagi hasil satu proyek dari angka ringkasannya (D5 §3.12): mitra urut (urutan, dibuatPada, id), modal masuk =
Σ talangan DISETUJUI, dibayar = Σ pembayaran DISETUJUI per jenis. Dokumen draf, menunggu, dan ditolak tidak masuk
angka. `pembayaran` hanya yang DISETUJUI dan mitranya masih ada, urut tanggal lalu dibuatPada turun.
```

### ringkasanKeuanganProyek

Pada `export async function ringkasanKeuanganProyek(klien: Klien, proyekId: string): Promise<Omit<HasilRingkasanKeua`

```text
Ringkasan keuangan satu proyek; null bila proyek tidak ada. Bagi hasil dimuat hanya bila pemanggil memilih
`denganBagiHasil` secara eksplisit (tinjauan P35 R3): halaman dan PDF mengisinya dengan
`punyaHak(pengguna, "bagi-hasil.lihat")`, sehingga tsc memaksa setiap pemanggil memilih. Panggilan tanpa opsi
(bentuk lama DF4, dipakai panel beranda) hanya mengembalikan proyek dan ringkasan tanpa memuat mitra.
```

### BarisRealisasi > didanaiOleh

Pada `didanaiOleh: string;`

```text
"{nama mitra} (talangan)" atau nama perusahaan proyek
```

### BarisRealisasi > jumlah

Pada `jumlah: Desimal;`

```text
debit − kredit
```

### BarisRealisasi > lampiran

Pada `lampiran: number | null;`

```text
jumlah berkas dokumen sumber yang terlihat oleh pengguna; null bila pengguna tidak diberikan
```

### BarisRealisasi > bagiHasil

Pada `bagiHasil: boolean;`

```text
baris akun Bagi Hasil Mitra Proyek (tidak masuk biaya aktual)
```

### sumberLampiran

Pada `function sumberLampiran(j: { id: string; dokumenKas: { id: string; jenis: string } | null; fakturPembelian: { `

```text
Jenis lampiran dokumen sumber satu jurnal (D5 §5.3): kas, faktur pembelian, talangan, atau jurnal itu sendiri.
```

### RincianRealisasi > terpotong

Pada `terpotong: boolean;`

```text
true bila baris yang memenuhi syarat lebih banyak dari batas (tinjauan P35 R6); halaman menampilkan penanda
```

### RincianRealisasi > batas

Pada `batas: number;`

```text
batas yang dipakai, untuk teks penanda "menampilkan {batas} baris terbaru"
```

### RincianRealisasi > bagiLabaTersembunyi

Pada `bagiLabaTersembunyi: Desimal | null;`

```text
Σ baris akun Bagi Hasil Mitra Proyek yang disembunyikan karena `denganBagiHasil` false (tinjauan P35 R4), untuk
keterangan "termasuk bagi laba" tanpa rincian per mitra. null bila baris bagi hasil ikut tampil.
```

### rincianRealisasi

Pada `export async function rincianRealisasi(`

```text
Rincian realisasi (tab Biaya, D5 §3.8): satu baris per BarisJurnal akun BEBAN pada jurnal bertanda proyek yang
bukan jurnal penutup, urut tanggal turun lalu nomor. Bila tidak terpotong, Σ jumlah baris yang bukan bagiHasil =
aktual ringkasan.
- `denganBagiHasil` wajib (tinjauan P35 R4): false membuang baris akun Bagi Hasil Mitra Proyek (keterangan "Bagi laba
  {mitra}") dan hanya mengembalikan jumlahnya di `bagiLabaTersembunyi`. Isi dengan `punyaHak(pengguna, "bagi-hasil.lihat")`.
- `pengguna` diisi: jumlah lampiran memakai syarat berkas terlihat pengguna itu (folder dan proyek terbatas, hak
  lihat jenis lampiran).
- `batas` (bawaan 500) membatasi jumlah baris; `terpotong` menandai bila ada baris lain di luar batas.
```

### rincianRealisasi > syaratJurnal

Pada `const syaratJurnal = { sumber: { not: "PENUTUP" as const } };`

```text
dimensi proyek dibaca dari baris jurnal (tahap 3), bukan dari kepala jurnal
```

### daftarDokumenMitra

Pada `export async function daftarDokumenMitra(klien: Klien, proyekId: string) {`

```text
Dokumen mitra satu proyek untuk tab Bagi Hasil: semua status (draf dan yang menunggu tampil dengan lencana
persetujuan), urut tanggal lalu dibuatPada turun. Pemanggil menyaring dengan hak talangan-mitra.lihat dan
pembayaran-mitra.lihat.
```

### BarisProyekHalaman > terbatas

Pada `terbatas?: boolean;`

```text
hanya diisi untuk pemegang berkas.akses-penuh: proyek punya pembatasan berkas (AksesBerkasProyek)
```

### daftarProyekUntukHalaman

Pada `export async function daftarProyekUntukHalaman(`

```text
Data halaman /proyek (D5 §3.3, §6.3): proyek tersaring (q pada kode, nama, nama klien, pelanggan; status atau
kecualiStatus), urut
tanggal mulai turun lalu kode, dipaginasi, dengan hitungan modul yang haknya dipegang pengguna. Tanpa angka keuangan.
perusahaanId null/undefined = gabungan.
```

Pada `if (param.status) where.status = param.status;`

```text
kecualiStatus: saringan bawaan halaman /proyek "Semua kecuali diarsipkan" (D5 §7.2); status tunggal menang
```

### daftarKeuanganProyek

Pada `export async function daftarKeuanganProyek(`

```text
Daftar keuangan proyek dalam lingkup (D5 §6.3): semua proyek tersaring (paling banyak 500) beserta ringkasannya,
urut tanggal mulai turun (tanpa tanggal di belakang) lalu kode, dan totalnya. perusahaanId null/undefined = gabungan.
`total` hanya dari baris yang dimuat; `jumlahTotal` = jumlah semua proyek tersaring, jadi `jumlahTotal > baris.length`
berarti daftar dan totalnya terpotong di 500 proyek pertama.
```

### daftarKeuanganProyek > [masukan, jumlahTotal]

Pada `const [masukan, jumlahTotal] = await Promise.all([`

```text
hitung ulang hanya bila batas tercapai; di bawah batas semua proyek sudah termuat
```

## src/lib/laporan.ts

### ZONA_WAKTU

Pada `export const ZONA_WAKTU = process.env.ZONA_WAKTU ?? "Asia/Jakarta";`

```text
Laporan keuangan dari buku besar: Laba Rugi (periode) dan Neraca / posisi keuangan (per tanggal).
Laba Rugi mengabaikan jurnal penutup (JU-TUTUP) supaya tahun yang sudah ditutup tetap terbaca.
Neraca menyertakannya: tahun yang ditutup sudah pindah ke akun Laba Ditahan, sedangkan laba tahun-tahun
yang belum ditutup dan laba tahun berjalan dihitung langsung dari jurnal supaya neraca selalu seimbang.
```

Pada `export const ZONA_WAKTU = process.env.ZONA_WAKTU ?? "Asia/Jakarta";`

```text
Zona waktu usaha untuk pengelompokan per bulan di SQL (tanggal tersimpan UTC).
```

### bacaPeriode

Pada `export function bacaPeriode(p: Record<string, string | string[] | undefined>, tahunBuku?: number): Periode {`

```text
?dari=YYYY-MM-DD&sampai=YYYY-MM-DD, bawaan: awal tahun berjalan s.d. hari ini (waktu lokal server).
```

Pada `export function bacaPeriode(p: Record<string, string | string[] | undefined>, tahunBuku?: number): Periode {`

```text
Periode laporan dari query string; bawaan = tahun buku (sampai hari ini bila tahun berjalan, selain itu sampai 31 Des).
```

### AkunSaldo > saldo

Pada `saldo: Desimal;`

```text
saldo pada posisi normal (aset & beban: debit − kredit; lainnya: kredit − debit)
```

### OpsiLaporan

Pada `export type OpsiLaporan = { proyekId?: string | null; perusahaanId?: string | null };`

```text
Saldo tiap akun rinci dari jurnal bertanggal dalam [dari, sampai]; `tanpaPenutup` mengabaikan jurnal penutup tahun.
```

Pada `export type OpsiLaporan = { proyekId?: string | null; perusahaanId?: string | null };`

```text
Filter tambahan laporan: proyek/event tertentu dan perusahaan tertentu (D1 §4.6). Keduanya kosong = semua,
hasilnya sama persis dengan sebelum ada isian itu. perusahaanId menyaring jurnal menurut Jurnal.perusahaanId.
```

### OpsiPerusahaan

Pada `export type OpsiPerusahaan = { perusahaanId?: string | null; proyekId?: never };`

```text
Opsi laporan yang hanya bisa disaring perusahaan (neraca, arus kas, ringkasan pendapatan). `proyekId?: never` membuat
tsc menolak OpsiLaporan yang membawa proyekId, supaya saringan proyek tidak diabaikan diam-diam (tinjauan P14 R5).
```

### saldoAkunPeriode > [daftarAkun, agregat] > where

Pada `where: { ...(opsi.proyekId ? { proyekId: opsi.proyekId } : {}), jurnal: { tanggal: { ...(dari ? { gte: dari } `

```text
saringan proyek dibaca dari baris jurnal (tahap 3), saringan lain dari kepala jurnal
```

### susunHierarki

Pada `export function susunHierarki(daftar: AkunSaldo[], pilih: (a: AkunSaldo) => boolean): { baris: BarisLaporan[];`

```text
Menyusun baris laporan berjenjang (kelompok = subtotal keturunan); baris bernilai nol disembunyikan.
```

### hitungLabaRugi

Pada `export async function hitungLabaRugi(klien: PrismaClient = db, periode: Periode, opsi: OpsiLaporan = {}): Prom`

```text
Laba Rugi periode: pendapatan − beban pokok (kelompok yang memuat akun HPP) = laba kotor; − beban lain = laba bersih.
```

### hitungNeraca

Pada `export async function hitungNeraca(klien: PrismaClient = db, sampai: Date, sampaiTeks: string, opsi: OpsiPerus`

```text
Neraca per tanggal: aset = kewajiban + ekuitas (akun) + laba tahun-tahun lalu + laba tahun berjalan.
`opsi.perusahaanId` diisi: hanya jurnal perusahaan itu (D1 §4.6). Setiap jurnal seimbang dan milik satu perusahaan,
jadi Neraca tiap perusahaan seimbang sendiri. Kosong: semua perusahaan, sama persis dengan sebelumnya.
```

### hitungLabaRugiBulanan

Pada `export async function hitungLabaRugiBulanan(klien: PrismaClient = db, tahun: number, opsi: OpsiLaporan = {}): `

```text
Laba Rugi per bulan dalam satu tahun (untuk tampilan bulanan), tanpa jurnal penutup, opsional per proyek.
```

### hitungLabaRugiBulanan > [agregat, pemetaan, daftarAkun]

Pada `const [agregat, pemetaan, daftarAkun] = await Promise.all([`

```text
Dijumlahkan di PostgreSQL per akun per bulan; tidak ada baris jurnal yang dimuat ke memori.
Tanggal disimpan UTC, bulan dihitung menurut zona waktu usaha (sama dengan getMonth() di server Indonesia).
```

## src/lib/laporanPendapatan.ts

### PendapatanPelanggan

Pada `export type PendapatanPelanggan = {`

```text
Ringkasan Pendapatan periode, dibaca dari buku besar (akun jenis PENDAPATAN, tanpa jurnal penutup)
supaya totalnya selalu sama dengan baris Pendapatan di Laba Rugi.
Per pelanggan: baris jurnal Faktur/Retur Penjualan ditelusuri ke pelanggan fakturnya; baris pendapatan
dari Kas Masuk, Jurnal Umum, atau pelepasan aset tidak punya pelanggan dan dikumpulkan sebagai satu baris.
Per jenis layanan: hierarki akun pendapatan (Event / Produksi / Sewa × Reguler / Flagship, dst.).
```

### PendapatanPelanggan > id

Pada `id: string | null;`

```text
null = tanpa pelanggan
```

### PendapatanPelanggan > faktur

Pada `faktur: Desimal;`

```text
pendapatan dari faktur (DPP)
```

### PendapatanPelanggan > retur

Pada `retur: Desimal;`

```text
pengurang dari retur penjualan
```

### ringkasanPendapatan

Pada `export async function ringkasanPendapatan(klien: PrismaClient, periode: Periode, opsi: OpsiPerusahaan = {}): P`

```text
`opsi.perusahaanId` diisi (D1 §4.6): baris jurnal dan saldo layanan hanya dari jurnal perusahaan itu. Kosong: semua
perusahaan, sama persis dengan sebelumnya.
```

## src/lib/laporanPrive.ts

### hitungLaporanPrive

Pada `export async function hitungLaporanPrive(klien: Klien, dari: Date, sampai: Date, perusahaanId?: string | null)`

```text
Laporan prive: pengambilan pribadi pemilik pada periode, dikelompokkan per pemilik + rincian per dokumen.
`perusahaanId` diisi: hanya prive perusahaan itu (D1 §4.6). Kosong: semua perusahaan, sama dengan sebelumnya.
```

## src/lib/laporanRekanan.ts

### KERANJANG_UMUR

Pada `export const KERANJANG_UMUR = ["Belum jatuh tempo", "1–30 hari", "31–60 hari", "61–90 hari", "> 90 hari"] as c`

```text
Laporan Piutang (per pelanggan) dan Hutang (per pemasok) per tanggal: sisa tiap faktur yang belum lunas
dikelompokkan menurut umur terhadap jatuh tempo (belum jatuh tempo, 1 sampai 30, 31 sampai 60, 61 sampai 90, >90 hari).
```

### BarisUmur > terbayar

Pada `terbayar: Desimal;`

```text
termasuk uang muka, potongan pajak, retur
```

### BarisUmur > umurHari

Pada `umurHari: number;`

```text
hari lewat jatuh tempo (negatif = belum)
```

### BarisUmur > keranjang

Pada `keranjang: number;`

```text
indeks KERANJANG_UMUR
```

### BarisUmur > perusahaanId

Pada `perusahaanId?: string;`

```text
perusahaan faktur, untuk lencana perusahaan di laporan gabungan (D1 §4.6)
```

### laporanPiutang

Pada `export async function laporanPiutang(klien: PrismaClient = db, sampai: Date, perusahaanId?: string | null): Pr`

```text
Piutang usaha per tanggal: faktur penjualan s.d. tanggal itu dikurangi uang muka, penerimaan, dan retur s.d. tanggal itu.
`perusahaanId` diisi: hanya faktur perusahaan itu (penerimaan dan retur selalu satu perusahaan dengan fakturnya).
```

### laporanPiutang > faktur

Pada `const faktur = await klien.fakturPenjualan.findMany({`

```text
Faktur yang belum disetujui belum membentuk piutang di buku besar, jadi belum masuk laporan ini
```

### laporanHutang

Pada `export async function laporanHutang(klien: PrismaClient = db, sampai: Date, perusahaanId?: string | null): Pro`

```text
Hutang usaha per tanggal: faktur pembelian s.d. tanggal itu dikurangi pembayaran dan retur s.d. tanggal itu.
`perusahaanId` diisi: hanya faktur perusahaan itu.
```

### laporanHutang > faktur

Pada `const faktur = await klien.fakturPembelian.findMany({`

```text
Faktur yang belum disetujui belum membentuk hutang di buku besar, jadi belum masuk laporan ini
```

### laporanPerubahanModal

Pada `export async function laporanPerubahanModal(klien: PrismaClient = db, dari: Date, sampai: Date, labaBersih: De`

```text
Laporan Perubahan Modal (ekuitas): ekuitas awal + setoran modal + laba bersih − prive ± lainnya = ekuitas akhir,
dicek terhadap total ekuitas neraca. Prive = akun modal bernama "Prive"; jurnal penutup tidak dihitung sebagai setoran.
`perusahaanId` diisi: hanya jurnal perusahaan itu. Pemanggil wajib memakai perusahaan yang SAMA untuk laba bersih
(hitungLabaRugi) dan kedua ekuitas (hitungNeraca), supaya `cocok` bermakna.
```

## src/lib/mataUang.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Mata uang transaksi vs mata uang fungsional.

IDR adalah mata uang fungsional (mata uang pelaporan): SELURUH buku besar dicatat dalam IDR, jadi
Neraca, Laba Rugi, Arus Kas, dan pajak tidak pernah mencampur satuan. Mata uang asing hanya melekat
pada dokumen (faktur penjualan/pembelian, penerimaan, pembayaran) dan pada saldo piutang/hutang
yang dokumen itu bentuk. Ini pola yang sama dengan software akuntansi komersial pada umumnya.

Kurs yang dipakai sebuah dokumen DISIMPAN di dokumennya (snapshot). Kurs baru yang dimasukkan
belakangan karena itu tidak pernah menggeser jurnal yang sudah tercatat; selisihnya diakui lewat
penilaian kembali (src/lib/selisihKurs.ts), bukan dengan mengubah data lama.
```

### mataUangFungsional

Pada `export async function mataUangFungsional(klien: Klien = db): Promise<MataUangRingkas | null> {`

```text
Mata uang fungsional (pelaporan). Kosong berarti daftar mata uang belum diisi sama sekali = semua IDR.
```

### kursPada

Pada `export async function kursPada(klien: Klien, mataUangId: string, tanggal: Date): Promise<Desimal> {`

```text
Kurs yang berlaku pada sebuah tanggal = kurs terakhir yang dicatat pada tanggal itu atau sebelumnya.
Kalau belum ada satu pun kurs, transaksinya ditolak dengan pesan jelas, bukan diam-diam memakai 1.
```

### MataUangDokumen > mataUangId

Pada `mataUangId: string | null;`

```text
null = mata uang fungsional (IDR); kolom uang dokumen langsung dipakai apa adanya
```

### MataUangDokumen > kurs

Pada `kurs: Desimal;`

```text
1 unit mata uang dokumen = `kurs` rupiah
```

### bacaMataUangDokumen

Pada `export async function bacaMataUangDokumen(`

```text
Mata uang & kurs sebuah dokumen dari formulir.
Urutan: pilihan di formulir → mata uang bawaan rekanan (pelanggan/pemasok) → mata uang fungsional.
Kurs boleh diisi manual di formulir (kurs kontrak/kurs bank hari itu); kalau kosong memakai
kurs terakhir yang tercatat sampai tanggal dokumen.
```

Pada `if (mu.fungsional) return { mataUangId: null, kurs: D(1) };`

```text
Mata uang fungsional disimpan sebagai null supaya dokumen rupiah tetap sederhana (kurs selalu 1)
```

### nilaiDalamMataUang

Pada `export function nilaiDalamMataUang(nilaiIdr: Desimal | number | string, kurs: Desimal): Desimal {`

```text
Nilai dalam mata uang dokumen: nilai rupiah dibagi kurs (untuk ditampilkan & disimpan sebagai nilaiAsli).
```

### opsiMataUangDokumen

Pada `export async function opsiMataUangDokumen(klien: Klien = db) {`

```text
Mata uang asing aktif + kurs terakhir yang tercatat, untuk pilihan mata uang di komposer faktur.
Mata uang fungsional tidak ikut: itu pilihan bawaan "IDR (rupiah)" di formulir.
```

### teksMataUang

Pada `export function teksMataUang(kode: string, nilaiAsli: Desimal | number | string, kurs: Desimal | number | stri`

```text
"USD 1.500,00 @ 15.800 = Rp 23.700.000" untuk ditampilkan di daftar & log.
```

## src/lib/mutasiBank.ts

### BarisMutasi

Pada `export type BarisMutasi = { tanggal: Date; keterangan: string; referensi: string | null; masuk: Desimal; kelua`

```text
Impor mutasi rekening koran (CSV / HTML tabel / TSV) dengan kolom terstruktur.
Praktik yang dipakai:
 - pemetaan kolom lewat nama tajuk (bahasa Indonesia/Inggris), pembatas CSV dideteksi otomatis (, ; tab)
 - tanggal: yyyy-mm-dd, dd/mm/yyyy, dd-mm-yyyy, dd MMM yyyy; angka: "1.234.567,89" maupun "1,234,567.89"
 - kolom jumlah boleh Debit/Kredit terpisah atau satu kolom bertanda (+/−, DB/CR)
 - setiap baris diberi sidik jari (akun + tanggal + masuk + keluar + keterangan) supaya impor ulang tidak menggandakan
```

### SudutPandang

Pada `export type SudutPandang = "otomatis" | "bank" | "buku";`

```text
Sudut pandang kolom Debit/Kredit:
 - "bank"  = rekening koran: KREDIT bank = uang masuk ke kita (= DEBIT akun kas/bank di buku), DEBIT bank = uang keluar
 - "buku"  = sudah dari sisi akuntansi kita: DEBIT = uang masuk, KREDIT = uang keluar
 - "otomatis" = ditebak dari pergerakan kolom Saldo (bila ada); tanpa saldo dianggap "bank"
Hasil bacaan SELALU disimpan dari sisi buku: `masuk` → Dr akun kas/bank, `keluar` → Cr akun kas/bank.
```

### HasilBaca > sudutPandang

Pada `sudutPandang: "bank" | "buku";`

```text
sudut pandang yang dipakai setelah deteksi
```

### HasilBaca > keteranganSudut

Pada `keteranganSudut: string;`

```text
penjelasan deteksi untuk ditampilkan ke pengguna
```

### tebakPembatas

Pada `function tebakPembatas(barisPertama: string): string {`

```text
Menebak pembatas CSV dari baris tajuk.
```

### pecahCsv

Pada `function pecahCsv(baris: string, pembatas: string): string[] {`

```text
Memecah satu baris CSV dengan dukungan tanda kutip.
```

### bersihkanHtml

Pada `.replace(/<[^<>]*>/g, "")`

```text
pola non-backtracking ([^<>] menolak '<' di dalam tag) agar tidak kuadratik untuk deretan '<' tanpa penutup
```

### potongBlok

Pada `function potongBlok(teks: string, bawah: string, buka: string, tutup: string, mulai: number): { isi: string; b`

```text
Memindai potongan HTML dari `buka` sampai penutup `tutup`, satu blok per kemunculan, secara linear.
Memakai indexOf (bukan regex lazy `[\s\S]*?`) supaya masukan patologis (banyak tag pembuka tanpa
penutup) tidak memicu pemindaian ulang O(n^2) yang bisa membekukan event loop (DoS).
```

### ambilSel

Pada `function ambilSel(baris: string): string[] {`

```text
Mengambil sel <td>/<th> dari satu baris secara linear (tanpa regex lazy bertumpuk).
```

Pada `i = b + 5;`

```text
panjang "</td>" / "</th>"
```

### bacaTabelHtml

Pada `function bacaTabelHtml(teks: string): string[][] {`

```text
Mengambil baris tabel dari HTML (tabel dengan baris terbanyak yang dianggap tabel mutasi).
```

### bacaTabelHtml > tabel

Pada `const tabel: string[] = [];`

```text
Kumpulkan blok <table>...</table> secara linear; bila tak ada yang lengkap, pakai seluruh teks.
```

### bacaAngka

Pada `export function bacaAngka(teks: string): Desimal | null {`

```text
"1.234.567,89" → 1234567.89; "1,234,567.89" → 1234567.89; "(500)" atau "-500" → -500; "500 DB" → -500; "500 CR" → 500.
```

Pada `t = komaAkhir > titikAkhir ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");`

```text
pemisah desimal = yang muncul terakhir
```

Pada `t = /,\d{2}$/.test(t) && (t.match(/,/g) ?? []).length === 1 ? t.replace(",", ".") : t.replace(/,/g, "");`

```text
hanya koma: desimal bila tepat 2 digit di belakang, selain itu ribuan
```

### petakanKolom

Pada `export function petakanKolom(tajuk: string[], manual: Partial<Record<keyof PetaKolom, number | null>> = {}): P`

```text
Memetakan tajuk ke kolom yang dikenal; bisa ditimpa pengguna lewat pemetaan manual.
```

### BATAS_ISI_MUTASI

Pada `export const BATAS_ISI_MUTASI = 2 * 1024 * 1024;`

```text
Batas ukuran isi mutasi yang boleh diproses (2 MB), berlaku untuk semua jalur (unggah maupun tempel).
```

### bacaMutasi

Pada `export function bacaMutasi(isi: string, namaBerkas: string, manual: Partial<Record<keyof PetaKolom, number | n`

```text
Membaca isi berkas (CSV/TSV/HTML) menjadi baris mutasi ternormalisasi.
```

Pada `if (isi.length > BATAS_ISI_MUTASI) throw new Error("Isi mutasi terlalu besar (maksimal 2 MB)");`

```text
Batasi ukuran sebelum parsing supaya masukan besar tidak membebani event loop (cegah DoS); berlaku untuk pratinjau maupun impor.
```

### bacaMutasi > indeksTajuk

Pada `let indeksTajuk = sel.findIndex((b) => b.some((h) => NAMA_KOLOM.tanggal.test(h)) && b.some((h) => NAMA_KOLOM.m`

```text
tajuk = baris pertama yang memuat kolom tanggal & (debit/kredit/jumlah)
```

### bacaMutasi > mentah

Pada `const mentah: (BarisMutasi & { dariJumlah: boolean })[] = [];`

```text
Baca dulu apa adanya: `kolomA` = kolom masuk/kredit, `kolomB` = kolom keluar/debit (sudut bank); dibalik nanti bila perlu
```

### bacaMutasi > pakaiKolomTerpisah

Pada `const pakaiKolomTerpisah = mentah.some((b) => !b.dariJumlah);`

```text
Tentukan sudut pandang kolom Debit/Kredit. Kolom Jumlah bertanda selalu: positif = uang masuk.
```

### bacaMutasi > cocokBank

Pada `let cocokBank = 0, cocokBuku = 0;`

```text
Bandingkan pergerakan saldo antar baris berurutan dengan (masuk − keluar) versi bank vs versi buku
```

### sidikMutasi

Pada `export function sidikMutasi(akunId: string, b: { tanggal: Date; masuk: Desimal; keluar: Desimal; keterangan: s`

```text
Sidik jari baris untuk menolak impor ganda.
```

### CONTOH_CSV

Pada `` export const CONTOH_CSV = `Tanggal;Keterangan;Referensi;Debit;Kredit;Saldo ``

```text
Contoh CSV yang diterima (tajuk bahasa Indonesia, pembatas titik koma, angka format Indonesia).
```

## src/lib/nilaiBaris.ts

### Angka

Pada `type Angka = string | number | Desimal | null | undefined;`

```text
Nilai satu baris dokumen penjualan (D2 §3.2): satu fungsi untuk semua titik hitung (aksi, jurnal, basis kas,
komposer). Berkas ini aman untuk komponen klien: Decimal diambil dari klien Prisma versi peramban, yang kelasnya
sama dengan Prisma.Decimal di server (keduanya dari @prisma/client-runtime-utils), dan uang.ts hanya diimpor
sebagai tipe karena uang.ts memuat klien Prisma server.
```

### D

Pada `function D(v: Angka): Desimal {`

```text
Sama dengan D() di src/lib/uang.ts: null, undefined, dan "" bernilai 0; selain angka sah dilempar.
```

### nilaiBaris

Pada `export function nilaiBaris(b: BarisNilai): Desimal {`

```text
Nilai uang satu baris penjualan: uang(jumlah × frekuensi × harga), satu kali pembulatan half-up 2 desimal.
Dengan frekuensi kosong/1 hasilnya identik dengan kali(jumlah, harga) di src/lib/uang.ts.
```

### bobotBaris

Pada `export function bobotBaris(b: BarisNilai): Desimal {`

```text
Bobot alokasi basis kas TANPA pembulatan; dengan frekuensi 1 sama persis dengan D(jumlah).mul(harga) lama.
```

### bobotBaris > frekuensi

Pada `const frekuensi = b.frekuensi === null || b.frekuensi === undefined || b.frekuensi === "" ? 1 : b.frekuensi;`

```text
frekuensi kosong (null, undefined, atau "" dari isian formulir) = 1; D() sendiri memberi 0 untuk nilai kosong
```

### subtotalBaris

Pada `export function subtotalBaris(daftar: readonly BarisNilai[]): Desimal {`

```text
Jumlah nilaiBaris semua baris (tiap baris dibulatkan dulu, lalu dijumlahkan).
```

## src/lib/notifikasi.ts

### KlienDb

Pada `export type KlienDb = PrismaClient | Prisma.TransactionClient;`

```text
Notifikasi dalam aplikasi (D7 §3.4). Berkas ini TIDAK "use server" dan tidak mengimpor db: klien basis data
selalu dikirim pemanggil (db atau tx), jadi notifikasi ikut transaksi aksi pemicunya. Notifikasi milik penerima
dan lintas perusahaan; perusahaanId dipakai untuk mengganti lingkup saat notifikasi dibuka dan untuk menyaring penerima.
```

### ID_SKRIP_UJI

Pada `const ID_SKRIP_UJI = "skrip-uji";`

```text
Id pengguna semu pintu uji; tidak pernah menjadi penerima.
```

### MasukanNotifikasi > perusahaanId

Pada `perusahaanId?: string | null;`

```text
Perusahaan data yang dirujuk; dipakai saat notifikasi dibuka untuk mengganti lingkup.
```

### MasukanNotifikasi > kecuali

Pada `kecuali?: string | null;`

```text
Id pelaku: tidak memberi tahu diri sendiri.
```

### MasukanNotifikasi > kunci

Pada `kunci?: string | null;`

```text
Pencegah ganda untuk pengingat otomatis (unik per penerima).
```

### tautanInternal

Pada `export function tautanInternal(tautan: string | null | undefined): string | null {`

```text
Tautan hanya path internal ("/x", bukan "//x" atau URL luar); selain itu null. Garis miring terbalik dan karakter
kendali ditolak karena peramban mengubah "\" menjadi "/" dan membuang tab atau baris baru, sehingga "/\luar.contoh"
dan "/<TAB>/luar.contoh" terbuka sebagai URL luar. Basis data menjaga hal yang sama lewat CHECK
Notifikasi_tautan_tanpa_kendali.
```

### rapikanJudulNotifikasi

Pada `export function rapikanJudulNotifikasi(judul: string): string {`

```text
Judul dipangkas dan dipotong ke 120 karakter (diakhiri "…"); kosong melempar galat pemrograman.
```

### kirimNotifikasi

Pada `export async function kirimNotifikasi(tx: KlienDb, m: MasukanNotifikasi): Promise<number> {`

```text
Menyimpan satu notifikasi per penerima. Penerima: tanpa null, "", "skrip-uji", pelaku (`kecuali`), dan duplikat,
lalu disaring ke pengguna yang ada, aktif, dan boleh mengakses perusahaan notifikasi, sehingga sisipan tidak pernah
gagal FK. Kunci yang sama untuk
penerima yang sama tidak tersimpan dua kali. Mengembalikan jumlah baris yang tersimpan.
```

### kirimNotifikasi > saringAkses

Pada `const saringAkses = m.perusahaanId ? { OR: [{ aksesPerusahaan: { none: {} } }, { aksesPerusahaan: { some: { pe`

```text
Disaring per akses penerima (keputusan user sesudah tahap 2 no. 5): notifikasi milik satu perusahaan tidak dikirim ke
pengguna yang AksesPerusahaan-nya tidak mencakup perusahaan itu. Pengguna tanpa baris akses = semua perusahaan.
```

### penggunaDenganHak

Pada `export async function penggunaDenganHak(klien: KlienDb, hak: Hak, opsi: { tanpaSuperadmin?: boolean } = {}): P`

```text
Pengguna aktif yang memegang `hak`, termasuk lewat peran tambahan, urut nama. Penyesuaian Pengaturan › Hak Akses
ikut dihitung, dan hasil akhirnya disaring dengan hitungHakPengguna supaya sama persis dengan hak sesinya.
`tanpaSuperadmin` membuang peran utama SUPERADMIN, kecuali bila hasilnya jadi kosong.
```

### tanpaSuperadminKecualiKosong

Pada `export function tanpaSuperadminKecualiKosong<T extends { peran: PeranPengguna }>(daftar: T[]): T[] {`

```text
Membuang peran utama SUPERADMIN (meniru HKA), kecuali bila hasilnya jadi kosong: penerima tidak pernah nol.
```

### ringkasNotifikasi

Pada `export async function ringkasNotifikasi(klien: KlienDb, penggunaId: string, batas: number, saringan: Prisma.No`

```text
Jumlah belum dibaca dan `batas` notifikasi terbaru milik pengguna (lintas perusahaan). `saringan` membatasi ke
perusahaan yang boleh diakses pembaca (saringAksesAtauBersama, temuan tinjau T1 no. 1).
```

### syaratDaftarNotifikasi

Pada `export function syaratDaftarNotifikasi(penggunaId: string, opsi: { belum?: boolean; q?: string }): Prisma.Noti`

```text
Saringan halaman /notifikasi: milik pengguna, opsional belum dibaca saja dan kata kunci judul/isi.
```

### tandaiDibuka

Pada `export async function tandaiDibuka(klien: KlienDb, penggunaId: string, id: string, sekarang = new Date()): Pro`

```text
Menandai satu notifikasi milik pengguna dibaca dan mengembalikan tautan serta perusahaannya.
Notifikasi milik orang lain atau yang tidak ada → null (tanpa galat). Dipakai aksi bukaNotifikasi.
```

## src/lib/pajak.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Ringkasan pajak per bulan. Omzet usaha (dasar PPh Final 0,5%, PP 55/2022 Pasal 60: "sebelum dikurangi potongan penjualan")
dibaca dari BUKU BESAR: semua akun jenis PENDAPATAN kecuali kelompok Diskon Penjualan (kontra) dan kelompok
Pendapatan Lain-lain (bunga bank, laba pelepasan aset: sudah kena pajak final sendiri / bukan penghasilan usaha).
Dengan begitu pendapatan yang dicatat lewat Kas Masuk atau jurnal umum (tanpa faktur) tetap ikut omzet, dan diskon
tidak mengurangi omzet. `omzetFaktur` = bagian dari dokumen (Σ bruto faktur − retur), `omzetLain` = sisanya.
PPN keluaran/masukan (bila PKP) dan PPh 23 tetap dari dokumen. Dipakai halaman Pajak & SPT dan aksi catatPphFinal.
```

### PajakBulan > periode

Pada `periode: string;`

```text
YYYY-MM
```

### PajakBulan > omzet

Pada `omzet: Desimal;`

```text
omzet bruto usaha (buku besar), dasar PPh Final
```

### PajakBulan > omzetFaktur

Pada `omzetFaktur: Desimal;`

```text
bagian omzet yang berasal dari faktur penjualan − retur (bruto sebelum diskon)
```

### PajakBulan > omzetLain

Pada `omzetLain: Desimal;`

```text
omzet di luar faktur: kas masuk / jurnal umum langsung ke akun pendapatan usaha
```

### PajakBulan > tercatat

Pada `tercatat: { id: string; jumlah: Desimal; omzet: Desimal; tarifPersen: Desimal; nomorJurnal: string | null; jum`

```text
PPh Final yang sudah dicatat untuk periode itu. Tanpa perusahaan (gabungan) satu periode bisa punya catatan di
beberapa perusahaan: jumlah dan omzet dijumlah, id = catatan pertama, nomorJurnal hanya bila catatannya tunggal.
```

### ringkasanPajak

Pada `export async function ringkasanPajak(klien: Klien, tahun: number, tarifPphFinal: Desimal, perusahaanId?: strin`

```text
`perusahaanId` diisi: dokumen, catatan PPh Final, dan omzet buku besar hanya milik perusahaan itu (D1 §4.7).
Kosong: semua perusahaan (perilaku lama).
```

### ringkasanPajak > rentangDisetujui

Pada `const rentangDisetujui = { ...rentang, statusPersetujuan: "DISETUJUI" as const };`

```text
Faktur yang belum disetujui belum menjadi penyerahan di buku besar, jadi PPN & DPP-nya belum dihitung
```

### ringkasanPajak > [fj, rj, fb, rb, trm, byr, tercatat, pemetaan, daftarAkun, a

Pada `` klien.$queryRaw<{ akunId: string; bulan: number; debit: Desimal; kredit: Desimal }[]>` ``

```text
Σ per akun pendapatan per bulan (zona waktu usaha), tanpa jurnal penutup
```

### RingkasanPajakGabungan > perPerusahaan

Pada `perPerusahaan: PajakPerusahaan[];`

```text
semua perusahaan (termasuk yang diarsipkan), urut menurut urutan lalu nama
```

### RingkasanPajakGabungan > total

Pada `total: RingkasanPajak["total"];`

```text
penjumlahan per perusahaan; pphFinal = Σ PPh Final tiap perusahaan
```

### ringkasanPajakGabungan

Pada `export async function ringkasanPajakGabungan(klien: Klien, tahun: number): Promise<RingkasanPajakGabungan> {`

```text
Ringkasan pajak gabungan (D1 §4.7, perbaikan tinjauan P10 butir 4). Tiap perusahaan wajib pajak sendiri, jadi
ringkasannya dihitung per perusahaan dengan pengaturan dan tarif PPh Final perusahaan itu. Omzet, PPN, dan PPh 23
gabungan sama dengan penjumlahan biasa, tetapi PPh Final gabungan = jumlah PPh Final per perusahaan, bukan tarif x
omzet gabungan: omzet negatif (retur) satu perusahaan tidak mengurangi PPh Final perusahaan lain.
```

### adaAngkaPajak

Pada `export function adaAngkaPajak(r: RingkasanPajak): boolean {`

```text
Benar bila ringkasan setahun punya angka atau catatan PPh Final (dipakai halaman Pajak gabungan untuk memilih
perusahaan). Angka per bulan ikut diperiksa: omzet +X di satu bulan dan -X di bulan lain membuat total setahun nol,
tetapi PPh Final bulan positif tetap ada dan ikut dijumlah di kartu gabungan.
```

## src/lib/pengingatTarget.ts

### diperiksa

Pada `const diperiksa = new Map<string, string>();`

```text
Pemeriksaan terakhir per pengguna. Isinya memuat revisi tiap target, jadi target baru atau yang diubah langsung diperiksa lagi.
```

### pengingatTarget

Pada `export async function pengingatTarget(p: PenggunaSesi, sekarang: Date) {`

```text
Mengikuti pengingat malas lonceng. Satu notifikasi per penerima per hari untuk semua targetnya, tanpa pengiriman keluar.
```

### pengingatTarget > muat

Pada `let muat=kena.length;`

```text
Isi dipotong per target utuh, sisanya disebut jumlahnya.
```

### pengingatTarget > perusahaanId

Pada `const perusahaanId=kena.every(k=>k.perusahaanId===kena[0].perusahaanId)?kena[0].perusahaanId:null;`

```text
Notifikasi hanya dibatasi ke satu perusahaan bila semua targetnya memang dari perusahaan itu.
```

### pengingatTarget

Pada `if(!jumlah)await db.notifikasi.updateMany({where:{penggunaId:p.id,kunci,isi:{not:isi}},data:{judul,isi,tautan,`

```text
Sudah ada notifikasi hari ini dan daftarnya berubah: isinya diperbarui, tidak menambah yang kedua.
```

## src/lib/rekening.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Log dan verifikasi rekening karyawan (temuan tinjau T2 no. 4, keputusan user). Setiap perubahan nomor rekening,
nama bank, atau atas nama dari sumber mana pun (dproabsent, formulir, impor) dicatat dengan 4 digit akhir lama dan
baru, dan menandai karyawan "perlu verifikasi". Selama tanda itu ada, pelunasan honor lewat kas dan gaji bulanan
ditolak. Verifikasi dilakukan SDM yang BUKAN pengubahnya. Nomor lengkap tidak pernah ditulis ke log.
```

### bagianRekeningBerubah

Pada `export function bagianRekeningBerubah(lama: Rekening | null, baru: Rekening): string[] {`

```text
Bagian rekening yang berubah; kolom yang tidak ada di `baru` dianggap tidak disentuh.
```

### catatPerubahanRekening

Pada `export async function catatPerubahanRekening(`

```text
Catat perubahan rekening yang AKAN ditulis (panggil di transaksi yang sama dengan update/create karyawan).
Mengembalikan data tambahan untuk karyawan (tanda perlu verifikasi) atau {} bila tidak ada yang berubah.
Pengisian pertama (lama kosong) juga dicatat dan perlu verifikasi.
```

Pada `if (tidakAdaRekening) return { rekeningPerluVerifikasi: undefined, rekeningDiubahOlehId: arg.pengguna?.id ?? n`

```text
rekening dikosongkan (hanya mungkin dari formulir atau impor) tidak perlu verifikasi: tidak ada tujuan transfer
```

### pastikanRekeningTerverifikasi

Pada `export async function pastikanRekeningTerverifikasi(tx: Klien, karyawanIds: string[], konteks: string) {`

```text
Tolak pembayaran bila ada karyawan yang rekeningnya berubah dan belum diverifikasi.
```

## src/lib/selisihKurs.ts

### Tx

Pada `type Tx = Prisma.TransactionClient;`

```text
Penilaian kembali (revaluasi) piutang & hutang mata uang asing.

Kenapa perlu: faktur mata uang asing dibukukan ke IDR dengan kurs saat dokumen dibuat (snapshot),
jadi saldo Piutang/Hutang Usaha di buku besar masih memakai kurs lama. Pada akhir periode saldo
yang masih terbuka harus dinilai dengan kurs penutup; selisihnya adalah laba/rugi kurs BELUM
TEREALISASI (unrealized), diakui ke akun Selisih Kurs (PemetaanAkun › Selisih Kurs).

Cara hitungnya:
  saldo terbuka (mata uang asing) = saldo terbuka rupiah menurut kurs dokumen / kurs dokumen
  selisih                         = saldo terbuka (asing) × (kurs baru − kurs yang sedang dibawa)
  kurs yang sedang dibawa         = `kursRevaluasi` bila pernah dinilai, kalau belum = `kurs` dokumen

Karena kurs yang sedang dibawa disimpan di dokumen, menjalankan penilaian dua kali pada kurs yang
sama menghasilkan nol (idempoten), dan penilaian periode berikutnya hanya mencatat perubahan sejak
penilaian terakhir. Tidak perlu jurnal pembalik di awal periode.

Tanda:
  piutang naik (rupiah)  → aset naik    → LABA kurs  : Dr Piutang / Cr Selisih Kurs
  piutang turun          → aset turun   → RUGI kurs  : Dr Selisih Kurs / Cr Piutang
  hutang naik (rupiah)   → kewajiban naik → RUGI kurs: Dr Selisih Kurs / Cr Hutang
  hutang turun           → kewajiban turun → LABA kurs: Dr Hutang / Cr Selisih Kurs

Batas yang disengaja: fungsi ini hanya laba/rugi kurs BELUM terealisasi atas piutang & hutang usaha.
Laba/rugi kurs TEREALISASI saat pelunasan belum ditangani; lihat DOKUMENTASI-PERSETUJUAN-KURS-BACKUP.md
bagian "Pertanyaan desain yang masih terbuka".

Per perusahaan (D1 §4.4): setiap faktur dinilai di perusahaannya sendiri, dan jalankanRevaluasi membuat satu jurnal
JU-SK per perusahaan yang punya selisih. Tanpa perusahaanId semua perusahaan dinilai sekaligus.
```

### BarisRevaluasi > perusahaanId

Pada `perusahaanId: string;`

```text
Perusahaan faktur; jurnal selisihnya dicatat di perusahaan ini
```

### BarisRevaluasi > saldoAsli

Pada `saldoAsli: Desimal;`

```text
Saldo terbuka dalam mata uang transaksi
```

### BarisRevaluasi > selisih

Pada `selisih: Desimal;`

```text
Selisih rupiah: positif = nilai rupiah saldo naik
```

### RingkasanRevaluasi > labaRugi

Pada `labaRugi: Desimal;`

```text
Laba (positif) atau rugi (negatif) kurs bersih
```

### kursDibawa

Pada `function kursDibawa(dok: { kurs: Desimal | number | string; kursRevaluasi: Desimal | number | string | null })`

```text
Kurs yang saldo terbuka dokumen sedang dibawa: hasil penilaian terakhir, atau kurs dokumen.
```

### hitungRevaluasi

Pada `export async function hitungRevaluasi(tx: Tx, tanggal: Date, perusahaanId?: string | null): Promise<RingkasanR`

```text
Hitung penilaian kembali per `tanggal` tanpa menulis apa pun (pratinjau).
Hanya faktur DISETUJUI dengan mata uang asing dan saldo terbuka > 0 yang ikut. `perusahaanId` diisi: hanya faktur
perusahaan itu; kosong: semua perusahaan.
```

### hitungRevaluasi > kursBaruPer

Pada `const kursBaruPer = new Map<string, Desimal>();`

```text
kurs penutup per mata uang, dibaca sekali per mata uang
```

### hitungRevaluasi

Pada `return { tanggal, baris, totalPiutang, totalHutang, labaRugi: totalPiutang.minus(totalHutang) };`

```text
piutang naik = laba; hutang naik = rugi
```

### ringkasUntuk

Pada `function ringkasUntuk(tanggal: Date, baris: BarisRevaluasi[]): RingkasanRevaluasi {`

```text
Ringkasan untuk sebagian baris (mis. satu perusahaan).
```

### jalankanRevaluasi

Pada `export async function jalankanRevaluasi(`

```text
Jalankan penilaian kembali: satu jurnal JU-SK bertanggal `tanggal` per perusahaan yang punya selisih, lalu kurs yang
dibawa tiap faktur diperbarui. `perusahaanId` kosong = semua perusahaan. Mengembalikan ringkasan gabungan,
`nomorJurnal` (nomor bila tepat satu jurnal, nomor-nomor digabung ", " bila lebih, null bila tidak ada selisih), dan
rincian jurnal per perusahaan.
```

### jalankanRevaluasi > perusahaan

Pada `const perusahaan = await tx.perusahaan.findMany({`

```text
kelompok per perusahaan, urut seperti daftar perusahaan (utama lebih dulu)
```

### jalankanRevaluasi > laba

Pada `const laba = totalPiutang.minus(totalHutang);`

```text
Selisih kurs bersih dari sisi akun Selisih Kurs: laba dikredit, rugi didebit
```

### jalankanRevaluasi > jurnal

Pada `const jurnal = await catatJurnal(`

```text
keterangan utama sama persis dengan sebelum multi perusahaan; perusahaan lain diberi kodenya
```

### jalankanRevaluasi

Pada `for (const b of ringkasan.baris) {`

```text
Kurs yang dibawa diperbarui hanya untuk faktur yang ikut dinilai (nomor faktur unik global)
```

## src/lib/setoranPph21.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Setoran PPh 21 per masa pajak (keputusan user sesudah tahap 2 no. 4). Jurnal saat disetujui: Dr Hutang PPh 21
(pemetaan hutangPph21, 2-1310) / Cr Kas-Bank. Masa pajak penggajian = Penggajian.bulan (gaji bulanan: periode,
Honor Event: bulan tanggal pengakuan). Penggajian dengan PPh 21 di masa yang sudah punya setoran DISETUJUI dan belum
dibatalkan tidak bisa dibatalkan (src/lib/aksi/hapusDokumen.ts).
```

### pph21TerutangMasa

Pada `export async function pph21TerutangMasa(klien: Klien, perusahaanId: string, masa: string): Promise<Desimal> {`

```text
PPh 21 terutang satu masa: jumlah PPh 21 penggajian DISETUJUI yang belum dibatalkan.
```

### setoranMasa

Pada `export async function setoranMasa(klien: Klien, perusahaanId: string, masa: string, kecualiId?: string): Promi`

```text
Jumlah setoran masa itu yang masih berlaku (draf, menunggu, atau disetujui; tidak ditolak atau dibatalkan).
```

### setoranDisetujui

Pada `export function setoranDisetujui(klien: Klien, perusahaanId: string, masa: string) {`

```text
Setoran DISETUJUI yang masih berlaku untuk masa itu (dipakai penjaga pembatalan penggajian).
```

### postingSetoranPph21

Pada `export async function postingSetoranPph21(tx: Prisma.TransactionClient, id: string) {`

```text
Jurnal setoran saat disetujui (atau langsung bila persetujuan mati).
```

## src/lib/targetKeuangan.ts

### BulanRiwayat

Pada `export type BulanRiwayat = { tahun: number; bulan: number; laba: Desimal; transaksi: number };`

```text
Satu bulan kalender yang sudah selesai. `transaksi` = jumlah baris jurnal laba rugi pada bulan itu.
```

### susunRiwayat

Pada `export function susunRiwayat(baris: BulanRiwayat[], kini: { tahun: number; bulan: number }): BulanRiwayat[] {`

```text
Mengurutkan bulan dari transaksi pertama sampai sebelum bulan berjalan. Bulan kosong di tengah tetap nol,
sedangkan bulan sebelum transaksi pertama tidak ada datanya sehingga tidak ikut.
```

### proyeksiBulanan

Pada `export function proyeksiBulanan(riwayat: BulanRiwayat[], kini: { tahun: number; bulan: number }) {`

```text
Forecast enam bulan mulai bulan berjalan. `riwayat` berasal dari susunRiwayat dan boleh melewati pergantian tahun.
Tanpa tiga bulan bertransaksi, atau bila tiga bulan terakhir kosong semua, tidak ada angka yang dikembalikan.
```

### proyeksiBulanan > setahun

Pada `const setahun = riwayat.length >= 12 ? riwayat.slice(-12) : [];`

```text
Musiman hanya bila dua belas bulan terakhir lengkap sebagai pembanding, dan dibatasi agar tidak meledak.
```

### forecastKas

Pada `export function forecastKas(kasAwal: Desimal, hariMulai: Date, piutang: { jatuhTempo: Date | null; sisa: Desim`

```text
Delapan minggu kas mulai hari ini. Utang lewat tempo dianggap dibayar di minggu pertama; piutang lewat tempo tidak dihitung masuk.
```

### adaAnggaran

Pada `export const adaAnggaran = (r: { anggaran: Desimal }) => r.anggaran.gt(0);`

```text
Tanpa anggaran biaya, margin rencana selalu tampak 100%, jadi labanya tidak dihitung.
```

### potensiProyek

Pada `export function potensiProyek(r: AngkaProyek) {`

```text
Potensi laba dari sisa yang belum ditagih, memakai marginPerkiraan: tiap kategori memakai yang lebih besar antara
anggaran dan biaya tercatat, jadi biaya yang melewati anggaran menurunkan potensi sampai minus. null = anggaran biaya belum diisi, jadi belum bisa dihitung.
```

### ringkasProyek

Pada `export function ringkasProyek(proyek: AngkaProyek[]) {`

```text
Ringkasan sekelompok proyek: yang tanpa anggaran dikeluarkan dari laba dan margin, lalu disebut jumlah dan nilainya.
```

## src/lib/tutupBuku.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Tutup buku tahunan: pendapatan & beban tahun itu dipindahkan ke Laba Ditahan lewat jurnal JU-TUTUP
bertanggal 31 Desember. Tahun yang sudah ditutup terkunci: jurnal baru maupun penghapusan dokumen
bertanggal tahun itu ditolak sampai tahun dibuka kembali.

Multi perusahaan (D1 §4.3, K4): tutup buku berjalan serentak untuk semua perusahaan dengan satu kunci tahun
global (TutupBuku.tahun), tetapi jurnal penutupnya satu per perusahaan yang punya saldo pendapatan atau beban,
dicatat di TutupBukuPerusahaan. Berkas ini bebas sesi; tidak mengimpor perusahaan.ts.
```

### kunciTahunBuku

Pada `export async function kunciTahunBuku(klien: Klien, tahun: number, eksklusif: boolean) {`

```text
Kunci tahun buku (tinjauan P12 R3), kunci advisory PostgreSQL yang lepas sendiri saat transaksi selesai. tutupTahun
dan bukaKembaliTahun memegang kunci eksklusif, sedangkan pencatat dan penghapus jurnal (pastikanTahunTerbuka)
memegang kunci bersama. Akibatnya tutup buku menunggu semua transaksi jurnal tahun itu yang sedang berjalan selesai
sebelum membaca saldo, dan transaksi jurnal yang datang sesudahnya menunggu tutup buku selesai lalu membaca
TutupBuku yang sudah tersimpan. Pencatat jurnal tidak saling menunggu. Kunci bertingkat transaksi aman dipakai
lewat PgBouncer mode transaksi. Di luar transaksi kunci langsung lepas sesudah perintahnya, jadi hanya berarti
menunggu tutup buku yang sedang berjalan selesai; pencatat jurnal wajib memanggilnya di transaksi yang sama.
Pola ini hanya benar di isolasi READ COMMITTED (setiap perintah sesudah kunci memakai snapshot baru), jadi transaksi
tutup buku memakai isolationLevel ReadCommitted secara eksplisit (tinjauan P14 R3).
```

Pada `` await klien.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('tutup-buku'), 0)`; ``

```text
Kunci 0 (tinjauan P14 R2): tutup buku dan buka kembali tahun berbeda juga berjalan bergiliran, karena nomor
JU-TUTUP dan PengaturanPerusahaan.tahunBuku dipakai bersama. Pencatat jurnal tidak pernah meminta kunci 0, dan
bacaTahun hanya menerima 2000 sampai 2100, jadi kunci ini tidak bentrok dengan kunci tahun.
```

### kunciTahunBuku > [coba]

Pada `` const [coba] = await klien.$queryRaw<{ dapat: boolean }[]>`SELECT pg_try_advisory_xact_lock_shared(hashtext('t ``

```text
Jalur biasa: kunci bersama langsung didapat (tidak ada tutup buku yang berjalan atau menunggu), satu perintah saja
```

### kunciTahunBuku

Pada `` await klien.$executeRaw`SET LOCAL lock_timeout = '3s'`; ``

```text
Tutup buku tahun ini sedang berjalan (tinjauan P14 R1): tunggu paling lama 3 detik, di bawah batas transaksi
Prisma 5 detik, supaya koneksi pool tidak tertahan dan pengguna mendapat pesan yang jelas.
```

### sqlState

Pada `function sqlState(e: unknown): string | null {`

```text
SQLSTATE di balik galat Prisma lewat adapter pg (pola yang sama dengan statusFormulir.ts).
```

### pastikanTahunTerbuka

Pada `export async function pastikanTahunTerbuka(klien: Klien, tanggal: Date) {`

```text
Menolak pencatatan/penghapusan jurnal bertanggal di tahun yang sudah ditutup. Di dalam transaksi, kunci bersama
tahun itu dipegang sampai transaksi selesai (lihat kunciTahunBuku), jadi pemeriksaan ini tidak bisa disalip
tutup buku yang sedang berjalan.
```

### pastikanTahunTerbuka > lain

Pada `const lain = tutup.rincianPerusahaan.map((r) => r.jurnal?.nomor).filter((n): n is string => !!n).sort();`

```text
JU-TUTUP utama bila ada (pesan lama); bila utama tidak bersaldo, sebut jurnal penutup perusahaan lain (P17)
```

### ringkasanPenutupan

Pada `export async function ringkasanPenutupan(klien: Klien, tahun: number, perusahaanId?: string | null): Promise<R`

```text
Saldo pendapatan & beban rinci tahun `tahun` (tanpa jurnal penutup), bahan jurnal penutup dan pratinjaunya.
`perusahaanId` diisi: hanya jurnal perusahaan itu. Kosong: semua perusahaan (perilaku lama).
```

### barisJurnalPenutup

Pada `export function barisJurnalPenutup(ringkasan: RingkasanPenutupan, labaDitahanId: string): BarisJurnalPenutup[]`

```text
Baris jurnal penutup satu ringkasan (satu perusahaan): pendapatan dan beban dinolkan, selisihnya (laba atau rugi
bersih) ke Laba Ditahan. Kosong bila tidak ada saldo. Bentuknya sama persis dengan jurnal penutup sebelum ada multi
perusahaan; hasilnya selalu seimbang.
```

### barisJurnalPenutup > baris

Pada `...ringkasan.pendapatan.map((b) => ({ akunId: b.akunId, debit: b.saldo.gt(0) ? b.saldo : NOL, kredit: b.saldo.`

```text
pendapatan bersaldo kredit → didebit agar nol (saldo negatif = akun kontra, dikredit)
```

Pada `...ringkasan.beban.map((b) => ({ akunId: b.akunId, debit: b.saldo.lt(0) ? b.saldo.neg() : NOL, kredit: b.saldo`

```text
beban bersaldo debit → dikredit agar nol
```

### ringkasanPenutupanPerPerusahaan

Pada `export async function ringkasanPenutupanPerPerusahaan(klien: Klien, tahun: number): Promise<PenutupanPerusahaa`

```text
Ringkasan penutupan setiap perusahaan (termasuk yang diarsipkan), urut menurut urutan lalu nama. Dipakai tutupTahun
dan pratinjauTutupBuku supaya pratinjau sama dengan yang dibukukan.
```

Pada `for (const perusahaan of daftar) hasil.push({ perusahaan, ringkasan: await ringkasanPenutupan(klien, tahun, pe`

```text
berurutan antar perusahaan supaya jumlah kueri serentak di satu koneksi transaksi tetap kecil (ringkasanPenutupan
sendiri masih memakai Promise.all untuk dua kuerinya)
```

### punyaSaldoPenutupan

Pada `export function punyaSaldoPenutupan(r: RingkasanPenutupan): boolean {`

```text
Benar bila perusahaan punya saldo pendapatan atau beban di tahun itu, yaitu akan mendapat jurnal penutup.
```

### pratinjauTutupBuku

Pada `export async function pratinjauTutupBuku(klien: Klien, tahun: number): Promise<PenutupanPerusahaan[]> {`

```text
Pratinjau tutup buku serentak (untuk halaman Tutup Buku, P17): satu baris per perusahaan yang punya saldo
pendapatan atau beban di tahun itu. Perusahaan tanpa saldo tidak tampil karena tidak mendapat jurnal penutup.
```

## src/lib/tutupBukuInti.ts

### Klien

Pada `type Klien = PrismaClient | Prisma.TransactionClient;`

```text
Inti tutup buku dan buka kembali tahun buku, tanpa sesi dan tanpa "use server". Dipakai dua jalur:
aksi langsung Pemilik/Superadmin (src/lib/aksi/tutupBuku.ts) dan persetujuan pengajuan dari peran lain
(BERKAS.pengajuanPerubahan di src/lib/persetujuan.ts lewat src/lib/pengajuanPerubahan.ts). Keduanya menjalankan
fungsi yang sama di transaksi masing-masing dengan OPSI_TRANSAKSI_TUTUP_BUKU, jadi hasil jurnal dan kuncinya sama.
```

### BATAS_WAKTU

Pada `const BATAS_WAKTU = 60_000;`

```text
Tutup buku membaca saldo semua perusahaan di satu transaksi; batas bawaan Prisma 5 detik bisa terlewati.
```

### OPSI_TRANSAKSI_TUTUP_BUKU

Pada `export const OPSI_TRANSAKSI_TUTUP_BUKU = { timeout: BATAS_WAKTU, isolationLevel: Prisma.TransactionIsolationLe`

```text
Opsi transaksi tutup buku dan buka kembali. Batas waktu yang sama karena buka kembali bisa menunggu tutup buku yang
sedang berjalan (tinjauan P14 R1). Isolasi READ COMMITTED ditulis eksplisit karena pola "kunci dulu, baru baca" di
kunciTahunBuku salah di REPEATABLE READ (tinjauan P14 R3).
```

### PelakuTutupBuku

Pada `export type PelakuTutupBuku = {`

```text
Pelaku tutup atau buka buku: yang menjalankan dan kolom persetujuan TutupBuku.
```

### PelakuTutupBuku > id

Pada `id: string | null;`

```text
id pengguna tersimpan (null untuk pengguna semu skrip uji)
```

### PelakuTutupBuku > catatanLog

Pada `catatanLog?: string;`

```text
Tambahan keterangan log, mis. "atas pengajuan AJU-2026-0001 dari Admin"
```

### periksaSiapTutup

Pada `export async function periksaSiapTutup(klien: Klien, tahun: number): Promise<{ id: string; kode: string; nama:`

```text
Pemeriksaan sebelum menutup tahun (dipanggil sebelum transaksi dan diulang saat pengajuan disetujui): tahun sudah
berjalan, belum ditutup, dan akun Laba Ditahan sudah dipetakan. Mengembalikan akun Laba Ditahan.
```

### periksaSiapBuka

Pada `export async function periksaSiapBuka(klien: Klien, tahun: number): Promise<void> {`

```text
Pemeriksaan sebelum membuka kembali tahun: tahun itu memang sedang ditutup.
```

### tutupTahunDalamTransaksi

Pada `export async function tutupTahunDalamTransaksi(tx: Tx, tahun: number, labaDitahan: { id: string; kode: string;`

```text
Menutup tahun buku untuk SEMUA perusahaan sekaligus (D1 §4.3, K4): untuk setiap perusahaan yang punya saldo
pendapatan/beban, akun-akun itu dinolkan ke Laba Ditahan lewat satu jurnal JU-TUTUP milik perusahaan itu bertanggal
31 Desember. Satu baris TutupBuku (kunci tahun global, labaBersih = Σ semua perusahaan, jurnalId = JU-TUTUP utama)
dan satu baris TutupBukuPerusahaan per jurnal. Bila satu perusahaan gagal, tidak ada yang ditutup.
Bila tahun yang ditutup adalah tahun buku aktif, tahun buku maju satu tahun. Wajib di transaksi
OPSI_TRANSAKSI_TUTUP_BUKU.
```

Pada `await kunciTahunBuku(tx, tahun, true);`

```text
Kunci eksklusif tahun (tinjauan P12 R3): menunggu transaksi jurnal tahun ini yang sedang berjalan, lalu memeriksa
ulang di dalam transaksi supaya klik ganda berakhir dengan pesan "sudah ditutup", bukan galat unik.
```

Pada `if (baris.length === 0) continue;`

```text
perusahaan tanpa saldo pendapatan/beban: tanpa jurnal penutup
```

Pada `await pastikanAkunMilik(tx, baris.map((b) => b.akunId), p.id);`

```text
jurnal penutup dibuat langsung (bukan catatJurnal), jadi kepemilikan akun diperiksa sendiri (kontrak P11)
```

Pada `` throw utama ? e : new Error(`Tutup buku ${p.kode} ${p.nama}: ${(e as Error).message}`); ``

```text
pesan utama sama dengan sebelumnya; perusahaan lain disebut supaya pemilik tahu buku mana yang bermasalah
```

### tutupTahunDalamTransaksi > gabungan

Pada `const gabungan = await ringkasanPenutupan(tx, tahun);`

```text
Pengaman: setiap jurnal milik tepat satu perusahaan, jadi Σ per perusahaan harus sama dengan gabungan
```

### tutupTahunDalamTransaksi > sekarang

Pada `const sekarang = new Date();`

```text
Langsung DISETUJUI: oleh Pemilik/Superadmin sendiri, atau oleh Pemilik yang menyetujui pengajuan peran lain
```

### tutupTahunDalamTransaksi > pengaturan

Pada `const pengaturan = await tx.pengaturanPerusahaan.findUnique({ where: { id: "default" } });`

```text
Tahun buku aktif ikut maju bila yang ditutup adalah tahun yang sedang dibuka
```

### bukaKembaliTahunDalamTransaksi

Pada `export async function bukaKembaliTahunDalamTransaksi(tx: Tx, tahun: number, pelaku: PelakuTutupBuku): Promise<`

```text
Membuka kembali tahun yang sudah ditutup: semua jurnal penutup tahun itu (satu per perusahaan) dihapus, transaksi
tahun itu bisa dicatat lagi. Tutup buku lama tanpa baris rincian tetap terbuka lewat TutupBuku.jurnalId. Wajib di
transaksi OPSI_TRANSAKSI_TUTUP_BUKU.
```

Pada `await kunciTahunBuku(tx, tahun, true);`

```text
Kunci yang sama dengan tutup; dibaca ulang di dalam transaksi supaya klik ganda memberi pesan yang sama
```

Pada `await tx.tutupBuku.delete({ where: { id: tutup.id } });`

```text
TutupBuku dihapus lebih dulu: baris rincian ikut terhapus (onDelete Cascade) sehingga jurnalnya bebas dihapus
```

## src/lib/uang.ts

### Desimal

Pada `export type Desimal = Prisma.Decimal;`

```text
Semua perhitungan uang & kuantitas di server memakai Prisma.Decimal (decimal.js),
bukan float JS, 0.1 + 0.2 harus persis 0.3, dan total faktur harus sama persis
dengan jumlah barisnya. Kolom DB sudah Decimal(18,2); helper ini menjaga sisi aplikasinya.
```

### uang

Pada `export function uang(v: NilaiDesimal): Desimal {`

```text
Bulatkan ke 2 desimal (half-up), dipakai untuk semua nilai uang & jumlah yang disimpan.
```

### bacaUang

Pada `export function bacaUang(raw: FormDataEntryValue | null, label: string, opts: { allowZero?: boolean } = {}): D`

```text
Baca nominal dari FormData; wajib ada, angka valid, dan (default) > 0.
```

### format

Pada `export function format(v: NilaiDesimal): string {`

```text
Format untuk pesan error/log: 1234567.5 -> "1.234.567,5"
```

### terkecil

Pada `export function terkecil(a: Desimal, b: Desimal): Desimal {`

```text
Nilai terkecil / terbesar dari dua Decimal (Prisma.Decimal tidak menyediakan min/max statis pada alias D).
```
