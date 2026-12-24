# Catatan kode: hak akses

## src/app/(aplikasi)/kas-bank/masuk/page.tsx

### HalamanKasMasuk > lingkup

Pada `const lingkup = await lingkupPerusahaan();`

```text
Lingkup perusahaan (D1 §7.4, §8.4): satu perusahaan = jurnal miliknya, akun milik perusahaan itu atau bersama, dan
proyeknya; gabungan = kueri lama ditambah kolom Perusahaan, pilihan berpemilik diberi akhiran kode perusahaan.
```

### HalamanKasMasuk > pf

Pada `const pf = perusahaanFormulir(lingkup);`

```text
pilihan formulir: lingkup perusahaan arsip diperlakukan seperti gabungan (tinjauan P17 butir 4); daftar tetap memakai p
```

### HalamanKasMasuk

Pada `{pf === PERUSAHAAN_UTAMA ? (`

```text
utama: hanya isian tersembunyi supaya formulir peran lama tetap sama (penyimpangan P17); lingkup lain dan
gabungan: KolomPerusahaan (pilihan wajib di gabungan, supaya Pemilik bisa mencatat lagi)
```

## src/app/(aplikasi)/pengaturan/hak-akses/page.tsx

### HalamanHakAkses

Pada `<input type="hidden" name="peranDirender" value={p} />`

```text
Penanda: peran ini dirender lengkap, jadi kotak yang tidak dicentang berarti dicabut.
```

## src/app/(aplikasi)/pengaturan/pengguna/[id]/page.tsx

### HalamanUbahPengguna

Pada `if (!pengguna || !(await penggunaTercakup(saya, pengguna.id))) notFound();`

```text
pengguna yang aksesnya lebih luas dari pengelola ini diperlakukan seperti tidak ada (temuan tinjau T1 no. 1)
```

### HalamanUbahPengguna > semuaPerusahaan

Pada `const semuaPerusahaan = aksesSaya ? daftarSemua.filter((p) => aksesSaya.includes(p.id)) : daftarSemua;`

```text
pengelola hanya bisa memberi perusahaan yang ia akses sendiri
```

### HalamanUbahPengguna > peranTersedia

Pada `const peranTersedia = DAFTAR_PERAN.filter((p) => p === pengguna.peran || (!peranUsang(p) && (!peranTertinggi(p`

```text
peran usang (Kasir) hanya tampil untuk pengguna yang memang masih berperan itu
```

## src/app/(aplikasi)/pengaturan/pengguna/page.tsx

### HalamanPengguna > peranBolehDibuat

Pada `const peranBolehDibuat = DAFTAR_PERAN.filter((p) => !peranUsang(p) && (!peranTertinggi(p) || peranTertinggi(sa`

```text
peran usang (Kasir) tidak ditawarkan; dokumen penjualan dan nego harga cukup Admin
```

### HalamanPengguna > tercakup

Pada `const tercakup = new Set((await Promise.all(semuaPengguna.map(async (p) => ((await penggunaTercakup(saya, p.id`

```text
pengguna yang aksesnya lebih luas dari pengelola ini (dan permintaan atur ulangnya) tidak ditampilkan (temuan tinjau T1 no. 1)
```

## src/app/(aplikasi)/profil/page.tsx

### HalamanProfil

Pada `` <img src={`/api/foto/${foto.id}`} alt="" className="w-14 h-14 rounded-full object-cover border" /> ``

```text
eslint-disable-next-line @next/next/no-img-element -- foto privat dari API berhak akses, bukan aset statis
```

## src/lib/aksi/hakAkses.ts

### simpanHakAkses

Pada `export async function simpanHakAkses(dataFormulir: FormData) {`

```text
Menyimpan matriks hak dari formulir: setiap kotak bernama `<PERAN>|<hak>` yang tercentang = boleh.
Hanya selisih terhadap bawaan yang disimpan sebagai penyesuaian; yang sama dengan bawaan dihapus.
Yang diproses hanya peran yang dirender di formulir (penanda `peranDirender` atau minimal satu kotak
tercentang) dan hanya kotak yang memang dirender halaman (kotakMatriks), jadi kotak yang tidak tampil
tidak pernah dianggap dicabut. Superadmin/Pemilik tidak bisa diubah; hak di HAK_TERTINGGI_SAJA
(hak-akses.kelola, SDM, berkas.akses-penuh) tidak bisa diberikan ke peran lain, walau kotaknya tercentang.
```

### simpanHakAkses > ada

Pada `const ada = new Map((await tx.hakAksesPeran.findMany({ where: { peran: { in: [...peranDiproses] } } })).map((r`

```text
satu kueri di awal, pengganti findUnique per pasangan (delapan peran × 163 kotak)
```

### simpanHakAkses > boleh

Pada `const boleh = tercentang.has(kunci) && hakBolehUntukPeran(peran, hak);`

```text
harga.nego hanya untuk ADMIN: centang di peran lain diabaikan dan penyesuaian lamanya dihapus
```

### simpanHakAkses

Pada `, { timeout: 30_000 });`

```text
satu tulis per kotak yang berubah (paling banyak delapan peran × semua kotak); batas bawaan Prisma 5 detik bisa
terlewati lewat koneksi lambat, dan seluruh simpanan batal
```

### pulihkanHakBawaan

Pada `export async function pulihkanHakBawaan() {`

```text
Menghapus semua penyesuaian: setiap peran kembali ke bawaan.
```

## src/lib/aksi/otentikasi.ts

### tujuanAman

Pada `function tujuanAman(nilai: string): string {`

```text
Hanya izinkan tujuan di dalam situs ini (cegah open redirect).
```

### masuk > ip

Pada `const ip = await bacaIpKlien();`

```text
Batasi laju: tolak lebih awal bila akun/IP terkunci karena terlalu banyak percobaan gagal (anti brute-force).
```

### masuk > cocok

Pada `const cocok = pengguna`

```text
Tetap hitung hash walau akun tidak ada, supaya lama respons tidak membocorkan keberadaan akun
```

### masuk

Pada `await catatMasuk(db, pengguna);`

```text
Catatan masuk modul auth (D7 §3.7.3); galatnya ditangkap catatMasuk sehingga tidak menggagalkan masuk
```

### samaAman

Pada `function samaAman(a: string, b: string): boolean {`

```text
Dipakai sekali saat basis data belum punya pengguna sama sekali (pemasangan awal).
```

Pada `function samaAman(a: string, b: string): boolean {`

```text
Bandingkan dua string dengan waktu tetap (cegah timing attack pada kunci pemasangan).
```

