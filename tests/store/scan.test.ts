import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { SCAN_PRODUCTS } from "@/lib/store/scan-products";

type Score = Record<"kilap" | "merah" | "noda" | "tekstur", number>;
type P = { x: number; y: number };
const file = path.resolve(__dirname, "../../public/store/scan/scan.js");
// scan.js adalah skrip browser biasa; di Node ia mengekspor bagian analisisnya.
const mod = { exports: {} as Record<string, unknown> };
new Function("module", "globalThis", "require", readFileSync(file, "utf8"))(mod, {}, createRequire(file));
const { analyze, recommend, overall } = mod.exports as {
  analyze: (d: Uint8ClampedArray, w: number, h: number, p: P[]) => { score: Score; spot: Record<string, { area: string }>; light: number } | null;
  recommend: (p: unknown[], s: Score, a?: Record<string, string>) => { step: string; p: { id: number } }[];
  overall: (s: Score) => number;
};

const W = 480, H = 640;
// 68 titik wajah sederhana: rahang setengah elips, alis, hidung, mata, mulut.
function face(): P[] {
  const p: P[] = [];
  for (let i = 0; i <= 16; i++) { const t = Math.PI * (1 - i / 16); p.push({ x: 240 + 135 * Math.cos(t), y: 300 + 190 * Math.sin(t) }); }
  for (let i = 0; i < 5; i++) p.push({ x: 135 + i * 20, y: 250 - (i === 2 ? 8 : 0) });
  for (let i = 0; i < 5; i++) p.push({ x: 265 + i * 20, y: 250 - (i === 2 ? 8 : 0) });
  for (let i = 0; i < 4; i++) p.push({ x: 240, y: 285 + i * 25 });
  for (let i = 0; i < 5; i++) p.push({ x: 215 + i * 12.5, y: 375 });
  for (const cx of [175, 305]) p.push({ x: cx - 22, y: 290 }, { x: cx - 8, y: 282 }, { x: cx + 8, y: 282 }, { x: cx + 22, y: 290 }, { x: cx + 8, y: 298 }, { x: cx - 8, y: 298 });
  for (let i = 0; i < 12; i++) { const t = Math.PI + (i / 12) * 2 * Math.PI; p.push({ x: 240 + 42 * Math.cos(t), y: 420 + 16 * Math.sin(t) }); }
  for (let i = 0; i < 8; i++) { const t = Math.PI + (i / 8) * 2 * Math.PI; p.push({ x: 240 + 30 * Math.cos(t), y: 420 + 7 * Math.sin(t) }); }
  return p;
}
function skin(rgb: number[], paint?: (x: number, y: number) => number[] | null): Uint8ClampedArray {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = paint?.(x, y) ?? rgb, k = (y * W + x) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; }
  return d;
}
const TONES = { terang: [226, 188, 164], sawo: [176, 128, 98], gelap: [104, 70, 52] };
const leftCheek = (x: number, y: number) => x > 125 && x < 205 && y > 320 && y < 400;

test("kulit polos menghasilkan nilai rendah di semua warna kulit", () => {
  for (const rgb of Object.values(TONES)) {
    const r = analyze(skin(rgb), W, H, face())!;
    expect(r.score).toEqual({ kilap: 0, merah: 0, noda: 0, tekstur: 0 });
    expect(overall(r.score)).toBe(100);
  }
});

test("noda gelap, kemerahan, dan kilap terdeteksi di tempatnya", () => {
  for (const rgb of Object.values(TONES)) {
    const dots = analyze(skin(rgb, (x, y) => leftCheek(x, y) && x % 20 < 7 && y % 20 < 7 ? rgb.map((v) => v * 0.72) : null), W, H, face())!;
    expect(dots.score.noda).toBeGreaterThan(20);
    expect(dots.spot.noda.area).toBe("pipiA");
    const red = analyze(skin(rgb, (x, y) => leftCheek(x, y) ? [rgb[0] * 1.06, rgb[1] * 0.84, rgb[2] * 0.86] : null), W, H, face())!;
    expect(red.score.merah).toBeGreaterThan(30);
    expect(red.spot.merah.area).toBe("pipiA");
    const oil = analyze(skin(rgb, (x, y) => y < 250 && x > 190 && x < 290 ? rgb.map((v) => v + (255 - v) * 0.6) : null), W, H, face())!;
    expect(oil.score.kilap).toBeGreaterThan(30);
    expect(oil.spot.kilap.area).toBe("dahi");
  }
});

const products = Object.entries(SCAN_PRODUCTS).map(([id, scan]) => ({ id: Number(id), stock: 5, scan }));
const rough: Score = { kilap: 20, merah: 10, noda: 20, tekstur: 95 };
const strong = (r: { p: { id: number } }[]) => r.filter((x) => SCAN_PRODUCTS[x.p.id].strong).length;

test("retinol dan eksfoliasi hanya muncul bila tidak hamil dan tidak sensitif", () => {
  expect(strong(recommend(products, rough))).toBe(0);
  expect(strong(recommend(products, rough, { hamil: "ya", sensitif: "tidak" }))).toBe(0);
  expect(strong(recommend(products, rough, { hamil: "tidak" }))).toBe(0);
  expect(strong(recommend(products, rough, { hamil: "tidak", sensitif: "ya" }))).toBe(0);
  expect(strong(recommend(products, rough, { hamil: "tidak", sensitif: "tidak" }))).toBe(1);
});

test("rekomendasi: empat langkah, produk habis dilewati, kulit kering dapat pembersih lembut", () => {
  expect(recommend(products, rough).map((x) => x.step)).toEqual(["pembersih", "perawatan", "pelembap", "sunscreen"]);
  const dry = recommend(products, { kilap: 10, merah: 10, noda: 10, tekstur: 10 }, { kulit: "kering" });
  expect(dry[0].p.id).toBe(24063224309); // Amura Gentle Cleanser (ID Shopee)
  expect(recommend(products.map((p) => p.id === 24063224309 ? { ...p, stock: 0 } : p), rough, { kulit: "kering" })[0].p.id).toBe(22711607802);
});
