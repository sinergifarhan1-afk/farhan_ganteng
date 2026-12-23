export interface ProductRow {
  id: number;
  shopee_id: string | null;
  slug: string;
  name: string;
  /** Judul singkat untuk toko (kosong = pakai name). Tidak ditimpa impor Shopee. */
  title?: string | null;
  excerpt: string | null;
  description: string | null;
  price: number;
  price_original: number;
  flash_price: number;
  flash_end: string | Date | null;
  rgc_id: string | null;
  bpom: string | null;
  sold: number;
  rating: number | string;
  stock: number | null;
  weight: number | null;
  badges: string[];
  favorite: boolean;
  live: boolean;
  live_order: number;
  sort_order: number;
  /** Peringkat tab Terlaris (migrasi 20261217000006); null = ikut jumlah terjual. */
  rank_terlaris?: number | null;
  status: "publish" | "draft";
  created_at: string | Date;
  /** Brand produk (kolom dari migrasi 20261217000005; lama = reglow). */
  brand?: string | null;
}

export interface VariantRow {
  name: string;
  price: number | null;
  /** Harga coret varian (migrasi 20261217000003). */
  price_original?: number | null;
  shopee_variation_id: string | null;
  position: number;
  sku?: string | null;
  stock?: number | null;
  id?: number;
}

export interface ImageRow {
  path: string | null;
  position: number;
  src_url?: string | null;
  id?: number;
}
