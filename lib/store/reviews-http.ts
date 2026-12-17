import type { Db } from "@/lib/db/sql";
import { listProductReviews } from "./reviews";

const int = (v: string | null, def: number, min: number, max: number) => {
  const n = Math.trunc(Number(v ?? def));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};

/** GET /api/store/reviews?slug=&offset=&limit=&photo=1 */
export async function reviewsResponse(db: Db, url: URL, mediaUrl: (path: string) => string, brands?: string[]): Promise<Response> {
  const slug = (url.searchParams.get("slug") ?? "").trim().slice(0, 255);
  if (!slug) return Response.json({ success: false, message: "Produk tidak diketahui." }, { status: 400 });
  const page = {
    offset: int(url.searchParams.get("offset"), 0, 0, 100_000),
    limit: int(url.searchParams.get("limit"), 20, 1, 50),
    photo: url.searchParams.get("photo") === "1",
    brands,
  };
  const r = await listProductReviews(db, slug, page, mediaUrl);
  return Response.json({ success: true, ...r }, { headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } });
}
