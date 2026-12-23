/*
 * Kalimat tentang arah uang. Kunci grup = topik yang boleh dijawab langsung. Grup "tidak-jelas" tidak boleh dijawab
 * langsung dan harus menawarkan topik dari kedua arah. Jangan menghapus baris supaya uji lolos.
 */
const GRUP: Record<string, string> = {
  "dp-vendor": `
transfer dp ke supplier
transfer dp ke vendor
transfer uang muka ke vendor
transfer uang muka ke pemasok
transfer termin ke vendor
transfer termin pertama ke supplier
bayar dp ke vendor
bayar dp vendor
bayar dp ke supplier tenda
bayar uang muka pemasok
bayar uang muka ke supplier
bayar termin vendor
bayar termin kedua ke pemasok
dp vendor
dp ke vendor dicatat dimana
dp buat vendor sound
dp untuk supplier panggung
catat dp ke vendor
catat dp vendor
input dp supplier
input uang muka vendor
uang muka ke pemasok
uang muka supplier
kasih dp ke vendor
kasih uang muka ke supplier
vendor minta dp
vendor minta dp 50%
supplier minta uang muka dulu
vendor nagih dp
vendor udah dikirim dp nya
vendor udah ditransfer dp
kita udah transfer dp ke vendor led
aku mau bayar dp ke vendor genset
gimana catat dp yang dibayar ke supplier
down payment ke vendor
downpayment supplier
bikin dp ke vendor
kirim dp ke vendor
setor dp ke supplier
termin vendor
termin ke supplier catat dimana
tranfer dp ke suplier
bayar dp ke vendr
dp venue ke vendor gedung
panjar ke supplier`,
  "bayar-vendor,hutang,faktur-beli,beli,dp-vendor": `
bayar vendor
bayar supplier dimana
bayar tagihan vendor
bayar invoice supplier
transfer ke vendor
transfer pelunasan ke vendor
transfer uang ke supplier
pelunasan vendor
pelunasan ke pemasok
lunasin vendor
vendor nagih pelunasan
vendor belum dibayar
vendor udah dibayar catat dimana
supplier belum dilunasi
utang ke vendor
utang supplier yang jatuh tempo
tagihan dari vendor
invoice dari supplier belum dibayar
tagihan vendor masuk
bayar cicilan ke vendor
nyicil ke supplier
pembayaran ke pemasok
pembayaran vendor lighting
beli barang dari vendor bayarnya gimana
faktur vendor belum lunas
uang keluar ke vendor
sisa bayar ke vendor`,
  "refund-dp": `
refund dp klien
refund dp pelanggan
refund dp customer
refund dp
refund uang muka klien
refund ke klien
refund klien
refund ke customer
balikin dp klien
balikin dp ke klien
balikin uang klien
balikin uang ke pelanggan
kembalikan dp pelanggan
kembalikan uang muka ke customer
pengembalian dp klien
pengembalian uang muka pelanggan
klien minta refund
klien minta dp balik
klien minta dp dikembalikan
customer batal minta uangnya balik
event batal dp klien dibalikin
klien cancel dp nya dikembalikan
transfer balik dp ke klien
transfer refund ke customer
bayar refund klien
acara batal, refund dp gimana
uang klien mau dibalikin
kembalikan kelebihan bayar klien
klien kelebihan transfer mau dibalikin`,
  "dp": `
terima dp dari klien
terima dp klien
terima uang muka customer
dp dari klien
dp klien
dp pelanggan masuk
dp customer udah masuk
klien transfer dp
klien udah transfer dp
klien bayar dp
klien bayar dp duluan sebelum faktur
customer bayar uang muka
customer udah kirim dp
uang muka dari pelanggan
uang muka klien
catat dp klien
catat dp dari customer
input uang muka pelanggan
input dp klien dimana
klien setor dp
klien dp 50%
dp masuk dari klien
klien bayar termin pertama
termin pertama dari klien
terima termin klien
transferan dp dari klien
down payment dari customer
costumer bayar dp
klien ngasih dp
dp udah diterima dari klien`,
  "penerimaan,piutang,dp,faktur": `
klien bayar
klien udah bayar
klien transfer pelunasan
klien udah lunas
pelunasan klien
pelunasan dari customer
terima pembayaran klien
terima pelunasan
terima transfer dari klien
pembayaran dari pelanggan
klien nyicil
klien belum bayar
klien belum lunas
customer belum transfer
piutang klien
nagih klien
nagih pelunasan klien
buat tagihan ke klien
tagihan klien belum dibayar
invoice klien udah dibayar
uang masuk dari klien
transferan klien masuk
klien bayar faktur
customer bayar separo dulu`,
  "kas": `
bayar listrik kantor
bayar bensin
bayar parkir
bayar sewa kantor
uang keluar buat bensin
kas keluar
bayar internet kantor
uang keluar buat makan siang`,
  "kas-masuk": `
kas masuk
uang masuk bunga bank
terima uang bunga bank`,
  "gaji-tertutup": `
bayar kru
transfer ke kru
bayar gaji kru
transfer honor kru
cara input gaji kru
input honor crew
bayar gaji karyawan`,
  "": `
bayar dp kru
vendor refund dp
refund dari vendor
vendor balikin dp
vendor balikin uang
supplier transfer balik dp
dp klien dipakai bayar vendor
bayar vendor pakai dp klien`,
  "tidak-jelas": `
catat dp
input dp
dp
uang muka
cara catat uang muka
transfer dp
udah transfer dp
bayar dp
dp 50%
termin
catat termin
termin kedua
bayar termin
bayar uang muka
transfer uang muka
dp dicatat dimana
gimana input dp event
pelunasan
catat pelunasan
transfer pelunasan
bayar faktur
bayar invoice
invoice udah dibayar
catat pembayaran
dp buat klien
kasih dp klien
bayar klien
dp gedung
bayar dp hotel
transfer dp ke rekening bca`,
};
export const ARAH_UANG = Object.entries(GRUP).flatMap(([boleh, isi]) =>
  isi.trim().split("\n").map((tanya) => ({ tanya, boleh: boleh === "tidak-jelas" ? null : boleh.split(",").filter(Boolean) })),
);
