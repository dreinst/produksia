# Arsitektur Produksia

Dokumen ini menjelaskan **bagaimana sistem disusun** dan **bagaimana data mengalir** dari layar sampai ke buku besar. Dibaca berurutan dari atas ke bawah: gambaran besar → struktur kode → model data → alur tiap modul → mekanisme lintas modul (penomoran, stok, jurnal, error) → operasional.

Dokumen pendamping: `README.md` (cara menjalankan & konvensi), `AUDIT.md` (temuan audit & pekerjaan terbuka).

---

## 1. Gambaran besar

Produksia adalah aplikasi web internal untuk usaha event/wedding organizer yang mengikuti **alur kerja** software akuntansi pada umumnya. Satu proses Next.js melayani UI sekaligus logika bisnis (server aksi), dengan PostgreSQL sebagai satu-satunya sumber kebenaran.

```mermaid
flowchart LR
    B[Browser<br/>desktop / HP] -->|HTML + form POST| N[Next.js 16<br/>App Router · Turbopack]
    N -->|Server Components<br/>baca data| P[(PostgreSQL 18)]
    N -->|Server Actions<br/>tulis data dalam transaksi| P
    subgraph NX[Di dalam Next.js]
      RSC[Halaman<br/>src/app/**/page.tsx]
      ACT[Server aksi<br/>src/lib/aksi/*.ts]
      LIB[Lapisan domain<br/>uang · stok · accounting · numbering]
      PRISMA[Prisma Client 7<br/>+ adapter-pg]
      RSC --> ACT --> LIB --> PRISMA
    end
```

**Stack:** Next.js 16.3 (App Router, React 19 `useActionState`), TypeScript, Tailwind CSS v4, Prisma ORM 7.10 dengan driver adapter `@prisma/adapter-pg`, PostgreSQL 18.4 lokal, `tsx` untuk skrip.

**Prinsip desain yang dipegang:**

1. **Satu transaksi = satu perubahan keadaan yang utuh.** Setiap dokumen yang mengubah stok atau saldo (pengiriman, faktur, pembayaran, retur, penyusutan) dibuat di dalam `db.$transaction` bersama efek sampingnya. Tidak pernah ada faktur tanpa jurnal, atau pengiriman tanpa pengurangan stok.
2. **Server yang memvalidasi, client hanya membantu.** Semua aturan bisnis ada di server action; komponen client (`EditorBarisBarang`, dll.) cuma menyusun isian dan menampilkan preview.
3. **Angka uang & kuantitas selalu `Prisma.Decimal`** di server. `Number` hanya untuk tampilan.
4. **Error dikembalikan, bukan dilempar, ke UI.** Lihat §7.
5. **Konfigurasi di atas kode berulang** untuk master data (satu halaman generik untuk 9 entitas).

---

## 2. Struktur kode

```
app/
├─ prisma/
│  ├─ schema.prisma            # seluruh model data (§3) + Pengguna/Sesi (§6.4)
│  ├─ migrations/              # awal (semua tabel + CHECK stok), sesi_pengguna, bagan_akun, sinkron_akuntansi, pajak_perusahaan
│  ├─ seed.ts                  # 4 pengguna + bagan akun + alur cerita lewat AKSI SERVER sungguhan, diakhiri periksaSinkron
│  └─ reset.ts                 # kosongkan semua tabel (urutan aman terhadap FK)
├─ skrip/
│  ├─ uji-*.ts                 #  6 suite regresi: bagan-akun, penjualan, pembelian, buku-besar, aset-tetap, pengaman
│  └─ subset-font-ikon.sh      # pangkas font ikon ke ikon yang dipakai
├─ .github/workflows/ci.yml    # tsc · eslint · migrasi+seed di PostgreSQL · 6 suite · next build
├─ src/
│  ├─ proxy.ts                 # tepi: tanpa cookie sesi → /masuk (tanpa sentuh DB)
│  ├─ app/                     # routing (App Router)
│  │  ├─ layout.tsx            # akar: font & kanvas saja
│  │  ├─ not-found.tsx         # 404 mandiri (bisa tampil sebelum masuk)
│  │  ├─ (publik)/masuk/       # halaman masuk / pemasangan awal — tanpa kerangka aplikasi
│  │  ├─ (aplikasi)/           # semua halaman yang butuh sesi
│  │  │  ├─ layout.tsx         # penggunaSaatIni() → <KerangkaAplikasi pengguna>; tanpa sesi → /masuk
│  │  │  ├─ page.tsx           # beranda (KPI, alur dokumen, transaksi terbaru)
│  │  │  ├─ error.tsx · loading.tsx
│  │  │  ├─ data-induk/[entitas]/ (+ [id]/)   # SATU halaman generik daftar+tambah, dan ubah
│  │  │  ├─ penjualan/…        # penawaran, pesanan, pengiriman, faktur, penerimaan, retur (+ /baru)
│  │  │  ├─ pembelian/…        # pesanan, penerimaan-barang, faktur, pembayaran, retur (+ /baru)
│  │  │  ├─ kas-bank/…         # masuk, keluar
│  │  │  ├─ buku-besar/…       # jurnal (+ /baru), mutasi, neraca-saldo, laba-rugi, neraca
│  │  │  ├─ aset-tetap/…       # daftar, baru, penyusutan
│  │  │  ├─ persediaan/…       # stok per gudang, penyesuaian (+ /baru), pindah, peminjaman (loading out/in, satu halaman)
│  │  │  ├─ pengaturan/        # perusahaan (pajak), pemetaan-akun, bagan-akun (terapkan standar), pengguna (+ [id]/)
│  │  │  ├─ profil/ · tanpa-akses/ · cari/
│  │  ├─ api/status/           # cek koneksi DB (butuh sesi)
│  │  └─ api/foto/[id]/        # isi foto barang / bukti peminjaman dari DB (butuh sesi + hak, §3.6)
│  ├─ komponen/
│  │  ├─ KerangkaAplikasi.tsx · BilahSamping.tsx · BilahAtas.tsx   # kerangka; menu disaring per peran (client)
│  │  ├─ FormulirAksi.tsx      # pembungkus form: galat sebagai status, pending, konfirmasi (client)
│  │  ├─ PenyusunFaktur.tsx    # form faktur dengan pratinjau jurnal (client)
│  │  ├─ data-induk/FormulirDataInduk.tsx     # form tambah/ubah dari konfigurasi entitas
│  │  ├─ penjualan/*, pembelian/*, buku-besar/*   # editor baris & pemilih (client)
│  │  └─ ui/                   # Ikon, KepalaHalaman, Lencana, KontrolDaftar (cari + paginasi), FilterPeriode
│  ├─ lib/
│  │  ├─ db.ts                 # singleton PrismaClient + adapter pg
│  │  ├─ otentikasi.ts         # sesi (cookie ↔ tabel Sesi), penggunaSaatIni, wajibMasuk/wajibHak/wajibHakAksi
│  │  ├─ hakAkses.ts           # matriks peran → hak (aman untuk komponen client), label peran
│  │  ├─ kataSandi.ts          # hash/verifikasi scrypt, aturan kekuatan
│  │  ├─ baganAkunStandar.ts   # data 108 akun EO/WO + keputusan kurasi (BAGAN-AKUN.md)
│  │  ├─ baganAkun.ts          # terapkanBaganAkunStandar (idempoten), pastikanAkunRinci, daftarAkunKasBank
│  │  ├─ sinkron.ts            # periksaSinkron: buku besar ↔ stok/piutang/hutang/barang belum ditagih
│  │  ├─ laporan.ts            # bacaPeriode, saldoAkunPeriode, hitungLabaRugi, hitungNeraca (berjenjang)
│  │  ├─ pengaturanPerusahaan.ts # PKP, tarif PPN, termin, akun pajak; bacaTarifPpn, hitungPpn, tanggalJatuhTempo
│  │  ├─ daftar.ts             # bacaParamDaftar(?q,?hal) untuk halaman daftar
│  │  ├─ dataInduk.ts          # pembacaan generik data induk (opsi, include, pencarian)
│  │  ├─ konfigurasiDataInduk.ts   # definisi entitas data induk (bidang, kolom, bagian)
│  │  ├─ uang.ts               # Decimal: D, uang, jumlahkan, kali, bacaUang, format
│  │  ├─ penomoran.ts          # nomorDokumenBerikutnya(delegasi, prefix)
│  │  ├─ stok.ts               # kurangiStok, tambahStok, perbaruiHargaRata (rata-rata bergerak), jenisBarang
│  │  ├─ peminjaman.ts         # status turunan peminjaman barang, petaSedangDiLuar (§6.1a)
│  │  ├─ foto.ts               # bacaFotoDariFormulir: batas ukuran/jumlah, tipe dari magic bytes
│  │  ├─ waktu.ts              # formatWaktu/formatTanggal dengan zona waktu eksplisit (ZONA_WAKTU)
│  │  ├─ akuntansi.ts          # SEMUA aturan posting jurnal otomatis per dokumen (§6.2)
│  │  ├─ statusFormulir.ts     # jalankanFormulir: galat → status, terjemahkan galat Prisma
│  │  └─ aksi/                 # "use server": penjualan, pembelian, jurnal, asetTetap, dataInduk, pengaturan, otentikasi, pengguna
│  └─ prisma-klien/            # output `prisma generate`, tidak ikut git; dibangkitkan `npm run siapkan`
├─ AUDIT.md · ARCHITECTURE.md · README.md
└─ prisma7.config.ts · .env (DATABASE_URL, tidak di-commit)
```

**Lapisan & arah ketergantungan** (hanya boleh ke bawah):

