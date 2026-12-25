/**
 * Akun pelanggan: login dengan nomor WhatsApp + password untuk melacak pesanan di /akun.
 * Akun dibuat otomatis saat pesanan pertama. Pelanggan membuat password sendiri lewat link pribadi sekali pakai
 * (/akun/atur?t=…) yang dikirim lewat WhatsApp oleh n8n; password tidak pernah dikirim lewat chat.
 * Password disimpan sebagai hash scrypt; sesi berupa token acak yang hanya disimpan hash-nya.
 */
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { Db } from "@/lib/db/sql";
import { storeById } from "@/lib/store/site";
import { ensureCustomerTables } from "./schema";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const SESSION_DAYS = 30;

export interface Customer { id: number; store_id: string; phone: string; name: string; email: string; must_change: boolean; last_login_at: Date | null }

/** Nomor WhatsApp dalam format 62xxxxxxxxxx ('' bila tidak valid). */
export function normalizePhone(raw: unknown): string {
  let d = String(raw ?? "").replace(/\D/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  return /^628\d{7,12}$/.test(d) ? d : "";
}
/** 6281234567890 -> 081234567890 (untuk ditampilkan). */
export const localPhone = (p: string) => (p.startsWith("62") ? "0" + p.slice(2) : p);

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
  const [r] = await db.query<Customer>("select id, store_id, phone, name, email, must_change, last_login_at from customers where store_id = $1 and phone = $2", [store, p]);
  return r ? row(r) : null;
}

/** Akun untuk nomor ini (dibuat bila belum ada). needsSetup = pelanggan belum membuat password sendiri. */
export async function ensureCustomer(db: Db, store: string, phone: string, name: string, now: Date = new Date()) {
  await ensureCustomerTables(db);
  const p = normalizePhone(phone);
  if (!p) throw new Error("Nomor WhatsApp tidak valid.");
  const found = await customerByPhone(db, store, p);
  if (found) return { id: found.id, phone: p, created: false, needsSetup: found.must_change };
  // Password acak yang tidak diketahui siapa pun: akun baru bisa dipakai setelah pelanggan membuat password lewat link.
  const [r] = await db.query<{ id: number }>(
    `insert into customers (store_id, phone, name, password_hash, created_at) values ($1, $2, $3, $4, $5)
     on conflict (store_id, phone) do nothing returning id`,
    [store, p, name.slice(0, 80), await hashPassword(randomBytes(24).toString("base64url")), now.toISOString()],
  );
  if (!r) { // dibuat bersamaan oleh pesanan lain
    const c = await customerByPhone(db, store, p);
    return { id: c!.id, phone: p, created: false, needsSetup: c!.must_change };
  }
  return { id: Number(r.id), phone: p, created: true, needsSetup: true };
}

const LINK_HOURS = 72;
const LINK_DEAD = "Link sudah tidak berlaku. Minta link baru ke CS.";
/** Mengikuti toko pemilik akun, bukan STORE_ID: admin satu toko bisa menindaklanjuti order toko lain. */
const keepsLinks = (store: string) => !!storeById(store).keepSetupLinks;

/**
 * Link pribadi sekali pakai untuk membuat password (berlaku 72 jam). Bawaan: link lama akun ini tidak berlaku lagi.
 * Toko dengan keepSetupLinks: link yang sudah terkirim tetap berlaku, karena pesan bisa terkirim lebih dari sekali
 * (otomatis + CS, order kedua). Semuanya mati begitu password dibuat.
 */
export async function createSetupLink(db: Db, id: number, now: Date = new Date()): Promise<string> {
  await ensureCustomerTables(db);
  const token = randomBytes(32).toString("base64url");
  const [c] = await db.query<{ store_id: string }>("select store_id from customers where id = $1", [id]);
  if (c && keepsLinks(c.store_id)) await db.query("delete from customer_links where customer_id = $1 and expires_at <= $2", [id, now.toISOString()]);
  else await db.query("delete from customer_links where customer_id = $1", [id]);
  await db.query("insert into customer_links (customer_id, token_hash, expires_at, created_at) values ($1, $2, $3, $4)",
    [id, tokenHash(token), new Date(now.getTime() + LINK_HOURS * 3600000).toISOString(), now.toISOString()]);
  return token;
}

