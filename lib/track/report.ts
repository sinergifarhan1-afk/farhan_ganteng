/** Laporan perilaku pengunjung untuk dashboard admin (per toko, N hari terakhir). */
import type { Db } from "@/lib/db/sql";
import { eventLabel } from "./events";
import { andNotInternal } from "./internal";
import { ensureTrackTables } from "./schema";

export const STAGES = [
  { key: "visit", label: "Pengunjung" },
  { key: "view", label: "Lihat produk" },
  { key: "cart", label: "Tambah ke keranjang" },
  { key: "checkout_page", label: "Buka checkout" },
  { key: "order", label: "Buat pesanan" },
  { key: "purchase", label: "Beli" },
] as const;
export type Stage = (typeof STAGES)[number]["key"];
export const isStage = (s: unknown): s is Stage => STAGES.some((x) => x.key === s);

/** Tahap tiap baris event (SQL). Dipakai corong & daftar pengunjung. */
export const STAGE_SQL = `case
  when event = 'Purchase' then 5
  when event = 'InitiateCheckout' then 4
  when event = 'PageView' and url ilike '%/checkout%' then 3
  when event in ('AddToCart') then 2
  when event in ('ViewContent', 'ProductInterest', 'SelectVariant', 'ViewReviews') then 1
  else 0 end`;

export const SOURCE_SQL = `coalesce(nullif(utm->>'source', ''), nullif(substring(referrer from '^https?://([^/]+)'), ''), 'Langsung')`;

const since = (days: number) => `now() - make_interval(days => ${Math.max(1, Math.min(365, Math.floor(days)))})`;
const n = (v: unknown) => Number(v ?? 0);

export async function behaviorReport(db: Db, site: string, days: number) {
  await ensureTrackTables(db);
  const w = `store_id = $1 and created_at >= ${since(days)}${andNotInternal(site)}`;
  const [stages] = await db.query<Record<string, unknown>>(
    `select ${STAGES.map((s, i) => `count(distinct visitor_id) filter (where ${i ? `st = ${i}` : "true"}) as "${s.key}"`).join(", ")}
     from (select visitor_id, ${STAGE_SQL} as st from visitor_events where ${w}) x`, [site]);
  const funnel = STAGES.map((s) => ({ key: s.key, label: s.label, visitors: n(stages?.[s.key]) }));

  const products = (await db.query<Record<string, unknown>>(
    `select e.product_slug as slug, coalesce(p.name, e.product_slug) as name,
       count(distinct visitor_id) filter (where event = 'ViewContent') as views,
       count(distinct visitor_id) filter (where event = 'ProductInterest') as interest,
       count(distinct visitor_id) filter (where event = 'AddToCart') as cart,
       count(distinct visitor_id) filter (where event = 'ViewReviews') as reviews
     from visitor_events e left join products p on p.slug = e.product_slug and p.store_id = e.store_id
     where e.${w.replace("created_at", "e.created_at")} and e.product_slug is not null
     group by 1, 2 order by views desc, cart desc, interest desc limit 30`, [site],
  )).map((r) => ({ slug: String(r.slug), name: String(r.name), views: n(r.views), interest: n(r.interest), cart: n(r.cart), reviews: n(r.reviews) }));

  const categories = (await db.query<Record<string, unknown>>(
    `select category as name, count(distinct visitor_id) as visitors, count(*) as views from visitor_events
     where ${w} and event = 'ViewCategory' and category is not null and coalesce(props->>'_tab', '') <> 'toko'
     group by 1 order by visitors desc, views desc limit 30`, [site],
  )).map((r) => ({ name: String(r.name), visitors: n(r.visitors), views: n(r.views) }));

  const searches = (await db.query<Record<string, unknown>>(
    `select search as q, count(distinct visitor_id) as visitors, count(*) as count from visitor_events
     where ${w} and event = 'Search' and search is not null group by 1 order by visitors desc, count desc limit 30`, [site],
  )).map((r) => ({ q: String(r.q), visitors: n(r.visitors), count: n(r.count) }));

  const sources = (await db.query<Record<string, unknown>>(
    `select source, count(*) as visitors from (
       select distinct on (visitor_id) visitor_id, ${SOURCE_SQL} as source from visitor_events where ${w} order by visitor_id, created_at, id
     ) x group by 1 order by visitors desc limit 20`, [site],
  )).map((r) => ({ source: String(r.source), visitors: n(r.visitors) }));

  const devices = (await db.query<Record<string, unknown>>(
    `select coalesce(nullif(device, ''), 'lainnya') as device, count(distinct visitor_id) as visitors from visitor_events where ${w} group by 1 order by 2 desc`, [site],
  )).map((r) => ({ device: String(r.device), visitors: n(r.visitors) }));

  return { funnel, products, categories, searches, sources, devices };
}

