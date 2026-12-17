/** TikTok Events API untuk pesanan (InitiateCheckout / CompletePayment). Data pribadi hanya dikirim sebagai hash SHA-256. */
import { createHash } from "node:crypto";
import type { Db } from "@/lib/db/sql";
import { addLog, type OrderRow } from "@/lib/checkout/orders";
import { eventId, type MetaEvent } from "@/lib/meta/capi";
import { TIKTOK_URL } from "./forward";
import type { TiktokPixel } from "./tiktok-pixels";

const hash = (v: string) => createHash("sha256").update(v.trim().toLowerCase()).digest("hex");
const e164 = (p: string) => {
  const d = String(p ?? "").replace(/\D+/g, "");
  return "+" + (d.startsWith("0") ? "62" + d.slice(1) : d);
};

interface Tracking { ip?: string; ua?: string; url?: string; ttp?: string; ttclid?: string }

export const tiktokOrderName = (e: MetaEvent) => (e === "Purchase" ? "CompletePayment" : "InitiateCheckout");

export function buildTiktokOrderEvent(event: MetaEvent, order: OrderRow, o: { now: Date; siteUrl: string }) {
  const t = (order.tracking ?? {}) as Tracking;
  const phone = hash(e164(order.customer_phone));
  const user: Record<string, unknown> = { phone, external_id: phone };
  if (order.customer_email) user.email = hash(order.customer_email);
  if (t.ip) user.ip = t.ip;
  if (t.ua) user.user_agent = t.ua;
  if (t.ttp) user.ttp = t.ttp;
  if (t.ttclid) user.ttclid = t.ttclid;
  return {
    event: tiktokOrderName(event),
    event_time: Math.floor(o.now.getTime() / 1000),
    event_id: eventId(event, order.order_code),
    user,
    properties: {
      currency: "IDR",
      value: Number(order.total),
      order_id: order.order_code,
      content_type: "product",
      contents: order.items.map((i) => ({ content_id: String(i.id), quantity: Number(i.qty), price: Number(i.price) })),
    },
    page: { url: t.url || `${o.siteUrl}/` },
  };
}

export interface TiktokOrderDeps { db: Db; fetch?: typeof fetch; now: () => Date; siteUrl: string; pixels: TiktokPixel[] }

/** Kirim ke semua Pixel TikTok toko yang punya token. Tidak pernah melempar error; hasil dicatat di log order. */
export async function sendTiktokOrderEvent(d: TiktokOrderDeps, event: MetaEvent, order: OrderRow): Promise<void> {
  const targets = d.pixels.filter((p) => p.token);
  if (!targets.length) return;
  const ev = buildTiktokOrderEvent(event, order, { now: d.now(), siteUrl: d.siteUrl });
  const f = d.fetch ?? globalThis.fetch;
  for (const p of targets) {
    const body = JSON.stringify({ event_source: "web", event_source_id: p.pixel_code, data: [ev], ...(p.test_code ? { test_event_code: p.test_code } : {}) });
    let msg: string;
    try {
      const res = await f(TIKTOK_URL, { method: "POST", headers: { "Access-Token": p.token, "Content-Type": "application/json" }, body, signal: AbortSignal.timeout(8000) });
      const text = await res.text().catch(() => "");
      const code = (() => { try { return Number(JSON.parse(text).code); } catch { return NaN; } })();
      msg = res.status === 200 && (code === 0 || Number.isNaN(code)) ? "" : text.slice(0, 300) || `HTTP ${res.status}`;
    } catch (e) {
      msg = e instanceof Error ? e.message : "error";
    }
    await addLog(d.db, order.id, msg ? `TikTok ${ev.event} GAGAL ke Pixel ${p.key}: ${msg}` : `TikTok ${ev.event} terkirim ke Pixel ${p.key}.`).catch(() => {});
  }
}
