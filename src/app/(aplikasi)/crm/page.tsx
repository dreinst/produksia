import { redirect } from "next/navigation";
import { wajibHak } from "@/lib/otentikasi";

export default async function HalamanCrm() {
  await wajibHak("lead.lihat");
  redirect("/crm/dasbor");
}
