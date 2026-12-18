import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { CHECKOUT_DEFAULTS, type CheckoutSecrets } from "@/lib/checkout/config";
import { getOrderByCode } from "@/lib/checkout/orders";
import type { CheckoutProduct, Rate } from "@/lib/checkout/pricing";
import { rememberDistricts } from "@/lib/checkout/shipping";
import { handleMidtransNotify, placeOrder, type CheckoutDeps } from "@/lib/checkout/service";
import { releaseExpiredHolds } from "@/lib/checkout/stock";
import { createHash } from "node:crypto";

let db: Db;
let serumId: number;
let tonerVariantId: number;
let tonerId: number;

beforeEach(async () => {
  ({ db } = await createTestDb());
  await rememberDistricts(db, "lincah", [{ code: "123", label: "Tebet, Jakarta Selatan" }]);
  [{ id: serumId }] = await db.query<{ id: number }>(
    "insert into products (slug, name, price, stock, rgc_id) values ('serum', 'Serum', 100000, 3, 'Serum.A') returning id",
  );
  [{ id: tonerId }] = await db.query<{ id: number }>("insert into products (slug, name, price, stock) values ('toner', 'Toner', 50000, 9) returning id");
  [{ id: tonerVariantId }] = await db.query<{ id: number }>(
    "insert into product_variants (product_id, name, shopee_variation_id, stock) values ($1, '100ml', '77', 2) returning id",
    [tonerId],
  );
  await db.query("insert into products (slug, name, price, stock, rgc_id) values ('bebas', 'Bebas', 10000, null, 'bebas')");
});

const SK = "SK-test";
const secrets: CheckoutSecrets = { midtrans: { serverKey: SK, clientKey: "CK", production: false }, rajaongkirKey: "K", lincah: { token: "T", partnerId: "P", webhookSecret: "WS" }, siteUrl: "https://reglowindonesia.com" };
const base = { weight: 200, length: 0, width: 0, height: 0, image: "", compare_price: 0, catalog: true };
const products: Record<string, CheckoutProduct> = {
  "Serum.A": { id: "Serum.A", name: "Serum", price: 100000, stock: 3, ...base },
  "shp-77": { id: "shp-77", name: "Toner - 100ml", price: 50000, stock: 2, ...base },
  bebas: { id: "bebas", name: "Bebas", price: 10000, ...base },
};
const rate: Rate = { key: "jne_reg", courier: "jne", courier_name: "JNE", service: "REG", service_name: "REG", cost: 15000, etd: "2-3" };
let clock = new Date("2026-12-18T03:00:00Z");

function deps(): CheckoutDeps {
  return {
    db, now: () => clock,
    settings: { ...CHECKOUT_DEFAULTS, shipping_provider: "lincah", midtrans_expiry_minutes: 60 }, store: { vouchers: [] }, secrets, products,
    shipping: { searchDistricts: async () => [], rates: async () => [rate] },
    midtrans: { createSnap: vi.fn(async () => ({ token: "snap-tok", redirect_url: "https://snap" })), getStatus: vi.fn(async () => ({})) },
  };
}

const body = (items: { id: string; qty: number }[], payment_method = "gopay") => ({
  name: "Sari", phone: "081234567890", email: "", address: "Jl. Mawar No. 1 RT 01", district_code: "123", note: "", website: "",
  items, rate_key: "jne_reg", payment_method,
});

const stock = async (table: "products" | "product_variants", id: number) =>
  (await db.query<{ stock: number | null }>(`select stock from ${table} where id = $1`, [id]))[0].stock;

function notify(order_code: string, total: number, transaction_status: string) {
  const status_code = "200";
  const gross_amount = `${total}.00`;
  const signature_key = createHash("sha512").update(`${order_code}${status_code}${gross_amount}${SK}`).digest("hex");
  return { order_id: order_code, status_code, gross_amount, signature_key, transaction_status, payment_type: "gopay" };
}

