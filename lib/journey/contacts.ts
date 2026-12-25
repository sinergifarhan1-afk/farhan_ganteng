/** Who is behind a browser, and what they agreed to receive. */
import type { Db } from "@/lib/db/sql";
import { normalizePhone } from "@/lib/customer/account";

export const VISITOR = /^[A-Za-z0-9_.-]{6,64}$/;
/** normalizePhone memakai format 62. */
const PHONE = /^628\d{7,12}$/;

/**
 * Links a browser to the order it just placed. Per order, not per phone: anyone can type someone else's number at
 * checkout, and a personal pop-up (name, payment link) must only reach the browser that created that order.
 */
export async function linkVisitor(db: Db, store: string, visitorId: string, orderCode: string): Promise<boolean> {
  if (!VISITOR.test(visitorId)) return false;
  const rows = await db.query(
    `insert into contact_links (order_id, store_id, visitor_id) select id, store_id, $2 from orders where store_id = $1 and order_code = $3
     on conflict (order_id) do nothing returning order_id`, [store, visitorId, orderCode]);
  return rows.length > 0;
}

/** Append-only: the history is the proof of consent. The latest row counts. */
export async function recordConsent(db: Db, store: string, c: { phone: string; granted: boolean; source: string; wording?: string }): Promise<void> {
  const phone = normalizePhone(c.phone);
  if (!PHONE.test(phone)) throw new Error("Nomor WhatsApp tidak valid.");
  await db.query("insert into contact_consents (store_id, phone, granted, source, wording) values ($1, $2, $3, $4, $5)", [store, phone, c.granted, c.source, c.wording ?? ""]);
}

export async function hasPromoConsent(db: Db, store: string, phone: string): Promise<boolean> {
  const [r] = await db.query<{ granted: boolean }>("select granted from contact_consents where store_id = $1 and phone = $2 and purpose = 'promo' order by id desc limit 1", [store, phone]);
  return r?.granted === true;
}
