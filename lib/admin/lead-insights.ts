/**
 * Panel kanan halaman Admin → Calon Pembeli: nilai keranjang yang tertinggal, status tindak lanjut,
 * ringkasan, dan produk yang paling sering ditinggal. Calon pembeli dihitung dari updated_at (terakhir mengisi form).
 */
import type { Db } from "@/lib/db/sql";
import { ensureLeadsTable } from "@/lib/checkout/leads";
import { itemImages, rangeStart, type Range } from "./order-insights";

export interface LeadInsights {
  range: Range;
  value: { total: number; left: number; open: number; contacted: number; ordered: number };
  status: { total: number; open: number; contacted: number; ordered: number };
  overview: { avgCart: number; recoveredPct: number; contactedPct: number; addressPct: number; stale: number };
  topLeft: { name: string; qty: number; image: string }[];
}

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export async function leadInsights(db: Db, now: Date, o: { range?: Range; mediaUrl?: (p: string) => string; store?: string }): Promise<LeadInsights> {
  await ensureLeadsTable(db);
  const range: Range = o.range === "7d" || o.range === "30d" ? o.range : "month";
  const p: (string | null)[] = [new Date(rangeStart(now, range)).toISOString(), new Date(now.getTime() + 1).toISOString(), o.store || null];
  const W = "updated_at >= $1 and updated_at < $2 and ($3::text is null or store_id = $3)";
  const [s] = await db.query<Record<string, string>>(
    `select count(*) total,
            count(*) filter (where status = 'open') open,
            count(*) filter (where status = 'contacted') contacted,
            count(*) filter (where status = 'ordered') ordered,
            coalesce(sum(subtotal), 0) v_total,
            coalesce(sum(subtotal) filter (where status = 'open'), 0) v_open,
            coalesce(sum(subtotal) filter (where status = 'contacted'), 0) v_contacted,
            coalesce(sum(subtotal) filter (where status = 'ordered'), 0) v_ordered,
            count(*) filter (where trim(address) <> '') with_address,
            count(*) filter (where status = 'open' and updated_at < $2::timestamptz - interval '24 hours') stale
       from checkout_leads where ${W}`, p);
  const k = (key: string) => Number(s[key] ?? 0);
  const items = await db.query<{ id: string; name: string; qty: string }>(
    `select it->>'id' id, max(it->>'name') name, sum((it->>'qty')::numeric) qty
       from checkout_leads, jsonb_array_elements(items) it
      where status <> 'ordered' and ${W}
      group by it->>'id' order by qty desc, name limit 5`, p);
  const imgs = o.mediaUrl ? await itemImages(db, items.map((i) => i.id), o.mediaUrl) : new Map<string, string>();

  return {
    range,
    value: { total: k("v_total"), left: k("v_open") + k("v_contacted"), open: k("v_open"), contacted: k("v_contacted"), ordered: k("v_ordered") },
    status: { total: k("total"), open: k("open"), contacted: k("contacted"), ordered: k("ordered") },
    overview: {
      avgCart: k("total") ? Math.round(k("v_total") / k("total")) : 0,
      recoveredPct: pct(k("ordered"), k("total")),
      contactedPct: pct(k("contacted"), k("open") + k("contacted")),
      addressPct: pct(k("with_address"), k("total")),
      stale: k("stale"),
    },
    topLeft: items.map((i) => ({ name: i.name, qty: Number(i.qty), image: imgs.get(i.id) ?? "" })),
  };
}
