/** Chat pembeli <-> admin toko. Pembeli dikenali dari token rahasia di browsernya (disimpan sebagai hash). */
import { createHash, randomBytes } from "node:crypto";
import { currentStore } from "@/lib/store/site";
import type { Db } from "@/lib/db/sql";
import { normalizePhone } from "@/lib/checkout/pricing";

const ready = new WeakSet<object>();

/** Buat tabel chat bila belum ada (server yang belum menjalankan migrasi 20261217000007). */
export async function ensureChatTables(db: Db, force = false): Promise<void> {
  if (!force && ready.has(db)) return;
  await db.query(`create table if not exists chat_threads (
    id bigint generated always as identity primary key, token_hash text not null unique, site text not null default 'reglow',
    name text not null, phone text not null, last_text text not null default '', last_at timestamptz not null default now(),
    unread_admin int not null default 0, created_at timestamptz not null default now())`);
  await db.query(`create table if not exists chat_messages (
    id bigint generated always as identity primary key, thread_id bigint not null references chat_threads on delete cascade,
    sender text not null check (sender in ('customer', 'admin')), text text not null, product_slug text, admin_email text,
    created_at timestamptz not null default now())`);
  await db.query("create index if not exists chat_messages_thread on chat_messages (thread_id, id)");
  await db.query("create index if not exists chat_threads_last on chat_threads (last_at desc)");
  await db.query("alter table chat_threads enable row level security");
  await db.query("alter table chat_messages enable row level security");
  ready.add(db);
}

export class ChatError extends Error {
  constructor(message: string, readonly status = 400) { super(message); this.name = "ChatError"; }
}

const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const clean = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max);
export const MAX_TEXT = 1000;

export interface ChatMessage {
  id: number; from: "customer" | "admin"; text: string; at: string;
  product: { slug: string; name: string; price: number } | null;
}

interface MsgRow { id: number | string; sender: "customer" | "admin"; text: string; created_at: Date | string; product_slug: string | null; p_name: string | null; p_price: number | null }

const MSG_SELECT = `select m.id, m.sender, m.text, m.created_at, m.product_slug, p.name p_name, p.price p_price
  from chat_messages m join chat_threads th on th.id = m.thread_id
  left join products p on p.slug = m.product_slug and p.store_id = th.site`;

function out(r: MsgRow): ChatMessage {
  return {
    id: Number(r.id), from: r.sender, text: r.text, at: new Date(r.created_at).toISOString(),
    product: r.product_slug && r.p_name ? { slug: r.product_slug, name: r.p_name, price: Number(r.p_price) } : null,
  };
}

/** Mulai chat: nama + nomor WhatsApp wajib. Mengembalikan token untuk browser pembeli. */
export async function startThread(db: Db, input: { name: unknown; phone: unknown }, site: string): Promise<{ token: string }> {
  await ensureChatTables(db);
  const name = clean(input.name, 60).replace(/\s+/g, " ");
  const phone = normalizePhone(input.phone);
  if (Array.from(name).length < 2) throw new ChatError("Nama wajib diisi.");
  if (!/^08\d{7,12}$/.test(phone)) throw new ChatError("Nomor WhatsApp tidak valid.");
  const token = randomBytes(24).toString("base64url");
  await db.query("insert into chat_threads (token_hash, site, name, phone) values ($1, $2, $3, $4)", [hash(token), clean(site, 40) || "reglow", name, phone]);
  return { token };
}

async function threadOf(db: Db, token: unknown) {
  await ensureChatTables(db);
  const t = clean(token, 100);
  const [row] = t ? await db.query<{ id: number | string; name: string }>("select id, name from chat_threads where token_hash = $1", [hash(t)]) : [];
  if (!row) throw new ChatError("Sesi chat tidak ditemukan. Mulai chat lagi.", 404);
  return { id: Number(row.id), name: row.name };
}

/** Pesan untuk pembeli (setelah id tertentu). */
export async function customerMessages(db: Db, token: unknown, after: number) {
  const t = await threadOf(db, token);
  const rows = await db.query<MsgRow>(`${MSG_SELECT} where m.thread_id = $1 and m.id > $2 order by m.id limit 200`, [t.id, Math.max(0, Math.trunc(after) || 0)]);
  return { name: t.name, messages: rows.map(out) };
}

