"use client";

import { JUDUL_VERSI_BARU, PESAN_VERSI_BARU, galatVersiLama } from "@/lib/galatVersi";

export default function PesanGalat({ galat, cobaLagi }: { galat: Error & { digest?: string }; cobaLagi: () => void }) {
  const versiLama = galatVersiLama(galat);
  return (
    <div className="max-w-lg space-y-4" role="alert">
      <h1 className="judul-halaman">{versiLama ? JUDUL_VERSI_BARU : "Halaman ini gagal dibuka"}</h1>
      {versiLama ? (
        <p className="text-sm text-slate-600">{PESAN_VERSI_BARU} Tekan Muat ulang, lalu ulangi langkah terakhirmu.</p>
      ) : (
        <p className="text-sm text-slate-600">
          Ada gangguan di aplikasi. Tunggu sebentar, lalu tekan Coba lagi. Kalau tadi kamu sedang menyimpan, cek dulu di daftarnya apakah datanya sudah masuk supaya tidak tercatat dua kali.{" "}
          {galat.digest ? <>Kalau masih gagal, kirim kode ini ke pengelola aplikasi: <code className="font-mono text-xs">{galat.digest}</code></> : "Kalau masih gagal, kabari pengelola aplikasi."}
        </p>
      )}
      {process.env.NODE_ENV !== "production" && (
        <pre className="overflow-x-auto rounded border bg-slate-50 p-3 text-xs text-red-700">{galat.message}</pre>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={versiLama ? () => window.location.reload() : cobaLagi} className="tombol tombol-utama">
          {versiLama ? "Muat ulang" : "Coba lagi"}
        </button>
        <button type="button" onClick={() => window.location.assign("/")} className="tombol tombol-garis">Ke Beranda</button>
      </div>
    </div>
  );
}
