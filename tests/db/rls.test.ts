import { beforeAll, expect, test } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { createTestDb } from "./harness";

let pg: PGlite;
beforeAll(async () => {
  ({ pg } = await createTestDb());
  await pg.exec(`
    insert into products (slug, name, price, status) values ('tampil', 'Tampil', 1000, 'publish'), ('draft', 'Draft', 1000, 'draft');
    insert into settings (key, value) values ('badge_all', '"Mall"');
  `);
});

async function asAnon<T>(fn: () => Promise<T>): Promise<T> {
  await pg.exec("set role anon");
  try { return await fn(); } finally { await pg.exec("reset role"); }
}

test("anon hanya melihat produk publish", async () => {
  const r = await asAnon(() => pg.query<{ slug: string }>("select slug from products"));
  expect(r.rows.map((x) => x.slug)).toEqual(["tampil"]);
});

test("anon tidak bisa menulis produk", async () => {
  await expect(asAnon(() => pg.query("insert into products (slug, name, price) values ('x','x',1)"))).rejects.toThrow(/permission denied|row-level security/);
});

test("anon tidak bisa mengubah settings", async () => {
  await expect(asAnon(() => pg.query("update settings set value = '\"X\"' where key = 'badge_all'"))).rejects.toThrow(/permission denied/);
});

test("anon bisa membaca settings publik", async () => {
  const r = await asAnon(() => pg.query<{ key: string }>("select key from settings"));
  expect(r.rows.map((x) => x.key)).toContain("badge_all");
});

test("anon tidak bisa membaca atau menulis order", async () => {
  await pg.exec(`insert into orders (order_code, customer_name, customer_phone, address, district_code, items) values ('RGI-X','A','08','alamat','1','[]')`);
  await expect(asAnon(() => pg.query("select * from orders"))).rejects.toThrow(/permission denied/);
  await expect(asAnon(() => pg.query("insert into orders (order_code, customer_name, customer_phone, address, district_code, items) values ('RGI-Y','A','08','a','1','[]')"))).rejects.toThrow(/permission denied/);
  await expect(asAnon(() => pg.query("select * from api_cache"))).rejects.toThrow(/permission denied/);
});

test("anon tidak bisa membaca atau menulis calon pembeli", async () => {
  await pg.exec(`insert into checkout_leads (lead_id, customer_phone) values ('lead-rls-0000000001', '081234567890')`);
  await expect(asAnon(() => pg.query("select * from checkout_leads"))).rejects.toThrow(/permission denied/);
  await expect(asAnon(() => pg.query("insert into checkout_leads (lead_id) values ('lead-rls-0000000002')"))).rejects.toThrow(/permission denied/);
});
