import { z } from "zod";
import type { Db } from "@/lib/db/sql";

export const categorySchema = z.object({
  id: z.coerce.number().int().optional(),
  name: z.string().trim().min(1),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/),
  position: z.coerce.number().int().default(0),
  image: z.string().nullish(),
  banner: z.string().nullish(),
  home: z.boolean().optional(),
});

const ensured = new WeakSet<Db>();
/** Kolom banner/home ditambahkan sendiri bila migrasinya belum dijalankan di database. */
async function ensureColumns(db: Db): Promise<void> {
  if (ensured.has(db)) return;
  await db.query("alter table categories add column if not exists banner text");
  await db.query("alter table categories add column if not exists home boolean not null default false");
  ensured.add(db);
}

export async function saveCategory(db: Db, input: z.input<typeof categorySchema>): Promise<number> {
  const c = categorySchema.parse(input);
  await ensureColumns(db);
  const vals = [c.name, c.slug, c.position, c.image ?? null, c.banner ?? null, c.home ?? false];
  if (c.id) {
    await db.query("update categories set name=$2, slug=$3, position=$4, image=$5, banner=$6, home=$7 where id=$1", [c.id, ...vals]);
    return c.id;
  }
  const [r] = await db.query<{ id: number }>("insert into categories (name, slug, position, image, banner, home) values ($1,$2,$3,$4,$5,$6) returning id", vals);
  return Number(r.id);
}

export const listCategories = (db: Db) =>
  db.query<{ id: number; name: string; slug: string; position: number; image: string | null; banner?: string | null; home?: boolean; products: number }>(
    "select c.*, (select count(*)::int from category_product cp where cp.category_id = c.id) products from categories c order by position, id");

export const deleteCategory = (db: Db, id: number) => db.query("delete from categories where id = $1", [id]);
