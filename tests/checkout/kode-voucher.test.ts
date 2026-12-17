import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { codeVoucher, pricing, productVouchers, shipVouchers } from "@/lib/checkout/pricing";
import { checkoutConfig } from "@/lib/checkout/page-config";
import { CHECKOUT_DEFAULTS, type CheckoutSecrets } from "@/lib/checkout/config";
import { getOrderByCode } from "@/lib/checkout/orders";
import { rememberDistricts } from "@/lib/checkout/shipping";
import { placeOrder, checkVoucherCode, type CheckoutDeps } from "@/lib/checkout/service";
import { buildStorePayload } from "@/lib/store/payload";
import { putSetting } from "@/lib/settings";

const now = new Date("2026-12-17T03:00:00Z");
const store = { vouchers: [
  { code: "DISKON10", type: "nominal", value: 10000, min: 60000, max: 0, label: "", until: null },
  { code: "VIPREGLOW", type: "nominal", value: 20000, min: 150000, max: 0, label: "Khusus member", until: null, secret: true },
  { code: "LAMA", type: "persen", value: 50, min: 0, max: 0, label: "", until: "2026-01-01", secret: true },
  { code: "COD", type: "ongkir_cod", value: 10000, min: 0, max: 0, label: "", until: null },
] };

describe("voucher khusus kode", () => {
  it("tidak ikut dipakai otomatis dan tidak dikirim ke halaman checkout", () => {
    expect(productVouchers(store, now).map((v) => v.code)).toEqual(["DISKON10"]);
    const cfg = checkoutConfig({ settings: CHECKOUT_DEFAULTS, secrets: { midtrans: { serverKey: "", clientKey: "", production: false }, rajaongkirKey: "", lincah: { token: "", partnerId: "", webhookSecret: "" }, siteUrl: "" }, products: {}, store, now });
    expect(JSON.stringify(cfg)).not.toContain("VIPREGLOW");
  });

  it("kode dikenali tanpa peduli huruf besar/kecil; kedaluwarsa / kode otomatis / tidak dikenal ditolak", () => {
    expect(codeVoucher(store, now, " vipreglow ")).toMatchObject({ ok: true, voucher: { code: "VIPREGLOW", value: 20000, min: 150000 } });
    expect(codeVoucher(store, now, "LAMA")).toEqual({ ok: false, message: "Kode voucher tidak ditemukan atau sudah berakhir." });
    expect(codeVoucher(store, now, "DISKON10")).toEqual({ ok: false, message: "Voucher ini sudah otomatis terpasang di baris Voucher." });
    expect(codeVoucher(store, now, "NGASAL")).toEqual({ ok: false, message: "Kode voucher tidak ditemukan atau sudah berakhir." });
  });

  it("potongan kode ditambahkan ke voucher otomatis; min. belanja dicek; biaya layanan COD setelah semua voucher", () => {
    const code = codeVoucher(store, now, "VIPREGLOW");
    const base = { shipping: 15000, isCod: true, useProd: true, useShip: true, vouchers: productVouchers(store, now), ship: shipVouchers(store, now), feePercent: 4 };
    const p = pricing({ ...base, subtotal: 200000, code: code.ok ? code.voucher : null });
    expect(p).toMatchObject({ voucher_product: 30000, voucher_code: "DISKON10", code_discount: 20000 });
    expect(p.service_fee).toBe(Math.ceil((200000 - 30000 + 15000 - 10000) * 0.04));
    const under = pricing({ ...base, subtotal: 100000, code: code.ok ? code.voucher : null });
    expect(under).toMatchObject({ voucher_product: 10000, code_discount: 0 });
  });
});

describe("order dengan kode voucher", () => {
  let db: Db;
  beforeEach(async () => {
    ({ db } = await createTestDb());
    await rememberDistricts(db, "lincah", [{ code: "123", label: "Tebet" }]);
  });
  const secrets: CheckoutSecrets = { midtrans: { serverKey: "SK", clientKey: "CK", production: false }, rajaongkirKey: "K", lincah: { token: "T", partnerId: "P", webhookSecret: "W" }, siteUrl: "https://x" };
  const deps = (): CheckoutDeps => ({
    db, now: () => now, settings: { ...CHECKOUT_DEFAULTS, shipping_provider: "lincah" }, store, secrets,
    products: { a: { id: "a", name: "Serum", price: 100000, weight: 200, length: 0, width: 0, height: 0, image: "", compare_price: 0, catalog: true } },
    shipping: { searchDistricts: async () => [], rates: async () => [{ key: "jne", courier: "jne", courier_name: "JNE", service: "REG", service_name: "REG", cost: 15000, etd: "2" }] },
    midtrans: { createSnap: vi.fn(async () => ({ token: "t", redirect_url: "" })), getStatus: vi.fn() },
  });
  const body = (o: Record<string, unknown> = {}) => ({ name: "Sari", phone: "081234567890", address: "Jl. Mawar No. 1 RT 01", district_code: "123", items: [{ id: "a", qty: 2 }], rate_key: "jne", payment_method: "cod", ...o });

  it("kode tersimpan di order dan total dipotong", async () => {
    const r = await placeOrder(deps(), body({ voucher_code: "vipreglow" }));
    expect(r.status).toBe(200);
    const o = (await getOrderByCode(db, String(r.body.order_code)))!;
    expect(o.voucher_product).toBe(30000);
    expect(o.log).toContain("Kode voucher VIPREGLOW: -Rp20.000.");
  });

  it("kode tidak valid = order ditolak dengan pesan (bukan diam-diam tanpa potongan)", async () => {
    const r = await placeOrder(deps(), body({ voucher_code: "NGASAL" }));
    expect(r.status).toBe(409);
    expect(r.body).toMatchObject({ code: "voucher_invalid", message: "Kode voucher tidak ditemukan atau sudah berakhir." });
  });

  it("cek kode untuk tombol Pakai", () => {
    expect(checkVoucherCode(deps(), "VIPREGLOW")).toMatchObject({ status: 200, body: { success: true, voucher: { code: "VIPREGLOW", type: "nominal", value: 20000, min: 150000, max: 0 } } });
    expect(checkVoucherCode(deps(), "x").status).toBe(404);
  });

  it("payload toko tidak membocorkan kode khusus", async () => {
    await putSetting(db, "vouchers", store.vouchers);
    const d = await buildStorePayload(db, { baseUrl: "", mediaUrl: (p) => p, now });
    expect(JSON.stringify(d)).not.toContain("VIPREGLOW");
  });
});
