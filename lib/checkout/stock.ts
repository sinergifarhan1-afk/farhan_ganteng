import { currentStore } from "@/lib/store/site";
import type { Db } from "@/lib/db/sql";
import { addLog, setPaymentStatusUnlessPaid } from "./orders";

/** Baris stok yang dipotong untuk satu pesanan: produk ("p") atau varian ("v"). */
export interface StockHold { t: "p" | "v"; id: number; qty: number }
/** orders.stock_hold: {held: [...]} selama stok dipotong, {released: [...]} setelah dikembalikan. */
type HoldState = ({ held: StockHold[] } | { released: StockHold[] }) & { at?: string };

export type ReserveResult = { ok: true; hold: StockHold[] } | { ok: false; id: string; name: string; left: number };

const TABLE = { p: "products", v: "product_variants" } as const;

let colDone = false;
/** Kolom bisa belum ada di server yang belum menjalankan migrasi 20261218000005. */
export async function ensureStockColumn(db: Db): Promise<void> {
  if (colDone) return;
  await db.query("alter table orders add column if not exists stock_hold jsonb");
  colDone = true;
}

/** Baris stok yang berlaku untuk ID checkout: varian dengan stok sendiri, selain itu produknya. */
async function target(db: Db, checkoutId: string): Promise<{ t: "p" | "v"; id: number } | null> {
  const shp = /^shp-(.+)$/.exec(checkoutId);
  if (shp) {
    const [v] = await db.query<{ id: number; stock: number | null; product_id: number }>(
      "select v.id, v.stock, v.product_id from product_variants v join products p on p.id = v.product_id where v.shopee_variation_id = $1 and p.store_id = $2 limit 1", [shp[1], currentStore().id],
    );
    if (!v) return null;
    return v.stock === null ? { t: "p", id: Number(v.product_id) } : { t: "v", id: Number(v.id) };
  }
  const [p] = await db.query<{ id: number }>("select id from products where lower(rgc_id) = lower($1) and store_id = $2 order by id limit 1", [checkoutId, currentStore().id]);
  return p ? { t: "p", id: Number(p.id) } : null;
}

/**
 * Potong stok semua item sekaligus. Jalankan di dalam transaksi: baris dikunci (for update) sehingga dua
 * pesanan bersamaan tidak bisa sama-sama lolos melebihi stok. Stok null = tidak dibatasi, tidak disentuh.
 */
export async function reserveStock(db: Db, items: { id: string; name: string; qty: number }[]): Promise<ReserveResult> {
  const wanted = new Map<string, StockHold & { checkoutId: string; name: string }>();
  for (const it of items) {
    const tg = await target(db, it.id);
    if (!tg) continue;
    const key = `${tg.t}:${tg.id}`;
    const prev = wanted.get(key);
    if (prev) prev.qty += it.qty;
    else wanted.set(key, { ...tg, qty: it.qty, checkoutId: it.id, name: it.name });
  }
  const hold: StockHold[] = [];
  for (const w of wanted.values()) {
    const [row] = await db.query<{ stock: number | null }>(`select stock from ${TABLE[w.t]} where id = $1 for update`, [w.id]);
    if (!row || row.stock === null) continue;
    const left = Number(row.stock);
    if (left < w.qty) return { ok: false, id: w.checkoutId, name: w.name, left: Math.max(0, left) };
    await db.query(`update ${TABLE[w.t]} set stock = stock - $2 where id = $1`, [w.id, w.qty]);
    hold.push({ t: w.t, id: w.id, qty: w.qty });
  }
  return { ok: true, hold };
}

export async function saveHold(db: Db, orderId: number, hold: StockHold[], now: Date): Promise<void> {
  if (hold.length) await db.query("update orders set stock_hold = $2 where id = $1", [orderId, JSON.stringify({ held: hold, at: now.toISOString() } satisfies HoldState)]);
}

/** Ubah status stock_hold dari `from` ke `to` (sekali saja, aman untuk notifikasi ganda); kembalikan isinya. */
async function flip(db: Db, orderId: number, from: "held" | "released", to: "held" | "released"): Promise<StockHold[] | null> {
  const rows = await db.query<{ hold: StockHold[] | string }>(
    `update orders o set stock_hold = jsonb_build_object($3::text, old.stock_hold -> $2::text, 'at', old.stock_hold -> 'at')
       from (select id, stock_hold from orders where id = $1 for update) old
      where o.id = old.id and old.stock_hold ? $2::text
      returning old.stock_hold -> $2::text as hold`,
    [orderId, from, to],
  );
  if (!rows.length) return null;
  const h = rows[0].hold;
  return (typeof h === "string" ? JSON.parse(h) : h) as StockHold[];
}

/** Kembalikan stok pesanan yang gagal/kedaluwarsa. true bila ada stok yang dikembalikan sekarang. */
export async function releaseStock(db: Db, orderId: number, now: Date = new Date()): Promise<boolean> {
  await ensureStockColumn(db);
  const done = await db.tx(async (t) => {
    const hold = await flip(t, orderId, "held", "released");
    if (!hold) return false;
    for (const h of hold) await t.query(`update ${TABLE[h.t]} set stock = stock + $2 where id = $1 and stock is not null`, [h.id, h.qty]);
    return true;
  });
  if (done) await addLog(db, orderId, "Stok dikembalikan karena pesanan tidak dibayar.", now);
  return done;
}

/** Pembayaran masuk setelah stok dilepas: potong lagi (tidak di bawah 0) supaya stok tetap sesuai. */
export async function retakeStock(db: Db, orderId: number, now: Date = new Date()): Promise<boolean> {
  await ensureStockColumn(db);
  const done = await db.tx(async (t) => {
    const hold = await flip(t, orderId, "released", "held");
    if (!hold) return false;
    for (const h of hold) await t.query(`update ${TABLE[h.t]} set stock = greatest(0, stock - $2) where id = $1 and stock is not null`, [h.id, h.qty]);
    return true;
  });
  if (done) await addLog(db, orderId, "Pembayaran masuk setelah stok dilepas: stok dipotong lagi.", now);
  return done;
}

/**
 * Pesanan online yang tetap menunggu bayar setelah batas waktu Midtrans (+ 60 menit jeda) dianggap gagal dan
 * stoknya dikembalikan. Untuk notifikasi expire yang tidak pernah datang.
 */
export async function releaseExpiredHolds(d: { db: Db; now: () => Date; settings: { midtrans_expiry_minutes: number } }): Promise<number> {
  await ensureStockColumn(d.db);
  const now = d.now();
  const cutoff = new Date(now.getTime() - (d.settings.midtrans_expiry_minutes + 60) * 60_000);
  const rows = await d.db.query<{ id: number }>(
    `select id from orders where payment_status = 'pending' and stock_hold ? 'held'
        and coalesce((stock_hold ->> 'at')::timestamptz, created_at) < $1 order by id limit 50`,
    [cutoff.toISOString()],
  );
  let n = 0;
  for (const r of rows) {
    const id = Number(r.id);
    if (!(await setPaymentStatusUnlessPaid(d.db, id, "failed", undefined, now))) continue;
    await addLog(d.db, id, "Batas waktu pembayaran habis.", now);
    n++;
  }
  return n;
}
