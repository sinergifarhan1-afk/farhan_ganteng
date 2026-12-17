import type { Db } from "@/lib/db/sql";

/** Pernyataan skema tracking. Sama dengan migrasi 20261217000008; dijalankan otomatis bila tabel belum ada. */
export const TRACK_DDL = [
  `create table if not exists visitor_events (
    id bigint generated always as identity primary key,
    store_id text not null default 'reglow',
    visitor_id text not null,
    session_id text not null default '',
    event text not null,
    event_id text not null default '',
    product_slug text,
    category text,
    search text,
    value numeric,
    props jsonb not null default '{}'::jsonb,
    url text not null default '',
    referrer text not null default '',
    utm jsonb not null default '{}'::jsonb,
    device text not null default '',
    created_at timestamptz not null default now())`,
  "create index if not exists visitor_events_store_time on visitor_events (store_id, created_at desc)",
  "create index if not exists visitor_events_visitor on visitor_events (visitor_id, created_at)",
  "create index if not exists visitor_events_product on visitor_events (store_id, product_slug, created_at) where product_slug is not null",
  `create table if not exists tiktok_pixels (
    key text primary key,
    pixel_code text not null,
    token text not null default '',
    test_code text not null default '',
    store_id text not null default 'reglow',
    created_at timestamptz not null default now())`,
  "alter table visitor_events enable row level security",
  "alter table tiktok_pixels enable row level security",
];

let done = false;
let pending: Promise<void> | null = null;

/**
 * Buat tabel tracking bila belum ada (server produksi tidak menjalankan file migrasi).
 * Dicek sekali per proses lewat to_regclass, supaya DDL tidak dijalankan (dan tabel tidak dikunci) di setiap request.
 */
export async function ensureTrackTables(db: Db): Promise<void> {
  if (done) return;
  pending ??= (async () => {
    const [r] = await db.query<{ ok: boolean }>("select to_regclass('public.visitor_events') is not null and to_regclass('public.tiktok_pixels') is not null as ok");
    if (!r?.ok) for (const s of TRACK_DDL) await db.query(s);
    done = true;
  })().finally(() => { pending = null; });
  await pending;
}
