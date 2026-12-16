-- Impor ulasan marketplace: id unik per ulasan (mis. tts:<order_id>:<sku_id>) agar impor ulang tidak menggandakan.
alter table reviews add column ext_id text unique;

-- Peta SKU marketplace ke produk toko (dan nama varian yang ditampilkan di ulasan).
create table review_sku_map (
  channel text not null,
  sku_id text not null,
  product_id bigint not null references products on delete cascade,
  variant text,
  primary key (channel, sku_id)
);
alter table review_sku_map enable row level security;
revoke all on review_sku_map from anon, authenticated;
