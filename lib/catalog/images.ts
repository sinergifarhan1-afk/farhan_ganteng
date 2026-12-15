import { createHash } from "node:crypto";
import type { Db } from "@/lib/db/sql";

export interface DownloadOptions {
  upload: (path: string, bytes: Uint8Array, contentType: string) => Promise<void>;
  fetchFn?: typeof fetch;
  limit?: number;
}

const MAX_ATTEMPTS = 2;
const EXT: Record<string, string> = { "image/png": "png", "image/webp": "webp" };

/** Unduh sebagian foto yang masih antre. Gagal = dicatat; produk tetap ada. */
export async function downloadPendingImages(db: Db, o: DownloadOptions): Promise<{ done: number; failed: number; remaining: number }> {
  const fetchFn = o.fetchFn ?? fetch;
  const rows = await db.query<{ id: number; product_id: number; src_url: string }>(
    "select id, product_id, src_url from product_images where path is null and src_url is not null and attempts < $1 order by id limit $2",
    [MAX_ATTEMPTS, o.limit ?? 20],
  );
  let done = 0;
  let failed = 0;
  for (const r of rows) {
    try {
      const res = await fetchFn(r.src_url, { signal: AbortSignal.timeout(20000) });
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (!res.ok || bytes.length === 0) throw new Error(`HTTP ${res.status}`);
      const type = (res.headers.get("content-type") ?? "").split(";")[0];
      const path = `products/${r.product_id}/${createHash("md5").update(r.src_url).digest("hex")}.${EXT[type] ?? "jpg"}`;
      await o.upload(path, bytes, type || "image/jpeg");
      await db.query("update product_images set path = $2, failed_at = null where id = $1", [r.id, path]);
      done++;
    } catch {
      await db.query("update product_images set attempts = attempts + 1, failed_at = now() where id = $1", [r.id]);
      failed++;
    }
  }
  const [left] = await db.query<{ n: string }>("select count(*) n from product_images where path is null and src_url is not null and attempts < $1", [MAX_ATTEMPTS]);
  return { done, failed, remaining: Number(left.n) };
}
