import type { Db } from "@/lib/db/sql";
import { plain } from "@/lib/text";

export interface ReviewRow {
  id: number | string; name: string; rating: number; text: string | null; photos: string[] | null; slug: string;
  skin: string | null; variant: string | null; source: string | null; reviewed_at: string | Date | null; created_at: string | Date;
}

/** Urutan ulasan di toko: berfoto dulu, lalu yang ada teksnya, lalu terbaru. */
export const REVIEW_ORDER = "cardinality(r.photos) > 0 desc, coalesce(r.text, '') <> '' desc, coalesce(r.reviewed_at, r.created_at) desc, r.id desc";

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

/** Bentuk ulasan untuk browser (sama untuk payload toko dan API ulasan). */
export function reviewOut(r: ReviewRow, media: (v: unknown) => string) {
  return {
    id: Number(r.id),
    name: plain(r.name), rating: Number(r.rating), text: plain(str(r.text).replace(/<[^>]*>/g, "")),
    photos: (r.photos ?? []).map((p) => media(p)), product: r.slug, skin: str(r.skin), variant: str(r.variant), source: str(r.source),
    date: Math.floor(new Date(r.reviewed_at ?? r.created_at).getTime() / 1000),
  };
}

/** Penyesuaian URL foto: URL lengkap dipakai apa adanya, path relatif lewat mediaUrl. */
export function mediaFor(mediaUrl: (path: string) => string) {
  return (v: unknown) => {
    const x = str(v).trim();
    return x === "" || /^https?:\/\//.test(x) ? x : mediaUrl(x.replace(/^\/+/, ""));
  };
}

export interface ReviewPage { offset: number; limit: number; photo: boolean; brands?: string[] }

/** Ulasan satu produk (publish) per halaman, untuk tombol "Lihat semua ulasan". */
export async function listProductReviews(db: Db, slug: string, page: ReviewPage, mediaUrl: (path: string) => string) {
  // Hanya produk brand toko ini (mis. reglowindonesia.com tidak menampilkan ulasan brand lain).
  const brands = page.brands ?? null;
  const where = `p.slug = $1 and p.status = 'publish' and ($2::text[] is null or p.brand = any($2::text[]))${page.photo ? " and cardinality(r.photos) > 0" : ""}`;
  const [c] = await db.query<{ n: number }>(`select count(*)::int n from reviews r join products p on p.id = r.product_id where ${where}`, [slug, brands]);
  const total = Number(c?.n ?? 0);
  if (!total) return { total: 0, reviews: [] };
  const rows = await db.query<ReviewRow>(
    `select r.*, p.slug from reviews r join products p on p.id = r.product_id where ${where} order by ${REVIEW_ORDER} offset $3 limit $4`,
    [slug, brands, page.offset, page.limit],
  );
  const media = mediaFor(mediaUrl);
  return { total, reviews: rows.map((r) => reviewOut(r, media)) };
}
