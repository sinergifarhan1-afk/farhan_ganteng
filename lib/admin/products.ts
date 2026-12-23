import { z } from "zod";
import type { Db } from "@/lib/db/sql";
import { BRAND_IDS, currentStore, type Brand } from "@/lib/store/site";

const int = (min = 0) => z.coerce.number().int().min(min);
const optInt = z.preprocess((v) => (v === "" || v === undefined ? null : v), z.coerce.number().int().min(0).nullable());

export const productSchema = z.object({
  id: z.coerce.number().int().optional(),
  name: z.string().trim().min(1, "Nama wajib diisi").max(255),
  slug: z.string().trim().min(1).max(255).regex(/^[a-z0-9-]+$/, "Slug hanya huruf kecil, angka, dan tanda -"),
  status: z.enum(["publish", "draft"]),
  brand: z.enum(BRAND_IDS as [Brand, ...Brand[]]).default("reglow"),
  title: z.string().trim().max(60).nullish(),
  excerpt: z.string().nullish(),
  description: z.string().nullish(),
  price: int(),
  price_original: int().default(0),
  stock: optInt.default(null),
  weight: optInt.default(null),
  flash_price: int().default(0),
  flash_end: z.preprocess((v) => (v === "" ? null : v), z.coerce.date().nullable()).default(null),
  bpom: z.string().nullish(),
  sku: z.string().trim().nullish().transform((v) => v || null),
  // ID checkout: dirapikan jadi huruf kecil; hanya huruf kecil, angka, - dan _ (sama dengan yang dibaca halaman checkout).
  rgc_id: z.string().nullish()
    .transform((v) => (v ?? "").trim().toLowerCase() || null)
    .refine((v) => v === null || /^[a-z0-9_-]+$/.test(v), "ID checkout hanya boleh huruf kecil, angka, tanda - dan _ (tanpa spasi atau titik)."),
  rating: z.coerce.number().min(0).max(5).default(0),
  sold: int().default(0),
  badges: z.array(z.string().trim().min(1)).default([]),
  favorite: z.boolean().default(false),
  live: z.boolean().default(false),
  live_order: z.coerce.number().int().default(0),
  sort_order: z.coerce.number().int().default(0),
  categories: z.array(z.coerce.number().int()).default([]),
  variants: z.array(z.object({
    id: z.coerce.number().int().optional(),
    name: z.string().trim().min(1, "Nama varian wajib diisi"),
    price: optInt.default(null),
    stock: optInt.default(null),
    weight: optInt.default(null),
    sku: z.string().nullish(),
    shopee_variation_id: z.string().trim().nullish().transform((v) => v || null),
  })).default([]),
  images: z.array(z.string().min(1)).default([]),
});
export type ProductInput = z.input<typeof productSchema>;

