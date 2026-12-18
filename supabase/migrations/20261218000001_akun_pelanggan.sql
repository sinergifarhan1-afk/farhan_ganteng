-- Akun pelanggan: login dengan nomor WhatsApp + password untuk melacak pesanan (/akun).
-- Kode juga membuat tabel ini otomatis bila belum ada (lib/customer/schema.ts).
create table if not exists customers (
  id bigserial primary key,
  store_id text not null default 'reglow',
  phone text not null,
  name text not null default '',
  password_hash text not null,
  must_change boolean not null default true,
  created_at timestamptz not null default now(),
  last_login_at timestamptz,
  unique (store_id, phone)
);

create table if not exists customer_sessions (
  id bigserial primary key,
  customer_id bigint not null references customers (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists customer_sessions_customer on customer_sessions (customer_id);

alter table customers enable row level security;
alter table customer_sessions enable row level security;