### buatPemilikPertama

Pada `if (process.env.NODE_ENV === "production") {`

```text
Cegah perebutan akun: di produksi, membuat Pemilik pertama wajib memakai KUNCI_PEMASANGAN dari server.
Basis data kosong yang terekspos internet tidak bisa direbut anonim. Setel env di server, buat akun, lalu hapus env-nya.
```

### buatPemilikPertama > kunciServer

Pada `const kunciServer = (process.env.KUNCI_PEMASANGAN ?? "").trim();`

```text
trim kedua sisi: spasi/baris-baru tak sengaja (di env server maupun tempelan pengguna) tidak boleh menggagalkan kunci
```

### gantiKataSandi

Pada `await hapusSemuaSesiPengguna(saya.id);`

```text
Keluarkan semua perangkat lain, lalu buat sesi baru untuk perangkat ini
```

### ubahFotoProfil

Pada `export async function ubahFotoProfil(dataFormulir: FormData) {`

```text
Foto profil: satu-satunya bidang profil yang boleh diubah SENDIRI oleh peran apa pun (termasuk
Kru/Guest). Nama, email, nomor WhatsApp, dan peran cuma bisa diubah Superadmin/Pemilik lewat
Pengaturan › Pengguna (src/lib/aksi/pengguna.ts) - lihat batasan di src/app/(aplikasi)/profil/page.tsx.
```

### mintaAturUlang

Pada `export async function mintaAturUlang(dataFormulir: FormData) {`

```text
---------- Lupa kata sandi (tanpa email: ditangani Superadmin/Pemilik/Admin lewat tautan sekali pakai) ----------
```

Pada `export async function mintaAturUlang(dataFormulir: FormData) {`

```text
Pengguna yang lupa kata sandi mengirim permintaan dari halaman masuk. Pesan yang tampil selalu sama
(tidak membocorkan apakah nama pengguna ada). Permintaan yang masih terbuka tidak digandakan.
Permintaan baru memberi tahu pemegang pengguna.kelola lewat lonceng (lihat beritahuPermintaanAturUlang).
```

### beritahuPermintaanAturUlang

Pada `async function beritahuPermintaanAturUlang(permintaanId: string, peminta: { id: string; nama: string; namaPeng`

```text
Notifikasi lonceng untuk semua pengguna aktif pemegang pengguna.kelola (selain peminta). Dijalankan sesudah
permintaan tersimpan dan di luar transaksinya: bila gagal, permintaan tetap ada dan galatnya hanya dicatat
di log server, sehingga respons ke peminta tidak berubah.
```

### periksaTautanAturUlang

Pada `export async function periksaTautanAturUlang(token: string) {`

```text
Membaca tautan: sah bila status TAUTAN dan belum kedaluwarsa.
```

### pakaiTautanAturUlang

Pada `export async function pakaiTautanAturUlang(token: string, dataFormulir: FormData) {`

```text
Pengguna memakai tautan: kata sandi baru disimpan, semua sesi lama dicabut, langsung masuk.
```

Pada `await catatMasuk(db, p.pengguna);`

```text
sesi dari tautan atur ulang juga masuk sungguhan, jadi ikut dicatat sebagai MASUK modul auth
```

## src/lib/aksi/pengguna.ts

### bacaPeran

Pada `function bacaPeran(dataFormulir: FormData, peranLama?: PeranPengguna): PeranPengguna {`

```text
`peranLama` = peran pengguna yang diubah; peran usang (Kasir) hanya boleh dipertahankan, tidak diberikan baru.
```

### bacaPeranTambahan

Pada `function bacaPeranTambahan(dataFormulir: FormData, peranUtama: PeranPengguna): PeranPengguna[] | undefined {`

```text
Peran tambahan dari formulir. undefined berarti formulir tidak mengirim isian peran tambahan (penanda
peranTambahanDikirim=1 tidak ada), jadi kolomnya tidak diubah. Nilai yang sama dengan peran utama dan
duplikat dibuang; hasilnya diurutkan supaya perbandingan perubahan stabil.
```

### ambilSasaran

Pada `async function ambilSasaran(pelaku: PenggunaSesi, id: string) {`

```text
Aturan siapa boleh menyentuh akun siapa: akun Superadmin/Pemilik hanya oleh Superadmin/Pemilik.
```

### buatPengguna > nomorTelepon

Pada `const nomorTelepon = bacaNomorTelepon(bacaTeks(dataFormulir, "nomorTelepon"), peran !== "GUEST");`

```text
Wajib untuk semua peran KECUALI Guest (tamu/pihak luar, tidak selalu punya WhatsApp terdaftar).
```

### buatPengguna > aksesPelaku

Pada `const aksesPelaku = await idPerusahaanTerakses(pelaku);`

```text
Pengguna baru tanpa baris akses = semua perusahaan; pelaku berakses terbatas hanya boleh membuat pengguna dengan
akses seluas aksesnya sendiri (temuan tinjau T1 no. 1)
```

### ubahPengguna

Pada `if (!aktif || peran !== sasaran.peran || tambahanBerubah) await hapusSemuaSesiPengguna(id);`

```text
paksa masuk ulang dengan hak baru
```

### aturUlangKataSandi

Pada `await db.permintaanAturUlang.updateMany({ where: { penggunaId: id, status: { in: ["MENUNGGU", "TAUTAN"] } }, d`

```text
permintaan "lupa kata sandi" yang masih terbuka otomatis selesai
```

### hapusPengguna

Pada `db.pengguna.delete({ where: { id } }),`

```text
sesi ikut terhapus (onDelete: Cascade)
```

### buatPenggunaFormulir

Pada `export async function buatPenggunaFormulir(_sebelumnya: StatusFormulir, dataFormulir: FormData) {`

```text
---------- Varian untuk <FormulirAksi> ----------
```

### hapusPenggunaFormulir

Pada `export async function hapusPenggunaFormulir(id: string) {`

```text
Dipakai lewat .bind(null, id); argumen (prevState, dataFormulir) dari useActionState sengaja diabaikan
```

### UMUR_TAUTAN_MS

Pada `const UMUR_TAUTAN_MS = 24 * 60 * 60 * 1000;`

```text
---------- Permintaan atur ulang kata sandi (lupa kata sandi) ----------
```

### buatTautanAturUlang

Pada `export async function buatTautanAturUlang(id: string) {`

```text
Membuat tautan sekali pakai (berlaku 24 jam) untuk diberikan langsung ke pengguna (WhatsApp/telepon/lisan).
```

### tolakPermintaanAturUlang

Pada `export async function tolakPermintaanAturUlang(id: string) {`

