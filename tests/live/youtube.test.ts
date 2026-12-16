import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { putSetting } from "@/lib/settings";
import { channelIdFrom, liveStatus, pinnedSlug } from "@/lib/live/youtube";

let db: Db;
beforeEach(async () => { ({ db } = await createTestDb()); });

function yt(routes: Record<string, (u: URL) => { status?: number; body: unknown }>) {
  const calls: string[] = [];
  const fn = (async (input: string | URL) => {
    const u = new URL(String(input));
    calls.push(u.pathname.split("/").pop()!);
    const r = routes[u.pathname.split("/").pop()!](u);
    return new Response(JSON.stringify(r.body), { status: r.status ?? 200 });
  }) as typeof fetch;
  return { fn, calls };
}
const UC = "UC" + "a".repeat(22);
const ok = {
  channels: () => ({ body: { items: [{ id: UC }] } }),
  playlistItems: (u: URL) => { expect(u.searchParams.get("playlistId")).toBe("UU" + "a".repeat(22)); return { body: { items: [{ contentDetails: { videoId: "aaaaaaaaaaa" } }, { contentDetails: { videoId: "bbbbbbbbbbb" } }] } }; },
  videos: () => ({ body: { items: [
    { id: "aaaaaaaaaaa", snippet: { liveBroadcastContent: "live", title: "Privat" }, status: { privacyStatus: "private" } },
    { id: "bbbbbbbbbbb", snippet: { liveBroadcastContent: "live", title: "Live Reglow" }, status: { privacyStatus: "public", embeddable: true } },
  ] } }),
};
const deps = (f: typeof fetch, now = new Date()) => ({ db, key: "K", channel: "https://www.youtube.com/@reglowofficialindonesia", fetch: f, now: () => now });

describe("status YouTube Live", () => {
  it("ID channel dari teks", () => {
    expect(channelIdFrom(`https://youtube.com/channel/${UC}`)).toEqual({ id: UC });
    expect(channelIdFrom("@reglow.id")).toEqual({ handle: "reglow.id" });
    expect(channelIdFrom("asal")).toEqual({ error: "Isi channel dengan link channel YouTube atau @handle." });
  });

  it("video live publik terdeteksi, private dilewati, lalu di-cache 60 detik", async () => {
    const f = yt(ok);
    expect(await liveStatus(deps(f.fn))).toEqual({ live: true, video_id: "bbbbbbbbbbb", title: "Live Reglow" });
    expect(f.calls).toEqual(["channels", "playlistItems", "videos"]);
    await liveStatus(deps(f.fn));
    expect(f.calls.length).toBe(3);
    // handle sudah diingat: setelah cache status lewat, channels tidak dipanggil lagi
    await liveStatus({ ...deps(f.fn), force: true });
    expect(f.calls.slice(3)).toEqual(["playlistItems", "videos"]);
  });

  it("tidak live", async () => {
    const f = yt({ ...ok, videos: () => ({ body: { items: [{ id: "bbbbbbbbbbb", snippet: { liveBroadcastContent: "none" }, status: {} }] } }) });
    expect(await liveStatus(deps(f.fn))).toEqual({ live: false, video_id: "", title: "" });
  });

  it("kuota habis: pakai hasil terakhir + pesan error", async () => {
    const good = yt(ok);
    await liveStatus(deps(good.fn));
    const bad = yt({ ...ok, playlistItems: () => ({ status: 403, body: { error: { message: "quota <b>exceeded</b>" } } }) });
    expect(await liveStatus({ ...deps(bad.fn), force: true })).toEqual({ live: true, video_id: "bbbbbbbbbbb", title: "Live Reglow", error: "quota exceeded" });
  });

  it("tanpa kunci atau channel = mati tanpa memanggil API", async () => {
    const f = yt(ok);
    expect(await liveStatus({ ...deps(f.fn), key: "" })).toEqual({ live: false, video_id: "", title: "" });
    expect(f.calls).toEqual([]);
  });
});

describe("produk di-pin", () => {
  it("hanya bila publish dan Live", async () => {
    const [p] = await db.query<{ id: number }>("insert into products (slug, name, price, status, live) values ('serum','Serum',1,'publish',true) returning id");
    expect(await pinnedSlug(db)).toBe("");
    await putSetting(db, "live_pinned", Number(p.id));
    expect(await pinnedSlug(db)).toBe("serum");
    await db.query("update products set live = false where id = $1", [p.id]);
    expect(await pinnedSlug(db)).toBe("");
    await db.query("update products set live = true, status = 'draft' where id = $1", [p.id]);
    expect(await pinnedSlug(db)).toBe("");
  });
});