/** Pemilik link (untuk ditampilkan di halaman buat password), null bila link salah/kedaluwarsa/sudah dipakai. */
export async function setupLinkCustomer(db: Db, token: string | undefined, now: Date = new Date()): Promise<Customer | null> {
  if (!token || token.length > 100) return null;
  await ensureCustomerTables(db);
  const [r] = await db.query<Customer>(
    `select c.id, c.store_id, c.phone, c.name, c.email, c.must_change, c.last_login_at from customer_links l join customers c on c.id = l.customer_id
      where l.token_hash = $1 and l.expires_at > $2`, [tokenHash(token), now.toISOString()]);
  // Link yang tersisa (mis. dibuat bersamaan dengan penyimpanan password) tidak boleh mengganti password yang sudah dibuat.
  if (!r || (keepsLinks(r.store_id) && !r.must_change)) return null;
  return row(r);
}

/** Simpan password dari link, hapus link, akhiri sesi lama, lalu langsung masuk. */
export async function redeemSetupLink(db: Db, token: string, password: string, now: Date = new Date()): Promise<{ token: string; customer: Customer }> {
  const c = await setupLinkCustomer(db, token, now);
  if (!c) throw new Error(LINK_DEAD);
  const pw = String(password ?? "");
  if (pw.length < 8 || pw.length > 100) throw new Error("Password minimal 8 karakter.");
  // Beberapa link bisa hidup bersamaan: hanya yang pertama menyimpan yang berhasil.
  const [saved] = await db.query<{ id: number }>(
    `update customers set password_hash = $2, must_change = false where id = $1${keepsLinks(c.store_id) ? " and must_change" : ""} returning id`, [c.id, await hashPassword(pw)]);
  if (!saved) throw new Error(LINK_DEAD);
  await db.query("delete from customer_links where customer_id = $1", [c.id]);
  await db.query("delete from customer_sessions where customer_id = $1", [c.id]);
  return { token: await startSession(db, c.id, now), customer: { ...c, must_change: false } };
}

async function startSession(db: Db, id: number, now: Date): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(now.getTime() + SESSION_DAYS * 86400000);
  await db.query("insert into customer_sessions (customer_id, token_hash, expires_at, created_at) values ($1, $2, $3, $4)", [id, tokenHash(token), expires.toISOString(), now.toISOString()]);
  await db.query("update customers set last_login_at = $2 where id = $1", [id, now.toISOString()]);
  await db.query("delete from customer_sessions where customer_id = $1 and expires_at < $2", [id, now.toISOString()]);
  return token;
}

export async function login(db: Db, store: string, phone: string, password: string, now: Date = new Date()): Promise<{ token: string; customer: Customer } | null> {
  await ensureCustomerTables(db);
  const p = normalizePhone(phone);
  if (!p || !password) return null;
  const [r] = await db.query<Customer & { password_hash: string }>(
    "select id, store_id, phone, name, email, must_change, last_login_at, password_hash from customers where store_id = $1 and phone = $2", [store, p]);
  if (!r || !(await checkPassword(String(password).slice(0, 200), r.password_hash))) return null;
  const token = await startSession(db, Number(r.id), now);
  const { password_hash: _h, ...c } = r; // eslint-disable-line @typescript-eslint/no-unused-vars
  return { token, customer: row(c) };
}

export async function sessionCustomer(db: Db, token: string | undefined, now: Date = new Date()): Promise<Customer | null> {
  if (!token || token.length > 100) return null;
  await ensureCustomerTables(db);
  const [r] = await db.query<Customer>(
    `select c.id, c.store_id, c.phone, c.name, c.email, c.must_change, c.last_login_at from customer_sessions s join customers c on c.id = s.customer_id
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

/** Edit profil pelanggan: nama (2–60 huruf) dan email opsional. Nomor WhatsApp tidak bisa diubah (dipakai untuk masuk). */
export async function updateProfile(db: Db, id: number, input: { name?: unknown; email?: unknown }): Promise<{ name: string; email: string }> {
  await ensureCustomerTables(db);
  const name = String(input.name ?? "").replace(/\s+/g, " ").trim();
  const email = String(input.email ?? "").trim().toLowerCase();
  if (Array.from(name).length < 2 || Array.from(name).length > 60) throw new Error("Nama 2–60 karakter.");
  if (email && (email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) throw new Error("Format email tidak valid.");
  await db.query("update customers set name = $2, email = $3 where id = $1", [id, name, email]);
  return { name, email };
}
