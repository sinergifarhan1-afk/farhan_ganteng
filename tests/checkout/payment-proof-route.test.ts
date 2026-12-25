import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createOrder, updateOrder } from "@/lib/checkout/orders";
import { currentStore } from "@/lib/store/site";
import { createTestDb } from "../db/harness";

const h = vi.hoisted(() => ({ db: null as unknown, requireAdmin: vi.fn() }));
vi.mock("next/server", async (orig) => ({ ...(await orig<object>()), connection: async () => {} }));
vi.mock("@/lib/db/server", () => ({ db: () => h.db }));
vi.mock("@/lib/admin/session", () => ({ requireAdmin: h.requireAdmin }));
vi.mock("@/lib/settings", () => ({ getSettings: async () => ({ store_name: "Cerita Cantikku", store_logo: "" }) }));
import { GET } from "@/app/admin/(panel)/order/[id]/bukti-bayar/route";

const CODE = "CCK-261225-ROUTE1";
const paid = {
  status_code: "200", order_id: CODE, transaction_id: "9aed5972-5b6a-401e-894b-a32c91ed1a3a", transaction_status: "settlement", fraud_status: "accept",
  gross_amount: "340000.00", payment_type: "bank_transfer", va_numbers: [{ bank: "bni", va_number: "9880000000000001" }],
  transaction_time: "2026-12-24 19:40:21", settlement_time: "2026-12-24 19:44:20",
};
const realFetch = globalThis.fetch;
let db: Db;
let id: number;
type Net = (url: string, init?: RequestInit) => Promise<Response>;
let api: ReturnType<typeof vi.fn<Net>>;
const reply = (body: unknown) => api.mockImplementation(async () => Response.json(body));
const open = (v: string | number = id) => GET(new Request("http://localhost/"), { params: Promise.resolve({ id: String(v) }) });

beforeEach(async () => {
  ({ db } = await createTestDb());
  h.db = db;
  h.requireAdmin.mockReset().mockResolvedValue(undefined);
  vi.stubEnv("MIDTRANS_SERVER_KEY", "kunci-uji");
  vi.stubEnv("STORE_ID", "ceritacantikku");
  api = vi.fn<Net>();
  // next/og memuat modulnya lewat fetch("data:..."); selain itu semua panggilan jaringan masuk ke Midtrans tiruan.
  vi.stubGlobal("fetch", (u: string | URL | Request, init?: RequestInit) => {
    const url = u instanceof Request ? u.url : String(u);
    return url.startsWith("data:") ? realFetch(u, init) : api(url, init);
  });
  const o = await createOrder(db, {
    order_code: CODE, customer_name: "Nama Contoh", customer_phone: "081234567890", customer_email: "", address: "Jl. Contoh 1",
    district_code: "1", district_label: "Tebet", note: "",
    items: [{ id: "a", name: "Glow & Glazed Wrapping Mask", price: 99000, qty: 1, weight: 1 }, { id: "b", name: "Reglow 5 Second Peeling Solution", price: 274000, qty: 1, weight: 1 }],
    subtotal: 373000, shipping_cost: 23000, service_fee: 0, voucher_product: 40000, voucher_shipping: 20000, total: 340000,
    courier: "jnt", courier_service: "EZ", courier_label: "JNT EZ", payment_status: "paid", utm: {}, tracking: {},
  } as Parameters<typeof createOrder>[1]);
  id = o.id;
  await db.query("update orders set store_id = $2, other_fee = 4000 where id = $1", [id, currentStore().id]);
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("unduh bukti bayar", () => {
  it("bertanya ke Midtrans untuk kode order itu, lalu mengirim PNG", async () => {
    reply(paid);
    const res = await open();
    expect(res.status).toBe(200);
    expect(api).toHaveBeenCalledTimes(1);
    expect(String(api.mock.calls[0][0])).toMatch(new RegExp(`^https://api\\.(sandbox\\.)?midtrans\\.com/v2/${CODE}/status$`));
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("content-disposition")).toBe(`attachment; filename="bukti-bayar-${CODE}.png"`);
    const buf = Buffer.from(await res.arrayBuffer());
    expect(await sharp(buf).metadata()).toMatchObject({ format: "png", width: 1080 });
    if (process.env.OUT) writeFileSync(process.env.OUT, buf);
  });
  it.each([
    ["status pending walau di toko lunas", { ...paid, transaction_status: "pending" }, 409],
    ["nominal beda", { ...paid, gross_amount: "1000.00" }, 409],
    ["tidak ada di Midtrans", { status_code: "404", status_message: "Transaction doesn't exist." }, 404],
    ["kunci ditolak", { status_code: "401", status_message: "Unknown Merchant" }, 502],
  ])("tidak membuat gambar: %s", async (_n, body, status) => {
    reply(body);
    const res = await open();
    expect(res.status).toBe(status);
    expect(res.headers.get("content-type")).toContain("text/plain");
  });
  it("Midtrans tidak bisa dihubungi: pesan, bukan gambar", async () => {
    api.mockRejectedValue(new Error("timeout"));
    expect((await open()).status).toBe(502);
  });
  it("order COD, order toko lain, dan id salah ditolak tanpa memanggil Midtrans", async () => {
    expect((await open("abc")).status).toBe(404);
    await updateOrder(db, id, { payment_status: "cod" });
    expect((await open()).status).toBe(409);
    await db.query("update orders set store_id = 'toko-lain' where id = $1", [id]);
    expect((await open()).status).toBe(404);
    expect(api).not.toHaveBeenCalled();
  });
  it.each(["reglow", "mybeautyspace", ""])("toko lain (STORE_ID=%s) tidak punya fitur ini", async (store) => {
    vi.stubEnv("STORE_ID", store);
    await db.query("update orders set store_id = $2 where id = $1", [id, currentStore().id]);
    expect((await open()).status).toBe(404);
    expect(api).not.toHaveBeenCalled();
  });
  it("tanpa izin order: berhenti sebelum membaca data", async () => {
    h.requireAdmin.mockRejectedValue(new Error("ditolak"));
    await expect(open()).rejects.toThrow("ditolak");
    expect(h.requireAdmin).toHaveBeenCalledWith("orders");
    expect(api).not.toHaveBeenCalled();
  });
});
