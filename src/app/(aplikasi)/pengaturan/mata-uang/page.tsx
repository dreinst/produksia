import { redirect } from "next/navigation";
import { wajibHak } from "@/lib/otentikasi";

export default async function HalamanMataUangLama() {
  await wajibHak("pengaturan.tulis");
  redirect("/pengaturan/perusahaan");
}
