import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { createOrder, getOrder, orderCounts } from "@/lib/checkout/orders";
import { CHECKOUT_DEFAULTS } from "@/lib/checkout/config";
import type { CheckoutDeps } from "@/lib/checkout/service";
import { setShipping, syncMidtrans, shipLincah, trackLincah } from "@/lib/admin/orders";

let db: Db;
let id: number;
beforeEach(async () => {
  ({ db } = await createTestDb());
  id = (await createOrder(db, {
    order_code: "RGI-1", customer_name: "Sari", customer_phone: "081234567890", customer_email: "", address: "Jl. Mawar 1 RT 1",
    district_code: "1", district_label: "Tebet", note: "", items: [{ id: "a", name: "A", price: 100000, qty: 1, weight: 200 }],
    subtotal: 100000, shipping_cost: 10000, service_fee: 0, voucher_product: 0, voucher_shipping: 0, total: 110000,
    courier: "jne", courier_service: "REG", courier_label: "JNE REG", payment_status: "pending", utm: {}, tracking: {},
  })).id;
});

const deps = (over: Partial<CheckoutDeps> = {}): CheckoutDeps => ({
  db, now: () => new Date("2026-12-16T03:00:00Z"), settings: CHECKOUT_DEFAULTS, store: {}, products: {},
  secrets: { midtrans: { serverKey: "S", clientKey: "C", production: false }, rajaongkirKey: "", lincah: { token: "", partnerId: "", webhookSecret: "" }, siteUrl: "" },
  shipping: { searchDistricts: async () => [], rates: async () => [] },
  midtrans: { createSnap: vi.fn(), getStatus: vi.fn(async () => ({ transaction_status: "settlement", gross_amount: "110000.00", payment_type: "bca_va" })) },
  ...over,
});

describe("setShipping", () => {
  it("resi terlalu panjang ditolak", async () => {
    await expect(setShipping(db, id, { resi: "x".repeat(61), shipping_status: "dikirim" })).rejects.toThrow();
    await expect(setShipping(db, id, { resi: "A", shipping_status: "x".repeat(31) })).rejects.toThrow();
  });
  it("menyimpan resi + status dan mencatat log", async () => {
    await setShipping(db, id, { resi: " JNE123 ", shipping_status: "dikirim" });
    const o = (await getOrder(db, id))!;
    expect([o.resi, o.shipping_status]).toEqual(["JNE123", "dikirim"]);
    expect(o.log).toContain("Resi diisi admin: JNE123 (dikirim).");
  });
});

describe("aksi order", () => {
  it("cek Midtrans menandai lunas bila nominal cocok", async () => {
    expect(await syncMidtrans(deps(), id)).toBe("Status Midtrans: settlement");
    expect((await getOrder(db, id))?.payment_status).toBe("paid");
  });
  it("cek Midtrans gagal memberi pesan", async () => {
    const d = deps({ midtrans: { createSnap: vi.fn(), getStatus: vi.fn(async () => ({ status_message: "Transaction doesn't exist." })) } });
    expect(await syncMidtrans(d, id)).toBe("Gagal cek Midtrans: Transaction doesn't exist.");
  });
  it("Lincah tidak aktif", async () => {
    expect(await shipLincah(deps(), id)).toBe("Lincah belum aktif di Pengaturan Checkout.");
    expect(await trackLincah(deps(), id)).toBe("Lincah belum aktif di Pengaturan Checkout.");
  });
});

describe("cek Midtrans dari admin", () => {
  it("tidak menimpa order yang menjadi lunas saat menunggu", async () => {
    const d = deps({ midtrans: { createSnap: vi.fn(), getStatus: vi.fn(async () => {
      await db.query("update orders set payment_status = 'paid' where id = $1", [id]);
      return { transaction_status: "expire", gross_amount: "110000.00" };
    }) } });
    await syncMidtrans(d, id);
    expect((await getOrder(db, id))?.payment_status).toBe("paid");
  });
  it("nominal beda: diberi peringatan, tidak dianggap lunas", async () => {
    const d = deps({ midtrans: { createSnap: vi.fn(), getStatus: vi.fn(async () => ({ transaction_status: "settlement", gross_amount: "5000.00" })) } });
    expect(await syncMidtrans(d, id)).toBe("PERINGATAN: Midtrans settlement Rp5.000, tidak sama dengan total order Rp110.000. Order tidak diubah.");
    const o = (await getOrder(db, id))!;
    expect(o.payment_status).toBe("pending");
    expect(o.log).toContain("PERINGATAN");
  });
});

describe("orderCounts", () => {
  it("jumlah per status bayar, dibatasi per toko", async () => {
    const [{ store_id }] = await db.query<{ store_id: string }>("select store_id from orders where id = $1", [id]);
    expect(await orderCounts(db, store_id)).toEqual({ "": 1, pending: 1 });
    await db.query("update orders set payment_status = 'paid' where id = $1", [id]);
    expect(await orderCounts(db)).toEqual({ "": 1, paid: 1 });
    expect(await orderCounts(db, "toko-lain")).toEqual({ "": 0 });
  });
});
