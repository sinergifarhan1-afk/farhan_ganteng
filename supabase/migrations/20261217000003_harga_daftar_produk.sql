-- Harga dari "LIST PRODUK REGLOW" (Rene, 17 Des 2026): harga satuan per SKU.
-- Harga Coret -> price_original (harga coret), Harga Reguler -> price (harga jual).
-- Paket/bundling = jumlah harga satuan setiap SKU di dalamnya (SKU paket = daftar SKU dipisah spasi;
-- akhiran " 2" = 2 pcs).
-- Lalu file "ALL.xlsx" (Rene, 17 Des 2026): harga coret & reguler per SKU Shopee (ID SKU Shopee).
-- Harga dari file itu dipakai untuk setiap produk/varian yang ada di file (lebih tepat dari penjumlahan),
-- termasuk paket berisi RG-PCH, RG-PDRN*, RG-RSR-20, BUT-*, NED-*.
-- Harga tampilan di toko tetap dipotong voucher DISKON25 (Pengaturan Toko > Voucher untuk harga tampilan).

alter table product_variants add column if not exists price_original int;

drop table if exists harga_sku;
drop table if exists harga_shopee;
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
update products p set price = s.reguler * (case when p.sku ~ '\s2$' then 2 else 1 end),
  price_original = s.coret * (case when p.sku ~ '\s2$' then 2 else 1 end), updated_at = now()
from s where s.id = p.id and s.n = s.known and s.n > 0;

-- Varian
with tok as (
  select v.id, upper(m[1]) t
  from product_variants v, regexp_matches(coalesce(v.sku, ''), '[A-Za-z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)*', 'g') m
), s as (
  select tok.id, count(*) n, count(h.sku) known, sum(h.coret) coret, sum(h.reguler) reguler
  from tok left join harga_sku h on h.sku = tok.t group by tok.id
)
update product_variants v set price = s.reguler * (case when v.sku ~ '\s2$' then 2 else 1 end),
  price_original = s.coret * (case when v.sku ~ '\s2$' then 2 else 1 end)
from s where s.id = v.id and s.n = s.known and s.n > 0;

