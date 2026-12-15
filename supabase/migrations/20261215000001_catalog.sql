-- Katalog toko Reglow. Publik (anon) hanya boleh membaca data toko; semua penulisan lewat server (service role).

create table categories (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  image text,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table products (
  id bigint generated always as identity primary key,
  shopee_id text unique,
  slug text not null unique,
  name text not null,
  excerpt text,
  description text,
  price int not null default 0 check (price >= 0),
  price_original int not null default 0,
  flash_price int not null default 0,
  flash_end timestamptz,
  rgc_id text,                  -- ID checkout untuk produk tanpa varian
  bpom text,
  sold int not null default 0,
  rating numeric(2,1) not null default 0,
  stock int,                    -- null = tidak dibatasi, 0 = habis
  weight int,                   -- gram
  badges text[] not null default '{}',
  favorite boolean not null default false,
  live boolean not null default false,
  live_order int not null default 0,
  sort_order int not null default 0,
  status text not null default 'publish' check (status in ('publish', 'draft')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_status_sort on products (status, sort_order);

create table category_product (
  category_id bigint not null references categories on delete cascade,
  product_id bigint not null references products on delete cascade,
  primary key (category_id, product_id)
);

create table product_variants (
  id bigint generated always as identity primary key,
  product_id bigint not null references products on delete cascade,
  name text not null,
  price int,                    -- null = harga produk
  sku text,
  shopee_variation_id text unique,
  stock int,
  position int not null default 0
);
create index product_variants_product on product_variants (product_id, position);

create table product_images (
  id bigint generated always as identity primary key,
  product_id bigint not null references products on delete cascade,
  path text,                    -- null = belum diunduh
  src_url text,
  position int not null default 0,
  attempts int not null default 0,
  failed_at timestamptz
);
create index product_images_product on product_images (product_id, position);
create index product_images_src on product_images (src_url);
create index product_images_pending on product_images (id) where path is null;

create table settings (
  key text primary key,
  value jsonb,
  updated_at timestamptz not null default now()
);

create table routines (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  "desc" text,
  image text,
  concerns text[] not null default '{}',
  types text[] not null default '{}',
  position int not null default 0
);

create table routine_steps (
  id bigint generated always as identity primary key,
  routine_id bigint not null references routines on delete cascade,
  product_id bigint not null references products on delete cascade,
  time text not null default 'pagi' check (time in ('pagi', 'malam', 'pagi-malam')),
  step text not null,
  core boolean not null default false,
  position int not null default 0
);

create table reviews (
  id bigint generated always as identity primary key,
  product_id bigint not null references products on delete cascade,
  name text not null,
  rating smallint not null default 5 check (rating between 1 and 5),
  text text,
  photos text[] not null default '{}',
  skin text,
  variant text,
  source text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- RLS: aktif di semua tabel. Hanya policy SELECT untuk publik; tidak ada policy tulis.
alter table categories enable row level security;
alter table products enable row level security;
alter table category_product enable row level security;
alter table product_variants enable row level security;
alter table product_images enable row level security;
alter table settings enable row level security;
alter table routines enable row level security;
alter table routine_steps enable row level security;
alter table reviews enable row level security;

create policy "publik baca kategori" on categories for select to anon, authenticated using (true);
create policy "publik baca produk tampil" on products for select to anon, authenticated using (status = 'publish');
create policy "publik baca relasi kategori" on category_product for select to anon, authenticated using (true);
create policy "publik baca varian" on product_variants for select to anon, authenticated using (true);
create policy "publik baca gambar" on product_images for select to anon, authenticated using (path is not null);
create policy "publik baca pengaturan" on settings for select to anon, authenticated using (true);
create policy "publik baca rutinitas" on routines for select to anon, authenticated using (true);
create policy "publik baca langkah" on routine_steps for select to anon, authenticated using (true);
create policy "publik baca ulasan" on reviews for select to anon, authenticated using (true);

revoke insert, update, delete, truncate on all tables in schema public from anon, authenticated;

-- Bucket foto (hanya di Supabase; dilewati di database tes).
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public) values ('public-media', 'public-media', true)
    on conflict (id) do nothing;
  end if;
end $$;
