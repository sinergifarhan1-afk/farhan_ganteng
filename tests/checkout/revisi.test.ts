import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { CHECKOUT_DEFAULTS, type CheckoutSecrets } from "@/lib/checkout/config";
import { getOrderByCode } from "@/lib/checkout/orders";
import { buildLines, type CheckoutProduct, type Rate } from "@/lib/checkout/pricing";
import { rememberDistricts } from "@/lib/checkout/shipping";
import { checkoutProducts } from "@/lib/checkout/catalog";
import { handleMidtransNotify, placeOrder, type CheckoutDeps } from "@/lib/checkout/service";
import { order, type HttpCtx } from "@/lib/checkout/http";
import { saveProduct } from "@/lib/admin/products";

let db: Db;
beforeEach(async () => {
  ({ db } = await createTestDb());
  await rememberDistricts(db, "lincah", [{ code: "123", label: "Tebet, Jakarta Selatan" }]);
});

const SK = "SK-test";
const secrets: CheckoutSecrets = { midtrans: { serverKey: SK, clientKey: "CK", production: false }, rajaongkirKey: "K", lincah: { token: "T", partnerId: "P", webhookSecret: "WS" }, siteUrl: "https://reglowindonesia.com" };
const serum: CheckoutProduct = { id: "shp-1", name: "Serum", price: 100000, weight: 200, length: 0, width: 0, height: 0, image: "", compare_price: 0, catalog: true };
const toner: CheckoutProduct = { ...serum, id: "shp-2", name: "Toner", price: 50000 };
const rate: Rate = { key: "jne_reg", courier: "jne", courier_name: "JNE", service: "REG", service_name: "REG", cost: 15000, etd: "2-3" };

function deps(over: Partial<CheckoutDeps> = {}): CheckoutDeps {
  return {
    db, now: () => new Date("2026-12-16T03:00:00Z"),
    settings: { ...CHECKOUT_DEFAULTS, shipping_provider: "lincah" }, store: { vouchers: [] }, secrets,
    products: { "shp-1": serum, "shp-2": toner },
    shipping: { searchDistricts: async () => [], rates: async () => [rate] },
    midtrans: { createSnap: vi.fn(async () => ({ token: "snap-tok", redirect_url: "https://snap" })), getStatus: vi.fn(async () => ({})) },
    ...over,
  };
}
const body = (over: Record<string, unknown> = {}) => ({
  name: "Sari", phone: "0812-3456-7890", email: "", address: "Jl. Mawar No. 1 RT 01", district_code: "123",
  note: "", website: "", items: [{ id: "shp-1", qty: 1 }], rate_key: "jne_reg", payment_method: "cod", ...over,
});

describe("1. kode produk huruf kapital tetap terbaca di checkout", () => {
  it("buildLines tidak peka huruf besar/kecil", () => {
    const lines = buildLines({ "rgl-serum": { ...serum, id: "rgl-serum" } }, [{ id: "RGL-Serum", qty: 2 }]);
    expect(lines.map((l) => [l.product.id, l.qty])).toEqual([["rgl-serum", 2]]);
  });

  it("admin: ID checkout dirapikan jadi huruf kecil, titik ditolak", async () => {
    const id = await saveProduct(db, { name: "A", slug: "a", status: "publish", price: 1000, rgc_id: " RGL-Serum " });
    const [p] = await db.query<{ rgc_id: string }>("select rgc_id from products where id = $1", [id]);
    expect(p.rgc_id).toBe("rgl-serum");
    await expect(saveProduct(db, { name: "B", slug: "b", status: "publish", price: 1000, rgc_id: "rgl.serum" })).rejects.toThrow(/huruf kecil, angka/);
  });
});

describe("8. kode produk kembar ditolak", () => {
  it("ID checkout yang sudah dipakai produk lain ditolak, produk sendiri boleh", async () => {
    const id = await saveProduct(db, { name: "A", slug: "a", status: "publish", price: 1000, rgc_id: "rgl-a" });
    await expect(saveProduct(db, { name: "B", slug: "b", status: "publish", price: 1000, rgc_id: "RGL-A" })).rejects.toThrow(/ID checkout "rgl-a" sudah dipakai produk "A"/);
    await expect(saveProduct(db, { id, name: "A", slug: "a", status: "publish", price: 2000, rgc_id: "rgl-a" })).resolves.toBe(id);
  });

  it("ID variasi Shopee yang sudah dipakai produk lain ditolak dengan pesan jelas", async () => {
    await saveProduct(db, { name: "A", slug: "a", status: "publish", price: 1000, variants: [{ name: "V", shopee_variation_id: "77" }] });
    await expect(saveProduct(db, { name: "B", slug: "b", status: "publish", price: 1000, variants: [{ name: "V", shopee_variation_id: "77" }] }))
      .rejects.toThrow(/ID variasi Shopee "77" sudah dipakai produk "A"/);
  });
});

