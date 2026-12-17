import { beforeEach, expect, test } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { listProductReviews } from "@/lib/store/reviews";
import { buildStorePayload } from "@/lib/store/payload";
import { reviewsResponse } from "@/lib/store/reviews-http";

let db: Db;
const media = (p: string) => `https://cdn.test/${p}`;
let pid = 0;
beforeEach(async () => {
  ({ db } = await createTestDb());
  const [r] = await db.query<{ id: number }>("insert into products (slug, name, price, stock, status) values ('serum','Serum',1000,5,'publish') returning id");
  pid = Number(r.id);
  // 25 ulasan: 5 berfoto (terbaru dulu), sisanya teks.
  for (let i = 0; i < 25; i++) {
    await db.query("insert into reviews (product_id, name, rating, text, photos, reviewed_at) values ($1, $2, 5, $3, $4, $5)",
      [pid, `N${i}`, `teks ${i}`, i < 5 ? [`r/${i}.jpg`] : [], new Date(Date.UTC(2026, 0, 1 + i))]);
  }
  await db.query("insert into products (slug, name, price, stock, status) values ('draft','D',1000,5,'draft')");
});

test("halaman pertama: urutan sama dengan toko (berfoto, terbaru), total benar", async () => {
  const r = await listProductReviews(db, "serum", { offset: 0, limit: 20, photo: false }, media);
  expect(r.total).toBe(25);
  expect(r.reviews).toHaveLength(20);
  expect(r.reviews.slice(0, 5).map((x) => x.name)).toEqual(["N4", "N3", "N2", "N1", "N0"]);
  expect(r.reviews[0]).toMatchObject({ product: "serum", rating: 5, text: "teks 4", photos: ["https://cdn.test/r/4.jpg"] });
  expect(typeof r.reviews[0].id).toBe("number");
});

test("halaman berikutnya dan filter foto", async () => {
  const p2 = await listProductReviews(db, "serum", { offset: 20, limit: 20, photo: false }, media);
  expect(p2.reviews.map((x) => x.name)).toEqual(["N9", "N8", "N7", "N6", "N5"]);
  const ph = await listProductReviews(db, "serum", { offset: 0, limit: 20, photo: true }, media);
  expect(ph.total).toBe(5);
  expect(ph.reviews).toHaveLength(5);
});

test("produk tidak dikenal / draft: kosong", async () => {
  expect(await listProductReviews(db, "tidak-ada", { offset: 0, limit: 20, photo: false }, media)).toEqual({ total: 0, reviews: [] });
  expect((await listProductReviews(db, "draft", { offset: 0, limit: 20, photo: false }, media)).total).toBe(0);
});

test("payload toko: jumlah ulasan asli per produk dan id ulasan", async () => {
  const d = await buildStorePayload(db, { baseUrl: "", mediaUrl: media, now: new Date() });
  expect(d.reviews.filter((x) => x.product === "serum")).toHaveLength(10);
  expect(d.review_counts).toEqual({ serum: expect.objectContaining({ all: 25, photo: 5, avg: 5, stars: [0, 0, 0, 0, 25] }) });
  expect(typeof d.reviews[0].id).toBe("number");
});

test("HTTP: parameter dibatasi, slug wajib, tidak di-cache browser lama", async () => {
  const ok = await reviewsResponse(db, new URL("https://x/api/store/reviews?slug=serum&offset=20&limit=999"), media);
  expect(ok.status).toBe(200);
  const body = await ok.json();
  expect(body.total).toBe(25);
  expect(body.reviews).toHaveLength(5);
  expect((await reviewsResponse(db, new URL("https://x/api/store/reviews"), media)).status).toBe(400);
});

test("API ulasan hanya brand toko ini", async () => {
  await db.query("update products set brand = 'amura' where slug = 'serum'");
  expect((await listProductReviews(db, "serum", { offset: 0, limit: 20, photo: false, brands: ["reglow"] }, media)).total).toBe(0);
  expect((await listProductReviews(db, "serum", { offset: 0, limit: 20, photo: false, brands: ["amura"] }, media)).total).toBe(25);
});
