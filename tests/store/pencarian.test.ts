import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { STORE_LIST } from "@/lib/store/site";

// toko.js adalah satu skrip browser tanpa modul: ambil blok fungsi yang diuji langsung dari sumbernya.
const source = readFileSync("public/store/toko.js", "utf8");
function block(name: string): string {
  const m = new RegExp(`/\\* -+ ${name} -+ \\*/([\\s\\S]*?)/\\* -+ akhir ${name} -+ \\*/`).exec(source);
  if (!m) throw new Error(`Blok "${name}" tidak ada di toko.js`);
  return m[1];
}
type P = { name: string; slug?: string; brand?: string; variants?: { name: string; stock?: number }[] };
const matches = (p: P, q: string): boolean => new Function(`${block("pencarian")}; return matchesQuery;`)()(p, q);

const serum: P = { name: "AMURA Dark Spot Serum - Pudarkan Flek", slug: "amura-serum-flek", brand: "amura" };

test("spasi, tanda hubung, dan huruf besar tidak memengaruhi hasil", () => {
  for (const q of ["dark spot", "darkspot", "dark-spot", "DarkSpot", " dark  spot "]) expect(matches(serum, q), q).toBe(true);
  expect(matches({ name: "Reglow Sunscreen SPF 50" }, "sun screen")).toBe(true);
  expect(matches({ name: "Reglow Face Wash" }, "facewash")).toBe(true);
});

test("urutan kata bebas, tetapi semua kata harus ada", () => {
  expect(matches(serum, "serum amura")).toBe(true);
  expect(matches(serum, "darkspot amura")).toBe(true);
  expect(matches(serum, "serum reglow")).toBe(false);
});

test("brand, slug, dan nama varian yang masih ada stoknya ikut dicari", () => {
  expect(matches({ name: "Paket Pembasmi Flek", slug: "reglow-dark-spot-paket", brand: "reglow" }, "darkspot")).toBe(true);
  expect(matches({ name: "Body Lotion", brand: "reglow" }, "reglow")).toBe(true);
  expect(matches({ name: "Serum", variants: [{ name: "Dark Spot" }] }, "darkspot")).toBe(true);
  expect(matches({ name: "Serum", variants: [{ name: "Dark Spot", stock: 0 }] }, "darkspot")).toBe(false);
});

test("potongan huruf pendek tidak cocok lintas kata", () => {
  expect(matches({ name: "Masker Umum" }, "rum")).toBe(false);
});

test("kata kunci kosong menampilkan semua, kata kunci tanpa huruf tidak cocok", () => {
  expect(matches(serum, "  ")).toBe(true);
  expect(matches(serum, "!!!")).toBe(false);
});

test("semua tempat pencarian memakai aturan yang sama", () => {
  expect(source).not.toMatch(/name\.toLowerCase\(\)\.indexOf\(q/);
  expect(source.match(/searchMatch\(/g)?.length).toBe(4); // 1 definisi + 3 pemakaian
});

test("toko lain tetap memakai pencarian lama", () => {
  const fn = /function searchMatch\(p, q\) \{[\s\S]*?\n {2}\}/.exec(source)![0];
  const search = (flexible: boolean, q: string): boolean => new Function("app", `${block("pencarian")}; ${fn}; return searchMatch;`)({ hasAttribute: () => flexible })(serum, q);
  expect(search(true, "darkspot")).toBe(true);
  expect(search(false, "darkspot")).toBe(false);
  expect(search(false, "Dark Spot")).toBe(true);
  expect(search(false, "")).toBe(true);
  expect(STORE_LIST.filter((s) => s.flexibleSearch).map((s) => s.id)).toEqual(["ceritacantikku"]);
});
