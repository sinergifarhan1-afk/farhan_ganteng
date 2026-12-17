import { describe, expect, it, test } from "vitest";
import { checkoutConfig, safeJson, thankyouConfig } from "@/lib/checkout/page-config";
import { CHECKOUT_DEFAULTS } from "@/lib/checkout/config";

const secrets = { midtrans: { serverKey: "SERVER-SECRET", clientKey: "CLIENT-KEY", production: true }, rajaongkirKey: "RO-SECRET", lincah: { token: "LT", partnerId: "LP", webhookSecret: "LW" }, siteUrl: "https://reglowindonesia.com" };
const products = { "shp-1": { id: "shp-1", name: "Serum", price: 90000, weight: 200, length: 0, width: 0, height: 0, image: "https://cdn/s.jpg", compare_price: 120000, catalog: true } };
const store = { vouchers: [
  { code: "DISKON10", type: "nominal", value: 10000, min: 60000, max: 0, label: "Diskon", until: null },
  { code: "LAMA", type: "nominal", value: 50000, min: 0, max: 0, label: "", until: "2026-01-01" },
  { code: "COD", type: "ongkir_cod", value: 10000, min: 0, max: 0, label: "", until: null },
] };
const now = new Date("2026-12-16T03:00:00Z");

describe("RGCS_CONFIG", () => {
  const cfg = checkoutConfig({ settings: { ...CHECKOUT_DEFAULTS, admin_whatsapp: "+62 812-3456" }, secrets, products, store, now });
  it("bentuk sama dengan plugin", () => {
    expect(cfg).toMatchObject({
      rest: "/api/checkout", snapJs: "https://app.midtrans.com/snap/snap.js", clientKey: "CLIENT-KEY", thankyouUrl: "/terima-kasih",
      adminWa: "628123456", limited: false, cartKey: "rgt_cart", preselect: [], pixels: [], feePercent: 4,
      products: [{ id: "shp-1", name: "Serum", price: 90000, image: "https://cdn/s.jpg", compare: 120000, catalog: true }],
      vouchers: { shipCod: 10000, shipCodMin: 0, shipOnline: 0, shipOnlineMin: 0 },
    });
  });
  it("COD pertama, voucher kedaluwarsa tidak ada, tanpa kunci rahasia", () => {
    expect(cfg.payMethods[0]).toEqual({ key: "cod", label: "COD - Bayar di Tempat", group: "Bayar di Tempat", desc: "Bayar tunai ke kurir saat paket diterima" });
    expect(cfg.payMethods.length).toBe(11);
    expect(cfg.vouchers.tiers.map((t) => t.code)).toEqual(["DISKON10"]);
    const s = JSON.stringify(cfg);
    for (const k of ["SERVER-SECRET", "RO-SECRET", "LT", "LW"]) expect(s).not.toContain(k);
  });
  it("tanpa kunci Midtrans hanya COD", () => {
    const c = checkoutConfig({ settings: CHECKOUT_DEFAULTS, secrets: { ...secrets, midtrans: { serverKey: "", clientKey: "", production: false } }, products, store, now });
    expect(c.payMethods.map((m) => m.key)).toEqual(["cod"]);
  });
  it("JSON aman untuk <script>", () => {
    expect(safeJson({ a: "</script><x>" })).toBe('{"a":"\\u003c/script>\\u003cx>"}');
  });
});

describe("RGCT_CONFIG", () => {
  it("bentuk sama dengan plugin", () => {
    expect(thankyouConfig({ settings: { ...CHECKOUT_DEFAULTS, admin_whatsapp: "0812" }, secrets })).toEqual({
      rest: "/api/checkout", snapJs: "https://app.midtrans.com/snap/snap.js", clientKey: "CLIENT-KEY", adminWa: "0812",
      waText: "Halo admin, saya sudah order {kode}", shopUrl: "/",
    });
  });
});

test("stok produk ikut ke halaman checkout bila dibatasi", () => {
  const c = checkoutConfig({ settings: CHECKOUT_DEFAULTS, secrets, products: { "shp-1": { ...products["shp-1"], stock: 3 } }, store, now });
  expect(c.products[0]).toMatchObject({ id: "shp-1", stock: 3 });
});
