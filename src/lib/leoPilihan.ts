/*
 * Kapan Leo boleh menjawab langsung untuk uang yang berpindah dan dokumen yang mau dibetulkan. Salah menjawab di sini
 * berarti salah catat di pembukuan, jadi jawaban langsung hanya keluar bila jenis dokumennya dan pihaknya (pelanggan atau
 * vendor, penjualan atau pembelian) sama-sama disebut. Pihak yang tidak dikenal, misalnya sponsor atau panitia, tidak
 * ditebak: Leo menampilkan pilihan berjudul lengkap. Tebakan arah hanya dipakai untuk mengurutkan pilihannya.
 */
import type { KataTanya, UangDitanya } from "@/lib/leoUang";

const himpun = (s: string) => new Set(s.split(" "));

/** Panduan yang menghapus atau membetulkan dokumen. Hanya keluar lewat `saringan`, tidak pernah lewat kemiripan kata. */
export const PEMBETULAN = himpun(
  "ubah-dokumen ubah-faktur ubah-pesanan ubah-po ubah-faktur-beli hapus-penawaran hapus-dp hapus-penerimaan hapus-surat-jalan hapus-bayar-vendor hapus-terima-barang hapus-kas-keluar hapus-kas-masuk hapus-dokumen",
);

type Sisi = "jual" | "beli" | null;
/** Sisi dokumen sebuah topik menurut halaman pertamanya. */
export const sisiTopik = (t: { langkah: { rute: string }[] }): Sisi => {
  const rute = t.langkah[0]?.rute ?? "";
  return rute.startsWith("/penjualan") ? "jual" : rute.startsWith("/pembelian") ? "beli" : null;
};

/** Panduan pembetulan tiap jenis dokumen di sisi penjualan dan pembelian. */
const BETUL: Record<string, { jual?: string; beli?: string }> = {
  faktur: { jual: "ubah-faktur", beli: "ubah-faktur-beli" },
  pesanan: { jual: "ubah-pesanan", beli: "ubah-po" },
  dp: { jual: "hapus-dp", beli: "hapus-bayar-vendor" },
  bayar: { jual: "hapus-penerimaan", beli: "hapus-bayar-vendor" },
  penawaran: { jual: "ubah-dokumen" },
  suratjalan: { jual: "hapus-surat-jalan" },
  terimabarang: { beli: "hapus-terima-barang" },
  kasmasuk: { jual: "hapus-kas-masuk", beli: "hapus-kas-masuk" },
  kaskeluar: { jual: "hapus-kas-keluar", beli: "hapus-kas-keluar" },
};
const JENIS: Record<string, string> = {
  faktur: "faktur", tagih: "faktur", pesanan: "pesanan", po: "pesanan", penawaran: "penawaran", suratjalan: "suratjalan", dp: "dp", termin: "dp",
  bayar: "bayar", lunas: "bayar", cicil: "bayar", transfer: "bayar", setor: "bayar", penerimaan: "bayar", kwitansi: "bayar", kasmasuk: "kasmasuk", kaskeluar: "kaskeluar",
};
const SALAH = himpun("salah keliru typo ketuker tertukar kebanyakan kurang kelebihan kegedean kekecilan dobel double salahin nyalahin");
const NILAI = himpun("harga nominal jumlah angka total nilai qty kuantitas diskon");
/** Dokumen lain yang punya panduannya sendiri, jadi tidak ikut ditangani di sini. */
const DOKUMEN_LAIN = himpun("jurnal gudang akun aset lead rab stok opname konten iklan proyek katalog template logo ttd");

