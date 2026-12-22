import { z } from "zod";
import type { Db } from "@/lib/db/sql";
import { DEFAULT_STORE_ID, type StoreDef } from "@/lib/store/site";

/** Pixel milik toko ini saja (kolom store_id, migrasi 20261217000005). Kosong = reglowindonesia.com. */
type SiteRef = Pick<StoreDef, "id"> | null | undefined;
const sid = (site: SiteRef) => site?.id ?? DEFAULT_STORE_ID;

export interface Pixel { key: string; pixel_id: string; token: string; test_code: string }

/** Seperti sanitize_key WordPress: huruf kecil, spasi jadi _, selain [a-z0-9_-] dibuang. */
const pixelKey = (s: string) => s.toLowerCase().trim().replace(/\s+/g, "_").replace(/[^a-z0-9_-]/g, "");

const input = z.object({
  key: z.string().transform(pixelKey).pipe(z.string().min(1, "Isi kunci Pixel, mis. bca").max(40)),
  pixel_id: z.string().transform((s) => s.replace(/\D+/g, "")).pipe(z.string().min(5, "ID Pixel berupa angka").max(30)),
  token: z.string().trim().max(500).regex(/^\S*$/, "Token tidak boleh berisi spasi"),
  test_code: z.string().trim().max(40),
  /** ID akun iklan Meta pemilik Pixel ini (boleh pakai awalan act_). Dipakai untuk Purchase per akun iklan. */
  ad_account_id: z.string().optional().transform((s) => (s ?? "").replace(/\D+/g, "")).pipe(z.string().max(30)),
});

const ensured = new WeakSet<Db>();
/** Kolom ad_account_id ditambahkan sendiri bila migrasinya belum dijalankan. */
async function ensureAccountColumn(db: Db): Promise<void> {
  if (ensured.has(db)) return;
  await db.query("alter table meta_pixels add column if not exists ad_account_id text");
  ensured.add(db);
}

/** Kunci Pixel → ID akun iklan (aman bila kolom belum ada). */
export async function pixelAccounts(db: Db, site?: SiteRef): Promise<Map<string, string>> {
  const rows = await db.query<{ key: string; acc: string | null }>(
    "select key, to_jsonb(p)->>'ad_account_id' acc from meta_pixels p where store_id = $1", [sid(site)]);
  return new Map(rows.filter((r) => r.acc).map((r) => [r.key, String(r.acc)]));
}

export async function listPixels(db: Db, site?: SiteRef): Promise<Pixel[]> {
  return db.query<Pixel>("select key, pixel_id, token, test_code from meta_pixels where store_id = $1 order by created_at, key", [sid(site)]);
}

/** Untuk browser: kunci + ID saja. */
export async function publicPixels(db: Db, site?: SiteRef): Promise<{ key: string; id: string }[]> {
  return (await listPixels(db, site)).map((p) => ({ key: p.key, id: p.pixel_id }));
}

/** Untuk admin: token hanya 4 karakter terakhir. */
export async function pixelsForAdmin(db: Db, site?: SiteRef) {
  const acc = await pixelAccounts(db, site).catch(() => new Map<string, string>());
  return (await listPixels(db, site)).map((p) => ({ key: p.key, pixel_id: p.pixel_id, test_code: p.test_code, token_hint: p.token ? p.token.slice(-4) : "", ad_account_id: acc.get(p.key) ?? "" }));
}

/**
 * Tambah/ubah Pixel untuk satu toko. Token kosong = token lama dipertahankan.
 * Kunci Pixel unik di semua toko: kunci yang sudah dipakai toko lain ditolak.
 */
export async function savePixel(db: Db, raw: z.input<typeof input>, site?: SiteRef): Promise<void> {
  const p = input.parse(raw);
  const [other] = await db.query<{ store_id: string }>("select store_id from meta_pixels where key = $1 and store_id <> $2", [p.key, sid(site)]);
  if (other) throw new Error(`Kunci Pixel "${p.key}" sudah dipakai toko lain. Pakai kunci lain.`);
  await ensureAccountColumn(db);
  await db.query(
    `insert into meta_pixels (key, pixel_id, token, test_code, store_id, ad_account_id) values ($1, $2, $3, $4, $5, nullif($6, ''))
     on conflict (key) do update set pixel_id = excluded.pixel_id, test_code = excluded.test_code, ad_account_id = excluded.ad_account_id,
       token = case when excluded.token = '' then meta_pixels.token else excluded.token end`,
    [p.key, p.pixel_id, p.token, p.test_code, sid(site), p.ad_account_id],
  );
}

export async function deletePixel(db: Db, key: string, site?: SiteRef): Promise<void> {
  await db.query("delete from meta_pixels where key = $1 and store_id = $2", [pixelKey(key), sid(site)]);
}

/** Seperti listPixels, tapi gagal baca = []: tracking tidak boleh menghalangi checkout. */
export async function safePixels(db: Db, site?: SiteRef): Promise<Pixel[]> {
  try { return await listPixels(db, site); } catch { return []; }
}

export async function safePublicPixels(db: Db, site?: SiteRef): Promise<{ key: string; id: string }[]> {
  return (await safePixels(db, site)).map((p) => ({ key: p.key, id: p.pixel_id }));
}
