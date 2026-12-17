-- Multi-toko: reglowindonesia.com (Reglow) dan ceritacantikku.com (Reglow + Amura) memakai database yang sama.
-- Toko dipilih lewat env STORE_ID di tiap deploy. Data lama = brand/toko 'reglow'.
-- Kode juga membuat kolom ini otomatis bila belum ada (lib/store/schema.ts).

alter table products add column if not exists brand text not null default 'reglow';
create index if not exists products_brand on products (brand);

alter table orders add column if not exists store_id text not null default 'reglow';
create index if not exists orders_store on orders (store_id, created_at desc);

alter table meta_pixels add column if not exists store_id text not null default 'reglow';

do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'checkout_leads') then
    alter table checkout_leads add column if not exists store_id text not null default 'reglow';
  end if;
end $$;
