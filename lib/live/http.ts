/** Handler HTTP /api/live/* (port REST reglow-toko/v1/{live,chat,viewer}); deps disuntik agar bisa dites. */
import { createHmac } from "node:crypto";
import type { Db } from "@/lib/db/sql";
import { clientIp } from "@/lib/checkout/http";
import { throttle } from "@/lib/checkout/orders";
import { beat, feed, postComment, type ChatDeps } from "./chat";
import type { LiveStatus } from "./youtube";

export interface LiveCtx {
  db: Db;
  chat: () => Promise<ChatDeps>;
  status: () => Promise<LiveStatus>;
  salt: () => Promise<string>;
}

const json = (body: unknown, status: number, cache: string) => Response.json(body, { status, headers: { "Cache-Control": cache } });
const NO_STORE = "no-store";

export function visitorHash(salt: string, ip: string, ua: string): string {
  return createHmac("sha256", salt).update(`${ip}|${ua.slice(0, 120)}`).digest("hex").slice(0, 16);
}

/** Status live + produk di-pin. Pesan error hanya untuk admin (halaman Sesi Live). */
export async function getStatus(_req: Request, ctx: LiveCtx): Promise<Response> {
  const { error: _e, ...st } = await ctx.status(); // eslint-disable-line @typescript-eslint/no-unused-vars
  const d = await ctx.chat();
  const pinned = await d.pinned();
  const flash = d.flash ? await d.flash() : null;
  return json({ ...st, pinned, ...(flash ? { flash } : {}) }, 200, "public, max-age=30, s-maxage=30");
}

/** Feed komentar untuk penonton: di-cache CDN 2 detik, jadi fungsi server tidak dipanggil per penonton. */
export async function getChat(_req: Request, ctx: LiveCtx): Promise<Response> {
  return json(await feed(await ctx.chat()), 200, "public, max-age=2, s-maxage=2, stale-while-revalidate=2");
}

export async function postChat(req: Request, ctx: LiveCtx): Promise<Response> {
  // Batas per IP: hash IP+UA bisa diakali dengan mengganti User-Agent, IP tidak (Vercel menimpa x-forwarded-for).
  if (!(await throttle(ctx.db, "chat", clientIp(req), 20, 60))) return json({ message: "Tunggu sebentar sebelum mengirim lagi." }, 429, NO_STORE);
  let body: Record<string, unknown> = {};
  try {
    const b = await req.json();
    if (b && typeof b === "object" && !Array.isArray(b)) body = b as Record<string, unknown>;
  } catch { /* body kosong -> ditolak moderasi */ }
  const who = visitorHash(await ctx.salt(), clientIp(req), req.headers.get("user-agent") ?? "");
  const r = await postComment(await ctx.chat(), body, who);
  return json(r.body, r.status, NO_STORE);
}

export async function postViewer(req: Request, ctx: LiveCtx): Promise<Response> {
  if (!(await throttle(ctx.db, "viewer", clientIp(req), 60, 60))) return json({ ok: false }, 429, NO_STORE);
  let id: unknown = "";
  try { id = (await req.formData()).get("id"); } catch { /* bukan form */ }
  return json(await beat(await ctx.chat(), id), 200, NO_STORE);
}
