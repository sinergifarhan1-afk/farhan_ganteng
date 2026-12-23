-- Pisahkan katalog: produk Amura (selama ini tercatat di toko reglow) dipindah ke bydokshin (ceritacantikku),
-- lalu katalog disalin ke toko yang belum punya salinan: Reglow ke bydokshin, Reglow + Amura (+ Purela) ke mybeautyspace.
-- Ikut tersalin: foto, varian, kategori (+ isi), ulasan, dan peta SKU ulasan. Aman diulang (lewati toko yang sudah punya produk).
do $$
declare
  t record;
  r record;
  nid bigint;
  cols_p text;
  cols_i text;
  cols_v text;
  cols_r text;
  cols_c text;
begin
  -- Daftar kolom tiap tabel kecuali id (dan store_id/product_id yang diisi sendiri).
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols_p from information_schema.columns
   where table_schema = 'public' and table_name = 'products' and column_name not in ('id', 'store_id') and is_generated = 'NEVER';
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols_i from information_schema.columns
   where table_schema = 'public' and table_name = 'product_images' and column_name not in ('id', 'product_id') and is_generated = 'NEVER';
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols_v from information_schema.columns
   where table_schema = 'public' and table_name = 'product_variants' and column_name not in ('id', 'product_id') and is_generated = 'NEVER';
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols_r from information_schema.columns
   where table_schema = 'public' and table_name = 'reviews' and column_name not in ('id', 'product_id', 'store_id') and is_generated = 'NEVER';
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols_c from information_schema.columns
   where table_schema = 'public' and table_name = 'categories' and column_name not in ('id', 'store_id') and is_generated = 'NEVER';

  -- 1. Amura pindah ke bydokshin bila bydokshin belum punya produk sendiri.
  if not exists (select 1 from products where store_id = 'ceritacantikku') then
    update products set store_id = 'ceritacantikku' where store_id = 'reglow' and brand <> 'reglow';
    update reviews rv set store_id = 'ceritacantikku' from products p where p.id = rv.product_id and p.store_id = 'ceritacantikku';
    update review_sku_map sm set store_id = 'ceritacantikku' from products p where p.id = sm.product_id and p.store_id = 'ceritacantikku';
  end if;

  create temp table if not exists _map (store text, old_id bigint, new_id bigint) on commit drop;
  create temp table if not exists _cmap (store text, old_id bigint, new_id bigint) on commit drop;

  for t in select * from (values ('ceritacantikku', array['reglow', 'amura']), ('mybeautyspace', array['reglow', 'amura', 'purela'])) v(id, brands) loop
    -- Kategori toko ini: salin dari reglow (urutan & gambar sama) bila belum ada.
    if not exists (select 1 from categories where store_id = t.id) then
      for r in select * from categories where store_id = 'reglow' loop
        execute format('insert into categories (%s, store_id) select %s, $2 from categories where id = $1 returning id', cols_c, cols_c)
          into nid using r.id, t.id;
        insert into _cmap values (t.id, r.id, nid);
      end loop;
    else
      insert into _cmap select t.id, a.id, b.id from categories a join categories b on b.slug = a.slug and b.store_id = t.id where a.store_id = 'reglow';
    end if;

    -- Produk brand toko ini yang belum ada salinannya di toko ini (dicocokkan lewat shopee_id / slug).
    for r in
      select p.* from products p
       where p.brand = any(t.brands)
         and ((p.store_id = 'reglow' and p.brand = 'reglow')
              or (p.store_id = 'ceritacantikku' and p.brand <> 'reglow' and t.id = 'mybeautyspace'))
         and not exists (select 1 from products q where q.store_id = t.id
                          and (q.shopee_id = p.shopee_id or (p.shopee_id is null and q.slug = p.slug)))
    loop
      execute format('insert into products (%s, store_id) select %s, $2 from products where id = $1 returning id', cols_p, cols_p)
        into nid using r.id, t.id;
      insert into _map values (t.id, r.id, nid);
      execute format('insert into product_images (product_id, %s) select $2, %s from product_images where product_id = $1', cols_i, cols_i) using r.id, nid;
      execute format('insert into product_variants (product_id, %s) select $2, %s from product_variants where product_id = $1', cols_v, cols_v) using r.id, nid;
      execute format('insert into reviews (product_id, store_id, %s) select $2, $3, %s from reviews where product_id = $1', cols_r, cols_r) using r.id, nid, t.id;
      insert into review_sku_map (store_id, channel, sku_id, product_id, variant)
        select t.id, channel, sku_id, nid, variant from review_sku_map where product_id = r.id on conflict do nothing;
    end loop;

    -- Isi kategori: pemetaan produk & kategori lama ke salinan toko ini.
    insert into category_product (category_id, product_id)
      select coalesce(cm.new_id, c2.id), m.new_id
        from category_product cp
        join _map m on m.old_id = cp.product_id and m.store = t.id
        join categories c on c.id = cp.category_id
        left join _cmap cm on cm.store = t.id and cm.old_id = c.id
        left join categories c2 on c2.store_id = t.id and c2.slug = c.slug
       where coalesce(cm.new_id, c2.id) is not null
      on conflict do nothing;
    -- Produk Amura yang dipindah (bukan disalin) masih menunjuk kategori reglow: arahkan ke kategori toko ini.
    update category_product cp set category_id = cm.new_id
      from _cmap cm, products p
     where cm.store = t.id and cm.old_id = cp.category_id and p.id = cp.product_id and p.store_id = t.id;
  end loop;
end $$;
