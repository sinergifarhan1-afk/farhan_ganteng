import { refundPoints } from "@/lib/customer/points";
import { randomInt } from "node:crypto";
import type { Db } from "@/lib/db/sql";
import { releaseStock } from "./stock";

export type PaymentStatus = "pending" | "paid" | "cod" | "failed" | "refunded";

export interface OrderItem { id: string; name: string; price: number; qty: number; weight: number; sku?: string }

export interface NewOrder {
  order_code: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  address: string;
  district_code: string;
  district_label: string;
  note: string;
  items: OrderItem[];
  subtotal: number;
  shipping_cost: number;
  service_fee: number;
  /** Biaya lainnya (Rp). Kolom bisa belum ada di server lama: undefined. */
  other_fee?: number;
  /** Poin yang dipakai menukar produk. Kolom bisa belum ada: undefined. */
  points_used?: number;
  voucher_product: number;
  voucher_shipping: number;
  total: number;
  courier: string;
  courier_service: string;
  courier_label: string;
  payment_status: PaymentStatus;
  utm: Record<string, string>;
  tracking: Record<string, unknown>;
  /** Toko asal order (STORE_ID). Kosong = 'reglow'. */
  store_id?: string;
}

export interface OrderRow extends NewOrder {
  id: number;
  payment_type: string;
  snap_token: string;
  paid_at: Date | null;
  lincah_order_id: string;
  lincah_no_order: string;
  resi: string;
  shipping_status: string;
  log: string;
  last_polled_at: Date | null;
  ship_claimed_at: Date | null;
  /** Info VA (Core API). Kolom bisa belum ada di server lama: undefined. */
  payment_info?: Record<string, unknown> | null;
  /** Waktu CS mengirim akses akun lewat WhatsApp (Follow Up Akun). Kolom bisa belum ada: undefined. */
  access_sent_at?: Date | null;
  created_at: Date;
  updated_at: Date;
}

const NUM = ["id", "subtotal", "shipping_cost", "service_fee", "voucher_product", "voucher_shipping", "total"] as const;
const JSONB = new Set(["items", "utm", "tracking"]);

/** bigint dari Postgres bisa datang sebagai string: samakan jadi number. */
function row(r: Record<string, unknown> | undefined): OrderRow | null {
  if (!r) return null;
  const o = { ...r } as Record<string, unknown>;
  for (const k of NUM) o[k] = Number(o[k]);
  for (const k of ["other_fee", "points_used"]) if (o[k] !== undefined && o[k] !== null) o[k] = Number(o[k]);
  return o as unknown as OrderRow;
}

function jakartaParts(d: Date) {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(d);
  const g = (t: string) => f.find((p) => p.type === t)!.value;
  return { y: g("year"), m: g("month"), d: g("day"), h: g("hour"), i: g("minute"), s: g("second") };
}

/** Waktu WIB "YYYY-MM-DD HH:mm:ss". */
export function wibStamp(d: Date): string {
  const p = jakartaParts(d);
  return `${p.y}-${p.m}-${p.d} ${p.h}:${p.i}:${p.s}`;
}

const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const rand6 = () => Array.from({ length: 6 }, () => ALPHA[randomInt(ALPHA.length)]).join("");

/**
 * Kode order: <awalan>-yymmdd-XXXXXX (tanggal WIB). Awalan per toko (RGI reglowindonesia.com, CCK bydokshin.com),
 * beda dari RGL milik reglowofficial.com, karena semuanya memakai akun Midtrans yang sama.
 */
export function newOrderCode(now: Date, rand: () => string = rand6, prefix = "RGI"): string {
  const p = jakartaParts(now);
  return `${prefix}-${p.y.slice(2)}${p.m}${p.d}-${rand()}`;
}

const COLS = [
  "order_code", "customer_name", "customer_phone", "customer_email", "address", "district_code", "district_label", "note", "items",
  "subtotal", "shipping_cost", "service_fee", "voucher_product", "voucher_shipping", "total", "courier", "courier_service", "courier_label",
  "payment_status", "utm", "tracking", "store_id",
] as const;

const ph = (k: string, i: number) => (JSONB.has(k) ? `$${i}::text::jsonb` : `$${i}`);
const val = (k: string, v: unknown) =>
  JSONB.has(k) ? JSON.stringify(v ?? (k === "items" ? [] : {})) : k === "store_id" ? (v || "reglow") : v;