function checkText(text: unknown): string {
  const raw = String(text ?? "");
  if (raw.length > MAX_TEXT) throw new ChatError(`Pesan terlalu panjang (maks. ${MAX_TEXT} huruf).`);
  const t = clean(raw, MAX_TEXT);
  if (!t) throw new ChatError("Pesan tidak boleh kosong.");
  return t;
}

/** Pembeli mengirim pesan; produk (slug) opsional, diabaikan bila tidak dikenal. */
export async function customerSend(db: Db, token: unknown, input: { text: unknown; product?: unknown }): Promise<ChatMessage> {
  const t = await threadOf(db, token);
  const text = checkText(input.text);
  const slug = clean(input.product, 255);
  const [p] = slug ? await db.query<{ slug: string }>("select p.slug from products p join chat_threads th on th.id = $2 and th.site = p.store_id where p.slug = $1 and p.status = 'publish'", [slug, t.id]) : [];
  const [m] = await db.query<{ id: number }>(
    "insert into chat_messages (thread_id, sender, text, product_slug) values ($1, 'customer', $2, $3) returning id",
    [t.id, text, p?.slug ?? null],
  );
  await db.query("update chat_threads set last_text = $2, last_at = now(), unread_admin = unread_admin + 1 where id = $1", [t.id, text.slice(0, 200)]);
  const [row] = await db.query<MsgRow>(`${MSG_SELECT} where m.id = $1`, [m.id]);
  return out(row);
}

export interface ThreadSummary { id: number; site: string; name: string; phone: string; last_text: string; last_at: string; unread: number }

/** Daftar percakapan untuk admin, terbaru di atas. */
const here = (site?: string) => site ?? currentStore().id;

export async function adminThreads(db: Db, limit = 100, site?: string): Promise<ThreadSummary[]> {
  await ensureChatTables(db);
  const rows = await db.query<{ id: number | string; site: string; name: string; phone: string; last_text: string; last_at: Date | string; unread_admin: number }>(
    "select id, site, name, phone, last_text, last_at, unread_admin from chat_threads where site = $2 order by last_at desc limit $1", [limit, here(site)]);
  return rows.map((r) => ({ id: Number(r.id), site: r.site, name: r.name, phone: r.phone, last_text: r.last_text, last_at: new Date(r.last_at).toISOString(), unread: Number(r.unread_admin) }));
}

/** Pesan satu percakapan untuk admin; menandai pesan pembeli sudah dibaca. */
export async function adminMessages(db: Db, threadId: number, after: number, site?: string): Promise<ChatMessage[]> {
  await ensureChatTables(db);
  const [th] = await db.query("select 1 from chat_threads where id = $1 and site = $2", [threadId, here(site)]);
  if (!th) return [];
  const rows = await db.query<MsgRow>(`${MSG_SELECT} where m.thread_id = $1 and m.id > $2 order by m.id limit 500`, [threadId, Math.max(0, Math.trunc(after) || 0)]);
  await db.query("update chat_threads set unread_admin = 0 where id = $1 and unread_admin <> 0", [threadId]);
  return rows.map(out);
}

export async function adminReply(db: Db, threadId: number, text: unknown, adminEmail: string, site?: string): Promise<ChatMessage> {
  await ensureChatTables(db);
  const t = checkText(text);
  const [th] = await db.query<{ id: number }>("select id from chat_threads where id = $1 and site = $2", [threadId, here(site)]);
  if (!th) throw new ChatError("Percakapan tidak ditemukan.", 404);
  const [m] = await db.query<{ id: number }>(
    "insert into chat_messages (thread_id, sender, text, admin_email) values ($1, 'admin', $2, $3) returning id", [threadId, t, adminEmail]);
  await db.query("update chat_threads set last_text = $2, last_at = now() where id = $1", [threadId, ("Admin: " + t).slice(0, 200)]);
  const [row] = await db.query<MsgRow>(`${MSG_SELECT} where m.id = $1`, [m.id]);
  return out(row);
}

/** Jumlah pesan pembeli yang belum dibaca admin (untuk lencana menu). */
export async function adminUnread(db: Db, site?: string): Promise<number> {
  await ensureChatTables(db);
  const [r] = await db.query<{ n: number }>("select coalesce(sum(unread_admin), 0)::int n from chat_threads where site = $1", [here(site)]);
  return Number(r?.n ?? 0);
}
