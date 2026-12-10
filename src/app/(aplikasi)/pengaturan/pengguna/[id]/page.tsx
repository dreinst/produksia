import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { wajibHak, PANJANG_KATA_SANDI_MINIMUM } from "@/lib/otentikasi";
import { DAFTAR_PERAN, LABEL_PERAN, PERAN_TAMBAHAN_BOLEH, peranTertinggi, peranUsang } from "@/lib/hakAkses";
import { aturAksesPerusahaanFormulir, aturUlangKataSandiFormulir, hapusPenggunaFormulir, ubahPenggunaFormulir } from "@/lib/aksi/pengguna";
import { daftarPerusahaan, idPerusahaanTerakses, penggunaTercakup } from "@/lib/perusahaan";
import FormulirAksi from "@/komponen/FormulirAksi";
import KepalaHalaman from "@/komponen/ui/KepalaHalaman";

export default async function HalamanUbahPengguna({ params }: { params: Promise<{ id: string }> }) {
  const saya = await wajibHak("pengguna.kelola");
  const { id } = await params;
  const pengguna = await db.pengguna.findUnique({
    where: { id },
    select: { id: true, nama: true, namaPengguna: true, email: true, nomorTelepon: true, peran: true, peranTambahan: true, aktif: true, dibuatPada: true, karyawan: { select: { kode: true, nama: true, perusahaan: { select: { kode: true } } }, orderBy: { kode: "asc" } } },
  });
  // pengguna yang aksesnya lebih luas dari pengelola ini diperlakukan seperti tidak ada (temuan tinjau T1 no. 1)
  if (!pengguna || !(await penggunaTercakup(saya, pengguna.id))) notFound();
  const [daftarSemua, barisAkses, aksesSaya] = await Promise.all([
    daftarPerusahaan(true),
    db.aksesPerusahaan.findMany({ where: { penggunaId: pengguna.id }, select: { perusahaanId: true } }),
    idPerusahaanTerakses(saya),
  ]);
  // pengelola hanya bisa memberi perusahaan yang ia akses sendiri
  const semuaPerusahaan = aksesSaya ? daftarSemua.filter((p) => aksesSaya.includes(p.id)) : daftarSemua;
  const aksesTersimpan = barisAkses.length ? new Set(barisAkses.map((a) => a.perusahaanId)) : null;

  const diriSendiri = pengguna.id === saya.id;
  const bolehSentuh = !peranTertinggi(pengguna.peran) || peranTertinggi(saya.peran);
  // peran usang (Kasir) hanya tampil untuk pengguna yang memang masih berperan itu
  const peranTersedia = DAFTAR_PERAN.filter((p) => p === pengguna.peran || (!peranUsang(p) && (!peranTertinggi(p) || peranTertinggi(saya.peran))));

  return (
    <div className="space-y-6">
      <KepalaHalaman
        jejak={[{ label: "Administrasi" }, { label: "Pengaturan" }, { label: "Pengguna", href: "/pengaturan/pengguna" }]}
        judul={pengguna.nama}
        subjudul={`@${pengguna.namaPengguna}${pengguna.email ? ` · ${pengguna.email}` : ""} · dibuat ${pengguna.dibuatPada.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })}`}
        aksi={
          <Link href="/pengaturan/pengguna" className="tombol tombol-garis">
            Kembali ke daftar
          </Link>
        }
      />

      {!bolehSentuh && (
        <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Akun berperan Superadmin/Pemilik hanya bisa diubah oleh Superadmin atau Pemilik lain.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <FormulirAksi aksi={ubahPenggunaFormulir.bind(null, pengguna.id)} className="kartu space-y-4" pesanSukses="Perubahan disimpan.">
          <h2 className="judul-kartu">Data akun</h2>
          <div className="bidang">
            <label className="label" htmlFor="nama">Nama</label>
            <input id="nama" name="nama" defaultValue={pengguna.nama} required disabled={!bolehSentuh} className="isian" />
          </div>
          <div className="bidang">
            <label className="label" htmlFor="namaPengguna">Nama pengguna</label>
            <input id="namaPengguna" name="namaPengguna" defaultValue={pengguna.namaPengguna} required autoCapitalize="none" spellCheck={false} disabled={!bolehSentuh} className="isian" />
            <span className="petunjuk">Identitas masuk; mengubahnya berarti pengguna masuk dengan nama baru</span>
          </div>
          <div className="bidang">
            <label className="label" htmlFor="email">Email (opsional)</label>
            <input id="email" name="email" type="email" defaultValue={pengguna.email ?? ""} disabled={!bolehSentuh} className="isian" />
          </div>
          <div className="bidang">
            <label className="label" htmlFor="nomorTelepon">Nomor WhatsApp</label>
            <input id="nomorTelepon" name="nomorTelepon" type="tel" placeholder="6281234567890" defaultValue={pengguna.nomorTelepon ?? ""} disabled={!bolehSentuh} className="isian" />
            <span className="petunjuk">Format 62 tanpa plus, mis. 6281234567890. Wajib untuk semua peran kecuali Guest.</span>
          </div>
          <div className="bidang">
            <label className="label" htmlFor="peran">Peran</label>
            <select id="peran" name="peran" defaultValue={pengguna.peran} disabled={!bolehSentuh || diriSendiri} className="isian">
              {peranTersedia.map((p) => (
                <option key={p} value={p}>
                  {LABEL_PERAN[p]}
                </option>
              ))}
            </select>
            {diriSendiri && <span className="petunjuk">Peran akun sendiri tidak bisa diubah</span>}
          </div>
          <fieldset className="bidang" disabled={!bolehSentuh || diriSendiri}>
            <legend className="label mb-1">Peran tambahan (opsional)</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {PERAN_TAMBAHAN_BOLEH.map((p) => (
                <label key={p} className="flex items-center gap-2 text-sm text-slate-800">
                  <input type="checkbox" name="peranTambahan" value={p} defaultChecked={pengguna.peranTambahan.includes(p)} className="h-4 w-4 rounded border-slate-300" />
                  {LABEL_PERAN[p]}
                </label>
              ))}
            </div>
            {!(!bolehSentuh || diriSendiri) && <input type="hidden" name="peranTambahanDikirim" value="1" />}
            <span className="petunjuk">Untuk pengguna yang juga bekerja di pemasaran, mis. Admin yang juga desainer. Hak = gabungan peran utama dan tambahan.</span>
          </fieldset>
          <label className="flex items-center gap-2 text-sm text-slate-800">
            <input type="checkbox" name="aktif" defaultChecked={pengguna.aktif} disabled={!bolehSentuh || diriSendiri} className="h-4 w-4 rounded border-slate-300" />
            Akun aktif (boleh masuk)
          </label>
          {pengguna.karyawan.length > 0 && (
            <p className="text-xs text-slate-500">
              Terhubung ke karyawan {pengguna.karyawan.map((k) => `${k.kode} · ${k.nama} (${k.perusahaan.kode})`).join(", ")}
            </p>
          )}
          <button type="submit" className="tombol tombol-utama" disabled={!bolehSentuh}>
            Simpan
          </button>
        </FormulirAksi>

        <div className="space-y-6">
          <FormulirAksi aksi={aturAksesPerusahaanFormulir.bind(null, pengguna.id)} className="kartu space-y-4" pesanSukses="Akses perusahaan disimpan.">
            <div>
              <h2 className="judul-kartu">Akses perusahaan</h2>
              <p className="subjudul-kartu">
                Perusahaan yang datanya boleh dibuka dan diubah pengguna ini: dokumen, pencarian, cetak, berkas, dan dokumen baru. Data perusahaan lain tampil sebagai tidak ditemukan. Lingkup Semua perusahaan hanya muncul bila semua dicentang.
                {!aksesTersimpan && " Belum diatur: pengguna ini boleh semua perusahaan."}
              </p>
            </div>
            <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-2" disabled={!bolehSentuh || diriSendiri}>
              <legend className="sr-only">Perusahaan</legend>
              {semuaPerusahaan.map((p) => (
                <label key={p.id} className="flex items-center gap-2 text-sm text-slate-800 min-h-11 sm:min-h-0">
                  <input type="checkbox" name="perusahaanId" value={p.id} defaultChecked={!aksesTersimpan || aksesTersimpan.has(p.id)} className="h-4 w-4 rounded border-slate-300" />
                  <span>
                    {p.nama} <span className="text-slate-500">({p.kode}{p.aktif ? "" : ", arsip"})</span>
                  </span>
                </label>
              ))}
            </fieldset>
            {diriSendiri && <p className="text-xs text-slate-500">Akses akun sendiri diatur oleh Superadmin atau Pemilik lain.</p>}
            <button type="submit" className="tombol tombol-garis" disabled={!bolehSentuh || diriSendiri}>
              Simpan akses
            </button>
          </FormulirAksi>

          <FormulirAksi aksi={aturUlangKataSandiFormulir.bind(null, pengguna.id)} className="kartu space-y-4" pesanSukses="Kata sandi diatur ulang; sesi lama pengguna ini dikeluarkan.">
            <div>
              <h2 className="judul-kartu">Atur ulang kata sandi</h2>
              <p className="subjudul-kartu">Untuk pengguna yang lupa kata sandi. Beritahukan kata sandi baru secara langsung.</p>
            </div>
            <div className="bidang">
              <label className="label" htmlFor="kataSandiBaru">Kata sandi baru</label>
              <input id="kataSandiBaru" name="kataSandiBaru" type="password" required minLength={PANJANG_KATA_SANDI_MINIMUM} autoComplete="new-password" disabled={!bolehSentuh} className="isian" />
              <span className="petunjuk">Minimal {PANJANG_KATA_SANDI_MINIMUM} karakter, huruf + angka</span>
            </div>
            <button type="submit" className="tombol tombol-garis" disabled={!bolehSentuh}>
              Atur ulang
            </button>
          </FormulirAksi>

          {!diriSendiri && bolehSentuh && (
            <FormulirAksi
              aksi={hapusPenggunaFormulir.bind(null, pengguna.id)}
              className="kartu space-y-3 border-rose-100"
              pesanKonfirmasi={`Hapus akun ${pengguna.nama}? Riwayat transaksi tidak ikut terhapus.`}
            >
              <div>
                <h2 className="judul-kartu text-rose-700">Hapus akun</h2>
                <p className="subjudul-kartu">Lebih aman menonaktifkan akun daripada menghapusnya, kecuali akun dibuat keliru.</p>
              </div>
              <button type="submit" className="tombol tombol-bahaya">
                Hapus pengguna ini
              </button>
            </FormulirAksi>
          )}
        </div>
      </div>
    </div>
  );
}