export async function createOrder(db: Db, o: NewOrder): Promise<OrderRow> {
  // Kolom other_fee hanya disebut bila ada biaya lainnya: database yang belum dimigrasi tetap bisa menerima order.
  const cols: (keyof NewOrder)[] = [...COLS];
  if (Number(o.other_fee) > 0) cols.push("other_fee");
  if (Number(o.points_used) > 0) cols.push("points_used");
  const [r] = await db.query(
    `insert into orders (${cols.join(", ")}) values (${cols.map((k, i) => ph(k, i + 1)).join(", ")}) returning *`,
    cols.map((k) => val(k, o[k])),
  );
  return row(r)!;
}

export async function getOrder(db: Db, id: number): Promise<OrderRow | null> {
  return row((await db.query("select * from orders where id = $1", [id]))[0]);
}

export async function getOrderByCode(db: Db, code: string): Promise<OrderRow | null> {
  if (!code) return null;
  return row((await db.query("select * from orders where order_code = $1", [code]))[0]);
}

export async function getOrderByLincah(db: Db, lincahId: string, noOrder: string): Promise<OrderRow | null> {
  if (lincahId) {
    const r = row((await db.query("select * from orders where lincah_order_id = $1", [lincahId]))[0]);
    if (r) return r;
  }
  if (noOrder) return row((await db.query("select * from orders where lincah_no_order = $1", [noOrder]))[0]);
  return null;
}

const UPDATABLE = new Set([
  "payment_status", "payment_type", "snap_token", "paid_at", "lincah_order_id", "lincah_no_order", "resi", "shipping_status", "last_polled_at",
]);

export type OrderPatch = Partial<Pick<OrderRow,
  "payment_status" | "payment_type" | "snap_token" | "paid_at" | "lincah_order_id" | "lincah_no_order" | "resi" | "shipping_status" | "last_polled_at">>;

export async function updateOrder(db: Db, id: number, patch: OrderPatch): Promise<void> {
  const keys = Object.keys(patch).filter((k) => UPDATABLE.has(k));
  if (!keys.length) return;
  await db.query(
    `update orders set ${keys.map((k, i) => `${k} = $${i + 2}`).join(", ")}, updated_at = now() where id = $1`,
    [id, ...keys.map((k) => (patch as Record<string, unknown>)[k])],
  );
}

let paymentInfoReady = false;
/** Simpan info pembayaran (nomor VA dll.). Kolom dibuat otomatis bila server belum menjalankan migrasi 20261217000002. */
export async function savePaymentInfo(db: Db, id: number, info: object): Promise<void> {
  if (!paymentInfoReady) {
    await db.query("alter table orders add column if not exists payment_info jsonb not null default '{}'");
    paymentInfoReady = true;
  }
  await db.query("update orders set payment_info = $2::text::jsonb, updated_at = now() where id = $1", [id, JSON.stringify(info)]);
}

export async function addLog(db: Db, id: number, message: string, now: Date = new Date()): Promise<void> {
  await db.query("update orders set log = log || $2, updated_at = now() where id = $1", [id, `[${wibStamp(now)}] ${message}\n`]);
}

export interface OrderQuery { status?: string; search?: string; page?: number; perPage?: number; store?: string }

export async function queryOrders(db: Db, q: OrderQuery): Promise<{ total: number; rows: OrderRow[] }> {
  const where: string[] = ["true"];
  const params: unknown[] = [];
  if (q.status) { params.push(q.status); where.push(`payment_status = $${params.length}`); }
  if (q.store) { params.push(q.store); where.push(`store_id = $${params.length}`); }
  if (q.search) {
    params.push(`%${q.search.replace(/[\\%_]/g, (c) => "\\" + c)}%`);
    const n = params.length;
    where.push(`(order_code ilike $${n} or customer_name ilike $${n} or customer_phone ilike $${n} or resi ilike $${n} or utm::text ilike $${n})`);
  }
  const w = where.join(" and ");
  const perPage = Math.max(1, Math.trunc(q.perPage ?? 30));
  const page = Math.max(1, Math.trunc(q.page ?? 1));
  const [c] = await db.query<{ n: number }>(`select count(*)::int n from orders where ${w}`, params);
  const rows = await db.query(`select * from orders where ${w} order by id desc limit ${perPage} offset ${(page - 1) * perPage}`, params);
  return { total: Number(c.n), rows: rows.map((r) => row(r)!) };
}

/** Jumlah order per status bayar untuk tab filter; kunci "" = semua. */
export async function orderCounts(db: Db, store?: string): Promise<Record<string, number>> {
  const rows = await db.query<{ s: string; n: number }>("select payment_status s, count(*)::int n from orders where $1::text is null or store_id = $1 group by 1", [store || null]);
  const out: Record<string, number> = { "": 0 };
  for (const r of rows) { out[r.s] = Number(r.n); out[""] += Number(r.n); }
  return out;
}