const KEMBALI = himpun("refund kembali balikin dibalikin kembalikan dikembalikan pengembalian balik");
const KRU = himpun("kru crew karyawan pegawai staf staff freelance freelancer tukang mc talent");
const GAJI = himpun("gaji honor upah fee lembur");
const TERIMA = himpun("terima diterima menerima nerima dapat dapet masuk");
const MEMBERI = himpun("kasih ngasih kasihin beri memberi serahkan bayar bayarin membayar lunasin lunasi melunasi transfer transferin mentransfer kirim setor nyetor talangin");
const KITA = himpun("kita kami aku saya gue kantor");
const MEMINTA = himpun("minta nagih menagih");
/** Orang di daftar BELANJA yang bisa juga membayar ke kita. */
const PENGISI = himpun("artis talent mc");
/** Usaha yang menjadi pelaku bila namanya disebut: "hotel santika bayar sewa booth". */
const USAHA = himpun("hotel catering katering");
/** Kata benda di depan "bayar" yang tidak mungkin menjadi pelakunya: "sisa bayar venue". */
const BUKAN_PELAKU = himpun("sisa kekurangan kurang sebagian setengah separo separuh total biaya beban ongkos harga jumlah nominal pajak pph ppn denda parkir listrik internet pulsa bukti nota struk jadwal tanggal catatan salah telat");
const TEMPAT = himpun("rekening bank kas bca bri bni mandiri sistem mana gudang sini menu halaman");
/** Yang lazim dibeli atau disewa, dipakai untuk mengurutkan pilihan saja. */
const BELANJA = himpun("sewa listrik bensin parkir tol operasional kantor konsumsi catering katering tenda panggung sound lighting lampu genset gedung venue artis talent mc sablon cetak hotel tiket pesawat barang");

/** Biaya rutin yang biasanya dicatat lewat Kas Keluar. */
const RUTIN = himpun("listrik bensin parkir tol operasional kantor pulsa internet biaya beban pajak pph ppn");

/** Belanja kecil yang dicatat lewat Kas Keluar, tanpa pesanan pembelian. */
const BELANJA_KECIL = himpun("galon aqua air kopi teh gula snack jajan konsumsi atk materai meterai fotokopi lakban tisu sabun bensin token pulsa parkir ongkir grab gojek");
/** Menalangi berarti uang orang itu masuk dulu untuk membayar biaya usaha. Kebalikannya Prive. */
const TALANG = /^(di|me)?(n?alangin|talangin|talangi|talangan|nalangi|nombok|nombokin)$/;
const UANGKU = /^(uang|duit)(ku|gue|saya)$/;
/** "harganya mau diturunin" berarti mengubah dokumennya. */
const GESER_HARGA = /^(ku|di|me|nge)?(n?urunin|turunin|turunkan|nurunkan|n?aikin|naikkan|n?aikkan|kurangin|kurangi|ngurangin|potong|murahin|mahalin)$/;

/** Orang yang uangnya masuk sebagai modal atau titipan bila ia memberi, bukan biaya usaha. */
const PEMODAL = himpun("pemilik owner bos boss investor pemodal direktur komisaris");
const MENAMBAH_UANG = /^(ng?|di)?(kasih|asih|asihin|kasihin|beri|tambah|tambahin|ambah|ambahin|tambahkan|suntik|yuntik|setor|yetor|titip|itip|isi|gisi|transfer|kirim|kucurin|modalin)$/;
const WADAH_UANG = himpun("uang duit dana kas saldo modal");
/** Benda yang dicatat sebagai aset bila dibeli atau dimiliki, kecuali kalimatnya soal biaya memakainya. */
const BENDA_ASET = himpun("mobil motor truk kendaraan laptop komputer pc printer kamera ac mesin proyektor gedung bangunan tanah inventaris lemari");
const BIAYA_PAKAI = /^(servis|service|serpis|bensin|solar|parkir|tol|sewa|nyewa|menyewa|disewa|rental|pajak|stnk|cuci|oli|ban|bayar|bayarin|rusak|pinjam|pinjem|minjam|minjem|dipinjam|jual|dijual|ongkos|biaya|listrik)$/;
/** Membaca laporan, jadi tidak ada uang yang perlu dicatat. */
const MEMBACA = /^(di|mem)?(banding(in|kan)?|laporan(nya)?|rekap(an|nya)?|grafik|ringkasan|rangkuman)$/;

