import { beforeEach, expect, test } from "vitest";
import type { Db } from "@/lib/db/sql";
import { isAdminEmail } from "@/lib/admin/auth";
import { saveProduct, getProductForEdit, deleteProducts } from "@/lib/admin/products";
import { saveSettings } from "@/lib/admin/settings";
import { saveCategory } from "@/lib/admin/categories";
import { saveRoutine } from "@/lib/admin/routines";
import { saveReview } from "@/lib/admin/reviews";
import { previewImport, runImport } from "@/lib/admin/import";
import { getSetting } from "@/lib/settings";
import { createTestDb } from "../db/harness";
import { shopeeFiles } from "../catalog/fixtures";

let db: Db;
beforeEach(async () => ({ db } = await createTestDb()));

test("isAdminEmail memakai daftar ADMIN_EMAILS, tanpa beda huruf besar", () => {
  expect(isAdminEmail("Rene@Example.com", "rene@example.com, lain@x.id")).toBe(true);
  expect(isAdminEmail("orang@luar.com", "rene@example.com")).toBe(false);
  expect(isAdminEmail("rene@example.com", "")).toBe(false);
  expect(isAdminEmail(null, "rene@example.com")).toBe(false);
});

test("simpan produk baru dengan dua varian dan kategori, lalu ubah", async () => {
  await db.query("insert into categories (slug, name) values ('sunscreen', 'Sunscreen')");
  const [c] = await db.query<{ id: number }>("select id from categories");
  const id = await saveProduct(db, {
    name: "Sunscreen Uji", slug: "sunscreen-uji", status: "publish", price: 89000, price_original: 0, stock: null,
    categories: [Number(c.id)], badges: ["Baru"], rating: 0, sold: 0,
    variants: [{ name: "30ml", price: 89000 }, { name: "50ml", price: 129000 }],
    images: ["products/uploads/a.jpg"],
  });
  let p = await getProductForEdit(db, id);
  expect(p!.variants.map((v) => v.name)).toEqual(["30ml", "50ml"]);
  expect(p!.categories).toEqual([Number(c.id)]);
  expect(p!.images).toEqual(["products/uploads/a.jpg"]);

  await saveProduct(db, { ...p!, id, rating: 4.8, sold: 1500, stock: 0, variants: [{ id: p!.variants[1].id, name: "50ml", price: 120000 }], images: [] });
  p = await getProductForEdit(db, id);
  expect([Number(p!.rating), p!.sold, p!.stock]).toEqual([4.8, 1500, 0]);
  expect(p!.variants.map((v) => [v.name, v.price])).toEqual([["50ml", 120000]]);
  expect(p!.images).toEqual([]);
});

test("validasi produk: slug unik dan harga wajib", async () => {
  await saveProduct(db, { name: "A", slug: "a", status: "publish", price: 1000 });
  await expect(saveProduct(db, { name: "B", slug: "a", status: "publish", price: 1000 })).rejects.toThrow(/Slug sudah dipakai/);
  await expect(saveProduct(db, { name: "C", slug: "c", status: "publish", price: -1 })).rejects.toThrow();
});

test("hapus produk", async () => {
  const id = await saveProduct(db, { name: "A", slug: "a", status: "publish", price: 1000 });
  await deleteProducts(db, [id]);
  expect(await getProductForEdit(db, id)).toBeNull();
});

test("pengaturan: voucher disimpan terstruktur dengan kode huruf besar", async () => {
  await saveSettings(db, { badge_all: "Official", vouchers: [{ code: "hemat 5", type: "nominal", value: 5000, min: 50000, max: 0, label: "Hemat", until: null }] });
  expect(await getSetting(db, "badge_all")).toBe("Official");
  expect(await getSetting(db, "vouchers")).toEqual([{ code: "HEMAT5", type: "nominal", value: 5000, min: 50000, max: 0, label: "Hemat", until: null }]);
});

test("pengaturan: voucher khusus kode tersimpan", async () => {
  await saveSettings(db, { vouchers: [{ code: "vip", type: "nominal", value: 20000, min: 150000, max: 0, label: "", until: null, secret: true }] });
  expect(await getSetting(db, "vouchers")).toEqual([{ code: "VIP", type: "nominal", value: 20000, min: 150000, max: 0, label: "", until: null, secret: true }]);
});