```text
Menolak/menutup permintaan tanpa mengubah kata sandi.
```

### aturAksesPerusahaan

Pada `export async function aturAksesPerusahaan(id: string, dataFormulir: FormData) {`

```text
Akses perusahaan pengguna (AksesPerusahaan, brief integrasi 7.3). Minimal satu perusahaan; pengguna yang dicentang
semua perusahaan boleh memakai lingkup "Semua perusahaan" (bila perannya juga punya hak itu). Akses akun sendiri tidak
bisa diubah, sama dengan peran, supaya admin tidak mengunci dirinya sendiri.
```

### aturAksesPerusahaan > aksesPelaku

Pada `const aksesPelaku = await idPerusahaanTerakses(pelaku);`

```text
Pelaku hanya boleh memberi akses ke perusahaan yang ia akses sendiri (temuan tinjau T1 no. 1); sasaran yang aksesnya
lebih luas dari pelaku sudah ditolak ambilSasaran
```

## src/lib/hakAkses.ts

### NAMA_COOKIE_SESI

Pada `export const NAMA_COOKIE_SESI = "sesi_ac";`

```text
Hak akses per dokumen & per peran, file ini aman diimpor dari komponen klien (tidak menyentuh basis data).
Setiap jenis dokumen punya hak `lihat` / `buat` / `ubah` / `setujui` / `hapus` (tidak semua dokumen punya
kelimanya); hak lain (data induk, laporan, pengaturan) per modul. `setujui` adalah hak pemeriksa pada alur maker-checker: yang membuat dokumen
tidak pernah boleh menyetujuinya sendiri (dijaga di src/lib/persetujuan.ts), jadi Kasir & Gudang
bawaannya hanya punya `buat`, sedangkan Admin/Pemilik/Superadmin punya `setujui`.
Bawaan per peran ada di HAK_BAWAAN dan ditulis eksplisit: kunci baru hanya dimiliki peran yang
mencantumkannya (untuk Admin lewat HAK_ADMIN_BARU). Superadmin/Pemilik selalu penuh, peran lain bisa diubah di
Pengaturan › Hak Akses (tabel HakAksesPeran), hasil akhirnya dihitung `hitungHak` saat sesi dibaca.
Pemeriksaan sesungguhnya dilakukan di server: `wajibHak` (halaman) dan `wajibHakAksi` (aksi server).
```

Pada `export const NAMA_COOKIE_SESI = "sesi_ac";`

```text
Nama cookie sesi, didefinisikan di sini agar proxy.ts bisa memakainya tanpa menyeret modul basis data.
```

### JALUR_PUBLIK

Pada `export const JALUR_PUBLIK: readonly string[] = ["/masuk", "/lupa-kata-sandi", "/atur-ulang", "/api/sehat", "/b`

```text
Jalur yang terbuka tanpa cookie sesi (dipakai proxy.ts). "/b" = tautan bagi berkas publik; pencocokan hanya
jalur itu sendiri atau berawalan "/b/", jadi /buku-besar dan /berkas tetap tertutup. "/api/integrasi/v1" = API
internal dproabsent; rutenya memeriksa sendiri tanda tangan HMAC dan menolak permintaan lewat Traefik
(src/lib/integrasi/masuk.ts).
```

### DOKUMEN_HAK

Pada `{ kode: "antar-perusahaan", label: "Transaksi Antar Perusahaan", modul: "buku-besar", aksi: ["lihat", "buat", `

```text
---- sesudah peleburan HKA (urutan tetap, lihat desain HAK.md §1.2) ----
```

Pada `{ kode: "perubahan-owner", label: "Pengajuan ke Pemilik (Harga Minimum, tutup dan buka tahun buku, Katalog Bia`

```text
Perubahan sensitif yang wajib disetujui Pemilik bila dilakukan peran lain (src/lib/pengajuanPerubahan.ts).
setujui hanya untuk Superadmin/Pemilik (HAK_TERTINGGI_SAJA); lihat = melihat daftar pengajuan di halaman Persetujuan.
```

### HAK_LAIN

Pada `"sdm.lihat",`

```text
Data induk Karyawan & Departemen (termasuk gaji pokok/tunjangan) — terpisah dari data-induk, bukan untuk Kasir/Gudang
```

Pada `"stok-induk.lihat",`

```text
Data induk Barang & Jasa, Kategori Barang, Gudang (lokasi) — dipisah dari data-induk komersial supaya Gudang bisa kelola ini tanpa Pelanggan/Pemasok/Proyek/Bagan Akun
```

Pada `"persediaan.lihat",`

```text
Stok per gudang
```

Pada `"buku-besar.lihat",`

```text
Buku besar mutasi, neraca saldo, laba rugi, neraca, arus kas, pajak, status tutup buku
```

Pada `"buku-besar.tulis",`

```text
Mengubah bagan akun
```

Pada `"pengaturan.tulis",`

```text
Perusahaan & pajak, pemetaan akun, bagan akun standar
```

Pada `"rekonsiliasi.lihat",`

```text
Rekonsiliasi event (LPJ) & kas/bank
```

Pada `"rekonsiliasi.tulis",`

```text
Impor mutasi rekening & pencocokan
```

Pada `"harga.nego",`

```text
Mengubah harga jual di penawaran/pesanan (nego dengan klien)
```

Pada `"pemetaan.tulis",`

```text
Pemetaan akun (standar & tambahan)
```

Pada `"hak-akses.kelola",`

```text
hanya Superadmin/Pemilik
```

Pada `"perusahaan-gabungan.lihat",`

```text
---- sesudah peleburan HKA (urutan tetap, lihat desain HAK.md §1.4) ----
```

Pada `"perusahaan-gabungan.lihat",`

```text
Pilihan "Semua perusahaan" di pemilih lingkup: daftar dan laporan gabungan (D1)
```

Pada `"tanda-tangan-cetak.buat",`

```text
Membubuhkan gambar tanda tangan & stempel di PDF dokumen yang bukan draf (D3)
```

Pada `"pengaturan-crm.ubah",`

```text
Tahap pipeline & sumber lead per perusahaan (D4)
```

Pada `"proyek.lihat",`

```text
Daftar proyek & hitungan pekerjaan per modul, tanpa angka keuangan (D5)
```

Pada `"kategori-anggaran.ubah",`

```text
Kategori anggaran proyek & pemetaan akun beban (D5)
```

Pada `"berkas.bagikan",`

```text
Tautan bagi publik bertoken (D7)
```

Pada `"berkas.akses-penuh",`

