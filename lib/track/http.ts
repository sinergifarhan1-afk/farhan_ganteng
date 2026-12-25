/**
 * POST /api/track: catat perilaku pengunjung, lalu (setelah respons) teruskan ke CAPI Meta & TikTok.
 * Seluruh situs memakai satu koneksi database (pooler), jadi endpoint ini dibuat seringan mungkin:
 * batas permintaan di memori (tanpa tulis ke DB), satu insert per kiriman, daftar Pixel di-cache 5 menit,
 * dan tidak ada query yang berjalan bersamaan.
 */
import type { Db } from "@/lib/db/sql";
import { clientIp } from "@/lib/checkout/http";
import { safePixels, type Pixel } from "@/lib/meta/pixels";
import { forwardEvents } from "./forward";
import { internalOn } from "./internal";
import { logEvents, parseBatch, pruneEvents } from "./log";
import { safeTiktokPixels, type TiktokPixel } from "./tiktok-pixels";

export interface TrackCtx { db: Db; site: string; later: (fn: () => Promise<void>) => void; fetch?: typeof fetch; now?: () => Date }

const LIMIT = 600;
const WINDOW_MS = 10 * 60_000;
const PIXEL_TTL_MS = 5 * 60_000;

const hits = new Map<string, { n: number; reset: number }>();
const pixelCache = new Map<string, { at: number; meta: Pixel[]; tiktok: TiktokPixel[] }>();

/** Untuk tes. */
export function resetTrackMemory(): void {
  hits.clear();
  pixelCache.clear();
}

function allow(ip: string, now: number): boolean {
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
  const h = hits.get(ip);
  if (!h || h.reset <= now) { hits.set(ip, { n: 1, reset: now + WINDOW_MS }); return true; }
  return ++h.n <= LIMIT;
}

async function pixelsFor(db: Db, site: string, now: number) {
  const c = pixelCache.get(site);
  if (c && now - c.at < PIXEL_TTL_MS) return c;
  const meta = await safePixels(db, { id: site });
  const tiktok = await safeTiktokPixels(db, { id: site });
  const fresh = { at: now, meta, tiktok };
  pixelCache.set(site, fresh);
  return fresh;
}

const empty = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function trackHandler(req: Request, ctx: TrackCtx): Promise<Response> {
  const now = (ctx.now ?? (() => new Date()))();
  const ip = clientIp(req);
  if (!allow(ip, now.getTime())) return empty(429);
  let raw: unknown;
  try { raw = JSON.parse(await req.text()); } catch { return empty(400); }
  const b = parseBatch(raw, internalOn(ctx.site));
  if (!b) return empty(400);
  const ua = (req.headers.get("user-agent") ?? "").slice(0, 400);
  try { await logEvents(ctx.db, ctx.site, b, { ua }); } catch { /* log gagal tidak boleh mengganggu pengunjung */ }
  ctx.later(async () => {
    const { meta, tiktok } = await pixelsFor(ctx.db, ctx.site, now.getTime());
    if (meta.some((p) => p.token) || tiktok.some((p) => p.token)) {
      await forwardEvents({ fetch: ctx.fetch, meta, tiktok }, b, { ip, ua, now });
    }
    if (Math.random() < 0.001) await pruneEvents(ctx.db).catch(() => {});
  });
  return empty(204);
}
