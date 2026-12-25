import { sendNotification, WebPushError } from "web-push";
import { z } from "zod";
import type { Db } from "@/lib/db/sql";
import { isSafeLink, LINK_HELP } from "./link";
import { imagePath } from "./popup";
import { ensurePushTables } from "./schema";
import type { PushTarget } from "./subscriptions";
import { vapidKeys } from "./vapid";

export interface MessageInput { title: string; body: string; url: string; image: string | null }

export interface MessageRow {
  id: number; title: string; body: string; url: string; image: string | null; sent_by: string;
  total: number; sent: number; failed: number; removed: number; created_at: string; finished_at: string | null;
}

/** Kirim satu push; mengembalikan status HTTP dari layanan push (0 = tidak tersambung). */
export type Transport = (target: PushTarget, payload: string) => Promise<number>;

const BATCH = 100;
const PARALLEL = 20;

const schema = z.object({
  title: z.string().trim().min(1, "Judul wajib diisi").max(60, "Judul maksimal 60 karakter"),
  body: z.string().trim().min(1, "Teks wajib diisi").max(160, "Teks maksimal 160 karakter"),
  url: z.string().trim().max(500, "Tautan maksimal 500 karakter").refine((v) => v === "" || isSafeLink(v), LINK_HELP),
  image: imagePath,
});

export function parseMessage(input: MessageInput): MessageInput {
  const v = schema.parse(input);
  return { ...v, url: v.url || "/" };
}

export function buildPayload(m: MessageInput, tag: string, mediaUrl: (path: string) => string): string {
  // "#/produk" tidak punya halaman asal di service worker, jadi dijadikan "/#/produk".
  return JSON.stringify({ title: m.title, body: m.body, url: m.url.startsWith("#") ? `/${m.url}` : m.url, image: m.image ? mediaUrl(m.image) : "", tag });
}

/** Pengirim sungguhan. `subject` = alamat toko, sebagai kontak yang diwajibkan layanan push. */
export async function webPushTransport(db: Db, storeId: string, subject: string): Promise<Transport> {
  const keys = await vapidKeys(db, storeId);
  return async (t, payload) => {
    try {
      const r = await sendNotification({ endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth } }, payload, {
        vapidDetails: { subject, ...keys }, TTL: 24 * 3600, timeout: 8000, urgency: "normal",
      });
      return r.statusCode;
    } catch (e) {
      return e instanceof WebPushError ? e.statusCode : 0;
    }
  };
}

const COLS = "id, title, body, url, image, sent_by, total, sent, failed, removed, created_at, finished_at";
const out = (r: MessageRow): MessageRow => ({
  ...r, id: Number(r.id), created_at: new Date(r.created_at).toISOString(), finished_at: r.finished_at ? new Date(r.finished_at).toISOString() : null,
});

/** Catat pengiriman baru untuk semua pelanggan toko saat ini. Pengirimannya lewat sendBatch, bertahap. */
export async function createMessage(db: Db, storeId: string, input: MessageInput, sentBy: string): Promise<MessageRow> {
  const v = parseMessage(input);
  await ensurePushTables(db);
  const [s] = await db.query<{ total: number; last: string }>("select count(*)::int total, coalesce(max(id), 0) last from push_subscriptions where store_id = $1", [storeId]);
  if (!Number(s.total)) throw new Error("Belum ada pelanggan notifikasi, jadi belum ada yang bisa dikirimi.");
  const [busy] = await db.query("select 1 from push_messages where store_id = $1 and finished_at is null and created_at > now() - interval '1 minute'", [storeId]);
  if (busy) throw new Error("Notifikasi lain sedang dikirim. Tunggu sampai selesai.");
  const [r] = await db.query<MessageRow>(
    `insert into push_messages (store_id, title, body, url, image, sent_by, total, until_id) values ($1, $2, $3, $4, $5, $6, $7, $8) returning ${COLS}`,
    [storeId, v.title, v.body, v.url, v.image, sentBy, Number(s.total), s.last],
  );
  return out(r);
}

/**
 * Kirim ke kelompok pelanggan berikutnya. Kursor dimajukan SEBELUM mengirim dan hanya oleh satu pemanggil, jadi dua tab
 * atau klik ganda tidak pernah mengirim dua kali ke orang yang sama. Langganan mati (404/410) langsung dihapus.
 */
export async function sendBatch(db: Db, storeId: string, id: number, send: Transport, mediaUrl: (path: string) => string, size = BATCH): Promise<MessageRow> {
  await ensurePushTables(db);
  const read = async () => (await db.query<MessageRow & { cursor_id: string; until_id: string }>(`select ${COLS}, cursor_id, until_id from push_messages where id = $1 and store_id = $2`, [id, storeId]))[0];
  const m = await read();
  if (!m) throw new Error("Notifikasi tidak ditemukan.");
  if (m.finished_at) return strip(m);
  const subs = await db.query<PushTarget & { id: string }>(
    "select id, endpoint, p256dh, auth from push_subscriptions where store_id = $1 and id > $2 and id <= $3 order by id limit $4",
    [storeId, m.cursor_id, m.until_id, size],
  );
  if (!subs.length) {
    await db.query("update push_messages set finished_at = coalesce(finished_at, now()) where id = $1", [id]);
    return strip(await read());
  }
  const claimed = await db.query("update push_messages set cursor_id = $2 where id = $1 and cursor_id = $3 returning id", [id, subs[subs.length - 1].id, m.cursor_id]);
  if (!claimed.length) return strip(await read());

  const payload = buildPayload(m, `rgt-${id}`, mediaUrl);
  let sent = 0, failed = 0;
  const dead: string[] = [];
  for (let i = 0; i < subs.length; i += PARALLEL) {
    await Promise.all(subs.slice(i, i + PARALLEL).map(async (s) => {
      const status = await send(s, payload).catch(() => 0);
      if (status >= 200 && status < 300) sent++;
      else if (status === 404 || status === 410) dead.push(s.id);
      else failed++;
    }));
  }
  if (dead.length) await db.query("delete from push_subscriptions where store_id = $1 and id = any($2::bigint[])", [storeId, dead]);
  await db.query(
    `update push_messages set sent = sent + $2, failed = failed + $3, removed = removed + $4,
       finished_at = case when cursor_id >= until_id then now() else finished_at end where id = $1`,
    [id, sent, failed, dead.length],
  );
  return strip(await read());
}

function strip(m: MessageRow & { cursor_id: string; until_id: string }): MessageRow {
  const { cursor_id: _c, until_id: _u, ...rest } = m;
  void _c; void _u;
  return out(rest);
}

export async function listMessages(db: Db, storeId: string, limit = 20): Promise<MessageRow[]> {
  await ensurePushTables(db);
  return (await db.query<MessageRow>(`select ${COLS} from push_messages where store_id = $1 order by id desc limit $2`, [storeId, limit])).map(out);
}
