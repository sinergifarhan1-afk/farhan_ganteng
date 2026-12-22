import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { createOrder, getOrder, type OrderRow } from "@/lib/checkout/orders";
import { buildEvent, sendEvent } from "@/lib/meta/capi";

const h = (s: string) => createHash("sha256").update(s).digest("hex");
let db: Db;
let order: OrderRow;
beforeEach(async () => {
  ({ db } = await createTestDb());
  order = await createOrder(db, {
    order_code: "RGI-261216-AAAAAA", customer_name: "Sari Dewi Lestari", customer_phone: "081234567890", customer_email: "Sari@Mail.com",
    address: "Jl. Mawar 1", district_code: "1", district_label: "Tebet Barat, Tebet, Jakarta Selatan, DKI Jakarta, 12810", note: "",
    items: [{ id: "shp-1", name: "Serum", price: 100000, qty: 2, weight: 200 }],
    subtotal: 200000, shipping_cost: 15000, service_fee: 0, voucher_product: 0, voucher_shipping: 0, total: 215000,
    courier: "jne", courier_service: "REG", courier_label: "JNE REG", payment_status: "cod", utm: {},
    tracking: { pixels: ["bca"], fbp: "fb.1.1.123", fbc: "", ip: "1.2.3.4", ua: "UA", url: "https://reglowindonesia.com/checkout" },
  });
  await db.query("update orders set payment_type = 'cod' where id = $1", [order.id]);
  order = (await getOrder(db, order.id))!;
});

describe("event CAPI (sama dengan RGC_Meta)", () => {
  it("user_data di-hash, custom_data lengkap", () => {
    const e = buildEvent("Purchase", order, { now: new Date("2026-12-16T03:00:00Z"), siteUrl: "https://reglowindonesia.com" });
    expect(e).toEqual({
      event_name: "Purchase", event_time: 1797390000, event_id: "PUR-RGI-261216-AAAAAA", action_source: "website",
      event_source_url: "https://reglowindonesia.com/checkout",
      user_data: {
        em: [h("sari@mail.com")], ph: [h("6281234567890")], fn: [h("sari")], ln: [h("lestari")], country: [h("id")],
        external_id: [h("6281234567890")], client_ip_address: "1.2.3.4", client_user_agent: "UA", fbp: "fb.1.1.123",
        ct: [h("jakartaselatan")],
      },
      custom_data: {
        currency: "IDR", value: 215000, order_id: "RGI-261216-AAAAAA", content_type: "product", content_ids: ["shp-1"],
        contents: [{ id: "shp-1", quantity: 2, item_price: 100000 }], num_items: 2, payment_method: "cod",
      },
    });
    expect(buildEvent("InitiateCheckout", order, { now: new Date(), siteUrl: "x" }).event_id).toBe("IC-RGI-261216-AAAAAA");
  });

  it("kirim ke Pixel order, kode uji hanya bila diisi, hasil dicatat", async () => {
    const calls: { url: string; body: URLSearchParams }[] = [];
    let status = 200;
    const f = (async (url: string, init: RequestInit) => { calls.push({ url, body: new URLSearchParams(String(init.body)) }); return new Response("{}", { status }); }) as unknown as typeof fetch;
    const pixels = [
      { key: "bca", pixel_id: "1304364997462204", token: "TOK", test_code: "" },
      { key: "lain", pixel_id: "999999", token: "TOK2", test_code: "" },
    ];
    await sendEvent({ db, fetch: f, now: () => new Date(), siteUrl: "https://reglowindonesia.com", pixels }, "Purchase", order);
    expect(calls.map((c) => c.url)).toEqual(["https://graph.facebook.com/v21.0/1304364997462204/events"]);
    expect(calls[0].body.get("access_token")).toBe("TOK");
    expect(calls[0].body.has("test_event_code")).toBe(false);
    expect(JSON.parse(calls[0].body.get("data")!)[0].event_name).toBe("Purchase");
    status = 400;
    await sendEvent({ db, fetch: f, now: () => new Date(), siteUrl: "x", pixels: [{ ...pixels[0], test_code: "TEST1" }] }, "InitiateCheckout", order);
    expect(calls[1].body.get("test_event_code")).toBe("TEST1");
    const log = (await getOrder(db, order.id))!.log;
    expect(log).toContain("Meta CAPI Purchase terkirim ke Pixel bca.");
    expect(log).toContain("Meta CAPI InitiateCheckout GAGAL ke Pixel bca: {}");
  });

  it("tanpa token dilewati; jaringan putus tidak melempar error", async () => {
    let n = 0;
    const f = (async () => { n++; throw new Error("down"); }) as unknown as typeof fetch;
    await sendEvent({ db, fetch: f, now: () => new Date(), siteUrl: "x", pixels: [{ key: "bca", pixel_id: "1", token: "", test_code: "" }] }, "Purchase", order);
    expect(n).toBe(0);
    await sendEvent({ db, fetch: f, now: () => new Date(), siteUrl: "x", pixels: [{ key: "bca", pixel_id: "1", token: "T", test_code: "" }] }, "Purchase", order);
    expect((await getOrder(db, order.id))!.log).toContain("Meta CAPI Purchase GAGAL ke Pixel bca: down");
  });
});

describe("Purchase ke Pixel akun iklan yang diklik", () => {
  it("purchase_pixels membatasi Purchase saja, InitiateCheckout tetap ke Pixel order", async () => {
    const urls: string[] = [];
    const f = (async (url: string) => { urls.push(url); return new Response("{}", { status: 200 }); }) as unknown as typeof fetch;
    const pixels = [
      { key: "bca", pixel_id: "111", token: "A", test_code: "" },
      { key: "hkm", pixel_id: "222", token: "B", test_code: "" },
    ];
    const o = { ...order, tracking: { pixels: ["bca", "hkm"], purchase_pixels: ["hkm"] } } as OrderRow;
    await sendEvent({ db, fetch: f, now: () => new Date(), siteUrl: "x", pixels }, "Purchase", o);
    expect(urls).toEqual(["https://graph.facebook.com/v21.0/222/events"]);
    await sendEvent({ db, fetch: f, now: () => new Date(), siteUrl: "x", pixels }, "InitiateCheckout", o);
    expect(urls.slice(1)).toEqual(["https://graph.facebook.com/v21.0/111/events", "https://graph.facebook.com/v21.0/222/events"]);
  });
});

