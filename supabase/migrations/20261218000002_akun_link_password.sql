-- Link pribadi sekali pakai untuk membuat password akun pelanggan (dikirim lewat WhatsApp; password tidak dikirim di chat).
-- Kode juga membuat tabel ini otomatis bila belum ada (lib/customer/schema.ts).
create table if not exists customer_links (
  id bigserial primary key,
  customer_id bigint not null references customers (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table customer_links enable row level security;
