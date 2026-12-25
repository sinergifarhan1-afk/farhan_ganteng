/** Who is behind a browser, and what they agreed to receive. */
import type { Db } from "@/lib/db/sql";
import { normalizePhone } from "@/lib/customer/account";

export const VISITOR = /^[A-Za-z0-9_.-]{6,64}$/;
/** normalizePhone memakai format 62. */
const PHONE = /^628\d{7,12}$/;

/** The newest phone wins: a shared browser follows whoever ordered last. */
export async function linkVisitor(db: Db, store: string, visitorId: string, rawPhone: unknown): Promise<boolean> {
  const phone = normalizePhone(rawPhone as string);
  if (!VISITOR.test(visitorId) || !PHONE.test(phone)) return false;
  await db.query(
    `insert into contact_links (store_id, visitor_id, phone) values ($1, $2, $3)
     on conflict (store_id, visitor_id) do update set phone = excluded.phone, linked_at = now()`, [store, visitorId, phone]);
  return true;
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
