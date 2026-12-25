import { createHash } from "node:crypto";
import type { Prisma, TagBerkas } from "@/prisma-klien/client";
import type { PenggunaSesi } from "@/lib/hakAkses";
import { catatAktivitas, type KlienDb } from "@/lib/log";
import { bolehAksesPerusahaan, perusahaanDokumenBaru } from "@/lib/perusahaan";
import { bersihkanNamaBerkas, deteksiTipe } from "@/lib/tipeBerkas";
import { JENIS_LAMPIRAN, jenisLampiran, type InfoEntitas, type JenisLampiran, type JenisEntitas } from "@/lib/lampiran/jenis";
import { idTersimpan, bolehAksesBerkas, ruangTersembunyi, berkasTersembunyi, PILIH_META, teks, syaratTag, type MetaBerkas } from "@/lib/lampiran/akses";

export const BATAS_UKURAN_BERKAS = 26_214_400;
export const BATAS_PERMINTAAN_UNGGAH = 27_262_976;

export const FOLDER_BAWAAN = "LAINNYA";

const TAG_BERKAS: readonly TagBerkas[] = ["REFERENSI", "HASIL", "DOKUMEN"];

export async function dalamTransaksi<T>(klien: KlienDb, fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  if ("$transaction" in klien) return klien.$transaction((tx) => fn(tx), { timeout: 60_000 });
  return fn(klien);
}

export async function catatLogBerkas(
  klien: KlienDb,
  pelaku: PenggunaSesi,
  b: { id: string; namaBerkas: string; folderKode: string; proyekId: string | null; perusahaanId: string; jenisEntitas: string | null },
  aksi: string,
  tambahan: { keterangan?: string | null; meta?: Record<string, Prisma.InputJsonValue | null> } = {},
): Promise<void> {
  await catatAktivitas(klien, pelaku, {
    aksi,
    jenis: "Berkas",
    nomor: b.namaBerkas,
    keterangan: tambahan.keterangan ?? null,
    modul: "berkas",
    entitasId: b.id,
    perusahaanId: b.perusahaanId,
    meta: { ...(tambahan.meta ?? {}), ...metaRuangLog(b.folderKode, b.jenisEntitas, b.proyekId) },
  });
}

export function metaRuangLog(folder: string | null, jenisEntitas: string | null, proyekId: string | null): { folder: string | null; folderKunci: string | null; jenisEntitas: string | null; proyekId: string | null } {
  return { folder, folderKunci: jenisLampiran(jenisEntitas)?.folderKunci ?? null, jenisEntitas: jenisEntitas ?? null, proyekId };
}

export type HasilBerkas<T> = { ok: true; nilai: T } | { ok: false; status: 400 | 401 | 403 | 404 | 411 | 413 | 415; galat: string };

export type MasukanBerkas = {
  berkas: FormDataEntryValue | null;
  folderKode?: string | null;
  jenisEntitas?: string | null;
  entitasId?: string | null;
  tag?: string | null;
  proyekId?: string | null;
  perusahaanId?: string | null;
  dataFormulir?: FormData;
};

export async function bacaFormulirTerbatas(request: Request, batas: number): Promise<FormData | 400 | 413> {
  if (!request.body) return 400;
  const pembaca = request.body.getReader();
  let terbaca = 0;
  let lewat = false;
  const terbatas = new ReadableStream<Uint8Array>({
    async pull(kendali) {
      const { done, value } = await pembaca.read();
      if (done) return kendali.close();
      terbaca += value.byteLength;
      if (terbaca > batas) {
        lewat = true;
        return kendali.error(new Error("Badan permintaan melewati batas"));
      }
      kendali.enqueue(value);
    },
  });
  try {
    return await new Response(terbatas, { headers: { "content-type": request.headers.get("content-type") ?? "" } }).formData();
  } catch {
    return lewat ? 413 : 400;
  }
}

const MB = (byte: number) => (Math.ceil((byte / 1024 / 1024) * 10) / 10).toLocaleString("id-ID", { maximumFractionDigits: 1 });

