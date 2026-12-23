/**
 * Poin pelanggan: tiap Rp1.000 harga produk setelah diskon = 50 poin, masuk saat pesanan Diterima
 * (hanya pesanan sejak tanggal fitur aktif). 1 poin = Rp1 saat menukar produk di checkout (ongkir tetap dibayar).
 * Buku poin di tabel customer_points; saldo = jumlah delta. Satu baris per (order, alasan) agar tidak dobel.
 */
import type { Db } from "@/lib/db/sql";
import { localPhone, normalizePhone } from "./account";
import { orderSteps } from "./view";

export const POINTS_PER_1000 = 50;
export const pointsFor = (amount: number) => Math.floor(Math.max(0, Number(amount) || 0) / 1000) * POINTS_PER_1000;

let tableDone = false;
export async function ensurePointsTable(db: Db): Promise<void> {
  if (tableDone) return;
  await db.query(`create table if not exists customer_points (
    id bigserial primary key, store_id text not null default 'reglow', phone text not null, order_id bigint,
    delta integer not null, reason text not null check (reason in ('earn', 'redeem', 'refund')),
    note text not null default '', created_at timestamptz not null default now())`);
  await db.query("create unique index if not exists customer_points_order_reason on customer_points (order_id, reason) where order_id is not null");
  await db.query("alter table orders add column if not exists points_used bigint not null default 0");
  tableDone = true;
}

const phoneKey = (p: string) => normalizePhone(p) ?? "";

/** Tambahkan poin untuk pesanan yang sudah diterima dan belum diberi poin. Aman dipanggil berulang. */
export async function syncEarnedPoints(db: Db, store: string, phone: string, since: Date | null): Promise<number> {
  const p = phoneKey(phone);
  if (!p || !since) return 0;
  await ensurePointsTable(db);
  const rows = await db.query<{ id: number; created_at: Date; subtotal: string; voucher_product: string; points_used: string; payment_status: string; paid_at: Date | null; resi: string; shipping_status: string; lincah_order_id: string }>(
    `select o.id, o.created_at, o.subtotal, o.voucher_product, coalesce((to_jsonb(o)->>'points_used')::bigint, 0) points_used,
            o.payment_status, o.paid_at, coalesce(o.resi, '') resi, coalesce(o.shipping_status, '') shipping_status, coalesce(o.lincah_order_id, '') lincah_order_id
       from orders o
      where coalesce(nullif(o.store_id, ''), 'reglow') = $1 and regexp_replace(o.customer_phone, '\\D', '', 'g') in ($2, $3)
        and o.created_at >= $4 and o.payment_status in ('paid', 'cod')
        and not exists (select 1 from customer_points c where c.order_id = o.id and c.reason = 'earn')`,
    [store, p, localPhone(p), since.toISOString()]);
  let added = 0;
  for (const o of rows) {
    if (!orderSteps(o).steps.find((s) => s.key === "diterima")?.done) continue;
    const pts = pointsFor(Number(o.subtotal) - Number(o.voucher_product) - Number(o.points_used));
    if (pts <= 0) continue;
    const ins = await db.query(
      `insert into customer_points (store_id, phone, order_id, delta, reason, note) values ($1, $2, $3, $4, 'earn', 'Pesanan diterima')
       on conflict (order_id, reason) where order_id is not null do nothing returning id`,
      [store, p, o.id, pts]);
    if (ins.length) added += pts;
  }
  return added;
}

export async function pointBalance(db: Db, store: string, phone: string): Promise<number> {
  await ensurePointsTable(db);
  const [r] = await db.query<{ s: string }>("select coalesce(sum(delta), 0) s from customer_points where store_id = $1 and phone = $2", [store, phoneKey(phone)]);
  return Number(r.s);
}

export interface PointEntry { reason: "earn" | "redeem" | "refund"; delta: number; order_code: string; created_at: Date }
export async function pointHistory(db: Db, store: string, phone: string, limit = 50): Promise<PointEntry[]> {
  await ensurePointsTable(db);
  const rows = await db.query<PointEntry & { delta: string }>(
    `select c.reason, c.delta, coalesce(o.order_code, '') order_code, c.created_at from customer_points c left join orders o on o.id = c.order_id
      where c.store_id = $1 and c.phone = $2 order by c.created_at desc, c.id desc limit ${Math.max(1, Math.min(200, limit))}`,
    [store, phoneKey(phone)]);
  return rows.map((r) => ({ ...r, delta: Number(r.delta) }));
}

/** Potong poin untuk pesanan tukar poin. false bila saldo kurang. Kunci per nomor agar dua pesanan tidak memakai saldo yang sama. */
export async function redeemPoints(db: Db, store: string, phone: string, orderId: number, amount: number): Promise<boolean> {
  await ensurePointsTable(db);
  return db.tx((t) => redeemPointsIn(t, store, phone, orderId, amount));
}

/** Sama dengan redeemPoints, di dalam transaksi yang sudah berjalan (mis. saat order dibuat). Panggil ensurePointsTable dulu. */
export async function redeemPointsIn(t: Db, store: string, phone: string, orderId: number, amount: number): Promise<boolean> {
  const p = phoneKey(phone);
  if (!p || amount <= 0) return false;
  await t.query("select pg_advisory_xact_lock(hashtext($1))", [`points:${store}:${p}`]);
  const [r] = await t.query<{ s: string }>("select coalesce(sum(delta), 0) s from customer_points where store_id = $1 and phone = $2", [store, p]);
  if (Number(r.s) < amount) return false;
  await t.query("insert into customer_points (store_id, phone, order_id, delta, reason, note) values ($1, $2, $3, $4, 'redeem', 'Tukar poin')", [store, p, orderId, -amount]);
  return true;
}

/** Pesanan tukar poin gagal/kedaluwarsa: kembalikan poinnya (sekali). */
export async function refundPoints(db: Db, orderId: number): Promise<void> {
  await ensurePointsTable(db);
  await db.query(
    `insert into customer_points (store_id, phone, order_id, delta, reason, note)
     select store_id, phone, order_id, -delta, 'refund', 'Pesanan batal, poin dikembalikan' from customer_points where order_id = $1 and reason = 'redeem'
     on conflict (order_id, reason) where order_id is not null do nothing`, [orderId]);
}
