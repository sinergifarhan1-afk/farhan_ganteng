import { connection } from "next/server";
import { httpCtx } from "@/lib/checkout/deps";
import { tickHttp } from "@/lib/journey/http";
import { currentStore } from "@/lib/store/site";

export const maxDuration = 60;

export async function POST(req: Request) {
  await connection();
  const site = currentStore();
  if (!site.journeys) return new Response(null, { status: 404 });
  const ctx = httpCtx();
  return tickHttp(req, { db: ctx.db, store: site.id }, async () => {
    const d = await ctx.deps();
    return { now: d.now, siteUrl: `https://${site.label}`, expiryMinutes: d.settings.midtrans_expiry_minutes };
  });
}
