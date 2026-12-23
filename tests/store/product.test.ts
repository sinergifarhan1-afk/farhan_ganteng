import { expect, test } from "vitest";
import { toStoreProduct, type ProductWithRelations } from "@/lib/store/product";

const now = new Date("2026-12-15T10:00:00Z");
const media = (p: string) => `https://cdn.test/${p}`;

function product(over: Partial<ProductWithRelations> = {}): ProductWithRelations {
  return {
    id: 1, shopee_id: null, slug: "produk-a", name: "Produk A", excerpt: null, description: null,
    price: 99000, price_original: 0, flash_price: 0, flash_end: null, rgc_id: null, bpom: null,
    sold: 0, rating: 0, stock: 5, weight: null, badges: [], favorite: false, live: false,
    live_order: 0, sort_order: 0, status: "publish", created_at: now.toISOString(),
    variants: [], images: [], categories: [], ...over,
  };
}
const store = (p: ProductWithRelations) => toStoreProduct(p, { badgeAll: "Mall", now, mediaUrl: media, baseUrl: "https://reglow.test" });

test("badge_all diletakkan pertama dan tidak dobel", () => {
  expect(store(product({ badges: ["PROMO 12.12", "Mall"] })).badges).toEqual(["Mall", "PROMO 12.12"]);
});

test("badge_all ditambahkan jika belum ada", () => {
  expect(store(product({ badges: [] })).badges).toEqual(["Mall"]);
});

test("flash sale yang sudah lewat tidak dikirim", () => {
  const s = store(product({ flash_price: 50000, flash_end: new Date(now.getTime() - 60000).toISOString() }));
  expect([s.flash_price, s.flash_end]).toEqual([0, ""]);
});

test("flash sale aktif dikirim dalam milidetik", () => {
  const end = new Date(now.getTime() + 3600000);
  const s = store(product({ flash_price: 50000, flash_end: end.toISOString() }));
  expect([s.flash_price, s.flash_end]).toEqual([50000, end.getTime()]);
});

test("nama dengan entitas didekode", () => {
  expect(store(product({ name: "Serum &#038; Toner &amp; Krim" })).name).toBe("Serum & Toner & Krim");
});

test("varian, kategori, gambar, dan stok tak terbatas", () => {
  const s = store(product({
    stock: null, rating: 4.9, sold: 1200,
    variants: [
      { name: "20ml", price: 99000, price_original: 118800, shopee_variation_id: "555", position: 0 },
      { name: "50ml", price: null, shopee_variation_id: null, position: 1 },
    ],
    categories: ["sunscreen"],
    images: [{ path: "products/1/a.jpg", position: 0 }, { path: null, position: 1 }],
  }));
  expect(s.stock).toBeNull();
  expect(s.rating).toBe(4.9);
  expect(s.sold).toBe(1200);
  expect(s.variants).toEqual([
    { name: "20ml", price: 99000, original: 118800, rgc_id: "shp-555" },
    { name: "50ml", price: null, original: 0, rgc_id: "" },
  ]);
  expect(s.categories).toEqual(["sunscreen"]);
  expect(s.images).toEqual(["https://cdn.test/products/1/a.jpg"]);
  expect(s.url).toBe("https://reglow.test/#/p/produk-a");
});

test("stok varian ikut ke toko bila diatur (0 = habis)", () => {
  const s = store(product({
    variants: [
      { name: "A", price: 1000, shopee_variation_id: "1", position: 0, stock: 0 },
      { name: "B", price: 1000, shopee_variation_id: "2", position: 1, stock: 4 },
      { name: "C", price: 1000, shopee_variation_id: "3", position: 2, stock: null },
    ],
  }));
  expect(s.variants.map((v) => (v as { stock?: number }).stock)).toEqual([0, 4, undefined]);
});

test("judul singkat dipakai di toko bila diisi, selain itu nama lengkap", () => {
  expect(store(product({ name: "Reglow Serum Panjang - Membantu ...", title: "Serum Flek Pudar 14 Hari" })).name).toBe("Serum Flek Pudar 14 Hari");
  expect(store(product({ name: "Produk A", title: "  " })).name).toBe("Produk A");
  expect(store(product({ name: "Produk A" })).name).toBe("Produk A");
});
