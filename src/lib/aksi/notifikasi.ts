"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { wajibMasukAksi } from "@/lib/otentikasi";
import { aturPerusahaanAktif, lingkupPerusahaan } from "@/lib/perusahaan";
import { tandaiDibuka } from "@/lib/notifikasi";
import { jalankanFormulir, type StatusFormulir } from "@/lib/statusFormulir";

export async function bukaNotifikasi(id: string): Promise<{ tautan: string | null }> {
  const pengguna = await wajibMasukAksi();
  const n = await tandaiDibuka(db, pengguna.id, String(id ?? ""));
  if (!n) return { tautan: null };
  if (n.perusahaanId) {
    const lingkup = await lingkupPerusahaan();
    if (lingkup.perusahaanId && lingkup.perusahaanId !== n.perusahaanId) {
      try {
        await aturPerusahaanAktif(n.perusahaanId);
      } catch (galat) {
        console.error("[notifikasi lingkup]", galat);
      }
    }
  }
  revalidatePath("/", "layout");
  return { tautan: n.tautan };
}

export async function bukaNotifikasiFormulir(id: string): Promise<StatusFormulir> {
  return jalankanFormulir(async () => redirect((await bukaNotifikasi(id)).tautan ?? "/notifikasi"));
}

export async function tandaiNotifikasiDibaca(id: string) {
  const pengguna = await wajibMasukAksi();
  await db.notifikasi.updateMany({ where: { id: String(id ?? ""), penggunaId: pengguna.id, dibaca: false }, data: { dibaca: true, dibacaPada: new Date() } });
}

export async function tandaiNotifikasiDibacaFormulir(id: string): Promise<StatusFormulir> {
  return jalankanFormulir(async () => {
    await tandaiNotifikasiDibaca(id);
    revalidatePath("/notifikasi");
  });
}

export async function tandaiSemuaNotifikasiDibaca() {
  const pengguna = await wajibMasukAksi();
  await db.notifikasi.updateMany({ where: { penggunaId: pengguna.id, dibaca: false }, data: { dibaca: true, dibacaPada: new Date() } });
  revalidatePath("/notifikasi");
}

export async function tandaiSemuaNotifikasiDibacaFormulir(): Promise<StatusFormulir> {
  return jalankanFormulir(() => tandaiSemuaNotifikasiDibaca());
}
