# Catatan kode: pemberitahuan

## src/lib/pengingat.ts

### ID_SKRIP_UJI

Pada `const ID_SKRIP_UJI = "skrip-uji";`

```text
Pengingat jatuh tempo tanpa cron (D7 §3.4.5, D4 §3.5): diperiksa malas saat lonceng memuat GET /api/notifikasi
dan saat halaman /notifikasi dirender. Pembatas 60 detik per pengguna disimpan di memori proses (server satu
proses); kebenaran tidak bergantung padanya karena faktur memakai kunci unik dan tindak lanjut memakai klaim
bersyarat per baris. Berkas ini membaca TindakLanjut langsung dan tidak mengimpor crm.ts (DESAIN L3).
```

### BATAS_PENGINGAT

Pada `export const BATAS_PENGINGAT = 50;`

```text
Paling banyak sekian pengingat per jenis per pemeriksaan (DESAIN R-15: faktur lama tidak membanjiri lonceng).
```

### lewatPembatas

Pada `function lewatPembatas(peta: Map<string, number>, penggunaId: string, paksa: boolean): boolean {`

```text
true bila pemeriksaan boleh jalan sekarang; setiap pemeriksaan (termasuk paksa) mencatat waktunya.
```

### pengingatFaktur

Pada `async function pengingatFaktur(pengguna: PenggunaSesi, sekarang: Date): Promise<number> {`

```text
Notifikasi "Faktur jatuh tempo" untuk faktur yang diajukan pengguna, sekali per faktur. Faktur yang sudah
diingatkan disaring dengan NOT EXISTS di basis data, jadi ukuran kueri tidak tumbuh bersama riwayat notifikasi.
```

### penerimaBolehLihatLead

Pada `async function penerimaBolehLihatLead(penggunaId: string): Promise<boolean> {`

```text
Penerima masih aktif dan memegang lead.lihat menurut data tersimpan (peran utama, peran tambahan, dan penyesuaian
Hak Akses). Peran bisa berganti sesudah tindak lanjut ditugaskan, jadi hak saat penugasan tidak cukup (tinjauan
P22 R3). Rumusnya sama dengan pastikanPenggunaCrm di crm.ts, ditulis ulang di sini karena berkas ini tidak
mengimpor crm.ts (DESAIN L3).
```

### periksaPengingatTindakLanjut

Pada `export async function periksaPengingatTindakLanjut(penggunaId: string | null | undefined, sekarang = new Date(`

```text
Pengingat tindak lanjut CRM yang sudah jatuh tempo milik penerimanya (D4 §3.5), lintas perusahaan, tanpa
tindak lanjut milik lead terarsip. Tiap baris diklaim atomik (diingatkanPada diisi bersyarat) di transaksi yang
sama dengan notifikasinya, jadi dua permintaan serentak tidak menggandakan. Penerima yang nonaktif atau tidak lagi
memegang lead.lihat tidak diingatkan dan barisnya tidak diklaim, jadi pengingat tetap terkirim bila haknya kembali.
Mengembalikan jumlah notifikasi.
```

### periksaPengingatTindakLanjut > syarat

Pada `const syarat = {`

```text
Syarat yang sama dipakai saat membaca dan saat mengklaim, supaya perubahan penerima, jatuh tempo, atau arsip
lead di antara keduanya tidak menghasilkan pengingat untuk keadaan lama.
```

### periksaPengingatTindakLanjut > tautan

Pada `` tautan: t.leadId ? `/crm/lead/${t.leadId}` : "/crm/tindak-lanjut", ``

```text
sama dengan tautanTindakLanjutNotifikasi di crm.ts (D4 §3.14); ditulis ulang karena berkas ini tidak boleh
mengimpor crm.ts (DESAIN L3)
```

### periksaPengingat

Pada `export async function periksaPengingat(pengguna: PenggunaSesi, opsi: OpsiPengingat = {}): Promise<number> {`

```text
Semua pengingat untuk satu pengguna: faktur jatuh tempo dan tindak lanjut. Tiap penyedia dibungkus try/catch
supaya lonceng dan halaman notifikasi tidak pernah gagal karena pengingat. Mengembalikan jumlah notifikasi baru.
```

Pada `if (punyaHak(pengguna, "lead.lihat")) {`

```text
Tindak lanjut memuat nama lead, jadi hanya untuk pemegang lead.lihat (D4 §3.5), sama seperti faktur.lihat di atas
```