| Lapisan | Isi | Boleh mengimpor |
|---|---|---|
| Tepi (`src/proxy.ts`) | Cek keberadaan cookie sesi, alihkan ke `/masuk` | hakAkses (konstanta) saja |
| Halaman (`src/app`) | Server Components: `wajibHak`, query baca, susun props, render | komponen, lib/* |
| Komponen client (`src/komponen`) | Interaksi: editor baris, form, sidebar (disaring `punyaHak`) | tipe & `hakAkses`; **tidak** boleh `db` |
| Aksi (`src/lib/aksi`) | `wajibHakAksi`, validasi input, orkestrasi transaksi, redirect | lib/* |
| Domain (`src/lib/{uang,stok,akuntansi,penomoran,otentikasi}`) | Aturan bisnis murni yang dipakai lintas modul | lib/db, Prisma |
| Data (`src/lib/db.ts`, Prisma) | Akses DB | — |

---

## 3. Model data

Skema dibagi lima kelompok. Semua nilai uang/qty `Decimal(18,2)`; semua id `cuid`; setiap dokumen punya `nomor` unik (§5).

```mermaid
erDiagram
    Pelanggan ||--o{ PenawaranPenjualan : punya
    Pelanggan ||--o{ PesananPenjualan : punya
    Pelanggan ||--o{ FakturPenjualan : punya
    PenawaranPenjualan ||--o| PesananPenjualan : "dikonversi"
    PesananPenjualan ||--o{ BarisPesananPenjualan : punya
    PesananPenjualan ||--o{ PengirimanPesanan : punya
    PesananPenjualan ||--o{ FakturPenjualan : punya
    PengirimanPesanan ||--o{ BarisPengiriman : punya
    FakturPenjualan ||--o{ PenerimaanPenjualan : punya
    FakturPenjualan ||--o{ ReturPenjualan : punya

    Pemasok ||--o{ PesananPembelian : punya
    PesananPembelian ||--o{ BarisPesananPembelian : punya
    PesananPembelian ||--o{ PenerimaanBarang : punya
    PesananPembelian ||--o{ FakturPembelian : punya
    FakturPembelian ||--o{ PembayaranPembelian : punya
    FakturPembelian ||--o{ ReturPembelian : punya

    Barang ||--o{ StokBarang : "per gudang"
    Gudang ||--o{ StokBarang : punya
    KelompokBarang ||--o{ Barang : punya

    Akun ||--o{ BarisJurnal : punya
    Jurnal ||--o{ BarisJurnal : punya
    PemetaanAkun }o--|| Akun : "5 peran"
    PenerimaanPenjualan }o--|| Akun : "kas/bank"
    PembayaranPembelian }o--|| Akun : "kas/bank"

    AsetTetap ||--o{ PenyusutanAset : punya
    AsetTetap }o--|| Akun : "aset · beban · akumulasi"
    PenyusutanAset }o--o| Jurnal : punya
```

### 3.1 Master data (`Daftar` & `Persediaan`)
`Departemen`, `Karyawan`, `Pelanggan` (punya penjual), `Pemasok`, `Proyek`, `Gudang`, `KelompokBarang` (pohon), `Barang` (`type` BARANG/JASA, `hargaBeli`, `hargaJual`, `stokMinimum`), `Akun` (bagan akun, `type` ASET/KEWAJIBAN/MODAL/PENDAPATAN/BEBAN, pohon).

Semua dikelola oleh **satu halaman generik** `/data-induk/[entitas]` yang membaca `konfigurasiDataInduk.ts`:

```ts
{ slug: "pelanggan", label: "Pelanggan", model: "pelanggan", bagian: "daftar",
  bidang: [{ nama: "kode", jenis: "text", wajib: true }, { nama: "penjualId", jenis: "select",
            opsi: { model: "karyawan", bidangNilai: "id", bidangLabel: "nama" } }, …],
  kolom: [{ key: "kode" }, { key: "penjual.nama" }] }
```
Menambah entitas master baru = menambah satu objek konfigurasi; tidak ada halaman baru.

### 3.2 Stok
`StokBarang` berkunci komposit `(barangId, gudangId)` — stok selalu **per gudang**. Constraint DB `CHECK ("jumlah" >= 0)`. Hanya `Barang.jenis = BARANG` yang punya stok; JASA tidak pernah menyentuh stok maupun HPP. `Barang.hargaBeli` adalah **harga pokok rata-rata bergerak** yang diperbarui setiap barang masuk (Terima Barang, penyesuaian, selisih harga faktur). `PenyesuaianPersediaan` (+ baris `jumlahSebelum/jumlahSesudah/hargaSatuan`) mencatat saldo awal/opname dan berjurnal JU-PS. Barang juga bisa punya akun pendapatan/HPP/persediaan/beban sendiri (`akun*Id`, kosong = pemetaan).

### 3.3 Dokumen transaksi
Pola seragam **header + baris**: header punya `no`, `date`, `status`, `total`, relasi pihak (pelanggan/pemasok) dan relasi ke dokumen asal; baris punya `barangId`, `qty`, `price`. Baris pesanan juga menyimpan **progres**: `jumlahTerkirim`/`jumlahDiterima` dan `jumlahDifaktur` — inilah yang membuat pengiriman & penagihan bisa dicicil dan divalidasi.

Status (`StatusDokumen`): `DRAF` → `SEBAGIAN` → `DIPROSES` untuk pesanan (berdasar qty terkirim/diterima); `DRAF` → `SEBAGIAN` → `LUNAS` untuk faktur (berdasar pembayaran); `DRAF` → `DIKONVERSI` untuk penawaran.

### 3.4 Buku besar
`Akun` (`kode` unik, `nama`, `jenis` ASET/KEWAJIBAN/MODAL/PENDAPATAN/BEBAN, `indukId` pohon, `kelompok` = akun induk yang tidak boleh dijurnal, `kasBank` = tampil di pilihan kas/bank, `keterangan`). `Jurnal` (`nomor`, `tanggal`, `keterangan`, `sumber`: MANUAL/KAS_MASUK/KAS_KELUAR/PENJUALAN/PEMBELIAN/PENYUSUTAN) dan `BarisJurnal` (`akunId`, `debit`, `kredit`). Setiap jurnal **wajib seimbang** dan **hanya ke akun rinci** — dijaga di aplikasi (§6). Bagan akun standar EO/WO (108 akun) ada di `src/lib/baganAkunStandar.ts` dan diterapkan dari `/pengaturan/bagan-akun` (lihat `BAGAN-AKUN.md`). `PemetaanAkun` adalah **singleton** (`id = "default"`) yang memetakan 5 peran akun: Piutang Usaha, Persediaan, HPP, Pendapatan Penjualan, Utang Usaha.

### 3.5 Aset tetap
`AsetTetap` (harga perolehan, nilai sisa, umur bulan, 3 akun) dan `PenyusutanAset` (unik per `asetId + period`, terhubung ke jurnalnya).

### 3.6 Peminjaman barang & foto
`PeminjamanBarang` (nomor `PJ-TAHUN-NNNN`, `gudangId`, `proyekId` opsional, `namaPengambil` teks bebas karena kru lapangan belum tentu punya akun, `waktuKeluar` dari server, `rencanaKembali`, `ditutupPada`, `catatanKembali`, `penyesuaianId` ke `PenyesuaianPersediaan`, `dicatatOlehId` FK `SetNull` + `dicatatOlehNama` snapshot) dan `BarisPeminjamanBarang` (`barangId`, `jumlah`, `jumlahKembali` akumulatif; unik per `peminjamanId + barangId`; `CHECK ("jumlahKembali" <= "jumlah")` ditulis manual di migrasi). Tidak ada kolom status; statusnya diturunkan (§6.1a). `Barang` mendapat `warna` (teks bebas) yang ikut daftar, formulir, dan pencarian data induk.

`Foto` adalah satu tabel untuk semua gambar: foto barang (`barangId`) dan foto bukti peminjaman (`peminjamanId` + `tahap` KELUAR/KEMBALI), dengan `tipe`, `ukuran`, dan isi biner di kolom `isi Bytes`. Keduanya `onDelete: Cascade`. Foto disimpan di basis data, bukan di disk, karena Vercel tidak punya disk dan kontainer VPS tidak memasang volume aplikasi. Baris peminjaman merujuk `Barang` tanpa cascade, jadi barang yang pernah dipinjam tidak bisa dihapus (galat P2003 sudah diterjemahkan jadi pesan ramah).

---

## 4. Alur tiap modul

### 4.1 Penjualan

```mermaid
flowchart LR
    PNW[Penawaran<br/>PNW · DRAF] -->|Konversi| PSJ[Pesanan<br/>PSJ · DRAF]
    PSJ -->|Kirim, bisa cicil| SJ[Pengiriman<br/>SJ]
    PSJ -->|Fakturkan| FJ[Faktur<br/>FJ · DRAF]
    FJ -->|Terima bayar, bisa cicil| TRM[Penerimaan<br/>TRM]
    FJ -->|Retur| RJ[Retur<br/>RJ]
    SJ -.->|stok −| STK[(StokBarang)]
    RJ -.->|stok +| STK
    FJ -.->|Dr Piutang / Cr Pendapatan<br/>Dr HPP / Cr Persediaan| GL[(Jurnal)]
    TRM -.->|Dr Kas-Bank / Cr Piutang| GL
    RJ -.->|kebalikan faktur| GL
```

| Tahap | Halaman | Action | Validasi utama | Efek |
|---|---|---|---|---|
| Penawaran | `/penjualan/penawaran/baru` | `buatPenawaran` | pelanggan, ≥1 baris qty>0 | — |
| Konversi | tombol di daftar penawaran | `konversiPenawaranKePesanan` | belum `DIKONVERSI` | buat PSJ, penawaran → `DIKONVERSI` |
| Pesanan langsung | `/penjualan/pesanan/baru` | `buatPesanan` | idem penawaran | — |
| Pengiriman | `/penjualan/pengiriman/baru?pesananId=` | `buatPengiriman` | qty ≤ sisa pesanan; **stok cukup** | stok −, `jumlahTerkirim` +, status PSJ |
| Faktur | `/penjualan/faktur/baru?pesananId=` | `buatFaktur` | qty ≤ sisa belum ditagih | `jumlahDifaktur` +, **jurnal** |
| Penerimaan | `/penjualan/penerimaan/baru?fakturId=` | `buatPenerimaan` | pilih akun kas/bank; ≤ sisa tagihan; belum lunas | status faktur, **jurnal** |
| Retur | `/penjualan/retur/baru?fakturId=` | `buatRetur` | qty ≤ faktur − retur sebelumnya | stok +, **jurnal** |

Catatan desain: **stok berkurang saat pengiriman, bukan saat pesanan** (pesanan hanya reservasi logis), dan **faktur boleh mendahului pengiriman** (dua jalur, praktik umum software akuntansi komersial).

### 4.2 Pembelian — cermin dari penjualan

```mermaid
flowchart LR
    PSB[Pesanan Pembelian<br/>PSB] -->|Terima barang, bisa cicil| TB[Penerimaan Barang<br/>TB]
    PSB -->|Fakturkan| FB[Faktur Pembelian<br/>FB]
    FB -->|Bayar, bisa cicil| BYR[Pembayaran<br/>BYR]
    FB -->|Retur| RB[Retur Pembelian<br/>RB]
    TB -.->|stok + · harga rata-rata| STK[(StokBarang)]
    RB -.->|stok − (cek cukup)| STK
    TB -.->|Dr Persediaan / Cr Barang Belum Ditagih| GL[(Jurnal)]
    FB -.->|Dr Belum Ditagih ± selisih harga · Dr Beban (jasa) / Cr Hutang| GL
    BYR -.->|Dr Hutang / Cr Kas-Bank| GL
    RB -.->|Dr Hutang / Cr Persediaan (harga pokok) ± Selisih| GL
```

Action: `buatPesananPembelian`, `buatPenerimaanBarang`, `buatFakturPembelian`, `buatPembayaranPembelian`, `buatReturPembelian` (`src/lib/aksi/pembelian.ts`). Aturan validasi identik dengan penjualan dengan arah stok terbalik. Harga default di editor baris = `hargaBeli` barang. **Terima Barang sudah menjurnal** nilai persediaan (harga pesanan) ke akun *Barang Diterima Belum Ditagih* (2-1600) agar saldo Persediaan naik bersamaan dengan stok fisik; Faktur Pembelian menutup akun itu dan memindahkan selisih harga (faktur vs pesanan) ke Persediaan sekaligus harga rata-rata. Faktur & retur juga mengubah status/sisa hutang (retur mengurangi sisa).

### 4.3 Kas & Bank dan Buku Besar

```mermaid
flowchart TB
    KM[Kas Masuk] -->|Dr akun kas-bank / Cr akun lawan| J[(Jurnal + daftarBaris)]
    KK[Kas Keluar] -->|Dr akun lawan / Cr akun kas-bank| J
    JU[Jurnal Umum manual<br/>n baris, harus balance] --> J
    AUTO[Posting otomatis<br/>dari Penjualan · Pembelian · Penyusutan] --> J
    J --> BB[Buku Besar<br/>mutasi per akun + saldo berjalan]
    J --> NS[Neraca Saldo<br/>total debit/kredit per akun]
```

- **Saldo normal** dihitung dari tipe akun: ASET & BEBAN normal **debit** (saldo = debit − kredit); KEWAJIBAN, MODAL, PENDAPATAN normal **kredit**.
- Kas Masuk/Keluar hanyalah jurnal 2 baris dengan `source` khusus, sehingga muncul di halaman masing-masing dan tetap konsisten dengan Buku Besar.
- `Pemetaan Akun` (`/pengaturan/pemetaan-akun`) **wajib diisi** sebelum faktur/penerimaan/pembayaran/retur bisa dibuat; jika kosong, action menolak dengan pesan yang mengarahkan ke halaman itu.

### 4.4 Aset Tetap

1. Daftarkan aset (`buatAsetTetap`): harga perolehan, nilai sisa (< harga), umur bulan, 3 akun berbeda. *Perolehan tidak dijurnal otomatis* — diasumsikan sudah dicatat via Kas Keluar/Jurnal Umum.
2. `Jalankan Penyusutan` untuk satu periode `YYYY-MM` (`jalankanPenyusutanBulanan`): untuk setiap aset AKTIF yang **belum** punya penyusutan di periode itu, hitung garis lurus `(perolehan − sisa) / umur`, dibatasi sisa nilai yang bisa disusutkan (bulan terakhir mengambil sisa agar total pas), lalu buat **satu** jurnal gabungan `JU-PNY` (Dr Beban Penyusutan / Cr Akumulasi Penyusutan per aset) dan catatan `PenyusutanAset`. Unik `asetId+period` mencegah dobel-jalan.
3. Nilai buku di daftar aset = perolehan − Σ penyusutan.

---

## 5. Penomoran dokumen

`nomorDokumenBerikutnya(delegasi, prefix)` → `PREFIX-TAHUN-NNNN`, mengambil **nomor terakhir** dengan awalan itu lalu +1 (bukan `count()+1`, yang bentrok setelah ada penghapusan). Kolom `no` unik di DB, jadi bila dua request bersamaan menghasilkan nomor sama, yang kedua ditolak — bukan duplikat diam-diam.

| Prefix | Dokumen | | Prefix | Dokumen |
|---|---|---|---|---|
| PNW / PSJ / SJ / FJ / TRM / RJ | siklus penjualan | | JU · KM · KK | jurnal manual, kas masuk, kas keluar |
| PSB / TB / FB / BYR / RB | siklus pembelian | | JU-FJ · JU-TRM · JU-RJ · JU-FB · JU-BYR · JU-RB · JU-PNY | jurnal otomatis |
| PS / PB / PJ | penyesuaian stok, pindah barang, peminjaman barang | | | |

---

## 6. Mekanisme lintas modul

### 6.1 Stok (`src/lib/stok.ts`)
`kurangiStok(tx, barangId, gudangId, qty, label)` membaca stok di dalam transaksi, menolak bila kurang ("Stok X tidak cukup (tersedia…, diminta…)"), lalu `decrement`. Pengaman balapan: `CHECK (qty >= 0)` di DB — bila dua transaksi lolos cek aplikasi bersamaan, yang kedua gagal dan seluruh transaksinya di-rollback; pesannya diterjemahkan oleh `statusFormulir.ts`. `tambahStok` memakai `upsert` (baris stok dibuat saat pertama kali ada barang masuk ke gudang itu). `jenisBarang` dipakai semua dokumen untuk melewati baris JASA. `perbaruiHargaRata(tx, barangId, qtyMasuk, hargaMasuk, stokSudahTermasuk)` menghitung rata-rata bergerak dari seluruh stok barang (lintas gudang); `sesuaikanHargaRata` menyebar selisih nilai (mis. harga faktur ≠ pesanan) ke harga pokok. Karena setiap barang keluar dinilai dengan harga rata-rata yang sama, **Σ stok × hargaBeli = saldo akun Persediaan** (toleransi pembulatan 2 desimal).
**Pindah Barang** (`PindahBarang`, PB-TAHUN-NNNN, `buatPindahBarang` di `src/lib/aksi/persediaan.ts`): `kurangiStok` di gudang asal + `tambahStok` di gudang tujuan dalam satu transaksi; harga pokok rata-rata berlaku per barang untuk semua gudang, jadi nilai persediaan tidak berubah dan tidak ada jurnal. Menghapusnya membalik perpindahan — ditolak bila stok di gudang tujuan sudah terpakai.

### 6.1a Peminjaman Barang, loading out / loading in (`src/lib/peminjaman.ts`, `src/lib/aksi/peminjaman.ts`)
Kru mengambil barang inventaris untuk event lalu mengembalikannya. Dokumen `PeminjamanBarang` (§3.6) adalah catatan **custody**, bukan mutasi stok: ia **tidak menyentuh `StokBarang.jumlah`**, tidak memanggil `kurangiStok`/`tambahStok`/`perbaruiHargaRata`, dan tidak membuat jurnal. Kartu Sinkronisasi (§6.2b) karena itu tidak berubah, dan ini satu-satunya pengecualian yang disengaja dari prinsip "dokumen yang mengubah stok wajib menjurnal": barang di lapangan masih milik perusahaan.

- **Sedang di luar & tersedia.** `petaSedangDiLuar(klien, gudangId?)` menjumlahkan `jumlah - jumlahKembali` dari semua baris yang header-nya `penyesuaianId IS NULL`, termasuk dokumen yang sudah ditutup dengan selisih: barang hilang tetap dihitung di luar sampai Admin menautkan Penyesuaian Stok. Kunci peta = `barangId` bila gudang diberikan, selain itu `gudangId:barangId`; barang tanpa sisa tidak masuk peta. Tersedia = `StokBarang.jumlah` − sedang di luar. Saat Catat keluar, validasi dijalankan di dalam `db.$transaction` dengan pesan gaya `kurangiStok` (`<kode> tidak cukup di <gudang> (stok 33, sedang di luar 20, diminta 15)`). Halaman Stok per Gudang menampilkan kolom turunan "Di lokasi" dari peta yang sama; kolom Jumlah dan kartu nilai persediaan tidak berubah.
- **Loading in bukan dokumen baru.** Aksi Kembalikan menambah `jumlahKembali` per baris (boleh sebagian dan bertahap); `CHECK jumlahKembali <= jumlah` di DB menjadi pengaman balapan seperti `StokBarang_jumlah_tidak_negatif`, pesannya diterjemahkan `statusFormulir.ts`. `ditutupPada` diisi otomatis saat semua sisa 0, atau saat kotak "Tutup dengan selisih" dicentang (catatan wajib bila masih ada sisa).
- **Status turunan, bukan kolom** (`statusPeminjaman`): TERBUKA (`ditutupPada` null) → SELESAI (ditutup, semua sisa 0) atau SELISIH (ditutup, masih ada sisa, belum ditautkan) → DISESUAIKAN (`penyesuaianId` terisi). `terlambat()` memberi lencana "Terlambat" bila masih TERBUKA dan `rencanaKembali` sudah lewat. Tautkan Penyesuaian Stok hanya menerima PS berstatus DISETUJUI (hak `penyesuaian.setujui`); nilai persediaan baru turun lewat jurnal PS itu, bukan lewat dokumen peminjaman (lihat `KEBIJAKAN-AKUNTANSI.md` §8c).
- **Tanpa maker-checker.** Dokumen langsung sah. Selama TERBUKA hanya `namaPengambil`, `proyekId`, `keterangan`, dan `rencanaKembali` yang bisa diubah (dicatat ke `LogAktivitas` jenis UBAH); jumlah dan foto tidak. Hapus lewat `hapusDokumen("peminjamanBarang")`: ditolak bila sudah ditautkan ke PS, selain itu header dihapus (baris dan foto ikut cascade) dan dicatat di log. Tidak ada efek stok/jurnal yang perlu dibalik.
- **Hak** (`DOKUMEN_HAK` kode `peminjaman`, modul `persediaan`): `peminjaman.lihat` / `peminjaman.buat` / `peminjaman.hapus`. Bawaan Gudang: lihat + buat; hapus otomatis milik Admin ke atas; Kasir tidak punya. Halaman memuat daftar proyek aktif lewat `daftarProyekAktif` tanpa memeriksa `data-induk.lihat`, karena Gudang tidak punya hak Proyek tetapi kru perlu menandai event. Unggah/hapus foto barang: `stok-induk.tulis`; tambah/hapus foto bukti setelah dokumen tercatat: `peminjaman.hapus`.
- **Foto** (`src/lib/foto.ts`, `src/komponen/ui/PemilihFoto.tsx`). Klien mengompresi sebelum kirim: `createImageBitmap` dengan orientasi EXIF, sisi terpanjang 1280 px, JPEG kualitas 0,8; bila dekode gagal, berkas asli yang dikirim. Server (`bacaFotoDariFormulir`) menolak lebih dari 3 foto per kirim (`MAKS_FOTO_PER_KIRIM`), lebih dari 1 MB per foto (`BATAS_UKURAN_FOTO`), dan tipe di luar JPEG/PNG/WebP; tipe dibaca dari magic bytes, bukan `file.type` yang bisa dipalsukan. Karena satu kirim bisa membawa 3 × 1 MB, `next.config.ts` menaikkan `experimental.serverActions.bodySizeLimit` ke `3mb` (bawaan 1 MB; batas badan permintaan Vercel sekitar 4,5 MB). Daftar Barang & Jasa hanya menampilkan jumlah foto ("N foto" atau tombol Unggah), galeri dan unggah ada di halaman ubah barang; foto bukti KELUAR wajib saat catat keluar dan KEMBALI wajib saat kembalikan.
- **Rute `GET /api/foto/[id]`** (`src/app/api/foto/[id]/route.ts`): wajib sesi (401), foto barang butuh `persediaan.lihat`, foto bukti butuh `peminjaman.lihat` (403), 404 bila tidak ada. Isi biner dikirim dengan `Content-Type` dari kolom `tipe`, `Cache-Control: private, max-age=31536000, immutable`, dan `ETag` = id (304 bila `If-None-Match` cocok); foto tidak pernah berubah, hanya dihapus, jadi cache selamanya aman.
- **Zona waktu tampilan.** `waktuKeluar` diisi `@default(now())` oleh server (UTC). Semua tampilan waktu di modul ini memakai `formatWaktu`/`formatTanggal` (`src/lib/waktu.ts`) dengan `timeZone` eksplisit `process.env.ZONA_WAKTU ?? "Asia/Jakarta"`, karena Vercel menjalankan fungsi di UTC dan tidak menerima env `TZ`.

### 6.2 Posting jurnal otomatis (`src/lib/akuntansi.ts`)

Sebelum baris jurnal ditulis, `pastikanAkunRinci` (`src/lib/baganAkun.ts`) menolak akun bertanda `kelompok` — berlaku untuk jurnal otomatis ini, jurnal umum, kas masuk/keluar, penyusutan, dan pemetaan akun.

| Peristiwa | Debit | Kredit |
|---|---|---|
| Surat Jalan (JU-SJ) | Barang Terkirim Belum Ditagih (qty × harga pokok saat kirim, BARANG saja); bagian yang fakturnya sudah lebih dulu terbit langsung ke HPP | Persediaan per akun |
| Uang Muka Pelanggan (JU-UM) | Akun kas/bank yang dipilih | Uang Muka Pelanggan (kewajiban; DP atas pesanan) |
| Faktur Penjualan (JU-FJ) | Piutang Usaha (DPP + PPN − uang muka dipakai) · Uang Muka Pelanggan (DP pesanan yang dipakai, FIFO) · HPP per akun (harga pokok dari baris surat jalan yang dikonsumsi FIFO; bila belum dikirim, dari rata-rata saat itu) | Pendapatan per akun barang/pemetaan (DPP) · PPN Keluaran (bila PKP) · Barang Terkirim Belum Ditagih (bagian yang sudah dikirim) |
| Penerimaan Penjualan (JU-TRM) | Akun kas/bank yang dipilih · Pajak Dibayar Dimuka (potongan PPh 23 oleh klien) | Piutang Usaha (bayar + potongan) |
| Retur Penjualan (JU-RJ) | Pendapatan per akun (harga faktur) · PPN Keluaran (proporsional tarif faktur) · Persediaan (harga pokok) | Piutang Usaha (DPP + PPN retur) · HPP |
| Terima Barang (JU-TB) | Persediaan per akun (qty × harga pesanan, BARANG) | Barang Diterima Belum Ditagih |
| Faktur Pembelian (JU-FB) | Barang Diterima Belum Ditagih (harga pesanan) · Persediaan (selisih harga, bisa kredit) · Beban jasa per akun (JASA) · PPN Masukan (bila PKP) | Hutang Usaha (DPP + PPN) |
| Pembayaran Pembelian (JU-BYR) | Hutang Usaha (bayar + potongan) | Akun kas/bank yang dipilih · Hutang PPh 23 (potongan yang kita lakukan) |
| Retur Pembelian (JU-RB) | Hutang Usaha (DPP + PPN retur) · Selisih Persediaan (bila rugi) | Persediaan (harga pokok) · Beban jasa (JASA) · PPN Masukan (proporsional) · Selisih Persediaan (bila untung) |
| Penyesuaian Stok (JU-PS) | Persediaan (selisih × harga satuan; kredit bila turun) | Akun lawan: Modal (saldo awal) / Selisih Persediaan (opname) |
| Perolehan Aset (JU-AT) | Akun aset tetap | Kas/Bank atau Hutang yang dipilih (opsional) |
| Penyusutan (JU-PNY) | Beban Penyusutan (per aset) | Akumulasi Penyusutan (per aset) |
| Pelepasan Aset (JU-LPS) | Kas/Bank (harga jual) · Akumulasi Penyusutan (yang sudah disusutkan) · akun laba/rugi pelepasan bila rugi | Akun aset (harga perolehan) · akun laba/rugi pelepasan bila laba |

Semua posting terjadi **di dalam transaksi yang sama** dengan dokumen sumbernya, keterangan jurnal memuat nomor dokumen, dan `catatJurnal` menolak jurnal tidak seimbang atau ke akun kelompok. Data seed memanggil aksi server yang sama sehingga jurnal contoh identik dengan yang dibuat pengguna. Setiap dokumen menyimpan `jurnalId` jurnal otomatisnya (unik) supaya bisa dibalik saat dokumen dihapus.

### 6.2a Hapus / ubah dokumen (`src/lib/aksi/hapusDokumen.ts`, penghapus per jenis di `src/lib/hapus/`)
Tidak ada halaman *edit* dokumen transaksi — mengubah berarti **hapus lalu buat ulang**, karena satu dokumen memengaruhi stok, harga pokok rata-rata, progres dokumen induk, dan jurnal sekaligus. `hapusDokumen(jenis, id)` (hak `dokumen.hapus`, Pemilik & Admin) dalam satu `$transaction`: (1) menolak bila masih punya turunan — pesanan yang sudah dikirim/difaktur/punya uang muka, surat jalan yang fakturnya terbit setelahnya, faktur yang sudah diterima bayarannya/diretur atau bukan faktur terakhir pesanannya, faktur pembelian yang sudah dibayar/diretur, aset yang sudah disusutkan, penyusutan yang bukan periode terakhir, jurnal selain MANUAL/KAS_MASUK/KAS_KELUAR, pindah barang yang stok tujuannya sudah terpakai; (2) membalik stok dan nilai persediaan (`tambahStok`/`kurangiStok` + `ubahNilaiStok` supaya rata-rata kembali); (3) mengurangi progres `jumlahTerkirim`/`jumlahDifaktur`/`jumlahDiterima` (konsumsi baris surat jalan dilepas LIFO) dan mengembalikan uang muka yang dipakai faktur (`PemakaianUangMuka`); DP yang sudah terpakai ditolak dihapus sebelum fakturnya; (4) menghapus jurnal lewat `jurnalId`; (5) menghitung ulang status faktur/pesanan; (6) mencatat ke `LogAktivitas` (siapa, kapan, jenis, nomor) yang tampil di **Pengaturan → Log Aktivitas**. Baris SJ/TB/retur menyimpan `hargaPokok`/`hargaSatuan` saat terjadi agar pembalikan memakai nilai yang sama dengan jurnalnya.

### 6.2b Sinkronisasi buku besar (`src/lib/sinkron.ts`)
`periksaSinkron` mencocokkan saldo buku besar dengan sumber lain: Persediaan ↔ Σ stok × harga pokok; Piutang ↔ Σ (total faktur − uang muka dipakai − penerimaan − retur); Uang Muka Pelanggan ↔ Σ (DP diterima − dipakai); Hutang ↔ Σ (total faktur pembelian − pembayaran − retur); Barang Diterima Belum Ditagih ↔ Σ (diterima − difaktur) × harga pesanan; Barang Terkirim Belum Ditagih ↔ Σ (dikirim − difaktur) × harga pokok saat kirim; plus Σ debit = Σ kredit. Dipakai kartu *Integritas & Sinkronisasi* di beranda, halaman Stok per Gudang, akhir seed (gagal = seed berhenti), dan `skrip/uji-sinkron.ts` (dijalankan terakhir di CI). Selisih ≠ 0 = ada jalur yang tidak menjurnal atau menjurnal ganda — diperlakukan sebagai bug, bukan dibiarkan.

### 6.2c Laporan keuangan (`src/lib/laporan.ts`)
`saldoAkunPeriode` mengagregasi `BarisJurnal` per akun dalam rentang tanggal (`groupBy`), lalu `susunHierarki` membuat baris berjenjang dengan subtotal kelompok. **Laba Rugi** = pendapatan − beban pokok (kelompok akar yang memuat akun HPP dari pemetaan) = laba kotor, − beban lain = laba bersih. **Neraca** per tanggal: aset, kewajiban, ekuitas (akun), plus dua baris hitungan — laba tahun-tahun sebelumnya (jurnal sebelum 1 Januari tahun tanggal laporan) dan laba tahun berjalan — sehingga Aset = Kewajiban + Ekuitas tanpa jurnal penutup. Neraca Saldo memakai filter periode yang sama.

### 6.2d Pajak (`src/lib/pengaturanPerusahaan.ts`)
`PengaturanPerusahaan` (singleton) menyimpan nama, `pkp`, `tarifPpnPersen`, `terminHari`, dan empat akun pajak. `bacaTarifPpn` menolak PPN > 0 bila non-PKP; `hitungPpn` membulatkan 2 desimal; faktur menyimpan `dpp`, `ppnPersen`, `ppn`, `total = dpp + ppn`, retur menyimpan `dpp`/`ppn` proporsional tarif faktur. `potonganPajak` pada Penerimaan/Pembayaran mengurangi piutang/hutang bersama nominal bayar (dipakai `periksaSinkron`, status faktur, dan KPI). Nama perusahaan dari pengaturan yang sama tampil di sidebar.
**Ringkasan pajak & PPh Final** (`src/lib/pajak.ts`, `src/lib/aksi/pajak.ts`): `ringkasanPajak(klien, tahun, tarif)` mengagregasi per bulan dari dokumen (FJ/RJ `dpp`+`ppn`, FB/RB `ppn`, TRM/BYR `potonganPajak`) dan menghitung PPh Final = omzet × tarif (`PengaturanPerusahaan.pphFinalPersen`). `catatPphFinal(periode)` membuat jurnal `JU-PPHF` (sumber `PAJAK`; Dr `akunBebanPphFinalId` / Cr `akunHutangPphFinalId`, tanggal akhir bulan, dijaga `pastikanTahunTerbuka`) dan catatan `PphFinalBulanan` (periode unik, omzet & tarif saat dicatat); dihapus lewat `hapusDokumen("pphFinal")`. Penyetoran ke DJP = Kas Keluar biasa ke akun hutangnya.

### 6.2e Tahun buku
`PengaturanPerusahaan.tahunBuku` (kosong = tahun kalender) adalah tahun yang sedang dibuka. `ambilPengaturanPerusahaan` mengembalikannya sudah terselesaikan; `bacaPeriode(param, tahunBuku)` memakainya sebagai bawaan laporan (sampai hari ini bila tahun berjalan, selain itu sampai 31 Des) dan `FilterPeriode` membuat pintasannya. Kartu perusahaan di sidebar (`<details>`) menampilkan mata uang (tunggal, Rupiah), pemilih tahun (aksi `gantiTahunBuku`, hak `pengaturan.tulis`; daftar tahun = tahun yang punya jurnal ± 1 tahun dari sekarang), dan pintasan Laba Rugi/Neraca tahun itu. Penomoran dokumen tetap memakai tanggal transaksi.

### 6.2f Tutup buku & kunci tahun (`src/lib/tutupBuku.ts`, `src/lib/aksi/tutupBuku.ts`)
`tutupTahun(tahun)` (hak `buku-besar.tulis`): `ringkasanPenutupan` mengambil saldo tiap akun pendapatan/beban rinci tahun itu (tanpa jurnal penutup), lalu satu jurnal `JU-TUTUP` (sumber `PENUTUP`, tanggal 31 Des 23:59:59) mendebit pendapatan, mengkredit beban, dan mengkredit/mendebit Laba Ditahan (`PemetaanAkun.labaDitahanId`) sebesar laba/rugi bersih; catatan `TutupBuku` (tahun unik, laba, pengguna, jurnal). Bila tahun yang ditutup = tahun buku aktif, `tahunBuku` maju satu. `pastikanTahunTerbuka(klien, tanggal)` dipanggil `catatJurnal`, `buatJurnalSeimbang`, penyusutan, dan `hapusJurnal` (hapus dokumen) — jadi tahun yang ditutup tidak bisa menerima maupun kehilangan jurnal. `bukaKembaliTahun` menghapus jurnal penutup & catatannya. `saldoAkunPeriode(..., tanpaPenutup)`: Laba Rugi dan Neraca Saldo mengabaikan `PENUTUP`; Neraca menyertakannya (laba tahun tertutup tampil di akun Laba Ditahan, sisanya tetap dihitung dari jurnal).

### 6.2g Laporan arus kas (`src/lib/arusKas.ts`)
Metode langsung dari jurnal: semua jurnal berperiode yang punya baris akun `kasBank` diambil; untuk tiap baris **bukan** kas/bank, `kredit − debit` = kas masuk (negatif = keluar), dikumpulkan per akun lawan dan diklasifikasikan `kelasArus`: MODAL & kewajiban `2-2xxx` → pendanaan; aset `1-2xxx`/`1-3xxx` → investasi; lainnya → operasi. Perpindahan antar kas/bank saling meniadakan. Karena tiap jurnal seimbang, kas awal + Σ arus = saldo kas/bank buku besar — dicek (`cocok`) dan ditampilkan.

### 6.2h Dimensi proyek/event, LPJ, dan laporan tambahan
`Proyek` menyimpan nilai kontrak, anggaran biaya, tanggal; `proyekId` ada di Penawaran, Pesanan Penjualan, Pesanan Pembelian, dan **Jurnal**. `bacaProyekId` (`src/lib/proyek.ts`) membaca pilihan formulir; `tandaiProyek` (`akuntansi.ts`) dipanggil setiap aksi dokumen setelah jurnal otomatisnya dibuat (SJ/FJ/UM/TRM/RJ dari pesanan penjualan, TB/FB/BYR/RB dari pesanan pembelian); jurnal manual & kas menyimpan `proyekId` langsung. `saldoAkunPeriode(..., { proyekId })` → `hitungLabaRugi` per event; `hitungLabaRugiBulanan` mengelompokkan baris jurnal per bulan. `ringkasanProyek` menyusun LPJ (pesanan, DP, faktur & TOP, penerimaan, PSB/FB/BYR, beban lewat kas/jurnal, laba/rugi & kas dari jurnal bertanda event). `laporanRekanan.ts`: umur piutang/hutang per tanggal (5 keranjang) dan perubahan modal (ekuitas awal + setoran + laba − prive ± lainnya = ekuitas akhir, dicek ke neraca). `laporanPendapatan.ts`: Ringkasan Pendapatan periode (`/laporan/pendapatan`) dari baris jurnal akun PENDAPATAN tanpa jurnal penutup; per pelanggan lewat `jurnal.fakturPenjualan`/`returPenjualan` (baris tanpa keduanya, mis. kas masuk atau jurnal umum, jadi satu baris "tanpa pelanggan"), per jenis layanan memakai `susunHierarki` yang sama dengan Laba Rugi sehingga totalnya selalu sama. `basisKas.ts` (`labaRugiKas`, `labaRugiKasBulanan`): sudut pandang kas untuk Laba Rugi (bawaan `basis=kas`), Ringkasan Pendapatan, dan tren beranda; membaca jurnal yang menyentuh kas/bank seperti Arus Kas, mengalokasikan kas dari pelanggan ke akun pendapatan menurut baris faktur/pesanan (PPN dipisah sebagai titipan), mengelompokkan kas operasi lain per akun lawan; surplusnya = arus kas operasi. `pajak.ts` membaca omzet bruto usaha dari buku besar (akun pendapatan minus kelompok `diskonPenjualan` dan `pendapatanLain` di `PemetaanAkun`). `verifikasi.ts` + `<FormulirAksi verifikasi>` + `DialogVerifikasi`: dialog ringkasan isian & peringatan sebelum simpan. `flagshipStandar.ts`: data induk tiket/sponsor/booth + Pelanggan Umum, diterapkan bersama bagan akun. Kebijakan lengkap di `KEBIJAKAN-AKUNTANSI.md`. `sdm.ts` + `aksi/sdm.ts`: Siklus SDM/Penggajian — `Karyawan` diperluas (jabatan, status, gajiPokok, tunjangan, akunBebanId opsional); `Penggajian`/`BarisPenggajian` satu dokumen per periode (bulan) mencakup beberapa karyawan; akun bawaan (Beban Gaji Pokok, Beban Tunjangan, Hutang Potongan Gaji) lewat `PemetaanAkunTambahan` (kunci `bebanGaji`/`bebanTunjangan`/`hutangPotonganGaji`) dengan fallback ke akun standar 5-2100/5-2500/2-1310; jurnal `PENGGAJIAN` dibangun manual (seperti Prive/PPh Final) karena butuh tanggal & sumber sendiri, bukan lewat `catatJurnal` generik. Tidak ada kode tambahan di laporan: karena jurnalnya menyentuh akun Beban dan Kas/Bank biasa, otomatis terhitung di Laba Rugi, Arus Kas, dan Laba Rugi Basis Kas.

### 6.2i Impor mutasi & rekonsiliasi kas/bank (`src/lib/mutasiBank.ts`, `src/lib/aksi/rekonsiliasi.ts`)
`bacaMutasi` membaca CSV/TSV (pembatas otomatis, kutip) atau HTML (tabel dengan baris terbanyak), memetakan tajuk ke kolom (`petakanKolom`, bisa ditimpa manual), membaca tanggal & angka berbagai format, dan mengabaikan baris yang tidak terbaca dengan alasan. Kolom Debit/Kredit dibaca menurut **sudut pandang**: rekening koran (Kredit bank = uang masuk) atau sudut buku (Debit = uang masuk), dideteksi dari pergerakan kolom Saldo bila tidak dipaksa; hasilnya selalu disimpan dari sudut buku (`masuk` = Dr akun kas/bank, `keluar` = Cr). `imporMutasi` menyimpan `MutasiBank` per akun kas/bank dengan `sidik` (hash akun+tanggal+nominal+keterangan) unik → impor ulang tidak menggandakan. `cocokkanOtomatis` memasangkan mutasi ↔ `BarisJurnal` akun yang sama (nominal & arah sama, tanggal terdekat dalam toleransi) dan mengisi `rekonsiliasiPada`; `cocokkanManual`/`lepasCocok`/`tandaiBarisCocok` untuk sisanya. Halaman rekonsiliasi menghitung saldo buku, selisih waktu (di buku belum di rekening / sebaliknya), saldo rekening seharusnya, dan membandingkannya dengan saldo rekening koran terakhir yang diimpor.

### 6.2j Prive, pemetaan akun tambahan, dan nego harga
`buatPrive` (`src/lib/aksi/prive.ts`) mencatat pengambilan pribadi pemilik: jurnal `PRV` sumber `PRIVE` (Dr akun prive [MODAL] / Cr kas-bank), tabel `Prive` (nomor `PRV`, pemilik, akun, jumlah), bisa dihapus lewat `hapusDokumen("prive")`. `hitungLaporanPrive` (`src/lib/laporanPrive.ts`) mengelompokkan per pemilik untuk Laporan Prive. Akun prive bawaan dibaca dari **pemetaan akun tambahan** (`PemetaanAkunTambahan`: `kunci` slug dari label, `akunId`), yang bisa ditambah/diganti/dihapus di Pengaturan → Pemetaan Akun oleh pemegang `pemetaan.tulis` (Admin ke atas); modul lain membaca dengan `akunPemetaanTambahan(db, kunci)`.
Harga: `Barang.hargaJual` (harga jual/markup) dan `Barang.hargaMinimum` (batas nego, 0 = tanpa batas). `periksaHargaNego` di `src/lib/penjualan/isianDokumen.ts` (dipanggil `buatPenawaran` dan `buatPesanan`) menolak harga di bawah harga jual bila pengguna tidak punya `harga.nego`, dan di bawah harga minimum bila bukan Pemilik/Superadmin; `EditorBarisBarang` mengunci isian harga tanpa hak dan menampilkan petunjuk batas nego. Stok per Gudang menampilkan harga jual dan margin (Rp, %) di kanan harga pokok.
Rekonsiliasi kas/bank: `cocokkanOtomatis` menandai `MutasiBank.perluPerhatian` bila tanggal mutasi dan tanggal jurnal berbeda; halaman menampilkan kotak centang hanya untuk mutasi tersebut, `konfirmasiPerhatian` menyimpan `dikonfirmasiPada`; cocok manual dianggap sudah dicek; lepas cocok menghapus tanda.

### 6.3 Uang & kuantitas (`src/lib/uang.ts`)
`uang()` membulatkan ke 2 desimal half-up; `bacaUang()` memvalidasi isian form (wajib, angka valid, tidak negatif, default > 0); `jumlahkan`/`kali` mengembalikan Decimal. Perbandingan status (mis. lunas) memakai `.gte()`, bukan `>=` float.

### 6.4 Otentikasi & hak akses (`src/lib/otentikasi.ts`, `src/lib/hakAkses.ts`, `src/proxy.ts`)

Tanpa pustaka luar dan tanpa kunci rahasia di `.env`:

- **Kata sandi**: scrypt (Node `crypto`) dengan garam acak 16 byte per pengguna, disimpan sebagai `scrypt$garam$hash`; aturan minimal 8 karakter berisi huruf & angka.
- **Sesi berbasis basis data**: saat masuk dibuat token acak 256-bit; cookie `sesi_ac` (httpOnly, SameSite=Lax, 30 hari) menyimpan tokennya, tabel `Sesi` menyimpan SHA-256-nya. Mencabut sesi = menghapus barisnya — dipakai saat keluar, ganti kata sandi (semua perangkat lain keluar), akun dinonaktifkan, atau peran diubah.
- **Tiga lapis pemeriksaan**:
  1. `proxy.ts` — hanya melihat *ada/tidaknya* cookie: tanpa cookie → `/masuk?kembali=…` (juga menahan prefetch), `/api/*` → 401. Tidak menyentuh DB.
  2. `(aplikasi)/layout.tsx` — `penggunaSaatIni()` (di-`cache` per render): token dicocokkan ke tabel, kedaluwarsa & `aktif` dicek → kerangka dipasang dengan identitas pengguna, atau dialihkan ke `/masuk`.
  3. **Setiap halaman** memanggil `wajibHak("modul.lihat")` dan **setiap aksi server** memanggil `wajibHakAksi("modul.tulis")` sebagai pernyataan pertama. Halaman mengalihkan ke `/tanpa-akses`; aksi melempar galat yang tampil di formulir (isian tidak hilang).
- **Hak per dokumen** (`hakAkses.ts`, boleh diimpor komponen client): `DOKUMEN_HAK` mendaftar 22 jenis dokumen dengan aksi `lihat`/`buat`/`hapus` (mis. `faktur.buat`, `pengiriman.hapus`), ditambah 13 hak modul (`data-induk.lihat|tulis`, `persediaan.lihat`, `buku-besar.lihat|tulis`, `pengaturan.tulis`, `pengguna.kelola`, `log-aktivitas.lihat`, `rekonsiliasi.lihat|tulis`, `harga.nego`, `pemetaan.tulis`, `hak-akses.kelola`). `HAK_BAWAAN` per peran: Superadmin (admin IT) & Pemilik penuh, setara, dan tak bisa dikurangi (`PERAN_TERTINGGI`); Admin = semua dokumen, laporan, rekonsiliasi, data induk, log — tanpa `pengaturan.tulis`, `pengguna.kelola`, `buku-besar.tulis`, `hak-akses.kelola` (batasnya diatur Pemilik); Kasir (peran lama, tidak bisa dipilih untuk pengguna baru) = dokumen penjualan/pembelian/kas (lihat & buat) + data induk, tanpa laporan dan tanpa `harga.nego` (hanya Admin); Gudang = SJ/TB/stok. **Penyesuaian** disimpan di tabel `HakAksesPeran` (peran, hak, boleh) hanya sebagai selisih dari bawaan; `penggunaSaatIni` menghitung `hak` efektif tiap permintaan (`hitungHak`) sehingga perubahan di Pengaturan › Hak Akses langsung berlaku. `punyaHak(sesi, hak)` memakai hak efektif; `punyaHak(peran, hak)` memakai bawaan. Menghapus dokumen memakai `HAK_HAPUS[jenis]` (jurnal menurut sumbernya). Sidebar, menu Transaksi Baru, dan tombol aksi di daftar disaring dengan `punyaHak` — itu kenyamanan, bukan pengaman.
- **Kelola pengguna** (`/pengaturan/pengguna`): identitas masuk = **nama pengguna** (`Pengguna.namaPengguna`, unik, huruf kecil; email hanya kontak opsional); Admin tidak bisa menyentuh akun Superadmin/Pemilik; peran/status akun sendiri tidak bisa diubah; minimal satu Superadmin/Pemilik aktif harus tersisa; hapus akun melepas tautan `Karyawan.penggunaId` (riwayat transaksi tidak terhapus).
- **Lupa kata sandi** (`PermintaanAturUlang`): `/lupa-kata-sandi` (publik) membuat permintaan MENUNGGU tanpa membocorkan keberadaan akun dan tanpa menggandakan permintaan terbuka; `buatTautanAturUlang` (hak `pengguna.kelola`, akun tingkat tertinggi hanya oleh tingkat tertinggi) membuat token acak 24 byte + kedaluwarsa 24 jam (status TAUTAN) yang ditampilkan di halaman Pengguna untuk diserahkan langsung; `/atur-ulang/[token]` (publik) memverifikasi token lalu `pakaiTautanAturUlang` mengganti hash, menghapus token (SELESAI), mencabut semua sesi, dan membuat sesi baru. `tolakPermintaanAturUlang` → DITOLAK; atur ulang manual oleh admin menutup permintaan terbuka. Semua tercatat di `LogAktivitas`. `proxy.ts` mengecualikan `/lupa-kata-sandi` dan `/atur-ulang`.
- **Skrip regresi** memanggil aksi server tanpa HTTP; `cookies()` melempar galat di luar permintaan, dan `penggunaSaatIni` mengembalikan pengguna sintetis Pemilik hanya bila `UJI_TANPA_SESI=1` **dan** `NODE_ENV !== "production"`.


### 6.5 Perusahaan dan lingkup (`src/lib/perusahaan.ts`, `src/lib/aksi/perusahaan.ts`)
Enam perusahaan (`ID_PERUSAHAAN_STANDAR`: `utama` = DPRO, `tapussa`, `smara`, `bonanova`, `sahara`, `nawasena`) dibuat migrasi `20261109160000_lebur_hka`; semua data lama milik `utama`. Lingkup aktif disimpan di `Sesi.perusahaanAktifId` (null = gabungan) lewat `simpanLingkupSesi`/`aturPerusahaanAktif`; gabungan butuh hak `perusahaan-gabungan.lihat` (bawaan tanpa Kasir, Kru, Guest). Halaman membaca `lingkupPerusahaan()` lalu menyaring dengan `saringPerusahaan(id)` (gabungan = tanpa saringan) atau `saringMilikAtauBersama` untuk data induk yang boleh bersama (akun, gudang, jasa: `perusahaanId` null). Dokumen awal memakai `perusahaanDokumenBaru(fd)` (isian formulir, kalau kosong lingkup aktif, ditolak di gabungan); dokumen lanjutan memakai `perusahaanDariInduk`. `pastikanGudangMilik`, `pastikanBarangMilik`, `pastikanKaryawanMilik`, dan `pastikanAkunMilik` menolak rujukan milik perusahaan lain. `catatJurnal` wajib menerima `perusahaanId`; pembungkus di `akuntansi.ts` membaca perusahaan dokumen. Transaksi Antar Perusahaan (`aksi/antarPerusahaan.ts`, nomor AP) membuat dua jurnal JU-AP bersumber `ANTAR_PERUSAHAAN` dengan akun dari `akunAntarPerusahaan` (1-1750/2-1550 atau pemetaan tambahan); `saldoAntarPerusahaan` mengisi catatan selisih di laporan gabungan (tanpa eliminasi). Penyusutan, penilaian kurs, PPh Final, dan tutup buku menghasilkan satu jurnal per perusahaan. Pengaturan › Perusahaan (`/pengaturan/perusahaan`, `[id]`, `baru`, `dokumen`, `kop`, `integritas`) mengelola identitas, pajak, format nomor, kop, arsip, dan `periksaSinkron` per perusahaan. Kebijakannya: `KEBIJAKAN-AKUNTANSI.md` 8d sampai 8f.

### 6.6 Dokumen penjualan, nomor cetak, dan termin
Folder `src/lib/penjualan/` memegang aturan bersama: `isianDokumen.ts` (teks, tanggal, kop, baris, nego), `nilaiDokumen.ts` (diskon, fee, ringkasan), `barisFaktur.ts` (sisa pesanan, surat jalan, prorata), `barisRetur.ts`, dan `salinDokumen.ts` (kolom warisan, tampilan, log) (nego baris lewat `periksaHakBarisBebas` dan `periksaHargaNego`, urutan kunci penjualan). `nilaiBaris.ts` menghitung nilai baris (jumlah × frekuensi × harga, satu kali pembulatan), `hitungDokumenKlien.ts` versi kliennya. `aksi/dokumenPenjualan.ts` berisi ubah penawaran, ubah status komersial, ubah tampilan cetak (`KOLOM_TAMPILAN`), rencana termin (`rencanaTermin.ts`), terbit dan batal tagihan termin, pengaturan dokumen, dan format nomor. `nomorCetak.ts` mengisi pola per perusahaan dan jenis (`alokasiNomorCetak` saat jurnal faktur dicatat, kunci penasihat per deret). Halaman detail ada di `/penjualan/{penawaran|pesanan|faktur|uang-muka|penerimaan}/[id]` beserta `/tampilan` dan `/termin`. Urutan kunci: stok, baris pesanan urut id (`kunciBarisPesananPenjualan`, FOR NO KEY UPDATE), kepala pesanan, baris SJ urut id. Konsumsi SJ dicatat di `KonsumsiSuratJalan` dan dibalik persis saat faktur dihapus; `periksaKonsumsiSj` tampil di halaman Integritas.

### 6.7 Cetak PDF (`src/lib/cetak/`, `src/lib/pdf/`)
Mesin kanvas dan tabel di atas pdfkit (`cetak/mesin`), tata letak per gaya (`cetak/tataLetak`: D'Pro invoice dan proposal, HKA standar, minimal, bermerek, event, surat, dua gaya kwitansi), data dari `dataCetakPenjualan.ts` dan `cetak/dariDataPenjualan.ts`, terbilang, format angka, dan kop (`cetak/kop.ts`). Format angka bawaan semua tata letak adalah titik (`Rp 80.483.260`, sen memakai koma: `Rp 1.234,50`) lewat `GAYA_ANGKA_BAWAAN`; koma Figma (`80,483,260`) hanya dipakai bila dipilih di template per jenis dokumen. Rute: `GET /cetak/[jenis]/[id]` (penawaran, faktur, kwitansi, kwitansi-dp, tagihan-termin; `?unduh=1` untuk lampiran unduhan), `GET /cetak/proyek/[id]/keuangan`, `GET /cetak/contoh/[kopId]`, `GET /cetak/aset-bawaan/[gaya]/[slot]`, dan `POST /api/cetak/kop/[kopId]/aset` (unggah gambar kop). Setiap rute memeriksa sesi dan `HAK_CETAK_PENJUALAN`; `dataCetakUntukPengguna` menyembunyikan bagian yang tidak boleh dilihat pembaca. Simpan ke lampiran lewat `aksi/pdfPenjualan.ts` dan `aksi/laporanKeuanganProyek.ts`; PDF yang disimpan tidak pernah bertanda tangan. Log `CETAK` dicatat untuk unduhan dan cetakan bertanda tangan. `next.config.ts` memasang `serverExternalPackages: ["pdfkit"]` dan `outputFileTracingIncludes` untuk `/cetak/**`, `/api/cetak/**`, `/penjualan/**`, `/proyek/**`; prefiks baru yang merender PDF wajib ditambahkan di sana, kalau tidak font Carlito dan PNG kop tidak ikut `.next/standalone`.

### 6.8 CRM (`src/lib/crm.ts`, `src/lib/aksi/crm.ts`)
Model `Lead`, `TahapLead`, `AktivitasLead`, `TindakLanjut`, dan pengaturan sumber per perusahaan. Rute `/crm` (mengalihkan ke dasbor), `/crm/dasbor`, `/crm/lead` (`baru`, `[id]`, `[id]/ubah`, `[id]/konversi`), `/crm/pipeline` (papan `Kanban`), `/crm/tindak-lanjut`, `/crm/pengaturan`. Hak `lead.*`, `tindak-lanjut.*`, `pengaturan-crm.ubah`. Konversi membuat pelanggan (kode `PLG-tahun-urut`, deteksi nama mirip) lalu penawaran dengan `?leadId=`. Pengingat tindak lanjut diperiksa malas oleh `pengingat.ts` saat lonceng dimuat.

### 6.9 Keuangan proyek (`keuanganProyek.ts`, `bagiHasil.ts`, `jurnalMitra.ts`, `kategoriAnggaran.ts`, `sinkronAnggaran.ts`)
`/proyek` dan `/proyek/[id]` (hak `proyek.lihat`), `/proyek/keuangan` dan `/proyek/[id]/keuangan` (hak `anggaran-proyek.lihat`) dengan tab ringkasan, anggaran, biaya, pendapatan, mitra, dan bagi hasil; dokumen mitra di `/proyek/[id]/keuangan/talangan/[dokId]` dan `/bayar/[dokId]`. `hitungRingkasanKeuangan` membaca realisasi dari jurnal bertanda proyek lewat pemetaan akun beban ke kategori; `hitungBagiHasil` menjalankan urutan modal kembali, nominal tetap, lalu persen. Jurnal JU-TLM dan JU-BYM bersumber `MITRA_PROYEK` dibuat `postingTalanganMitra`/`postingPembayaranMitra` saat disetujui (atau saat dibuat bila persetujuan mati). Urutan kunci: baris dokumen, lalu `kunciBarisMitra`, dan `kunciBarisProyek` memakai FOR NO KEY UPDATE. Hapus proyek (`hapusProyek` di `aksi/dataInduk.ts`) mengunci pesanan lalu penawaran ber-proyekId dengan FOR UPDATE urut id, baru baris Proyek FOR UPDATE, lalu mitra FOR UPDATE SKIP LOCKED; FOR NO KEY UPDATE di sini terbukti membentuk kebuntuan dengan `buatPengiriman`. Galat kunci (40P01, 40001, 55P03, P2034, P2028) diterjemahkan `galatProyekDipakai` lewat `kodeSqlState` menjadi "Proyek masih dipakai". Kebijakannya: `KEBIJAKAN-AKUNTANSI.md` 8i.

### 6.10 Pemasaran (`pemasaran.ts`, `konten.ts`, `desain.ts`, `iklan.ts`)
`/pemasaran/konten` (kalender, papan, daftar; laci `?konten=`), `/pemasaran/desain` (papan dan daftar tugas; laci `?tugas=`), `/pemasaran/iklan` (kampanye, `[id]`, `baru`, `[id]/ubah`). Status konten dan tugas berpindah lewat fungsi `terapkanStatus*` yang mengunci baris dan memeriksa jalur sah; persetujuan konten oleh pemegang `konten.setujui` (konten Disetujui yang dimundurkan ke Ide atau Draf kehilangan persetujuannya dan harus diajukan lagi), tinjauan desain oleh `tugas-desain.setujui`. Laporan iklan satu baris per kampanye per tanggal, metrik turunan dihitung `turunanMetrik`. Jenis dan pilar konten per perusahaan disimpan di `PengaturanPemasaran` dan diatur di `/pengaturan/daftar-pilihan`. Halaman itu juga menanam editor Sumber lead (aksi dan hak `pengaturan-crm.ubah` dari Pengaturan CRM) dan Seksi baris dokumen (aksi `simpanPengaturanDokumenPenjualan`, hak `pengaturan.tulis`; isian dokumen lain dikirim ulang lewat isian tersembunyi karena aksinya menyimpan semua bawaan sekaligus).

### 6.11 Berkas (`src/lib/lampiran/`, `src/lib/aksi/berkas.ts`)
Metadata di `Berkas`, isi di `IsiBerkas` (PostgreSQL, ikut `pg_dump`), sepuluh `FolderBerkas` bawaan. Unggah lewat `POST /api/berkas` (sesi, Origin terhadap `X-Forwarded-Proto` dan Host, Content-Length, lalu badan dibaca dengan batas `BATAS_PERMINTAAN_UNGGAH`; satu berkas paling besar 25 MB), unduh lewat `GET /api/berkas/[id]`, tautan bagi publik `GET /b/[token]` (token disimpan hash-nya, kedaluwarsa 1, 7, atau 30 hari, paling banyak `MAKS_TAUTAN_AKTIF` per berkas). Kedua rute `/api/berkas` dan `/api/cetak` dikecualikan dari matcher `src/proxy.ts`. Siapa melihat apa ditentukan satu tempat, `syaratBerkasTerlihat` (folder terbatas, akses per proyek `AksesBerkasProyek`, lampiran modul menurut `hakLihat` jenisnya di `JENIS_LAMPIRAN`, slot tanda tangan kop); setiap jalur yang menyajikan isi wajib lewat `ambilBerkasTerlihat`. Lampiran di halaman modul memakai komponen `LampiranBerkas`.

### 6.12 Notifikasi dan log (`notifikasi.ts`, `notifikasiPersetujuan.ts`, `pengingat.ts`, `log.ts`)
`kirimNotifikasi` menulis `Notifikasi` per penerima di dalam transaksi pemanggilnya (tautan wajib internal, `tautanInternal`); `GET /api/notifikasi` memuat isi lonceng dan menjalankan pengingat malas (tindak lanjut, faktur jatuh tempo; jeda 60 detik, paling banyak 50). Notifikasi persetujuan ditulis di dalam SAVEPOINT supaya kegagalannya tidak membatalkan persetujuan. `catatAktivitas` menulis `LogAktivitas` dengan `modul`, `entitasId`, `perusahaanId`, dan `meta`; halaman Log Aktivitas menyaring per modul, aksi, pengguna, perusahaan, dan tanggal (`syaratSaringanLog`), dan `syaratLogTerlihat` menyembunyikan log modul yang tidak boleh dilihat pembaca. Log lama tanpa perusahaan tampil di semua lingkup. Alur lupa kata sandi kini memberi tahu Superadmin, Pemilik, dan Admin yang memegang hak `pengguna.kelola` lewat lonceng (judul "Permintaan atur ulang kata sandi", menaut `/pengaturan/pengguna`, galatnya hanya dicatat di log server), dan setiap pengguna tetap bisa mengganti kata sandinya sendiri di Profil.

### 6.13 Peran, menu, dan beranda per tab (`hakAkses.ts`, `menu.ts`, `beranda.ts`)
Tiga peran pemasaran (SOSMED, IKLAN, DESAINER) dan kolom `Pengguna.peranTambahan` (hanya `PERAN_TAMBAHAN_BOLEH`); hak efektif = gabungan bawaan peran utama dan tambahan, lalu penyesuaian `HakAksesPeran`. Data menu dipindah dari `BilahSamping.tsx` ke `src/lib/menu.ts` (`GRUP_OPERASIONAL`, `GRUP_PERSEDIAAN`, `GRUP_DATA_INDUK`, `TAUTAN_PENGATURAN`, `TAUTAN_ATAS`), dan `menuTerlihat` menyaringnya per hak; `uji-menu` membandingkan menu peran lama dengan salinan menu sebelum peleburan. Beranda dibagi tab (`TAB_BERANDA`): Keuangan (`beranda-keuangan.lihat`), Tugas Saya (`lead.ubah`, `konten.ubah`, atau `tugas-desain.ubah`), Penjualan & CRM (`lead.lihat`), Pemasaran (`konten.lihat`, `tugas-desain.lihat`, atau `kampanye.lihat`), Keuangan Proyek (`anggaran-proyek.lihat`), dan Sistem (`pengguna.kelola` dan `log-aktivitas.lihat`). Tab dipilih lewat `?tab=`; tab tanpa hak tidak dirender. Setiap tautan panel berada di kartu yang dijaga hak sama dengan `wajibHak` halaman tujuannya (misalnya `TAUTAN_MENUNGGU` di `PanelSaya`).

### 6.14 Pencarian global (`src/lib/cariGlobal.ts`, `/cari`)
`/cari` menjalankan 16 kueri lama (dokumen, rekanan, barang, akun) yang tetap lintas perusahaan, masing-masing hanya bila pembaca punya hak lihat modulnya; penawaran, faktur, dan penerimaan dicari lewat `syaratNomorDokumen` (nomor internal atau nomor cetak) dan menaut ke halaman detail. Kartu "Pekerjaan & Berkas" memanggil `cariPekerjaan(pengguna, q, perusahaanId)`: kelompok Proyek (salah satu `proyek.lihat`, `rekonsiliasi.lihat`, `data-induk.lihat`, tautan lewat `tautanProyekCari`), Dokumen mitra (per hak talangan dan pembayaran), Lead (`lead.lihat`), Konten, Tugas desain, Kampanye (per hak lihat), Berkas (`berkas.lihat` dan `syaratBerkasTerlihat`), dan Perusahaan (semua pengguna, tombol "Jadikan lingkup aktif"). Kelompok baru mengikuti lingkup aktif, minimal 2 karakter (`MIN_KATA_CARI`), paling banyak 10 hasil per kelompok (`BATAS_CARI`). Kata kunci dinormalkan sekali dengan `normalkanKataCari` (elemen pertama bila larik, tanpa byte NUL, paling panjang 100 karakter). Jalur pencarian baru meloloskan `%` dan `_` lewat `loloskanWildcard`, jadi keduanya dicocokkan apa adanya. Kueri lama `/cari` selain nomor penawaran, faktur, dan penerimaan sengaja tidak diubah, sehingga di sana `%` dan `_` tetap berlaku sebagai wildcard SQL seperti sebelum peleburan (tanpa kebocoran, karena hak tetap diterapkan).

### 6.15 Komponen UI bersama yang perlu diketahui
- `Laci` (`src/komponen/ui/Laci.tsx`), panel samping untuk konten, tugas desain, dan sejenisnya. Laci dipasang ke `document.body`, saudara-saudaranya dibuat `inert` selama terbuka, Tab dan Shift+Tab berputar di dalamnya, dan fokus pindah ke judul saat isi berganti. Escape, klik lapisan, dan tombol Tutup memeriksa isian yang sudah diubah; bila ada, muncul dialog "Ada isian yang belum disimpan. Tutup laci dan buang perubahannya?" dengan pilihan "Lanjut mengisi" dan "Buang perubahan". Event keyboard yang asalnya di luar panel (dialog portal seperti pratinjau gambar) tidak direbut laci.
- Saluran pesan sukses: `FormulirAksi` mengirim `pesanSuksesHalaman` ke saluran tempat ia berada (`SaluranPesanSukses` di `PesanSuksesHalaman.tsx`), dan `<PesanSuksesHalaman />` hanya menampilkan pesan salurannya sendiri. `LampiranBerkas` memakai saluran per kartu, jadi "Berkas dipindah ke Sampah." hanya tampil di kartu yang bersangkutan. Pemakai di luar penyedia memakai saluran kosong seperti semula.
- `Kanban` (`src/komponen/ui/Kanban.tsx`) dipakai pipeline CRM, papan konten, dan papan desain; dialog alasan dirender lewat portal ke `document.body`.

---

## 7. Siklus hidup satu request (form → DB → layar)

```mermaid
sequenceDiagram
    participant U as Browser
    participant AF as FormulirAksi (client)
    participant SA as xxxForm (server action)
    participant RF as jalankanFormulir
    participant X as xxx (logika bisnis)
    participant DB as PostgreSQL

    U->>AF: submit form (fieldset dinonaktifkan, aria-busy)
    AF->>SA: useActionState → (prevState, dataFormulir)
    SA->>RF: jalankanFormulir(() => xxx(dataFormulir))
    RF->>X: jalankan
    X->>DB: wajibHakAksi: cookie sesi → tabel Sesi → peran berhak?
    X->>X: parse & validasi (bacaUang, bacaBaris, aturan qty)
    X->>DB: nomorDokumenBerikutnya, $transaction { dokumen + stok + jurnal }
    alt sukses
        X-->>RF: redirect("/…") (throw NEXT_REDIRECT)
        RF-->>U: unstable_rethrow → navigasi ke daftar (revalidatePath)
    else gagal validasi / DB
        X-->>RF: throw Error / PrismaError
        RF-->>AF: return { error: "pesan manusiawi" }
        AF-->>U: tampilkan banner merah di dalam form, isian aktif lagi
    end
```

Mengapa dua versi action (`buatFaktur` dan `buatFakturFormulir`)? Di production Next.js **menyamarkan** pesan error yang dilempar server action (anti-bocor data). Satu-satunya cara pesan validasi sampai ke user adalah **mengembalikannya sebagai keadaan**. Versi tanpa akhiran `Form` tetap dipakai skrip regresi (yang justru ingin exception).

Halaman **daftar** adalah Server Component: `wajibHak` → `bacaParamDaftar(searchParams)` → `count` + `findMany({ where, skip, take })` langsung ke Prisma, tanpa lapisan API; `<KontrolDaftar>` merender kotak cari (`<form method="get">`) dan tautan halaman — semuanya tanpa JavaScript klien. `revalidatePath` di aksi membuat daftar segar setelah redirect. Halaman **buat** memuat opsi (pelanggan, barang, gudang) di server dan menyerahkan isian dinamis ke komponen client yang menyimpan baris sebagai JSON di `<input type="hidden" name="baris">`. Halaman **ubah** data induk (`/data-induk/[entitas]/[id]`) memakai `FormulirDataInduk` yang sama dengan form tambah, diisi nilai awal.

Boundary: `error.tsx` (kegagalan render, tombol coba lagi), `not-found.tsx` (404 mandiri, juga untuk `notFound()` dari entitas yang tidak dikenal), `loading.tsx` (kerangka saat navigasi), `tanpa-akses` (peran tidak berhak).

---

## 8. Antarmuka

Tampilan mengikuti design system **"Precision Ledger"** dari paket Stitch (`DESIGN.md` + 2 layar contoh: Beranda dan form Faktur). Implementasinya ada di `src/app/globals.css` (token & kelas komponen) dan `src/komponen/{KerangkaAplikasi,BilahSamping,BilahAtas,PenyusunFaktur,ui/*}`.

- **Token:** kanvas `#f8fafc`; kartu putih `rounded-2xl` border `slate-200/70` + bayangan sangat halus; Inter (teks), Hanken Grotesk (judul), JetBrains Mono (angka & nomor dokumen, `tabular-nums`). Sinyal finansial: emerald = kredit/lunas, rose = debit/jatuh tempo, amber = draft/menunggu, blue = aksi/aktif.
- **Kelas komponen** (dipakai semua halaman, bukan utility per elemen): `.kartu`/`.kartu-tabel`/`.kepala-kartu`/`.ubin`, `.tombol` + `tombol-utama|aksen|garis|lembut|bahaya|kecil`, `.isian`/`.isian-kecil`/`.label`/`.petunjuk`/`.bidang`, `.tabel` (header uppercase 11px, baris 40px, hover) / `.tabel-polos`, `.lencana-*`, `.lencana-dokumen`, `.angka`/`.mono`/`.teks-label`. Komponen kecil: `NomorDokumen` (lencana prefix + nomor mono), `LencanaStatus`, `Ikon` (Material Symbols), `KontrolDaftar` (cari + paginasi).
- **Kerangka:** `KerangkaAplikasi` (client, menerima `pengguna` dari layout) = `BilahSamping` tetap 16rem di desktop / *drawer* di mobile + `BilahAtas` lengket (pencarian ⌘K → `/cari`, menu "Transaksi Baru", menu akun: nama, peran, Profil, Keluar) + `<main max-w-7xl>`. Halaman `/masuk` dirender tanpa kerangka (grup rute `(publik)`).
- **Navigasi:** tautan atas (Beranda, Persetujuan, Berkas, Proyek & Event), lalu tiga bagian yang bisa dilipat: **Operasional** (Penjualan, CRM, Pemasaran, Pembelian, Persediaan), **Keuangan** (Kas & Bank, Buku Besar, Laporan, Rekonsiliasi, Aset Tetap), dan **Administrasi** (SDM, Data Induk, Pengaturan). Susunannya ada di `SUSUNAN_BAGIAN` (`src/lib/menu.ts`). Operasional terbuka sejak awal, dua lainnya terlipat, dan pilihan lipat pengguna disimpan di `localStorage`. Setiap tautan punya `hak`; grup dan bagian yang tak punya tautan tersisa untuk peran itu disembunyikan. Accordion satu-terbuka; grup dan bagian yang memuat halaman aktif terbuka otomatis (keadaan di-reset via `key={pathname}` tanpa `useEffect`); panel terlipat tetap ada di HTML dengan atribut `hidden`; sub-menu menampilkan kode dokumen (PNW, PSJ, SJ, …).
- **Beranda & form Faktur** dibangun ulang mengikuti layar Stitch dengan data sungguhan: KPI (piutang, utang, kas & bank, nilai persediaan), pipeline PNW→PSJ→SJ→FJ→TRM, transaksi terbaru gabungan, neraca saldo cepat, peringatan stok, status penyusutan; `PenyusunFaktur` menampilkan ringkasan finansial, **preview jurnal otomatis** (dari pemetaan akun), dan guardrails secara live saat qty diubah.
- **Ikon:** Material Symbols Outlined di-self-host (`src/app/fonts/…woff2`) lewat `next/font/local` — tidak ada request ke Google saat runtime. File-nya sudah di-**subset** ke ±47 ikon yang dipakai (< 50 KB, dari 3,9 MB) dengan `skrip/subset-font-ikon.sh` (pyftsubset; ligatur `rlig/rclt` dipertahankan agar `<span>home</span>` tetap jadi ikon). Menambah ikon baru = jalankan ulang skrip itu.
- **Responsif:** form `grid-cols-1 md:grid-cols-2`; elemen lebar penuh `md:col-span-2`; setiap tabel dalam `.kartu-tabel > .bungkus-tabel` (scroll horizontal di HP, halaman tidak ikut melebar).
- **Tema:** satu tema terang (`color-scheme: light`) sesuai DESIGN.md; dark mode sengaja tidak didukung.

---

## 9. Data uji & regresi

- `prisma/seed.ts` — 4 pengguna, bagan akun standar EO/WO, lalu **satu alur cerita** 20 tahap berlatar usaha event (klien PT Cahaya Nusantara, vendor CV Sinar Dekorasi, merchandise lanyard/stiker/goodie bag, aset sound system) yang menyentuh semua halaman: penawaran draft → dikonversi → pesanan → 2 pengiriman → faktur → 2 penerimaan → retur; restock via pembelian penuh; modal awal, setor bank, bayar sewa; aset + satu penyusutan. Angka akhirnya deterministik (mis. stok Lanyard 127, Kas 6.500.000) sehingga mudah dicek manual.
- `prisma/reset.ts` — hapus semua tabel dalam urutan aman FK.
- `skrip/uji-penjualan*.ts` — memanggil action **sungguhan** dengan `FormData`, memverifikasi stok/status/saldo, lalu membersihkan datanya sendiri (jurnal dihapus berdasarkan waktu mulai test, bukan memo). Suite `pengaman` khusus menguji penolakan: stok kurang, qty melebihi pesanan/faktur/retur, bayar berlebih, faktur lunas, presisi desimal (3×0,1 = 0,3), dan constraint DB.

---

## 10. Operasional

- **DB lokal:** `~/Cooking/PostgreSQL/pgctl.sh start|stop|status`; database `produksia`; koneksi di `.env` (`DATABASE_URL`, tidak di-commit). Tidak ada rahasia lain.
- **Pemasangan awal:** basis data tanpa pengguna → `/masuk` menampilkan formulir pembuatan akun Pemilik pertama. Data contoh (`seed.ts`) membuat 6 akun (`superadmin`, `owner`, `owner2`, `admin`, `kasir`, `gudang`; kata sandi = nama peran + `123`, lihat README).
- **Menjalankan setelah menarik kode baru atau memindahkan folder:** `npm run dev` dan `npm start` otomatis menjalankan `npm run migrasi` (migrasi + generate Prisma Client) lebih dulu, jadi skema basis data sinkron dengan kode. `npm run build` hanya membangkitkan Prisma Client. Kalau folder proyek atau PostgreSQL dipindahkan, hentikan dulu `npm run dev` dan `pgctl.sh stop`, pindahkan, lalu `pgctl.sh start` dan `npm run dev` dari lokasi baru — server yang masih berjalan dari lokasi lama akan gagal memuat halaman ("Halaman ini gagal dimuat").
- **Ubah skema:** edit `prisma/schema.prisma` → `npx prisma migrate dev --name … --config prisma7.config.ts` → **restart `npm run dev`** (Turbopack tidak memuat ulang Prisma Client yang di-generate ulang; gejalanya `Cannot read properties of undefined (reading 'findMany')`). Constraint yang tidak didukung Prisma (mis. `CHECK`) ditulis manual di file migrasi (`--create-only`).
- **Sebelum commit:** `npx tsc --noEmit && npx eslint && for s in skrip/uji-*.ts; do npx tsx $s; done` — hal yang sama dijalankan CI (`.github/workflows/ci.yml`) di PostgreSQL 16 sekali pakai, ditambah `next build`.
- **Menambah ikon:** `skrip/subset-font-ikon.sh` (butuh `pip install fonttools brotli`).
- **Kinerja:** aturan baku: jangan memuat baris jurnal/dokumen ke memori untuk dijumlahkan; pakai `aggregate`/`groupBy`/`$queryRaw` dengan `SUM` dan `GROUP BY` (contoh `src/lib/sinkron.ts`, `hitungLabaRugiBulanan`). Setiap kolom relasi baru wajib diberi `@@index` (PostgreSQL tidak membuat indeks FK otomatis). Bagian halaman yang mahal dan tidak kritis dialirkan lewat `<Suspense>` (contoh `src/komponen/beranda/PanelTren.tsx`). Deploy: `output: "standalone"`, pool `DB_POOL_MAX`, zona waktu `ZONA_WAKTU`, uji beban `skrip/beban.ts`.
- **Repo:** `github.com/dreinst/produksia` (folder `app/` saja).
- **Produksi:** VPS Ubuntu + PostgreSQL lokal + Caddy; layanan systemd menjalankan `.next/standalone/server.js` di 127.0.0.1:3000; rute `/api/sehat` (publik, `SELECT 1`) dipakai deploy & pemantauan; berkas dan langkahnya di `DEPLOY.md` dan `deploy/`. Commit hanya atas nama `dreinst`; hook `commit-msg` lokal membuang trailer atribusi alat apa pun.

---

## 11. Batas & arah pengembangan

Belum ada: halaman *edit* dokumen transaksi (pola sekarang: hapus lalu buat ulang), hak akses per gudang/pelanggan (sekarang per dokumen & peran), pengiriman tautan atur ulang lewat email (butuh SMTP; alur tautan sekali pakai sudah ada) & pembatasan percobaan masuk, PPh badan tarif umum & ekspor CSV/e-Faktur/e-Bupot (ringkasan SPT, PPN, PPh 23, PPh Final sudah), e-Faktur (butuh integrasi DJP), metode penyusutan selain garis lurus. Daftar lengkap & prioritasnya: `AUDIT.md` bagian **[OPEN]**.

Cara menambah modul baru mengikuti pola yang sudah ada: model + migrasi → aksi (`xxx` + `xxxFormulir`) yang diawali `wajibHakAksi` lalu validasi & `$transaction` → aturan posting di `akuntansi.ts` bila menyentuh uang → halaman daftar (`wajibHak`, `bacaParamDaftar`, `KontrolDaftar`) + halaman buat dengan `FormulirAksi` → tambahkan hak baru di `hakAkses.ts` bila perlu dan tautan (dengan `hak`) di `BilahSamping.tsx` → suite regresi.