export interface VisitorRow {
  vid: string; first_at: string; last_at: string; events: number; sessions: number; stage: Stage;
  name: string; source: string; device: string; last_product: string; value: number;
}

export async function visitorList(db: Db, site: string, days: number, stage?: Stage | ""): Promise<VisitorRow[]> {
  await ensureTrackTables(db);
  const rows = await db.query<Record<string, unknown>>(
    `with v as (
       select visitor_id,
         min(created_at) as first_at, max(created_at) as last_at, count(*) as events,
         count(distinct session_id) as sessions, max(${STAGE_SQL}) as st,
         max(props->>'_name') as name,
         (array_agg(${SOURCE_SQL} order by created_at, id))[1] as source,
         max(device) as device,
         (array_agg(product_slug order by created_at desc, id desc) filter (where product_slug is not null))[1] as last_slug,
         max(value) filter (where event in ('InitiateCheckout', 'Purchase')) as value
       from visitor_events where store_id = $1 and created_at >= ${since(days)}${andNotInternal(site)}
       group by visitor_id
     )
     select v.*, coalesce(p.name, v.last_slug, '') as last_product from v left join products p on p.slug = v.last_slug and p.store_id = $1
     ${stage ? "where v.st = $2" : ""}
     order by v.last_at desc limit 200`,
    stage ? [site, STAGES.findIndex((s) => s.key === stage)] : [site],
  );
  return rows.map((r) => ({
    vid: String(r.visitor_id), first_at: new Date(String(r.first_at)).toISOString(), last_at: new Date(String(r.last_at)).toISOString(),
    events: n(r.events), sessions: n(r.sessions), stage: STAGES[Math.max(0, Math.min(5, n(r.st)))].key,
    name: String(r.name ?? ""), source: String(r.source ?? ""), device: String(r.device ?? ""),
    last_product: String(r.last_product ?? ""), value: n(r.value),
  }));
}

export interface JourneyRow {
  at: string; event: string; label: string; product: string; category: string; search: string;
  value: number | null; url: string; detail: Record<string, unknown>;
}

export async function visitorJourney(db: Db, site: string, vid: string): Promise<JourneyRow[]> {
  await ensureTrackTables(db);
  const rows = await db.query<Record<string, unknown>>(
    `select e.created_at, e.event, e.category, e.search, e.value, e.url, e.props, coalesce(p.name, e.product_slug, '') as product
     from visitor_events e left join products p on p.slug = e.product_slug and p.store_id = e.store_id
     where e.store_id = $1 and e.visitor_id = $2 order by e.created_at, e.id limit 500`,
    [site, vid.slice(0, 64)],
  );
  return rows.map((r) => ({
    at: new Date(String(r.created_at)).toISOString(), event: String(r.event), label: eventLabel(String(r.event)),
    product: String(r.product ?? ""), category: String(r.category ?? ""), search: String(r.search ?? ""),
    value: r.value == null ? null : n(r.value), url: String(r.url ?? ""),
    detail: (typeof r.props === "string" ? JSON.parse(r.props) : r.props ?? {}) as Record<string, unknown>,
  }));
}