```text
Semua folder & proyek terbatas, atur pembatasan, hapus permanen; HAK_TERTINGGI_SAJA (D7)
```

Pada `"beranda-keuangan.lihat",`

```text
Tab Keuangan di beranda (D7)
```

Pada `"katalog.kelola",`

```text
Katalog harga untuk proposal: kategori, item, paket, dan harga (fitur katalog harga)
```

Pada `"katalog-biaya.kelola",`

```text
Katalog Biaya (item biaya baku untuk anggaran proyek dan kas keluar): tambah item dan ajukan harga ke Pemilik.
Pemilik/Superadmin mengubah langsung karena perannya, bukan karena hak ini (src/lib/katalogBiaya.ts).
```

Pada `"grade-event.kelola",`

```text
Grade event: margin per grade A sampai D, grade proyek, dan panel harga jual usulan (src/lib/gradeEvent.ts).
HAK_TERTINGGI_SAJA: peran lain tidak melihat grade maupun persentasenya.
```

Pada `"acuan-event.kelola",`

```text
Acuan RAB per jenis event: menyusun rancangan (kebutuhan, jumlah, vendor, timeline, harga jual). NET, grade, dan margin di
halaman yang sama tetap menuntut grade-event.kelola (src/lib/acuanEvent.ts).
```

Pada `"pemasok.hapus",`

```text
Hapus pemasok beserta barang tercatatnya; HAK_TERTINGGI_SAJA. Tambah dan ubah tetap memakai data-induk.tulis.
```

### hakDataInduk

Pada `export function hakDataInduk(slug: string): { lihat: Hak; tulis: Hak } {`

```text
Satu sumber kebenaran untuk hak lihat/ubah tiap slug entitas di /data-induk/[entitas]:
Bagan Akun ikut buku besar, Karyawan/Departemen ikut SDM (data gaji), Barang/Kelompok
Barang/Gudang ikut stok induk (supaya Gudang bisa kelola tanpa data induk komersial),
entitas lain (Pelanggan, Pemasok, Proyek) pakai data induk komersial biasa.
```

### HAK_TERTINGGI_SAJA

Pada `export const HAK_TERTINGGI_SAJA: readonly Hak[] = [`

```text
Hak yang cuma boleh dipegang Superadmin/Pemilik: tidak masuk bawaan Admin, dan TIDAK BISA
diberikan ke Admin/Kasir/Gudang lewat Pengaturan › Hak Akses sekalipun dicentang (lihat
simpanHakAkses di src/lib/aksi/hakAkses.ts dan kotak yang dinonaktifkan di halamannya).
SDM (Karyawan, Departemen, Penggajian) memuat data gaji, sengaja dikunci seketat hak-akses.kelola.
```

Pada `"perubahan-owner.setujui",`

```text
Harga Minimum dan tutup/buka tahun buku oleh peran lain hanya berlaku sesudah disetujui Pemilik (keputusan pemilik)
```

Pada `"grade-event.kelola",`

```text
Margin yang dicari per grade event hanya untuk Superadmin dan Pemilik (permintaan Andrew 14 Des 2026)
```

Pada `"pemasok.hapus",`

```text
Menghapus pemasok hanya untuk Superadmin dan Pemilik (permintaan Andrew 23 Des 2026)
```

### EMPAT_AKSI

Pada `const EMPAT_AKSI = ["lihat", "buat", "setujui", "hapus"] as const;`

```text
Potret kunci sebelum peleburan HKA (salinan persis DOKUMEN_HAK dan HAK_LAIN lama). Dibekukan: jangan diubah.
Hanya dipakai untuk menurunkan bagian lama bawaan ADMIN, supaya kunci yang lahir sesudahnya (termasuk aksi
baru pada dokumen lama, mis. penawaran.ubah) masuk ADMIN hanya bila dicantumkan di HAK_ADMIN_BARU.
```

### kunciSebelumPeleburan

Pada `export function kunciSebelumPeleburan(h: string): boolean {`

```text
Benar bila kunci sudah ada sebelum peleburan HKA (117 kunci).
```

### PENGECUALIAN_ADMIN_LAMA

Pada `const PENGECUALIAN_ADMIN_LAMA: readonly Hak[] = ["pengaturan.tulis", "pengguna.kelola", "buku-besar.tulis", ..`

```text
Daftar hitam ADMIN lama ditambah seluruh HAK_TERTINGGI_SAJA, supaya ADMIN tidak pernah memegang kunci tertinggi.
```

### HAK_ADMIN_BARU

Pada `export const HAK_ADMIN_BARU: readonly Hak[] = [`

```text
Kunci sesudah peleburan yang masuk bawaan ADMIN. Kunci baru yang tidak dicantumkan di sini tidak dimiliki ADMIN.
```

Pada `"perusahaan-gabungan.lihat",`

```text
D1 multi perusahaan
```

Pada `...hakDok("penawaran", "ubah"), ...hakDok("pesanan", "ubah"), ...hakDok("uang-muka", "ubah"), ...hakDok("faktu`

```text
D2 dokumen penjualan
```

Pada `"tanda-tangan-cetak.buat",`

```text
D3 cetak
```

Pada `...hakDok("lead", "lihat", "buat", "ubah", "hapus"),`

```text
D4 CRM (tanpa pengaturan-crm.ubah)
```

Pada `"proyek.lihat", "kategori-anggaran.ubah",`

```text
D5 keuangan proyek (tanpa ketentuan mitra, tanpa setujui/hapus pembayaran mitra)
```

Pada `...hakDok("konten", "lihat"), ...hakDok("tugas-desain", "lihat", "buat", "ubah"), ...hakDok("kampanye", "lihat`

```text
D6 pemasaran
```

Pada `...hakDok("berkas", "lihat", "buat", "ubah"), "berkas.bagikan", "beranda-keuangan.lihat",`

```text
D7 platform (tanpa berkas.hapus dan berkas.akses-penuh)
```

Pada `"katalog.kelola",`

```text
katalog harga (penyusun proposal cukup memilih item, tanpa hak ini)
```

Pada `...hakDok("perubahan-owner", "lihat"),`

```text
melihat pengajuan Harga Minimum dan tutup/buka tahun buku yang menunggu Pemilik (tanpa menyetujui)
```

Pada `"katalog-biaya.kelola",`

```text
Katalog Biaya: item baru menunggu verifikasi, harga lewat pengajuan ke Pemilik
```

Pada `"acuan-event.kelola",`

```text
rancangan RAB dari acuan event, tanpa NET dan margin
```

### HAK_BAWAAN

Pada `export const HAK_BAWAAN: Record<PeranPengguna, readonly Hak[]> = {`

