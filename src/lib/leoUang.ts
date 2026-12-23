/*
 * Arah uang dalam pertanyaan ke Leo. Panduan uang masuk yang dipakai untuk uang keluar membuat pembukuan terbalik,
 * jadi topik yang arahnya berlawanan disingkirkan, dan pertanyaan yang arahnya tidak jelas tidak dijawab langsung.
 */
export type ArahUang = { arah: "masuk" | "keluar"; pihak?: "pelanggan" | "pemasok" | "kru" };
/** `perlu`: pertanyaannya soal memindahkan uang, jadi tidak boleh dijawab langsung selama `arah` masih null. */
export type UangDitanya = { arah: "masuk" | "keluar" | null; pihak: "pelanggan" | "pemasok" | "kru" | null; perlu: boolean };
/** `asli` seperti yang diketik, `baku` sesudah disamakan dengan kata yang dipakai topik. */
export type KataTanya = { asli: string; baku: string };

const himpun = (s: string) => new Set(s.split(" "));
const KATA_UANG = himpun("dp termin bayar lunas transfer refund cicil setor uang hutang piutang tagih kaskeluar");
const PERLU_ARAH = himpun("dp termin bayar lunas transfer refund cicil setor");
const KRU = himpun("kru crew karyawan pegawai staf staff freelance freelancer talent mc tukang gaji honor upah");
/** Bentuk aktif: "klien transfer" dan "transfer klien" berlawanan arah. */
const AKTIF = himpun("bayar bayarin transfer tranfer setor lunasin lunasi membayar mentransfer refund");
const TEMPAT_UANG = himpun("rekening bank kas bca bri bni mandiri sistem mana");
const KEMBALI = himpun("refund kembali");

export function arahUang(kata: KataTanya[], umum: (k: string) => boolean): UangDitanya {
  const ada = (...k: string[]) => kata.some((x) => k.includes(x.baku) || k.includes(x.asli));
  const cari = (f: (x: KataTanya) => boolean) => kata.findIndex(f);
  const iPelanggan = cari((x) => x.baku === "pelanggan"), iPemasok = cari((x) => x.baku === "pemasok"), iKru = cari((x) => KRU.has(x.asli) || KRU.has(x.baku));
  const banyakPihak = [iPelanggan, iPemasok, iKru].filter((i) => i >= 0).length > 1;
  // "transfer barang antar gudang" tidak menyangkut uang. Pihaknya tetap dipakai: faktur vendor bukan faktur pelanggan.
  const soalUang = kata.some((x) => KATA_UANG.has(x.baku)) && (!ada("barang", "stok", "gudang") || kata.some((x) => x.baku !== "transfer" && x.baku !== "uang" && KATA_UANG.has(x.baku)));
  if (!soalUang) return { arah: null, pihak: banyakPihak || ada("beli") ? null : iPelanggan >= 0 ? "pelanggan" : iPemasok >= 0 ? "pemasok" : null, perlu: false };
  const jadi = (arah: UangDitanya["arah"], pihak: UangDitanya["pihak"]): UangDitanya => ({ arah, pihak, perlu: !!arah || kata.some((x) => PERLU_ARAH.has(x.baku)) });
  if (banyakPihak) return jadi(null, null);

  const kembali = kata.some((x) => KEMBALI.has(x.baku)), tagihan = ada("tagih", "faktur");
  const i = Math.max(iPelanggan, iPemasok, iKru);
  if (i >= 0) {
    const pihak = iPelanggan >= 0 ? "pelanggan" : iPemasok >= 0 ? "pemasok" : "kru";
    const d = kata[i - 1]?.asli === "rekening" ? i - 2 : i - 1, depan = kata[d]?.asli ?? "", ke = depan === "ke" || depan === "kepada";
    const memberi = ada("kasih", "ngasih", "kasihin", "beri", "serahkan");
    if (pihak === "pelanggan") {
      if (kembali) return jadi("keluar", pihak);
      if (tagihan || ada("piutang")) return jadi("masuk", pihak);
      if (ke) return jadi(ada("hutang", "bayar", "transfer", "dp", "termin", "uang", "setor", "lunas") ? "keluar" : null, pihak);
      if (depan === "dari" || depan === "oleh" || ada("terima", "masuk")) return jadi("masuk", pihak);
      // "bayar klien" bisa berarti kita membayar klien, "klien bayar" tidak
      if (AKTIF.has(depan) || depan === "buat" || depan === "untuk" || (memberi && cari((x) => /kasih|beri|serah/.test(x.asli)) < i) || ada("keluar", "kaskeluar", "hutang")) return jadi(null, pihak);
      return jadi("masuk", pihak);
    }
    if (kembali) return jadi(ke ? null : "masuk", pihak);
    if (tagihan || ada("hutang", "beli") || ke) return jadi("keluar", pihak);
    if (depan === "dari" || ada("piutang")) return jadi("masuk", pihak);
    // "vendor transfer" bisa berarti vendor yang mengirim uang, sedangkan "vendor sudah ditransfer" tidak
    if (AKTIF.has(kata.slice(i + 1).find((x) => !umum(x.asli))?.asli ?? "") || ada("terima")) return jadi(null, pihak);
    return jadi("keluar", pihak);
  }

  const tujuan = (kataDepan: string) =>
    kata.some((x, n) => x.asli === kataDepan && !!kata[n + 1] && !umum(kata[n + 1].asli) && !TEMPAT_UANG.has(kata[n + 1].asli));
  const masuk = ada("terima", "piutang", "nagih", "menagih") || (ada("masuk") && !tagihan) || tujuan("dari");
  const keluar =
    kembali || ada("keluar", "kaskeluar", "hutang", "beli") || tujuan("ke") ||
    (kata.some((x) => AKTIF.has(x.asli)) && !tagihan && !ada("dp", "termin", "lunas", "cicil") && cari((x) => !umum(x.asli) && !KATA_UANG.has(x.baku) && x.baku !== "tambah") >= 0);
  return jadi(masuk === keluar ? null : masuk ? "masuk" : "keluar", null);
}

/** true bila mengikuti topik itu akan mencatat uang ke arah atau pihak yang salah. */
export const arahBerlawanan = (tanya: UangDitanya, topik: ArahUang): boolean =>
  (!!tanya.arah && tanya.arah !== topik.arah) || (!!tanya.pihak && !!topik.pihak && tanya.pihak !== topik.pihak);