describe("stok ditahan saat pesanan dibuat", () => {
  it("memotong stok produk (rgc_id beda huruf) dan stok varian", async () => {
    const r = await placeOrder(deps(), body([{ id: "serum.a", qty: 2 }, { id: "shp-77", qty: 1 }]));
    expect(r.status).toBe(200);
    expect(await stock("products", serumId)).toBe(1);
    expect(await stock("product_variants", tonerVariantId)).toBe(1);
    expect(await stock("products", tonerId)).toBe(9);
  });

  it("pesanan kedua yang melebihi sisa stok ditolak 409, stok tidak berubah", async () => {
    expect((await placeOrder(deps(), body([{ id: "Serum.A", qty: 3 }]))).status).toBe(200);
    const d = deps();
    d.products = { ...products, "Serum.A": { ...products["Serum.A"], stock: 3 } }; // data checkout masih lama
    const r = await placeOrder(d, body([{ id: "Serum.A", qty: 3 }]));
    expect(r.status).toBe(409);
    expect(r.body).toMatchObject({ code: "cart_changed" });
    expect(String(r.body.message)).toContain("stok tersisa 0");
    expect(await stock("products", serumId)).toBe(0);
    expect((await db.query("select id from orders")).length).toBe(1);
  });

  it("COD juga memotong stok; produk tanpa batas stok tidak disentuh", async () => {
    const r = await placeOrder(deps(), body([{ id: "Serum.A", qty: 1 }, { id: "bebas", qty: 5 }], "cod"));
    expect(r.status).toBe(200);
    expect(await stock("products", serumId)).toBe(2);
    expect((await db.query<{ stock: number | null }>("select stock from products where slug = 'bebas'"))[0].stock).toBeNull();
  });
});

describe("stok dikembalikan bila pesanan gagal", () => {
  it("notifikasi expire mengembalikan stok sekali saja", async () => {
    const r = await placeOrder(deps(), body([{ id: "Serum.A", qty: 2 }, { id: "shp-77", qty: 2 }]));
    const code = String(r.body.order_code);
    for (let i = 0; i < 2; i++) await handleMidtransNotify(deps(), notify(code, Number(r.body.total), "expire"));
    expect(await stock("products", serumId)).toBe(3);
    expect(await stock("product_variants", tonerVariantId)).toBe(2);
    const o = (await getOrderByCode(db, code))!;
    expect(o.payment_status).toBe("failed");
    expect(o.log.match(/Stok dikembalikan/g)?.length).toBe(1);
  });

  it("Snap gagal dibuat: pesanan gagal dan stok kembali", async () => {
    const d = deps();
    d.midtrans = { createSnap: vi.fn(async () => { throw new Error("down"); }), getStatus: vi.fn() };
    expect((await placeOrder(d, body([{ id: "Serum.A", qty: 2 }]))).status).toBe(502);
    expect(await stock("products", serumId)).toBe(3);
  });

  it("pesanan menunggu bayar yang lewat batas waktu dilepas otomatis", async () => {
    await placeOrder(deps(), body([{ id: "Serum.A", qty: 2 }]));
    clock = new Date(clock.getTime() + 30 * 60_000);
    expect(await releaseExpiredHolds(deps())).toBe(0);
    clock = new Date(clock.getTime() + 2 * 3600_000);
    expect(await releaseExpiredHolds(deps())).toBe(1);
    expect(await stock("products", serumId)).toBe(3);
    expect((await db.query<{ payment_status: string }>("select payment_status from orders"))[0].payment_status).toBe("failed");
    clock = new Date("2026-12-18T03:00:00Z");
  });

  it("pembayaran yang tetap masuk setelah dilepas memotong stok lagi", async () => {
    const r = await placeOrder(deps(), body([{ id: "Serum.A", qty: 2 }]));
    const code = String(r.body.order_code);
    await handleMidtransNotify(deps(), notify(code, Number(r.body.total), "expire"));
    expect(await stock("products", serumId)).toBe(3);
    await handleMidtransNotify(deps(), notify(code, Number(r.body.total), "settlement"));
    expect(await stock("products", serumId)).toBe(1);
    expect((await getOrderByCode(db, code))!.payment_status).toBe("paid");
  });
});
