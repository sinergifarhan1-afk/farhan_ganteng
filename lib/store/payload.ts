import { REVIEW_KEYWORDS, publicKeywords } from "./review-keywords";
import { config } from "@/lib/config";
import type { Db } from "@/lib/db/sql";
import type { ImageRow, ProductRow, VariantRow } from "@/lib/db/types";
import { getSettings } from "@/lib/settings";
import { plain } from "@/lib/text";
import { toStoreProduct } from "./product";
import { REVIEW_ORDER, reviewOut, type ReviewRow } from "./reviews";
import { pinnedSlug } from "@/lib/live/youtube";
import { BRANDS, STORES, type StoreDef } from "./site";
import { scanInfoOf } from "./scan-products";

export interface PayloadOptions {
  baseUrl: string;
  mediaUrl: (path: string) => string;
  now: Date;
  /** Kunci YouTube Data API tersedia (env atau admin); nilainya tidak pernah masuk payload. */
  youtubeKey?: boolean;
  /** Toko yang dibangun (brand yang tampil + pengaturan per toko). Kosong = reglowindonesia.com. */
  site?: StoreDef;
}

interface Voucher { code: string; type: string; value: number; min: number; max: number; label: string; until: string | null }

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const lines = (v: unknown) => str(v).split(/\r\n|\r|\n/).map((s) => s.trim()).filter(Boolean);
/** Tanggal hari ini (YYYY-MM-DD) zona Asia/Jakarta. */
const jakartaDate = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d);

