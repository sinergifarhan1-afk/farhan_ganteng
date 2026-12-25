/** Produk untuk blok "Kamu Mungkin Juga Suka" (halaman Pembayaran Tertunda). */

type Variant = { price?: number | null; original?: number | null; stock?: number };
type Product = {
  slug: string; name: string; price: number; original: number; flash_price: number;
  sold: number; rating: number; stock: number | null; images: string[]; badges: string[]; variants: Variant[];
};

export interface Reco {
  slug: string; name: string; image: string; url: string; mall: boolean;
  price: number; strike: number; sold: number; rating: number;
}

/** Terlaris dulu; stok habis dan produk tanpa harga dilewati. Harga sama dengan kartu toko (sebelum voucher).
 *  inStockVariant (StoreDef.accurateCards): pakai varian pertama yang masih ada stoknya, bukan selalu varian ke-0. */
export function recommendProducts(payload: { products?: Product[] }, limit = 10, inStockVariant = false): Reco[] {
  return (payload.products ?? [])
    .map((p) => {
      const v = (inStockVariant && p.variants?.find((x) => x.stock !== 0)) || p.variants?.[0];
      const base = p.flash_price > 0 ? p.flash_price : Number(v?.price || 0) || p.price;
      const orig = Number(v?.original || 0) > 0 ? Number(v!.original) : p.original;
      const top = Math.max(orig, p.flash_price > 0 ? p.price : 0);
      return {
        slug: p.slug, name: p.name, image: p.images?.[0] ?? "", url: `/#/p/${encodeURIComponent(p.slug)}`,
        mall: (p.badges ?? []).some((b) => /mall|ori/i.test(b)),
        price: base, strike: top > base ? top : 0, sold: p.sold, rating: p.rating,
      };
    })
    .filter((r, i) => r.price > 0 && (payload.products![i].stock ?? 1) !== 0)
    .sort((a, b) => b.sold - a.sold)
    .slice(0, limit);
}
