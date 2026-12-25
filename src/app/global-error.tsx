"use client";

import "./globals.css";
import PesanGalat from "@/komponen/ui/PesanGalat";

export default function GalatMenyeluruh({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="id">
      <body className="min-h-full">
        <title>Halaman gagal dibuka · Produksia</title>
        <main className="flex min-h-screen items-center justify-center p-4">
          <div className="kartu w-full max-w-lg">
            <PesanGalat galat={error} cobaLagi={retry} />
          </div>
        </main>
      </body>
    </html>
  );
}
