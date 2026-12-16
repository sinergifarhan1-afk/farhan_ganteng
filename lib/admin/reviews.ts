import { z } from "zod";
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

export async function saveReview(db: Db, input: z.input<typeof reviewSchema>): Promise<number> {
  const r = reviewSchema.parse(input);
  const vals = [r.product_id, r.name, r.rating, r.text ?? null, r.photos, r.skin ?? null, r.variant ?? null, r.source ?? null, r.reviewed_at];
  if (r.id) {
    await db.query("update reviews set product_id=$2, name=$3, rating=$4, text=$5, photos=$6, skin=$7, variant=$8, source=$9, reviewed_at=$10 where id=$1", [r.id, ...vals]);
    return r.id;
  }
  const [row] = await db.query<{ id: number }>("insert into reviews (product_id, name, rating, text, photos, skin, variant, source, reviewed_at) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id", vals);
  return Number(row.id);
}

/** 300 ulasan terbaru untuk daftar admin, plus jumlah total (ulasan impor bisa belasan ribu). */
export async function listReviews(db: Db) {
  const rows = await db.query<{ id: number; name: string; rating: number; text: string | null; product: string; source: string | null }>(
    "select r.id, r.name, r.rating, r.text, r.source, p.name product from reviews r join products p on p.id = r.product_id order by coalesce(r.reviewed_at, r.created_at) desc limit 300");
  const [c] = await db.query<{ n: string }>("select count(*) n from reviews");
  return { rows, total: Number(c.n) };
}

export async function getReview(db: Db, id: number) {
  const [r] = await db.query<Record<string, unknown>>("select * from reviews where id = $1", [id]);
  return r ?? null;
}

export const deleteReview = (db: Db, id: number) => db.query("delete from reviews where id = $1", [id]);
