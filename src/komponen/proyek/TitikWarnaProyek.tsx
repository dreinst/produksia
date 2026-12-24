export const WARNA_PROYEK_BAWAAN = "#71717a";

export default function TitikWarnaProyek({ warna }: { warna?: string | null }) {
  return <span className="inline-block w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: warna ?? WARNA_PROYEK_BAWAAN }} aria-hidden="true" />;
}
