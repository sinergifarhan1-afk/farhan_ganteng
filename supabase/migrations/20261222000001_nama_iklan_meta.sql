-- Nama campaign / ad set / ad Meta untuk ID di UTM order (cache; dibuat juga otomatis oleh lib/checkout/ad-names.ts).
create table if not exists meta_ad_names (
  id text primary key,
  name text,
  checked_at timestamptz not null default now()
);
alter table meta_ad_names enable row level security;
