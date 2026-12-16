import { config } from "@/lib/config";
import { readXlsxRows, XlsxError } from "./xlsx";

export class CatalogError extends Error {}

export interface BuiltVariant { name: string; price: number; sku: string; shopee_variation_id: string; stock: number }
export interface BuiltProduct {
  shopee_id: string; sku: string; name: string; description: string; price: number; stock: number | null; bpom: string;
  categories: string[]; badges: string[]; images: string[]; variants: BuiltVariant[]; sort: number;
}
type Kind = "basic" | "sales" | "media";

const KINDS: Record<string, Kind> = { basic_info: "basic", sales_info: "sales", media_info: "media" };
const LABELS: Record<Kind, string> = { basic: "Informasi Dasar", sales: "Informasi Penjualan", media: "Informasi Media" };

export function catalogKind(rows: string[][]): Kind | null {
  return KINDS[(rows[1]?.[0] ?? "").trim()] ?? null;
}

/** Token SKU, tanpa pouch hadiah (PCH) dan pengali X. */
export function skuTokens(sku: string): string[] {
  const m = sku.toUpperCase().match(/[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*/g) ?? [];
  return [...new Set(m.filter((t) => !t.includes("PCH") && t !== "X"))];
}

export function isBundle(name: string, sku: string, tokens: string[]): boolean {
  if (tokens.length > 1 || /\s2$/.test(sku.trim())) return true;
  return /bundling|kombo|combo|\bseries\b|\b2\s*pcs\b|\bkit\b|[&+/]\s*(reglow|bundling)|\sx\s/i.test(name);
}

/** Nomor BPOM dari deskripsi, mis. "NA 18230113433" => "NA18230113433". */
export function bpom(text: string): string {
  const m = /\bNA\s*\.?\s*(\d{11})\b/i.exec(text);
  return m ? `NA${m[1]}` : "";
}

const columns = (rows: string[][]) => new Map((rows[0] ?? []).map((k, i) => [String(k ?? "").trim(), i]));
const cell = (cells: string[], map: Map<string, number>, key: string) => {
  const i = map.get(key);
  return i === undefined ? "" : String(cells[i] ?? "").trim();
};
/** Baris data mulai baris ke-4, kolom A berisi ID produk (angka). */
const dataRows = (rows: string[][]) => rows.filter((c, r) => r >= 3 && /^\d+$/.test(String(c?.[0] ?? "").trim()));

interface Draft { shopee_id: string; sku: string; name: string; description: string; bpom: string; images: string[]; variants: BuiltVariant[] }

/**
 * Gabungkan 3 file Shopee Mass Update menjadi daftar produk. Murni, tanpa database.
 * Port dari RGT_Shopee::build (plugin) / CatalogBuilder.php (Laravel).
 */
export function buildCatalog(files: { name: string; data: Uint8Array }[]): BuiltProduct[] {
  const byKind: Partial<Record<Kind, string[][]>> = {};
  for (const f of files) {
    let rows: string[][] = [];
    try {
      rows = readXlsxRows(f.data);
    } catch (e) {
      if (!(e instanceof XlsxError)) throw e;
    }
    const kind = rows.length ? catalogKind(rows) : null;
    if (!kind) throw new CatalogError(`File Mass Update tidak dikenali: ${f.name}`);
    byKind[kind] = rows;
  }
  for (const k of ["basic", "sales", "media"] as Kind[]) {
    if (!byKind[k]) throw new CatalogError(`File ${LABELS[k]} belum diunggah.`);
  }

  const products = new Map<string, Draft>();
  let map = columns(byKind.basic!);
  for (const c of dataRows(byKind.basic!)) {
    const id = cell(c, map, "et_title_product_id");
    const description = cell(c, map, "et_title_product_description").replace(/\r\n?/g, "\n");
    products.set(id, {
      shopee_id: id, sku: cell(c, map, "et_title_parent_sku"),
      name: cell(c, map, "et_title_product_name").replace(/\s+/g, " "),
      description, bpom: bpom(description), images: [], variants: [],
    });
  }

  map = columns(byKind.sales!);
  const stockCols = [...map].filter(([k]) => k.startsWith("et_title_variation_stock")).map(([, i]) => i);
  for (const c of dataRows(byKind.sales!)) {
    const p = products.get(cell(c, map, "et_title_product_id"));
    if (!p) continue;
    p.variants.push({
      name: cell(c, map, "et_title_variation_name"),
      price: Math.round(Number(cell(c, map, "et_title_variation_price")) || 0),
      sku: cell(c, map, "et_title_variation_sku"),
      shopee_variation_id: cell(c, map, "et_title_variation_id"),
      stock: stockCols.reduce((n, i) => n + (parseInt(String(c[i] ?? "0"), 10) || 0), 0),
    });
  }

  map = columns(byKind.media!);
  const imageKeys = ["ps_item_cover_image", ...Array.from({ length: 8 }, (_, i) => `ps_item_image.${i + 1}`)];
  for (const c of dataRows(byKind.media!)) {
    const p = products.get(cell(c, map, "et_title_product_id"));
    if (!p) continue;
    p.images = [...new Set(imageKeys.map((k) => cell(c, map, k)).filter((u) => /^https:\/\/[a-z0-9.-]+\//i.test(u)))];
    // Urutkan varian seperti di Shopee (urutan opsi di file Media).
    const pos = new Map<string, number>();
    for (let n = 1; map.has(`et_title_option_${n}_for_variation_1`); n++) {
      const o = cell(c, map, `et_title_option_${n}_for_variation_1`).toLowerCase();
      if (o && !pos.has(o)) pos.set(o, n);
    }
    if (pos.size) p.variants.sort((a, b) => (pos.get(a.name.toLowerCase()) ?? 99) - (pos.get(b.name.toLowerCase()) ?? 99));
  }

  const series = config.sku_series as Record<string, string>;
  const order = new Map(Object.keys(config.categories).map((k, i) => [k, i]));
  const out: BuiltProduct[] = [];
  for (const p of products.values()) {
    if (p.name.toUpperCase().includes("TIDAK UNTUK DIJUAL")) continue;
    const tokens = skuTokens(p.sku);
    const bundle = isBundle(p.name, p.sku, tokens);
    const found = [...new Set(tokens.map((t) => series[t] ?? "lainnya"))];
    let cats: string[];
    let bp = p.bpom;
    if (bundle) {
      cats = ["paket-hemat"];
      if (found.length === 1 && found[0] !== "lainnya") cats.push(found[0]);
      bp = ""; // Paket berisi beberapa produk: satu nomor BPOM tidak mewakili isinya.
    } else {
      cats = found.length ? [found[0]] : ["lainnya"];
    }
    const prices = p.variants.map((v) => v.price).filter((x) => x > 0);
    const main = cats[bundle && cats[1] ? 1 : 0];
    out.push({
      shopee_id: p.shopee_id, sku: p.sku, name: p.name, description: p.description,
      price: prices.length ? Math.min(...prices) : 0,
      stock: p.variants.length ? p.variants.reduce((n, v) => n + v.stock, 0) : null,
      bpom: bp, categories: cats,
      badges: p.name.toUpperCase().includes("CLEARANCE") ? ["Clearance"] : [],
      images: p.images, variants: p.variants,
      sort: (bundle ? 100 : 0) + (order.get(main) ?? 50),
    });
  }
  // Array.prototype.sort stabil, sama dengan usort PHP 8.
  return out.sort((a, b) => a.sort - b.sort);
}
