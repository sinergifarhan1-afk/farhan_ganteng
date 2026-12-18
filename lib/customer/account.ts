/**
 * Akun pelanggan: login dengan nomor WhatsApp + password untuk melacak pesanan di /akun.
 * Akun dibuat otomatis saat pesanan pertama (password awal dikirim lewat WhatsApp oleh n8n).
 * Password disimpan sebagai hash scrypt; sesi berupa token acak yang hanya disimpan hash-nya.
 */
import { createHash, randomBytes, randomInt, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { Db } from "@/lib/db/sql";
import { ensureCustomerTables } from "./schema";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const SESSION_DAYS = 30;
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";

export interface Customer { id: number; store_id: string; phone: string; name: string; must_change: boolean; last_login_at: Date | null }

/** Nomor WhatsApp dalam format 62xxxxxxxxxx ('' bila tidak valid). */
export function normalizePhone(raw: unknown): string {
  let d = String(raw ?? "").replace(/\D/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  return /^628\d{7,12}$/.test(d) ? d : "";
}
/** 6281234567890 -> 081234567890 (untuk ditampilkan). */
export const localPhone = (p: string) => (p.startsWith("62") ? "0" + p.slice(2) : p);

export function newPassword(): string {
  let s = "";
  for (let i = 0; i < 8; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}
async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, 32);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}
async function checkPassword(pw: string, stored: string): Promise<boolean> {
  const [alg, salt, key] = stored.split("$");
  if (alg !== "scrypt" || !salt || !key) return false;
  const want = Buffer.from(key, "base64");
  const got = await scrypt(pw, Buffer.from(salt, "base64"), want.length);
  return got.length === want.length && timingSafeEqual(got, want);
}
const tokenHash = (t: string) => createHash("sha256").update(t).digest("hex");
const row = (r: Customer & { id: number | string }): Customer => ({ ...r, id: Number(r.id) });

export async function customerByPhone(db: Db, store: string, phone: string): Promise<Customer | null> {
  await ensureCustomerTables(db);
  const p = normalizePhone(phone);
  if (!p) return null;
  const [r] = await db.query<Customer>("select id, store_id, phone, name, must_change, last_login_at from customers where store_id = $1 and phone = $2", [store, p]);
  return r ? row(r) : null;
}

/** Akun untuk nomor ini (dibuat bila belum ada). password berisi password awal hanya untuk akun baru. */
export async function ensureCustomer(db: Db, store: string, phone: string, name: string, now: Date = new Date()) {
  await ensureCustomerTables(db);
  const p = normalizePhone(phone);
  if (!p) throw new Error("Nomor WhatsApp tidak valid.");
  const found = await customerByPhone(db, store, p);
  if (found) return { id: found.id, phone: p, created: false, password: null as string | null };
  const password = newPassword();
  const [r] = await db.query<{ id: number }>(
    `insert into customers (store_id, phone, name, password_hash, created_at) values ($1, $2, $3, $4, $5)
     on conflict (store_id, phone) do nothing returning id`,
    [store, p, name.slice(0, 80), await hashPassword(password), now.toISOString()],
  );
  if (!r) { // dibuat bersamaan oleh pesanan lain
    const c = await customerByPhone(db, store, p);
    return { id: c!.id, phone: p, created: false, password: null };
  }
  return { id: Number(r.id), phone: p, created: true, password };
}

/** Password baru (lupa password / kirim ulang akses). Semua sesi lama diakhiri. */
export async function resetPassword(db: Db, id: number): Promise<string> {
  await ensureCustomerTables(db);
  const password = newPassword();
  await db.query("update customers set password_hash = $2, must_change = true where id = $1", [id, await hashPassword(password)]);
  await db.query("delete from customer_sessions where customer_id = $1", [id]);
  return password;
}

export async function login(db: Db, store: string, phone: string, password: string, now: Date = new Date()): Promise<{ token: string; customer: Customer } | null> {
  await ensureCustomerTables(db);
  const p = normalizePhone(phone);
  if (!p || !password) return null;
  const [r] = await db.query<Customer & { password_hash: string }>(
    "select id, store_id, phone, name, must_change, last_login_at, password_hash from customers where store_id = $1 and phone = $2", [store, p]);
  if (!r || !(await checkPassword(String(password).slice(0, 200), r.password_hash))) return null;
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(now.getTime() + SESSION_DAYS * 86400000);
  await db.query("insert into customer_sessions (customer_id, token_hash, expires_at, created_at) values ($1, $2, $3, $4)", [r.id, tokenHash(token), expires.toISOString(), now.toISOString()]);
  await db.query("update customers set last_login_at = $2 where id = $1", [r.id, now.toISOString()]);
  await db.query("delete from customer_sessions where customer_id = $1 and expires_at < $2", [r.id, now.toISOString()]);
  const { password_hash: _h, ...c } = r; // eslint-disable-line @typescript-eslint/no-unused-vars
  return { token, customer: row(c) };
}

export async function sessionCustomer(db: Db, token: string | undefined, now: Date = new Date()): Promise<Customer | null> {
  if (!token || token.length > 100) return null;
  await ensureCustomerTables(db);
  const [r] = await db.query<Customer>(
    `select c.id, c.store_id, c.phone, c.name, c.must_change, c.last_login_at from customer_sessions s join customers c on c.id = s.customer_id
      where s.token_hash = $1 and s.expires_at > $2`, [tokenHash(token), now.toISOString()]);
  return r ? row(r) : null;
}

export async function logout(db: Db, token: string | undefined): Promise<void> {
  if (!token) return;
  await ensureCustomerTables(db);
  await db.query("delete from customer_sessions where token_hash = $1", [tokenHash(token)]);
}

export async function changePassword(db: Db, id: number, oldPw: string, newPw: string): Promise<void> {
  await ensureCustomerTables(db);
  const [r] = await db.query<{ password_hash: string }>("select password_hash from customers where id = $1", [id]);
  if (!r || !(await checkPassword(String(oldPw ?? "").slice(0, 200), r.password_hash))) throw new Error("Password lama salah.");
  const pw = String(newPw ?? "");
  if (pw.length < 8 || pw.length > 100) throw new Error("Password baru minimal 8 karakter.");
  await db.query("update customers set password_hash = $2, must_change = false where id = $1", [id, await hashPassword(pw)]);
}

export interface CustomerOrder {
  id: number; order_code: string; created_at: Date; items: unknown; total: number; subtotal: number; shipping_cost: number;
  voucher_product: number; voucher_shipping: number; service_fee: number; payment_status: string; payment_type: string; paid_at: Date | null;
  courier_label: string; resi: string; shipping_status: string; lincah_order_id: string; customer_name: string; address: string; district_label: string;
}

/** Pesanan dengan nomor WhatsApp yang sama di toko ini (0812… dan 62812… dianggap sama), terbaru dulu. */
export async function customerOrders(db: Db, store: string, phone: string, limit = 50): Promise<CustomerOrder[]> {
  const p = normalizePhone(phone);
  if (!p) return [];
  const local = localPhone(p);
  const rows = await db.query<CustomerOrder>(
    `select id, order_code, created_at, items, total, subtotal, shipping_cost, voucher_product, voucher_shipping, service_fee,
            payment_status, payment_type, paid_at, courier_label, resi, shipping_status, lincah_order_id, customer_name, address, district_label
       from orders where coalesce(nullif(store_id, ''), 'reglow') = $1
        and regexp_replace(customer_phone, '\\D', '', 'g') in ($2, $3)
      order by created_at desc limit ${Math.max(1, Math.min(200, limit))}`,
    [store, p, local],
  );
  return rows.map((o) => ({ ...o, id: Number(o.id), total: Number(o.total), subtotal: Number(o.subtotal), shipping_cost: Number(o.shipping_cost),
    voucher_product: Number(o.voucher_product), voucher_shipping: Number(o.voucher_shipping), service_fee: Number(o.service_fee) }));
}
