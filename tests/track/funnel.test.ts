import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { withPopups } from "./popups-on";
import { ensureTrackTables } from "@/lib/track/schema";
import { funnelDashboard } from "@/lib/track/funnel";

let db: Db;
const NOW = new Date("2026-12-22T05:00:00Z"); // 22 Des 12:00 WIB
async function ev(vid: string, event: string, at: string, o: { url?: string; source?: string; store?: string } = {}) {
  await db.query(
    "insert into visitor_events (store_id, visitor_id, event, url, utm, created_at) values ($1, $2, $3, $4, $5, $6)",
    [o.store ?? "reglow", vid, event, o.url ?? "https://toko/", JSON.stringify(o.source ? { source: o.source } : {}), at]);
}

beforeEach(async () => {
  ({ db } = await createTestDb());
  await ensureTrackTables(db);
  // Periode ini (7 hari terakhir)
  await ev("a", "PageView", "2026-12-21T03:00:00Z", { source: "ig" });
  await ev("a", "ViewContent", "2026-12-21T03:01:00Z");
  await ev("a", "AddToCart", "2026-12-21T03:02:00Z");
  await ev("a", "PageView", "2026-12-21T03:03:00Z", { url: "https://toko/checkout" });
  await ev("a", "InitiateCheckout", "2026-12-21T03:04:00Z");
  await ev("a", "Purchase", "2026-12-21T03:05:00Z");
  await ev("b", "PageView", "2026-12-22T02:00:00Z", { source: "ig" });
  await ev("b", "PageView", "2026-12-22T02:01:00Z", { url: "https://toko/checkout" }); // tinggalkan checkout
  await ev("c", "PageView", "2026-12-20T02:00:00Z", { source: "tiktok" });
  await ev("c", "ViewContent", "2026-12-20T02:01:00Z");
  await ev("d", "PageView", "2026-12-20T02:00:00Z");
  // Periode sebelumnya
  await ev("e", "PageView", "2026-12-12T02:00:00Z");
  await ev("e", "Purchase", "2026-12-12T02:05:00Z");
  // Toko lain
  await ev("z", "PageView", "2026-12-21T02:00:00Z", { store: "lain" });
});

describe("dasbor corong pengunjung", () => {
  it("corong kumulatif: tiap tahap = pengunjung yang sampai minimal ke tahap itu", async () => {
    const d = await funnelDashboard(db, "reglow", 7, NOW);
    expect(d.funnel.map((f) => [f.key, f.visitors])).toEqual([
      ["visit", 4], ["view", 3], ["cart", 2], ["checkout_page", 2], ["order", 1], ["purchase", 1],
    ]);
  });

  it("KPI + pembanding periode sebelumnya", async () => {
    const d = await funnelDashboard(db, "reglow", 7, NOW);
    expect(d.kpi).toEqual({ visitors: 4, buyers: 1, checkout: 2, conversion: 25, abandon: 50 });
    expect(d.prev).toEqual({ visitors: 1, buyers: 1, checkout: 1, conversion: 100, abandon: 0 });
  });

  it("tahap terjauh tiap pengunjung (untuk 'berhenti di')", async () => {
    const d = await funnelDashboard(db, "reglow", 7, NOW);
    expect(d.farthest).toEqual({ visit: 1, view: 1, cart: 0, checkout_page: 1, order: 0, purchase: 1 });
  });

  it("deret harian WIB, 7 titik, berisi pengunjung & pembeli per hari", async () => {
    const d = await funnelDashboard(db, "reglow", 7, NOW);
    expect(d.series).toHaveLength(7);
    expect(d.series.at(-1)).toMatchObject({ day: "2026-12-22", visit: 1, purchase: 0 });
    expect(d.series.at(-2)).toMatchObject({ day: "2026-12-21", visit: 1, cart: 1, purchase: 1 });
    expect(d.series.at(-3)).toMatchObject({ day: "2026-12-20", visit: 2, view: 1 });
  });

  it("kinerja per sumber, urut pengunjung terbanyak", async () => {
    const d = await funnelDashboard(db, "reglow", 7, NOW);
    expect(d.sources).toEqual([
      { source: "ig", visitors: 2, checkout: 2, buyers: 1, conversion: 50 },
      { source: "Langsung", visitors: 1, checkout: 0, buyers: 0, conversion: 0 },
      { source: "tiktok", visitors: 1, checkout: 0, buyers: 0, conversion: 0 },
    ]);
  });

  it("catatan pop-up dan notifikasi tidak mengubah angka apa pun", () => withPopups("reglow", async () => {
    const before = await funnelDashboard(db, "reglow", 7, NOW);
    for (const [i, e] of ["PopupShown", "PopupClicked", "PopupClosed", "PushEnabled"].entries()) {
      await ev("a", e, "2026-12-20T01:00:00Z", { source: "lain", url: "https://toko/checkout" });
      await ev(`baru${i}`, e, "2026-12-21T01:00:00Z");
    }
    expect(await funnelDashboard(db, "reglow", 7, NOW)).toEqual(before);
  }));
});