test("kategori: banner dan tampil di beranda tersimpan", async () => {
  const id = await saveCategory(db, { name: "KGS", slug: "kgs", position: 1, image: null, banner: "categories/kgs.png", home: true });
  expect(await db.query("select banner, home from categories where id = $1", [id])).toEqual([{ banner: "categories/kgs.png", home: true }]);
  await saveCategory(db, { id, name: "KGS", slug: "kgs", position: 1, image: null, banner: null, home: false });
  expect(await db.query("select banner, home from categories where id = $1", [id])).toEqual([{ banner: null, home: false }]);
});

test("pengaturan: kunci tak dikenal ditolak", async () => {
  await expect(saveSettings(db, { yt_api_key: "rahasia" } as never)).rejects.toThrow();
});

test("kategori, rutinitas, dan ulasan tersimpan", async () => {
  const pid = await saveProduct(db, { name: "Serum", slug: "serum", status: "publish", price: 1000 });
  await saveCategory(db, { name: "Body Care", slug: "body-care", position: 3, image: null });
  const rid = await saveRoutine(db, { name: "Kulit Kusam", slug: "kulit-kusam", concerns: ["kusam"], types: ["normal"], steps: [{ product_id: pid, time: "pagi", step: "Cuci muka", core: true }] });
  await saveReview(db, { product_id: pid, name: "R***a", rating: 5, text: "Mantap", source: "Shopee", photos: [] });
  expect((await db.query("select * from categories where slug = 'body-care'")).length).toBe(1);
  expect((await db.query<{ step: string }>("select step from routine_steps where routine_id = $1", [rid]))[0].step).toBe("Cuci muka");
  const { listRoutinesWithSteps } = await import("@/lib/admin/routines");
  expect((await listRoutinesWithSteps(db)).find((r) => r.id === rid)?.step_list).toHaveLength(1);
  expect((await db.query<{ text: string }>("select text from reviews"))[0].text).toBe("Mantap");
});

test("impor dari admin: pratinjau lalu impor 129 produk", async () => {
  expect(previewImport(shopeeFiles())).toBe("129 produk, 172 varian, 10 kategori siap diimpor.");
  const r = await runImport(db, shopeeFiles());
  expect(r.created).toBe(129);
});

test("pengaturan default (membership_enabled kosong) bisa disimpan ulang apa adanya", async () => {
  const { getSettings } = await import("@/lib/settings");
  const s = await getSettings(db);
  const keys = ["store_name", "store_logo", "store_cover", "store_rating", "store_followers", "store_videos", "store_stats", "chat_url", "live_url", "live_video", "live_offline", "weight_default", "badge_all", "accent", "banners", "vouchers", "trust_badges", "membership_enabled", "membership_title", "membership_text", "membership_url"];
  await saveSettings(db, Object.fromEntries(keys.map((k) => [k, (s as Record<string, unknown>)[k]])) as never);
  expect(await getSetting(db, "membership_enabled")).toBe(false);
});

test("berat varian tersimpan dan terbaca kembali", async () => {
  const id = await saveProduct(db, {
    name: "Lotion Uji", slug: "lotion-uji", status: "publish", price: 50000, price_original: 0, stock: null,
    categories: [], badges: [], rating: 0, sold: 0,
    variants: [{ name: "50ml", price: null, weight: 80 }, { name: "180ml", price: null, weight: "" }], images: [],
  });
  let p = await getProductForEdit(db, id);
  expect(p!.variants.map((v) => v.weight)).toEqual([80, null]);
  await saveProduct(db, { ...p!, id, variants: [{ ...p!.variants[0], weight: 90 }, { ...p!.variants[1], weight: 200 }] });
  p = await getProductForEdit(db, id);
  expect(p!.variants.map((v) => v.weight)).toEqual([90, 200]);
});

test("SKU produk tersimpan dan terbaca kembali", async () => {
  const id = await saveProduct(db, {
    name: "Serum SKU", slug: "serum-sku", status: "publish", price: 50000, price_original: 0, stock: null,
    categories: [], badges: [], rating: 0, sold: 0, sku: " RG-PG-20 ", variants: [], images: [],
  });
  const p = await getProductForEdit(db, id);
  expect(p!.sku).toBe("RG-PG-20");
});
