import { expect, test } from "vitest";
import { buildCatalog } from "@/lib/catalog/builder";
import { importCatalog } from "@/lib/catalog/importer";
import { importStats, parseCount } from "@/lib/catalog/stats";
import { createTestDb } from "../db/harness";
import { shopeeFiles, statsCsv } from "./fixtures";

test.each([["1,2RB", 1200], ["10RB+", 10000], ["1,5JT", 1500000], ["350", 350], ["", 0], ["abc", 0]])("parseCount(%s) = %d", (s, n) => {
  expect(parseCount(s)).toBe(n);
});

test("CSV fixture cocok dengan 110 produk", async () => {
  const { db } = await createTestDb();
  await importCatalog(db, buildCatalog(shopeeFiles()));
  const r = await importStats(db, statsCsv());
  expect(r.matched).toBe(110);
  const [p] = await db.query<{ rating: string; sold: number }>("select rating, sold from products where shopee_id = '42057550175'");
  expect([Number(p.rating), p.sold]).toEqual([4.9, 10000]);
});

test("rating koma dan kode tak dikenal", async () => {
  const { db } = await createTestDb();
  await db.query("insert into products (shopee_id, slug, name) values ('123', 'a', 'A')");
  const r = await importStats(db, 'kode_produk,nama_produk,rating,terjual\n123,A,"4,7",2RB\n999,B,5,1\n');
  expect(r).toEqual({ matched: 1, missing: ["999"] });
  const [p] = await db.query<{ rating: string; sold: number }>("select rating, sold from products");
  expect([Number(p.rating), p.sold]).toEqual([4.7, 2000]);
});

test("CSV tanpa kolom kode_produk ditolak", async () => {
  const { db } = await createTestDb();
  await expect(importStats(db, "nama,rating\nA,5\n")).rejects.toThrow(/kode_produk/);
});
