import { expect, test } from "vitest";
import { buildCatalog, catalogKind, CatalogError } from "@/lib/catalog/builder";
import { readXlsxRows } from "@/lib/catalog/xlsx";
import { fixture, shopeeFiles } from "./fixtures";

test("xlsx reader membaca baris sheet pertama", () => {
  const rows = readXlsxRows(fixture("shopee/basic.xlsx").data);
  expect(rows.length).toBeGreaterThan(5);
  expect(catalogKind(rows)).toBe("basic");
});

test("fixture asli menghasilkan 129 produk tanpa TIDAK UNTUK DIJUAL", () => {
  const out = buildCatalog(shopeeFiles());
  expect(out).toHaveLength(129);
  expect(out.filter((p) => p.name.toUpperCase().includes("TIDAK UNTUK DIJUAL"))).toEqual([]);
});

test("urutan file bebas", () => {
  expect(buildCatalog([...shopeeFiles()].reverse())).toEqual(buildCatalog(shopeeFiles()));
});

test("bundel tidak punya BPOM dan masuk paket-hemat", () => {
  const bundles = buildCatalog(shopeeFiles()).filter((p) => p.categories.includes("paket-hemat"));
  expect(bundles.length).toBeGreaterThan(0);
  expect([...new Set(bundles.map((p) => p.bpom))]).toEqual([""]);
});

test("setiap produk punya bentuk yang dipakai importer", () => {
  const p = buildCatalog(shopeeFiles())[0];
  expect(Object.keys(p).sort()).toEqual(["badges", "bpom", "categories", "description", "images", "name", "price", "shopee_id", "sku", "sort", "stock", "variants"].sort());
  expect(Object.keys(p.variants[0]).sort()).toEqual(["name", "price", "shopee_variation_id", "sku", "stock"]);
});

test("file kurang ditolak", () => {
  expect(() => buildCatalog([fixture("shopee/basic.xlsx")])).toThrow(/belum diunggah/);
});

test("file bukan Mass Update ditolak dengan nama file", () => {
  const files = [{ name: "foto.xlsx", data: new TextEncoder().encode("bukan xlsx") }, fixture("shopee/sales.xlsx"), fixture("shopee/media.xlsx")];
  expect(() => buildCatalog(files)).toThrow(CatalogError);
  expect(() => buildCatalog(files)).toThrow("File Mass Update tidak dikenali: foto.xlsx");
});

test("nilai angka di Laravel sama dengan port TypeScript", () => {
  const out = buildCatalog(shopeeFiles());
  expect(out.reduce((n, p) => n + p.variants.length, 0)).toBe(172);
  expect(new Set(out.flatMap((p) => p.categories)).size).toBe(10);
});

test("entitas XML di teks Excel didekode (mis. baris baru &#xA;)", () => {
  const all = buildCatalog(shopeeFiles()).map((p) => p.description).join("\n");
  expect(all).not.toMatch(/&#x?[0-9a-f]+;/i);
  expect(all).toContain("\n");
});
