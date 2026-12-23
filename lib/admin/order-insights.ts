/**
 * Panel kanan halaman Admin → Order: omzet (transfer vs COD), status order, ringkasan, dan produk terlaris
 * untuk bulan ini / 7 hari / 30 hari terakhir. Order "closing" = lunas + COD. Tanggal menurut WIB (UTC+7).
 */
import { currentStore } from "@/lib/store/site";
import type { Db } from "@/lib/db/sql";

const WIB = 7 * 3600_000;
const DAY = 86400_000;
export const RANGES = { month: "Bulan ini", "7d": "7 hari", "30d": "30 hari" } as const;
export type Range = keyof typeof RANGES;

export interface OrderInsights {
  range: Range;
  receipt: { revenue: number; orders: number; transfer: { revenue: number; orders: number }; cod: { revenue: number; orders: number } };
  status: { total: number; paid: number; cod: number; pending: number; failed: number };
  overview: { avgOrder: number; revenue: number; newCustomers: number; itemsPerOrder: number; shippedPct: number; pendingPct: number };
  topSellers: { name: string; qty: number; image: string }[];
}

export function rangeStart(now: Date, range: Range): number {
  const t = now.getTime();
  if (range === "month") {
    const w = new Date(t + WIB);
    return Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), 1) - WIB;
  }
  const today = Math.floor((t + WIB) / DAY) * DAY - WIB;
  return today - (range === "7d" ? 6 : 29) * DAY;
}

export async function orderInsights(db: Db, now: Date, o: { store?: string; range?: Range; mediaUrl?: (p: string) => string }): Promise<OrderInsights> {
  const range: Range = o.range && o.range in RANGES ? o.range : "month";
  const store = o.store || null;
  const from = new Date(rangeStart(now, range)).toISOString();
  const to = new Date(now.getTime() + 1).toISOString();
  const p = [from, to, store];
  const W = "created_at >= $1 and created_at < $2 and ($3::text is null or store_id = $3)";

  const [s] = await db.query<Record<string, string>>(
    `select count(*) total,
            count(*) filter (where payment_status = 'paid') paid,
            count(*) filter (where payment_status = 'cod') cod,
            count(*) filter (where payment_status = 'pending') pending,
            count(*) filter (where payment_status in ('failed', 'refunded')) failed,
            coalesce(sum(total) filter (where payment_status = 'paid'), 0) rev_paid,
            coalesce(sum(total) filter (where payment_status = 'cod'), 0) rev_cod,
            count(*) filter (where payment_status in ('paid', 'cod') and coalesce(resi, '') <> '') shipped
       from orders where ${W}`, p);
  const num = (k: string) => Number(s[k] ?? 0);
  const closing = num("paid") + num("cod");
  const revenue = num("rev_paid") + num("rev_cod");

  // Berurutan: koneksi pooler dan PGlite tidak suka query paralel di satu koneksi.
  const [nc] = await db.query<{ n: string }>(
    `select count(*) n from (
       select customer_phone, min(created_at) first from orders
        where payment_status in ('paid', 'cod') and ($3::text is null or store_id = $3) group by customer_phone
     ) f where first >= $1 and first < $2`, p);
  const items = await db.query<{ id: string; name: string; qty: string }>(
    `select it->>'id' id, max(it->>'name') name, sum((it->>'qty')::numeric) qty
       from orders, jsonb_array_elements(items) it
      where payment_status in ('paid', 'cod') and ${W}
      group by it->>'id' order by qty desc, name limit 5`, p);
  const totalQty = (await db.query<{ q: string }>(
    `select coalesce(sum((it->>'qty')::numeric), 0) q from orders, jsonb_array_elements(items) it where payment_status in ('paid', 'cod') and ${W}`, p))[0].q;

  const imgs = o.mediaUrl ? await itemImages(db, items.map((i) => i.id), o.mediaUrl) : new Map<string, string>();
  const img = (id: string) => imgs.get(id) ?? "";

  return {
    range,
    receipt: { revenue, orders: closing, transfer: { revenue: num("rev_paid"), orders: num("paid") }, cod: { revenue: num("rev_cod"), orders: num("cod") } },
    status: { total: num("total"), paid: num("paid"), cod: num("cod"), pending: num("pending"), failed: num("failed") },
    overview: {
      avgOrder: closing ? Math.round(revenue / closing) : 0,
      revenue,
      newCustomers: Number(nc.n),
      itemsPerOrder: closing ? Math.round((Number(totalQty) / closing) * 10) / 10 : 0,
      shippedPct: closing ? Math.round((num("shipped") / closing) * 100) : 0,
      pendingPct: num("total") ? Math.round((num("pending") / num("total")) * 100) : 0,
    },
    topSellers: items.map((i) => ({ name: i.name, qty: Number(i.qty), image: img(i.id) })),
  };
}

/**
 * ID item order → URL foto pertama produknya di katalog.
 * ID item = "shp-<shopee_variation_id>" (varian) atau products.rgc_id (produk tanpa varian).
 */
export async function itemImages(db: Db, ids: string[], mediaUrl: (p: string) => string): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return out;
  const rows = await db.query<{ item: string; path: string | null }>(
    `with m as (
       select p.rgc_id item, p.id product_id from products p where p.rgc_id = any($1::text[]) and p.store_id = $2
       union
       select 'shp-' || v.shopee_variation_id, v.product_id from product_variants v join products p on p.id = v.product_id
        where 'shp-' || v.shopee_variation_id = any($1::text[]) and p.store_id = $2
     )
     select m.item, (select path from product_images i where i.product_id = m.product_id and path is not null order by position, id limit 1) path from m`,
    [uniq, currentStore().id]).catch(() => []);
  for (const r of rows) if (r.path && !out.has(r.item)) out.set(r.item, mediaUrl(r.path));
  return out;
}
