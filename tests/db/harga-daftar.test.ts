import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { createTestDb } from "./harness";

// Migrasi harga dari daftar Rene: satuan, paket (jumlah), varian, dan SKU di luar daftar tidak diubah.
test("migrasi harga daftar produk", async () => {
  const { pg } = await createTestDb();
  await pg.exec(`
    insert into products (slug, name, sku, price, price_original) values
      ('serum', 'Serum', 'RG-PG-20', 1, 1),
      ('combo', 'Combo', 'RG-IW-20 RG-PG-20', 1, 1),
      ('pouch', 'Paket + Pouch', 'RG-PG-20 RG-PCH', 7, 8),
      ('dua', '2 PCS Serum', 'RG-PG-20 2', 1, 1),
      ('var', 'Bervarian', null, 5, 5);
    insert into products (slug, name, sku, rgc_id, price, price_original) values
      ('combo-shp', 'Combo (harga file Shopee)', 'RG-IW-20 RG-PG-20', 'shp-410558856781', 1, 1),
      ('pcs-shp', 'Skin Barrier + Pouch', 'RG-CB-30 RG-CEH-100 RG-AH-100 RG-PCH', 'shp-244167390563', 1, 1);
    insert into product_variants (product_id, name, sku, position, price)
      select id, 'Serum', 'RG-PG-20', 0, 1 from products where slug = 'var'
      union all select id, 'Paket', 'RG-PG-20 RG-IW-20 RG-UGSM', 1, 1 from products where slug = 'var'
      union all select id, 'Butter', 'BUT-TR-4', 2, 3 from products where slug = 'var';
    update product_variants set shopee_variation_id = '99180878076' where name = 'Butter';`);
  const sql = readFileSync("supabase/migrations/20261217000003_harga_daftar_produk.sql", "utf8");
  await pg.exec(sql);
  await pg.exec(sql);
  const p = Object.fromEntries((await pg.query<{ slug: string; price: number; price_original: number }>("select slug, price, price_original from products")).rows.map((r) => [r.slug, [r.price, r.price_original]]));
  expect(p).toEqual({
    serum: [90000, 118800], combo: [185000, 215600], pouch: [7, 8], dua: [180000, 237600], var: [90000, 118800],
    "combo-shp": [185000, 203500], "pcs-shp": [308000, 348700],
  });
  const v = (await pg.query<{ name: string; price: number; price_original: number | null }>("select name, price, price_original from product_variants order by position")).rows.map((r) => [r.name, r.price, r.price_original]);
  expect(v).toEqual([["Serum", 90000, 118800], ["Paket", 204000, 236660], ["Butter", 45000, 99000]]);
});
