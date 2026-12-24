import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { LABEL_PERAN, NAMA_COOKIE_SESI, PESAN_UANG_DOKUMEN_DITOLAK, hakUangDitolak, PERAN_TAMBAHAN_BOLEH, SEMUA_HAK, hitungHakPengguna, labelHak, punyaHak, type Hak, type PenggunaSesi } from "@/lib/hakAkses";
import type { PeranPengguna } from "@/prisma-klien/client";

export { hashKataSandi, verifikasiKataSandi, periksaKekuatanKataSandi, PANJANG_KATA_SANDI_MINIMUM } from "@/lib/kataSandi";

const UMUR_SESI_MS = 30 * 24 * 60 * 60 * 1000;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function buatSesi(penggunaId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const kedaluwarsa = new Date(Date.now() + UMUR_SESI_MS);
  await db.sesi.deleteMany({ where: { kedaluwarsa: { lt: new Date() } } });
  await db.sesi.create({ data: { tokenHash: hashToken(token), penggunaId, kedaluwarsa } });
  (await cookies()).set(NAMA_COOKIE_SESI, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: kedaluwarsa,
    path: "/",
  });
}

export async function hapusSesi(): Promise<void> {
  const toko = await cookies();
  const token = toko.get(NAMA_COOKIE_SESI)?.value;
  if (token) await db.sesi.deleteMany({ where: { tokenHash: hashToken(token) } });
  toko.delete(NAMA_COOKIE_SESI);
}

export async function hapusSemuaSesiPengguna(penggunaId: string): Promise<void> {
  await db.sesi.deleteMany({ where: { penggunaId } });
}

const DI_LUAR_PERMINTAAN = Symbol("di-luar-permintaan");

async function bacaTokenCookie(): Promise<string | null | typeof DI_LUAR_PERMINTAAN> {
  try {
    return (await cookies()).get(NAMA_COOKIE_SESI)?.value ?? null;
  } catch {
    return DI_LUAR_PERMINTAAN;
  }
}

export const sesiSaatIni = cache(async (): Promise<{ id: string; perusahaanAktifId: string | null } | null> => {
  const token = await bacaTokenCookie();
  if (token === DI_LUAR_PERMINTAAN || !token) return null;
  const sesi = await db.sesi.findUnique({ where: { tokenHash: hashToken(token) }, select: { id: true, perusahaanAktifId: true, kedaluwarsa: true } });
  if (!sesi || sesi.kedaluwarsa < new Date()) return null;
  return { id: sesi.id, perusahaanAktifId: sesi.perusahaanAktifId };
});

export async function diLuarPermintaan(): Promise<boolean> {
  return (await bacaTokenCookie()) === DI_LUAR_PERMINTAAN;
}

export const penggunaSaatIni = cache(async (): Promise<PenggunaSesi | null> => {
  const token = await bacaTokenCookie();
  if (token === DI_LUAR_PERMINTAAN) {
    if (process.env.NODE_ENV !== "production" && process.env.UJI_TANPA_SESI === "1") {
      const namaPengguna = process.env.UJI_PENGGUNA;
      if (namaPengguna) {
        const p = await db.pengguna.findUnique({ where: { namaPengguna }, select: { id: true, nama: true, namaPengguna: true, email: true, nomorTelepon: true, peran: true, peranTambahan: true, aktif: true } });
        if (!p) throw new Error(`UJI_PENGGUNA=${namaPengguna} tidak ada di tabel Pengguna`);
        if (!p.aktif) throw new Error(`UJI_PENGGUNA=${namaPengguna} nonaktif`);
        const penyesuaianNyata = await db.hakAksesPeran.findMany({ where: { peran: { in: [p.peran, ...p.peranTambahan] } }, select: { peran: true, hak: true, boleh: true } });
        return { id: p.id, nama: p.nama, namaPengguna: p.namaPengguna, email: p.email, nomorTelepon: p.nomorTelepon, peran: p.peran, peranTambahan: p.peranTambahan, hak: hitungHakPengguna(p.peran, p.peranTambahan, penyesuaianNyata) };
      }
      const peran = (process.env.UJI_PERAN as PeranPengguna | undefined) ?? "PEMILIK";
      const peranTambahan = (process.env.UJI_PERAN_TAMBAHAN ?? "").split(",").map((x) => x.trim()).filter((x): x is PeranPengguna => (PERAN_TAMBAHAN_BOLEH as readonly string[]).includes(x));
      if (peran === "PEMILIK") return { id: "skrip-uji", nama: "Skrip Uji", namaPengguna: "skrip-uji", email: null, nomorTelepon: null, peran, peranTambahan, hak: SEMUA_HAK };
      const penyesuaian = await db.hakAksesPeran.findMany({ where: { peran: { in: [peran, ...peranTambahan] } }, select: { peran: true, hak: true, boleh: true } });
      return { id: "skrip-uji", nama: "Skrip Uji", namaPengguna: "skrip-uji", email: null, nomorTelepon: null, peran, peranTambahan, hak: hitungHakPengguna(peran, peranTambahan, penyesuaian) };
    }
    return null;
  }
  if (!token) return null;

  const sesi = await db.sesi.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { pengguna: { select: { id: true, nama: true, namaPengguna: true, email: true, nomorTelepon: true, peran: true, peranTambahan: true, aktif: true } } },
  });
  if (!sesi || sesi.kedaluwarsa < new Date() || !sesi.pengguna.aktif) return null;
  const { id, nama, namaPengguna, email, nomorTelepon, peran, peranTambahan } = sesi.pengguna;
  const penyesuaian = await db.hakAksesPeran.findMany({ where: { peran: { in: [peran, ...peranTambahan] } }, select: { peran: true, hak: true, boleh: true } });
  return { id, nama, namaPengguna, email, nomorTelepon, peran, peranTambahan, hak: hitungHakPengguna(peran, peranTambahan, penyesuaian) };
});

export async function wajibMasuk(): Promise<PenggunaSesi> {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) redirect("/masuk");
  return pengguna;
}

export async function wajibHak(hak: Hak): Promise<PenggunaSesi> {
  const pengguna = await wajibMasuk();
  if (!punyaHak(pengguna, hak) || hakUangDitolak(pengguna, hak)) redirect(`/tanpa-akses?hak=${encodeURIComponent(hak)}`);
  return pengguna;
}

export async function wajibHakAksi(hak: Hak): Promise<PenggunaSesi> {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) throw new Error("Sesi sudah berakhir. Masuk kembali di tab lain, lalu kirim ulang formulir ini.");
  if (!punyaHak(pengguna, hak)) {
    throw new Error(`Peran ${LABEL_PERAN[pengguna.peran]} tidak punya hak "${labelHak(hak)}" untuk tindakan ini.`);
  }
  if (hakUangDitolak(pengguna, hak)) throw new Error(PESAN_UANG_DOKUMEN_DITOLAK);
  return pengguna;
}

export async function wajibMasukAksi(): Promise<PenggunaSesi> {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) throw new Error("Sesi sudah berakhir. Masuk kembali di tab lain, lalu kirim ulang formulir ini.");
  return pengguna;
}

export function pastikanHak(pengguna: PenggunaSesi, hak: Hak) {
  if (!punyaHak(pengguna, hak)) throw new Error(`Peran ${LABEL_PERAN[pengguna.peran]} tidak punya hak "${labelHak(hak)}" untuk tindakan ini.`);
  if (hakUangDitolak(pengguna, hak)) throw new Error(PESAN_UANG_DOKUMEN_DITOLAK);
}