describe("6. stok varian", () => {
  async function insert(sql: string, params: unknown[]) {
    const [r] = await db.query<{ id: number }>(sql, params);
    return Number(r.id);
  }
  it("varian stok 0 tidak bisa dipesan; stok varian/produk ikut ke checkout", async () => {
    const pid = await insert("insert into products (slug, name, price, stock, status) values ('t','Toner',50000,7,'publish') returning id", []);
    await db.query("insert into product_variants (product_id, name, shopee_variation_id, stock, position) values ($1,'A','11',0,0),($1,'B','12',3,1),($1,'C','13',null,2)", [pid]);
    const p = await checkoutProducts(db, new Date(), (x) => x);
    expect(p["shp-11"]).toBeUndefined();
    expect(p["shp-12"].stock).toBe(3);
    expect(p["shp-13"].stock).toBe(7);
  });

  it("jumlah melebihi stok = 409 cart_changed dengan sisa stok", async () => {
    const d = deps({ products: { "shp-1": { ...serum, stock: 2 } } });
    const r = await placeOrder(d, body({ items: [{ id: "shp-1", qty: 3, price: 100000 }] }));
    expect(r.status).toBe(409);
    expect(r.body).toMatchObject({ code: "cart_changed", changes: [{ id: "shp-1", type: "stock", stock: 2 }] });
    expect(String(r.body.message)).toContain("Serum: stok tersisa 2");
    expect(await db.query("select 1 from orders")).toHaveLength(0);
  });
});

describe("2. harga / ketersediaan berubah: pesanan tidak dibuat diam-diam", () => {
  it("harga beda dari yang dilihat pembeli = 409, order tidak dibuat", async () => {
    const r = await placeOrder(deps(), body({ items: [{ id: "shp-1", qty: 1, price: 80000 }] }));
    expect(r.status).toBe(409);
    expect(r.body).toMatchObject({ code: "cart_changed", changes: [{ id: "shp-1", type: "price", price: 100000 }] });
    expect(String(r.body.message)).toContain("Serum: harga berubah dari Rp80.000 menjadi Rp100.000");
    expect(await db.query("select 1 from orders")).toHaveLength(0);
  });

  it("produk habis/hilang = 409 gone, walau produk lain masih ada", async () => {
    const r = await placeOrder(deps(), body({ items: [{ id: "shp-1", qty: 1, price: 100000 }, { id: "shp-9", qty: 1, price: 1, name: "Masker" }] }));
    expect(r.status).toBe(409);
    expect(r.body).toMatchObject({ code: "cart_changed", changes: [{ id: "shp-9", type: "gone" }] });
    expect(String(r.body.message)).toContain("Masker: sudah habis");
  });

  it("harga sama = order dibuat", async () => {
    const r = await placeOrder(deps(), body({ items: [{ id: "shp-1", qty: 1, price: 100000 }] }));
    expect(r.status).toBe(200);
  });
});

describe("5. klik ulang tidak membuat pesanan ganda", () => {
  it("attempt sama: kembalikan order & token yang sama", async () => {
    const d = deps();
    const a = await placeOrder(d, body({ payment_method: "gopay", attempt: "att-123" }));
    const b = await placeOrder(d, body({ payment_method: "gopay", attempt: "att-123" }));
    expect(b.status).toBe(200);
    expect(b.body).toMatchObject({ order_code: a.body.order_code, token: "snap-tok", total: a.body.total });
    expect(await db.query("select 1 from orders")).toHaveLength(1);
    expect(d.midtrans.createSnap).toHaveBeenCalledTimes(1);
  });

  it("attempt beda atau order lama gagal: order baru", async () => {
    const d = deps();
    const a = await placeOrder(d, body({ payment_method: "gopay", attempt: "att-1" }));
    await db.query("update orders set payment_status = 'failed' where order_code = $1", [a.body.order_code]);
    const b = await placeOrder(d, body({ payment_method: "gopay", attempt: "att-1" }));
    const c = await placeOrder(d, body({ payment_method: "gopay", attempt: "att-2" }));
    expect(new Set([a.body.order_code, b.body.order_code, c.body.order_code]).size).toBe(3);
  });
});

