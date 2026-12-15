import { config } from "@/lib/config";
import type { Db } from "@/lib/db/sql";

type Defaults = typeof config.defaults;

/** Nilai pengaturan; kalau belum pernah disimpan, pakai default plugin. */
export async function getSettings(db: Db): Promise<Record<string, unknown> & Defaults> {
  const rows = await db.query<{ key: string; value: unknown }>("select key, value from settings");
  const out: Record<string, unknown> = { ...config.defaults };
  for (const r of rows) out[r.key] = r.value;
  return out as Record<string, unknown> & Defaults;
}

export async function getSetting<T = unknown>(db: Db, key: string): Promise<T> {
  const rows = await db.query<{ value: T }>("select value from settings where key = $1", [key]);
  return rows.length ? rows[0].value : ((config.defaults as Record<string, unknown>)[key] as T);
}

export async function putSetting(db: Db, key: string, value: unknown): Promise<void> {
  await db.query(
    "insert into settings (key, value, updated_at) values ($1, $2::text::jsonb, now()) on conflict (key) do update set value = excluded.value, updated_at = now()",
    [key, JSON.stringify(value ?? null)],
  );
}
