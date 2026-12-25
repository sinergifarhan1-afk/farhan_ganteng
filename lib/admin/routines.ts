import { z } from "zod";
import { config } from "@/lib/config";
import { currentStore } from "@/lib/store/site";
import type { Db } from "@/lib/db/sql";

export const routineSchema = z.object({
  id: z.coerce.number().int().optional(),
  name: z.string().trim().min(1),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/),
  desc: z.string().nullish(),
  image: z.string().nullish(),
  position: z.coerce.number().int().default(0),
  concerns: z.array(z.enum(Object.keys(config.concerns) as [string, ...string[]])).default([]),
  types: z.array(z.enum(Object.keys(config.skin_types) as [string, ...string[]])).default([]),
  steps: z.array(z.object({
    product_id: z.coerce.number().int(),
    time: z.enum(["pagi", "malam", "pagi-malam"]),
    step: z.string().trim().min(1),
    core: z.boolean().default(false),
  })).default([]),
});

const here = () => currentStore().id;

export async function saveRoutine(db: Db, input: z.input<typeof routineSchema>): Promise<number> {
  const r = routineSchema.parse(input);
  return db.tx(async (t) => {
    const vals = [r.name, r.slug, r.desc ?? null, r.image ?? null, r.position, r.concerns, r.types];
    let id: number;
    if (r.id) {
      await t.query('update routines set name=$2, slug=$3, "desc"=$4, image=$5, position=$6, concerns=$7, types=$8 where id=$1 and store_id=$9', [r.id, ...vals, here()]);
      id = r.id;
    } else {
      const [row] = await t.query<{ id: number }>('insert into routines (name, slug, "desc", image, position, concerns, types, store_id) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id', [...vals, here()]);
      id = Number(row.id);
    }
    await t.query("delete from routine_steps where routine_id = $1", [id]);
    for (const [i, s] of r.steps.entries()) {
      // Hanya produk toko ini.
      await t.query("insert into routine_steps (routine_id, product_id, time, step, core, position) select $1,$2,$3,$4,$5,$6 where exists (select 1 from products where id = $2 and store_id = $7)", [id, s.product_id, s.time, s.step, s.core, i, here()]);
    }
    return id;
  });
}

export async function getRoutine(db: Db, id: number) {
  const [r] = await db.query<Record<string, unknown> & { id: number }>("select * from routines where id = $1 and store_id = $2", [id, here()]);
  if (!r) return null;
  const steps = await db.query<{ product_id: number; time: string; step: string; core: boolean }>("select product_id, time, step, core from routine_steps where routine_id = $1 order by position, id", [id]);
  return { ...r, steps: steps.map((s) => ({ ...s, product_id: Number(s.product_id) })) };
}

export const listRoutines = (db: Db) =>
  db.query<{ id: number; name: string; steps: number }>("select r.id, r.name, (select count(*)::int from routine_steps s where s.routine_id = r.id) steps from routines r where r.store_id = $1 order by position, id", [here()]);

/** Seperti listRoutines, ditambah deskripsi dan isi langkahnya (daftar di desain admin baru). */
export const listRoutinesWithSteps = (db: Db) =>
  db.query<{ id: number; name: string; desc: string | null; steps: number; step_list: { step: string; product: string; time: string }[] }>(
    `select r.id, r.name, r."desc",
       (select count(*)::int from routine_steps s where s.routine_id = r.id) steps,
       coalesce((select json_agg(json_build_object('step', s.step, 'product', p.name, 'time', s.time) order by s.position, s.id)
         from routine_steps s join products p on p.id = s.product_id where s.routine_id = r.id), '[]'::json) step_list
     from routines r where r.store_id = $1 order by r.position, r.id`, [here()]);

export const deleteRoutine = (db: Db, id: number) => db.query("delete from routines where id = $1 and store_id = $2", [id, here()]);
