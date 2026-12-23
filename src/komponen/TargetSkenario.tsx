"use client";
import { useState } from "react";

export default function TargetSkenario({ pendapatan, biaya }: { pendapatan: number; biaya: number }) {
  const [naik, setNaik] = useState(10), [batal, setBatal] = useState(0);
  const laba = pendapatan * (1-batal/100) - biaya * (1+naik/100);
  return <div className="kartu p-5 space-y-3"><h2 className="judul-kartu">Bagaimana jika?</h2>
    <p className="redup">Simulasi atas pendapatan dan biaya periode terpilih. Pembatalan mengurangi pendapatan, biaya tetap ditanggung.</p>
    <label className="bidang">Biaya naik (%)<input className="isian" type="number" min="0" max="100" value={naik} onChange={e => setNaik(Math.min(100, Math.max(0, Number(e.target.value))))}/></label>
    <label className="bidang">Pendapatan batal (%)<input className="isian" type="number" min="0" max="100" value={batal} onChange={e => setBatal(Math.min(100, Math.max(0, Number(e.target.value))))}/></label>
    <output className="text-xl font-semibold">Laba skenario: Rp {laba.toLocaleString("id-ID", {maximumFractionDigits:0})}</output>
  </div>;
}
