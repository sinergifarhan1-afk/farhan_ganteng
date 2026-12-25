import type { Db } from "@/lib/db/sql";
import { ensurePushTables } from "./schema";

export interface PushTarget { endpoint: string; p256dh: string; auth: string }

/** Layanan push milik browser. Server hanya mau mengirim ke sini, jadi endpoint buatan tidak bisa mengarah ke jaringan lain. */
const HOSTS = [/^fcm\.googleapis\.com$/, /^jmt17\.google\.com$/, /^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/, /^([a-z0-9-]+\.)+notify\.windows\.com$/, /^([a-z0-9-]+\.)*push\.apple\.com$/];

export function isPushEndpoint(v: unknown): v is string {
  if (typeof v !== "string" || v.length > 1000) return false;
  try {
    const u = new URL(v);
    return u.protocol === "https:" && !u.port && !u.username && !u.password && HOSTS.some((h) => h.test(u.hostname));
  } catch {
    return false;
  }
}

const bytes = (v: unknown) => (typeof v === "string" && /^[A-Za-z0-9_-]{1,200}={0,2}$/.test(v) ? Buffer.from(v, "base64url") : null);

/** Bentuk PushSubscription.toJSON() -> target; null bila tidak valid. */
export function parseSubscription(v: unknown): PushTarget | null {
  const s = v as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | null;
  if (!s || typeof s !== "object" || !isPushEndpoint(s.endpoint)) return null;
  const pub = bytes(s.keys?.p256dh), auth = bytes(s.keys?.auth);
  // Kunci publik P-256 tidak terkompresi: 65 byte diawali 0x04. Rahasia auth: 16 byte.
  if (!pub || pub.length !== 65 || pub[0] !== 4 || !auth || auth.length !== 16) return null;
  return { endpoint: s.endpoint, p256dh: pub.toString("base64url"), auth: auth.toString("base64url") };
}

export async function saveSubscription(db: Db, storeId: string, t: PushTarget, oldEndpoint?: string): Promise<void> {
  await ensurePushTables(db);
  if (oldEndpoint && oldEndpoint !== t.endpoint) await removeSubscription(db, storeId, oldEndpoint);
  await db.query(
    `insert into push_subscriptions (store_id, endpoint, p256dh, auth) values ($1, $2, $3, $4)
     on conflict (store_id, endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth`,
    [storeId, t.endpoint, t.p256dh, t.auth],
  );
}

export async function removeSubscription(db: Db, storeId: string, endpoint: string): Promise<void> {
  await db.query("delete from push_subscriptions where store_id = $1 and endpoint = $2", [storeId, endpoint]);
}

export async function subscriberStats(db: Db, storeId: string): Promise<{ total: number; week: number }> {
  await ensurePushTables(db);
  const [r] = await db.query<{ total: number; week: number }>(
    "select count(*)::int total, count(*) filter (where created_at > now() - interval '7 days')::int week from push_subscriptions where store_id = $1",
    [storeId],
  );
  return { total: Number(r.total), week: Number(r.week) };
}
