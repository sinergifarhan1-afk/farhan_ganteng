-- Fase 4: Meta Pixel + Conversions API. Token hanya bisa dibaca server (service role).
create table meta_pixels (
  key text primary key,
  pixel_id text not null,
  token text not null default '',
  test_code text not null default '',
  created_at timestamptz not null default now()
);
alter table meta_pixels enable row level security;
revoke all on meta_pixels from anon, authenticated;
