import { currentStore } from "@/lib/store/site";
import type { Db } from "@/lib/db/sql";
import { getSetting } from "@/lib/settings";
import { plain } from "@/lib/text";
import { skuTokens } from "@/lib/catalog/builder";
import type { CheckoutProduct } from "./pricing";

interface ProductRow {
  id: number; name: string; price: number; price_original: number; flash_price: number; flash_end: string | Date | null;
  rgc_id: string | null; weight: number | null; sku: string | null; stock: number | null;
}
interface VariantRow { product_id: number; name: string; price: number | null; price_original?: number | null; sku: string | null; shopee_variation_id: string | null; weight: number | null; stock: number | null }

const stockOf = (v: number | null | undefined) => (v === null || v === undefined ? null : Number(v));

/** Jumlah produk di satu SKU: token SKU, atau 2 bila berakhiran " 2". Sama dengan RGT_Checkout::weight. */
function itemsInSku(sku: string | null | undefined): number {
  const s = String(sku ?? "").trim();
  if (!s) return 1;
  if (/\s2$/.test(s)) return 2;
  return Math.max(1, skuTokens(s).length);
}

/**
 * Produk yang bisa dipesan di checkout, dikunci dengan ID checkout (rgc_id produk atau shp-<variation id>).
 * Port RGT_Checkout::products: hanya publish & stok bukan 0; flash sale aktif berlaku untuk semua varian.
 * `brands`: brand yang dijual toko ini (lib/store/site.ts).
 */
export async function checkoutProducts(
  db: Db, now: Date, mediaUrl: (path: string) => string, brands: readonly string[] = ["reglow"], store: string = currentStore().id,
): Promise<Record<string, CheckoutProduct>> {
  // Hanya brand yang dijual toko ini: produk brand lain ditolak di checkout karena tidak ada di daftar.
  const products = await db.query<ProductRow>(
    `select id, name, price, price_original, flash_price, flash_end, rgc_id, weight, sku, stock from products
      where store_id = $2 and status = 'publish' and (stock is null or stock <> 0) and brand = any($1::text[]) order by sort_order, id`,
    [brands, store],
  );
  if (!products.length) return {};
  const ids = products.map((p) => p.id);
  const variants = await db.query<VariantRow>(
    // select *: kolom price_original bisa belum ada di server yang belum menjalankan migrasi 20261217000003.
    "select * from product_variants where product_id = any($1) order by position, id",
    [ids],
  );
  const images = await db.query<{ product_id: number; path: string }>(
    "select distinct on (product_id) product_id, path from product_images where product_id = any($1) and path is not null order by product_id, position, id",
    [ids],
  );
  const weightDefault = Math.max(1, Math.trunc(Number(await getSetting(db, "weight_default")) || 200));
  const imgBy = new Map(images.map((i) => [Number(i.product_id), i.path]));
  const varBy = new Map<number, VariantRow[]>();
  for (const v of variants) {
    const k = Number(v.product_id);
    varBy.set(k, [...(varBy.get(k) ?? []), v]);
  }

  const out: Record<string, CheckoutProduct> = {};
  for (const p of products) {
    const pid = Number(p.id);
    const list = varBy.get(pid) ?? [];
    const flashActive = Number(p.flash_price) > 0 && !!p.flash_end && new Date(p.flash_end).getTime() > now.getTime();
    const flash = flashActive ? Number(p.flash_price) : 0;
    const img = imgBy.get(pid);
    // Urutan berat: berat varian, berat produk, lalu weight_default x jumlah produk di SKU.
    const weightFor = (sku: string | null | undefined, own?: number | null) =>
      Number(own) > 0 ? Number(own) : Number(p.weight) > 0 ? Number(p.weight) : weightDefault * itemsInSku(sku);
    const base = (name: string, price: number, sku: string | null | undefined, id: string, own?: number | null, code?: string | null, compare?: number | null, stock: number | null = stockOf(p.stock)): CheckoutProduct => ({
      id, name, price, weight: weightFor(sku, own), ...(code ? { sku: code } : {}), length: 0, width: 0, height: 0,
      image: img ? mediaUrl(img) : "", compare_price: Number(compare) || Number(p.price_original) || 0, catalog: true,
      ...(stock !== null ? { stock } : {}),
    });

    const rgc = String(p.rgc_id ?? "").trim();
    if (rgc) {
      const price = flash || Number(p.price);
      if (price > 0) out[rgc] = base(plain(p.name), price, list[0]?.sku, rgc, list[0]?.weight, p.sku || list[0]?.sku);
    }
    for (const v of list) {
      if (!v.shopee_variation_id) continue;
      // Varian habis tidak bisa dipesan; varian tanpa stok sendiri memakai stok produk.
      const vStock = stockOf(v.stock) ?? stockOf(p.stock);
      if (vStock === 0) continue;
      const id = `shp-${v.shopee_variation_id}`;
      if (out[id]) continue;
      const price = flash || (v.price !== null && Number(v.price) > 0 ? Number(v.price) : Number(p.price));
      if (price > 0) out[id] = base(`${plain(p.name)} - ${plain(v.name)}`, price, v.sku, id, v.weight, v.sku || p.sku, v.price_original, vStock);
    }
  }
  return out;
}
