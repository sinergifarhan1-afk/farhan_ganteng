/** Teruskan event browser ke Meta Conversions API dan TikTok Events API (semua Pixel toko yang punya token). */
import { createHash } from "node:crypto";
import type { Pixel } from "@/lib/meta/pixels";
import { isInternal, isOwnedByOrder, tiktokName } from "./events";
import type { TiktokPixel } from "./tiktok-pixels";
import type { TrackBatch, TrackEvent } from "./log";

const GRAPH = "https://graph.facebook.com/v21.0/";
export const TIKTOK_URL = "https://business-api.tiktok.com/open_api/v1.3/event/track/";

const sha = (v: string) => createHash("sha256").update(v.trim().toLowerCase()).digest("hex");
export interface ForwardCtx { ip: string; ua: string; now: Date }

/** Parameter berawalan _ hanya untuk dashboard internal. */
const publicParams = (p: Record<string, unknown>) => Object.fromEntries(Object.entries(p).filter(([k]) => !k.startsWith("_")));


export function metaEvent(b: TrackBatch, e: TrackEvent, c: ForwardCtx) {
  const user: Record<string, unknown> = { external_id: [sha(b.vid)] };
  if (c.ip) user.client_ip_address = c.ip;
  if (c.ua) user.client_user_agent = c.ua;
  if (b.fbp) user.fbp = b.fbp;
  if (b.fbc) user.fbc = b.fbc;
  return {
    event_name: e.n,
    event_time: Math.floor(c.now.getTime() / 1000),
    event_id: e.id,
    action_source: "website",
    event_source_url: e.url,
    user_data: user,
    custom_data: publicParams(e.p),
  };
}

export function tiktokEvent(b: TrackBatch, e: TrackEvent, c: ForwardCtx) {
  const name = tiktokName(e.n);
  if (!name) return null;
  const p = e.p;
  const user: Record<string, unknown> = { external_id: sha(b.vid) };
  if (c.ip) user.ip = c.ip;
  if (c.ua) user.user_agent = c.ua;
  if (b.ttp) user.ttp = b.ttp;
  if (b.ttclid) user.ttclid = b.ttclid;
  const props: Record<string, unknown> = {};
  const contents = Array.isArray(p.contents)
    ? (p.contents as { id: string; quantity: number; item_price?: number }[]).map((x) => ({ content_id: x.id, quantity: x.quantity, ...(x.item_price !== undefined ? { price: x.item_price } : {}) }))
    : Array.isArray(p.content_ids) ? (p.content_ids as string[]).map((id) => ({ content_id: id })) : [];
  if (contents.length) {
    if (p.content_name && contents.length === 1) Object.assign(contents[0], { content_name: p.content_name });
    props.contents = contents;
    props.content_type = p.content_type === "product_group" ? "product_group" : "product";
  }
  if (p.value !== undefined) { props.value = p.value; props.currency = "IDR"; }
  if (p.search_string) props.query = p.search_string;
  return {
    event: name,
    event_time: Math.floor(c.now.getTime() / 1000),
    event_id: e.id,
    user,
    properties: props,
    page: { url: e.url, ...(b.ref ? { referrer: b.ref } : {}) },
  };
}

export interface ForwardDeps { fetch?: typeof fetch; meta: Pixel[]; tiktok: TiktokPixel[] }

/** Tidak pernah melempar error: kegagalan iklan tidak boleh mengganggu toko. */
export async function forwardEvents(d: ForwardDeps, b: TrackBatch, c: ForwardCtx): Promise<void> {
  const events = b.events.filter((e) => !isOwnedByOrder(e.n) && !isInternal(e.n));
  if (!events.length) return;
  const f = d.fetch ?? globalThis.fetch;
  const jobs: Promise<unknown>[] = [];
  const metaPixels = d.meta.filter((p) => p.token);
  if (metaPixels.length) {
    const data = JSON.stringify(events.map((e) => metaEvent(b, e, c)));
    for (const p of metaPixels) {
      const body = new URLSearchParams({ data, access_token: p.token });
      if (p.test_code) body.set("test_event_code", p.test_code);
      jobs.push(f(`${GRAPH}${p.pixel_id}/events`, { method: "POST", body, signal: AbortSignal.timeout(8000) }));
    }
  }
  const tt = events.map((e) => tiktokEvent(b, e, c)).filter(Boolean);
  if (tt.length) {
    for (const p of d.tiktok.filter((x) => x.token)) {
      const body = JSON.stringify({ event_source: "web", event_source_id: p.pixel_code, data: tt, ...(p.test_code ? { test_event_code: p.test_code } : {}) });
      jobs.push(f(TIKTOK_URL, { method: "POST", headers: { "Access-Token": p.token, "Content-Type": "application/json" }, body, signal: AbortSignal.timeout(8000) }));
    }
  }
  await Promise.allSettled(jobs);
}
