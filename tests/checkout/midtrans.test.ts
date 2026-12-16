import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { enabledMethods, mapStatus, midtrans, snapBody, snapJsUrl, verifySignature, PAY_METHODS } from "@/lib/checkout/midtrans";
import { CHECKOUT_DEFAULTS } from "@/lib/checkout/config";
import type { OrderRow } from "@/lib/checkout/orders";

const order = {
  order_code: "RGI-261216-AAAAAA", customer_name: "Sari Dewi", customer_phone: "081234567890", customer_email: "",
  address: "Jl. Mawar 1", district_label: "Tebet, Jakarta Selatan", courier: "jne", courier_service: "REG",
  items: [{ id: "shp-1", name: "Serum", price: 100000, qty: 2, weight: 200 }],
  subtotal: 200000, shipping_cost: 15000, voucher_product: 25000, voucher_shipping: 15000, service_fee: 7200, total: 182200,
} as unknown as OrderRow;

describe("snapBody", () => {
  it("rincian item berjumlah sama dengan gross_amount", () => {
    const b = snapBody(order, { expiryMinutes: 1440, enabledPayments: "", onlyPayment: "", finishUrl: "https://reglowindonesia.com/terima-kasih" });
    const sum = b.item_details.reduce((n, i) => n + i.price * i.quantity, 0);
    expect(sum).toBe(b.transaction_details.gross_amount);
    expect(b.transaction_details).toEqual({ order_id: "RGI-261216-AAAAAA", gross_amount: 182200 });
    expect(b.item_details.map((i) => i.id)).toEqual(["shp-1", "ONGKIR", "VOUCHER-PRODUCT", "VOUCHER-SHIPPING", "BIAYA-LAYANAN"]);
    expect("email" in b.customer_details).toBe(false);
    expect(b.callbacks.finish).toBe("https://reglowindonesia.com/terima-kasih?order=RGI-261216-AAAAAA");
    expect(b.expiry).toEqual({ unit: "minute", duration: 1440 });
  });
  it("metode pilihan pembeli mengunci Snap, kedaluwarsa min 15", () => {
    const b = snapBody(order, { expiryMinutes: 5, enabledPayments: "gopay, bca_va", onlyPayment: "gopay", finishUrl: "" });
    expect(b.enabled_payments).toEqual(["gopay"]);
    expect(b.expiry.duration).toBe(15);
    expect(snapBody(order, { expiryMinutes: 60, enabledPayments: "gopay, bca_va", onlyPayment: "", finishUrl: "" }).enabled_payments).toEqual(["gopay", "bca_va"]);
    expect(snapBody(order, { expiryMinutes: 60, enabledPayments: "", onlyPayment: "bukan", finishUrl: "" }).enabled_payments).toBeUndefined();
  });
});

describe("signature dan status", () => {
  const key = "SB-Mid-server-XYZ";
  const p = { order_id: "RGI-1", status_code: "200", gross_amount: "182200.00" };
  const sig = createHash("sha512").update(p.order_id + p.status_code + p.gross_amount + key).digest("hex");
  it("verifikasi signature", () => {
    expect(verifySignature({ ...p, signature_key: sig }, key)).toBe(true);
    expect(verifySignature({ ...p, signature_key: sig.replace(/.$/, sig.endsWith("a") ? "b" : "a") }, key)).toBe(false);
    expect(verifySignature({ ...p }, key)).toBe(false);
    expect(verifySignature({ ...p, signature_key: sig }, "")).toBe(false);
  });
  it("pemetaan status", () => {
    expect(mapStatus({ transaction_status: "settlement" })).toBe("paid");
    expect(mapStatus({ transaction_status: "capture", fraud_status: "accept" })).toBe("paid");
    expect(mapStatus({ transaction_status: "capture", fraud_status: "challenge" })).toBe("pending");
    expect(mapStatus({ transaction_status: "expire" })).toBe("failed");
    expect(mapStatus({ transaction_status: "partial_refund" })).toBe("refunded");
    expect(mapStatus({})).toBe("pending");
  });
  it("URL Snap.js dan metode aktif", () => {
    expect(snapJsUrl(true)).toBe("https://app.midtrans.com/snap/snap.js");
    expect(snapJsUrl(false)).toBe("https://app.sandbox.midtrans.com/snap/snap.js");
    expect(Object.keys(enabledMethods({ ...CHECKOUT_DEFAULTS, midtrans_enabled_payments: "gopay,other_qris" }))).toEqual(["other_qris", "gopay"]);
    expect(Object.keys(enabledMethods(CHECKOUT_DEFAULTS))).toEqual(Object.keys(PAY_METHODS));
  });
});

describe("klien", () => {
  it("createSnap: header auth & notifikasi, error Midtrans diteruskan", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    let status = 201;
    const f = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response(JSON.stringify(status === 201 ? { token: "tok", redirect_url: "https://app/x" } : { error_messages: ["gross_amount salah"] }), { status });
    }) as unknown as typeof fetch;
    const m = midtrans({ serverKey: "SK", production: true, siteUrl: "https://reglowindonesia.com", fetch: f });
    expect(await m.createSnap(order, "", { expiryMinutes: 1440, enabledPayments: "" })).toEqual({ token: "tok", redirect_url: "https://app/x" });
    const h = calls[0].init.headers as Record<string, string>;
    expect(calls[0].url).toBe("https://app.midtrans.com/snap/v1/transactions");
    expect(h.Authorization).toBe("Basic " + Buffer.from("SK:").toString("base64"));
    expect(h["X-Append-Notification"]).toBe("https://reglowindonesia.com/api/checkout/midtrans-notify");
    status = 400;
    await expect(m.createSnap(order, "", { expiryMinutes: 1440, enabledPayments: "" })).rejects.toThrow("gross_amount salah");
  });
  it("getStatus memakai API v2", async () => {
    const calls: string[] = [];
    const f = (async (url: string) => { calls.push(url); return new Response(JSON.stringify({ transaction_status: "settlement" })); }) as unknown as typeof fetch;
    const m = midtrans({ serverKey: "SK", production: false, siteUrl: "x", fetch: f });
    expect(await m.getStatus("RGI-1")).toEqual({ transaction_status: "settlement" });
    expect(calls[0]).toBe("https://api.sandbox.midtrans.com/v2/RGI-1/status");
  });
});
