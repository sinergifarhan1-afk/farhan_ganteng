import { z } from "zod";
import { currentStore } from "@/lib/store/site";
import type { Db } from "@/lib/db/sql";

export const reviewSchema = z.object({
  id: z.coerce.number().int().optional(),
  product_id: z.coerce.number().int(),
  name: z.string().trim().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  text: z.string().nullish(),
  photos: z.array(z.string().min(1)).default([]),
  skin: z.string().nullish(),
  variant: z.string().nullish(),
  source: z.string().nullish(),
  reviewed_at: z.preprocess((v) => (v === "" ? null : v), z.coerce.date().nullable()).default(null),
});

const here = () => currentStore().id;

export async function saveReview(db: Db, input: z.input<typeof reviewSchema>): Promise<number> {
  const r = reviewSchema.parse(input);
  const [own] = await db.query("select 1 from products where id = $1 and store_id = $2", [r.product_id, here()]);
  if (!own) throw new Error("Produk tidak ditemukan di toko ini.");
  const vals = [r.product_id, r.name, r.rating, r.text ?? null, r.photos, r.skin ?? null, r.variant ?? null, r.source ?? null, r.reviewed_at];
  if (r.id) {
    await db.query("update reviews set product_id=$2, name=$3, rating=$4, text=$5, photos=$6, skin=$7, variant=$8, source=$9, reviewed_at=$10 where id=$1 and store_id=$11", [r.id, ...vals, here()]);
    return r.id;
  }
  const [row] = await db.query<{ id: number }>("insert into reviews (product_id, name, rating, text, photos, skin, variant, source, reviewed_at, store_id) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id", [...vals, here()]);
  return Number(row.id);
}

/** 300 ulasan terbaru untuk daftar admin, plus jumlah total (ulasan impor bisa belasan ribu). */
export async function listReviews(db: Db) {
  const rows = await db.query<{ id: number; name: string; rating: number; text: string | null; product: string; source: string | null }>(
    "select r.id, r.name, r.rating, r.text, r.source, p.name product from reviews r join products p on p.id = r.product_id where r.store_id = $1 order by coalesce(r.reviewed_at, r.created_at) desc limit 300", [here()]);
  const [c] = await db.query<{ n: string }>("select count(*) n from reviews where store_id = $1", [here()]);
  return { rows, total: Number(c.n) };
}

export async function getReview(db: Db, id: number) {
  const [r] = await db.query<Record<string, unknown>>("select * from reviews where id = $1 and store_id = $2", [id, here()]);
  return r ?? null;
}

export const deleteReview = (db: Db, id: number) => db.query("delete from reviews where id = $1 and store_id = $2", [id, here()]);
