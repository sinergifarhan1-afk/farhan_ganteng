-- Katalog per toko: produk, kategori, rutinitas, ulasan, dan peta SKU ulasan punya store_id.
-- Kunci unik (slug, shopee_id, ext_id, variasi Shopee) kini per toko.
alter table products add column if not exists store_id text not null default 'reglow';
alter table products drop constraint if exists products_shopee_id_key;
alter table products drop constraint if exists products_slug_key;
create unique index if not exists products_store_shopee on products (store_id, shopee_id);
create unique index if not exists products_store_slug on products (store_id, slug);
create index if not exists products_store_status on products (store_id, status, sort_order);

alter table product_variants drop constraint if exists product_variants_shopee_variation_id_key;
create unique index if not exists product_variants_product_shopee on product_variants (product_id, shopee_variation_id);

alter table categories add column if not exists store_id text not null default 'reglow';
alter table categories drop constraint if exists categories_slug_key;
create unique index if not exists categories_store_slug on categories (store_id, slug);

alter table routines add column if not exists store_id text not null default 'reglow';
alter table routines drop constraint if exists routines_slug_key;
create unique index if not exists routines_store_slug on routines (store_id, slug);

alter table reviews add column if not exists store_id text not null default 'reglow';
alter table reviews drop constraint if exists reviews_ext_id_key;
create unique index if not exists reviews_store_ext on reviews (store_id, ext_id);

alter table review_sku_map add column if not exists store_id text not null default 'reglow';
alter table review_sku_map drop constraint if exists review_sku_map_pkey;
alter table review_sku_map add primary key (store_id, channel, sku_id);