```text
Bawaan hak per peran. Superadmin (admin IT) & Pemilik selalu penuh dan tidak bisa dikurangi.
Admin = pengelola dokumen & laporan; batasnya diatur Pemilik di Pengaturan › Hak Akses, tanpa
pengaturan perusahaan, pengguna, hak akses, dan SDM (lihat HAK_TERTINGGI_SAJA). Kasir/Gudang
hanya dokumen operasionalnya, tanpa laporan keuangan.
```

### HAK_BAWAAN > ADMIN

Pada `ADMIN: [...SEMUA_HAK.filter((h) => kunciSebelumPeleburan(h) && !PENGECUALIAN_ADMIN_LAMA.includes(h)), ...HAK_A`

```text
Bagian lama = rumus daftar hitam lama atas kunci sebelum peleburan (107 kunci, tidak berubah);
kunci sesudahnya hanya yang dicantumkan di HAK_ADMIN_BARU.
```

### HAK_BAWAAN > KASIR

Pada `"beranda-keuangan.lihat",`

```text
harga.nego dicabut (keputusan user 2 Des 2026: nego harga cukup Admin)
---- sesudah peleburan HKA (HAK.md §2.1) ----
```

### HAK_BAWAAN > GUDANG

Pada `GUDANG: [`

```text
Gudang murni input/output stok: cuma 4 dokumen yang benar-benar menggerakkan stok fisik,
lihat maupun buat. TIDAK melihat dokumen penjualan/pembelian lain (Faktur, Penawaran,
Pesanan, Retur, Pembayaran, dst.) sama sekali, walau itu di modul yang sama.
```

Pada `...hakDok("peminjaman", "lihat", "buat", "setujui"),`

```text
Peminjaman barang: Gudang yang menyetujui pengajuan Kru (stok baru dikurangi/ditambah balik
saat itu) dan mengonfirmasi barang kembali, jadi juga punya "setujui" di sini.
```

Pada `...hakDok("kerusakan", "lihat", "buat", "setujui"),`

```text
Laporan Kerusakan Barang: pola sama seperti peminjaman (Kru/Gudang lapor, Gudang menyetujui).
```

Pada `"stok-induk.lihat",`

```text
Data induk yang boleh Gudang kelola sendiri (Barang & Jasa, Kategori Barang, Gudang/lokasi),
TERPISAH dari data induk komersial (Pelanggan, Pemasok, Bagan Akun, Proyek) yang tetap
urusan Admin. Lihat & ubah, bukan cuma lihat, karena Gudang perlu menambah barang baru sendiri.
```

Pada `"persediaan.lihat",`

```text
Stok per Gudang
```

Pada `"perusahaan-gabungan.lihat",`

```text
---- sesudah peleburan HKA ----
```

Pada `"perusahaan-gabungan.lihat",`

```text
gudang fisik dipakai bersama beberapa perusahaan (D1)
```

### HAK_BAWAAN > KRU

Pada `KRU: [...hakDok("peminjaman", "lihat", "buat")],`

```text
Kru lapangan: SATU-SATUNYA hak yang dimiliki adalah Peminjaman Barang (ajukan pinjam & ajukan
kembali), tanpa "setujui" (pemisahan tugas: yang ajukan bukan yang setujui) dan tanpa "hapus".
Laporan Kerusakan Barang BUKAN hak Kru - itu murni pemeriksaan fisik Gudang sendiri saat cek stok
(lihat src/app/(aplikasi)/data-induk/[entitas]/[id]/page.tsx). Tanpa persediaan.lihat/stok-induk.lihat
pun, jadi modul lain otomatis tidak tampil di menu (lihat modulTerlihat) - ini yang membuat Kru
cuma bisa mengakses halaman Peminjaman Barang.
```

### HAK_BAWAAN > GUEST

Pada `GUEST: [...hakDok("peminjaman", "lihat", "buat")],`

```text
Tamu/pihak luar: persis sama seperti Kru. Dipisah jadi peran sendiri (bukan disamakan dengan Kru)
supaya kewajiban nomor WhatsApp saat pendaftaran bisa beda (Guest dikecualikan, lihat
src/lib/aksi/pengguna.ts) dan supaya kedua populasi ini bisa dibedakan di daftar pengguna & log.
```

### HAK_BAWAAN > SOSMED

Pada `SOSMED: [`

```text
Peran pemasaran (sesudah peleburan HKA). Tidak memegang satu pun kunci lama: tanpa dokumen keuangan,
laporan, data induk, dan pengaturan. Daftar literal, tidak diturunkan dari rumus.
```

### PERAN_USANG

Pada `export const PERAN_USANG: readonly PeranPengguna[] = ["KASIR"];`

```text
Peran lama yang tidak ditawarkan lagi saat membuat atau mengubah pengguna (keputusan user 2 Des 2026: "untuk itu
cukup admin saja"). Enum, hak bawaan, dan pengguna lama berperan ini tetap ada; pengguna itu boleh tetap berperan
sama, tetapi pengguna lain tidak bisa diberi peran ini.
```

### HAK_ADMIN_SAJA

Pada `export const HAK_ADMIN_SAJA: readonly Hak[] = ["harga.nego"];`

```text
Hak yang hanya boleh dipegang ADMIN (Superadmin dan Pemilik selalu penuh); penyesuaian untuk peran lain diabaikan.
Begitu juga HAK_TERTINGGI_SAJA: baris izin di HakAksesPeran untuk hak itu tidak berlaku bagi peran mana pun.
```

### PERAN_TERTINGGI

Pada `export const PERAN_TERTINGGI: readonly PeranPengguna[] = ["SUPERADMIN", "PEMILIK"];`

```text
Tingkat tertinggi: Superadmin dan Pemilik setara, hanya mereka yang boleh menyentuh akun setingkat ini & hak akses.
```

### PERAN_DAPAT_DIATUR

Pada `export const PERAN_DAPAT_DIATUR: readonly PeranPengguna[] = ["ADMIN", "KASIR", "GUDANG", "KRU", "GUEST", "SOSM`

```text
Peran yang hak aksesnya bisa diubah dari Pengaturan › Hak Akses.
```

### hitungHak

Pada `export function hitungHak(peran: PeranPengguna, penyesuaian: readonly PenyesuaianHak[] = []): Hak[] {`

```text
Hak efektif sebuah peran = bawaan ± penyesuaian dari Pengaturan › Hak Akses (tingkat tertinggi selalu penuh).
```

### PERAN_TAMBAHAN_BOLEH

