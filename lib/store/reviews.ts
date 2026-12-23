import { currentStore } from "@/lib/store/site";
import type { Db } from "@/lib/db/sql";
import { plain } from "@/lib/text";
import { keywordByKey } from "./review-keywords";

export interface ReviewRow {
  id: number | string; name: string; rating: number; text: string | null; photos: string[] | null; slug: string;
  skin: string | null; variant: string | null; source: string | null; reviewed_at: string | Date | null; created_at: string | Date;
  helpful?: number | string | null; pname?: string | null;
}

/**
 * Ulasan Shopee sering diawali baris atribut ("Daya Serap:cepat meresap", "Aroma:lemon").
 * Baris "Kunci:Nilai" di awal (kunci pendek, maks. 6 baris) dipisah dari isi ulasan.
 */
export function splitReviewText(text: string): { attrs: { key: string; value: string }[]; body: string } {
  const lines = text.replace(/\r/g, "").split("\n");
  const attrs: { key: string; value: string }[] = [];
  let i = 0;
  for (; i < lines.length && attrs.length < 6; i++) {
    const m = lines[i].match(/^\s*([A-Za-z][A-Za-z ]{1,18}?)\s*:\s*(.{1,80})$/);
    if (!m) break;
    attrs.push({ key: m[1].trim(), value: m[2].trim() });
  }
  const rest = lines.slice(i).join("\n").trim();
  // Satu baris panjang dengan titik dua bukan atribut.
  if (attrs.length === 1 && !rest && attrs[0].value.length > 40) return { attrs: [], body: text.trim() };
  return attrs.length ? { attrs, body: rest } : { attrs: [], body: text.trim() };
}

/** Urutan ulasan di toko: berfoto dulu, lalu yang ada teksnya, lalu terbaru. */
export const REVIEW_ORDER = "cardinality(r.photos) > 0 desc, coalesce(r.text, '') <> '' desc, coalesce(r.reviewed_at, r.created_at) desc, r.id desc";
/** Halaman Penilaian & Ulasan: yang paling membantu dulu, lalu urutan biasa. */
export const REVIEW_ORDER_HELPFUL = `coalesce(r.helpful, 0) desc, ${REVIEW_ORDER}`;

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

/** Bentuk ulasan untuk browser (sama untuk payload toko dan API ulasan). */
export function reviewOut(r: ReviewRow, media: (v: unknown) => string) {
  const { attrs, body } = splitReviewText(plain(str(r.text).replace(/<[^>]*>/g, "")));
  return {
    id: Number(r.id),
    name: plain(r.name), rating: Number(r.rating), text: body, attrs,
    helpful: Number(r.helpful ?? 0), pname: str(r.pname),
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

export interface ReviewPage {
  offset: number; limit: number; photo: boolean; brands?: string[];
  /** 1-5 bintang */ rating?: number;
  /** kunci REVIEW_KEYWORDS */ kw?: string;
  /** cari di isi ulasan */ q?: string;
  /** semua produk toko (tab "Penilaian Toko"), slug diabaikan */ store?: boolean;
}

/** Ulasan satu produk (atau seluruh toko) per halaman, dengan filter Shopee: foto, bintang, kata kunci, cari. */
export async function listProductReviews(db: Db, slug: string, page: ReviewPage, mediaUrl: (path: string) => string) {
  // Hanya produk brand toko ini (mis. reglowindonesia.com tidak menampilkan ulasan brand lain).
  const params: unknown[] = [page.brands ?? null, currentStore().id];
  const cond = ["p.status = 'publish'", "($1::text[] is null or p.brand = any($1::text[]))", "p.store_id = $2"];
  if (!page.store) { params.push(slug); cond.push(`p.slug = $${params.length}`); }
  if (page.photo) cond.push("cardinality(r.photos) > 0");
  if (page.rating && page.rating >= 1 && page.rating <= 5) { params.push(Math.trunc(page.rating)); cond.push(`r.rating = $${params.length}`); }
  const kw = keywordByKey(page.kw);
  if (kw) { params.push(kw.re); cond.push(`coalesce(r.text, '') ~* $${params.length}`); }
  const q = (page.q ?? "").trim().slice(0, 60);
  if (q) { params.push(`%${q.replace(/[\\%_]/g, (c) => "\\" + c)}%`); cond.push(`coalesce(r.text, '') ilike $${params.length}`); }
  const where = cond.join(" and ");
  const [c] = await db.query<{ n: number }>(`select count(*)::int n from reviews r join products p on p.id = r.product_id where ${where}`, params);
  const total = Number(c?.n ?? 0);
  if (!total) return { total: 0, reviews: [] };
  const rows = await db.query<ReviewRow>(
    `select r.*, p.slug, p.name as pname from reviews r join products p on p.id = r.product_id where ${where}
      order by ${REVIEW_ORDER_HELPFUL} offset $${params.length + 1} limit $${params.length + 2}`,
    [...params, page.offset, page.limit],
  );
  const media = mediaFor(mediaUrl);
  return { total, reviews: rows.map((r) => reviewOut(r, media)) };
}

/** Tambah satu "Membantu". null = ulasan tidak ada. */
export async function markHelpful(db: Db, id: number): Promise<number | null> {
  const [r] = await db.query<{ helpful: number }>("update reviews set helpful = coalesce(helpful, 0) + 1 where id = $1 and store_id = $2 returning helpful", [id, currentStore().id]);
  return r ? Number(r.helpful) : null;
}
