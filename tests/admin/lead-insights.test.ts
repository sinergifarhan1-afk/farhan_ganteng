import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { ensureLeadsTable } from "@/lib/checkout/leads";
import { leadInsights } from "@/lib/admin/lead-insights";

let db: Db;
let n = 0;
const NOW = new Date("2026-12-22T05:00:00Z"); // 22 Des 12:00 WIB
type It = { id: string; name: string; qty: number };
async function lead(at: string, status: string, subtotal: number, items: It[], address = "Jl. A") {
  n += 1;
  await db.query(
    `insert into checkout_leads (lead_id, customer_phone, address, items, subtotal, status, created_at, updated_at) values ($1, $2, $3, $4, $5, $6, $7, $7)`,
    [`L${n}`, `08120000${n}`, address, JSON.stringify(items.map((i) => ({ ...i, price: 1 }))), subtotal, status, at]);
}
const peel = { id: "shp-1", name: "Peeling", qty: 1 };
const sun = { id: "shp-2", name: "Sunscreen", qty: 2 };

beforeEach(async () => {
  ({ db } = await createTestDb());
  await ensureLeadsTable(db);
  n = 0;
  await lead("2026-12-22T04:00:00Z", "open", 100000, [sun]);            // baru, < 24 jam
  await lead("2026-12-20T04:00:00Z", "open", 50000, [peel], "");        // > 24 jam, tanpa alamat
  await lead("2026-12-19T04:00:00Z", "contacted", 150000, [peel, sun]);
  await lead("2026-12-18T04:00:00Z", "ordered", 100000, [sun]);
  await lead("2026-11-10T04:00:00Z", "open", 999000, [peel]);           // bulan lalu
});

describe("ringkasan calon pembeli", () => {
  it("bulan ini: nilai per status, ringkasan, dan produk yang paling sering ditinggal", async () => {
    const d = await leadInsights(db, NOW, { range: "month" });
    expect(d.value).toEqual({ total: 400000, left: 300000, open: 150000, contacted: 150000, ordered: 100000 });
    expect(d.status).toEqual({ total: 4, open: 2, contacted: 1, ordered: 1 });
    expect(d.overview).toEqual({ avgCart: 100000, recoveredPct: 25, contactedPct: 33, addressPct: 75, stale: 1 });
    expect(d.topLeft.map((t) => [t.name, t.qty])).toEqual([["Sunscreen", 4], ["Peeling", 2]]);
  });

  it("7 hari tidak memuat data bulan lalu; 30 hari juga tidak", async () => {
    expect((await leadInsights(db, NOW, { range: "7d" })).status.total).toBe(4);
    expect((await leadInsights(db, NOW, { range: "30d" })).status.total).toBe(4);
  });
});

describe("leadInsights per toko", () => {
  it("hanya menghitung calon pembeli toko yang diminta", async () => {
    const { db } = await createTestDb();
    await ensureLeadsTable(db);
    for (const [i, s] of [[1, "reglow"], [2, "reglow"], [3, "ceritacantikku"]] as const)
      await db.query(`insert into checkout_leads (lead_id, customer_name, customer_phone, address, district_label, note, items, subtotal, utm, ip, ua, status, store_id) values ($1,'X','08120000000${i}','','','','[]',10000,'{}','','','open',$2)`, [`${i}1b2c3d4-e5f6-4789-a012-3456789abcde`, s]);
    const now = new Date();
    expect((await leadInsights(db, now, { store: "reglow" })).status.total).toBe(2);
    expect((await leadInsights(db, now, { store: "ceritacantikku" })).status.total).toBe(1);
  });
});