Pada `export const PERAN_TAMBAHAN_BOLEH: readonly PeranPengguna[] = ["SOSMED", "IKLAN", "DESAINER"];`

```text
Peran yang boleh menjadi peran tambahan seorang pengguna (gabungan hak, lihat hitungHakPengguna).
```

### peranTambahanSah

Pada `function peranTambahanSah(peran: PeranPengguna, peranTambahan: readonly PeranPengguna[] = []): PeranPengguna[]`

```text
Peran tambahan yang sah: hanya PERAN_TAMBAHAN_BOLEH, tanpa duplikat, tanpa peran utama.
```

### HAK_PERAN_UTAMA_SAJA

Pada `const HAK_PERAN_UTAMA_SAJA: readonly Hak[] = ["perusahaan-gabungan.lihat"];`

```text
Hak yang hanya boleh berasal dari peran utama, supaya peran tambahan tidak mengubah lingkup perusahaan peran lama.
```

### hitungHakPengguna

Pada `export function hitungHakPengguna(peran: PeranPengguna, peranTambahan: readonly PeranPengguna[], penyesuaian: `

```text
Hak efektif pengguna = gabungan hak peran utama dan tiap peran tambahan yang sah, masing-masing dengan
penyesuaian perannya sendiri. Tanpa peran tambahan hasilnya persis hitungHak(peran, penyesuaian peran itu).
Kunci di HAK_PERAN_UTAMA_SAJA tidak diambil dari peran tambahan: KASIR + SOSMED tetap berlingkup satu
perusahaan seperti KASIR (HAK.md §5, perubahan setelah DF1).
```

Pada `return SEMUA_HAK.filter((h) => hasil.has(h) && !hakUangDitolak({ peran }, h));`

```text
hak dokumen uang yang ditolak bagi peran tanpa harga tidak ikut hak efektif, jadi menu dan tombolnya ikut hilang
```

### PenggunaSesi

Pada `export type PenggunaSesi = {`

```text
Data pengguna yang aman dibawa ke komponen klien (tanpa hash kata sandi), termasuk hak efektifnya.
```

### PenggunaSesi > peranTambahan

Pada `peranTambahan?: readonly PeranPengguna[];`

```text
Peran tambahan (hanya SOSMED, IKLAN, DESAINER). Opsional supaya literal PenggunaSesi lama tetap sah.
```

### PERAN_TANPA_HARGA

Pada `export const PERAN_TANPA_HARGA: readonly PeranPengguna[] = ["GUDANG", "KRU", "GUEST"];`

```text
Peran yang sama sekali tidak menerima harga: harga beli, harga jual, harga minimum, harga pokok, margin, dan nilai
rupiah persediaan (keputusan Andrew 16 Des 2026: Gudang murni urusan fisik). Ditentukan peran utama, jadi tidak bisa
dibuka lewat Pengaturan › Hak Akses. Kru dan Guest ikut karena juga peran lapangan. Penyaringannya di server: halaman
tidak mengirim angkanya ke peramban (HTML maupun payload RSC) dan aksi server menolak harga yang dikirim peran ini.
```

### pesanHargaPokokBelumAda

Pada `export function pesanHargaPokokBelumAda(label: string): string {`

```text
Stok bertambah dinilai dengan harga pokok; bagi peran tanpa harga pesannya tidak menyuruh mengisi harga.
```

### DOKUMEN_UANG

Pada `export const DOKUMEN_UANG = ["penawaran", "pesanan", "uang-muka", "faktur", "penerimaan", "retur-penjualan", "`

```text
Peran tanpa harga yang memegang stok-induk.tulis (Gudang) hanya MENAMBAH barang fisik: jenis BARANG dipaksa server,
tanpa harga dan tanpa akun khusus, dan barangnya ditandai "harga belum ditetapkan" supaya mudah ditemukan Pemilik.
Mengubah, menonaktifkan, dan menghapus Barang & Jasa tidak boleh. Kategori Barang dan Gudang (lokasi) tidak terkena
aturan ini, dan koreksi stok lewat Penyesuaian Stok tetap jalan.
```

Pada `export const DOKUMEN_UANG = ["penawaran", "pesanan", "uang-muka", "faktur", "penerimaan", "retur-penjualan", "`

```text
Dokumen jual dan beli yang isinya angka uang (tahap 1 butir 7). Peran tanpa harga (Gudang dan sejenisnya) yang
diberi hak lihat lewat HakAksesPeran hanya melihat sisi fisiknya: angka uang tidak dikirim ke peramban dan aksi
yang mengisi atau mengubah angka uang ditolak server. Surat Jalan dan Terima Barang tidak termasuk karena memang
pekerjaan Gudang dan tidak memuat harga.
```

### DOKUMEN_UANG_MURNI

Pada `export const DOKUMEN_UANG_MURNI = ["kas-masuk", "kas-keluar", "prive"] as const;`

```text
Dokumen yang isinya hanya uang, tanpa sisi fisik: tertutup seluruhnya bagi peran tanpa harga.
```

### hakUangDitolak

Pada `export function hakUangDitolak(pengguna: Pick<PenggunaSesi, "peran">, hak: string): boolean {`

```text
Hak dokumen uang yang ditolak bagi peran tanpa harga walau diberikan lewat HakAksesPeran: buat, ubah, setujui,
dan hapus (semuanya mengubah angka uang atau jurnalnya). Hak lihat tetap boleh, kecuali dokumen uang murni.
```

### peranEfektif

Pada `export function peranEfektif(p: Pick<PenggunaSesi, "peran" | "peranTambahan">): PeranPengguna[] {`

```text
Peran utama diikuti peran tambahan yang sah.
```

### labelPeranPengguna

Pada `export function labelPeranPengguna(p: Pick<PenggunaSesi, "peran" | "peranTambahan">): string {`

```text
Label gabungan peran, mis. "Admin + Desainer".
```

### punyaHak

Pada `export function punyaHak(subjek: PenggunaSesi | PeranPengguna, hak: Hak): boolean {`

```text
Memeriksa hak: dari sesi (hak efektif) atau dari nama peran (bawaan saja).
```

### modulTerlihat

Pada `export function modulTerlihat(pengguna: PenggunaSesi, modul: ModulDokumen): boolean {`

```text
Modul tampil di menu bila ada satu pun dokumen/laporan di dalamnya yang boleh dilihat.
```

## src/lib/identitasPengguna.ts

### POLA_NAMA_PENGGUNA

Pada `export const POLA_NAMA_PENGGUNA = /^[a-z0-9][a-z0-9._-]{2,31}$/;`

```text
Aturan nama pengguna (identitas masuk) dan email kontak, dipakai aksi otentikasi & kelola pengguna.
```

