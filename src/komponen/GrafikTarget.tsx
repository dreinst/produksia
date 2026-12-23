/** Uang tetap desimal pada sumber; konversi ke number hanya untuk koordinat grafik. Tabel mendampingi grafik. */
export default function GrafikTarget({label,bulan,nilai,target,bawah,atas}:{label:string;bulan:string[];nilai:number[];target?:number[];bawah?:number[];atas?:number[]}) {
  if(!nilai.length)return null;
  const min=Math.min(0,...nilai,...(target??[]),...(bawah??[]));
  const max=Math.max(1,...nilai,...(target??[]),...(atas??[]));
  const x=(i:number)=>65+i*610/Math.max(1,nilai.length-1), y=(v:number)=>190-(v-min)/(max-min)*160;
  const points=(a:number[])=>a.map((v,i)=>`${x(i)},${y(v)}`).join(" ");
  return <svg viewBox="0 0 720 235" role="img" aria-label={label} className="w-full max-h-80">
    <line x1="65" x2="680" y1={y(0)} y2={y(0)} stroke="#cbd5e1"/>
    <text x="5" y="30" fontSize="11" fill="#64748b">{(max/1e6).toLocaleString("id-ID",{maximumFractionDigits:1})} jt</text>
    <text x="5" y="190" fontSize="11" fill="#64748b">{(min/1e6).toLocaleString("id-ID",{maximumFractionDigits:1})} jt</text>
    {bawah&&atas&&<polygon points={`${points(atas)} ${bawah.map((v,i)=>`${x(i)},${y(v)}`).reverse().join(" ")}`} fill="#ffedd5"/>}
    {target&&<polyline points={points(target)} fill="none" stroke="#64748b" strokeWidth="2" strokeDasharray="5 5"/>}
    <polyline points={points(nilai)} fill="none" stroke="#ea580c" strokeWidth="3"/>
    {nilai.map((v,i)=><circle key={i} cx={x(i)} cy={y(v)} r="3" fill="#ea580c"/>)}
    {bulan.map((b,i)=><text key={i} x={x(i)} y="220" fontSize="10" fill="#475569" textAnchor="middle">{b}</text>)}
  </svg>;
}
