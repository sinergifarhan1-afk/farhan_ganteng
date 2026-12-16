import { beforeEach, expect, test } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { getSetting } from "@/lib/settings";
import { listLiveProducts, pinProduct, saveLiveSession } from "@/lib/admin/live";

let db: Db;
let a: number, b: number;
beforeEach(async () => {
  ({ db } = await createTestDb());
  const rows = await db.query<{ id: number }>("insert into products (slug, name, price, status) values ('a','Serum',100,'publish'),('b','Toner',200,'publish'),('c','Draft',1,'draft') returning id");
  [a, b] = rows.map((r) => Number(r.id));
});

test("simpan produk Live, urutan, dan pin; daftar urut Live dulu", async () => {
  await saveLiveSession(db, [{ id: a, on: true, order: 2 }, { id: b, on: true, order: 1 }], b);
  const list = await listLiveProducts(db);
  expect(list.map((p) => [p.name, p.live, p.live_order])).toEqual([["Toner", true, 1], ["Serum", true, 2]]);
  expect(await getSetting(db, "live_pinned")).toBe(b);
  await saveLiveSession(db, [{ id: a, on: false, order: 0 }], 0);
  expect((await listLiveProducts(db)).map((p) => p.name)).toEqual(["Toner", "Serum"]);
});

test("pin hanya untuk produk Live", async () => {
  await expect(pinProduct(db, a)).rejects.toThrow("Centang dan simpan produk ini sebagai produk Live dulu.");
  await saveLiveSession(db, [{ id: a, on: true, order: 0 }], 0);
  await pinProduct(db, a);
  expect(await getSetting(db, "live_pinned")).toBe(a);
  await pinProduct(db, 0);
  expect(await getSetting(db, "live_pinned")).toBe(0);
});

test("input tidak valid ditolak", async () => {
  await expect(saveLiveSession(db, [{ id: a, on: true, order: -1 }], 0)).rejects.toThrow();
});
