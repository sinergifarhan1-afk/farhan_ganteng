import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { getChat, postChat, postViewer, getStatus, visitorHash, type LiveCtx } from "@/lib/live/http";

let db: Db;
let ctx: LiveCtx;
beforeEach(async () => {
  ({ db } = await createTestDb());
  ctx = {
    db,
    chat: async () => ({ db, now: () => new Date(), settings: { live_chat: "web", chat_badwords: "", store_name: "Reglow" }, session: async () => "", pinned: async () => "serum" }),
    status: async () => ({ live: true, video_id: "bbbbbbbbbbb", title: "Live", error: "kuota" }),
    salt: async () => "garam",
  };
});

const req = (method: string, body?: BodyInit, headers: Record<string, string> = {}) =>
  new Request("https://x/api/live/chat", { method, body, headers: { "x-forwarded-for": "1.2.3.4", "user-agent": "UA", ...headers } });

describe("/api/live", () => {
  it("status tanpa pesan error, dengan pinned, di-cache CDN", async () => {
    const r = await getStatus(new Request("https://x/api/live/status"), ctx);
    expect(await r.json()).toEqual({ live: true, video_id: "bbbbbbbbbbb", title: "Live", pinned: "serum" });
    expect(r.headers.get("cache-control")).toBe("public, max-age=30, s-maxage=30");
  });

  it("kirim komentar lalu feed (di-cache 2 detik)", async () => {
    const p = await postChat(req("POST", JSON.stringify({ name: "Sari", text: "Halo" }), { "content-type": "application/json" }), ctx);
    expect(p.status).toBe(200);
    expect(p.headers.get("cache-control")).toBe("no-store");
    const g = await getChat(req("GET"), ctx);
    expect((await g.json()).m.map((m: { x: string }) => m.x)).toEqual(["Halo"]);
    expect(g.headers.get("cache-control")).toBe("public, max-age=2, s-maxage=2, stale-while-revalidate=2");
  });

  it("body rusak = 400 dengan pesan", async () => {
    const r = await postChat(req("POST", "{rusak"), ctx);
    expect([r.status, (await r.json()).message]).toEqual([400, "Isi nama dan komentar dulu."]);
  });

  it("penonton lewat form id", async () => {
    const fd = new FormData(); fd.set("id", "viewer0001");
    const r = await postViewer(new Request("https://x/api/live/viewer", { method: "POST", body: fd }), ctx);
    expect(await r.json()).toEqual({ ok: true, v: 1 });
  });

  it("hash pengunjung stabil dan bergantung IP + UA", () => {
    const a = visitorHash("garam", "1.2.3.4", "UA");
    expect(a).toMatch(/^[0-9a-f]{16}$/);
    expect(visitorHash("garam", "1.2.3.4", "UA")).toBe(a);
    expect(visitorHash("garam", "1.2.3.5", "UA")).not.toBe(a);
  });
});

describe("batas per IP (ganti User-Agent tidak lolos)", () => {
  it("komentar: maks 20 per menit per IP walau UA berganti", async () => {
    const send = (i: number) => postChat(req("POST", JSON.stringify({ name: "Spam", text: `isi ${i}` }), { "content-type": "application/json", "user-agent": `UA-${i}` }), ctx);
    for (let i = 0; i < 20; i++) expect((await send(i)).status).toBe(200);
    const r = await send(99);
    expect([r.status, (await r.json()).message]).toEqual([429, "Tunggu sebentar sebelum mengirim lagi."]);
  });
  it("penonton: maks 60 sinyal per menit per IP", async () => {
    const beatReq = (id: string) => { const fd = new FormData(); fd.set("id", id); return new Request("https://x/api/live/viewer", { method: "POST", body: fd, headers: { "x-forwarded-for": "9.9.9.9" } }); };
    for (let i = 0; i < 60; i++) expect((await (await postViewer(beatReq(`viewer${String(i).padStart(4, "0")}`), ctx)).json()).ok).toBe(true);
    const r = await postViewer(beatReq("viewer0009"), ctx);
    expect([r.status, await r.json()]).toEqual([429, { ok: false }]);
  });
});
