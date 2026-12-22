/**
 * Nama campaign / ad set / ad Meta dan akun iklannya, dari ID yang ada di UTM order.
 * Disimpan di tabel meta_ad_names; ID baru dicari ke Graph API memakai token yang ada.
 */
import type { Db } from "@/lib/db/sql";

const GRAPH = "https://graph.facebook.com/v21.0/";
const RETRY_MS = 24 * 3600_000;
const isId = (v: string) => /^\d{6,25}$/.test(v);

export interface AdInfo { name: string; accountId: string | null; accountName: string | null }

const ensured = new WeakSet<Db>();
async function ensureTable(db: Db): Promise<void> {
  if (ensured.has(db)) return;
  await db.query(`create table if not exists meta_ad_names (
    id text primary key, name text, checked_at timestamptz not null default now())`);
  await db.query("alter table meta_ad_names add column if not exists account_id text");
  await db.query("alter table meta_ad_names add column if not exists account_name text");
  await db.query("alter table meta_ad_names enable row level security");
  ensured.add(db);
}

export async function saveAdInfo(db: Db, info: Record<string, AdInfo | null>, now = new Date()): Promise<void> {
  await ensureTable(db);
  for (const [id, i] of Object.entries(info)) {
    await db.query(
      `insert into meta_ad_names (id, name, account_id, account_name, checked_at) values ($1, $2, $3, $4, $5)
       on conflict (id) do update set name = coalesce(excluded.name, meta_ad_names.name),
         account_id = coalesce(excluded.account_id, meta_ad_names.account_id),
         account_name = coalesce(excluded.account_name, meta_ad_names.account_name),
         checked_at = excluded.checked_at`,
      [id, i?.name ?? null, i?.accountId ?? null, i?.accountName ?? null, now.toISOString()],
    );
  }
}

export async function saveAdNames(db: Db, names: Record<string, string | null>, now = new Date()): Promise<void> {
  const info = Object.entries(names).map(([id, name]) => [id, name ? { name, accountId: null, accountName: null } : null]);
  await saveAdInfo(db, Object.fromEntries(info), now);
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;
export interface ResolveOptions { tokens: string[]; fetchFn?: FetchFn; now: Date }

async function graphIds(fetchFn: FetchFn, ids: string[], fields: string, token: string): Promise<Record<string, Record<string, string>> | null> {
  try {
    const url = `${GRAPH}?ids=${ids.join(",")}&fields=${fields}&access_token=${encodeURIComponent(token)}`;
    const res = await fetchFn(url, { signal: AbortSignal.timeout(5000) });
    return res.ok ? ((await res.json()) as Record<string, Record<string, string>>) : null;
  } catch {
    return null; // gagal jaringan tidak menghalangi halaman admin
  }
}

/** ID → nama dan akun iklan. Tidak pernah melempar error; yang tidak ketemu tidak ada di hasil. */
export async function resolveAdInfo(db: Db, values: string[], o: ResolveOptions): Promise<Map<string, AdInfo>> {
  const out = new Map<string, AdInfo>();
  const ids = [...new Set(values.map((v) => (v ?? "").trim()).filter(isId))];
  if (!ids.length) return out;
  try {
    await ensureTable(db);
    const rows = await db.query<{ id: string; name: string | null; account_id: string | null; account_name: string | null; checked_at: string }>(
      "select id, name, account_id, account_name, checked_at from meta_ad_names where id = any($1::text[])", [ids]);
    const known = new Set<string>();
    for (const r of rows) {
      if (r.name) { out.set(r.id, { name: r.name, accountId: r.account_id, accountName: r.account_name }); known.add(r.id); }
      else if (o.now.getTime() - new Date(r.checked_at).getTime() < RETRY_MS) known.add(r.id);
    }
    let missing = ids.filter((id) => !known.has(id));
    if (!missing.length) return out;
    const fetchFn = o.fetchFn ?? fetch;
    const found: Record<string, AdInfo | null> = {};
    for (const token of o.tokens.filter(Boolean)) {
      if (!missing.length) break;
      const data = await graphIds(fetchFn, missing, "name,account_id", token);
      if (!data) continue;
      const got = missing.filter((id) => data[id]?.name);
      const accIds = [...new Set(got.map((id) => data[id].account_id).filter(Boolean))];
      const accs = accIds.length ? await graphIds(fetchFn, accIds.map((a) => `act_${a}`), "name", token) : null;
      for (const id of got) {
        const accountId = data[id].account_id || null;
        const info = { name: data[id].name, accountId, accountName: (accountId && accs?.[`act_${accountId}`]?.name) || null };
        found[id] = info;
        out.set(id, info);
      }
      missing = missing.filter((id) => !found[id]);
    }
    for (const id of missing) found[id] = null;
    await saveAdInfo(db, found, o.now);
  } catch (e) {
    console.error("Nama iklan Meta gagal dicari:", e instanceof Error ? e.message : e);
  }
  return out;
}

/** ID → nama saja. */
export async function resolveAdNames(db: Db, values: string[], o: ResolveOptions): Promise<Map<string, string>> {
  const info = await resolveAdInfo(db, values, o);
  return new Map([...info].map(([id, i]) => [id, i.name]));
}

type Utm = Record<string, string> | null | undefined;
const utmIds = (u: Utm) => (u ? [u.utm_content, u.utm_term, u.utm_campaign, u.utm_id] : []).map((v) => (v ?? "").trim()).filter(Boolean);

/** Akun iklan order: dari ID ad, ad set, campaign atau utm_id pertama yang akunnya dikenal. */
export function accountOf(info: Map<string, AdInfo>, utm: Utm): { id: string; name: string | null } | null {
  for (const v of utmIds(utm)) {
    const i = info.get(v);
    if (i?.accountId) return { id: i.accountId, name: i.accountName };
  }
  return null;
}

/** Nama dan akun untuk semua ID di UTM order-order ini, memakai token META_ADS_TOKEN lalu token pixel. */
export async function adInfoForOrders(db: Db, utms: Utm[]): Promise<Map<string, AdInfo>> {
  const values = utms.flatMap(utmIds);
  if (!values.some(isId)) return new Map();
  const { safePixels } = await import("@/lib/meta/pixels");
  const pixelTokens = (await safePixels(db).catch(() => [])).map((p) => p.token);
  const tokens = [process.env.META_ADS_TOKEN ?? "", ...pixelTokens];
  return resolveAdInfo(db, values, { tokens, now: new Date() });
}

/** Nama bila ada, selain itu nilai aslinya. */
export const nameOr = (info: Map<string, AdInfo>, v: string) => info.get(v.trim())?.name ?? v;

/** Label akun: nama bila dikenal, selain itu ID. */
export const accountLabel = (a: { id: string; name: string | null }) => a.name ?? `act_${a.id}`;
