import { beforeEach, expect, test } from "vitest";
import type { Db } from "@/lib/db/sql";
import { putSetting } from "@/lib/settings";
import { checkoutProducts } from "@/lib/checkout/catalog";
import { createTestDb } from "../db/harness";

let db: Db;
const now = new Date("2026-12-16T10:00:00+07:00");
const media = (p: string) => `https://cdn.test/${p}`;
let n = 0;
async function product(over: Record<string, unknown> = {}) {
  const row = { slug: `p-${++n}`, name: `Produk ${n}`, price: 50000, price_original: 80000, stock: 5, status: "publish", ...over };
  const keys = Object.keys(row);
  const [r] = await db.query<{ id: number }>(`insert into products (${keys.join(",")}) values (${keys.map((_, i) => `$${i + 1}`).join(",")}) returning id`, Object.values(row));
  return Number(r.id);
}
async function variant(productId: number, over: Record<string, unknown>) {
  const row = { product_id: productId, name: "V", ...over };
  const keys = Object.keys(row);
  await db.query(`insert into product_variants (${keys.join(",")}) values (${keys.map((_, i) => `$${i + 1}`).join(",")})`, Object.values(row));
}

beforeEach(async () => { ({ db } = await createTestDb()); });

test("produk publish dengan rgc_id, gambar pertama, harga coret", async () => {
  const id = await product({ name: "Serum", rgc_id: "rgl-serum", weight: 150 });
  await db.query("insert into product_images (product_id, path, position) values ($1,'b.jpg',1),($1,'a.jpg',0),($1,null,2)", [id]);
  const p = await checkoutProducts(db, now, media);
  expect(p["rgl-serum"]).toEqual({ id: "rgl-serum", name: "Serum", price: 50000, weight: 150, length: 0, width: 0, height: 0, image: "https://cdn.test/a.jpg", compare_price: 80000, catalog: true, stock: 5 });
});

test("stok 0 dan draft tidak bisa dipesan", async () => {
  await product({ rgc_id: "habis", stock: 0 });
  await product({ rgc_id: "draft", status: "draft" });
  expect(Object.keys(await checkoutProducts(db, now, media))).toEqual([]);
});

test("varian: harga varian, flash sale berlaku untuk semua varian", async () => {
  const a = await product({ name: "Toner" });
  await variant(a, { name: "100ml", price: 60000, shopee_variation_id: "11", position: 0 });
  await variant(a, { name: "50ml", price: null, shopee_variation_id: "12", position: 1 });
  const b = await product({ name: "Krim", flash_price: 30000, flash_end: "2026-12-17T00:00:00+07:00" });
  await variant(b, { name: "Kecil", price: 45000, shopee_variation_id: "21" });
  const c = await product({ name: "Sabun", flash_price: 10000, flash_end: "2026-12-01T00:00:00+07:00" });
  await variant(c, { name: "Satu", shopee_variation_id: "31" });
  const p = await checkoutProducts(db, now, media);
  expect(p["shp-11"]).toMatchObject({ name: "Toner - 100ml", price: 60000 });
  expect(p["shp-12"]).toMatchObject({ name: "Toner - 50ml", price: 50000 });
  expect(p["shp-21"].price).toBe(30000);
  expect(p["shp-31"].price).toBe(50000);
});

test("berat cadangan: weight_default x jumlah produk di SKU", async () => {
  await putSetting(db, "weight_default", "200");
  const a = await product({ name: "Paket" });
  await variant(a, { name: "Bundel", sku: "KGS-SR KGS-TN", shopee_variation_id: "41", position: 0 });
  await variant(a, { name: "Dua", sku: "KGS-SR 2", shopee_variation_id: "42", position: 1 });
  await variant(a, { name: "Satu", sku: "KGS-SR", shopee_variation_id: "43", position: 2 });
  const p = await checkoutProducts(db, now, media);
  expect([p["shp-41"].weight, p["shp-42"].weight, p["shp-43"].weight]).toEqual([400, 400, 200]);
});

test("berat varian menang atas berat produk; varian tanpa berat pakai berat produk", async () => {
  const a = await product({ name: "Lotion", weight: 300 });
  await variant(a, { name: "50ml", weight: 80, shopee_variation_id: "51", position: 0 });
  await variant(a, { name: "180ml", weight: 200, shopee_variation_id: "52", position: 1 });
  await variant(a, { name: "Lain", shopee_variation_id: "53", position: 2 });
  const p = await checkoutProducts(db, now, media);
  expect([p["shp-51"].weight, p["shp-52"].weight, p["shp-53"].weight]).toEqual([80, 200, 300]);
});

test("SKU ikut: produk tanpa varian pakai SKU produk, varian pakai SKU varian", async () => {
  await product({ name: "Serum", rgc_id: "rgl-s", sku: "RG-PG-20" });
  const b = await product({ name: "Lotion", sku: "RG-SB" });
  await variant(b, { name: "50ml", sku: "RG-SB-50", shopee_variation_id: "61" });
  await variant(b, { name: "Lain", shopee_variation_id: "62" });
  const p = await checkoutProducts(db, now, media);
  expect([p["rgl-s"].sku, p["shp-61"].sku, p["shp-62"].sku]).toEqual(["RG-PG-20", "RG-SB-50", "RG-SB"]);
});
