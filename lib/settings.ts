import { config } from "@/lib/config";
import type { Db } from "@/lib/db/sql";
import { DEFAULT_STORE_ID, type StoreDef } from "@/lib/store/site";

type Defaults = typeof config.defaults;

/**
 * Pengaturan yang berbeda per toko (identitas, tampilan, live). Untuk toko selain reglowindonesia.com
 * disimpan dengan kunci "<kunci>@<id toko>"; kalau belum diisi, pakai default plugin (bukan nilai milik
 * reglowindonesia.com, supaya logo/banner Reglow tidak ikut tampil). Kunci lain (voucher, berat, moderasi
 * komentar) dipakai bersama semua toko.
 */
export const STORE_KEYS = new Set<string>([
  "store_name", "store_logo", "store_cover", "store_rating", "store_followers", "store_videos", "store_stats",
  "chat_url", "live_url", "live_video", "live_brands", "live_source", "yt_channel", "badge_all", "accent",
  "banners", "trust_badges", "membership_enabled", "membership_title", "membership_text", "membership_url",
]);

type SiteRef = Pick<StoreDef, "id"> | null | undefined;
const storeId = (site: SiteRef) => site?.id ?? DEFAULT_STORE_ID;

/** Kunci baris di tabel settings untuk toko tertentu. */
export function settingKey(key: string, site?: SiteRef): string {
  const id = storeId(site);
  return id !== DEFAULT_STORE_ID && STORE_KEYS.has(key) ? `${key}@${id}` : key;
}

/** Nilai pengaturan; kalau belum pernah disimpan, pakai default plugin. */
export async function getSettings(db: Db, site?: SiteRef): Promise<Record<string, unknown> & Defaults> {
  const id = storeId(site);
  const rows = await db.query<{ key: string; value: unknown }>("select key, value from settings");
  const out: Record<string, unknown> = { ...config.defaults };
  for (const r of rows) {
    if (r.key.includes("@")) continue;
    if (id !== DEFAULT_STORE_ID && STORE_KEYS.has(r.key)) continue;
    out[r.key] = r.value;
  }
  if (id !== DEFAULT_STORE_ID) {
    for (const r of rows) {
      const at = r.key.lastIndexOf("@");
      if (at > 0 && r.key.slice(at + 1) === id && STORE_KEYS.has(r.key.slice(0, at))) out[r.key.slice(0, at)] = r.value;
    }
  }
  return out as Record<string, unknown> & Defaults;
}

export async function getSetting<T = unknown>(db: Db, key: string, site?: SiteRef): Promise<T> {
  const rows = await db.query<{ value: T }>("select value from settings where key = $1", [settingKey(key, site)]);
  return rows.length ? rows[0].value : ((config.defaults as Record<string, unknown>)[key] as T);
}

export async function putSetting(db: Db, key: string, value: unknown, site?: SiteRef): Promise<void> {
  await db.query(
    "insert into settings (key, value, updated_at) values ($1, $2::text::jsonb, now()) on conflict (key) do update set value = excluded.value, updated_at = now()",
    [settingKey(key, site), JSON.stringify(value ?? null)],
  );
}
