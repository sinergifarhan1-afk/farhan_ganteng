import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { createTestDb } from "../db/harness";

const SQL = readFileSync("supabase/migrations/20261223000010_salin_katalog_per_toko.sql", "utf8");

test("migrasi salin katalog: Amura pindah ke bydokshin, Reglow disalin, mybeautyspace dapat keduanya; aman diulang", async () => {
  const { db } = await createTestDb();
  const [cat] = await db.query<{ id: number }>("insert into categories (slug, name, position) values ('serum', 'Serum', 1) returning id");
  const ins = async (name: string, brand: string, shopee: string) => {
    const [p] = await db.query<{ id: number }>(
      "insert into products (slug, name, price, stock, status, brand, shopee_id, rgc_id) values ($1, $2, 1000, 5, 'publish', $3, $4, $1) returning id",
      [name.toLowerCase().replace(/ /g, "-"), name, brand, shopee]);
    await db.query("insert into product_images (product_id, path, position) values ($1, $2, 0)", [p.id, `products/${p.id}/a.jpg`]);
    await db.query("insert into product_variants (product_id, name, price, shopee_variation_id, position) values ($1, 'A', 1000, $2, 0)", [p.id, `v${shopee}`]);
    await db.query("insert into category_product (category_id, product_id) values ($1, $2)", [cat.id, p.id]);
    await db.query("insert into reviews (product_id, name, rating, text, ext_id) values ($1, 'Sari', 5, 'bagus', $2)", [p.id, `x${shopee}`]);
    await db.query("insert into review_sku_map (channel, sku_id, product_id) values ('tiktok', $1, $2)", [`s${shopee}`, p.id]);
    return Number(p.id);
  };
  const rg = await ins("Serum Reglow", "reglow", "1");
  const am = await ins("Sabun Amura", "amura", "2");

  await db.query(SQL);
  await db.query(SQL); // diulang tidak menggandakan

  const rows = await db.query<{ store_id: string; brand: string; n: number }>(
    "select store_id, brand, count(*)::int n from products group by 1, 2 order by 1, 2");
  expect(rows).toEqual([
    { store_id: "ceritacantikku", brand: "amura", n: 1 },
    { store_id: "ceritacantikku", brand: "reglow", n: 1 },
    { store_id: "mybeautyspace", brand: "amura", n: 1 },
    { store_id: "mybeautyspace", brand: "reglow", n: 1 },
    { store_id: "reglow", brand: "reglow", n: 1 },
  ]);
  const [moved] = await db.query<{ store_id: string }>("select store_id from products where id = $1", [am]);
  expect(moved.store_id).toBe("ceritacantikku");
  const [orig] = await db.query<{ store_id: string }>("select store_id from products where id = $1", [rg]);
  expect(orig.store_id).toBe("reglow");

  for (const store of ["reglow", "ceritacantikku", "mybeautyspace"]) {
    const [c] = await db.query<{ imgs: number; vars: number; revs: number; links: number; cats: number; skus: number }>(
      `select (select count(*)::int from product_images i join products p on p.id = i.product_id where p.store_id = $1) imgs,
              (select count(*)::int from product_variants v join products p on p.id = v.product_id where p.store_id = $1) vars,
              (select count(*)::int from reviews where store_id = $1) revs,
              (select count(*)::int from category_product cp join categories c on c.id = cp.category_id join products p on p.id = cp.product_id
                 where c.store_id = $1 and p.store_id = $1) links,
              (select count(*)::int from categories where store_id = $1) cats,
              (select count(*)::int from review_sku_map where store_id = $1) skus`, [store]);
    const n = store === "reglow" ? 1 : 2;
    expect([store, c]).toEqual([store, { imgs: n, vars: n, revs: n, links: n, cats: 1, skus: n }]);
  }
});