describe("3. batas order per jaringan dilonggarkan, ditambah batas per nomor WhatsApp", () => {
  function ctx(): HttpCtx {
    const d = deps();
    return { db, deps: async () => d };
  }
  const post = (b: unknown, ip: string) =>
    new Request("https://x/order", { method: "POST", body: JSON.stringify(b), headers: { "x-forwarded-for": ip } });

  it("banyak pembeli berbeda dari satu IP seluler tetap bisa order", async () => {
    const c = ctx();
    for (let i = 0; i < 30; i++) {
      const r = await order(post(body({ phone: `08120000${String(i).padStart(4, "0")}` }), "9.9.9.9"), c);
      expect(r.status).toBe(200);
    }
  });

  it("nomor WhatsApp yang sama dibatasi 8 order per 10 menit", async () => {
    const c = ctx();
    for (let i = 0; i < 8; i++) expect((await order(post(body(), `1.1.1.${i}`), c)).status).toBe(200);
    const r = await order(post(body(), "5.5.5.5"), c);
    expect(r.status).toBe(429);
    expect((await r.json()).message).toBe("Terlalu banyak pesanan dari nomor WhatsApp ini. Coba lagi 10 menit lagi.");
  });
});

describe("7. refund sebagian dan selisih nominal", () => {
  function notify(code: string, gross: string, status = "settlement") {
    const sig = createHash("sha512").update(code + "200" + gross + SK).digest("hex");
    return { order_id: code, status_code: "200", gross_amount: gross, signature_key: sig, transaction_status: status };
  }
  async function paidOrder(d: CheckoutDeps) {
    const r = await placeOrder(d, body({ payment_method: "gopay" }));
    const code = String(r.body.order_code);
    await db.query("update orders set payment_status = 'paid' where order_code = $1", [code]);
    return code;
  }

  it("refund sebagian: status tetap lunas, log mencatat nominal refund", async () => {
    const d = deps();
    const code = await paidOrder(d);
    (d.midtrans.getStatus as ReturnType<typeof vi.fn>).mockResolvedValue({ transaction_status: "partial_refund", gross_amount: "115000.00", refund_amount: "30000.00" });
    const r = await handleMidtransNotify(d, notify(code, "115000.00", "partial_refund"));
    expect(r.status).toBe(200);
    const o = (await getOrderByCode(db, code))!;
    expect(o.payment_status).toBe("paid");
    expect(o.log).toContain("Refund sebagian Rp30.000 dari total Rp115.000.");
  });

  it("refund penuh: status refunded", async () => {
    const d = deps();
    const code = await paidOrder(d);
    (d.midtrans.getStatus as ReturnType<typeof vi.fn>).mockResolvedValue({ transaction_status: "refund", gross_amount: "115000.00", refund_amount: "115000.00" });
    await handleMidtransNotify(d, notify(code, "115000.00", "refund"));
    const o = (await getOrderByCode(db, code))!;
    expect(o.payment_status).toBe("refunded");
    expect(o.log).toContain("Refund penuh Rp115.000.");
  });

  it("nominal tidak cocok: dicatat sekali, dijawab 200 agar Midtrans berhenti mengirim ulang", async () => {
    const d = deps();
    const r0 = await placeOrder(d, body({ payment_method: "gopay" }));
    const code = String(r0.body.order_code);
    (d.midtrans.getStatus as ReturnType<typeof vi.fn>).mockResolvedValue({ transaction_status: "settlement", gross_amount: "1000.00" });
    const r = await handleMidtransNotify(d, notify(code, "1000.00"));
    expect(r.status).toBe(200);
    await handleMidtransNotify(d, notify(code, "1000.00"));
    const o = (await getOrderByCode(db, code))!;
    expect(o.payment_status).toBe("pending");
    expect(o.log.match(/PERINGATAN: nominal Midtrans/g)?.length).toBe(1);
  });
});
