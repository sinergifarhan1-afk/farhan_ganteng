import { connection } from "next/server";
import { db } from "@/lib/db/server";
import { getSetting } from "@/lib/settings";
import { mediaUrl } from "@/lib/store/media";
import { faviconTarget } from "@/lib/store/favicon";
import { currentStore } from "@/lib/store/site";

/** Ikon tab: mengarahkan ke logo toko (Pengaturan Toko → Identitas → Logo). */
export async function GET() {
  await connection();
  const target = faviconTarget(await getSetting(db(), "store_logo", currentStore()), mediaUrl);
  if (!target) return new Response(null, { status: 404 });
  return new Response(null, { status: 302, headers: { Location: target, "Cache-Control": "public, max-age=300" } });
}
