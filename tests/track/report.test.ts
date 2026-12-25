import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { withPopups } from "./popups-on";
import { logEvents, parseBatch } from "@/lib/track/log";
import { behaviorReport, visitorJourney, visitorList } from "@/lib/track/report";

let db: Db;
const UA = "Mozilla/5.0 (iPhone)";
async function visit(vid: string, events: [string, Record<string, unknown>, string?][], extra: Record<string, unknown> = {}) {
  const b = parseBatch({ vid, sid: "s1", events: events.map(([n, p, url], i) => ({ n, id: `${vid}-${i}`, url: url ?? "https://toko/", p })), ...extra }, true)!;
  await logEvents(db, "reglow", b, { ua: UA });
}

beforeEach(async () => {
  ({ db } = await createTestDb());
  await db.query("insert into products (slug, name, price, stock, status) values ('serum','Serum Glow',90000,5,'publish'), ('toner','Toner Fresh',50000,5,'publish')");
  await visit("vis_aaaaaa", [
    ["PageView", {}], ["ViewCategory", { content_category: "Serum" }], ["ViewContent", { _slug: "serum" }],
    ["ProductInterest", { _slug: "serum" }], ["AddToCart", { _slug: "serum", value: 90000 }],
    ["PageView", {}, "https://toko/checkout"], ["InitiateCheckout", { _order: "RGI-1", _name: "Sari", value: 90000 }],
    ["Purchase", { _order: "RGI-1", value: 90000 }],
  ], { utm: { source: "ig" } });
  await visit("vis_bbbbbb", [
    ["PageView", {}], ["Search", { search_string: "Toner" }], ["ViewContent", { _slug: "toner" }], ["ViewContent", { _slug: "serum" }],
    ["AddToCart", { _slug: "toner", value: 50000 }],
  ], { ref: "https://www.tiktok.com/@reglow" });
  await visit("vis_cccccc", [["PageView", {}], ["ViewContent", { _slug: "serum" }], ["Search", { search_string: "toner" }]]);
  // toko lain tidak ikut
  const other = parseBatch({ vid: "vis_dddddd", sid: "s", events: [{ n: "ViewContent", id: "x", url: "/", p: { _slug: "serum" } }] })!;
  await logEvents(db, "ceritacantikku", other, { ua: UA });
});

describe("laporan perilaku", () => {
  it("corong, produk diminati, kategori, pencarian, sumber", async () => {
    const r = await behaviorReport(db, "reglow", 7);
    expect(r.funnel).toEqual([
      { key: "visit", label: "Pengunjung", visitors: 3 },
      { key: "view", label: "Lihat produk", visitors: 3 },
      { key: "cart", label: "Tambah ke keranjang", visitors: 2 },
      { key: "checkout_page", label: "Buka checkout", visitors: 1 },
      { key: "order", label: "Buat pesanan", visitors: 1 },
      { key: "purchase", label: "Beli", visitors: 1 },
    ]);
    expect(r.products[0]).toEqual({ slug: "serum", name: "Serum Glow", views: 3, interest: 1, cart: 1, reviews: 0 });
    expect(r.products[1]).toMatchObject({ slug: "toner", name: "Toner Fresh", views: 1, cart: 1 });
    expect(r.categories).toEqual([{ name: "Serum", visitors: 1, views: 1 }]);
    expect(r.searches).toEqual([{ q: "toner", visitors: 2, count: 2 }]);
    expect(r.sources).toEqual(expect.arrayContaining([{ source: "ig", visitors: 1 }, { source: "www.tiktok.com", visitors: 1 }, { source: "Langsung", visitors: 1 }]));
  });

  it("corong menghitung tahap yang benar-benar dilakukan: langsung ke checkout tidak dihitung lihat produk/keranjang", async () => {
    await visit("vis_eeeeee", [["PageView", {}, "https://toko/checkout?rg_items=1:1"]]);
    const r = await behaviorReport(db, "reglow", 7);
    expect(r.funnel.map((f) => f.visitors)).toEqual([4, 3, 2, 2, 1, 1]);
  });

  it("daftar pengunjung dengan tahap terjauh, nama dari pesanan, filter tahap", async () => {
    const all = await visitorList(db, "reglow", 7);
    expect(all).toHaveLength(3);
    const a = all.find((v) => v.vid === "vis_aaaaaa")!;
    expect(a).toMatchObject({ stage: "purchase", name: "Sari", events: 8, source: "ig" });
    expect(all.find((v) => v.vid === "vis_bbbbbb")).toMatchObject({ stage: "cart", name: "" });
    const cartOnly = await visitorList(db, "reglow", 7, "cart");
    expect(cartOnly.map((v) => v.vid)).toEqual(["vis_bbbbbb"]);
  });

  it("perjalanan satu pengunjung berurutan, dengan nama produk", async () => {
    const j = await visitorJourney(db, "reglow", "vis_bbbbbb");
    expect(j.map((e) => e.event)).toEqual(["PageView", "Search", "ViewContent", "ViewContent", "AddToCart"]);
    expect(j[2]).toMatchObject({ product: "Toner Fresh", label: "Lihat produk" });
    expect(j[1]).toMatchObject({ search: "toner" });
  });

  it("catatan pop-up terlihat di perjalanan pengunjung, tapi tidak mengubah laporan dan daftar pengunjung", () => withPopups("reglow", async () => {
    const [report, list] = [await behaviorReport(db, "reglow", 7), await visitorList(db, "reglow", 7)];
    await visit("vis_cccccc", [["PopupShown", { content_category: "Diskon", _source: "popup-3" }]]);
    await visit("vis_eeeeee", [["PushEnabled", {}]]);
    expect(await behaviorReport(db, "reglow", 7)).toEqual(report);
    expect(await visitorList(db, "reglow", 7)).toEqual(list);
    expect((await visitorJourney(db, "reglow", "vis_cccccc")).find((e) => e.event === "PopupShown")).toMatchObject({ label: "Pop-up tampil", category: "Diskon" });
  }));
});