export type Saringan = {
  /** Topik yang tidak boleh ikut dinilai, misalnya pesanan penjualan untuk pertanyaan soal pesanan pembelian. */
  buang: (id: string, sisi: Sisi) => boolean;
  /** Topik yang dijawab langsung, bila tersedia bagi perannya. */
  jawab?: string;
  /** Pilihan yang ditawarkan sebagai ganti jawaban. */
  pilihan?: string[];
  /** Pilihannya menggantikan jawaban apa pun, termasuk topik yang tidak mencatat uang. */
  wajib?: boolean;
};

export function saringan(kata: KataTanya[], uang: UangDitanya, umum: (k: string) => boolean): Saringan {
  const ada = (...k: string[]) => kata.some((x) => k.includes(x.baku) || k.includes(x.asli));
  const salahSatu = (h: Set<string>) => kata.some((x) => h.has(x.baku) || h.has(x.asli));
  const pelanggan = ada("pelanggan"), pemasok = ada("pemasok"), kru = salahSatu(KRU), gaji = salahSatu(GAJI);
  const terimaBarang = ada("barang") && ada("terima", "penerimaan") && !ada("dp", "faktur", "pesanan", "po");
  const jual = pelanggan || ada("jual", "penawaran", "suratjalan", "so"), beli = pemasok || ada("beli", "po") || terimaBarang;
  const sisi: Sisi = jual === beli ? null : jual ? "jual" : "beli";

  const buang: Saringan["buang"] = (id, s) =>
    (!!sisi && !!s && s !== sisi && id !== "refund-dp") ||
    // "faktur penjualan" tanpa kata retur bukan pertanyaan soal retur
    ((id === "retur-jual" || id === "retur-beli") && !ada("retur", "rusak", "cacat") && !salahSatu(KEMBALI)) ||
    // "masukin kru ke event" bukan urusan gaji
    ((id === "gaji" || id === "gaji-tertutup") && !gaji && !uang.perlu) ||
    (id === "kru-event" && (!kru || gaji || uang.perlu || !ada("proyek", "tugas", "jadwal", "absen"))) || PEMBETULAN.has(id);

  const jenis = [...new Set(kata.map((x) => (terimaBarang && (x.baku === "terima" || x.baku === "penerimaan") ? "terimabarang" : JENIS[x.baku])).filter((x): x is string => !!x))];
  // "kelebihan bayar" adalah uang pelanggan yang harus kembali, sedangkan "salah bayar" dokumen yang salah
  const kembali = salahSatu(KEMBALI) || (ada("kelebihan", "lebih") && jenis.every((j) => j === "bayar"));
  const batal = kata.some((x) => /batal|cancel/.test(x.asli)), geser = jenis.length > 0 && salahSatu(NILAI) && kata.some((x) => GESER_HARGA.test(x.asli));
  const membetulkan = ada("ubah", "hapus") || salahSatu(SALAH) || geser;
  // "salah rekening pas catat pembayaran" soal catatannya; "rekening di faktur salah" soal kop dokumennya
  const perlengkapan = ada("ttd", "logo", "template", "tampilan", "rekening", "alamat") && !(jenis.length > 0 && jenis.every((j) => j === "bayar") && ada("rekening"));

  const sampai = kata.some((x) => /^(datang|dateng|nyampe|nyampai|sampe|sampai|tiba)$/.test(x.asli)), punya = (r: RegExp) => kata.some((x) => r.test(x.asli));
  // "barang dari vendor udah nyampe" dan "yang datang kurang dari pesanan" dicatat di penerimaan barang; pesanannya tidak diubah
  if (sampai && ada("barang") && !pelanggan && !kembali && (pemasok || ada("pesanan", "po")) && !uang.perlu && !ada("hapus", "ubah")) return { buang, jawab: "terima-barang", pilihan: ["terima-barang"], wajib: true };
  // "siapa yang ngubah harga kemarin" menanyakan riwayat, sedangkan "siapa yang boleh hapus faktur" menanyakan hak
  const iSiapa = kata.findIndex((x) => x.asli === "siapa");
  if (iSiapa >= 0 && (!ada("data") || jual || beli || ada("barang", "gudang") || jenis.length > 0) && !punya(/^(bisa|boleh|berhak|harus)$/) && kata.slice(iSiapa + 1, iSiapa + 3).some((x) => /^(ubah|hapus)$/.test(x.baku) || /^(ng|meng|nge)?(ubah|rubah|ganti|gantiin|hapus|apus|edit|input|nginput)$/.test(x.asli))) return { buang, jawab: "log" };
  // dua perusahaan disebut, yang satu membayar untuk yang lain
  if (kata.filter((x) => /^(pt|cv)$/.test(x.asli)).length > 1 && punya(/bayar|talang|nalang|pinjam|minjam|pinjem|minjem|transfer|lunas/)) return { buang, pilihan: ["antar-perusahaan", "penerimaan", "bayar-vendor"], wajib: true };
  // menanyakan arti atau perbedaan, dan membandingkan atau membaca laporan, bukan soal mencatat uang atau membetulkan dokumen
  const mengubahDokumen = ada("ubah", "hapus") || salahSatu(SALAH);
  if (punya(/^(beda|bedanya|bedain|perbedaan|perbedaannya|arti|artinya|definisi)$/) && !mengubahDokumen) return { buang };
  if (punya(MEMBACA) && !mengubahDokumen && !punya(/bayar|lunas|transfer/)) return { buang };
  if (salahSatu(BENDA_ASET) && punya(/^(baru|beli|dibeli|kebeli|punya|milik|daftar|daftarin|didaftarin|inventaris|catat|dicatat|nyatet|nyatat)$/) && !punya(BIAYA_PAKAI) && !pelanggan && !pemasok && !mengubahDokumen && jenis.length === 0) {
    return ada("beli") && !punya(/^aset(nya)?$/) ? { buang, pilihan: ["aset", "beli"], wajib: true } : { buang, jawab: "aset" };
  }
  const pemodalMemberi = kata.some((x, i) => PEMODAL.has(x.asli) && !/^(ke|kepada|buat|untuk|sama)$/.test(kata[i - 1]?.asli ?? ""));
  if ((pemodalMemberi || (salahSatu(WADAH_UANG) && punya(/^(suntik|nyuntik|suntikan)$/))) && salahSatu(WADAH_UANG) && punya(MENAMBAH_UANG) && !pelanggan && !pemasok && !kru && !gaji && !kembali && !mengubahDokumen && !punya(/^(ambil|ngambil|minta|narik|tarik|bayar|bayarin|prive)$/)) {
    return { buang, pilihan: ["kas-masuk", "kas"], wajib: true };
  }
  if (punya(/^(pusat|cabang|grup)$/) && punya(/bayar|talang|nalang|pinjam|minjam|pinjem|minjem|transfer|lunas/) && !pelanggan && !pemasok && !ada("barang")) return { buang, pilihan: ["antar-perusahaan", "kas-masuk", "kas"], wajib: true };
  if (ada("pajak") && punya(/setor|bayar|lapor/) && !pelanggan && !pemasok && !mengubahDokumen) return { buang, pilihan: ["kas", "pajak", "menu:/sdm/setoran-pph21"], wajib: true };
  const uangSendiri = punya(UANGKU) || kata.some((x, i) => /^(uang|duit)$/.test(x.asli) && /^(sendiri|pribadi|aku|saya|gue|gw)$/.test(kata[i + 1]?.asli ?? ""));
  if (!ada("perusahaan", "antar") && !pelanggan && !punya(/^(ambil|ngambil|tarik|narik|balik|balikin)$/) && ((punya(TALANG) && (uangSendiri || salahSatu(KITA) || gaji || salahSatu(RUTIN))) || (uangSendiri && punya(/^(bayar|bayarin|beli|beliin|belanja|pake|pakai)$/)))) {
    return { buang, pilihan: gaji ? ["gaji", "gaji-tertutup", "kas-masuk", "kas"] : pemasok ? ["bayar-vendor", "kas-masuk", "kas"] : ["kas", "kas-masuk"], wajib: true };
  }
  if (ada("beli") && salahSatu(BELANJA_KECIL) && !pemasok && !ada("pesanan", "po", "faktur") && !membetulkan) return { buang, pilihan: ["kas", "beli"], wajib: true };

  if (membetulkan && !kembali && !salahSatu(DOKUMEN_LAIN)) {
    if (jenis.length) {
      // uang yang ikut disebut bersama dokumennya ("salah harga di faktur yang dibayar") tidak mengubah dokumennya
      const dokumen = jenis.some((j) => j !== "bayar") ? jenis.filter((j) => j !== "bayar") : jenis;
      const calon = dokumen.flatMap((j) => {
        const b = BETUL[j];
        if (j === "penawaran") return ada("hapus") ? ["hapus-penawaran", "ubah-dokumen"] : ["ubah-dokumen"];
        return sisi === "jual" ? [b.jual] : sisi === "beli" ? [b.beli] : [b.jual, b.beli];
      }).filter((x): x is string => !!x);
      // rekening, logo, dan tanda tangan di dokumen berasal dari pengaturan cetak, jadi dokumennya tidak perlu dihapus
      if (perlengkapan) return { buang, pilihan: ["pdf-kop", ...calon] };
      const satuJenis = dokumen.length === 1, jelas = satuJenis && calon.length > 0 && !(jual && beli) && (!!sisi || calon.every((x) => x === calon[0]));
      // uang muka yang batal bisa berarti salah catat, bisa juga uangnya kembali
      if (batal && dokumen.some((j) => j === "dp" || j === "bayar")) return { buang, pilihan: sisi === "beli" ? ["hapus-bayar-vendor", "kas-masuk"] : ["refund-dp", "hapus-dp", "hapus-penerimaan"], wajib: true };
      // "salah transfer ke vendor" bisa berarti uangnya sungguh salah kirim, jadi catatannya harus disebut dulu
      const catatan = ada("tambah", "hapus", "ubah", "pembayaran", "pelunasan", "penerimaan", "kwitansi");
      if (sisi && satuJenis && dokumen[0] === "bayar" && !catatan) return { buang, pilihan: sisi === "beli" ? ["hapus-bayar-vendor", "kas-masuk"] : ["hapus-penerimaan", "refund-dp"], wajib: true };
      if (sisi === "beli" && dokumen.includes("dp")) return { buang, pilihan: ["hapus-bayar-vendor", "ubah-faktur-beli"], wajib: true };
      if (jelas) return { buang, jawab: calon[0], pilihan: calon, wajib: true };
      return { buang, pilihan: calon.length > 1 ? calon : [...calon, "hapus-dokumen"], wajib: true };
    }
    if (ada("dokumen", "transaksi", "nota", "pembelian", "beli", "jual")) {
      return { buang, wajib: !perlengkapan, pilihan: sisi === "beli" ? ["ubah-po", "ubah-faktur-beli", "hapus-bayar-vendor", "hapus-terima-barang"] : sisi === "jual" ? ["ubah-dokumen", "ubah-pesanan", "ubah-faktur", "hapus-penerimaan"] : ["ubah-faktur", "ubah-faktur-beli", "hapus-dokumen"] };
    }
    if (kata.every((x) => umum(x.asli) || x.baku === "tambah" || SALAH.has(x.asli)) && salahSatu(SALAH)) return { buang, wajib: true, pilihan: ["ubah-faktur", "ubah-faktur-beli", "hapus-dokumen"] };
    if (salahSatu(SALAH) && salahSatu(NILAI) && !ada("barang")) {
      return { buang, wajib: true, pilihan: sisi === "beli" ? ["ubah-po", "ubah-faktur-beli"] : sisi === "jual" ? ["ubah-dokumen", "ubah-faktur"] : ["ubah-dokumen", "ubah-faktur", "ubah-po", "ubah-faktur-beli"] };
    }
  }

  const soalUang = uang.perlu || (ada("uang", "kasbon", "kaskeluar", "kasmasuk") && !salahSatu(DOKUMEN_LAIN));
  // mencetak dan memindahkan uang antar rekening sendiri tidak bergantung pada pihak luar
  if (!soalUang || ada("cetak", "unduh", "pratinjau", "antar")) return { buang };

  // menanyakan utang atau piutang yang belum lunas adalah soal laporan, begitu juga uang yang diambil pemilik
  if (ada("pemilik") && ada("ambil")) return { buang };
  if ((ada("hutang") !== ada("piutang")) && !ada("bayar", "transfer", "lunas", "cicil", "dp", "termin", "refund", "setor", "uang", "terima")) return { buang };

  if (ada("modal") && !pelanggan && !pemasok) return { buang, wajib: true, pilihan: ["kas-masuk", "kas"] };
  const dp = ada("dp", "termin");
  if ((kru || gaji) && !pelanggan && !pemasok) {
    const masuk = kembali || salahSatu(TERIMA) || ada("kasmasuk");
    if (gaji && !masuk) return { buang };
    return { buang, wajib: true, pilihan: masuk ? ["kas-masuk", "kas"] : ["gaji", "gaji-tertutup", "kas"] };
  }
  if (pelanggan !== pemasok) {
    // pihaknya jelas; jenis dokumennya juga harus disebut. "transfer" dan "uang" saja belum cukup.
    const berjenis = kembali || dp || ada("bayar", "lunas", "cicil", "faktur", "tagih", "kwitansi", "hutang", "piutang");
    if (berjenis && uang.arah && !(pemasok && (kembali || uang.arah === "masuk"))) return { buang };
    if (pelanggan && kembali) return { buang, wajib: true, pilihan: ["refund-dp"] };
    if (pemasok && kembali) return { buang, wajib: true, pilihan: ada("ke", "kepada") ? ["bayar-vendor", "kas"] : ["kas-masuk", "retur-beli"] };
    const masuk = dp ? ["dp", "penerimaan"] : ["penerimaan", "dp"], keluar = dp ? ["dp-vendor", "bayar-vendor"] : ["bayar-vendor", "dp-vendor"];
    const kasihDulu = kata.findIndex((x) => MEMBERI.has(x.asli)) < kata.findIndex((x) => x.baku === "pelanggan") && kata.some((x) => /kasih|beri|serah/.test(x.asli));
    if (pelanggan) return { buang, wajib: true, pilihan: uang.arah === "masuk" ? masuk : uang.arah === "keluar" ? ["refund-dp"] : kasihDulu ? ["refund-dp", masuk[0]] : [masuk[0], "refund-dp"] };
    return { buang, wajib: true, pilihan: uang.arah === "masuk" ? ["kas-masuk", "retur-beli"] : uang.arah === "keluar" ? keluar : [...keluar, "kas-masuk"] };
  }

  if (ada("siapa") && ada("belum", "blm", "blom") && ada("bayar", "lunas", "transfer")) return { buang, wajib: true, pilihan: ["piutang", "hutang", "penerimaan", "bayar-vendor"] };
  // Dari sini pihaknya tidak disebut, atau pelanggan dan vendor disebut bersamaan.
  const isi = kata.filter((x) => !umum(x.asli) && x.baku !== "tambah");
  if (!pelanggan && ada("prive", "pribadi")) return { buang };
  const iMemberi = kata.findIndex((x) => MEMBERI.has(x.asli)), iKita = kata.findIndex((x) => KITA.has(x.asli));
  // sapaan boleh ada di antaranya: "ke mas joko"
  const menuju = (...depan: string[]) => kata.some((x, i) => {
    const berikut = depan.includes(x.asli) ? kata.slice(i + 1, i + 3).find((y) => !umum(y.asli)) : undefined;
    return !!berikut && !TEMPAT.has(berikut.asli);
  });
  const keOrang = menuju("ke", "kepada", "buat", "untuk"), dariOrang = menuju("dari", "oleh");
  // "kas keluar" dan "kas masuk" nama menunya sendiri. "uang keluar" belum tentu dicatat di sana.
  if ((ada("kaskeluar") !== ada("kasmasuk")) && !ada("uang") && !keOrang && !dariOrang && !dp && !ada("lunas", "transfer", "faktur")) return { buang, jawab: ada("kasmasuk") ? "kas-masuk" : "kas", pilihan: ["kas-masuk", "kas"] };

  const pertama = isi[0]?.asli ?? "", didahuluiOrang = iMemberi > 0 && isi.length > 0 && !MEMBERI.has(pertama) && !BUKAN_PELAKU.has(pertama) && !(pertama in JENIS) && !KITA.has(pertama) && !ada(...[...BELANJA].filter((b) => b === pertama));
  const kitaMemberi = iKita >= 0 && iMemberi > iKita && kata.slice(iKita + 1, iMemberi).every((x) => umum(x.asli));
  const dikasih = kata.some((x) => /^(kasih|ngasih|kasihin|beri|memberi|serahkan)$/.test(x.asli)) && !didahuluiOrang;
  // Pelaku di depan menentukan arahnya: "tenant bayar sewa booth" uang masuk, "fotografer minta dp" uang keluar.
  const orang = (x: KataTanya) => !umum(x.asli) && !(x.baku in JENIS) && !MEMBERI.has(x.asli) && !KITA.has(x.asli) && !MEMINTA.has(x.asli) && !["tambah", "uang"].includes(x.baku);
  const pelaku = (i: number) => {
    const depan = kata.slice(0, i).filter((x) => !umum(x.asli) || KITA.has(x.asli));
    return depan.length > 0 && orang(depan[0]) && !BUKAN_PELAKU.has(depan[0].asli) && !depan.some((x) => KITA.has(x.asli)) && (!BELANJA.has(depan[0].asli) || PENGISI.has(depan[0].asli) || (USAHA.has(depan[0].asli) && depan.length > 1 && orang(depan[1])));
  };
  const iMeminta = kata.findIndex((x) => MEMINTA.has(x.asli));
  const diaMeminta = iMeminta > 0 && pelaku(iMeminta), kitaMeminta = iMeminta >= 0 && !kata.slice(0, iMeminta).some(orang);
  const pastiMasuk = (salahSatu(TERIMA) || dariOrang || ada("kasmasuk") || (kitaMeminta && keOrang)) && !(keOrang && !kitaMeminta) && !kitaMemberi && !dikasih;
  const pastiKeluar = !pastiMasuk && (keOrang || kitaMemberi || dikasih || ada("kaskeluar")) && !salahSatu(TERIMA) && !dariOrang;
  const diaMembayar = !diaMeminta && iMemberi > 0 && pelaku(iMemberi);
  const kiraMasuk = !pastiKeluar && !diaMeminta && (diaMembayar || kitaMeminta);
  const kiraKeluar = pastiKeluar || (!pastiMasuk && !kiraMasuk && (diaMeminta || salahSatu(BELANJA) || (MEMBERI.has(pertama) && isi.length > 1 && (!ada("dp", "termin", "lunas") || isi.some(orang)))));

  const masuk = [dp ? "dp" : "penerimaan", "kas-masuk"], biasa = [dp ? "dp-vendor" : "bayar-vendor", "kas"];
  const keluar = salahSatu(RUTIN) ? biasa.reverse() : biasa;
  if (kembali) {
    const kembaliMasuk = /^(di|ke)/.test(kata.find((x) => KEMBALI.has(x.asli))?.asli ?? "") || dariOrang;
    return { buang, wajib: true, pilihan: kembaliMasuk && !keOrang && !diaMeminta ? ["kas-masuk", "refund-dp"] : ["refund-dp", "kas", ...(keOrang || dikasih ? [] : ["kas-masuk"])] };
  }
  if (!uang.perlu && !pastiMasuk && !pastiKeluar) return { buang, pilihan: [...masuk, ...keluar], wajib: true };
  return { buang, wajib: true, pilihan: pastiMasuk ? masuk : pastiKeluar ? keluar : kiraKeluar ? [...keluar, ...masuk] : kiraMasuk || didahuluiOrang ? [...masuk, ...keluar] : [masuk[0], keluar[0], masuk[1], keluar[1]] };
}
