import type { ImageRow, ProductRow, VariantRow } from "@/lib/db/types";
import { plain } from "@/lib/text";

export interface ProductWithRelations extends ProductRow {
  variants: VariantRow[];
  images: ImageRow[];
  categories: string[];
}

export interface StoreProductOptions {
  badgeAll: string;
  now: Date;
  mediaUrl: (path: string) => string;
  baseUrl: string;
}

const time = (v: string | Date | null) => (v ? new Date(v).getTime() : 0);

/** Bentuk data sama dengan RGT_Products::to_array (plugin) dan Product::toStoreArray (Laravel). */
export function toStoreProduct(p: ProductWithRelations, o: StoreProductOptions) {
  const end = time(p.flash_end);
  const flashActive = p.flash_price > 0 && end > o.now.getTime();

  let badges = (p.badges ?? []).map((b) => b.trim()).filter(Boolean);
  const all = o.badgeAll.trim();
  if (all) badges = [all, ...badges.filter((b) => b !== all)];

  return {
    id: p.id,
    slug: p.slug,
    name: plain(p.title?.trim() || p.name),
    excerpt: plain(String(p.excerpt ?? "").replace(/<[^>]*>/g, "")),
    description: p.description ?? "",
    price: Number(p.price),
    original: Number(p.price_original),
    flash_price: flashActive ? Number(p.flash_price) : 0,
    flash_end: flashActive ? end : ("" as const),
    rgc_id: p.rgc_id ?? "",
    bpom: p.bpom ?? "",
    sold: Number(p.sold),
    rating: Number(p.rating),
    stock: p.stock === null ? null : Number(p.stock),
    badges,
    favorite: !!p.favorite,
    live: !!p.live,
    live_order: Number(p.live_order),
    images: [...p.images].sort((a, b) => a.position - b.position).filter((i) => i.path).map((i) => o.mediaUrl(i.path!)),
    variants: [...p.variants].sort((a, b) => a.position - b.position).map((v) => ({
      name: plain(v.name),
      price: v.price === null ? null : Number(v.price),
      // Harga coret varian (kolom dari migrasi 20261217000003; belum ada = 0 -> pakai harga coret produk).
      original: Number(v.price_original) || 0,
      rgc_id: v.shopee_variation_id ? `shp-${v.shopee_variation_id}` : "",
      // Stok varian hanya dikirim bila diatur; tanpa ini toko memakai stok produk.
      ...(v.stock !== null && v.stock !== undefined ? { stock: Number(v.stock) } : {}),
    })),
    categories: p.categories,
    brand: p.brand || "reglow",
    date: Math.floor(time(p.created_at) / 1000),
    order: Number(p.sort_order),
    rank_terlaris: p.rank_terlaris === null || p.rank_terlaris === undefined ? null : Number(p.rank_terlaris),
    // Tab Terbaru: ID Shopee naik seiring waktu; produk buatan admin (tanpa ID Shopee) dianggap paling baru.
    newest: p.shopee_id ? Number(p.shopee_id) : 1e12 + Math.floor(time(p.created_at) / 1000),
    url: `${o.baseUrl}/#/p/${p.slug}`,
  };
}

export type StoreProduct = ReturnType<typeof toStoreProduct>;
