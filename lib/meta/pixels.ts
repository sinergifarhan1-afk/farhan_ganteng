import { z } from "zod";
import type { Db } from "@/lib/db/sql";

export interface Pixel { key: string; pixel_id: string; token: string; test_code: string }

/** Seperti sanitize_key WordPress: huruf kecil, spasi jadi _, selain [a-z0-9_-] dibuang. */
const pixelKey = (s: string) => s.toLowerCase().trim().replace(/\s+/g, "_").replace(/[^a-z0-9_-]/g, "");

const input = z.object({
  key: z.string().transform(pixelKey).pipe(z.string().min(1, "Isi kunci Pixel, mis. bca").max(40)),
  pixel_id: z.string().transform((s) => s.replace(/\D+/g, "")).pipe(z.string().min(5, "ID Pixel berupa angka").max(30)),
  token: z.string().trim().max(500).regex(/^\S*$/, "Token tidak boleh berisi spasi"),
  test_code: z.string().trim().max(40),
});

export async function listPixels(db: Db): Promise<Pixel[]> {
  return db.query<Pixel>("select key, pixel_id, token, test_code from meta_pixels order by created_at, key");
}

/** Untuk browser: kunci + ID saja. */
export async function publicPixels(db: Db): Promise<{ key: string; id: string }[]> {
  return (await listPixels(db)).map((p) => ({ key: p.key, id: p.pixel_id }));
}

/** Untuk admin: token hanya 4 karakter terakhir. */
export async function pixelsForAdmin(db: Db) {
  return (await listPixels(db)).map((p) => ({ key: p.key, pixel_id: p.pixel_id, test_code: p.test_code, token_hint: p.token ? p.token.slice(-4) : "" }));
}

/** Tambah/ubah Pixel. Token kosong = token lama dipertahankan. */
export async function savePixel(db: Db, raw: z.input<typeof input>): Promise<void> {
  const p = input.parse(raw);
  await db.query(
    `insert into meta_pixels (key, pixel_id, token, test_code) values ($1, $2, $3, $4)
     on conflict (key) do update set pixel_id = excluded.pixel_id, test_code = excluded.test_code,
       token = case when excluded.token = '' then meta_pixels.token else excluded.token end`,
    [p.key, p.pixel_id, p.token, p.test_code],
  );
}

export async function deletePixel(db: Db, key: string): Promise<void> {
  await db.query("delete from meta_pixels where key = $1", [pixelKey(key)]);
}

/** Seperti listPixels, tapi gagal baca = []: tracking tidak boleh menghalangi checkout. */
export async function safePixels(db: Db): Promise<Pixel[]> {
  try { return await listPixels(db); } catch { return []; }
}

export async function safePublicPixels(db: Db): Promise<{ key: string; id: string }[]> {
  return (await safePixels(db)).map((p) => ({ key: p.key, id: p.pixel_id }));
}
