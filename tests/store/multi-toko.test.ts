import { CHECKOUT_DEFAULTS, getCheckoutSettings, saveCheckoutSettings } from "@/lib/checkout/config";
import { beforeEach, expect, test } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { buildStorePayload } from "@/lib/store/payload";
import { checkoutProducts } from "@/lib/checkout/catalog";
import { newOrderCode } from "@/lib/checkout/orders";
import { getSetting, getSettings, putSetting, settingKey } from "@/lib/settings";
import { saveSettings } from "@/lib/admin/settings";
import { listPixels, savePixel } from "@/lib/meta/pixels";
import { importCatalog } from "@/lib/catalog/importer";
import { buildCatalog } from "@/lib/catalog/builder";
import { ensureMultiStore } from "@/lib/store/schema";
import { STORES, currentStore, storeById } from "@/lib/store/site";
import { shopeeFiles } from "../catalog/fixtures";

let db: Db;
const now = new Date("2026-12-17T10:00:00+07:00");
const media = (p: string) => `https://cdn.test/${p}`;
const cck = STORES.ceritacantikku;
let n = 0;
async function product(over: Record<string, unknown> = {}) {
  const row = { slug: `p-${++n}`, name: `Produk ${n}`, price: 50000, stock: 5, status: "publish", ...over };
  const keys = Object.keys(row);
  const [r] = await db.query<{ id: number }>(`insert into products (${keys.join(",")}) values (${keys.map((_, i) => `$${i + 1}`).join(",")}) returning id`, Object.values(row));
  return Number(r.id);
}

beforeEach(async () => { ({ db } = await createTestDb()); });

test("STORE_ID memilih toko; kosong atau tidak dikenal = reglowindonesia.com", () => {
  expect(storeById("ceritacantikku").brands).toEqual(["reglow", "amura"]);
  expect(storeById("").id).toBe("reglow");
  expect(storeById("salah").id).toBe("reglow");
  const old = process.env.STORE_ID;
  process.env.STORE_ID = "ceritacantikku";
  expect(currentStore().orderPrefix).toBe("CCK");
  process.env.STORE_ID = old;
});

test("toko hanya menampilkan brand yang dijualnya", async () => {
  await product({ name: "Serum Reglow" });
  await product({ name: "Sabun Amura", brand: "amura" });
  await product({ name: "Serum Reglow", store_id: "ceritacantikku" });
  await product({ name: "Sabun Amura", brand: "amura", store_id: "ceritacantikku" });
  const opts = { baseUrl: "", mediaUrl: media, now };
  expect((await buildStorePayload(db, opts)).products.map((p) => p.name)).toEqual(["Serum Reglow"]);
  expect((await buildStorePayload(db, { ...opts, site: cck })).products.map((p) => p.name)).toEqual(["Serum Reglow", "Sabun Amura"]);
});

test("ulasan dan rutinitas brand lain tidak tampil", async () => {
  const r = await product({ name: "Serum Reglow" });
  const a = await product({ name: "Sabun Amura", brand: "amura" });
  await db.query("insert into reviews (product_id, name, text) values ($1, 'Rina', 'bagus'), ($2, 'Sari', 'wangi')", [r, a]);
  const [ra] = await db.query<{ id: number }>("insert into routines (slug, name) values ('amura', 'Rutin Amura') returning id");
  const [rr] = await db.query<{ id: number }>("insert into routines (slug, name) values ('reglow', 'Rutin Reglow') returning id");
  await db.query("insert into routine_steps (routine_id, product_id, step) values ($1, $2, 'Cuci muka'), ($3, $4, 'Serum')", [ra.id, a, rr.id, r]);
  // Katalog bydokshin: salinan sendiri.
  const cr = await product({ name: "Serum Reglow", store_id: "ceritacantikku" });
  const ca = await product({ name: "Sabun Amura", brand: "amura", store_id: "ceritacantikku" });
  const [cra] = await db.query<{ id: number }>("insert into routines (slug, name, store_id) values ('amura', 'Rutin Amura', 'ceritacantikku') returning id");
  const [crr] = await db.query<{ id: number }>("insert into routines (slug, name, store_id) values ('reglow', 'Rutin Reglow', 'ceritacantikku') returning id");
  await db.query("insert into routine_steps (routine_id, product_id, step) values ($1, $2, 'Cuci muka'), ($3, $4, 'Serum')", [cra.id, ca, crr.id, cr]);
  const p = await buildStorePayload(db, { baseUrl: "", mediaUrl: media, now });
  expect(p.reviews.map((x) => x.name)).toEqual(["Rina"]);
  expect(p.routines.map((x) => x.slug)).toEqual(["reglow"]);
  const c = await buildStorePayload(db, { baseUrl: "", mediaUrl: media, now, site: cck });
  expect(c.routines.map((x) => x.slug).sort()).toEqual(["amura", "reglow"]);
});

