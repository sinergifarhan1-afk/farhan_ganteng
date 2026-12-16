import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import {
  addLog, cacheGet, cacheSet, createOrder, getOrder, getOrderByCode, getOrderByLincah, newOrderCode, orderStats, queryOrders, throttle, updateOrder,
  type NewOrder,
} from "@/lib/checkout/orders";

let db: Db;
beforeEach(async () => { ({ db } = await createTestDb()); });

const base = (over: Partial<NewOrder> = {}): NewOrder => ({
  order_code: "RGI-261216-AAAAAA", customer_name: "Sari", customer_phone: "081234567890", customer_email: "",
  address: "Jl. Mawar No. 1 RT 01", district_code: "123", district_label: "Tebet, Jakarta Selatan", note: "",
  items: [{ id: "shp-1", name: "Serum", price: 100000, qty: 2, weight: 200 }],
  subtotal: 200000, shipping_cost: 15000, service_fee: 0, voucher_product: 25000, voucher_shipping: 15000, total: 175000,
  courier: "jne", courier_service: "REG", courier_label: "JNE REG", payment_status: "pending", utm: {}, tracking: {},
  ...over,
});

describe("newOrderCode", () => {
  it("memakai prefix RGI dan tanggal Jakarta", () => {
    expect(newOrderCode(new Date("2026-12-16T20:00:00Z"), () => "ABC123")).toBe("RGI-261217-ABC123");
  });
  it("kode acak 6 huruf besar/angka", () => {
    expect(newOrderCode(new Date())).toMatch(/^RGI-\d{6}-[A-Z0-9]{6}$/);
  });
});

describe("order", () => {
  it("simpan dan ambil per kode, items tetap array", async () => {
    const o = await createOrder(db, base());
    const got = await getOrderByCode(db, "RGI-261216-AAAAAA");
    expect(got?.id).toBe(o.id);
    expect(got?.items[0].qty).toBe(2);
    expect(Number(got?.total)).toBe(175000);
    expect(await getOrderByCode(db, "TIDAK-ADA")).toBeNull();
  });

  it("addLog menambah baris berurutan", async () => {
    const o = await createOrder(db, base());
    await addLog(db, o.id, "Satu", new Date("2026-12-16T01:00:00Z"));
    await addLog(db, o.id, "Dua", new Date("2026-12-16T01:00:05Z"));
    const got = await getOrder(db, o.id);
    expect(got?.log).toBe("[2026-12-16 08:00:00] Satu\n[2026-12-16 08:00:05] Dua\n");
  });

  it("updateOrder dan cari via Lincah", async () => {
    const o = await createOrder(db, base());
    await updateOrder(db, o.id, { lincah_no_order: "LC-9", resi: "JNE123" });
    expect((await getOrderByLincah(db, "", "LC-9"))?.resi).toBe("JNE123");
    expect(await getOrderByLincah(db, "", "")).toBeNull();
  });

  it("queryOrders mencari HP dan menyaring status", async () => {
    await createOrder(db, base());
    await createOrder(db, base({ order_code: "RGI-261216-BBBBBB", customer_phone: "085700000000", payment_status: "cod" }));
    const r = await queryOrders(db, { search: "0812" });
    expect(r.total).toBe(1);
    expect(r.rows[0].order_code).toBe("RGI-261216-AAAAAA");
    expect((await queryOrders(db, { status: "cod" })).rows.map((x) => x.order_code)).toEqual(["RGI-261216-BBBBBB"]);
  });

  it("orderStats: omzet hanya lunas + COD", async () => {
    await createOrder(db, base({ payment_status: "paid" }));
    await createOrder(db, base({ order_code: "RGI-2", payment_status: "cod", total: 100000 }));
    await createOrder(db, base({ order_code: "RGI-3", payment_status: "pending", total: 999999 }));
    const s = await orderStats(db, new Date());
    expect(s).toEqual({ today: 3, paid: 1, cod: 1, pending: 1, revenue: 275000 });
  });
});

describe("cache & throttle", () => {
  it("cache kedaluwarsa jadi null", async () => {
    await cacheSet(db, "k", { a: 1 }, 60);
    expect(await cacheGet(db, "k")).toEqual({ a: 1 });
    await cacheSet(db, "old", [1], -1);
    expect(await cacheGet(db, "old")).toBeNull();
  });
  it("throttle membatasi per ip", async () => {
    expect(await throttle(db, "order", "1.1.1.1", 2, 600)).toBe(true);
    expect(await throttle(db, "order", "1.1.1.1", 2, 600)).toBe(true);
    expect(await throttle(db, "order", "1.1.1.1", 2, 600)).toBe(false);
    expect(await throttle(db, "order", "2.2.2.2", 2, 600)).toBe(true);
  });
});

describe("pembersihan api_cache", () => {
  it("hapus baris kedaluwarsa > 1 jam, sisakan yang masih berlaku", async () => {
    const { pruneCache } = await import("@/lib/checkout/orders");
    await db.query("insert into api_cache (key, value, expires_at) values ('lama', 'true', now() - interval '2 hours'), ('baru', 'true', now() - interval '10 minutes'), ('yt_last', '{}', now() + interval '30 days')");
    await pruneCache(db);
    expect((await db.query<{ key: string }>("select key from api_cache order by key")).map((r) => r.key)).toEqual(["baru", "yt_last"]);
  });
});
