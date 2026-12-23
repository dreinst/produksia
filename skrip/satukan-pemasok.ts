import "dotenv/config";
import { readFileSync } from "node:fs";
import { db } from "../src/lib/db";
import { kunciNamaPemasok as kunci } from "../src/lib/namaPemasok";
import type { Prisma } from "../src/prisma-klien/client";
import { argumen, dalamTransaksi, pastikanArgumen } from "./tujuan-basis-data";

/*
 * Menyatukan pemasok kembar menurut daftar di luar repo (isinya nama vendor asli), sekaligus mengisi bidang usaha, jumlah
 * acara menurut RAB, dan nama lain.
 *
 *   npx tsx skrip/satukan-pemasok.ts --daftar=<berkas.json> [--terapkan] [--produksi]
 *   npx tsx skrip/satukan-pemasok.ts --batal [--terapkan] [--produksi]      membatalkan penyatuan terakhir
 *                                                                          (pemasok yang sudah diubah orang dibiarkan)
 *
 * Berkas: { "tahunAcara": 2026, "vendor": [{ "nama", "bidang", "jumlahAcara", "gabung": [nama di Pemasok], "alias": [] }] }
 *
 * Tanpa --terapkan hanya mencetak rencana. Semua ditulis dalam satu transaksi dan aman diulang. Rujukan ke Pemasok dicari
 * dari katalog PostgreSQL, jadi tabel baru ikut pindah. Baris anggaran tidak diubah: nama vendor di sana dikenali lewat
 * AliasPemasok. Bidang yang sudah diisi orang tidak ditimpa. Keadaan awal disimpan di PenyatuanPemasok untuk --batal.
 */

type Tx = Prisma.TransactionClient;
type Vendor = { nama: string; bidang?: string | null; jumlahAcara?: number | null; gabung: string[]; alias?: string[] };
type Berkas = { tahunAcara: number; vendor: Vendor[] };
type Rujukan = { tabel: string; kolom: string };
type Rujuk = Rujukan & { id: string[] };
type Pindah = Rujukan & { dari: string; id: string[] };
/** Baris disimpan sebagai teks jsonb dari PostgreSQL supaya angka dan waktunya kembali persis. */
type Kelompok = { targetId: string; kode: string; sebelum: string; sesudah: string; sumber: string[]; pindah: Pindah[]; barangDihapus: string[]; bersamaDiubah: { id: string; dari: boolean }[]; aliasBaru: string[]; punyaTarget: Rujuk[] };

const PELAKU = "Skrip satukan pemasok";
const KOLOM_KONTAK = ["alamat", "telepon", "mataUangId"] as const;
const kutip = (n: string) => `"${n.replace(/"/g, '""')}"`;

function bacaBerkas(alamat: string): Berkas {
  const b = JSON.parse(readFileSync(alamat, "utf8")) as Berkas;
  if (!Number.isInteger(b.tahunAcara) || !Array.isArray(b.vendor)) throw new Error("Berkas daftar harus memuat tahunAcara dan vendor");
  const pemilik = new Map<string, string>();
  for (const v of b.vendor) {
    if (!v.nama?.trim() || !Array.isArray(v.gabung) || v.gabung.length === 0) throw new Error(`Vendor tanpa nama atau gabung: ${JSON.stringify(v.nama)}`);
    if (v.jumlahAcara != null && !(Number.isInteger(v.jumlahAcara) && v.jumlahAcara >= 0)) throw new Error(`Jumlah acara ${v.nama} tidak sah`);
    for (const k of new Set([v.nama, ...v.gabung, ...(v.alias ?? [])].map(kunci))) {
      if (pemilik.has(k)) throw new Error(`Nama "${k}" dipakai dua vendor di berkas: ${pemilik.get(k)} dan ${v.nama}`);
      pemilik.set(k, v.nama);
    }
  }
  return b;
}

