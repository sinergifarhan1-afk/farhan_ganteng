import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { listProductReviews, splitReviewText } from "@/lib/store/reviews";
import { reviewsResponse, helpfulResponse, resetHelpfulMemory } from "@/lib/store/reviews-http";
import { buildStorePayload } from "@/lib/store/payload";
import { REVIEW_KEYWORDS } from "@/lib/store/review-keywords";

let db: Db;
const media = (p: string) => `https://cdn.test/${p}`;
beforeEach(async () => {
  ({ db } = await createTestDb());
  resetHelpfulMemory();
  const [a] = await db.query<{ id: number }>("insert into products (slug, name, price, stock, status) values ('serum','Serum Glow',1000,5,'publish') returning id");
  const [b] = await db.query<{ id: number }>("insert into products (slug, name, price, stock, status) values ('toner','Toner',1000,5,'publish') returning id");
  const rows: [number, number, string, string[]][] = [
    [Number(a.id), 5, "Daya Serap:cepat meresap\nAroma:harum bunga\n\nBaru coba, wajah jadi cerah", ["a.jpg"]],
    [Number(a.id), 5, "Tekstur:lembut\n\nlembut banget dan tidak lengket", []],
    [Number(a.id), 4, "Pengiriman cepat, packing aman", ["b.jpg", "c.jpg"]],
    [Number(a.id), 2, "kurang cocok", []],
    [Number(b.id), 5, "tonernya cepat menyerap", []],
  ];
  for (const [pid, rating, text, photos] of rows) {
    await db.query("insert into reviews (product_id, name, rating, text, photos) values ($1, 'n***a', $2, $3, $4)", [pid, rating, text, photos]);
  }
});

describe("atribut ulasan", () => {
  it("baris 'Kunci:Nilai' di awal dipisah dari isi", () => {
    expect(splitReviewText("Daya Serap:cepat meresap\nAroma:harum bunga\n\nBaru coba, wajah jadi cerah")).toEqual({
      attrs: [{ key: "Daya Serap", value: "cepat meresap" }, { key: "Aroma", value: "harum bunga" }], body: "Baru coba, wajah jadi cerah",
    });
    expect(splitReviewText("Mantap: barangnya bagus sekali dan sesuai deskripsi yang tertera di toko ini ya kak")).toEqual({
      attrs: [], body: "Mantap: barangnya bagus sekali dan sesuai deskripsi yang tertera di toko ini ya kak",
    });
  });
});

describe("filter ulasan", () => {
  it("bintang, kata kunci, cari, dan seluruh toko", async () => {
    const page = { offset: 0, limit: 20, photo: false };
    expect((await listProductReviews(db, "serum", { ...page, rating: 5 }, media)).total).toBe(2);
    expect((await listProductReviews(db, "serum", { ...page, kw: "meresap" }, media)).total).toBe(1);
    expect((await listProductReviews(db, "serum", { ...page, q: "packing" }, media)).total).toBe(1);
    const all = await listProductReviews(db, "", { ...page, store: true, kw: "meresap" }, media);
    expect(all.total).toBe(2);
    expect(all.reviews.map((r) => r.pname).sort()).toEqual(["Serum Glow", "Toner"]);
    const first = (await listProductReviews(db, "serum", page, media)).reviews.find((r) => r.text.includes("cerah"))!;
    expect(first).toMatchObject({ attrs: [{ key: "Daya Serap", value: "cepat meresap" }, { key: "Aroma", value: "harum bunga" }], text: "Baru coba, wajah jadi cerah", helpful: 0 });
  });

  it("API: parameter rating/kw/q/store", async () => {
    const r = await reviewsResponse(db, new URL("https://x/api/store/reviews?store=1&kw=meresap"), media);
    expect((await r.json()).total).toBe(2);
    const bad = await reviewsResponse(db, new URL("https://x/api/store/reviews"), media);
    expect(bad.status).toBe(400);
  });
});

describe("Membantu", () => {
  const post = (id: unknown, ip = "1.1.1.1") => new Request("https://x/api/store/reviews/helpful", { method: "POST", body: JSON.stringify({ id }), headers: { "x-forwarded-for": ip } });
  it("menambah hitungan, id tak dikenal 404, dibatasi per IP", async () => {
    const [{ id }] = await db.query<{ id: number }>("select id from reviews order by id limit 1");
    const r = await helpfulResponse(post(Number(id)), db);
    expect(await r.json()).toEqual({ success: true, helpful: 1 });
    expect((await helpfulResponse(post(999999), db)).status).toBe(404);
    for (let i = 0; i < 40; i++) await helpfulResponse(post(Number(id), "2.2.2.2"), db);
    expect((await helpfulResponse(post(Number(id), "2.2.2.2"), db)).status).toBe(429);
  });
});

describe("payload: hitungan per bintang dan kata kunci", () => {
  it("review_counts memuat stars dan kw", async () => {
    const d = await buildStorePayload(db, { baseUrl: "", mediaUrl: media, now: new Date() });
    const c = d.review_counts.serum;
    expect(c).toMatchObject({ all: 4, photo: 2 });
    expect(c.stars).toEqual([0, 1, 0, 1, 2]);
    expect(c.kw.meresap).toBe(1);
    expect(c.kw.lembut).toBe(1);
    expect(d.review_keywords.map((k) => k.key)).toEqual(REVIEW_KEYWORDS.map((k) => k.key));
  });
});