/** Ringkasan 30 hari terakhir untuk kartu statistik admin. "Hari ini" = sejak 00:00 WIB. */
export async function orderStats(db: Db, now: Date, store?: string) {
  const p = jakartaParts(now);
  const today = `${p.y}-${p.m}-${p.d}T00:00:00+07:00`;
  const since = new Date(now.getTime() - 30 * 86400_000).toISOString();
  const [r] = await db.query<Record<string, number | string | null>>(
    `select count(*) filter (where created_at >= $1)::int today,
            count(*) filter (where payment_status = 'paid')::int paid,
            count(*) filter (where payment_status = 'cod')::int cod,
            count(*) filter (where payment_status = 'pending')::int pending,
            coalesce(sum(total) filter (where payment_status in ('paid', 'cod')), 0)::bigint revenue
       from orders where created_at >= $2 and ($3::text is null or store_id = $3)`,
    [today, since, store || null],
  );
  return { today: Number(r.today), paid: Number(r.paid), cod: Number(r.cod), pending: Number(r.pending), revenue: Number(r.revenue) };
}

export async function cacheGet<T = unknown>(db: Db, key: string): Promise<T | null> {
  const [r] = await db.query<{ value: T }>("select value from api_cache where key = $1 and expires_at > now()", [key]);
  return r ? r.value : null;
}

export async function cacheSet(db: Db, key: string, value: unknown, ttlSeconds: number): Promise<void> {
  await db.query(
    `insert into api_cache (key, value, expires_at) values ($1, $2::text::jsonb, now() + make_interval(secs => $3))
     on conflict (key) do update set value = excluded.value, expires_at = excluded.expires_at`,
    [key, JSON.stringify(value), ttlSeconds],
  );
  if (Math.random() < 0.02) await pruneCache(db);
}

/** Batas request per IP dalam jendela waktu tetap. True = boleh lanjut. */
export async function throttle(db: Db, bucket: string, ip: string, limit: number, windowSeconds: number): Promise<boolean> {
  const start = new Date(Math.floor(Date.now() / (windowSeconds * 1000)) * windowSeconds * 1000).toISOString();
  const [r] = await db.query<{ count: number }>(
    `insert into rate_hits (bucket, ip, window_start, count) values ($1, $2, $3, 1)
     on conflict (bucket, ip, window_start) do update set count = rate_hits.count + 1 returning count`,
    [bucket, ip, start],
  );
  if (Math.random() < 0.02) await db.query("delete from rate_hits where window_start < now() - interval '1 day'");
  return Number(r.count) <= limit;
}

/**
 * Ubah status pembayaran ke selain lunas, kecuali order sudah lunas (dicek di SQL, bukan dari baris yang
 * dibaca sebelumnya): notifikasi gagal yang datang terlambat tidak boleh menimpa pembayaran yang berhasil.
 */
export async function setPaymentStatusUnlessPaid(db: Db, id: number, status: Exclude<PaymentStatus, "paid">, paymentType?: string, now: Date = new Date()): Promise<boolean> {
  const rows = paymentType === undefined
    ? await db.query("update orders set payment_status = $2, updated_at = now() where id = $1 and payment_status not in ('paid', $2) returning id", [id, status])
    : await db.query("update orders set payment_status = $2, payment_type = $3, updated_at = now() where id = $1 and payment_status not in ('paid', $2) returning id", [id, status, paymentType]);
  // Pesanan gagal/kedaluwarsa: stok yang ditahan saat pesanan dibuat dikembalikan (sekali saja).
  if (rows.length && status === "failed") {
    await releaseStock(db, id, now);
    await refundPoints(db, id); // pesanan tukar poin batal: poin kembali (sekali)
  }
  return rows.length > 0;
}

/** Kunci singkat di api_cache: true bila berhasil diambil (belum ada / sudah kedaluwarsa). */
export async function cacheClaim(db: Db, key: string, seconds: number): Promise<boolean> {
  const rows = await db.query(
    `insert into api_cache (key, value, expires_at) values ($1, 'true'::jsonb, now() + make_interval(secs => $2))
     on conflict (key) do update set value = excluded.value, expires_at = excluded.expires_at where api_cache.expires_at <= now()
     returning key`,
    [key, seconds],
  );
  return rows.length > 0;
}

/** Buang baris api_cache yang sudah kedaluwarsa lebih dari 1 jam (kunci jeda, cache ongkir lama). */
export async function pruneCache(db: Db): Promise<void> {
  await db.query("delete from api_cache where expires_at < now() - interval '1 hour'");
}
