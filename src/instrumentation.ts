/** Dijalankan sekali saat server Next mulai. Hanya runtime Node: rekonsiliasi malam dengan dproabsent. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { mulaiRekonsiliasiAbsen } = await import("@/lib/integrasi/rekonsiliasi");
  mulaiRekonsiliasiAbsen();
}