export async function simpanBerkas(klien: KlienDb, pengguna: PenggunaSesi, masukan: MasukanBerkas): Promise<HasilBerkas<MetaBerkas>> {
  const gagal = (status: 400 | 403 | 404 | 413 | 415, galat: string): HasilBerkas<MetaBerkas> => ({ ok: false, status, galat });
  const berkas = masukan.berkas;
  if (!(berkas instanceof File) || (berkas.size === 0 && !berkas.name)) return gagal(400, "Pilih berkas yang akan diunggah");
  if (berkas.size <= 0) return gagal(400, `Berkas ${berkas.name} kosong`);
  if (berkas.size > BATAS_UKURAN_BERKAS) return gagal(413, `Ukuran berkas maksimal 25 MB (${berkas.name} ${MB(berkas.size)} MB)`);

  const jenisMasukan = teks(masukan.jenisEntitas);
  let j: JenisLampiran | undefined;
  let info: InfoEntitas | null = null;
  const entitasId = teks(masukan.entitasId);
  if (jenisMasukan) {
    j = jenisLampiran(jenisMasukan);
    if (!j) return gagal(400, "Jenis lampiran tidak dikenal");
    if (!entitasId) return gagal(400, "Data tujuan lampiran wajib diisi");
    info = await j.baca(klien, entitasId);
    if (!info || !(await bolehAksesPerusahaan(info.perusahaanId, pengguna))) return gagal(404, "Data tujuan lampiran tidak ditemukan");
  }

  let perusahaanId: string;
  let proyekId: string | null;
  if (info) {
    perusahaanId = info.perusahaanId;
    proyekId = info.proyekId;
  } else {
    const fd = new FormData();
    const isianPerusahaan = teks(masukan.perusahaanId) || teks(masukan.dataFormulir?.get("perusahaanId"));
    if (isianPerusahaan) fd.set("perusahaanId", isianPerusahaan);
    try {
      perusahaanId = await perusahaanDokumenBaru(fd, klien);
    } catch (galat) {
      if (galat instanceof Error && Object.getPrototypeOf(galat) === Error.prototype) return gagal(400, galat.message);
      throw galat;
    }
    proyekId = teks(masukan.proyekId) || null;
    if (proyekId) {
      const p = await klien.proyek.findUnique({ where: { id: proyekId }, select: { perusahaanId: true } });
      if (!p || p.perusahaanId !== perusahaanId) return gagal(404, "Proyek tidak ditemukan");
    }
  }

  const folderKode = teks(masukan.folderKode) || j?.folderBawaan || FOLDER_BAWAAN;
  if (!(await klien.folderBerkas.findUnique({ where: { kode: folderKode }, select: { kode: true } }))) return gagal(400, "Folder tidak dikenal");

  const tagMasukan = teks(masukan.tag);
  if (tagMasukan && !(TAG_BERKAS as readonly string[]).includes(tagMasukan)) return gagal(400, "Tag berkas tidak dikenal");
  const tag: TagBerkas | null = tagMasukan ? (tagMasukan as TagBerkas) : j ? "REFERENSI" : null;

  const jenisEntitas = j ? jenisMasukan : null;
  if (!bolehAksesBerkas(pengguna, { jenisEntitas }, "unggah")) return gagal(403, "Anda tidak punya hak mengunggah berkas di sini");
  if (berkasTersembunyi({ folderKode, jenisEntitas, proyekId }, await ruangTersembunyi(klien, pengguna))) return gagal(403, "Anda tidak punya akses ke folder atau proyek ini");

  const isi = new Uint8Array(await berkas.arrayBuffer());
  if (isi.byteLength <= 0) return gagal(400, `Berkas ${berkas.name} kosong`);
  if (isi.byteLength > BATAS_UKURAN_BERKAS) return gagal(413, `Ukuran berkas maksimal 25 MB (${berkas.name} ${MB(isi.byteLength)} MB)`);
  const tipe = deteksiTipe(isi, berkas.name);
  if (!tipe.ok) return gagal(415, tipe.galat);
  const namaBerkas = bersihkanNamaBerkas(berkas.name, tipe.ekstensi);
  const sha256 = createHash("sha256").update(isi).digest("hex");

  const nilai = await dalamTransaksi(klien, async (tx) => {
    const b = await tx.berkas.create({
      data: {
        perusahaanId,
        folderKode,
        namaBerkas,
        tipeMime: tipe.tipeMime,
        ukuran: isi.byteLength,
        sha256,
        jenisEntitas,
        entitasId: j ? entitasId : null,
        tag,
        proyekId,
        diunggahOlehId: idTersimpan(pengguna),
        diunggahOlehNama: pengguna.nama,
      },
      select: PILIH_META,
    });
    await tx.isiBerkas.create({ data: { berkasId: b.id, isi } });
    await catatLogBerkas(tx, pengguna, b, "UNGGAH", {
      keterangan: j && info ? `Lampiran ${j.label} ${info.label}` : null,
      meta: { jenisEntitas: b.jenisEntitas, entitasId: b.entitasId, ukuran: b.ukuran, tipeMime: b.tipeMime },
    });
    return b;
  });
  return { ok: true, nilai };
}

