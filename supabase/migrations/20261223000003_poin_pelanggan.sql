-- Poin pelanggan (halaman /akun): masuk saat pesanan diterima, dipakai untuk menukar produk di checkout.
create table if not exists customer_points (
  id bigserial primary key,
  store_id text not null default 'reglow',
  phone text not null,
  order_id bigint,
  delta integer not null,
  reason text not null check (reason in ('earn', 'redeem', 'refund')),
  note text not null default '',
  created_at timestamptz not null default now()
);
create unique index if not exists customer_points_order_reason on customer_points (order_id, reason) where order_id is not null;
create index if not exists customer_points_phone on customer_points (store_id, phone, created_at desc);
alter table customer_points enable row level security;
alter table orders add column if not exists points_used bigint not null default 0;
