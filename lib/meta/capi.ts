/** Meta Conversions API (port RGC_Meta::send). Data pribadi pembeli hanya dikirim dalam bentuk hash SHA-256. */
import { createHash } from "node:crypto";
import type { Db } from "@/lib/db/sql";
import { addLog, type OrderRow } from "@/lib/checkout/orders";
import type { Pixel } from "./pixels";

const GRAPH = "https://graph.facebook.com/v21.0/";

export type MetaEvent = "InitiateCheckout" | "Purchase";

export const eventId = (event: MetaEvent, code: string) => (event === "Purchase" ? "PUR-" : "IC-") + code;

const hash = (v: string) => createHash("sha256").update(v.trim().toLowerCase()).digest("hex");
const phoneE164 = (p: string) => {
  const d = String(p ?? "").replace(/\D+/g, "");
  return d.startsWith("0") ? "62" + d.slice(1) : d;
};

interface Tracking { pixels?: string[]; purchase_pixels?: string[]; fbp?: string; fbc?: string; ip?: string; ua?: string; url?: string }

export function buildEvent(event: MetaEvent, order: OrderRow, o: { now: Date; siteUrl: string }) {
  const t = (order.tracking ?? {}) as Tracking;
  const names = order.customer_name.trim().split(/\s+/);
  const ph = hash(phoneE164(order.customer_phone));
  const user: Record<string, unknown> = {};
  if (order.customer_email) user.em = [hash(order.customer_email)];
  user.ph = [ph];
  user.fn = [hash(names[0] ?? "")];
  if (names.length > 1) user.ln = [hash(names[names.length - 1])];
  user.country = [hash("id")];
  user.external_id = [ph];
  if (t.ip) user.client_ip_address = t.ip;
  if (t.ua) user.client_user_agent = t.ua;
  if (t.fbp) user.fbp = t.fbp;
  if (t.fbc) user.fbc = t.fbc;
  const parts = order.district_label.toLowerCase().split(",").map((s) => s.trim());
  if (order.district_label && parts.length >= 3) user.ct = [hash(parts[parts.length >= 4 ? 2 : 1].replace(/[^a-z]/g, ""))];

  const custom: Record<string, unknown> = {
    currency: "IDR",
    value: Number(order.total),
    order_id: order.order_code,
    content_type: "product",
    content_ids: order.items.map((i) => String(i.id)),
    contents: order.items.map((i) => ({ id: String(i.id), quantity: Number(i.qty), item_price: Number(i.price) })),
    num_items: order.items.reduce((n, i) => n + Number(i.qty), 0),
  };
  if (order.payment_type === "cod") custom.payment_method = "cod";

  return {
    event_name: event,
    event_time: Math.floor(o.now.getTime() / 1000),
    event_id: eventId(event, order.order_code),
    action_source: "website",
    event_source_url: t.url || `${o.siteUrl}/`,
    user_data: user,
    custom_data: custom,
  };
}

export interface CapiDeps { db: Db; fetch?: typeof fetch; now: () => Date; siteUrl: string; pixels: Pixel[] }

/** Kirim event ke Pixel yang tercatat di order (kosong = semua). Tidak pernah melempar error; hasil dicatat di log. */
export async function sendEvent(d: CapiDeps, event: MetaEvent, order: OrderRow): Promise<void> {
  const t = (order.tracking ?? {}) as Tracking;
  // Purchase: hanya Pixel akun iklan yang diklik terakhir, bila dikenali (lib/meta/purchase-target.ts).
  const wanted = event === "Purchase" && t.purchase_pixels?.length ? t.purchase_pixels : (t.pixels ?? []);
  const targets = d.pixels.filter((p) => p.token && (!wanted.length || wanted.includes(p.key)));
  if (!targets.length) return;
  const data = JSON.stringify([buildEvent(event, order, { now: d.now(), siteUrl: d.siteUrl })]);
  const f = d.fetch ?? globalThis.fetch;
  for (const p of targets) {
    const body = new URLSearchParams({ data, access_token: p.token });
    if (p.test_code) body.set("test_event_code", p.test_code);
    let msg: string;
    try {
      const res = await f(`${GRAPH}${p.pixel_id}/events`, { method: "POST", body, signal: AbortSignal.timeout(8000) });
      msg = res.status === 200 ? "" : (await res.text().catch(() => "")).slice(0, 300) || `HTTP ${res.status}`;
    } catch (e) {
      msg = e instanceof Error ? e.message : "error";
    }
    await addLog(d.db, order.id, msg ? `Meta CAPI ${event} GAGAL ke Pixel ${p.key}: ${msg}` : `Meta CAPI ${event} terkirim ke Pixel ${p.key}.`).catch(() => {});
  }
}
