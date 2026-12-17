import type { Db } from "@/lib/db/sql";
import { clientIp } from "@/lib/checkout/http";
import { listProductReviews, markHelpful } from "./reviews";

const int = (v: string | null, def: number, min: number, max: number) => {
  const n = Math.trunc(Number(v ?? def));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};

/** GET /api/store/reviews?slug=&offset=&limit=&photo=1&rating=5&kw=meresap&q=&store=1 */
export async function reviewsResponse(db: Db, url: URL, mediaUrl: (path: string) => string, brands?: string[]): Promise<Response> {
  const sp = url.searchParams;
  const slug = (sp.get("slug") ?? "").trim().slice(0, 255);
  const store = sp.get("store") === "1";
  if (!slug && !store) return Response.json({ success: false, message: "Produk tidak diketahui." }, { status: 400 });
  const page = {
    offset: int(sp.get("offset"), 0, 0, 100_000),
    limit: int(sp.get("limit"), 20, 1, 50),
    photo: sp.get("photo") === "1",
    rating: int(sp.get("rating"), 0, 0, 5),
    kw: (sp.get("kw") ?? "").slice(0, 20),
    q: (sp.get("q") ?? "").slice(0, 60),
    store,
    brands,
  };
  const r = await listProductReviews(db, slug, page, mediaUrl);
  return Response.json({ success: true, ...r }, { headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } });
}

// Batas "Membantu" per IP di memori (tanpa tulis database untuk penghitung).
const hits = new Map<string, { n: number; reset: number }>();
export function resetHelpfulMemory(): void { hits.clear(); }

/** POST /api/store/reviews/helpful {id} */
export async function helpfulResponse(req: Request, db: Db): Promise<Response> {
  const ip = clientIp(req), now = Date.now();
  const h = hits.get(ip);
  if (!h || h.reset <= now) hits.set(ip, { n: 1, reset: now + 10 * 60_000 });
  else if (++h.n > 40) return Response.json({ success: false, message: "Terlalu banyak. Coba lagi nanti." }, { status: 429 });
  let id = 0;
  try { id = Math.trunc(Number((await req.json())?.id)); } catch { id = 0; }
  if (!(id > 0)) return Response.json({ success: false, message: "Ulasan tidak diketahui." }, { status: 400 });
  const n = await markHelpful(db, id);
  if (n === null) return Response.json({ success: false, message: "Ulasan tidak ditemukan." }, { status: 404 });
  return Response.json({ success: true, helpful: n }, { headers: { "Cache-Control": "no-store" } });
}
