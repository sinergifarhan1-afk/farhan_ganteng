import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { pointBalance, pointHistory, pointsFor, redeemPoints, refundPoints, syncEarnedPoints } from "@/lib/customer/points";

let db: Db;
const PHONE = "6281234567890";
const SINCE = new Date("2026-12-23T00:00:00Z");
async function order(code: string, o: { at?: string; status?: string; ship?: string; subtotal?: number; vp?: number; used?: number; phone?: string } = {}) {
  const [r] = await db.query<{ id: number }>(
    `insert into orders (order_code, customer_name, customer_phone, address, district_code, total, subtotal, voucher_product, points_used, items, store_id, payment_status, shipping_status, created_at)
     values ($1, 'Sari', $2, 'Jl', '1', 0, $3, $4, $5, '[]', 'reglow', $6, $7, $8) returning id`,
    [code, o.phone ?? "081234567890", o.subtotal ?? 100000, o.vp ?? 0, o.used ?? 0, o.status ?? "cod", o.ship ?? "delivered", o.at ?? "2026-12-23T05:00:00Z"]);
  return Number(r.id);
}

beforeEach(async () => { ({ db } = await createTestDb()); });

describe("poin pelanggan", () => {
  it("tiap Rp1.000 harga produk setelah diskon = 50 poin (dibulatkan ke bawah)", () => {
    expect(pointsFor(74000)).toBe(3700);
    expect(pointsFor(74999)).toBe(3700);
    expect(pointsFor(999)).toBe(0);
    expect(pointsFor(-5)).toBe(0);
  });

  it("poin masuk sekali untuk pesanan yang sudah diterima, mulai tanggal fitur aktif", async () => {
    await order("A", { subtotal: 149000, vp: 75000 });                 // 74.000 -> 3.700
    await order("B", { ship: "on_delivery" });                         // belum diterima
    await order("C", { status: "failed" });                            // gagal
    await order("D", { at: "2026-12-20T00:00:00Z" });                  // sebelum fitur aktif
    await order("E", { phone: "6289999999999" });                      // orang lain
    await order("F", { status: "paid", subtotal: 50000, used: 50000 }); // tukar poin penuh -> 0
    await syncEarnedPoints(db, "reglow", PHONE, SINCE);
    await syncEarnedPoints(db, "reglow", PHONE, SINCE);
    expect(await pointBalance(db, "reglow", PHONE)).toBe(3700);
    const h = await pointHistory(db, "reglow", PHONE);
    expect(h.map((x) => [x.reason, x.delta, x.order_code])).toEqual([["earn", 3700, "A"]]);
  });

  it("tanpa tanggal mulai: belum ada poin", async () => {
    await order("A");
    await syncEarnedPoints(db, "reglow", PHONE, null);
    expect(await pointBalance(db, "reglow", PHONE)).toBe(0);
  });

  it("tukar poin memotong saldo; saldo kurang ditolak; pesanan gagal mengembalikan poin sekali", async () => {
    await order("A", { subtotal: 200000 }); // 10.000 poin
    await syncEarnedPoints(db, "reglow", PHONE, SINCE);
    const r = await order("R", { status: "pending", ship: "" });
    expect(await redeemPoints(db, "reglow", "081234567890", r, 20000)).toBe(false);
    expect(await redeemPoints(db, "reglow", "081234567890", r, 7400)).toBe(true);
    expect(await pointBalance(db, "reglow", PHONE)).toBe(2600);
    await refundPoints(db, r);
    await refundPoints(db, r);
    expect(await pointBalance(db, "reglow", PHONE)).toBe(10000);
    expect((await pointHistory(db, "reglow", PHONE)).map((x) => x.reason)).toEqual(["refund", "redeem", "earn"]);
  });
});
