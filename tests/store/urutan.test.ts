import { expect, test } from "vitest";
import { toStoreProduct, type ProductWithRelations } from "@/lib/store/product";

const base = {
  id: 1, slug: "a", name: "A", excerpt: "", description: "", price: 1000, price_original: 0, flash_price: 0, flash_end: null,
  rgc_id: null, bpom: null, sold: 0, rating: 0, stock: 5, badges: [], favorite: false, live: false, live_order: 0, sort_order: 0,
  status: "publish", created_at: new Date("2026-12-15T00:00:00Z"), variants: [], images: [], categories: [],
} as unknown as ProductWithRelations;
const opts = { badgeAll: "", now: new Date("2026-12-17T00:00:00Z"), mediaUrl: (p: string) => p, baseUrl: "" };

test("peringkat Terlaris ikut ke toko; tanpa peringkat = null", () => {
  expect(toStoreProduct({ ...base, rank_terlaris: 3 } as ProductWithRelations, opts).rank_terlaris).toBe(3);
  expect(toStoreProduct(base, opts).rank_terlaris).toBeNull();
});

test("Terbaru: ID Shopee lebih besar = lebih baru; produk buatan admin (tanpa ID Shopee) paling baru", () => {
  const older = toStoreProduct({ ...base, shopee_id: "21768846856" } as ProductWithRelations, opts).newest;
  const newer = toStoreProduct({ ...base, shopee_id: "58165568681" } as ProductWithRelations, opts).newest;
  const manual = toStoreProduct({ ...base, shopee_id: null } as ProductWithRelations, opts).newest;
  expect(newer).toBeGreaterThan(older);
  expect(manual).toBeGreaterThan(newer);
});