/** Semua kolom yang merujuk Pemasok menurut kunci asing. Kolom pemasokId tanpa kunci asing dianggap salah skema. */
async function cariRujukan(tx: Tx): Promise<Rujukan[]> {
  const fk = await tx.$queryRaw<(Rujukan & { kolomJumlah: number })[]>`
    SELECT r.relname::text AS tabel, a.attname::text AS kolom, cardinality(c.conkey)::int AS "kolomJumlah"
    FROM pg_constraint c JOIN pg_class r ON r.oid = c.conrelid JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
    WHERE c.contype = 'f' AND c.confrelid = '"Pemasok"'::regclass ORDER BY 1, 2`;
  if (fk.some((f) => f.kolomJumlah !== 1)) throw new Error("Ada kunci asing gabungan ke Pemasok; skrip ini belum menanganinya");
  const kolom = await tx.$queryRaw<Rujukan[]>`SELECT table_name::text AS tabel, column_name::text AS kolom FROM information_schema.columns WHERE table_schema = current_schema() AND column_name ILIKE '%pemasokId%'`;
  const tanpa = kolom.filter((k) => !fk.some((f) => f.tabel === k.tabel && f.kolom === k.kolom));
  if (tanpa.length) throw new Error(`Kolom merujuk pemasok tanpa kunci asing: ${tanpa.map((t) => `${t.tabel}.${t.kolom}`).join(", ")}`);
  return fk.map(({ tabel, kolom: k }) => ({ tabel, kolom: k }));
}

/** Menahan tulisan lain ke Pemasok dan semua perujuknya sampai transaksi selesai, supaya tidak ada baris baru yang ikut terhapus. */
async function kunciTabel(tx: Tx, rujukan: Rujukan[]): Promise<void> {
  const tabel = [...new Set(["Pemasok", ...rujukan.map((r) => r.tabel)])].map(kutip).join(", ");
  await tx.$executeRawUnsafe(`LOCK TABLE ${tabel} IN SHARE ROW EXCLUSIVE MODE`);
}

const barisTeks = async (tx: Tx, tabel: string, ids: string[]) =>
  new Map((await tx.$queryRawUnsafe<{ id: string; isi: string }[]>(`SELECT t."id", to_jsonb(t)::text AS isi FROM ${kutip(tabel)} t WHERE t."id" = ANY($1)`, ids)).map((b) => [b.id, b.isi]));
const sisipTeks = (tx: Tx, tabel: string, isi: string) => tx.$executeRawUnsafe(`INSERT INTO ${kutip(tabel)} SELECT * FROM jsonb_populate_record(NULL::${kutip(tabel)}, $1::jsonb)`, isi);