### POLA_NOMOR_TELEPON

Pada `export const POLA_NOMOR_TELEPON = /^62[1-9][0-9]{7,13}$/;`

```text
Nomor WhatsApp format Indonesia yang disimpan langsung berawalan 62 tanpa plus, mis. 6281234567890. Wajib untuk semua peran KECUALI GUEST.
```

### bacaNomorTelepon

Pada `export function bacaNomorTelepon(nilai: string, wajib: boolean): string | null {`

```text
Menormalkan masukan (+62..., 62..., atau 08...) ke bentuk simpan 62...; spasi, tanda hubung, dan kurung dibuang.
```

## src/lib/integrasi/masuk.ts

### KLIEN_ABSEN

Pada `export const KLIEN_ABSEN = "absen";`

```text
Pembungkus rute masuk /api/integrasi/v1/* (dipanggil dproabsent lewat jaringan Docker `coolify`). Urutan:
 1. tolak yang lewat Traefik (403): header x-real-ip atau x-forwarded-server;
 2. periksa tanda tangan HMAC dan selisih waktu (401), kunci dan rahasia dari env INTEGRASI_ABSEN_KUNCI dan
    INTEGRASI_ABSEN_RAHASIA (rahasia hanya di env; basis data hanya menyimpan hash badan permintaan);
 3. PUT dan POST wajib Idempotency-Key. Jawaban disimpan 7 hari di KunciIdempotensi; kunci yang sama untuk
    permintaan yang sama dijawab ulang (header Idempotent-Replayed), untuk permintaan lain ditolak 422, dan yang
    masih diproses ditolak 409. Kunci yang macet "sedang diproses" (proses mati di tengah jalan) lebih dari 5 menit
    dianggap kedaluwarsa dan diklaim ulang (temuan tinjau T2 no. 8);
 4. badan lebih dari 1 MB ditolak 413 sebelum dibaca seluruhnya;
 5. setiap jawaban, termasuk galat, ditandatangani (X-Waktu, X-Tanda; lihat tanda.ts) supaya dproabsent bisa
    memastikan jawaban dari Produksia dan untuk permintaan itu.
Rute ada di JALUR_PUBLIK (src/lib/hakAkses.ts) supaya tidak dialihkan ke /masuk; pemeriksaan sesi diganti tanda tangan.
```

### MACET_MS

Pada `const MACET_MS = 5 * 60_000;`

```text
Klaim Idempotency-Key berstatus 0 lebih lama dari ini dianggap macet (proses mati sebelum menyimpan jawaban).
```

### BATAS_BADAN

Pada `export const BATAS_BADAN = 1_000_000;`

```text
Batas badan permintaan; rekap terbesar (sekitar 200 crew) jauh di bawah ini.
```

### json

Pada `function json(j: Jawaban, tanda: { rahasia: string; tandaPermintaan: string }, header: Record<string, string> `

```text
Jawaban JSON; bila rahasia ada, ditandatangani terhadap X-Tanda permintaan.
```

### bacaBadanTerbatas

Pada `async function bacaBadanTerbatas(request: Request, batas = BATAS_BADAN): Promise<string | null> {`

```text
Baca badan dengan batas ukuran: null bila melewati batas (Content-Length atau isi sebenarnya).
```

### ruteIntegrasi

Pada `await db.kunciIdempotensi.deleteMany({ where: { kunci, OR: [{ dibuatPada: { lt: batas } }, { status: 0, dibuat`

```text
kunci kedaluwarsa, dan klaim "sedang diproses" yang macet lebih dari MACET_MS, dilepas dulu
```

Pada `await db.kunciIdempotensi.delete({ where: { kunci } }).catch(() => undefined);`

```text
galat server tidak disimpan, supaya kiriman ulang dengan kunci yang sama dicoba lagi
```

Pada `if (Math.random() < 0.05) await db.kunciIdempotensi.deleteMany({ where: { dibuatPada: { lt: batas } } }).catch`

```text
bersih-bersih kunci kedaluwarsa sesekali (indeks dibuatPada)
```

## src/lib/kataSandi.ts

### scrypt

Pada `const scrypt = promisify(scryptDenganCallback) as (kataSandi: string, garam: Buffer, panjang: number) => Promi`

```text
Hash kata sandi memakai scrypt bawaan Node (tanpa pustaka luar), garam acak 16 byte per pengguna.
Dipisah dari otentikasi.ts supaya bisa dipakai skrip seed tanpa menyeret modul Next.js.
```

## src/lib/matriksHakAkses.ts

### LABEL_MODUL

Pada `export const LABEL_MODUL: Record<ModulDokumen, string> = {`

```text
Matriks Pengaturan › Hak Akses, tanpa basis data (dipakai halaman, aksi simpan, dan uji).
Aturan pokok: kotak yang dirender untuk sebuah peran sama dengan kotak yang diproses saat simpan
(kotakMatriks), dan peran yang tidak dirender di formulir tidak disentuh (bacaMatriksFormulir).
```

### barisMatriks

Pada `export function barisMatriks(): KelompokMatriks[] {`

```text
Baris dokumen dikelompokkan per modul (urutan kemunculan modul di DOKUMEN_HAK); sel hanya untuk aksi yang dimiliki dokumen, urut AKSI_MATRIKS.
```

### barisHakLain

Pada `export function barisHakLain(): { hak: Hak; label: string; terkunci: boolean }[] {`

```text
HAK_LAIN tanpa hak-akses.kelola, dengan penanda terkunci untuk HAK_TERTINGGI_SAJA.
```

### kotakMatriks

Pada `export function kotakMatriks(): Hak[] {`

```text
Semua kotak yang dirender untuk setiap peran = semua sel di atas yang tidak terkunci.
```

### bacaMatriksFormulir

Pada `export function bacaMatriksFormulir(dataFormulir: FormData): { peranDiproses: PeranPengguna[]; tercentang: Set`

```text
Kotak tercentang (kunci "PERAN|hak" bernilai "on") dan peran yang boleh diproses: anggota PERAN_DAPAT_DIATUR
yang dikirim sebagai isian tersembunyi `peranDirender`, atau punya minimal satu kotak tercentang.
Kunci berawalan peran di luar PERAN_DAPAT_DIATUR (mis. PEMILIK|...) diabaikan.
```

## src/lib/otentikasi.ts

### UMUR_SESI_MS

Pada `const UMUR_SESI_MS = 30 * 24 * 60 * 60 * 1000;`

