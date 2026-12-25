import { connection } from "next/server";
import { currentStore, THEME_ACCENT } from "@/lib/store/site";

/** iPhone hanya mengizinkan notifikasi untuk situs yang dipasang di Layar Utama dengan manifest standalone. Dipasang popup.js saat perlu. */
export async function GET() {
  await connection();
  if (!currentStore().popups) return new Response(null, { status: 404 });
  const s = currentStore();
  return Response.json(
    { name: s.title, short_name: s.title, start_url: "/", scope: "/", display: "standalone", background_color: "#ffffff", theme_color: THEME_ACCENT[s.theme], icons: [{ src: "/api/favicon", sizes: "any" }] },
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" } },
  );
}
