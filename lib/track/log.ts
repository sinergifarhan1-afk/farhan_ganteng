import type { Db } from "@/lib/db/sql";
import { isEvent, isInternal, type EventName } from "./events";
import { ensureTrackTables } from "./schema";

export interface TrackEvent { n: EventName; id: string; url: string; p: Record<string, unknown> }
export interface TrackBatch {
  vid: string; sid: string; fbp: string; fbc: string; ttp: string; ttclid: string; ref: string;
  utm: Record<string, string>; events: TrackEvent[];
}

export const MAX_EVENTS = 25;
const ID = /^[A-Za-z0-9_.-]{6,64}$/;

const str = (v: unknown, max: number) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, max) : "");
const num = (v: unknown) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) && n >= 0 && n <= 1e10 ? n : undefined;
};

/** Teks parameter yang boleh dikirim: kunci berawalan _ hanya untuk dashboard, tidak diteruskan ke Pixel. */
const TEXT_KEYS: Record<string, number> = {
  content_name: 200, content_category: 100, search_string: 100, payment_method: 40,
  _slug: 100, _variant: 100, _source: 40, _code: 40, _order: 40, _name: 80, _tab: 40,
};

function cleanParams(raw: unknown): Record<string, unknown> {
  const p = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const out: Record<string, unknown> = {};
  for (const [k, max] of Object.entries(TEXT_KEYS)) {
    const s = str(p[k], max);
    if (s) out[k] = s;
  }
  if (Array.isArray(p.content_ids)) {
    const ids = p.content_ids.slice(0, 20).map((x) => str(x, 64)).filter(Boolean);
    if (ids.length) out.content_ids = ids;
  }
  if (Array.isArray(p.contents)) {
    const c = p.contents.slice(0, 20).map((x) => {
      const o = x && typeof x === "object" ? (x as Record<string, unknown>) : {};
      const id = str(o.id, 64);
      return id ? { id, quantity: Math.max(1, Math.min(999, Math.round(num(o.quantity) ?? 1))), ...(num(o.item_price) !== undefined ? { item_price: num(o.item_price) } : {}) } : null;
    }).filter(Boolean);
    if (c.length) out.contents = c;
  }
  if (p.content_type === "product" || p.content_type === "product_group") out.content_type = p.content_type;
  const value = num(p.value);
  if (value !== undefined) { out.value = value; out.currency = "IDR"; }
  const items = num(p.num_items);
  if (items !== undefined) out.num_items = Math.round(items);
  const secs = num(p._secs);
  if (secs !== undefined) out._secs = Math.round(Math.min(secs, 86400));
  return out;
}

/** Validasi kiriman browser. null = tolak semuanya; event tak dikenal dibuang satu per satu. */
export function parseBatch(raw: unknown, internal = false): TrackBatch | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const b = raw as Record<string, unknown>;
  const vid = str(b.vid, 64);
  if (!ID.test(vid) || !Array.isArray(b.events)) return null;
  const sidRaw = str(b.sid, 64);
  const utmRaw = b.utm && typeof b.utm === "object" ? (b.utm as Record<string, unknown>) : {};
  const utm: Record<string, string> = {};
  for (const k of ["source", "medium", "campaign", "content", "term"]) { const v = str(utmRaw[k], 100); if (v) utm[k] = v; }
  const events: TrackEvent[] = [];
  for (const e of b.events.slice(0, MAX_EVENTS)) {
    const o = e && typeof e === "object" ? (e as Record<string, unknown>) : {};
    if (!isEvent(o.n) || (!internal && isInternal(o.n))) continue;
    events.push({ n: o.n, id: str(o.id, 80), url: str(o.url, 500), p: cleanParams(o.p) });
  }
  return {
    vid, sid: ID.test(sidRaw) || /^[A-Za-z0-9_.-]{1,64}$/.test(sidRaw) ? sidRaw : "",
    fbp: str(b.fbp, 200), fbc: str(b.fbc, 300), ttp: str(b.ttp, 200), ttclid: str(b.ttclid, 300),
    ref: str(b.ref, 300), utm, events,
  };
}

const device = (ua: string) => (/iPad|Tablet/i.test(ua) ? "tablet" : /Mobi|Android|iPhone/i.test(ua) ? "mobile" : ua ? "desktop" : "");

/** Simpan semua event batch dalam satu insert. */
export async function logEvents(db: Db, site: string, b: TrackBatch, ctx: { ua: string }): Promise<void> {
  if (!b.events.length) return;
  await ensureTrackTables(db);
  const cols = 14;
  const values: unknown[] = [];
  const rows = b.events.map((e, i) => {
    const p = e.p;
    values.push(
      site, b.vid, b.sid, e.n, e.id,
      (p._slug as string) ?? null, (p.content_category as string) ?? null,
      p.search_string ? String(p.search_string).toLowerCase() : null,
      (p.value as number) ?? null, JSON.stringify(p), e.url, b.ref, JSON.stringify(b.utm), device(ctx.ua),
    );
    const base = i * cols;
    return `(${Array.from({ length: cols }, (_, j) => (j === 9 || j === 12 ? `$${base + j + 1}::text::jsonb` : `$${base + j + 1}`)).join(", ")})`;
  });
  await db.query(
    `insert into visitor_events (store_id, visitor_id, session_id, event, event_id, product_slug, category, search, value, props, url, referrer, utm, device)
     values ${rows.join(", ")}`,
    values,
  );
}

/** Hapus log lebih tua dari 180 hari (dipanggil sesekali). */
export async function pruneEvents(db: Db): Promise<void> {
  await db.query("delete from visitor_events where created_at < now() - interval '180 days'");
}
