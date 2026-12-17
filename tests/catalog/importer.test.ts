import { beforeEach, expect, test } from "vitest";
import type { Db } from "@/lib/db/sql";
import { buildCatalog, type BuiltProduct } from "@/lib/catalog/builder";
import { importCatalog, hasNamedVariants } from "@/lib/catalog/importer";
import { downloadPendingImages } from "@/lib/catalog/images";
import { createTestDb } from "../db/harness";
import { shopeeFiles } from "./fixtures";

let db: Db;
let built: BuiltProduct[];
beforeEach(async () => {
  ({ db } = await createTestDb());
  built = structuredClone(buildCatalogOnce());
});
let cache: BuiltProduct[] | null = null;
const buildCatalogOnce = () => (cache ??= buildCatalog(shopeeFiles()));
const count = async (sql: string, params: unknown[] = []) => Number((await db.query<{ n: string }>(`select count(*) n from ${sql}`, params))[0].n);

test("impor dua kali tidak menggandakan", async () => {
  const first = await importCatalog(db, built);
  const r = await importCatalog(db, built);
  expect(first.created).toBe(129);
  expect(await count("products")).toBe(129);
  expect([r.created, r.updated]).toEqual([0, 129]);
  expect(await count("product_variants")).toBe(built.filter(hasNamedVariants).reduce((n, p) => n + p.variants.length, 0));
  expect(await count("categories")).toBeLessThanOrEqual(10);
});

test("foto diantrikan sekali per URL", async () => {
  await importCatalog(db, built);
  await importCatalog(db, built);
  const urls = built.reduce((n, p) => n + p.images.length, 0);
  expect(await count("product_images")).toBe(urls);
  expect(await count("product_images where path is null")).toBe(urls);
});

test("produk yang hilang jadi draft, field manual dipertahankan", async () => {
  await db.query("insert into products (shopee_id, slug, name, status) values ('999', 'lama', 'Lama', 'publish')");
  const first = await importCatalog(db, built);
  await db.query("update products set sold = 500, rating = 4.8, bpom = 'NA11111111111', live = true, badges = '{PROMO}' where shopee_id = $1", [built[0].shopee_id]);
  built[0].bpom = "";
  const r = await importCatalog(db, built);
  const [p] = await db.query<{ sold: number; rating: string; bpom: string; live: boolean; badges: string[] }>("select * from products where shopee_id = $1", [built[0].shopee_id]);
  const [old] = await db.query<{ status: string }>("select status from products where shopee_id = '999'");
  expect(old.status).toBe("draft");
  expect([first.drafted, r.drafted]).toEqual([1, 0]);
  expect([p.sold, Number(p.rating), p.bpom, p.live]).toEqual([500, 4.8, "NA11111111111", true]);
  expect(p.badges).toContain("PROMO");
});

test("varian dihapus jika sudah tidak ada di Shopee", async () => {
  const i = built.findIndex((p) => p.variants.length > 1);
  await importCatalog(db, [built[i]]);
  built[i].variants.pop();
  await importCatalog(db, [built[i]]);
  expect(await count("product_variants")).toBe(built[i].variants.length);
});

test("produk satu varian tanpa nama memakai rgc_id produk", async () => {
  const i = built.findIndex((p) => p.variants.length === 1 && p.variants[0].name === "");
  expect(i).toBeGreaterThanOrEqual(0);
  await importCatalog(db, [built[i]]);
  const [p] = await db.query<{ rgc_id: string }>("select rgc_id from products");
  expect(await count("product_variants")).toBe(0);
  expect(p.rgc_id).toBe(`shp-${built[i].variants[0].shopee_variation_id}`);
});

test("nama dengan karakter khusus tetap punya slug unik", async () => {
  const a = { ...built[0], shopee_id: "1", name: "Serum & Toner" };
  const b = { ...built[0], shopee_id: "2", name: "Serum & Toner", variants: [] };
  await importCatalog(db, [a, b]);
  const slugs = (await db.query<{ slug: string }>("select slug from products order by id")).map((r) => r.slug);
  expect(slugs).toEqual(["serum-toner", "serum-toner-2"]);
});

test("foto 404 dilewati dan tidak dicoba lebih dari 2x", async () => {
  await importCatalog(db, [built[0]]);
  const n = built[0].images.length;
  const uploads: string[] = [];
  const fail = async () => new Response("", { status: 404 });
  const r1 = await downloadPendingImages(db, { upload: async (p) => void uploads.push(p), fetchFn: fail, limit: 50 });
  const r2 = await downloadPendingImages(db, { upload: async (p) => void uploads.push(p), fetchFn: fail, limit: 50 });
  const r3 = await downloadPendingImages(db, { upload: async (p) => void uploads.push(p), fetchFn: fail, limit: 50 });
  expect([r1.failed, r2.failed, r3.failed]).toEqual([n, n, 0]);
  expect(r3.remaining).toBe(0);
  expect(uploads).toEqual([]);
  expect(await count("products")).toBe(1);
});

test("foto berhasil diunggah per batch", async () => {
  await importCatalog(db, [built[0]]);
  const n = built[0].images.length;
  const uploads: string[] = [];
  const ok = async () => new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { "content-type": "image/jpeg" } });
  const r = await downloadPendingImages(db, { upload: async (p) => void uploads.push(p), fetchFn: ok, limit: 2 });
  expect(r).toEqual({ done: Math.min(2, n), failed: 0, remaining: Math.max(0, n - 2) });
  expect(uploads[0]).toMatch(/^products\/\d+\/[0-9a-f]{32}\.jpg$/);
  expect(await count("product_images where path is not null")).toBe(Math.min(2, n));
});

test("SKU induk Shopee disimpan rapi; SKU yang diubah admin dipertahankan", async () => {
  await importCatalog(db, built);
  const sku = async (shopee: string) => (await db.query<{ sku: string | null }>("select sku from products where shopee_id = $1", [shopee]))[0].sku;
  expect(await sku("28204869976")).toBe("RG-IW-20 RG-PG-20 RG-UGSM RG-PCH"); // RGNC 1 RGSR 1 RGSM 1 RGPCH 1
  expect(await sku("22711607802")).toBe("RG-SPC-90");
  await db.query("update products set sku = 'MANUAL' where shopee_id = '22711607802'");
  await importCatalog(db, built);
  expect(await sku("22711607802")).toBe("MANUAL");
});

test("impor ulang tidak mengubah urutan produk yang sudah diatur", async () => {
  await importCatalog(db, built);
  await db.query("update products set sort_order = 7 where shopee_id = $1", [built[0].shopee_id]);
  await importCatalog(db, built);
  const [p] = await db.query<{ sort_order: number }>("select sort_order from products where shopee_id = $1", [built[0].shopee_id]);
  expect(Number(p.sort_order)).toBe(7);
});
