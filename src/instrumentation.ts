export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { mulaiRekonsiliasiAbsen } = await import("@/lib/integrasi/rekonsiliasi");
  mulaiRekonsiliasiAbsen();
}
