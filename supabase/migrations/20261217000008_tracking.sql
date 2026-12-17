-- Tracking perilaku pengunjung toko + Pixel TikTok (banyak Pixel per toko). Hanya server (service role).
-- Kode juga membuat tabel ini otomatis bila belum ada (ensureTrackTables di lib/track/schema.ts).
create table if not exists visitor_events (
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
  created_at timestamptz not null default now()
);
create index if not exists visitor_events_store_time on visitor_events (store_id, created_at desc);
create index if not exists visitor_events_visitor on visitor_events (visitor_id, created_at);
create index if not exists visitor_events_product on visitor_events (store_id, product_slug, created_at) where product_slug is not null;

create table if not exists tiktok_pixels (
  key text primary key,
  pixel_code text not null,
  token text not null default '',
  test_code text not null default '',
  store_id text not null default 'reglow',
  created_at timestamptz not null default now()
);

alter table visitor_events enable row level security;
alter table tiktok_pixels enable row level security;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on visitor_events, tiktok_pixels from anon, authenticated';
  end if;
end $$;
