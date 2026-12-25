import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { browserMap, EVENTS, isOwnedByOrder, metaKind, tiktokName } from "@/lib/track/events";
import { logEvents, parseBatch } from "@/lib/track/log";
import { forwardEvents, metaEvent, tiktokEvent } from "@/lib/track/forward";
import { resetTrackMemory, trackHandler } from "@/lib/track/http";
import { deleteTiktokPixel, listTiktokPixels, publicTiktokPixels, saveTiktokPixel, tiktokPixelsForAdmin } from "@/lib/track/tiktok-pixels";

let db: Db;
beforeEach(async () => {
  ({ db } = await createTestDb());
  resetTrackMemory();
});

const batch = (events: unknown[], extra: Record<string, unknown> = {}) => ({
  vid: "v_abc12345", sid: "s_1", fbp: "fb.1.1.2", fbc: "", ttp: "ttp123", ttclid: "", ref: "https://instagram.com/",
  utm: { source: "ig", campaign: "promo" }, events, ...extra,
});

describe("daftar event", () => {
  it("event standar Meta, kustom Meta, dan TikTok standar saja", () => {
    expect(metaKind("ViewContent")).toBe("standard");
    expect(metaKind("ViewCategory")).toBe("custom");
    expect(metaKind("ProductInterest")).toBe("custom");
    expect(tiktokName("ViewContent")).toBe("ViewContent");
    expect(tiktokName("Purchase")).toBe("CompletePayment");
    expect(tiktokName("ViewCategory")).toBeNull();
    expect(isOwnedByOrder("Purchase")).toBe(true);
    expect(isOwnedByOrder("AddToCart")).toBe(false);
    expect(Object.keys(EVENTS)).toEqual(expect.arrayContaining([
      "PageView", "ViewCategory", "ViewContent", "Search", "SelectVariant", "ViewReviews", "ProductInterest",
      "AddToCart", "RemoveFromCart", "ViewCart", "InitiateCheckout", "AddPaymentInfo", "Purchase",
      "ViewLive", "Contact", "ClaimVoucher", "ApplyVoucherCode",
    ]));
    expect(browserMap().ViewCategory).toEqual({ m: "c", t: "" });
    expect(browserMap().Purchase).toEqual({ m: "s", t: "CompletePayment" });
  });
});

describe("parseBatch", () => {
  it("buang event tak dikenal dan parameter asing, potong teks panjang", () => {
    const b = parseBatch(batch([
      { n: "ViewContent", id: "e1", url: "https://reglowindonesia.com/#/p/serum", p: { content_ids: ["12"], value: 90000, currency: "IDR", _slug: "serum", evil: "<x>" } },
      { n: "Hack", id: "e2", url: "/", p: {} },
      { n: "Search", id: "e3", url: "/", p: { search_string: "x".repeat(500) } },
    ]));
    expect(b).not.toBeNull();
    expect(b!.events.map((e) => e.n)).toEqual(["ViewContent", "Search"]);
    expect(b!.events[0].p).toEqual({ content_ids: ["12"], value: 90000, currency: "IDR", _slug: "serum" });
    expect(String(b!.events[1].p.search_string).length).toBe(100);
  });

  it("tolak tanpa ID pengunjung, terlalu banyak event, atau bukan objek", () => {
    expect(parseBatch(null)).toBeNull();
    expect(parseBatch(batch([{ n: "PageView", id: "e1", url: "/" }], { vid: "" }))).toBeNull();
    expect(parseBatch(batch([{ n: "PageView", id: "e1", url: "/" }], { vid: "a b<script>" }))).toBeNull();
    expect(parseBatch(batch(Array.from({ length: 40 }, (_, i) => ({ n: "PageView", id: "e" + i, url: "/" }))))!.events).toHaveLength(25);
  });
});

