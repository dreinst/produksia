/*
 * Bagian Leo yang aman dikirim ke browser: bentuk topik, pencarian, dan pencocokan alamat. Isi topiknya ada di
 * src/lib/leo.ts dan disaring menurut hak di server, jadi peran lain tidak menerima topik yang bukan haknya.
 */
export type LangkahLeo = {
  teks: string;
  /** Alamat yang dibuka tombol "Arahkan saya". Selalu alamat tetap, tanpa id dokumen. */
  rute: string;
  /** Pola halaman tempat langkah ini berlaku bila bukan `rute`, misalnya /proyek/acuan-event/:id. */
  pola?: string;
  /** Selektor CSS bagian yang disorot. Bila dipisah koma, yang ditulis lebih dulu diutamakan selama tampil di halaman. */
  penanda?: string;
  /** Sorot semua yang cocok, untuk tombol yang ada di tiap baris daftar. */
  semua?: boolean;
};
export type TopikLeo = { id: string; tanya: string; kata: string; jawab: string; langkah: LangkahLeo[] };

/** true bila alamat cocok dengan halaman langkah itu. `:id` tidak cocok dengan "baru" (halaman formulir). */
export function cocokHalaman(langkah: LangkahLeo, path: string): boolean {
  const pola = (langkah.pola ?? langkah.rute).split("/"), nyata = path.split("/");
  return pola.length === nyata.length && pola.every((p, i) => (p === ":id" ? !!nyata[i] && nyata[i] !== "baru" : p === nyata[i]));
}

/**
 * Langkah yang harus tampil sesudah pengguna pindah halaman sendiri, misalnya menekan "Fakturkan" yang sedang disorot.
 * Tetap di langkah sekarang bila masih cocok atau bila halaman barunya tidak termasuk panduan.
 */
export function langkahUntukHalaman(langkah: LangkahLeo[], sekarang: number, path: string): number {
  if (!langkah[sekarang] || cocokHalaman(langkah[sekarang], path)) return sekarang;
  const lanjut = langkah.findIndex((l, i) => i > sekarang && cocokHalaman(l, path));
  return lanjut === -1 ? sekarang : lanjut;
}

const KATA_UMUM = new Set(["cara", "untuk", "yang", "saya", "aku", "bisa", "bagaimana", "gimana", "mau", "ingin", "dan", "dari", "apa", "itu", "dengan", "leo", "tolong", "siapa", "ada", "saja", "gak", "nggak", "supaya", "lalu", "bikin", "langkah", "panduan"]);
const normal = (s: string) => s.toLocaleLowerCase("id-ID").replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);

/** Tindakan yang harus disebut topiknya. "hapus faktur" tidak boleh dijawab seolah-olah itu cara membuat faktur. */
const TINDAKAN = new Set(["hapus", "batal", "batalkan", "membatalkan", "menghapus", "retur", "ganti", "ubah", "cetak", "kirim", "unduh", "ekspor", "impor", "arsip", "gabung"]);
const kataPenting = (teks: string) => normal(teks).filter((k) => (k.length > 2 || k === "dp") && !KATA_UMUM.has(k));
const memuat = (sumber: string[], k: string) => sumber.some((s) => s.startsWith(k) || (k.length > 3 && s.includes(k)));

/** false bila topiknya hanya kebetulan memuat sebagian kata: separuh kata atau lebih tidak dikenal, atau tindakannya berbeda. */
export function panduanTepat(teks: string, topik: TopikLeo): boolean {
  const kata = kataPenting(teks), sumber = [...normal(topik.tanya), ...normal(topik.kata)];
  const lepas = kata.filter((k) => !memuat(sumber, k));
  return kata.length > 0 && lepas.length * 2 < kata.length && !lepas.some((k) => TINDAKAN.has(k));
}

export function cariTopikLeo(teks: string, topik: TopikLeo[]): TopikLeo[] {
  if (!teks.trim()) return topik.slice(0, 6);
  const kata = kataPenting(teks);
  const cocok = topik
    .map((t) => {
      const judul = normal(t.tanya), kunci = normal(t.kata);
      return { t, skor: kata.reduce((n, k) => n + (memuat(judul, k) ? 2 : 0) + (memuat(kunci, k) ? 1 : 0), 0) };
    })
    .filter((x) => x.skor > 0)
    .sort((a, b) => b.skor - a.skor);
  // yang jauh di bawah hasil teratas biasanya hanya kebetulan memuat satu kata umum, misalnya "barang"
  return cocok
    .filter((x) => x.skor > cocok[0].skor * 0.6)
    .slice(0, 4)
    .map((x) => x.t);
}
