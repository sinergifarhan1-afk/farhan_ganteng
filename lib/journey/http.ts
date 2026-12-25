/** Handler HTTP /api/journey/* dan sambungan checkout, bisa dites tanpa Next. */
import { timingSafeEqual } from "node:crypto";
import { clientIp } from "@/lib/checkout/http";
import { throttle } from "@/lib/checkout/orders";
import type { Db } from "@/lib/db/sql";
import { readLimited, sameOrigin } from "@/lib/push/http";
import { popupsOn } from "@/lib/push/popup";
import { linkVisitor, VISITOR } from "./contacts";
import { tick, type TickDeps } from "./engine";
import { ensureJourneyTables } from "./schema";
import { inbox, isPopupReport, report, tickSecret } from "./store";

interface Ctx { db: Db; store: string }
const json = (body: Record<string, unknown>, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export function visitorOf(req: Request): string {
  const v = /(?:^|;\s*)rg_vid=([^;]*)/.exec(req.headers.get("cookie") ?? "")?.[1] ?? "";
  return VISITOR.test(v) ? v : "";
}
function same(a: string, b: string): boolean {
  const x = Buffer.from(a), y = Buffer.from(b);
  return y.length > 0 && x.length === y.length && timingSafeEqual(x, y);
}

/** Dipanggil penjadwal (Supabase Cron) tiap menit. Panggilan dobel aman: tiap langkah diklaim di database. */
export async function tickHttp(req: Request, ctx: Ctx, deps: () => Promise<Omit<TickDeps, "db" | "store">>): Promise<Response> {
  try {
    if (!(await throttle(ctx.db, "journey-tick", clientIp(req), 60, 600))) return json({ ok: false }, 429);
    await ensureJourneyTables(ctx.db);
    if (!same(req.headers.get("x-journey-secret") ?? "", await tickSecret(ctx.db, ctx.store))) return json({ ok: false }, 401);
    return json({ ok: true, ...(await tick({ ...ctx, ...(await deps()) })) });
  } catch (e) {
    console.error("journey tick gagal:", e instanceof Error ? e.message : e);
    return json({ ok: false }, 500);
  }
}

/** Pop-up pribadi yang menunggu browser ini. */
export async function inboxHttp(req: Request, ctx: Ctx): Promise<Response> {
  const visitor = visitorOf(req);
  if (!visitor) return json({ popup: null });
  try {
    if (!(await throttle(ctx.db, "journey-in", clientIp(req), 300, 600))) return json({ popup: null }, 429);
    await ensureJourneyTables(ctx.db);
    return json({ popup: (await popupsOn(ctx.db, ctx.store)) ? await inbox(ctx.db, ctx.store, visitor) : null });
  } catch (e) {
    console.error("pop-up journey gagal dibaca:", e instanceof Error ? e.message : e);
    return json({ popup: null }, 503);
  }
}

export async function reportHttp(req: Request, ctx: Ctx): Promise<Response> {
  const visitor = visitorOf(req);
  if (!sameOrigin(req) || !visitor) return json({ success: false }, 403);
  try {
    if (!(await throttle(ctx.db, "journey-ev", clientIp(req), 120, 600))) return json({ success: false }, 429);
    let b: { id?: unknown; e?: unknown } | null = null;
    try { b = JSON.parse((await readLimited(req, 200)) ?? ""); } catch { /* ditolak di bawah */ }
    if (!b || !Number.isSafeInteger(b.id) || !isPopupReport(b.e)) return json({ success: false }, 400);
    await ensureJourneyTables(ctx.db);
    return json({ success: await report(ctx.db, ctx.store, visitor, b.id as number, b.e) });
  } catch (e) {
    console.error("laporan pop-up journey gagal:", e instanceof Error ? e.message : e);
    return json({ success: false }, 500);
  }
}

/** Popup.js hanya bertanya ke kotak masuk bila browser ini pernah membuat order. */
const FLAG = "rg_jrn=1; Path=/; Max-Age=604800; SameSite=Lax; Secure";
/**
 * Setelah order berhasil: tandai browser pembuatnya. `later` menjalankan pencatatan sesudah jawaban terkirim, jadi
 * checkout tidak pernah menunggu atau gagal karena journey.
 */
export async function linkAfterOrder(req: Request, res: Response, ctx: () => Ctx, later: (fn: () => Promise<void>) => void): Promise<Response> {
  try {
    const visitor = visitorOf(req);
    if (!visitor || !res.ok) return res;
    const code = ((await res.clone().json()) as { order_code?: unknown } | null)?.order_code;
    if (typeof code !== "string" || !code) return res;
    later(async () => {
      try { const c = ctx(); await ensureJourneyTables(c.db); await linkVisitor(c.db, c.store, visitor, code); }
      catch (e) { console.error("browser pembeli gagal dihubungkan:", e instanceof Error ? e.message : e); }
    });
    res.headers.append("Set-Cookie", FLAG);
  } catch (e) { console.error("sambungan journey gagal:", e instanceof Error ? e.message : e); }
  return res;
}
