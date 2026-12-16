"use client";

import { useEffect } from "react";

/**
 * Di HP, tabel daftar ber-kelas `tabel-kartu` tampil sebagai kartu (lihat globals.css). Label tiap nilai diambil dari
 * judul kolom: komponen ini menyalin teks <th> ke atribut data-label tiap <td> sesuai urutan kolom (colSpan dihitung),
 * dan mengulanginya saat baris berganti (saringan, halaman berikutnya). Data label tidak memuat nilai, hanya judul.
 * Tabel yang belum dihidrasi React (bagian halaman yang masih mengalir) dilewati dulu supaya atributnya tidak membuat
 * hidrasi tidak cocok; tanda sudah dihidrasi adalah properti __reactFiber pada elemen tabel.
 */
const sudahDihidrasi = (el: Element) => Object.keys(el).some((k) => k.startsWith("__reactFiber"));
export default function LabelTabelKartu() {
  useEffect(() => {
    const isi = () => {
      let tertunda = false;
      for (const tabel of document.querySelectorAll<HTMLTableElement>("table.tabel-kartu")) {
        if (!sudahDihidrasi(tabel)) {
          tertunda = true;
          continue;
        }
        const judul: string[] = [];
        for (const th of tabel.querySelectorAll<HTMLTableCellElement>("thead tr:first-child > th")) {
          const teks = (th.textContent ?? "").trim();
          for (let i = 0; i < (th.colSpan || 1); i++) judul.push(teks);
        }
        for (const tr of tabel.querySelectorAll<HTMLTableRowElement>("tbody > tr")) {
          let kolom = 0;
          for (const td of tr.cells) {
            const label = judul[kolom] ?? "";
            if (td.getAttribute("data-label") !== label) td.setAttribute("data-label", label);
            kolom += td.colSpan || 1;
          }
        }
      }
      if (tertunda) jeda = window.setTimeout(isi, 200);
    };
    let jeda: number | undefined;
    isi();
    const pengamat = new MutationObserver(() => {
      window.clearTimeout(jeda);
      jeda = window.setTimeout(isi, 0);
    });
    pengamat.observe(document.body, { childList: true, subtree: true });
    return () => {
      pengamat.disconnect();
      window.clearTimeout(jeda);
    };
  }, []);
  return null;
}
