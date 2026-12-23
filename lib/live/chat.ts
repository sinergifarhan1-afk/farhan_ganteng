/**
 * Komentar Live di website (port RGT_LiveChat). Pengunjung mengirim komentar, penonton membaca feed
 * (di-cache CDN 2 detik), host membalas/menghapus/memblokir dari menu Sesi Live.
 */
import type { Db } from "@/lib/db/sql";
import { currentStore, DEFAULT_STORE_ID } from "@/lib/store/site";
import { pruneCache } from "@/lib/checkout/orders";

const KEEP = 80;
const MAXLEN = 150;
const VIEW_WINDOW_MS = 90_000;
const MAX_VIEWERS = 5000;

export interface ChatDeps {
  db: Db;
  now: () => Date;
  settings: { live_chat?: unknown; chat_badwords?: unknown; store_name?: unknown };
  /** Video live yang sedang berjalan ('' bila tidak live / bukan YouTube). */
  session: () => Promise<string>;
  /** Toko yang komentarnya dikelola; default toko deploy ini. */
  store?: string;
  pinned: () => Promise<string>;
  /** Flash sale produk yang di-pin (opsional). */
  flash?: () => Promise<{ slug: string; price: number; end: number } | null>;
}

export interface Reply { status: number; body: Record<string, unknown> }
const fail = (message: string, status: number): Reply => ({ status, body: { message } });

const BASE_BAD = ["anjing", "bangsat", "kontol", "memek", "ngentot", "babi", "goblok", "tolol", "bajingan", "kampret", "judol", "slot gacor"];

export function cleanText(s: unknown, max: number): string {
  const t = String(s ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(t).slice(0, max).join("");
}

/** Aturan komentar plugin. Hasil: teks bersih, atau pesan penolakan. */
export function moderate(rawName: unknown, rawText: unknown, badwords: string): { name: string; text: string } | { error: string; status: number } {
  let name = cleanText(rawName, 24);
  const text = cleanText(rawText, MAXLEN);
  if (name.length < 2 || text === "") return { error: "Isi nama dan komentar dulu.", status: 400 };
  if (/(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|id|net|org|co|me|ly|xyz|link|site|shop)\b|wa\.me|t\.me|bit\.ly)/i.test(`${text} ${name}`)) {
    return { error: "Komentar tidak boleh berisi link.", status: 400 };
  }
  if (/\d{9,}/.test(text.replace(/[\s.-]/g, ""))) return { error: "Demi keamananmu, jangan tulis nomor HP di komentar.", status: 400 };
  const low = `${text} ${name}`.toLowerCase();
  const extra = String(badwords ?? "").toLowerCase().split(/[\r\n,]+/).map((w) => w.trim());
  if ([...BASE_BAD, ...extra].some((w) => w !== "" && low.includes(w))) return { error: "Komentar mengandung kata yang tidak diizinkan.", status: 400 };
  if (/reglow|admin|host/i.test(name)) name = "Penonton";
  return { name, text };
}

const enabled = (d: ChatDeps) => d.settings.live_chat === "web";
const sid = (d: { store?: string }) => d.store ?? currentStore().id;
const sessionKey = (store: string) => (store === DEFAULT_STORE_ID ? "live_session" : `live_session@${store}`);

/** Sesi aktif: video live baru = sesi baru (chat lama otomatis tidak tampil). */
async function currentSession(d: ChatDeps): Promise<string> {
  const stored = await storedSession(d.db, sid(d));
  const live = await d.session();
  if (live && live !== stored) {
    await d.db.query(
      "insert into settings (key, value, updated_at) values ($1, $2::text::jsonb, now()) on conflict (key) do update set value = excluded.value, updated_at = now()",
      [sessionKey(sid(d)), JSON.stringify(live)],
    );
    return live;
  }
  return stored;
}

async function storedSession(db: Db, store: string): Promise<string> {
  const [r] = await db.query<{ value: unknown }>("select value from settings where key = $1", [sessionKey(store)]);
  return typeof r?.value === "string" ? r.value : "";
}

async function insert(d: ChatDeps, m: { name: string; text: string; role: "viewer" | "host"; who: string }): Promise<number> {
  const session = await currentSession(d);
  const [r] = await d.db.query<{ id: number }>(
    "insert into live_messages (session, name, text, role, who, created_at, store_id) values ($1, $2, $3, $4, $5, $6, $7) returning id",
    [session, m.name, m.text, m.role, m.who, d.now().toISOString(), sid(d)],
  );
  // Simpan hanya 80 komentar terakhir per sesi; sesi lama dibuang (hanya milik toko ini).
  await d.db.query(
    `delete from live_messages where store_id = $2 and (session <> $1
        or (session = $1 and id not in (select id from live_messages where store_id = $2 and session = $1 order by id desc limit ${KEEP})))`,
    [session, sid(d)],
  );
  return Number(r.id);
}

/** Jeda per pengunjung, memakai waktu deps (bukan jam database) agar bisa dites. */
async function cooldown(d: ChatDeps, who: string, seconds: number): Promise<boolean> {
  const now = d.now();
  const rows = await d.db.query(
    `insert into api_cache (key, value, expires_at) values ($1, 'true'::jsonb, $2)
     on conflict (key) do update set expires_at = excluded.expires_at where api_cache.expires_at <= $3 returning key`,
    [`chat_rl_${who}`, new Date(now.getTime() + seconds * 1000).toISOString(), now.toISOString()],
  );
  if (Math.random() < 0.02) await pruneCache(d.db);
  return rows.length > 0;
}

