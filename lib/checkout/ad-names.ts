/**
 * Nama campaign / ad set / ad Meta dari ID yang ada di UTM order.
 * Nama disimpan di tabel meta_ad_names; ID baru dicari ke Graph API memakai token yang ada.
 */
import type { Db } from "@/lib/db/sql";

const GRAPH = "https://graph.facebook.com/v21.0/";
const RETRY_MS = 24 * 3600_000;
const isId = (v: string) => /^\d{6,25}$/.test(v);

const ensured = new WeakSet<Db>();
async function ensureTable(db: Db): Promise<void> {
  if (ensured.has(db)) return;
  await db.query(`create table if not exists meta_ad_names (
    id text primary key, name text, checked_at timestamptz not null default now())`);
  await db.query("alter table meta_ad_names enable row level security");
  ensured.add(db);
}

export async function saveAdNames(db: Db, names: Record<string, string | null>, now = new Date()): Promise<void> {
  await ensureTable(db);
  for (const [id, name] of Object.entries(names)) {
    await db.query(
      `insert into meta_ad_names (id, name, checked_at) values ($1, $2, $3)
       on conflict (id) do update set name = coalesce(excluded.name, meta_ad_names.name), checked_at = excluded.checked_at`,
      [id, name, now.toISOString()],
    );
  }
}

export interface ResolveOptions { tokens: string[]; fetchFn?: (url: string, init?: RequestInit) => Promise<Response>; now: Date }

/** ID → nama. Tidak pernah melempar error; yang tidak ketemu tidak ada di hasil. */
export async function resolveAdNames(db: Db, values: string[], o: ResolveOptions): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const ids = [...new Set(values.map((v) => (v ?? "").trim()).filter(isId))];
  if (!ids.length) return out;
  try {
    await ensureTable(db);
    const rows = await db.query<{ id: string; name: string | null; checked_at: string }>(
      "select id, name, checked_at from meta_ad_names where id = any($1::text[])", [ids]);
    const known = new Set<string>();
    for (const r of rows) {
      if (r.name) { out.set(r.id, r.name); known.add(r.id); }
      else if (o.now.getTime() - new Date(r.checked_at).getTime() < RETRY_MS) known.add(r.id);
    }
    let missing = ids.filter((id) => !known.has(id));
    if (!missing.length) return out;
    const fetchFn = o.fetchFn ?? fetch;
    const found: Record<string, string | null> = {};
    for (const token of o.tokens.filter(Boolean)) {
      if (!missing.length) break;
      try {
        const url = `${GRAPH}?ids=${missing.join(",")}&fields=name&access_token=${encodeURIComponent(token)}`;
        const res = await fetchFn(url, { signal: AbortSignal.timeout(5000) });
        if (!res.ok) continue;
        const data = (await res.json()) as Record<string, { name?: string }>;
        for (const id of missing) {
          const name = data?.[id]?.name;
          if (name) { found[id] = name; out.set(id, name); }
        }
        missing = missing.filter((id) => !found[id]);
      } catch {
        // token lain dicoba; gagal jaringan tidak menghalangi halaman admin
      }
    }
    for (const id of missing) found[id] = null;
    await saveAdNames(db, found, o.now);
  } catch (e) {
    console.error("Nama iklan Meta gagal dicari:", e instanceof Error ? e.message : e);
  }
  return out;
}

/** Nama untuk semua ID campaign/ad set/ad di UTM order-order ini, memakai token META_ADS_TOKEN lalu token pixel. */
export async function adNamesForOrders(db: Db, utms: (Record<string, string> | null | undefined)[]): Promise<Map<string, string>> {
  const values = utms.flatMap((u) => (u ? [u.utm_campaign, u.utm_term, u.utm_content, u.utm_id] : [])).filter(Boolean) as string[];
  if (!values.some((v) => isId(v.trim()))) return new Map();
  const { safePixels } = await import("@/lib/meta/pixels");
  const pixelTokens = (await safePixels(db).catch(() => [])).map((p) => p.token);
  const tokens = [process.env.META_ADS_TOKEN ?? "", ...pixelTokens];
  return resolveAdNames(db, values, { tokens, now: new Date() });
}

/** Nama bila ada, selain itu nilai aslinya. */
export const nameOr = (names: Map<string, string>, v: string) => names.get(v.trim()) ?? v;