async function satukan(tx: Tx, b: Berkas, terapkan: boolean): Promise<void> {
  const rujukan = await cariRujukan(tx);
  if (terapkan) await kunciTabel(tx, rujukan);
  console.log(`Rujukan ke Pemasok: ${rujukan.map((r) => `${r.tabel}.${r.kolom}`).join(", ")}`);
  const semua = await tx.pemasok.findMany({ orderBy: { kode: "asc" } });
  const alias = new Map((await tx.aliasPemasok.findMany()).map((a) => [a.kunci, a.pemasokId]));
  const kelompok: Kelompok[] = [];
  const log: { nomor: string; keterangan: string; entitasId: string }[] = [];
  const hilang: string[] = [], dilewati: string[] = [];
  // pemasok hasil penyatuan sebelumnya tetap yang dipertahankan, walau ada nama kembar baru berkode lebih awal
  const pernahTarget = new Set((await tx.penyatuanPemasok.findMany({ select: { isi: true } })).flatMap((r) => (r.isi as unknown as Kelompok[]).map((k) => k.targetId)));
  const n = { satu: 0, hapus: 0, nama: 0, bidang: 0, acara: 0, alias: 0, pindah: 0, barangKembar: 0 };

  for (const v of b.vendor) {
    const kunciGabung = new Set([v.nama, ...v.gabung].map(kunci));
    const anggota = semua.filter((p) => kunciGabung.has(kunci(p.nama)));
    // sudah disatukan pada jalan sebelumnya: namanya tinggal alias (dan mungkin sudah diganti orang)
    const lewatAlias = new Set([...kunciGabung].flatMap((k) => alias.get(k) ?? []));
    const pemilikAlias = semua.filter((p) => lewatAlias.has(p.id) && !anggota.includes(p));
    if (pemilikAlias.length + (anggota.length ? 1 : 0) > 1) {
      // mis. pemasoknya diganti nama orang; belum tentu masih vendor yang sama, jadi tidak digabung dan vendor lain tetap jalan
      dilewati.push(`${v.nama}: sebagian namanya sudah menjadi nama lain dari ${pemilikAlias.map((p) => `${p.nama} (${p.kode})`).join(", ")}, sedangkan ${anggota.map((p) => `${p.nama} (${p.kode})`).join(", ")} masih berdiri sendiri`);
      continue;
    }
    anggota.push(...pemilikAlias);
    if (anggota.length === 0) { hilang.push(v.nama); continue; }
    // urutan pilihan: hasil penyatuan sebelumnya, pemilik nama lain, lalu yang namanya sama dengan vendornya
    const bobot = (p: (typeof anggota)[number]) => 4 * Number(pernahTarget.has(p.id)) + 2 * Number(lewatAlias.has(p.id)) + Number(kunci(p.nama) === kunci(v.nama));
    const target = anggota.reduce((a, p) => (bobot(p) > bobot(a) ? p : a));
    const sumber = anggota.filter((p) => p !== target);

    const ubah: Record<string, unknown> = {};
    if (kunciGabung.has(kunci(target.nama)) && target.nama !== v.nama) ubah.nama = v.nama;
    if (v.bidang && !target.bidang) ubah.bidang = v.bidang;
    if (v.jumlahAcara != null && (target.jumlahAcara !== v.jumlahAcara || target.tahunAcara !== b.tahunAcara)) { ubah.jumlahAcara = v.jumlahAcara; ubah.tahunAcara = b.tahunAcara; }
    for (const k of KOLOM_KONTAK) {
      const isi = [...new Set(anggota.map((p) => p[k]).filter(Boolean))];
      if (isi.length > 1) throw new Error(`${v.nama}: ${k} berbeda di antara nama yang disatukan; samakan dulu di halaman Pemasok`);
      if (isi.length && !target[k]) ubah[k] = isi[0];
    }
    const namaAkhir = (ubah.nama as string | undefined) ?? target.nama;
    const aliasBaru = new Map<string, string>();
    for (const nama of [...anggota.map((p) => p.nama), ...v.gabung.filter((g) => anggota.some((p) => kunci(p.nama) === kunci(g))), ...(v.alias ?? [])]) {
      if (nama === namaAkhir || alias.has(kunci(nama)) || aliasBaru.has(kunci(nama))) continue;
      aliasBaru.set(kunci(nama), nama);
    }
    for (const k of [...aliasBaru.keys(), ...kunciGabung]) {
      const lain = semua.find((p) => kunci(p.nama) === k && !anggota.includes(p));
      if (lain) throw new Error(`Nama "${k}" untuk ${v.nama} masih dipakai pemasok ${lain.kode}`);
    }
    for (const a of v.alias ?? []) if (alias.has(kunci(a)) && alias.get(kunci(a)) !== target.id) throw new Error(`Nama lain "${a}" untuk ${v.nama} sudah milik pemasok lain`);
    if (sumber.length === 0 && Object.keys(ubah).length === 0 && aliasBaru.size === 0) continue;

    const ids = sumber.map((p) => p.id);
    // baris RAB yang sama tercatat di beberapa nama yang kini satu: sisakan satu, utamakan milik target
    const barang = await tx.barangPemasok.findMany({ where: { pemasokId: { in: [target.id, ...ids] } }, select: { id: true, pemasokId: true, kunciSumber: true, bersama: true }, orderBy: { id: "asc" } });
    barang.sort((x, y) => Number(y.pemasokId === target.id) - Number(x.pemasokId === target.id));
    const simpan = new Map<string, (typeof barang)[number]>(), buang: typeof barang = [];
    for (const x of barang) if (simpan.has(x.kunciSumber)) buang.push(x); else simpan.set(x.kunciSumber, x);
    const bersamaDiubah: Kelompok["bersamaDiubah"] = [];
    for (const k of new Set(buang.map((x) => x.kunciSumber))) {
      const s = simpan.get(k)!;
      const bersama = (await tx.barangPemasok.count({ where: { kunciSumber: k, pemasokId: { notIn: [target.id, ...ids] } } })) > 0;
      if (s.bersama !== bersama) bersamaDiubah.push({ id: s.id, dari: s.bersama });
    }
    const dibuang = new Set(buang.map((x) => x.id));
    const pindah: Pindah[] = [];
    for (const r of rujukan) {
      const baris = ids.length ? await tx.$queryRawUnsafe<{ id: string; dari: string }[]>(`SELECT "id", ${kutip(r.kolom)} AS dari FROM ${kutip(r.tabel)} WHERE ${kutip(r.kolom)} = ANY($1) ORDER BY "id"`, ids) : [];
      for (const dari of ids) {
        const id = baris.filter((x) => x.dari === dari && !(r.tabel === "BarangPemasok" && dibuang.has(x.id))).map((x) => x.id);
        if (id.length) pindah.push({ ...r, dari, id });
      }
    }

    // dokumen yang sudah milik target sebelum penyatuan; selain ini dan yang dipindah berarti dokumen baru saat batal
    const punyaTarget: Rujuk[] = [];
    if (sumber.length) for (const r of rujukan) if (r.tabel !== "AliasPemasok") {
      const baris = await tx.$queryRawUnsafe<{ id: string }[]>(`SELECT "id" FROM ${kutip(r.tabel)} WHERE ${kutip(r.kolom)} = $1 ORDER BY "id"`, target.id);
      punyaTarget.push({ ...r, id: baris.map((x) => x.id) });
    }

    const jumlahPindah = pindah.reduce((t, p) => t + p.id.length, 0);
    if (sumber.length) {
      n.satu++;
      const teks = `${sumber.map((p) => `${p.nama} (${p.kode})`).join(", ")} disatukan ke ${namaAkhir} (${target.kode}), ${jumlahPindah} rujukan dipindah${buang.length ? `, ${buang.length} barang kembar digabung` : ""}`;
      console.log(`  SATUKAN ${teks}`);
      log.push({ nomor: target.kode, keterangan: teks, entitasId: target.id });
    }
    if (ubah.nama) { n.nama++; console.log(`  NAMA    ${target.nama} menjadi ${v.nama}`); }
    n.hapus += sumber.length; n.bidang += ubah.bidang ? 1 : 0; n.acara += "jumlahAcara" in ubah ? 1 : 0; n.alias += aliasBaru.size; n.pindah += jumlahPindah; n.barangKembar += buang.length;
    if (!terapkan) continue;

    const sebelum = (await barisTeks(tx, "Pemasok", [target.id])).get(target.id)!;
    const barisSumber = await barisTeks(tx, "Pemasok", ids);
    const barangDihapus = [...(await barisTeks(tx, "BarangPemasok", [...dibuang])).values()];
    await tx.barangPemasok.deleteMany({ where: { id: { in: [...dibuang] } } });
    for (const s of bersamaDiubah) await tx.barangPemasok.update({ where: { id: s.id }, data: { bersama: !s.dari } });
    for (const p of pindah) await tx.$executeRawUnsafe(`UPDATE ${kutip(p.tabel)} SET ${kutip(p.kolom)} = $1 WHERE "id" = ANY($2)`, target.id, p.id);
    for (const r of rujukan) {
      const [{ sisa }] = await tx.$queryRawUnsafe<{ sisa: number }[]>(`SELECT count(*)::int AS sisa FROM ${kutip(r.tabel)} WHERE ${kutip(r.kolom)} = ANY($1)`, ids);
      if (sisa) throw new Error(`${v.nama}: masih ada ${sisa} baris ${r.tabel} yang belum pindah`);
    }
    await tx.pemasok.deleteMany({ where: { id: { in: ids } } });
    if (Object.keys(ubah).length) await tx.pemasok.update({ where: { id: target.id }, data: ubah });
    const dibuat: string[] = [];
    for (const [k, nama] of aliasBaru) { dibuat.push((await tx.aliasPemasok.create({ data: { pemasokId: target.id, nama, kunci: k } })).id); alias.set(k, target.id); }
    kelompok.push({ targetId: target.id, kode: target.kode, sebelum, sesudah: (await barisTeks(tx, "Pemasok", [target.id])).get(target.id)!, sumber: ids.map((i) => barisSumber.get(i)!), pindah, barangDihapus, bersamaDiubah, aliasBaru: dibuat, punyaTarget });
  }

  if (hilang.length) console.log(`  LEWAT   ${hilang.length} vendor tidak ada di Pemasok: ${hilang.join(", ")}`);
  for (const d of dilewati) console.log(`  PERIKSA ${d}. Tidak digabung.`);
  const ringkas = `${n.satu} kelompok disatukan, ${n.hapus} nama kembar dilebur, ${n.nama} nama dirapikan, ${n.bidang} bidang diisi, ${n.acara} jumlah acara diisi, ${n.alias} nama lain dicatat, ${n.pindah} rujukan dipindah, ${n.barangKembar} barang kembar digabung${dilewati.length ? `, ${dilewati.length} vendor perlu diperiksa` : ""}`;
  console.log(`Jumlah: ${ringkas}. Pemasok ${semua.length} menjadi ${semua.length - n.hapus}.`);
  if (!terapkan || kelompok.length === 0) return;
  const { id } = await tx.penyatuanPemasok.create({ data: { isi: kelompok as unknown as Prisma.InputJsonValue } });
  await tx.logAktivitas.createMany({
    data: [...log, { nomor: "Penyatuan pemasok", keterangan: ringkas, entitasId: null }].map((l) => ({ penggunaNama: PELAKU, aksi: "SATUKAN", jenis: "Pemasok", modul: "pemasok", meta: { penyatuanId: id }, ...l })),
  });
}

