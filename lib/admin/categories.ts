import { z } from "zod";
import type { Db } from "@/lib/db/sql";

export const categorySchema = z.object({
  id: z.coerce.number().int().optional(),
  name: z.string().trim().min(1),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/),
  position: z.coerce.number().int().default(0),
  image: z.string().nullish(),
});

export async function saveCategory(db: Db, input: z.input<typeof categorySchema>): Promise<number> {
  const c = categorySchema.parse(input);
  if (c.id) {
    await db.query("update categories set name=$2, slug=$3, position=$4, image=$5 where id=$1", [c.id, c.name, c.slug, c.position, c.image ?? null]);
    return c.id;
  }
  const [r] = await db.query<{ id: number }>("insert into categories (name, slug, position, image) values ($1,$2,$3,$4) returning id", [c.name, c.slug, c.position, c.image ?? null]);
  return Number(r.id);
}

export const listCategories = (db: Db) =>
  db.query<{ id: number; name: string; slug: string; position: number; image: string | null; products: number }>(
    "select c.*, (select count(*)::int from category_product cp where cp.category_id = c.id) products from categories c order by position, id");

export const deleteCategory = (db: Db, id: number) => db.query("delete from categories where id = $1", [id]);
