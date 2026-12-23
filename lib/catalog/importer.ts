import { normalizeSku } from "./sku";
import { config } from "@/lib/config";
import { currentStore } from "@/lib/store/site";
import type { Db } from "@/lib/db/sql";
import type { BuiltProduct } from "./builder";

export interface ImportResult { created: number; updated: number; drafted: number; errors: string[] }

/** Varian bernama (lebih dari satu, atau satu dengan nama) disimpan sebagai baris varian. */
export const hasNamedVariants = (p: BuiltProduct) => p.variants.length > 1 || (p.variants.length === 1 && p.variants[0].name !== "");

export function slugify(name: string): string {
  return name.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().slice(0, 80)
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "produk";
}

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");

/** Deskripsi Shopee berupa teks polos: ubah ke paragraf HTML yang aman. */
function toHtml(text: string): string {
  return text.trim().split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>\n")}</p>`).join("\n");
}

async function ensureCategories(db: Db, store: string): Promise<Map<string, number>> {
  let pos = 0;
  for (const [slug, name] of Object.entries(config.categories)) {
    await db.query("insert into categories (slug, name, position, store_id) values ($1, $2, $3, $4) on conflict (store_id, slug) do nothing", [slug, name, pos++, store]);
  }
  const rows = await db.query<{ id: number; slug: string }>("select id, slug from categories where store_id = $1", [store]);
  return new Map(rows.map((r) => [r.slug, Number(r.id)]));
}

async function uniqueSlug(db: Db, name: string, store: string): Promise<string> {
  const base = slugify(name);
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const taken = await db.query("select 1 from products where slug = $1 and store_id = $2", [slug, store]);
    if (!taken.length) return slug;
  }
}

async function saveOne(db: Db, p: BuiltProduct, cats: Map<string, number>, brand: string, store: string): Promise<boolean> {
  const named = hasNamedVariants(p);
  const rgcId = !named && p.variants.length ? `shp-${p.variants[0].shopee_variation_id}` : null;
  const excerpt = p.description.replace(/\s+/g, " ").trim().slice(0, 157) + (p.description.length > 157 ? "..." : "");
  const [existing] = await db.query<{ id: number; badges: string[]; bpom: string | null }>("select id, badges, bpom from products where shopee_id = $1 and store_id = $2", [p.shopee_id, store]);

  let id: number;
  if (!existing) {
    const slug = await uniqueSlug(db, p.name, store);
    const [row] = await db.query<{ id: number }>(
      `insert into products (shopee_id, slug, name, description, excerpt, price, stock, sort_order, status, rgc_id, bpom, badges, sku, brand, store_id)
       values ($1,$2,$3,$4,$5,$6,$7,$8,'publish',$9,$10,$11,$12,$13,$14) returning id`,
      [p.shopee_id, slug, p.name, toHtml(p.description), excerpt, p.price, p.stock, p.sort, rgcId, p.bpom, p.badges, normalizeSku(p.sku), brand, store],
    );
    id = Number(row.id);
  } else {
    id = Number(existing.id);
    // Rating, terjual, Live, dan label manual tidak disentuh; hanya label Clearance yang disinkron.
    const badges = [...new Set([...(existing.badges ?? []).filter((b) => b !== "Clearance"), ...p.badges])];
    await db.query(
      // Urutan (sort_order) tidak ditimpa: diatur admin / mengikuti urutan Populer Shopee.
      `update products set name=$2, description=$3, excerpt=$4, price=$5, stock=$6, status='publish',
       rgc_id=$7, bpom=$8, badges=$9, sku=coalesce(sku, $10), brand=$11, updated_at=now() where id=$1`,
      [id, p.name, toHtml(p.description), excerpt, p.price, p.stock, rgcId, p.bpom !== "" ? p.bpom : existing.bpom, badges, normalizeSku(p.sku), brand],
    );
  }

  const keep: number[] = [];
  for (const [i, v] of (named ? p.variants : []).entries()) {
    const [row] = await db.query<{ id: number }>(
      `insert into product_variants (product_id, name, price, sku, shopee_variation_id, stock, position)
       values ($1,$2,$3,$4,$5,$6,$7)
       on conflict (product_id, shopee_variation_id) do update set product_id=excluded.product_id, name=excluded.name, price=excluded.price,
         sku=excluded.sku, stock=excluded.stock, position=excluded.position
       returning id`,
      [id, v.name !== "" ? v.name : "Standar", v.price || null, normalizeSku(v.sku), v.shopee_variation_id, v.stock, i],
    );
    keep.push(Number(row.id));
  }
  await db.query("delete from product_variants where product_id = $1 and not (id = any($2::bigint[]))", [id, keep]);

  await db.query("delete from category_product where product_id = $1", [id]);
  for (const slug of p.categories) {
    const cid = cats.get(slug);
    if (cid) await db.query("insert into category_product (category_id, product_id) values ($1, $2) on conflict do nothing", [cid, id]);
  }

  const have = new Set((await db.query<{ src_url: string }>("select src_url from product_images where product_id = $1", [id])).map((r) => r.src_url));
  for (const [pos, url] of p.images.entries()) {
    if (!have.has(url)) await db.query("insert into product_images (product_id, src_url, position) values ($1, $2, $3)", [id, url, pos]);
  }
  return !existing;
}

/**
 * Simpan hasil buildCatalog ke database. Produk dicocokkan lewat shopee_id.
 * Foto baru hanya diantrikan (path null); unduh lewat downloadPendingImages.
 * `brand`: brand toko Shopee asal file. Produk brand ini yang tidak ada di file dijadikan draft;
 * produk brand lain tidak disentuh (impor file Amura tidak men-draft produk Reglow).
 */
export async function importCatalog(db: Db, built: BuiltProduct[], brand = "reglow", store: string = currentStore().id): Promise<ImportResult> {
  const cats = await ensureCategories(db, store);
  let created = 0;
  let updated = 0;
  const errors: string[] = [];
  const seen: string[] = [];
  for (const p of built) {
    try {
      (await db.tx((t) => saveOne(t, p, cats, brand, store))) ? created++ : updated++;
      seen.push(p.shopee_id);
    } catch (e) {
      errors.push(`${p.name}: ${(e as Error).message}`);
    }
  }
  const drafted = seen.length
    ? (await db.query(
      "update products set status = 'draft' where shopee_id is not null and not (shopee_id = any($1::text[])) and status = 'publish' and brand = $2 and store_id = $3 returning id",
      [seen, brand, store],
    )).length
    : 0;
  return { created, updated, drafted, errors };
}