/** Data untuk <script id="rgt-data">. Bentuknya sama dengan RGT_Front::data di plugin. */
export async function buildStorePayload(db: Db, o: PayloadOptions) {
  const site = o.site ?? STORES.reglow;
  const s = await getSettings(db, site);
  const media = (v: unknown) => {
    const x = str(v);
    return x === "" || /^https?:\/\//.test(x) ? x : o.mediaUrl(x.replace(/^\/+/, ""));
  };

  const products = await db.query<ProductRow>(
    "select * from products where store_id = $2 and status = 'publish' and (stock is null or stock <> 0) and brand = any($1::text[]) order by sort_order, id",
    [site.brands, site.id],
  );
  const ids = products.map((p) => p.id);
  // Berurutan (bukan Promise.all): koneksi pooler dan PGlite lokal tidak suka query paralel di satu koneksi.
  const variants = await db.query<VariantRow & { product_id: number }>("select * from product_variants where product_id = any($1::bigint[])", [ids]);
  const images = await db.query<ImageRow & { product_id: number }>("select id, product_id, path, position, src_url from product_images where product_id = any($1::bigint[]) and path is not null", [ids]);
  const cats = await db.query<{ product_id: number; id: number; slug: string; name: string; image: string | null; banner: string | null; home: boolean | null; position: number }>(
      // banner dan home lewat to_jsonb: aman bila kolomnya belum ada di database
      "select cp.product_id, c.id, c.slug, c.name, c.image, to_jsonb(c)->>'banner' banner, (to_jsonb(c)->>'home')::boolean home, c.position from category_product cp join categories c on c.id = cp.category_id where cp.product_id = any($1::bigint[]) order by c.position, c.id",
      [ids],
  );
  const group = <T extends { product_id: number }>(rows: T[]) => {
    const m = new Map<number, T[]>();
    for (const r of rows) m.set(Number(r.product_id), [...(m.get(Number(r.product_id)) ?? []), r]);
    return m;
  };
  const vBy = group(variants), iBy = group(images), cBy = group(cats);
  const badgeAll = str(s.badge_all);

  const categoryCount = new Map<number, { slug: string; name: string; count: number; image: string; banner: string; home: boolean; position: number; id: number }>();
  for (const c of cats) {
    const cur = categoryCount.get(Number(c.id));
    if (cur) cur.count++;
    else categoryCount.set(Number(c.id), { slug: c.slug, name: plain(c.name), count: 1, image: media(c.image), banner: media(c.banner), home: c.home === true, position: c.position, id: Number(c.id) });
  }

  const today = jakartaDate(o.now);
  const vouchers = ((s.vouchers ?? []) as unknown as Voucher[])
    // Voucher khusus kode tidak dikirim ke browser (kodenya rahasia).
    .filter((v) => v && v.code && (!v.until || v.until >= today) && !(v as { secret?: unknown }).secret)
    .map((v) => ({
      code: str(v.code).replace(/[^A-Za-z0-9_-]/g, "").toUpperCase(),
      type: ["nominal", "persen", "ongkir_cod", "ongkir_tf"].includes(v.type) ? v.type : "nominal",
      value: Number(v.value) || 0,
      min: Math.trunc(Number(v.min) || 0),
      max: Math.trunc(Number(v.max) || 0),
      label: str(v.label) || str(v.code),
      until: str(v.until),
    }));

  // Harga "Dengan Voucher" di toko. Sejak 17 Des 2026 (permintaan Rene) toko memilih sendiri voucher terbaik yang
  // syaratnya (min. belanja) terpenuhi untuk 1 pcs, sama dengan checkout; nilai ini hanya penanda fitur aktif.
  // "AUTO" = aktif; kode voucher lama (mis. DISKON25, default bila belum disimpan) tetap berarti aktif; kosong = mati.
  const pvCode = (s.price_voucher === undefined ? "DISKON25" : str(s.price_voucher)).toUpperCase();
  const productVouchers = vouchers.filter((v) => (v.type === "nominal" || v.type === "persen") && v.value > 0);
  const pv = productVouchers.find((v) => v.code === pvCode);
  const price_voucher = pvCode === "AUTO" && productVouchers.length
    ? { code: "AUTO", label: "", type: "auto", value: 0, min: 0, max: 0, until: "" }
    : pv ? { code: pv.code, label: pv.label, type: pv.type, value: pv.value, min: pv.min, max: pv.max, until: pv.until } : null;

  const routines = await db.query<{ id: number; slug: string; name: string; desc: string | null; image: string | null; concerns: string[]; types: string[] }>(
    "select * from routines where store_id = $1 order by position, id",
    [site.id],
  );
  const steps = await db.query<{ routine_id: number; time: string; step: string; core: boolean; slug: string }>(
    // Langkah dengan produk brand lain (tidak dijual di toko ini) dilewati.
    "select s.routine_id, s.time, s.step, s.core, p.slug from routine_steps s join products p on p.id = s.product_id where p.store_id = $2 and p.brand = any($1::text[]) order by s.position, s.id",
    [site.brands, site.id],
  );
  // Rutinitas yang punya langkah (dari brand mana pun); rutinitas tanpa langkah tetap tampil seperti sebelumnya.
  const allSteps = new Set((await db.query<{ routine_id: number }>("select distinct s.routine_id from routine_steps s join routines r on r.id = s.routine_id where r.store_id = $1", [site.id])).map((r) => Number(r.routine_id)));
  const reviews = await db.query<ReviewRow>(
    // Per produk maks 10 (urutan sama dengan API ulasan); sisanya dimuat lewat /api/store/reviews saat diminta.
    `select * from (
       select r.*, p.slug, row_number() over (partition by r.product_id order by ${REVIEW_ORDER}) rn
       from reviews r join products p on p.id = r.product_id where p.store_id = $2 and p.brand = any($1::text[])) x
     where rn <= 10 order by coalesce(reviewed_at, created_at) desc`,
    [site.brands, site.id],
  );
  // Jumlah ulasan asli per produk (semua & berfoto) dan rata-rata bintang, untuk ringkasan dan tombol "Lihat semua ulasan".
  // Ditambah hitungan per bintang (s1..s5) dan per kata kunci (k_<key>) untuk halaman Penilaian & Ulasan.
  const counts = await db.query<Record<string, unknown> & { slug: string; all: number; photo: number; avg: string }>(
    `select p.slug, count(*)::int "all", count(*) filter (where cardinality(r.photos) > 0)::int photo, round(avg(r.rating), 1) avg,
       ${[1, 2, 3, 4, 5].map((n) => `count(*) filter (where r.rating = ${n})::int s${n}`).join(", ")},
       ${REVIEW_KEYWORDS.map((k, i) => `count(*) filter (where coalesce(r.text, '') ~* $${i + 3})::int k_${k.key}`).join(", ")}
       from reviews r join products p on p.id = r.product_id where p.store_id = $2 and p.status = 'publish' and p.brand = any($1::text[]) group by p.slug`,
    [site.brands, site.id, ...REVIEW_KEYWORDS.map((k) => k.re)],
  );

  return {
    store: {
      name: str(s.store_name), logo: media(s.store_logo), cover: media(s.store_cover),
      rating: str(s.store_rating), followers: str(s.store_followers), videos: str(s.store_videos),
      stats: lines(s.store_stats), chat_url: str(s.chat_url), live_url: str(s.live_url), live_video: media(s.live_video),
      live_brands: liveBrands(s.live_brands, site.brands, media),
    },
    // Sama dengan RGT_Front::data. feed kosong: toko.js membaca komentar lewat chat_api (di-cache CDN).
    live: {
      source: str(s.live_source) === "youtube" && str(s.yt_channel).trim() !== "" && o.youtubeKey ? "youtube" : "video",
      offline: str(s.live_offline),
      chat: ["youtube", "yes"].includes(str(s.live_chat)),
      web: str(s.live_chat) === "web",
      feed: "",
      chat_api: `${o.baseUrl}/api/live/chat`,
      viewer: `${o.baseUrl}/api/live/viewer`,
      pinned: await pinnedSlug(db),
      endpoint: `${o.baseUrl}/api/live/status`,
    },
    // Tab brand, hanya untuk tema "space"; toko.js menampilkan brand yang punya produk.
    ...(site.theme === "space" ? { brands: site.brands.map((id) => ({ id, name: BRANDS[id] })) } : {}),
    badge_all: badgeAll,
    home: `${o.baseUrl}/`,
    checkout_url: `${o.baseUrl}/checkout`,
    banners: ((s.banners ?? []) as unknown as { image?: string; link?: string; title?: string }[])
      .filter((b) => b?.image).map((b) => ({ image: media(b.image), link: str(b.link), title: str(b.title) })),
    vouchers,
    price_voucher,
    membership: { enabled: !!s.membership_enabled, title: str(s.membership_title), text: str(s.membership_text), url: str(s.membership_url) },
    trust: ((s.trust_badges ?? []) as unknown as { title?: string; text?: string }[]).filter((t) => t?.title).slice(0, 3).map((t) => ({ title: str(t.title), text: str(t.text) })),
    // Rutinitas yang semua langkahnya produk brand lain (mis. rutinitas Amura di reglowindonesia.com) disembunyikan.
    routines: routines.filter((r) => !allSteps.has(Number(r.id)) || steps.some((x) => Number(x.routine_id) === Number(r.id))).map((r) => ({
      slug: r.slug, name: plain(r.name), desc: plain(str(r.desc).replace(/<[^>]*>/g, "")), image: media(r.image),
      steps: steps.filter((x) => Number(x.routine_id) === Number(r.id)).map((x) => ({ time: x.time, step: x.step, product: x.slug, core: !!x.core })),
      concerns: r.concerns ?? [], types: r.types ?? [],
    })),
    reviews: reviews.map((r) => reviewOut(r, media)),
    review_counts: Object.fromEntries(counts.map((c) => [c.slug, {
      all: Number(c.all), photo: Number(c.photo), avg: Number(c.avg),
      stars: [1, 2, 3, 4, 5].map((n) => Number(c[`s${n}`] ?? 0)),
      kw: Object.fromEntries(REVIEW_KEYWORDS.map((k) => [k.key, Number(c[`k_${k.key}`] ?? 0)])),
    }])),
    review_keywords: publicKeywords(),
    concerns: config.concerns,
    skin_types: config.skin_types,
    categories: [...categoryCount.values()].sort((a, b) => a.position - b.position || a.id - b.id)
      .map(({ slug, name, count, image, banner, home }) => ({ slug, name, count, image, banner, home })),
    products: products.map((p) => ({ ...toStoreProduct(
      { ...p, variants: vBy.get(Number(p.id)) ?? [], images: iBy.get(Number(p.id)) ?? [], categories: (cBy.get(Number(p.id)) ?? []).map((c) => c.slug) },
      { badgeAll, now: o.now, mediaUrl: o.mediaUrl, baseUrl: o.baseUrl },
    ), ...(site.theme === "space" ? scanInfoOf(p.shopee_id) : {}) })),
    now: o.now.getTime(),
  };
}

export type StorePayload = Awaited<ReturnType<typeof buildStorePayload>>;

/** JSON untuk <script type="application/json">: "<" di-escape agar tidak bisa menutup tag. */
export function serializePayload(p: StorePayload): string {
  return JSON.stringify(p).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

/**
 * Live per brand untuk pop-up: hanya brand yang dijual toko ini dan punya link Live.
 * toko.js memilih live sesuai brand produk/kategori yang sedang dibuka; brand tanpa isian memakai Live toko.
 */
export function liveBrands(raw: unknown, brands: readonly string[], media: (v: unknown) => string): Record<string, { url: string; video: string }> {
  const out: Record<string, { url: string; video: string }> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const b of brands) {
    const v = (raw as Record<string, unknown>)[b] as { url?: unknown; video?: unknown } | undefined;
    const url = String(v?.url ?? "").trim();
    if (url) out[b] = { url, video: media(v?.video) };
  }
  return out;
}
