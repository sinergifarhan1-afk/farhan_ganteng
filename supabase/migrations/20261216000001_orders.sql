-- Fase 2: order checkout, cache API ongkir, dan batas request. Semua privat (hanya server / service role).

create table orders (
  id bigint generated always as identity primary key,
  order_code text not null unique,
  customer_name text not null,
  customer_phone text not null,
  customer_email text not null default '',
  address text not null,
  district_code text not null,
  district_label text not null default '',
  note text not null default '',
  items jsonb not null default '[]',
  subtotal bigint not null default 0,
  shipping_cost bigint not null default 0,
  service_fee bigint not null default 0,
  voucher_product bigint not null default 0,
  voucher_shipping bigint not null default 0,
  total bigint not null default 0,
  courier text not null default '',
  courier_service text not null default '',
  courier_label text not null default '',
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'cod', 'failed', 'refunded')),
  payment_type text not null default '',
  snap_token text not null default '',
  paid_at timestamptz,
  lincah_order_id text not null default '',
  lincah_no_order text not null default '',
  resi text not null default '',
  shipping_status text not null default '',
  utm jsonb not null default '{}',
  tracking jsonb not null default '{}',
  log text not null default '',
  last_polled_at timestamptz,
  ship_claimed_at timestamptz,  -- kapan proses buat pengiriman Lincah dimulai (klaim kedaluwarsa 2 menit)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_payment_status on orders (payment_status);
create index orders_created_at on orders (created_at desc);
create index orders_lincah_order_id on orders (lincah_order_id) where lincah_order_id <> '';

create table api_cache (
  key text primary key,
  value jsonb not null,
  expires_at timestamptz not null
);

create table rate_hits (
  bucket text not null,
  ip text not null,
  window_start timestamptz not null,
  count int not null default 0,
  primary key (bucket, ip, window_start)
);

alter table orders enable row level security;
alter table api_cache enable row level security;
alter table rate_hits enable row level security;
-- Tanpa policy publik: anon/authenticated tidak punya akses sama sekali.
revoke all on orders, api_cache, rate_hits from anon, authenticated;