-- Harga per SKU Shopee dari ALL.xlsx (menimpa hasil penjumlahan di atas)
drop table if exists harga_shopee;
create temporary table harga_shopee (sku_id text primary key, coret int not null, reguler int not null);
insert into harga_shopee values
  ('213560423143', 93500, 85000),
  ('168276817572', 102850, 99000),
  ('236482990285', 121000, 110000),
  ('232480612413', 96800, 95000),
  ('230566414735', 99000, 99000),
  ('156455886392', 99000, 99000),
  ('340950471287', 118800, 90000),
  ('410558856781', 203500, 185000),
  ('420558809445', 294800, 284000),
  ('158683344723', 119900, 89000),
  ('215199918738', 130900, 99000),
  ('246088071914', 102850, 99000),
  ('166543802848', 390500, 373000),
  ('244167390563', 348700, 308000),
  ('340558824351', 487300, 468000),
  ('445558861406', 299000, 265000),
  ('187609742575', 508200, 467000),
  ('197611264513', 198000, 198000),
  ('197611274134', 192500, 184000),
  ('232940876610', 195800, 194000),
  ('215201380601', 192500, 184000),
  ('88949769564', 388300, 378000),
  ('251092626396', 198000, 180000),
  ('241091961118', 203500, 180000),
  ('236485515655', 195800, 194000),
  ('205201580470', 193600, 190000),
  ('232940850530', 289300, 279000),
  ('99592783636', 198000, 198000),
  ('246092533108', 198000, 198000),
  ('246093091735', 393800, 369000),
  ('256092539387', 345600, 293000),
  ('222940896452', 294800, 279000),
  ('241092634660', 198000, 189000),
  ('340950471288', 203500, 185000),
  ('380950493619', 294800, 284000),
  ('148684442394', 291500, 274000),
  ('256093150077', 390500, 373000),
  ('109198471088', 388300, 369000),
  ('187611580044', 312400, 273000),
  ('226485941385', 291500, 274000),
  ('302406867186', 289300, 270000),
  ('89592864409', 310200, 269000),
  ('222941324440', 315700, 283000),
  ('246096809495', 239800, 178000),
  ('168279290708', 237600, 198000),
  ('222943653415', 261800, 198000),
  ('215203217110', 239800, 198000),
  ('246096843557', 239800, 209000),
  ('251096844310', 217800, 209000),
  ('118392427927', 217800, 220000),
  ('215203248468', 261800, 198000),
  ('166546035271', 479800, 407000),
  ('251097546022', 521400, 373000),
  ('222943660830', 239800, 209000),
  ('109199036221', 420200, 378000),
  ('246097573195', 299900, 188000),
  ('147359378001', 227900, 184000),
  ('226488486134', 239800, 199000),
  ('222943751921', 479600, 397000),
  ('89593321707', 250800, 188000),
  ('226488507828', 229900, 198000),
  ('246098755669', 239800, 189000),
  ('415558832723', 226440, 206000),
  ('168734560388', 129900, 89000),
  ('233951824399', 239900, 199000),
  ('138258087834', 372290, 298000),
  ('178786548712', 437900, 397000),
  ('99180878076', 99000, 45000),
  ('99180878077', 199000, 85000),
  ('167167483706', 209000, 155000),
  ('177167483701', 309000, 195000),
  ('168918568565', 228000, 134000),
  ('168918568566', 328000, 174000),
  ('258376337932', 198000, 144000),
  ('258376337933', 298000, 184000),
  ('227794804070', 293000, 239000),
  ('227794804071', 393000, 279000),
  ('280641019317', 149000, 89000),
  ('260641717312', 248000, 134000),
  ('260641740212', 348000, 174000),
  ('331469674128', 320000, 293000),
  ('331469674129', 274000, 274000),
  ('275641154158', 270000, 199000),
  ('196151768066', 248000, 188000),
  ('254005948020', 199000, 99000),
  ('365558834204', 349000, 284000),
  ('320078464988', 288000, 188000),
  ('310079130465', 547700, 407000),
  ('297128013951', 498000, 382000),
  ('380281496121', 175000, 99000),
  ('370281739626', 474000, 382000),
  ('297246740104', 324000, 188000),
  ('345283165585', 523000, 407000),
  ('159331279229', 374000, 198000),
  ('410425711642', 145000, 91600),
  ('267332584384', 348500, 276600),
  ('365432221110', 444000, 374600),
  ('445432170626', 659000, 559000),
  ('230477973121', 21060, 19000),
  ('89891513971', 199000, 99000),
  ('315959038030', 575000, 333000),
  ('330951798800', 387000, 249000),
  ('277635011775', 382000, 249000),
  ('400958541685', 382000, 249000),
  ('405958484095', 292000, 224900),
  ('330951798795', 189000, 189000),
  ('405947558913', 99000, 99000),
  ('430947518907', 99000, 99000),
  ('315947864443', 94000, 94000),
  ('405947330050', 94000, 94000),
  ('390964968370', 650000, 432000),
  ('400954956299', 650000, 432000),
  ('330951798794', 94000, 94000),
  ('330951798796', 94000, 94000),
  ('425947463803', 189000, 189000),
  ('330951798797', 99000, 99000),
  ('330951798798', 99000, 99000),
  ('400954670514', 750000, 432000),
  ('360954920403', 705900, 432000),
  ('330951798799', 575000, 333000),
  ('400958470201', 387000, 249000),
  ('435958504012', 382000, 249000),
  ('277635011776', 382000, 249000),
  ('330951798801', 292000, 224900),
  ('208863418176', 149000, 89000),
  ('341327753388', 724000, 422000),
  ('426331610312', 352000, 274000),
  ('371331636939', 449000, 372000),
  ('316470355380', 372000, 354000),
  ('321469743838', 379000, 397000),
  ('69947319149', 713800, 567000),
  ('431847624503', 218000, 107900),
  ('303154584604', 207000, 84900),
  ('371847582780', 218000, 107900),
  ('336844849328', 207000, 84900),
  ('336844849327', 69000, 43000);

update products p set price = h.reguler, price_original = h.coret, updated_at = now()
from harga_shopee h
where p.rgc_id = 'shp-' || h.sku_id and not exists (select 1 from product_variants v where v.product_id = p.id);

update product_variants v set price = h.reguler, price_original = h.coret
from harga_shopee h where v.shopee_variation_id = h.sku_id;

-- Produk bervarian: harga produk mengikuti varian pertama (urutan tampil) yang harganya dari daftar.
with first_v as (
  select distinct on (v.product_id) v.product_id, v.price, v.price_original
  from product_variants v where v.price_original is not null
  order by v.product_id, v.position, v.id
)
update products p set price = f.price, price_original = f.price_original, updated_at = now()
from first_v f where f.product_id = p.id;

drop table if exists harga_sku;
drop table if exists harga_shopee;