async function batalkan(tx: Tx, terapkan: boolean): Promise<void> {
  const rujukan = await cariRujukan(tx);
  if (terapkan) await kunciTabel(tx, rujukan);
  const r = await tx.penyatuanPemasok.findFirst({ orderBy: [{ dibuatPada: "desc" }, { id: "desc" }] });
  if (!r) { console.log("Tidak ada penyatuan yang bisa dibatalkan."); return; }
  const semua = r.isi as unknown as Kelompok[];
  console.log(`Penyatuan ${r.dibuatPada.toISOString()}: ${semua.length} pemasok berubah, ${semua.reduce((t, k) => t + k.sumber.length, 0)} nama dilebur`);
  const terhalang = new Map<Kelompok, string[]>(), baru: string[] = [];
  const kini = await barisTeks(tx, "Pemasok", semua.map((k) => k.targetId));
  for (const k of semua) {
    const alasan: string[] = [], isiSumber = k.sumber.map((x) => JSON.parse(x) as { kode: string; nama: string });
    const teksKini = kini.get(k.targetId);
    if (!teksKini) alasan.push("pemasoknya sudah dihapus sesudah penyatuan");
    else if (teksKini !== k.sesudah) {
      const a = JSON.parse(k.sesudah) as Record<string, unknown>, b = JSON.parse(teksKini) as Record<string, unknown>;
      alasan.push(`sudah diubah sesudah penyatuan (${[...new Set([...Object.keys(a), ...Object.keys(b)])].filter((x) => a[x] !== b[x]).join(", ")})`);
    }
    for (const p of k.pindah) {
      const [{ ada }] = await tx.$queryRawUnsafe<{ ada: number }[]>(`SELECT count(*)::int AS ada FROM ${kutip(p.tabel)} WHERE "id" = ANY($1) AND ${kutip(p.kolom)} = $2`, p.id, k.targetId);
      if (ada !== p.id.length) alasan.push(`${p.id.length - ada} baris ${p.tabel} sudah berubah pemasok atau dihapus`);
    }
    const kodeTerpakai = await tx.pemasok.findMany({ where: { kode: { in: isiSumber.map((x) => x.kode) } }, select: { kode: true } });
    if (kodeTerpakai.length) alasan.push(`kode lama ${kodeTerpakai.map((x) => x.kode).join(", ")} sudah dipakai pemasok baru`);
    const anggaran = [...new Set(k.barangDihapus.flatMap((x) => (JSON.parse(x) as { barisAnggaranId: string | null }).barisAnggaranId ?? []))];
    if ((await tx.barisAnggaranProyek.count({ where: { id: { in: anggaran } } })) !== anggaran.length) alasan.push("baris anggaran dari barang yang digabung sudah dihapus");

    const nama = (JSON.parse(teksKini ?? k.sesudah) as { nama: string }).nama;
    if (alasan.length) { terhalang.set(k, alasan); console.log(`  TERHALANG ${k.kode} ${nama}: ${alasan.join("; ")}`); continue; }
    for (const p of k.punyaTarget) {
      const lama = [...p.id, ...k.pindah.filter((x) => x.tabel === p.tabel && x.kolom === p.kolom).flatMap((x) => x.id)];
      const baris = await tx.$queryRawUnsafe<{ nomor: string | null }[]>(`SELECT to_jsonb(t)->>'nomor' AS nomor FROM ${kutip(p.tabel)} t WHERE ${kutip(p.kolom)} = $1 AND NOT ("id" = ANY($2)) ORDER BY 1`, k.targetId, lama);
      if (!baris.length) continue;
      const nomor = baris.flatMap((x) => x.nomor ?? []);
      baru.push(`${k.kode}: ${baris.length} ${p.tabel} baru${nomor.length ? ` (${nomor.slice(0, 5).join(", ")}${nomor.length > 5 ? ", dan lainnya" : ""})` : ""}`);
      console.log(`  PERINGATAN ${k.kode} ${nama}: ${baru[baru.length - 1].slice(k.kode.length + 2)} sesudah penyatuan tetap di pemasok ini. Periksa apakah milik ${isiSumber.map((x) => `${x.nama} (${x.kode})`).join(", ")}`);
    }
  }
  const kelompok = semua.filter((k) => !terhalang.has(k)).reverse();
  console.log(`Jumlah: ${kelompok.length} pemasok bisa dikembalikan, ${terhalang.size} terhalang dan dibiarkan, ${baru.length} peringatan dokumen baru.`);
  if (terapkan && kelompok.length === 0) throw new Error("Tidak ada yang dibatalkan: semua pemasok terhalang");
  if (!terapkan) return;
  for (const k of kelompok) {
    await tx.aliasPemasok.deleteMany({ where: { id: { in: k.aliasBaru } } });
    await tx.$executeRawUnsafe(
      `UPDATE "Pemasok" p SET ("nama", "bidang", "jumlahAcara", "tahunAcara", "alamat", "telepon", "mataUangId") = (SELECT s."nama", s."bidang", s."jumlahAcara", s."tahunAcara", s."alamat", s."telepon", s."mataUangId" FROM jsonb_populate_record(NULL::"Pemasok", $1::jsonb) s) WHERE p."id" = $2`,
      k.sebelum, k.targetId);
    for (const s of k.sumber) await sisipTeks(tx, "Pemasok", s);
    for (const p of k.pindah) await tx.$executeRawUnsafe(`UPDATE ${kutip(p.tabel)} SET ${kutip(p.kolom)} = $1 WHERE "id" = ANY($2)`, p.dari, p.id);
    for (const s of k.bersamaDiubah) await tx.barangPemasok.update({ where: { id: s.id }, data: { bersama: s.dari } });
    for (const b of k.barangDihapus) await sisipTeks(tx, "BarangPemasok", b);
  }
  // yang terhalang tetap tercatat, jadi --batal bisa diulang untuk sisanya
  if (terhalang.size) await tx.penyatuanPemasok.update({ where: { id: r.id }, data: { isi: [...terhalang.keys()] as unknown as Prisma.InputJsonValue } });
  else await tx.penyatuanPemasok.delete({ where: { id: r.id } });
  const keterangan = `Penyatuan ${r.dibuatPada.toISOString()} dibatalkan, ${kelompok.length} pemasok dikembalikan${terhalang.size ? `, ${terhalang.size} dibiarkan (${[...terhalang.keys()].map((k) => k.kode).join(", ")})` : ""}${baru.length ? `. Dokumen baru yang perlu diperiksa: ${baru.join("; ")}` : ""}`;
  await tx.logAktivitas.create({ data: { penggunaNama: PELAKU, aksi: "BATAL_SATUKAN", jenis: "Pemasok", modul: "pemasok", nomor: "Penyatuan pemasok", keterangan, meta: { penyatuanId: r.id } } });
}

async function main() {
  pastikanArgumen(["--daftar=", "--batal", "--terapkan", "--produksi"]);
  const alamat = argumen("--daftar"), batal = process.argv.includes("--batal"), terapkan = process.argv.includes("--terapkan");
  if (batal === Boolean(alamat)) throw new Error("Isi salah satu: --daftar=<berkas.json> atau --batal");
  const berkas = alamat ? bacaBerkas(alamat) : null;
  await dalamTransaksi(terapkan, (tx) => (berkas ? satukan(tx, berkas, terapkan) : batalkan(tx, terapkan)));
  console.log(terapkan ? "SELESAI, tersimpan dalam satu transaksi." : "Belum ada yang ditulis. Tambahkan --terapkan untuk menulis.");
}

main().catch((e) => { console.error(`GAGAL: ${(e as Error).message}`); process.exitCode = 1; }).finally(() => db.$disconnect());