test("checkout menolak produk brand yang tidak dijual toko", async () => {
  await product({ rgc_id: "serum" });
  await product({ rgc_id: "sabun", brand: "amura" });
  expect(Object.keys(await checkoutProducts(db, now, media))).toEqual(["serum"]);
  expect(Object.keys(await checkoutProducts(db, now, media, cck.brands)).sort()).toEqual(["sabun", "serum"]);
});

test("kode order memakai awalan toko", () => {
  expect(newOrderCode(now, () => "ABC123")).toBe("RGI-261217-ABC123");
  expect(newOrderCode(now, () => "ABC123", cck.orderPrefix)).toBe("CCK-261217-ABC123");
});

test("semua pengaturan per toko, termasuk voucher dan checkout", async () => {
  await putSetting(db, "store_name", "Reglow Indonesia");
  await putSetting(db, "store_logo", "logo-reglow.png");
  await putSetting(db, "vouchers", [{ code: "REGLOW", type: "nominal", value: 1000, min: 0, max: 0, label: "", until: null }]);
  await saveSettings(db, { store_name: "Cerita Cantikku", vouchers: [{ code: "HEMAT", type: "nominal", value: 5000, min: 0, max: 0, label: "", until: null }] }, cck);
  expect(settingKey("store_name", cck)).toBe("store_name@ceritacantikku");
  expect(settingKey("vouchers", cck)).toBe("vouchers@ceritacantikku");
  expect(settingKey("vouchers")).toBe("vouchers");

  const r = await getSettings(db);
  const c = await getSettings(db, cck);
  expect(r.store_name).toBe("Reglow Indonesia");
  expect(c.store_name).toBe("Cerita Cantikku");
  expect(c.store_logo).toBe(""); // belum diisi: default, bukan logo Reglow
  expect((c.vouchers as unknown as { code: string }[]).map((v) => v.code)).toEqual(["HEMAT"]);
  expect((r.vouchers as unknown as { code: string }[]).map((v) => v.code)).toEqual(["REGLOW"]);
  expect(await getSetting(db, "store_name", cck)).toBe("Cerita Cantikku");
  expect(Object.keys(r).some((k) => k.includes("@"))).toBe(false);

  await saveCheckoutSettings(db, { other_fee: 4000 });
  await saveCheckoutSettings(db, { other_fee: 2500 }, cck);
  expect((await getCheckoutSettings(db)).other_fee).toBe(4000);
  expect((await getCheckoutSettings(db, cck)).other_fee).toBe(2500);
  expect((await getCheckoutSettings(db, { id: "mybeautyspace" })).other_fee).toBe(CHECKOUT_DEFAULTS.other_fee);
});

test("Pixel per toko; kunci tidak boleh dipakai dua toko", async () => {
  await savePixel(db, { key: "utama", pixel_id: "111111", token: "", test_code: "" });
  await savePixel(db, { key: "cck", pixel_id: "222222", token: "", test_code: "" }, cck);
  expect((await listPixels(db)).map((p) => p.key)).toEqual(["utama"]);
  expect((await listPixels(db, cck)).map((p) => p.key)).toEqual(["cck"]);
  await expect(savePixel(db, { key: "utama", pixel_id: "333333", token: "", test_code: "" }, cck)).rejects.toThrow(/toko lain/);
});

test("impor Amura tidak men-draft produk Reglow", async () => {
  await product({ name: "Lama Reglow", shopee_id: "999001" });
  await product({ name: "Lama Amura", shopee_id: "999002", brand: "amura" });
  const r = await importCatalog(db, buildCatalog(shopeeFiles()), "amura");
  expect(r.drafted).toBe(1);
  const rows = await db.query<{ name: string; status: string; brand: string }>("select name, status, brand from products where shopee_id in ('999001', '999002') order by name");
  expect(rows).toEqual([{ name: "Lama Amura", status: "draft", brand: "amura" }, { name: "Lama Reglow", status: "publish", brand: "reglow" }]);
  const [{ c }] = await db.query<{ c: number }>("select count(*)::int c from products where brand = 'amura' and status = 'publish'");
  expect(c).toBeGreaterThan(0);
});

test("ensureMultiStore menambah kolom yang belum ada dan aman diulang", async () => {
  await db.query("alter table products drop column brand");
  await db.query("alter table orders drop column store_id");
  await ensureMultiStore(db);
  await ensureMultiStore(db);
  const cols = await db.query<{ c: string }>(
    "select table_name || '.' || column_name c from information_schema.columns where (table_name, column_name) in (('products','brand'),('orders','store_id'))",
  );
  expect(cols.map((r) => r.c).sort()).toEqual(["orders.store_id", "products.brand"]);
});

