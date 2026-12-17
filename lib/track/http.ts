/** POST /api/track: catat perilaku pengunjung, lalu (setelah respons) teruskan ke CAPI Meta & TikTok. */
import type { Db } from "@/lib/db/sql";
import { clientIp } from "@/lib/checkout/http";
import { throttle } from "@/lib/checkout/orders";
import { safePixels } from "@/lib/meta/pixels";
import { forwardEvents } from "./forward";
import { logEvents, parseBatch, pruneEvents } from "./log";
import { safeTiktokPixels } from "./tiktok-pixels";

export interface TrackCtx { db: Db; site: string; later: (fn: () => Promise<void>) => void; fetch?: typeof fetch; now?: () => Date }

const empty = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function trackHandler(req: Request, ctx: TrackCtx): Promise<Response> {
  const ip = clientIp(req);
  // Banyak pembeli seluler berbagi satu IP: batas longgar.
  if (!(await throttle(ctx.db, "track", ip, 600, 600).catch(() => true))) return empty(429);
  let raw: unknown;
  try { raw = JSON.parse(await req.text()); } catch { return empty(400); }
  const b = parseBatch(raw);
  if (!b) return empty(400);
  const ua = (req.headers.get("user-agent") ?? "").slice(0, 400);
  try { await logEvents(ctx.db, ctx.site, b, { ua }); } catch { /* log gagal tidak boleh mengganggu pengunjung */ }
  const now = (ctx.now ?? (() => new Date()))();
  ctx.later(async () => {
    const site = { id: ctx.site };
    const [meta, tiktok] = await Promise.all([safePixels(ctx.db, site), safeTiktokPixels(ctx.db, site)]);
    await forwardEvents({ fetch: ctx.fetch, meta, tiktok }, b, { ip, ua, now });
    if (Math.random() < 0.002) await pruneEvents(ctx.db).catch(() => {});
  });
  return empty(204);
}
