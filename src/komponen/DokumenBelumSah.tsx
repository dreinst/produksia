import Link from "next/link";

export default function DokumenBelumSah({ judul, alasan, href, label }: { judul: string; alasan: string; href: string; label: string }) {
  return (
    <div className="max-w-md space-y-4">
      <h1 className="judul-halaman">{judul}</h1>
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800" role="status">
        {alasan}. Formulir ini hanya untuk faktur yang sudah disetujui dan tidak dibatalkan.
      </p>
      <Link href={href} className="tombol tombol-garis">
        {label}
      </Link>
    </div>
  );
}