/** Simpan produk (baru atau ubah) beserta varian, kategori, dan urutan foto. Mengembalikan id. */
export async function saveProduct(db: Db, input: ProductInput, store: string = currentStore().id): Promise<number> {
  const p = productSchema.parse(input);
  return db.tx(async (t) => {
    if (p.id) {
      const [own] = await t.query("select 1 from products where id = $1 and store_id = $2", [p.id, store]);
      if (!own) throw new Error("Produk tidak ditemukan di toko ini.");
    }
    const dup = await t.query("select 1 from products where store_id = $3 and slug = $1 and id <> coalesce($2, -1)", [p.slug, p.id ?? null, store]);
    if (dup.length) throw new Error("Slug sudah dipakai produk lain.");
    // Kode kembar akan saling menimpa di checkout: tolak di sini dengan pesan yang jelas.
    if (p.rgc_id) {
      const [other] = await t.query<{ name: string }>("select name from products where store_id = $3 and lower(rgc_id) = $1 and id <> coalesce($2, -1) limit 1", [p.rgc_id, p.id ?? null, store]);
      if (other) throw new Error(`ID checkout "${p.rgc_id}" sudah dipakai produk "${other.name}".`);
    }
    const shopeeIds = p.variants.map((v) => v.shopee_variation_id).filter((v): v is string => !!v);
    const seen = new Set<string>();
    for (const sid of shopeeIds) {
      if (seen.has(sid)) throw new Error(`ID variasi Shopee "${sid}" dipakai dua kali di produk ini.`);
      seen.add(sid);
    }
    if (shopeeIds.length) {
      const [other] = await t.query<{ name: string; sid: string }>(
        `select p.name, v.shopee_variation_id sid from product_variants v join products p on p.id = v.product_id
          where p.store_id = $3 and v.shopee_variation_id = any($1::text[]) and v.product_id <> coalesce($2, -1) limit 1`, [shopeeIds, p.id ?? null, store]);
      if (other) throw new Error(`ID variasi Shopee "${other.sid}" sudah dipakai produk "${other.name}".`);
    }
    const cols = ["name", "title", "slug", "status", "brand", "excerpt", "description", "price", "price_original", "stock", "weight", "flash_price", "flash_end", "bpom", "sku", "rgc_id", "rating", "sold", "badges", "favorite", "live", "live_order", "sort_order"] as const;
    const vals = cols.map((c) => (p as Record<string, unknown>)[c] ?? null);
    let id: number;
    if (p.id) {
      await t.query(`update products set ${cols.map((c, i) => `${c} = $${i + 2}`).join(", ")}, updated_at = now() where id = $1`, [p.id, ...vals]);
      id = p.id;
    } else {
      const [r] = await t.query<{ id: number }>(`insert into products (${cols.join(", ")}, store_id) values (${cols.map((_, i) => `$${i + 1}`).join(", ")}, $${cols.length + 1}) returning id`, [...vals, store]);
      id = Number(r.id);
    }

    const keep: number[] = [];
    for (const [i, v] of p.variants.entries()) {
      if (v.id) {
        await t.query("update product_variants set name=$3, price=$4, stock=$5, sku=$6, shopee_variation_id=$7, position=$8, weight=$9 where id=$1 and product_id=$2",
          [v.id, id, v.name, v.price, v.stock, v.sku ?? null, v.shopee_variation_id, i, v.weight]);
        keep.push(v.id);
      } else {
        const [r] = await t.query<{ id: number }>("insert into product_variants (product_id, name, price, stock, sku, shopee_variation_id, position, weight) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id",
          [id, v.name, v.price, v.stock, v.sku ?? null, v.shopee_variation_id, i, v.weight]);
        keep.push(Number(r.id));
      }
    }
    await t.query("delete from product_variants where product_id = $1 and not (id = any($2::bigint[]))", [id, keep]);

    await t.query("delete from category_product where product_id = $1", [id]);
    // Hanya kategori milik toko ini.
    for (const c of p.categories) await t.query("insert into category_product select id, $2 from categories where id = $1 and store_id = $3 on conflict do nothing", [c, id, store]);

    // Foto: path tersimpan diurutkan ulang; yang tidak ada di daftar dihapus (antrian foto Shopee tetap).
    await t.query("delete from product_images where product_id = $1 and path is not null and not (path = any($2::text[]))", [id, p.images]);
    for (const [pos, path] of p.images.entries()) {
      const upd = await t.query("update product_images set position = $3 where product_id = $1 and path = $2 returning id", [id, path, pos]);
      if (!upd.length) await t.query("insert into product_images (product_id, path, position) values ($1, $2, $3)", [id, path, pos]);
    }
    return id;
  });
}

export async function getProductForEdit(db: Db, id: number, store: string = currentStore().id) {
  const [p] = await db.query<Record<string, unknown> & { id: number }>("select * from products where id = $1 and store_id = $2", [id, store]);
  if (!p) return null;
  const variants = await db.query<{ id: number; name: string; price: number | null; stock: number | null; weight: number | null; sku: string | null; shopee_variation_id: string | null }>(
    "select id, name, price, stock, weight, sku, shopee_variation_id from product_variants where product_id = $1 order by position, id", [id]);
  const cats = await db.query<{ category_id: number }>("select category_id from category_product where product_id = $1", [id]);
  const images = await db.query<{ path: string }>("select path from product_images where product_id = $1 and path is not null order by position, id", [id]);
  return {
    ...(p as ProductInput & { id: number; rating: number | string; sold: number; stock: number | null }),
    variants: variants.map((v) => ({ ...v, id: Number(v.id) })),
    categories: cats.map((c) => Number(c.category_id)),
    images: images.map((i) => i.path),
  };
}

export async function listProducts(db: Db, o: { q?: string; status?: string; category?: number; brand?: string; store?: string } = {}) {
  return db.query<{ id: number; name: string; brand: string; price: number; stock: number | null; sold: number; rating: string; status: string; live: boolean; image: string | null; pending_images: number }>(
    `select p.id, p.name, p.brand, p.price, p.stock, p.sold, p.rating, p.status, p.live,
       (select path from product_images i where i.product_id = p.id and path is not null order by position, id limit 1) image,
       (select count(*)::int from product_images i where i.product_id = p.id and path is null and attempts < 2) pending_images
     from products p
     where p.store_id = $5 and ($1::text is null or p.name ilike '%' || $1 || '%')
       and ($2::text is null or p.status = $2)
       and ($3::bigint is null or exists (select 1 from category_product cp where cp.product_id = p.id and cp.category_id = $3))
       and ($4::text is null or p.brand = $4)
     order by p.sort_order, p.id`,
    [o.q || null, o.status || null, o.category ?? null, o.brand || null, o.store ?? currentStore().id],
  );
}

export async function deleteProducts(db: Db, ids: number[], store: string = currentStore().id): Promise<void> {
  await db.query("delete from products where id = any($1::bigint[]) and store_id = $2", [ids, store]);
}