test("live per brand: hanya brand toko ini yang punya link, video lewat media", async () => {
  await saveSettings(db, { live_brands: { amura: { url: "https://shp.ee/amura", video: "live/amura.mp4" }, reglow: { url: "", video: "x.mp4" } } }, cck);
  const c = await buildStorePayload(db, { baseUrl: "", mediaUrl: media, now, site: cck });
  expect(c.store.live_brands).toEqual({ amura: { url: "https://shp.ee/amura", video: "https://cdn.test/live/amura.mp4" } });
  // Pengaturan per toko: reglowindonesia.com tidak ikut mendapat Live Amura.
  const r = await buildStorePayload(db, { baseUrl: "", mediaUrl: media, now });
  expect(r.store.live_brands).toEqual({});
});

test("produk di payload membawa brand-nya", async () => {
  await product({ name: "Serum Reglow", store_id: "ceritacantikku" });
  await product({ name: "Sabun Amura", brand: "amura", store_id: "ceritacantikku" });
  const c = await buildStorePayload(db, { baseUrl: "", mediaUrl: media, now, site: cck });
  expect(c.products.map((p) => p.brand)).toEqual(["reglow", "amura"]);
});

test("live_brands menolak brand yang tidak dikenal", async () => {
  await expect(saveSettings(db, { live_brands: { tidakada: { url: "x", video: "" } } as never }, cck)).rejects.toThrow();
});

test("mybeautyspace: tiga brand, awalan order sendiri, data scan wajah hanya di toko ini", async () => {
  const mbs = STORES.mybeautyspace;
  for (const store of ["mybeautyspace", "ceritacantikku"]) {
    await product({ name: "Sunscreen Reglow", shopee_id: "27253773838", store_id: store });
    await product({ name: "Sabun Amura", brand: "amura", store_id: store });
    await product({ name: "Losion Purela", brand: "purela", store_id: store });
  }
  const m = await buildStorePayload(db, { baseUrl: "", mediaUrl: media, now, site: mbs });
  expect(m.products.map((p) => p.brand)).toEqual(["reglow", "amura", "purela"]); // urut ID
  expect(m.brands).toEqual([{ id: "reglow", name: "Reglow" }, { id: "amura", name: "Amura" }, { id: "purela", name: "Purela" }]);
  expect(m.products[0]).toMatchObject({ scan: { step: "sunscreen" } });
  // Toko lain tidak berubah: tanpa data scan dan tanpa produk Purela.
  const c = await buildStorePayload(db, { baseUrl: "", mediaUrl: media, now, site: cck });
  expect(c.products.map((p) => p.brand)).toEqual(["reglow", "amura"]);
  expect(c.products[0]).not.toHaveProperty("scan");
  expect(newOrderCode(now, () => "ABC123", mbs.orderPrefix)).toBe("MBS-261217-ABC123");
});

test("awalan order tiap toko berbeda", () => {
  const prefixes = Object.values(STORES).map((s) => s.orderPrefix);
  expect(new Set(prefixes).size).toBe(prefixes.length);
});

test("katalog per toko: checkout, admin, dan impor Shopee tidak saling menyentuh", async () => {
  const { listProducts, saveProduct, getProductForEdit, deleteProducts } = await import("@/lib/admin/products");
  // Produk yang sama (rgc_id, slug, shopee_id sama) boleh ada di dua toko.
  const rg = await product({ name: "Serum", slug: "serum", rgc_id: "serum", shopee_id: "777" });
  const cc = await product({ name: "Serum", slug: "serum", rgc_id: "serum", shopee_id: "777", store_id: "ceritacantikku" });
  await saveProduct(db, { id: cc, name: "Serum Murah", slug: "serum", status: "publish", price: 40000, rgc_id: "serum" }, "ceritacantikku");
  expect((await checkoutProducts(db, now, media))["serum"].price).toBe(50000);
  expect((await checkoutProducts(db, now, media, cck.brands, cck.id))["serum"].price).toBe(40000);
  expect((await listProducts(db)).map((p) => p.id)).toEqual([rg]);
  expect((await listProducts(db, { store: "ceritacantikku" })).map((p) => p.id)).toEqual([cc]);
  expect(await getProductForEdit(db, cc)).toBeNull(); // dari toko reglow
  await expect(saveProduct(db, { id: cc, name: "x", slug: "x", status: "publish", price: 1 })).rejects.toThrow(/toko ini/);
  await deleteProducts(db, [cc]);
  expect((await listProducts(db, { store: "ceritacantikku" })).length).toBe(1);

  // Impor Shopee ke bydokshin tidak men-draft atau mengubah produk reglowindonesia.com.
  await importCatalog(db, buildCatalog(shopeeFiles()), "reglow", "ceritacantikku");
  const [r] = await db.query<{ status: string; name: string }>("select status, name from products where id = $1", [rg]);
  expect(r).toEqual({ status: "publish", name: "Serum" });
  const [{ n }] = await db.query<{ n: number }>("select count(*)::int n from products where store_id = 'ceritacantikku' and status = 'publish'");
  expect(n).toBeGreaterThan(0);
});
