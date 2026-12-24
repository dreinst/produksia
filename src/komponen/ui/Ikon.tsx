export default function Ikon({ nama, className = "" }: { nama: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden="true">
      {nama}
    </span>
  );
}
