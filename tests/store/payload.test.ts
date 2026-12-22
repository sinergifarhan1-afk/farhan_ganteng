import { beforeEach, expect, test } from "vitest";
import type { Db } from "@/lib/db/sql";
import { buildStorePayload, serializePayload } from "@/lib/store/payload";
import { putSetting } from "@/lib/settings";
import { createTestDb } from "../db/harness";

let db: Db;
const now = new Date("2026-12-15T10:00:00+07:00");
const opts = { baseUrl: "https://reglow.test", mediaUrl: (p: string) => `https://cdn.test/${p}`, now };
const payload = () => buildStorePayload(db, opts);
let n = 0;
async function product(over: Record<string, unknown> = {}) {
  const row = { slug: `p-${++n}`, name: `Produk ${n}`, price: 1000, stock: 5, status: "publish", ...over };
  const keys = Object.keys(row);
  const [r] = await db.query<{ id: number }>(`insert into products (${keys.join(",")}) values (${keys.map((_, i) => `$${i + 1}`).join(",")}) returning id`, Object.values(row));
  return Number(r.id);
}

beforeEach(async () => ({ db } = await createTestDb()));

test("produk habis tidak muncul", async () => {
  await product({ name: "Habis", stock: 0 });
  await product({ name: "Ada", stock: 5 });
  await product({ name: "Tak terbatas", stock: null });
  expect((await payload()).products.map((p) => p.name)).toEqual(["Ada", "Tak terbatas"]);
});

test("JSON aman dari </script>", async () => {
  await product({ name: "Ada </script><b>" });
  const json = serializePayload(await payload());
  expect(json).not.toContain("</script>");
  expect(JSON.parse(json).products[0].name).toBe("Ada </script><b>");
});

test("draft tidak tampil", async () => {
  await product({ status: "draft" });
  expect((await payload()).products).toEqual([]);
});

test("kategori dihitung tanpa produk habis atau draft, kosong disembunyikan", async () => {
  await db.query("insert into categories (slug, name) values ('sunscreen', 'Sunscreen'), ('body-care', 'Body Care')");
  const [c] = await db.query<{ id: number }>("select id from categories where slug = 'sunscreen'");
  for (const over of [{ stock: 3 }, { stock: 0 }, { status: "draft" }]) {
    const id = await product(over);
    await db.query("insert into category_product values ($1, $2)", [c.id, id]);
  }
  expect((await payload()).categories).toEqual([{ slug: "sunscreen", name: "Sunscreen", count: 1, image: "", banner: "", home: false }]);
});

test("kategori membawa banner dan tanda tampil di beranda", async () => {
  await db.query("insert into categories (slug, name, banner, home) values ('kgs', 'Korean Glass Skin', 'categories/kgs.png', true)");
  const [c] = await db.query<{ id: number }>("select id from categories where slug = 'kgs'");
  await db.query("insert into category_product values ($1, $2)", [c.id, await product()]);
  expect((await payload()).categories).toEqual([{ slug: "kgs", name: "Korean Glass Skin", count: 1, image: "", banner: "https://cdn.test/categories/kgs.png", home: true }]);
});

test("payload memuat kunci yang dipakai toko.js", async () => {
  const d = await payload();
  expect(Object.keys(d).sort()).toEqual(["badge_all", "banners", "categories", "checkout_url", "concerns", "home", "live", "membership", "now", "price_voucher", "products", "review_counts", "review_keywords", "reviews", "routines", "skin_types", "store", "trust", "vouchers"]);
  expect(d.checkout_url).toBe("https://reglow.test/checkout");
  expect(d.badge_all).toBe("Mall");
  expect(d.vouchers[0].code).toBe("DISKON10");
  expect(d.live.source).toBe("video");
  expect(d.now).toBe(now.getTime());
});

test("voucher kedaluwarsa tidak dikirim", async () => {
  await putSetting(db, "vouchers", [
    { code: "LAMA", type: "nominal", value: 5000, min: 0, max: 0, label: "Lama", until: "2026-12-14" },
    { code: "HARIINI", type: "nominal", value: 5000, min: 0, max: 0, label: "Hari ini", until: "2026-12-15" },
    { code: "BARU", type: "nominal", value: 5000, min: 0, max: 0, label: "Baru", until: null },
  ]);
  expect((await payload()).vouchers.map((v) => v.code)).toEqual(["HARIINI", "BARU"]);
});