export async function daftarBerkasAktifEntitas(klien: KlienDb, jenisEntitas: JenisEntitas, entitasId: string, opsi: { tag?: TagBerkas } = {}): Promise<MetaBerkas[]> {
  return klien.berkas.findMany({
    where: { AND: [{ jenisEntitas, entitasId, dihapusPada: null, isiDihapusPada: null }, opsi.tag ? syaratTag(opsi.tag) : {}] },
    select: PILIH_META,
    orderBy: [{ dibuatPada: "asc" }, { id: "asc" }],
  });
}

export async function buangSatuBerkas(tx: KlienDb, berkasId: string, pengguna: PenggunaSesi, opsi: { keterangan?: string | null } = {}): Promise<boolean> {
  const sekarang = new Date();
  const b = await tx.berkas.findUnique({ where: { id: berkasId }, select: PILIH_META });
  if (!b || b.dihapusPada || b.isiDihapusPada) return false;
  const hasil = await tx.berkas.updateMany({ where: { id: berkasId, dihapusPada: null }, data: { dihapusPada: sekarang, dihapusOlehId: idTersimpan(pengguna), dihapusOlehNama: pengguna.nama } });
  if (hasil.count === 0) return false;
  await tx.tautanBagiBerkas.updateMany({ where: { berkasId, dicabutPada: null }, data: { dicabutPada: sekarang, dicabutOlehId: idTersimpan(pengguna) } });
  await catatLogBerkas(tx, pengguna, b, "BUANG", { keterangan: opsi.keterangan ?? null });
  return true;
}

export async function buangLampiranEntitas(tx: KlienDb, jenisEntitas: JenisEntitas, entitasId: string, pengguna: PenggunaSesi, opsi: { tag?: TagBerkas } = {}): Promise<number> {
  const j: JenisLampiran = JENIS_LAMPIRAN[jenisEntitas];
  const aktif = await daftarBerkasAktifEntitas(tx, jenisEntitas, entitasId, opsi);
  if (aktif.length === 0) return 0;
  const sekarang = new Date();
  const ids = aktif.map((b) => b.id);
  await tx.berkas.updateMany({ where: { id: { in: ids }, dihapusPada: null }, data: { dihapusPada: sekarang, dihapusOlehId: idTersimpan(pengguna), dihapusOlehNama: pengguna.nama } });
  await tx.tautanBagiBerkas.updateMany({ where: { berkasId: { in: ids }, dicabutPada: null }, data: { dicabutPada: sekarang, dicabutOlehId: idTersimpan(pengguna) } });
  await catatAktivitas(tx, pengguna, {
    aksi: "BUANG",
    jenis: "Berkas",
    nomor: `${j.label} ${entitasId}`,
    keterangan: `${aktif.length} lampiran ${j.label} dibuang bersama data induknya`,
    modul: "berkas",
    entitasId,
    perusahaanId: aktif[0].perusahaanId,
    meta: { jumlah: aktif.length, berkasIds: ids, ...metaRuangLog(j.folderKunci ?? j.folderBawaan, jenisEntitas, aktif[0].proyekId) },
  });
  return aktif.length;
}

export async function sinkronProyekLampiran(tx: KlienDb, jenisEntitas: JenisEntitas, entitasId: string, proyekIdBaru: string | null): Promise<number> {
  const r = await tx.berkas.updateMany({ where: { jenisEntitas, entitasId }, data: { proyekId: proyekIdBaru } });
  return r.count;
}
