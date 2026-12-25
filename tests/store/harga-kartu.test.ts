import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { recommendProducts } from "@/lib/store/recos";
import { STORE_LIST } from "@/lib/store/site";

// toko.js adalah satu skrip browser tanpa modul: ambil fungsi yang diuji langsung dari sumbernya.
const source = readFileSync("public/store/toko.js", "utf8");
function fn(name: string): string {
  const m = new RegExp(`\\n {2}function ${name}\\([\\w, ]*\\) \\{(?:[^\\n]*\\}\\n|[\\s\\S]*?\\n {2}\\}\\n)`).exec(source);
  if (!m) throw new Error(`Fungsi "${name}" tidak ada di toko.js`);
  return m[0];
}
const NAMES = ["firstVariant", "cardVariant", "flashActive", "unitPrice", "hasPrice", "voucherCut", "showPrice", "originalOf", "strikePrice", "discountPct", "productParams", "setTotal", "brandName", "specBrand"];
type P = Record<string, unknown>;
type Api = Record<string, (...a: unknown[]) => unknown>;
function toko(accurate: boolean, o: { voucher?: object | null; storeName?: string } = {}): Api {
  return new Function("app", "D", "priceVoucher", "now", "catBySlug", `${NAMES.map(fn).join("")}; return { ${NAMES.join(", ")} };`)(
    { hasAttribute: (n: string) => n === "data-accurate-cards" && accurate }, { store: { name: o.storeName ?? "Skincare by Shindy Putri" } },
    () => o.voucher ?? null, () => 1000, {});
}

const product = (over: P = {}): P => ({
  id: 7, slug: "serum", name: "Serum", brand: "amura", price: 90000, original: 150000, flash_price: 0, flash_end: "", stock: null, categories: [],
  variants: [{ name: "Habis", price: 50000, original: 80000, stock: 0 }, { name: "Isi 2", price: 100000, original: 200000, stock: 4 }, { name: "Isi 3", price: 140000, original: 0 }], ...over,
});
const cardOf = (t: Api, p: P) => { const vi = t.cardVariant(p), price = t.showPrice(p, vi), strike = t.strikePrice(p, vi); return { price, strike, pct: t.discountPct(p, price, strike) }; };

test("hanya bydokshin.com yang memakai harga kartu baru, dan toko.js mendapat tandanya", () => {
  expect(STORE_LIST.filter((s) => s.accurateCards).map((s) => s.id)).toEqual(["ceritacantikku"]);
  expect(readFileSync("app/page.tsx", "utf8")).toContain('data-accurate-cards={site.accurateCards ? "" : undefined}');
});

test("tidak ada kartu yang langsung memakai varian ke-0", () => {
  expect(source).not.toMatch(/\b(?:showPrice|strikePrice|unitPrice|pvActive)\([\w.]+, 0\)/);
});

test("bydokshin.com: harga, harga coret, dan diskon kartu sama dengan varian yang terpilih di halaman produk", () => {
  const t = toko(true), p = product();
  expect(t.cardVariant(p)).toBe(t.firstVariant(p));
  expect(cardOf(t, p)).toEqual({ price: 100000, strike: 200000, pct: 50 });
  expect(t.hasPrice(product({ price: 0, variants: [{ price: 0, stock: 0 }, { price: 100000 }] }))).toBe(true);
});

test("toko lain: kartu tetap memakai varian ke-0", () => {
  const t = toko(false), p = product();
  expect(cardOf(t, p)).toEqual({ price: 50000, strike: 80000, pct: 38 });
  expect(t.hasPrice(product({ price: 0, variants: [{ price: 0, stock: 0 }, { price: 100000 }] }))).toBe(false);
  expect(t.setTotal([p])).toBe(50000);
});

test("bydokshin.com: voucher dan flash sale dihitung dari varian yang sama, dan nilai pelacakan = harga yang tampil", () => {
  const p = product();
  const v = toko(true, { voucher: { type: "persen", value: 10, max: 0 } });
  expect(cardOf(v, p)).toEqual({ price: 90000, strike: 200000, pct: 55 });
  expect(v.productParams(p, v.firstVariant(p), 1)).toMatchObject({ value: 90000, contents: [{ id: "7", quantity: 1, item_price: 90000 }], _variant: "Isi 2" });
  const t = toko(true);
  expect(cardOf(t, product({ flash_price: 60000, flash_end: 2000 }))).toMatchObject({ price: 60000, strike: 200000 });
  expect(t.setTotal([p])).toBe(100000);
});

test("produk tanpa varian, atau dengan varian pertama tersedia, tidak berubah", () => {
  for (const p of [product({ variants: [] }), product({ variants: [{ price: 70000, original: 0 }, { price: 90000 }] })]) expect(cardOf(toko(true), p)).toEqual(cardOf(toko(false), p));
});

test("merek di spesifikasi: brand produk di bydokshin.com, kata pertama nama toko di toko lain", () => {
  expect(toko(true).specBrand(product())).toBe("Amura");
  expect(toko(true).specBrand(product({ brand: "reglow" }))).toBe("Reglow");
  expect(toko(true, { storeName: "Reglow Skincare" }).specBrand({})).toBe("Reglow");
  expect(toko(false).specBrand(product())).toBe("Skincare");
});

test("rekomendasi di halaman Pembayaran Tertunda mengikuti harga kartu", () => {
  const payload = { products: [product({ sold: 1, rating: 5, images: [], badges: [] })] } as unknown as Parameters<typeof recommendProducts>[0];
  expect(recommendProducts(payload, 10, true)[0]).toMatchObject({ price: 100000, strike: 200000 });
  expect(recommendProducts(payload)[0]).toMatchObject({ price: 50000, strike: 80000 });
});