test("varian, gambar, kategori, rutinitas, dan ulasan ikut", async () => {
  const id = await product({ slug: "serum" });
  await db.query("insert into product_variants (product_id, name, price, shopee_variation_id, position) values ($1, '20ml', 90000, '7', 0)", [id]);
  await db.query("insert into product_images (product_id, path, position) values ($1, 'products/1/a.jpg', 0), ($1, null, 1)", [id]);
  const [r] = await db.query<{ id: number }>("insert into routines (slug, name, concerns) values ('kusam', 'Kusam', '{kusam}') returning id");
  await db.query("insert into routine_steps (routine_id, product_id, step) values ($1, $2, 'Serum')", [r.id, id]);
  await db.query("insert into reviews (product_id, name, rating, text, photos) values ($1, 'R***a', 5, 'Bagus', '{reviews/x.jpg}')", [id]);
  const d = await payload();
  expect(d.products[0].variants).toEqual([{ name: "20ml", price: 90000, original: 0, rgc_id: "shp-7" }]);
  expect(d.products[0].images).toEqual(["https://cdn.test/products/1/a.jpg"]);
  expect(d.routines[0].steps).toEqual([{ time: "pagi", step: "Serum", product: "serum", core: false }]);
  expect(d.reviews[0]).toMatchObject({ name: "R***a", rating: 5, product: "serum", photos: ["https://cdn.test/reviews/x.jpg"] });
});

test("blok live sama dengan RGT_Front::data", async () => {
  expect((await payload()).live).toEqual({ source: "video", offline: "hide", chat: false, web: true, feed: "", chat_api: "https://reglow.test/api/live/chat", viewer: "https://reglow.test/api/live/viewer", pinned: "", endpoint: "https://reglow.test/api/live/status" });
  await putSetting(db, "live_source", "youtube");
  await putSetting(db, "yt_channel", "@reglowofficialindonesia");
  await putSetting(db, "live_chat", "youtube");
  expect((await payload()).live.source).toBe("video"); // tanpa kunci YouTube
  const p = await buildStorePayload(db, { ...opts, baseUrl: "", youtubeKey: true });
  expect([p.live.source, p.live.chat, p.live.web]).toEqual(["youtube", true, false]);
  const id = await product({ slug: "serum", live: true });
  await putSetting(db, "live_pinned", id);
  expect((await payload()).live.pinned).toBe("serum");
});

test("ulasan per produk: maks 10, yang berfoto/berteks didahulukan, produk lain tetap kebagian", async () => {
  const a = await product({ slug: "a" });
  const b = await product({ slug: "b" });
  for (let i = 0; i < 15; i++) {
    await db.query("insert into reviews (product_id, name, rating, text, reviewed_at) values ($1, 'X', 5, $2, $3)", [a, i < 3 ? null : `t${i}`, new Date(Date.UTC(2026, 11, 10, 0, i))]);
  }
  await db.query("insert into reviews (product_id, name, rating, text, photos, reviewed_at) values ($1, 'F', 5, null, '{r/f.jpg}', '2026-01-01')", [a]);
  await db.query("insert into reviews (product_id, name, rating, text, reviewed_at) values ($1, 'B', 4, 'lama', '2025-01-01')", [b]);
  const d = await payload();
  const ofA = d.reviews.filter((r) => r.product === "a");
  expect(ofA.length).toBe(10);
  expect(ofA.some((r) => r.name === "F")).toBe(true);
  expect(ofA.every((r) => r.name === "F" || r.text !== "")).toBe(true);
  expect(d.reviews.filter((r) => r.product === "b").map((r) => r.text)).toEqual(["lama"]);
});

test("harga tampilan: default DISKON25, bisa diganti atau dimatikan, voucher ongkir/kedaluwarsa diabaikan", async () => {
  expect((await payload()).price_voucher).toMatchObject({ code: "DISKON25", type: "nominal", value: 25000 });
  await putSetting(db, "price_voucher", "DISKON10");
  expect((await payload()).price_voucher?.code).toBe("DISKON10");
  // "AUTO": toko memilih voucher terbaik yang syaratnya terpenuhi; payload cukup menandai bahwa fitur aktif.
  await putSetting(db, "price_voucher", "AUTO");
  expect((await payload()).price_voucher).toMatchObject({ code: "AUTO" });
  await putSetting(db, "price_voucher", "");
  expect((await payload()).price_voucher).toBeNull();
  await putSetting(db, "vouchers", [{ code: "COD", type: "ongkir_cod", value: 10000, min: 0, max: 0, label: "", until: null }]);
  await putSetting(db, "price_voucher", "AUTO");
  expect((await payload()).price_voucher).toBeNull(); // tidak ada voucher potongan harga
  await putSetting(db, "price_voucher", "COD");
  expect((await payload()).price_voucher).toBeNull();
});
