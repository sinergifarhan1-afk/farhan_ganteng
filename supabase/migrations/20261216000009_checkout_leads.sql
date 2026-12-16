-- Calon pembeli: data formulir checkout yang sudah diisi, tersimpan otomatis walau belum klik "Buat Pesanan".
-- Satu baris per perangkat (lead_id dari localStorage). Privat: hanya server / service role.

create table checkout_leads (
  id bigint generated always as identity primary key,
  lead_id text not null unique,
  customer_name text not null default '',
  customer_phone text not null default '',
  customer_email text not null default '',
  address text not null default '',
  district_label text not null default '',
  note text not null default '',
  items jsonb not null default '[]',
  subtotal bigint not null default 0,
  -- open = belum beli, contacted = sudah dihubungi admin, ordered = jadi beli (order_code terisi)
  status text not null default 'open' check (status in ('open', 'contacted', 'ordered')),
  order_code text not null default '',
  utm jsonb not null default '{}',
  ip text not null default '',
  ua text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index checkout_leads_status_updated on checkout_leads (status, updated_at desc);
create index checkout_leads_phone on checkout_leads (customer_phone);

alter table checkout_leads enable row level security;
-- Tanpa policy publik: anon/authenticated tidak punya akses sama sekali.
revoke all on checkout_leads from anon, authenticated;