export async function postComment(d: ChatDeps, input: { name?: unknown; text?: unknown; website?: unknown }, who: string): Promise<Reply> {
  if (!enabled(d)) return fail("Komentar sedang ditutup.", 403);
  if (String(input.website ?? "") !== "") return { status: 200, body: { ok: true } }; // jebakan bot
  const [blocked] = await d.db.query("select 1 from live_blocked where store_id = $2 and who = $1", [who, sid(d)]);
  if (blocked) return fail("Kamu tidak bisa berkomentar di live ini.", 403);
  const m = moderate(input.name, input.text, String(d.settings.chat_badwords ?? ""));
  if ("error" in m) return fail(m.error, m.status);
  if (!(await cooldown(d, who, 4))) return fail("Tunggu sebentar sebelum mengirim lagi.", 429);
  const id = await insert(d, { ...m, role: "viewer", who });
  return { status: 200, body: { ok: true, id } };
}

export async function viewerCount(d: Pick<ChatDeps, "db" | "now" | "store">): Promise<number> {
  const since = new Date(d.now().getTime() - VIEW_WINDOW_MS).toISOString();
  const [r] = await d.db.query<{ n: number }>("select count(*)::int n from live_viewers where store_id = $2 and seen_at > $1", [since, sid(d)]);
  return Number(r.n);
}

interface Row { id: number; name: string; text: string; role: string; created_at: string | Date }

async function messages(db: Db, store: string): Promise<Row[]> {
  const session = await storedSession(db, store);
  const rows = await db.query<Row>(
    `select id, name, text, role, created_at from (select * from live_messages where store_id = $2 and session = $1 order by id desc limit ${KEEP}) x order by id`,
    [session, store],
  );
  return rows.map((r) => ({ ...r, id: Number(r.id) }));
}

/** Feed untuk penonton (bentuk sama dengan feed.json plugin). */
export async function feed(d: ChatDeps) {
  return {
    v: await viewerCount(d),
    pinned: await d.pinned(),
    flash: d.flash ? await d.flash() : null,
    m: (await messages(d.db, sid(d))).map((r) => ({ id: r.id, n: r.name, x: r.text, h: r.role === "host" ? 1 : 0 })),
    at: Math.floor(d.now().getTime() / 1000),
  };
}

/** Sinyal "sedang menonton" (tiap 45 detik). */
export async function beat(d: ChatDeps, rawId: unknown): Promise<{ ok: boolean; v?: number }> {
  const id = String(rawId ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 24);
  if (id.length < 8) return { ok: false };
  const now = d.now();
  const since = new Date(now.getTime() - VIEW_WINDOW_MS).toISOString();
  if ((await viewerCount(d)) < MAX_VIEWERS) {
    await d.db.query(
      "insert into live_viewers (store_id, id, seen_at) values ($3, $1, $2) on conflict (store_id, id) do update set seen_at = excluded.seen_at",
      [id, now.toISOString(), sid(d)],
    );
  }
  if (Math.random() < 0.05) await d.db.query("delete from live_viewers where store_id = $2 and seen_at <= $1", [since, sid(d)]);
  return { ok: true, v: await viewerCount(d) };
}

/* ---------- host (menu Sesi Live) ---------- */

export async function hostReply(d: ChatDeps, rawText: unknown): Promise<void> {
  const text = cleanText(rawText, 200);
  if (!text) return;
  const host = String(d.settings.store_name ?? "").trim().split(/\s+/)[0] || "Host";
  await insert(d, { name: host, text, role: "host", who: "" });
}

export async function deleteComment(d: ChatDeps, id: number): Promise<void> {
  await d.db.query("delete from live_messages where id = $1 and store_id = $2", [id, sid(d)]);
}

/** Blokir = hapus semua komentar orang itu dan cegah berkomentar lagi. */
export async function blockAuthor(d: ChatDeps, id: number): Promise<void> {
  const [m] = await d.db.query<{ who: string }>("select who from live_messages where id = $1 and role = 'viewer' and store_id = $2", [id, sid(d)]);
  if (!m?.who) return;
  await d.db.query("insert into live_blocked (store_id, who) values ($2, $1) on conflict do nothing", [m.who, sid(d)]);
  await d.db.query("delete from live_messages where who = $1 and store_id = $2", [m.who, sid(d)]);
}

export async function clearChat(d: ChatDeps): Promise<void> {
  await d.db.query("delete from live_messages where store_id = $2 and session = $1", [await storedSession(d.db, sid(d)), sid(d)]);
}

const hhmm = (v: string | Date) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(v));

/** Daftar untuk panel admin: terbaru dulu, jam WIB. */
export async function adminFeed(d: ChatDeps) {
  const rows = await messages(d.db, sid(d));
  return {
    viewers: await viewerCount(d),
    messages: rows.reverse().map((r) => ({ id: r.id, name: r.name, text: r.text, host: r.role === "host", time: hhmm(r.created_at) })),
  };
}
