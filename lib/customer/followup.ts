/**
 * Follow up akses akun pelanggan secara manual oleh CS dari dashboard (/admin/follow-up-akun).
 * CS menekan "Kirim WhatsApp": situs membuat pesan siap kirim (link buat password untuk pelanggan baru,
 * atau info login untuk pelanggan yang sudah punya password) lalu membuka WhatsApp CS ke nomor pembeli.
 */
import type { Db } from "@/lib/db/sql";
import { addLog, getOrder } from "@/lib/checkout/orders";
import { createSetupLink, ensureCustomer, localPhone } from "./account";
import { ensureCustomerTables } from "./schema";

export interface FollowupDeps { db: Db; siteUrl: string; storeName: string; site: string; now?: () => Date }

let colDone = false;
/** Kolom penanda "sudah dihubungi" di orders (dibuat otomatis bila migrasi belum dijalankan). */
export async function ensureColumn(db: Db): Promise<void> {
  if (colDone) return;
  await db.query("alter table orders add column if not exists access_sent_at timestamptz");
  colDone = true;
}

export async function followupMessage(d: FollowupDeps, orderId: number): Promise<{ wa_url: string; text: string; has_password: boolean }> {
  const now = (d.now ?? (() => new Date()))();
  await ensureColumn(d.db);
  const o = await getOrder(d.db, orderId);
  if (!o) throw new Error("Order tidak ditemukan.");
  const acc = await ensureCustomer(d.db, String(o.store_id || d.site || "reglow"), o.customer_phone, o.customer_name, now);
  const site = d.siteUrl.replace(/\/$/, "");
  const login = `${site}/akun`;
  const name = (o.customer_name || "Kak").split(" ")[0];
  const text = acc.needsSetup
    ? `Halo Kak ${name}, terima kasih sudah berbelanja di ${d.storeName}. Pesanan ${o.order_code} sudah kami terima.\n\n` +
      `Kakak bisa memantau status pesanan dan nomor resi di akun pelanggan. Silakan buat password lewat link ini (berlaku 3 hari):\n` +
      `${site}/akun/atur?t=${encodeURIComponent(await createSetupLink(d.db, acc.id, now))}\n\n` +
      `Setelah itu masuk di ${login} dengan nomor WhatsApp ${localPhone(acc.phone)} dan password yang Kakak buat.`
    : `Halo Kak ${name}, terima kasih sudah berbelanja lagi di ${d.storeName}. Pesanan ${o.order_code} sudah kami terima.\n\n` +
      `Status pesanan dan nomor resi bisa Kakak pantau di ${login} (masuk dengan nomor WhatsApp ${localPhone(acc.phone)} dan password akun Kakak).`;
  await d.db.query("update orders set access_sent_at = $2 where id = $1", [orderId, now.toISOString()]);
  await addLog(d.db, orderId, `Akses akun dikirim manual via WhatsApp oleh CS (${acc.needsSetup ? "link buat password" : "info login"}).`, now);
  return { wa_url: `https://wa.me/${acc.phone}?text=${encodeURIComponent(text)}`, text, has_password: !acc.needsSetup };
}

export async function markFollowup(db: Db, orderId: number, sent: boolean, now: Date = new Date()): Promise<void> {
  await ensureColumn(db);
  await db.query("update orders set access_sent_at = $2 where id = $1", [orderId, sent ? now.toISOString() : null]);
}

export interface FollowupRow {
  id: number; order_code: string; created_at: Date; customer_name: string; customer_phone: string; total: number;
  payment_status: string; store_id: string; access_sent_at: Date | null; has_account: boolean; has_password: boolean; last_login_at: Date | null;
}

/** Order 30 hari terakhir (kecuali gagal) yang belum / sudah dihubungi, terbaru dulu. */
export async function followupList(db: Db, opt: { sent: boolean; store?: string; search?: string; now?: Date; limit?: number }): Promise<FollowupRow[]> {
  await ensureColumn(db);
  await ensureCustomerTables(db);
  const now = opt.now ?? new Date();
  const since = new Date(now.getTime() - 30 * 86400000).toISOString();
  const params: unknown[] = [since];
  const bind = (v: unknown) => `$${params.push(v)}`;
  const storeSql = opt.store ? `and coalesce(nullif(o.store_id, ''), 'reglow') = ${bind(opt.store)}` : "";
  let searchSql = "";
  if (opt.search) {
    const p = bind(`%${opt.search.replace(/[\\%_]/g, (c) => "\\" + c)}%`);
    searchSql = `and (o.customer_name ilike ${p} or o.customer_phone ilike ${p} or o.order_code ilike ${p})`;
  }
  const rows = await db.query<FollowupRow & { cust_phone: string | null; must_change: boolean | null }>(
    `select o.id, o.order_code, o.created_at, o.customer_name, o.customer_phone, o.total, o.payment_status,
            coalesce(nullif(o.store_id, ''), 'reglow') store_id, o.access_sent_at, c.phone cust_phone, c.must_change, c.last_login_at
       from orders o
       left join customers c on c.store_id = coalesce(nullif(o.store_id, ''), 'reglow')
        and c.phone = case when regexp_replace(o.customer_phone, '\\D', '', 'g') like '0%'
                           then '62' || substr(regexp_replace(o.customer_phone, '\\D', '', 'g'), 2)
                           else regexp_replace(o.customer_phone, '\\D', '', 'g') end
      where o.created_at >= $1 and o.payment_status <> 'failed'
        and (o.access_sent_at is ${opt.sent ? "not null" : "null"})
        ${storeSql} ${searchSql}
      order by o.created_at desc, o.id desc limit ${Math.max(1, Math.min(300, opt.limit ?? 100))}`,
    params,
  );
  return rows.map(({ cust_phone, must_change, ...r }) => ({
    ...r, id: Number(r.id), total: Number(r.total), has_account: !!cust_phone, has_password: !!cust_phone && must_change === false,
  }));
}

/** Jumlah order 30 hari terakhir (kecuali gagal) yang belum / sudah dihubungi. */
export async function followupCounts(db: Db, store: string, now = new Date()): Promise<{ open: number; sent: number }> {
  await ensureColumn(db);
  const [r] = await db.query<{ open: number; sent: number }>(
    `select count(*) filter (where access_sent_at is null)::int open, count(*) filter (where access_sent_at is not null)::int sent
       from orders where created_at >= $1 and payment_status <> 'failed' and coalesce(nullif(store_id, ''), 'reglow') = $2`,
    [new Date(now.getTime() - 30 * 86400000).toISOString(), store],
  );
  return { open: Number(r.open), sent: Number(r.sent) };
}
