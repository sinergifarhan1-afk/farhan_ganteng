/**
 * Status YouTube Live untuk pop-up LIVE (port RGT_Live). Dicek di server lewat YouTube Data API v3,
 * hasil di-cache 60 detik agar kuota aman (sekitar 2 unit per menit). Kunci API tidak pernah ke browser.
 */
import { settingKey } from "@/lib/settings";
import type { Db } from "@/lib/db/sql";
import { cacheClaim, cacheGet, cacheSet } from "@/lib/checkout/orders";

export interface LiveStatus { live: boolean; video_id: string; title: string; error?: string }

const OFF: LiveStatus = { live: false, video_id: "", title: "" };

export interface YoutubeDeps {
  db: Db;
  key: string;
  channel: string;
  fetch?: typeof fetch;
  now?: () => Date;
  force?: boolean;
}

/** ID channel (UC…) dari isian: ID, link /channel/UC…, atau @handle / link @handle. */
export function channelIdFrom(raw: string): { id: string } | { handle: string } | { error: string } {
  const s = String(raw ?? "").trim();
  const uc = /(UC[0-9A-Za-z_-]{22})/.exec(s);
  if (uc) return { id: uc[1] };
  const h = /@([0-9A-Za-z._-]{3,})/.exec(s);
  if (h) return { handle: h[1] };
  return { error: "Isi channel dengan link channel YouTube atau @handle." };
}

const stripTags = (s: string) => s.replace(/<[^>]*>/g, "").trim();

class YtError extends Error {}

async function api(d: YoutubeDeps, path: string, args: Record<string, string>): Promise<Record<string, unknown>> {
  const f = d.fetch ?? globalThis.fetch;
  const u = new URL(`https://www.googleapis.com/youtube/v3/${path}`);
  for (const [k, v] of Object.entries({ ...args, key: d.key })) u.searchParams.set(k, v);
  let res: Response;
  try { res = await f(u.toString(), { signal: AbortSignal.timeout(8000) }); } catch { throw new YtError("YouTube tidak bisa dihubungi."); }
  const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } } & Record<string, unknown>;
  if (res.status !== 200) throw new YtError(body.error?.message ? stripTags(String(body.error.message)) : `HTTP ${res.status}`);
  return body;
}

async function channelId(d: YoutubeDeps): Promise<string> {
  const c = channelIdFrom(d.channel);
  if ("error" in c) throw new YtError(c.error);
  if ("id" in c) return c.id;
  const ck = `yt_handle_${c.handle.toLowerCase()}`;
  const saved = await cacheGet<string>(d.db, ck);
  if (saved) return saved;
  const body = await api(d, "channels", { part: "id", forHandle: `@${c.handle}` });
  const id = (body.items as { id?: string }[] | undefined)?.[0]?.id;
  if (!id) throw new YtError(`Channel @${c.handle} tidak ditemukan.`);
  await cacheSet(d.db, ck, id, 30 * 86400);
  return id;
}

/** Video live = salah satu dari 5 unggahan terbaru yang liveBroadcastContent "live", publik, dan boleh di-embed. */
async function check(d: YoutubeDeps): Promise<LiveStatus> {
  const ch = await channelId(d);
  const list = await api(d, "playlistItems", { part: "contentDetails", playlistId: "UU" + ch.slice(2), maxResults: "5" });
  const ids = ((list.items as { contentDetails?: { videoId?: string } }[]) ?? []).map((i) => i.contentDetails?.videoId).filter(Boolean) as string[];
  if (!ids.length) return OFF;
  const videos = await api(d, "videos", { part: "snippet,status", id: ids.join(",") });
  for (const v of (videos.items as Record<string, any>[]) ?? []) { // eslint-disable-line @typescript-eslint/no-explicit-any
    const live = v.snippet?.liveBroadcastContent === "live";
    const embeddable = v.status?.embeddable === undefined || !!v.status.embeddable;
    const isPublic = (v.status?.privacyStatus ?? "public") === "public";
    if (live && embeddable && isPublic && /^[0-9A-Za-z_-]{11}$/.test(String(v.id))) {
      return { live: true, video_id: String(v.id), title: stripTags(String(v.snippet?.title ?? "")).slice(0, 200) };
    }
  }
  return OFF;
}

export async function liveStatus(d: YoutubeDeps): Promise<LiveStatus> {
  if (!d.key || !String(d.channel ?? "").trim()) return OFF;
  if (!d.force) {
    const cached = await cacheGet<LiveStatus>(d.db, "yt_status");
    if (cached) return cached;
    // Saat banyak pengunjung datang bersamaan, hanya satu yang memanggil API.
    if (!(await cacheClaim(d.db, "yt_lock", 15))) return (await cacheGet<LiveStatus>(d.db, "yt_last")) ?? OFF;
  }
  try {
    const out = await check(d);
    await cacheSet(d.db, "yt_status", out, 60);
    await cacheSet(d.db, "yt_last", out, 30 * 86400);
    return out;
  } catch (e) {
    // Gagal (kuota/jaringan): pakai hasil terakhir, coba lagi 2 menit lagi.
    const keep: LiveStatus = { ...((await cacheGet<LiveStatus>(d.db, "yt_last")) ?? OFF), error: e instanceof Error ? e.message : "error" };
    await cacheSet(d.db, "yt_status", keep, 120);
    return keep;
  }
}

/** Slug produk yang sedang di-pin host, hanya bila masih tampil dan ikut Live. */
export async function pinnedSlug(db: Db): Promise<string> {
  const [r] = await db.query<{ slug: string }>(
    `select p.slug from settings s join products p on p.id = (case when jsonb_typeof(s.value) = 'number' then (s.value #>> '{}')::bigint end)
      where s.key = $1 and p.status = 'publish' and p.live`,
    [settingKey("live_pinned")],
  );
  return r?.slug ?? "";
}

/** Flash sale produk yang di-pin (untuk kartu & keranjang Live). null bila tidak ada / sudah berakhir. */
export async function pinnedFlash(db: Db, now: Date = new Date()): Promise<{ slug: string; price: number; end: number } | null> {
  const [r] = await db.query<{ slug: string; flash_price: number; flash_end: Date | string }>(
    `select p.slug, p.flash_price, p.flash_end from settings s join products p on p.id = (case when jsonb_typeof(s.value) = 'number' then (s.value #>> '{}')::bigint end)
      where s.key = $2 and p.status = 'publish' and p.live and p.flash_price > 0 and p.flash_end > $1`,
    [now.toISOString(), settingKey("live_pinned")],
  );
  return r ? { slug: r.slug, price: Number(r.flash_price), end: new Date(r.flash_end).getTime() } : null;
}