```text
Sesi login berbasis basis data:
- cookie hanya berisi token acak 256-bit; tabel Sesi menyimpan SHA-256-nya
  (kalau isi basis data bocor, token di dalamnya tidak bisa dipakai untuk masuk)
- tidak ada kunci rahasia yang perlu diatur di .env
- mencabut sesi = menghapus barisnya (keluar dari semua perangkat, nonaktifkan akun, ganti kata sandi)
```

Pada `const UMUR_SESI_MS = 30 * 24 * 60 * 60 * 1000;`

```text
30 hari
```

### buatSesi

Pada `await db.sesi.deleteMany({ where: { kedaluwarsa: { lt: new Date() } } });`

```text
sesi kedaluwarsa dibersihkan saat ada yang masuk, supaya tabel Sesi tidak tumbuh tanpa batas
```

### hapusSemuaSesiPengguna

Pada `export async function hapusSemuaSesiPengguna(penggunaId: string): Promise<void> {`

```text
Mengeluarkan pengguna dari semua perangkat (dipakai saat kata sandi diganti / akun dinonaktifkan).
```

### bacaTokenCookie

Pada `return DI_LUAR_PERMINTAAN;`

```text
cookies() hanya tersedia di dalam siklus permintaan HTTP
```

### sesiSaatIni

Pada `export const sesiSaatIni = cache(async (): Promise<{ id: string; perusahaanAktifId: string | null } | null> =>`

```text
Baris sesi permintaan ini (id + lingkup perusahaan). null di luar permintaan HTTP, tanpa cookie, atau sesi kedaluwarsa.
```

### diLuarPermintaan

Pada `export async function diLuarPermintaan(): Promise<boolean> {`

```text
true bila dipanggil di luar siklus permintaan HTTP (skrip uji, seed, skrip produksi).
```

### penggunaSaatIni

Pada `export const penggunaSaatIni = cache(async (): Promise<PenggunaSesi | null> => {`

```text
Pengguna yang sedang masuk, atau null. Di-cache per render (React cache) supaya
layout, halaman, dan komponen yang sama-sama memanggilnya cukup satu kueri.
```

Pada `if (process.env.NODE_ENV !== "production" && process.env.UJI_TANPA_SESI === "1") {`

```text
Skrip regresi (skrip/uji-*.ts) memanggil aksi server langsung tanpa HTTP.
Pintu ini hanya terbuka di luar produksi DAN bila skrip menyetel UJI_TANPA_SESI=1.
```

### penggunaSaatIni > namaPengguna

Pada `const namaPengguna = process.env.UJI_PENGGUNA;`

```text
UJI_PENGGUNA=<namaPengguna> memakai pengguna SUNGGUHAN dari basis data. Dibutuhkan alur
persetujuan: pemisahan tugas membandingkan id pengguna, jadi uji butuh dua identitas nyata
(pengaju & pemeriksa) yang id-nya bisa disimpan sebagai kunci asing di dokumen.
```

### penggunaSaatIni > peran

Pada `const peran = (process.env.UJI_PERAN as PeranPengguna | undefined) ?? "PEMILIK";`

```text
UJI_PERAN=KASIR dsb. meniru peran lain (hak bawaan ± penyesuaian di tabel HakAksesPeran).
UJI_PERAN_TAMBAHAN=SOSMED,DESAINER menambah peran tambahan (kosong = perilaku lama).
```

### penggunaSaatIni > penyesuaian

Pada `const penyesuaian = await db.hakAksesPeran.findMany({ where: { peran: { in: [peran, ...peranTambahan] } }, sel`

```text
hak efektif = bawaan peran ± penyesuaian di Pengaturan › Hak Akses (dibaca tiap permintaan, jadi perubahan langsung berlaku),
digabung dengan hak peran tambahan (masing-masing dengan penyesuaiannya sendiri)
```

### wajibMasuk

Pada `export async function wajibMasuk(): Promise<PenggunaSesi> {`

```text
Untuk halaman: belum masuk → dialihkan ke /masuk.
```

### wajibHak

Pada `export async function wajibHak(hak: Hak): Promise<PenggunaSesi> {`

```text
Untuk halaman: belum masuk → /masuk; masuk tapi tidak berhak → /tanpa-akses.
```

Pada `` if (!punyaHak(pengguna, hak) || hakUangDitolak(pengguna, hak)) redirect(`/tanpa-akses?hak=${encodeURIComponent ``

```text
buat atau ubah dokumen uang tertutup bagi peran tanpa harga walau haknya diberikan (tahap 1 butir 7)
```

### wajibHakAksi

Pada `export async function wajibHakAksi(hak: Hak): Promise<PenggunaSesi> {`

```text
Untuk aksi server: melempar galat yang ditampilkan di formulir (bukan redirect, agar isian tidak hilang).
```

Pada `if (hakUangDitolak(pengguna, hak)) throw new Error(PESAN_UANG_DOKUMEN_DITOLAK);`

```text
hak efektif peran tanpa harga sudah tanpa buat/ubah/setujui/hapus dokumen uang (hitungHakPengguna); ini lapis kedua
```

### wajibMasukAksi

Pada `export async function wajibMasukAksi(): Promise<PenggunaSesi> {`

```text
Untuk aksi server yang memeriksa haknya sendiri setelah membaca data (mis. hapus jurnal menurut sumbernya).
```

### pastikanHak

Pada `export function pastikanHak(pengguna: PenggunaSesi, hak: Hak) {`

```text
Melempar galat bila pengguna (sudah masuk) tidak punya hak, dipakai setelah wajibMasukAksi.
```

## src/proxy.ts

### proxy

Pada `export function proxy(request: NextRequest) {`

```text
Pemeriksaan optimistis di tepi: permintaan tanpa cookie sesi langsung dialihkan ke /masuk
(termasuk prefetch), tanpa menyentuh basis data. Pemeriksaan sesungguhnya, apakah token
masih berlaku dan peran berhak, tetap dilakukan di layout, halaman, dan aksi server
(lihat src/lib/otentikasi.ts). Daftar jalur tanpa sesi ada di JALUR_PUBLIK (src/lib/hakAkses.ts).
```

### config

Pada `export const config = {`

```text
/api/berkas (unggah dan unduh) dan /api/cetak (unggah gambar kop) sengaja tidak melewati proxy: Next menyangga
seluruh badan POST yang melewati proxy (sampai 10 MB) sebelum rute berjalan, termasuk dari pengirim tanpa sesi.
Rutenya memeriksa sesi (401 JSON yang sama), asal, hak, dan ukuran sendiri. Batas badan di reverse proxy tetap
dianjurkan (lihat catatan deploy).
```
