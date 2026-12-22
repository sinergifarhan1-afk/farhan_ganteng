import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { itemImages, orderInsights } from "@/lib/admin/order-insights";

let db: Db;
let n = 0;
type It = { id: string; name: string; qty: number };
async function order(at: string, status: string, total: number, items: It[], o: { phone?: string; resi?: string; store?: string } = {}) {
  n += 1;
  await db.query(
    `insert into orders (order_code, customer_name, customer_phone, address, district_code, total, items, store_id, payment_status, resi, created_at)
     values ($1, 'A', $2, 'Jl', '1', $3, $4, $5, $6, $7, $8)`,
    [`RGI-${n}`, o.phone ?? `0812000000${n}`, total, JSON.stringify(items.map((i) => ({ ...i, price: 1, weight: 1 }))), o.store ?? "reglow", status, o.resi ?? "", at]);
}
const NOW = new Date("2026-12-22T05:00:00Z"); // 22 Des 2026 12:00 WIB
const peel = { id: "shp-111", name: "Peeling", qty: 1 };
const sun = { id: "shp-222", name: "Sunscreen", qty: 2 };
beforeEach(async () => { ({ db } = await createTestDb()); n = 0; });

describe("panel ringkasan order", () => {
  it("bulan ini: omzet transfer vs COD, status, ringkasan, produk terlaris", async () => {
    await order("2026-11-28T03:00:00Z", "paid", 999000, [peel]);                     // bulan lalu: tidak dihitung
    await order("2026-12-02T03:00:00Z", "paid", 150000, [peel, sun], { resi: "JX1" });
    await order("2026-12-10T03:00:00Z", "cod", 90000, [peel], { resi: "JX2" });
    await order("2026-12-20T03:00:00Z", "cod", 60000, [sun]);
    await order("2026-12-21T03:00:00Z", "pending", 70000, [peel]);
    await order("2026-12-21T04:00:00Z", "failed", 50000, [peel]);
    await order("2026-12-21T05:00:00Z", "paid", 80000, [peel], { store: "mybeautyspace" }); // toko lain
    const d = await orderInsights(db, NOW, { store: "reglow", range: "month" });
    expect(d.receipt).toEqual({ revenue: 300000, orders: 3, transfer: { revenue: 150000, orders: 1 }, cod: { revenue: 150000, orders: 2 } });
    expect(d.status).toEqual({ total: 5, paid: 1, cod: 2, pending: 1, failed: 1 });
    expect(d.overview).toEqual({ avgOrder: 100000, revenue: 300000, newCustomers: 3, itemsPerOrder: 2, shippedPct: 67, pendingPct: 20 });
    expect(d.topSellers.map((t) => [t.name, t.qty])).toEqual([["Sunscreen", 4], ["Peeling", 2]]);
  });

  it("7 hari terakhir dan semua toko", async () => {
    await order("2026-12-10T03:00:00Z", "paid", 100000, [peel]);
    await order("2026-12-20T03:00:00Z", "paid", 100000, [peel], { store: "mybeautyspace" });
    const d = await orderInsights(db, NOW, { store: "", range: "7d" });
    expect(d.receipt.orders).toBe(1);
    expect(d.range).toBe("7d");
  });
});

describe("foto item order", () => {
  it("cocok lewat varian Shopee (shp-<variation_id>) dan rgc_id produk tanpa varian", async () => {
    const [a] = await db.query<{ id: number }>("insert into products (shopee_id, slug, name, rgc_id) values ('900', 'a', 'A', null) returning id");
    const [b] = await db.query<{ id: number }>("insert into products (shopee_id, slug, name, rgc_id) values ('901', 'b', 'B', 'shp-555') returning id");
    await db.query("insert into product_variants (product_id, name, shopee_variation_id) values ($1, 'V', '777')", [a.id]);
    await db.query("insert into product_images (product_id, path, position) values ($1, 'a/2.webp', 2), ($1, 'a/1.webp', 1), ($2, 'b/1.webp', 1)", [a.id, b.id]);
    const m = await itemImages(db, ["shp-777", "shp-555", "shp-404"], (p) => `/m/${p}`);
    expect(Object.fromEntries(m)).toEqual({ "shp-777": "/m/a/1.webp", "shp-555": "/m/b/1.webp" });
  });
});