describe("logEvents", () => {
  it("simpan perilaku per pengunjung: produk, kategori, kata cari, sumber", async () => {
    const b = parseBatch(batch([
      { n: "ViewCategory", id: "e1", url: "/#/kategori/serum", p: { content_category: "Serum" } },
      { n: "ViewContent", id: "e2", url: "/#/p/serum", p: { content_ids: ["12"], value: 90000, currency: "IDR", _slug: "serum" } },
      { n: "Search", id: "e3", url: "/#/cari/toner", p: { search_string: "Toner" } },
    ]))!;
    await logEvents(db, "reglow", b, { ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)" });
    const rows = await db.query<Record<string, unknown>>(
      "select store_id, visitor_id, session_id, event, event_id, product_slug, category, search, value::float8 as value, device, utm->>'source' as src, referrer from visitor_events order by id",
    );
    expect(rows).toEqual([
      expect.objectContaining({ store_id: "reglow", visitor_id: "v_abc12345", session_id: "s_1", event: "ViewCategory", category: "Serum", product_slug: null, device: "mobile", src: "ig", referrer: "https://instagram.com/" }),
      expect.objectContaining({ event: "ViewContent", event_id: "e2", product_slug: "serum", value: 90000 }),
      expect.objectContaining({ event: "Search", search: "toner" }),
    ]);
  });
});

describe("forward", () => {
  const ev = { n: "AddToCart", id: "ATC-1", url: "https://reglowindonesia.com/#/p/serum", p: { content_ids: ["12"], contents: [{ id: "12", quantity: 2, item_price: 90000 }], content_name: "Serum", value: 180000, currency: "IDR", _slug: "serum" } };
  const ctx = { ip: "1.2.3.4", ua: "UA", now: new Date("2026-12-17T10:00:00Z") };

  it("Meta CAPI: event_id sama dengan Pixel, data pribadi hanya hash, parameter _ tidak dikirim", () => {
    const b = parseBatch(batch([ev]))!;
    const m = metaEvent(b, b.events[0], ctx);
    expect(m).toMatchObject({
      event_name: "AddToCart", event_id: "ATC-1", action_source: "website", event_time: 1797501600,
      event_source_url: "https://reglowindonesia.com/#/p/serum",
      user_data: { client_ip_address: "1.2.3.4", client_user_agent: "UA", fbp: "fb.1.1.2" },
      custom_data: { content_ids: ["12"], value: 180000, currency: "IDR", content_name: "Serum" },
    });
    expect((m.user_data.external_id as string[])[0]).toMatch(/^[a-f0-9]{64}$/);
    expect(m.custom_data).not.toHaveProperty("_slug");
    expect(m.user_data).not.toHaveProperty("fbc");
  });

  it("TikTok Events API: nama standar, contents dengan content_id", () => {
    const b = parseBatch(batch([ev]))!;
    const t = tiktokEvent(b, b.events[0], ctx)!;
    expect(t).toMatchObject({
      event: "AddToCart", event_id: "ATC-1", event_time: 1797501600,
      user: { ip: "1.2.3.4", user_agent: "UA", ttp: "ttp123" },
      properties: { currency: "IDR", value: 180000, content_type: "product", contents: [{ content_id: "12", quantity: 2, price: 90000, content_name: "Serum" }] },
      page: { url: "https://reglowindonesia.com/#/p/serum", referrer: "https://instagram.com/" },
    });
    expect(tiktokEvent(b, { ...b.events[0], n: "ViewCategory" }, ctx)).toBeNull();
  });

  it("kirim ke semua Pixel yang punya token; event milik order dilewati", async () => {
    const calls: { url: string; body: string; headers: Record<string, string> }[] = [];
    const fake = (async (url: string, init: RequestInit) => {
      calls.push({ url, body: String(init.body), headers: (init.headers ?? {}) as Record<string, string> });
      return new Response("{\"code\":0}", { status: 200 });
    }) as unknown as typeof fetch;
    const b = parseBatch(batch([ev, { n: "Purchase", id: "PUR-X", url: "/", p: { value: 1 } }, { n: "ViewCategory", id: "VC-1", url: "/", p: { content_category: "Serum" } }]))!;
    await forwardEvents({
      fetch: fake,
      meta: [{ key: "a", pixel_id: "111", token: "TA", test_code: "TEST1" }, { key: "b", pixel_id: "222", token: "", test_code: "" }, { key: "c", pixel_id: "333", token: "TC", test_code: "" }],
      tiktok: [{ key: "t", pixel_code: "CABC123", token: "TT", test_code: "" }],
    }, b, ctx);
    const meta = calls.filter((c) => c.url.includes("graph.facebook.com"));
    expect(meta.map((c) => c.url)).toEqual(["https://graph.facebook.com/v21.0/111/events", "https://graph.facebook.com/v21.0/333/events"]);
    const sent = JSON.parse(new URLSearchParams(meta[0].body).get("data")!);
    expect(sent.map((e: { event_name: string }) => e.event_name)).toEqual(["AddToCart", "ViewCategory"]);
    expect(new URLSearchParams(meta[0].body).get("test_event_code")).toBe("TEST1");
    const tt = calls.filter((c) => c.url.includes("tiktok"));
    expect(tt).toHaveLength(1);
    expect(tt[0].url).toBe("https://business-api.tiktok.com/open_api/v1.3/event/track/");
    expect(tt[0].headers["Access-Token"]).toBe("TT");
    const body = JSON.parse(tt[0].body);
    expect(body).toMatchObject({ event_source: "web", event_source_id: "CABC123" });
    expect(body.data.map((e: { event: string }) => e.event)).toEqual(["AddToCart"]);
  });

  it("gagal kirim tidak melempar error", async () => {
    const b = parseBatch(batch([ev]))!;
    const boom = (async () => { throw new Error("down"); }) as unknown as typeof fetch;
    await expect(forwardEvents({ fetch: boom, meta: [{ key: "a", pixel_id: "1", token: "T", test_code: "" }], tiktok: [] }, b, ctx)).resolves.toBeUndefined();
  });
});

describe("catatan internal (pop-up, notifikasi)", () => {
  const names = ["PopupShown", "PopupClicked", "PopupClosed", "PushEnabled"];
  it("tidak diteruskan server ke Meta maupun TikTok", async () => {
    const calls: string[] = [];
    const fake = (async (u: string) => { calls.push(u); return new Response("{}"); }) as unknown as typeof fetch;
    const b = parseBatch(batch(names.map((n) => ({ n, id: n, url: "/", p: { content_category: "Judul" } }))), true)!;
    expect(b.events.map((e) => e.n)).toEqual(names);
    await forwardEvents({ fetch: fake, meta: [{ key: "a", pixel_id: "111", token: "TA", test_code: "" }], tiktok: [{ key: "t", pixel_code: "CABC123", token: "TT", test_code: "" }] }, b, { ip: "", ua: "", now: new Date() });
    expect(calls).toEqual([]);
    for (const n of names) expect(browserMap(true)[n]).toEqual({ m: "", t: "" });
  });
});

describe("Pixel TikTok", () => {
  it("simpan, token lama dipertahankan bila dikosongkan, admin hanya melihat 4 karakter", async () => {
    await saveTiktokPixel(db, { key: "Utama", pixel_code: " cabc123xyz ", token: "rahasia-token-1234", test_code: "" });
    await saveTiktokPixel(db, { key: "utama", pixel_code: "CABC123XYZ", token: "", test_code: "TEST9" });
    expect(await listTiktokPixels(db)).toEqual([{ key: "utama", pixel_code: "CABC123XYZ", token: "rahasia-token-1234", test_code: "TEST9" }]);
    expect(await publicTiktokPixels(db)).toEqual(["CABC123XYZ"]);
    expect(await tiktokPixelsForAdmin(db)).toEqual([{ key: "utama", pixel_code: "CABC123XYZ", test_code: "TEST9", token_hint: "1234" }]);
    await expect(saveTiktokPixel(db, { key: "x", pixel_code: "ab", token: "", test_code: "" })).rejects.toThrow();
    await deleteTiktokPixel(db, "utama");
    expect(await listTiktokPixels(db)).toEqual([]);
  });

  it("per toko", async () => {
    await saveTiktokPixel(db, { key: "cck", pixel_code: "CCCK0001", token: "", test_code: "" }, { id: "ceritacantikku" });
    expect(await publicTiktokPixels(db)).toEqual([]);
    expect(await publicTiktokPixels(db, { id: "ceritacantikku" })).toEqual(["CCCK0001"]);
  });
});

describe("POST /api/track", () => {
  const req = (b: unknown) => new Request("https://x/api/track", { method: "POST", body: typeof b === "string" ? b : JSON.stringify(b), headers: { "x-forwarded-for": "9.9.9.9", "user-agent": "UA" } });

  it("simpan lalu jadwalkan penerusan; selalu 204", async () => {
    let queued: (() => Promise<void>) | null = null;
    const res = await trackHandler(req(batch([{ n: "PageView", id: "PV-1", url: "/" }])), { db, site: "reglow", later: (fn) => { queued = fn; }, fetch: (async () => new Response("{}")) as unknown as typeof fetch });
    expect(res.status).toBe(204);
    expect(await db.query("select event from visitor_events")).toEqual([{ event: "PageView" }]);
    expect(queued).not.toBeNull();
  });

  it("permintaan rusak: 400, tidak menyimpan", async () => {
    const res = await trackHandler(req("bukan json"), { db, site: "reglow", later: () => {} });
    expect(res.status).toBe(400);
    expect(await db.query("select 1 from visitor_events")).toEqual([]);
  });
});

describe("POST /api/track ringan (satu koneksi DB dipakai seluruh situs)", () => {
  const req = (ip = "9.9.9.9") => new Request("https://x/api/track", { method: "POST", body: JSON.stringify(batch([{ n: "PageView", id: "PV-1", url: "/" }])), headers: { "x-forwarded-for": ip, "user-agent": "UA" } });
  function counting(inner: Db) {
    const seen: string[] = [];
    return { seen, db: { query: (t: string, p?: unknown[]) => { seen.push(t.trim().split(/\s+/).slice(0, 3).join(" ")); return inner.query(t, p as never); }, tx: inner.tx } as Db };
  }

  it("batas permintaan di memori: tidak menulis ke database, permintaan ke-601 ditolak", async () => {
    const c = counting(db);
    const ctx = { db: c.db, site: "reglow", later: () => {} };
    for (let i = 0; i < 600; i++) expect((await trackHandler(req(), ctx)).status).toBe(204);
    expect((await trackHandler(req(), ctx)).status).toBe(429);
    expect((await trackHandler(req("8.8.8.8"), ctx)).status).toBe(204);
    expect(c.seen.some((q) => /throttle/i.test(q))).toBe(false);
  });

  it("daftar Pixel dibaca sekali per 5 menit, berurutan; tanpa Pixel tidak ada penerusan", async () => {
    let t = new Date("2026-12-17T10:00:00Z");
    const jobs: (() => Promise<void>)[] = [];
    const sent: string[] = [];
    const fake = (async (u: string) => { sent.push(u); return new Response("{}"); }) as unknown as typeof fetch;
    const c = counting(db);
    const ctx = { db: c.db, site: "reglow", later: (fn: () => Promise<void>) => { jobs.push(fn); }, fetch: fake, now: () => t };
    const run = async () => { await trackHandler(req(), ctx); while (jobs.length) await jobs.shift()!(); };
    const pixelReads = () => c.seen.filter((q) => /from (meta|tiktok)_pixels/.test(q) || q.startsWith("select key, pixel")).length;

    await run();
    expect(sent).toEqual([]);
    const first = pixelReads();
    expect(first).toBe(2);
    await db.query("insert into meta_pixels (key, pixel_id, token) values ('a', '111', 'TOK')");
    await run();
    expect(pixelReads()).toBe(first);
    expect(sent).toEqual([]);
    t = new Date("2026-12-17T10:06:00Z");
    await run();
    expect(pixelReads()).toBe(first + 2);
    expect(sent).toEqual(["https://graph.facebook.com/v21.0/111/events"]);
  });
});
