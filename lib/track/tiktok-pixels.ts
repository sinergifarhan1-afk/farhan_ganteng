import { z } from "zod";
import type { Db } from "@/lib/db/sql";
import { DEFAULT_STORE_ID, type StoreDef } from "@/lib/store/site";
import { ensureTrackTables } from "./schema";

type SiteRef = Pick<StoreDef, "id"> | null | undefined;
const sid = (site: SiteRef) => site?.id ?? DEFAULT_STORE_ID;

export interface TiktokPixel { key: string; pixel_code: string; token: string; test_code: string }

const pixelKey = (s: string) => s.toLowerCase().trim().replace(/\s+/g, "_").replace(/[^a-z0-9_-]/g, "");

const input = z.object({
  key: z.string().transform(pixelKey).pipe(z.string().min(1, "Isi kunci Pixel, mis. utama").max(40)),
  pixel_code: z.string().transform((s) => s.trim().toUpperCase()).pipe(z.string().regex(/^[A-Z0-9]{6,40}$/, "Kode Pixel TikTok berupa huruf dan angka, mis. C1ABCD2EFGH")),
  token: z.string().trim().max(500).regex(/^\S*$/, "Token tidak boleh berisi spasi"),
  test_code: z.string().trim().max(40),
});

export async function listTiktokPixels(db: Db, site?: SiteRef): Promise<TiktokPixel[]> {
  await ensureTrackTables(db);
  return db.query<TiktokPixel>("select key, pixel_code, token, test_code from tiktok_pixels where store_id = $1 order by created_at, key", [sid(site)]);
}

/** Untuk browser: kode Pixel saja. */
export async function publicTiktokPixels(db: Db, site?: SiteRef): Promise<string[]> {
  return (await listTiktokPixels(db, site)).map((p) => p.pixel_code);
}

/** Untuk admin: token hanya 4 karakter terakhir. */
export async function tiktokPixelsForAdmin(db: Db, site?: SiteRef) {
  return (await listTiktokPixels(db, site)).map((p) => ({ key: p.key, pixel_code: p.pixel_code, test_code: p.test_code, token_hint: p.token ? p.token.slice(-4) : "" }));
}

/** Tambah/ubah. Token kosong = token lama dipertahankan. Kunci unik di semua toko. */
export async function saveTiktokPixel(db: Db, raw: z.input<typeof input>, site?: SiteRef): Promise<void> {
  const p = input.parse(raw);
  await ensureTrackTables(db);
  const [other] = await db.query<{ store_id: string }>("select store_id from tiktok_pixels where key = $1 and store_id <> $2", [p.key, sid(site)]);
  if (other) throw new Error(`Kunci Pixel "${p.key}" sudah dipakai toko lain. Pakai kunci lain.`);
  await db.query(
    `insert into tiktok_pixels (key, pixel_code, token, test_code, store_id) values ($1, $2, $3, $4, $5)
     on conflict (key) do update set pixel_code = excluded.pixel_code, test_code = excluded.test_code,
       token = case when excluded.token = '' then tiktok_pixels.token else excluded.token end`,
    [p.key, p.pixel_code, p.token, p.test_code, sid(site)],
  );
}

export async function deleteTiktokPixel(db: Db, key: string, site?: SiteRef): Promise<void> {
  await ensureTrackTables(db);
  await db.query("delete from tiktok_pixels where key = $1 and store_id = $2", [pixelKey(key), sid(site)]);
}

/** Gagal baca = []: tracking tidak boleh menghalangi toko/checkout. */
export async function safeTiktokPixels(db: Db, site?: SiteRef): Promise<TiktokPixel[]> {
  try { return await listTiktokPixels(db, site); } catch { return []; }
}
