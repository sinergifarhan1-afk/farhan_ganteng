/** Toko selain bydokshin tidak boleh berubah: event, peta browser, SQL laporan, dan antrean event di halaman toko. */
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { browserMap } from "@/lib/track/events";
import { funnelDashboard } from "@/lib/track/funnel";
import { resetTrackMemory, trackHandler } from "@/lib/track/http";
import { internalOn } from "@/lib/track/internal";
import { behaviorReport, visitorList } from "@/lib/track/report";
import { createTestDb } from "../db/harness";
import { withPopups } from "./popups-on";

const NEW = ["PopupShown", "PopupClicked", "PopupClosed", "PushEnabled"];
const ORIGINAL = ["PageView", "ViewCategory", "ViewContent", "Search", "SelectVariant", "ViewReviews", "ProductInterest", "AddToCart", "RemoveFromCart", "ViewCart", "InitiateCheckout", "AddPaymentInfo", "Purchase", "ViewLive", "Contact", "ClaimVoucher", "ApplyVoucherCode"];
let db: Db;
beforeEach(async () => { ({ db } = await createTestDb()); resetTrackMemory(); });

async function post(site: string) {
  const events = [...NEW, "PageView"].map((n) => ({ n, id: n, url: "/", p: {} }));
  const req = new Request("https://x/api/track", { method: "POST", body: JSON.stringify({ vid: "v_abc12345", sid: "s_1", events }) });
  expect((await trackHandler(req, { db, site, later: () => {} })).status).toBe(204);
  return (await db.query<{ event: string }>("select event from visitor_events where store_id = $1 order by id", [site])).map((r) => r.event);
}
async function reportSql(site: string) {
  const seen: string[] = [];
  const spy = { query: (t: string, p?: unknown[]) => { seen.push(t); return db.query(t, p as never); }, tx: db.tx } as Db;
  await behaviorReport(spy, site, 7); await visitorList(spy, site, 7); await funnelDashboard(spy, site, 7, new Date());
  return seen.join("\n");
}

describe.each(["reglow", "mybeautyspace"])("toko %s", (site) => {
  it("tidak memakai catatan pop-up: event baru dibuang, SQL laporan tanpa saringan baru", async () => {
    expect(internalOn(site)).toBe(false);
    expect(await post(site)).toEqual(["PageView"]);
    expect(await reportSql(site)).not.toMatch(/not in|Popup|PushEnabled/);
  });
});

it("peta event browser tanpa pop-up sama dengan daftar lama, dan semuanya tetap dikirim ke Pixel Meta", () => {
  expect(Object.keys(browserMap())).toEqual(ORIGINAL);
  expect(Object.values(browserMap()).every((v) => v.m === "s" || v.m === "c")).toBe(true);
});

it("toko dengan pop-up mencatat event baru dan menyaringnya dari laporan", () => withPopups("ceritacantikku", async () => {
  expect(await post("ceritacantikku")).toEqual([...NEW, "PageView"]);
  expect(await reportSql("ceritacantikku")).toContain("'PopupShown'");
}));

it("toko.js hanya mengantre event untuk pop-up bila halaman bertanda data-popups", () => {
  const src = readFileSync("public/store/toko.js", "utf8").match(/ {2}function track\([\s\S]*?\n {2}\}/)![0];
  const run = (popups: boolean) => {
    const sent: unknown[] = [], fired: unknown[] = [];
    const win: Record<string, unknown> = { rgt: (...a: unknown[]) => sent.push(a), dispatchEvent: (e: unknown) => fired.push(e) };
    new Function("window", "app", "CustomEvent", `${src}; track('Search', { a: 1 }, { b: 2 });`)(win, { hasAttribute: (n: string) => popups && n === "data-popups" }, class {});
    return { sent, fired: fired.length, queued: "rgtEvents" in win };
  };
  const sent = [["track", "Search", { a: 1 }, { b: 2 }]];
  expect(run(false)).toEqual({ sent, fired: 0, queued: false });
  expect(run(true)).toEqual({ sent, fired: 1, queued: true });
});
