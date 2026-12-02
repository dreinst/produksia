import { headerTanda, jawabanSah } from "@/lib/integrasi/tanda";
import { konfigAbsen } from "@/lib/integrasi/masuk";

/*
 * Klien API internal dproabsent (v1), dipakai rekonsiliasi malam. Alamat ABSEN_URL_INTERNAL memakai alias jaringan
 * Docker `coolify` (http://dproabsent-app:3000), bukan domain publik. Kunci dan rahasia sama dengan arah masuk
 * (INTEGRASI_ABSEN_KUNCI dan INTEGRASI_ABSEN_RAHASIA = PRODUKSIA_KUNCI dan PRODUKSIA_RAHASIA di dproabsent).
 */

const PREFIKS = "/api/integrasi/v1";
const BATAS_MS = 10_000;

export const integrasiAbsenAktif = () => {
  const k = konfigAbsen();
  return Boolean(k.url && k.kunci && k.rahasia);
};

export type CrewAbsen = { absenUserId: number; nama: string; telepon: string | null; aktif: boolean; bank: { nama: string | null; rekening: string | null; atasNama: string | null }; diubahAt: string };
export type RekapUpahAbsen = {
  absenEventId: number;
  proyekId: string | null;
  nama: string;
  mulai: string | null;
  selesai: string | null;
  menunggu: number;
  totalUpah: number;
  versiSah: number | null;
  disahkanAt: string | null;
  baris: unknown[];
};

/** Galat jawaban dproabsent, membawa status HTTP (404 = data tidak ada di absen). */
export class GalatAbsen extends Error {
  constructor(public status: number, pesan: string) {
    super(pesan);
  }
}

async function mintaAbsen<T>(path: string, query?: Record<string, string | null | undefined>): Promise<T> {
  const k = konfigAbsen();
  if (!integrasiAbsenAktif()) throw new Error("Integrasi absen belum dikonfigurasi (ABSEN_URL_INTERNAL, INTEGRASI_ABSEN_KUNCI, INTEGRASI_ABSEN_RAHASIA)");
  const qs = query ? new URLSearchParams(Object.entries(query).filter((e): e is [string, string] => e[1] != null && e[1] !== "")).toString() : "";
  const pathQuery = `${PREFIKS}${path}${qs ? `?${qs}` : ""}`;
  const tanda = headerTanda({ kunci: k.kunci, rahasia: k.rahasia, metode: "GET", pathQuery, badan: "" });
  const res = await fetch(k.url + pathQuery, {
    method: "GET",
    headers: { Accept: "application/json", ...tanda },
    signal: AbortSignal.timeout(BATAS_MS),
    cache: "no-store",
  });
  const teks = await res.text();
  // Jawaban wajib bertanda tangan dproabsent dan terikat ke permintaan ini (temuan tinjau T2 no. 4 dan 12): kontainer
  // lain yang memakai alias dproabsent-app tidak bisa menyuapkan rekening atau tautan proyek palsu.
  if (!jawabanSah({ header: (n) => res.headers.get(n), rahasia: k.rahasia, status: res.status, tandaPermintaan: tanda["X-Tanda"], badan: teks })) {
    throw new GalatAbsen(0, `GET ${path}: jawaban HTTP ${res.status} tidak bertanda tangan sah dari absen`);
  }
  let data: unknown = null;
  try {
    data = teks ? JSON.parse(teks) : null;
  } catch {
    data = null;
  }
  if (!res.ok) throw new GalatAbsen(res.status, `GET ${path}: HTTP ${res.status} ${String((data as { galat?: string } | null)?.galat ?? "").slice(0, 200)}`);
  return data as T;
}

export const ambilCrewAbsen = (diubahSejak?: string | null) => mintaAbsen<CrewAbsen[]>("/crew", { diubahSejak });
export const ambilRekapUpahAbsen = (absenEventId: number) => mintaAbsen<RekapUpahAbsen>(`/acara/${absenEventId}/rekap-upah`);
