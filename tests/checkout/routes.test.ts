import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { clientIp, districts, lincahSecret, order, rates, type HttpCtx } from "@/lib/checkout/http";
import { CHECKOUT_DEFAULTS } from "@/lib/checkout/config";
import type { CheckoutDeps } from "@/lib/checkout/service";
import { ShippingError } from "@/lib/checkout/shipping";

let db: Db;
let ctx: HttpCtx;
const rate = { key: "jne_reg", courier: "jne", courier_name: "JNE", service: "REG", service_name: "REG", cost: 15000, etd: "2-3" };
function makeCtx(over: Partial<CheckoutDeps> = {}): HttpCtx {
  const deps = {
    db, now: () => new Date(), settings: CHECKOUT_DEFAULTS, store: { vouchers: [] },
    secrets: { midtrans: { serverKey: "", clientKey: "", production: false }, rajaongkirKey: "", lincah: { token: "", partnerId: "", webhookSecret: "" }, siteUrl: "" },
    products: { a: { id: "a", name: "A", price: 1000, weight: 100, length: 0, width: 0, height: 0, image: "", compare_price: 0, catalog: true } },
    shipping: { searchDistricts: async () => [{ code: "1", label: "Tebet" }], rates: async () => [rate] },
    midtrans: { createSnap: vi.fn(), getStatus: vi.fn() },
    ...over,
  } as CheckoutDeps;
  return { db, deps: async () => deps };
}
beforeEach(async () => { ({ db } = await createTestDb()); ctx = makeCtx(); });

const post = (path: string, b: unknown, ip = "1.1.1.1") =>
  new Request(`https://x${path}`, { method: "POST", body: typeof b === "string" ? b : JSON.stringify(b), headers: { "x-forwarded-for": `${ip}, 10.0.0.1` } });

describe("/api/checkout", () => {
  it("body bukan JSON = 400", async () => {
    const r = await order(post("/order", "{rusak"), ctx);
    expect(r.status).toBe(400);
    expect(r.headers.get("cache-control")).toBe("no-store");
  });

  it("percobaan order ke-61 dari IP sama = 429", async () => {
    for (let i = 0; i < 60; i++) await order(post("/order", "x"), ctx);
    const r = await order(post("/order", "x"), ctx);
    expect(r.status).toBe(429);
    expect((await r.json()).message).toBe("Terlalu banyak percobaan order. Coba lagi 10 menit lagi.");
    expect((await order(post("/order", "x", "2.2.2.2"), ctx)).status).toBe(400);
  });

  it("rates: data + berat, kosong = 404, error penyedia = 502", async () => {
    const r = await rates(post("/rates", { district_code: "1", items: [{ id: "a", qty: 2 }] }), ctx);
    expect(await r.json()).toEqual({ success: true, data: [{ ...rate, etd: "2-4", group: "reguler", group_label: "Reguler" }], weight_grams: 200 });
    expect((await rates(post("/rates", { district_code: "", items: [] }), ctx)).status).toBe(400);
    const empty = makeCtx({ shipping: { searchDistricts: async () => [], rates: async () => [] } });
    expect((await rates(post("/rates", { district_code: "1", items: [{ id: "a", qty: 1 }] }), empty)).status).toBe(404);
    const broken = makeCtx({ shipping: { searchDistricts: async () => { throw new ShippingError("Invalid Api key"); }, rates: async () => { throw new ShippingError("Invalid Api key"); } } });
    const e = await rates(post("/rates", { district_code: "1", items: [{ id: "a", qty: 1 }] }), broken);
    expect([e.status, (await e.json()).message]).toEqual([502, "Gagal mengambil ongkir: Invalid Api key"]);
    const ed = await districts(new Request("https://x/districts?q=tebet"), broken);
    expect((await ed.json()).message).toBe("Gagal mencari kecamatan. Coba lagi. (Invalid Api key)");
  });

  it("districts mengembalikan data", async () => {
    const r = await districts(new Request("https://x/districts?q=tebet"), ctx);
    expect(await r.json()).toEqual({ success: true, data: [{ code: "1", label: "Tebet" }] });
  });

  it("IP dan secret webhook", () => {
    expect(clientIp(new Request("https://x", { headers: { "x-forwarded-for": "9.9.9.9, 1.1.1.1" } }))).toBe("9.9.9.9");
    expect(lincahSecret(new Request("https://x", { headers: { authorization: "Bearer abc" } }))).toBe("abc");
    expect(lincahSecret(new Request("https://x?secret=q"))).toBe("q");
    expect(lincahSecret(new Request("https://x", { headers: { "x-lincah-webhook-secret": "h" } }))).toBe("h");
  });
});
