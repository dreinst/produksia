type DokumenTagihan = { nomor: string; status: string; statusPersetujuan?: string };

export function alasanBelumSah(d: DokumenTagihan): string | null {
  if (d.status === "DIBATALKAN") return `${d.nomor} sudah dibatalkan`;
  if (d.statusPersetujuan === "DITOLAK") return `${d.nomor} ditolak saat persetujuan`;
  if (d.statusPersetujuan !== undefined && d.statusPersetujuan !== "DISETUJUI") return `${d.nomor} belum disetujui`;
  return null;
}

export function pastikanDokumenSah(d: DokumenTagihan, kegiatan: string) {
  const alasan = alasanBelumSah(d);
  if (alasan) throw new Error(`${alasan}, jadi ${kegiatan} tidak bisa dicatat`);
}
