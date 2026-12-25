"use client";

import PesanGalat from "@/komponen/ui/PesanGalat";

export default function HalamanGalat({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <PesanGalat galat={error} cobaLagi={retry} />;
}
