-- Harga dari "LIST PRODUK REGLOW" (Rene, 17 Des 2026): harga satuan per SKU.
-- Harga Coret -> price_original (harga coret), Harga Reguler -> price (harga jual).
-- Paket/bundling = jumlah harga satuan setiap SKU di dalamnya (SKU paket = daftar SKU dipisah spasi).
-- Produk/varian yang berisi SKU di luar daftar ini (mis. RG-PCH, RG-PDRN*, RG-RSR-20, BUT-*, NED-*) TIDAK diubah.
-- Harga tampilan di toko tetap dipotong voucher DISKON25 (Pengaturan Toko > Voucher untuk harga tampilan).

alter table product_variants add column if not exists price_original int;

drop table if exists harga_sku;
create temporary table harga_sku (sku text primary key, coret int not null, reguler int not null);
insert into harga_sku values
  ('RG-SPC-90', 93500, 85000),
  ('RG-CEH-100', 102850, 99000),
  ('RG-CB-30', 121000, 110000),
  ('RG-IW-20', 96800, 95000),
  ('RG-SPB-150', 99000, 99000),
  ('RG-RJ-20', 99000, 99000),
  ('RG-PG-20', 118800, 90000),
  ('RG-DA-15', 119900, 89000),
  ('RG-SL-30', 130900, 99000),
  ('RG-AH-100', 102850, 99000),
  ('RG-TE-20', 129900, 89000),
  ('RG-SB-50', 99000, 45000),
  ('RG-SB-180', 199000, 85000),
  ('RG-SP-50', 149000, 89000),
  ('RG-PSY-30', 175000, 99000),
  ('RG-LBS-4', 145000, 91600),
  ('RG-UGSM', 21060, 19000),
  ('RG-GG-50', 199000, 99000),
  ('RG-RNC-20', 99000, 99000),
  ('RG-RDC-20', 99000, 99000),
  ('RG-RPC-80', 94000, 94000),
  ('RG-RES-50', 94000, 94000),
  ('RG-TUS-30', 149000, 89000),
  ('RG-REP-20', 69000, 43000);

-- Produk tanpa varian
with tok as (
  select p.id, upper(m[1]) t
  from products p, regexp_matches(coalesce(p.sku, ''), '[A-Za-z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)*', 'g') m
  where not exists (select 1 from product_variants v where v.product_id = p.id)
), s as (
  select tok.id, count(*) n, count(h.sku) known, sum(h.coret) coret, sum(h.reguler) reguler
  from tok left join harga_sku h on h.sku = tok.t group by tok.id
)
update products p set price = s.reguler, price_original = s.coret, updated_at = now()
from s where s.id = p.id and s.n = s.known and s.n > 0;

-- Varian
with tok as (
  select v.id, upper(m[1]) t
  from product_variants v, regexp_matches(coalesce(v.sku, ''), '[A-Za-z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)*', 'g') m
), s as (
  select tok.id, count(*) n, count(h.sku) known, sum(h.coret) coret, sum(h.reguler) reguler
  from tok left join harga_sku h on h.sku = tok.t group by tok.id
)
update product_variants v set price = s.reguler, price_original = s.coret
from s where s.id = v.id and s.n = s.known and s.n > 0;

-- Produk bervarian: harga produk mengikuti varian pertama (urutan tampil) yang harganya dari daftar.
with first_v as (
  select distinct on (v.product_id) v.product_id, v.price, v.price_original
  from product_variants v where v.price_original is not null
  order by v.product_id, v.position, v.id
)
update products p set price = f.price, price_original = f.price_original, updated_at = now()
from first_v f where f.product_id = p.id;

drop table if exists harga_sku;
