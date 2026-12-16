import { beforeEach, expect, test } from "vitest";
import type { Db } from "@/lib/db/sql";
import { importTiktokReviews } from "@/lib/admin/review-import";
import { createTestDb } from "../db/harness";

let db: Db;
let pid: number;
beforeEach(async () => {
  ({ db } = await createTestDb());
  const [p] = await db.query<{ id: number }>("insert into products (slug, name, price) values ('peeling', 'Peeling', 1) returning id");
  pid = Number(p.id);
  await db.query("insert into review_sku_map (channel, sku_id, product_id, variant) values ('tiktok', '111', $1, '50ml')", [pid]);
});
const row = (o: Partial<Record<string, string>> = {}) => ({ rating: "5", review_text: "Bagus", review_date: "2026-12-15 16:06:13", order_id: "9001", product_id: "1", sku_id: "111", ...o });

test("ulasan dipetakan ke produk lewat sku_id, tanggal WIB, sumber TikTok Shop", async () => {
  const r = await importTiktokReviews(db, [row(), row({ order_id: "9002", review_text: "  ", rating: "3" })]);
  expect(r).toEqual({ added: 2, duplicate: 0, unmapped: {}, invalid: 0 });
  const rows = await db.query<Record<string, unknown>>("select product_id, name, rating, text, variant, source, ext_id, reviewed_at from reviews order by ext_id");
  expect(rows[0]).toMatchObject({ product_id: pid, name: "Pembeli TikTok Shop", rating: 5, text: "Bagus", variant: "50ml", source: "TikTok Shop", ext_id: "tts:9001:111" });
  expect(new Date(rows[0].reviewed_at as string).toISOString()).toBe("2026-12-15T09:06:13.000Z");
  expect(rows[1]).toMatchObject({ rating: 3, text: null });
});

test("impor ulang tidak menggandakan; sku tak dikenal dan baris rusak dilaporkan", async () => {
  await importTiktokReviews(db, [row()]);
  const r = await importTiktokReviews(db, [row(), row({ sku_id: "999", order_id: "1" }), row({ sku_id: "999", order_id: "2" }), row({ rating: "9", order_id: "3" }), row({ order_id: "" })]);
  expect(r).toEqual({ added: 0, duplicate: 1, unmapped: { "999": 2 }, invalid: 2 });
  expect(Number((await db.query<{ n: string }>("select count(*) n from reviews"))[0].n)).toBe(1);
});
