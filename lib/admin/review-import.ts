import { currentStore } from "@/lib/store/site";
import type { Db } from "@/lib/db/sql";

/** Satu baris ekspor ulasan TikTok Shop (kolom: rating, review_text, review_date, order_id, product_id, sku_id). */
export type TiktokReviewRow = Record<string, string | undefined>;

export interface ReviewImportResult {
  added: number;
  duplicate: number;
  unmapped: Record<string, number>; // sku_id TikTok yang belum dipetakan ke produk -> jumlah ulasan
  invalid: number;
}

const NAME = "Pembeli TikTok Shop";
const SOURCE = "TikTok Shop";

/**
 * Simpan ulasan TikTok Shop ke produk toko lewat tabel review_sku_map (channel 'tiktok').
 * Ulasan dikenali dari order_id + sku_id, jadi impor ulang tidak menggandakan.
 * review_date dari ekspor TikTok dianggap jam WIB.
 */
export async function importTiktokReviews(db: Db, rows: TiktokReviewRow[], store: string = currentStore().id): Promise<ReviewImportResult> {
  const map = new Map(
    (await db.query<{ sku_id: string; product_id: number; variant: string | null }>(
      "select sku_id, product_id, variant from review_sku_map where channel = 'tiktok' and store_id = $1", [store],
    )).map((m) => [m.sku_id, m]),
  );
  const res: ReviewImportResult = { added: 0, duplicate: 0, unmapped: {}, invalid: 0 };
  const batch: { pid: number; rating: number; text: string | null; variant: string | null; ext: string; at: string }[] = [];
  const seen = new Set<string>();

  for (const r of rows) {
    const order = String(r.order_id ?? "").trim();
    const sku = String(r.sku_id ?? "").trim();
    const rating = Number(String(r.rating ?? "").trim());
    const date = String(r.review_date ?? "").trim();
    const at = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(date) ? `${date.replace(" ", "T")}+07:00` : "";
    if (!order || !sku || !Number.isInteger(rating) || rating < 1 || rating > 5 || !at || Number.isNaN(Date.parse(at))) {
      res.invalid++;
      continue;
    }
    const m = map.get(sku);
    if (!m) {
      res.unmapped[sku] = (res.unmapped[sku] ?? 0) + 1;
      continue;
    }
    const ext = `tts:${order}:${sku}`;
    if (seen.has(ext)) { res.duplicate++; continue; }
    seen.add(ext);
    const text = String(r.review_text ?? "").trim();
    batch.push({ pid: Number(m.product_id), rating, text: text || null, variant: m.variant, ext, at });
  }

  for (let i = 0; i < batch.length; i += 500) {
    const part = batch.slice(i, i + 500);
    const added = await db.query<{ id: number }>(
      `insert into reviews (product_id, name, rating, text, variant, source, ext_id, reviewed_at, store_id)
       select t.pid, $1, t.rating, t.text, t.variant, $2, t.ext, t.at, $9
         from unnest($3::bigint[], $4::smallint[], $5::text[], $6::text[], $7::text[], $8::timestamptz[]) as t(pid, rating, text, variant, ext, at)
       on conflict (store_id, ext_id) do nothing returning id`,
      [NAME, SOURCE, part.map((b) => b.pid), part.map((b) => b.rating), part.map((b) => b.text), part.map((b) => b.variant), part.map((b) => b.ext), part.map((b) => b.at), store],
    );
    res.added += added.length;
    res.duplicate += part.length - added.length;
  }
  return res;
}
