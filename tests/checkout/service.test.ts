import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/sql";
import { saveTiktokPixel } from "@/lib/track/tiktok-pixels";
import { createTestDb } from "../db/harness";
import { CHECKOUT_DEFAULTS, type CheckoutSecrets } from "@/lib/checkout/config";
import { getOrder, getOrderByCode, setPaymentStatusUnlessPaid } from "@/lib/checkout/orders";
import { ensurePointsTable, pointBalance } from "@/lib/customer/points";
import type { CheckoutProduct, Rate } from "@/lib/checkout/pricing";
import { rememberDistricts } from "@/lib/checkout/shipping";
import { handleLincahWebhook, handleMidtransNotify, orderStatus, placeOrder, type CheckoutDeps } from "@/lib/checkout/service";

let db: Db;
beforeEach(async () => {
  ({ db } = await createTestDb());
  await rememberDistricts(db, "lincah", [{ code: "123", label: "Tebet, Jakarta Selatan" }]);
});

const SK = "SK-test";
const secrets: CheckoutSecrets = { midtrans: { serverKey: SK, clientKey: "CK", production: false }, rajaongkirKey: "K", lincah: { token: "T", partnerId: "P", webhookSecret: "WS" }, siteUrl: "https://reglowindonesia.com" };
const products: Record<string, CheckoutProduct> = {
  "shp-1": { id: "shp-1", name: "Serum", price: 100000, weight: 200, length: 0, width: 0, height: 0, image: "https://cdn/s.jpg", compare_price: 0, catalog: true },
};
const rate: Rate = { key: "jne_reg", courier: "jne", courier_name: "JNE", service: "REG", service_name: "REG", cost: 15000, etd: "2-3" };
const storeVouchers = { vouchers: [
  { code: "DISKON25", type: "nominal", value: 25000, min: 200000, max: 0, label: "", until: null },
  { code: "COD", type: "ongkir_cod", value: 10000, min: 0, max: 0, label: "", until: null },
  { code: "TF", type: "ongkir_tf", value: 20000, min: 0, max: 0, label: "", until: null },
] };

function deps(over: Partial<CheckoutDeps> = {}): CheckoutDeps {
  return {
    db, now: () => new Date("2026-12-16T03:00:00Z"),
    settings: { ...CHECKOUT_DEFAULTS, shipping_provider: "lincah" }, store: storeVouchers, secrets, products,
    shipping: { searchDistricts: async () => [], rates: async () => [rate] },
    midtrans: { createSnap: vi.fn(async () => ({ token: "snap-tok", redirect_url: "https://snap" })), getStatus: vi.fn(async () => ({})) },
    lincah: { createShipment: vi.fn(async () => ({ data: { id: "L1", no_order: "LC-1", resi: "", status: "waiting" } })), track: vi.fn(async () => ({ data: [] })) },
    ...over,
  };
}

const body = (over: Record<string, unknown> = {}) => ({
  name: "Sari", phone: "0812-3456-7890", email: "", address: "Jl. Mawar No. 1 RT 01", district_code: "123", district_label: "Tebet, Jakarta",
  note: "", website: "", items: [{ id: "shp-1", qty: 2 }], rate_key: "jne_reg", payment_method: "cod", utm_source: "ig", ...over,
});

describe("placeOrder", () => {
  it("COD: total dihitung server, biaya layanan, log voucher", async () => {
    const r = await placeOrder(deps(), body());
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ success: true, cod: true, total: 187200 });
    const o = (await getOrderByCode(db, String(r.body.order_code)))!;
    expect(o).toMatchObject({ payment_status: "cod", payment_type: "cod", subtotal: 200000, voucher_product: 25000, voucher_shipping: 10000, service_fee: 7200, total: 187200, customer_phone: "081234567890", courier_label: "JNE REG" });
    expect(o.utm).toEqual({ utm_source: "ig" });
    expect(o.log).toContain("Voucher DISKON25: -Rp25.000.");
    expect(o.log).toContain("Order COD dibuat. Total ditagih saat paket diterima: Rp187.200.");
  });

  it("biaya lainnya ditambahkan ke total COD dan transfer, tersimpan di order", async () => {
    const d = deps({ settings: { ...CHECKOUT_DEFAULTS, shipping_provider: "lincah", other_fee: 4000 } });
    const cod = await placeOrder(d, body());
    expect(cod.body).toMatchObject({ success: true, total: 191200 });
    expect(await getOrderByCode(db, String(cod.body.order_code))).toMatchObject({ other_fee: 4000, service_fee: 7200, total: 191200 });
    const tf = await placeOrder(d, body({ payment_method: "gopay" }));
    expect(tf.body).toMatchObject({ success: true, total: 179000 });
    expect(await getOrderByCode(db, String(tf.body.order_code))).toMatchObject({ other_fee: 4000, total: 179000 });
  });

  it("COD ditolak untuk provinsi yang diatur transfer saja; transfer tetap bisa", async () => {
    await rememberDistricts(db, "lincah", [{ code: "999", label: "Abepura, Jayapura, Papua, 99351" }]);
    const d = deps({ settings: { ...CHECKOUT_DEFAULTS, shipping_provider: "lincah", cod_blocked_provinces: ["Papua"] } });
    const cod = await placeOrder(d, body({ district_code: "999" }));
    expect(cod.status).toBe(409);
    expect(cod.body).toMatchObject({ success: false, code: "cod_unavailable" });
    expect(String(cod.body.message)).toContain("Papua");
    expect((await placeOrder(d, body({ district_code: "999", payment_method: "gopay" }))).body).toMatchObject({ success: true });
    expect((await placeOrder(d, body())).body).toMatchObject({ success: true, cod: true }); // Jakarta tetap COD
  });

  it("tukar poin: harga produk dibayar poin dari akun yang masuk; saldo kurang/tidak masuk ditolak; gagal = poin kembali", async () => {
    const d = deps({ settings: { ...CHECKOUT_DEFAULTS, shipping_provider: "lincah", points_since: "2026-12-01" } });
    await ensurePointsTable(db);
    await db.query("insert into customer_points (store_id, phone, delta, reason) values ('reglow', '6281234567890', 250000, 'earn')");
    const who = { ip: "", ua: "", customerPhone: "081234567890" };
    expect((await placeOrder(d, body({ redeem_points: true }))).status).toBe(401);
    const r = await placeOrder(d, body({ redeem_points: true, payment_method: "gopay" }), who);
    expect(r.body).toMatchObject({ success: true, total: 15000 }); // 200.000 produk dibayar poin, ongkir 15.000 tanpa voucher
    const o = (await getOrderByCode(db, String(r.body.order_code)))!;
    expect(o).toMatchObject({ points_used: 200000, voucher_product: 0, voucher_shipping: 0, total: 15000 });
    expect(await pointBalance(db, "reglow", "081234567890")).toBe(50000);
    const poor = await placeOrder(d, body({ redeem_points: true }), who);
    expect(poor.status).toBe(409);
    expect(poor.body).toMatchObject({ code: "points_insufficient" });
    await setPaymentStatusUnlessPaid(db, o.id, "failed");
    expect(await pointBalance(db, "reglow", "081234567890")).toBe(250000);
  });

  it("SKU produk tersimpan di item order", async () => {
    const d = deps();
    d.products = { "shp-1": { ...products["shp-1"], sku: "RG-PG-20" } };
    const r = await placeOrder(d, body());
    const o = (await getOrderByCode(db, String(r.body.order_code)))!;
    expect(o.items).toEqual([{ id: "shp-1", name: "Serum", price: 100000, qty: 2, weight: 200, sku: "RG-PG-20" }]);
  });

  it("SCS: COD dikirim setelah respons; gangguan SCS tidak menggagalkan checkout; mati secara default", async () => {
    await rememberDistricts(db, "lincah", [{ code: "77", label: "Sukamaju, Cilodong, Depok, Jawa Barat, 16415" }]);
    const jobs: (() => Promise<void>)[] = [];
    const calls: string[] = [];
    const capiFetch = (async (u: string) => { calls.push(String(u)); throw new Error("down"); }) as unknown as typeof fetch;
    const off = { defer: (f: () => Promise<void>) => { jobs.push(f); }, capiFetch };
    await placeOrder(deps(off), body({ district_code: "77" }));
    for (const j of jobs.splice(0)) await j();
    expect(calls.filter((u) => u.includes("website-orders"))).toHaveLength(0);
    const on = deps({ ...off, secrets: { ...secrets, scsKey: "K" }, settings: { ...CHECKOUT_DEFAULTS, shipping_provider: "lincah", scs_since: "2026-12-16" }, now: () => new Date() });
    const r = await placeOrder(on, body({ district_code: "77", phone: "081299998888" }));
    expect(r.body).toMatchObject({ success: true, cod: true });
    expect(calls.filter((u) => u.includes("website-orders"))).toHaveLength(0); // belum: menunggu respons selesai
    for (const j of jobs.splice(0)) await j();
    expect(calls.filter((u) => u.includes("website-orders"))).toHaveLength(1);
  });

  it("online: snap token disimpan dan dikembalikan", async () => {
    const d = deps();
    const r = await placeOrder(d, body({ payment_method: "gopay" }));
    expect(r.body).toMatchObject({ success: true, token: "snap-tok", redirect_url: "https://snap", total: 175000 });
    expect(d.midtrans.createSnap).toHaveBeenCalledWith(expect.objectContaining({ total: 175000 }), "gopay", expect.anything());
    expect((await getOrderByCode(db, String(r.body.order_code)))?.snap_token).toBe("snap-tok");
  });

  it("validasi dan honeypot", async () => {
    expect((await placeOrder(deps(), body({ website: "bot" }))).status).toBe(400);
    const r = await placeOrder(deps(), body({ phone: "12345", name: "A" }));
    expect(r.status).toBe(400);
    expect(r.body.message).toBe("Nama wajib diisi. Nomor WhatsApp tidak valid.");
    expect((await placeOrder(deps(), body({ items: [{ id: "palsu", qty: 1 }] }))).body.message).toBe("Pilih minimal 1 produk.");
  });

  it("kurir sudah tidak tersedia = 409", async () => {
    const r = await placeOrder(deps(), body({ rate_key: "sicepat_best" }));
    expect(r.status).toBe(409);
  });

  it("Midtrans gagal = order failed, 502", async () => {
    const d = deps({ midtrans: { createSnap: vi.fn(async () => { throw new Error("down"); }), getStatus: vi.fn() } });
    const r = await placeOrder(d, body({ payment_method: "gopay" }));
    expect(r.status).toBe(502);
    const [o] = await db.query<{ payment_status: string; log: string }>("select payment_status, log from orders");
    expect(o.payment_status).toBe("failed");
    expect(o.log).toContain("Midtrans GAGAL: down");
  });

  it("Midtrans belum diatur: online ditolak 503, COD tetap bisa", async () => {
    const d = deps({ secrets: { ...secrets, midtrans: { serverKey: "", clientKey: "", production: false } } });
    expect((await placeOrder(d, body({ payment_method: "gopay" }))).status).toBe(503);
    expect((await placeOrder(d, body())).status).toBe(200);
  });
});

function notify(code: string, gross: string, status = "settlement") {
  const p: Record<string, string> = { order_id: code, status_code: "200", gross_amount: gross, transaction_status: status, payment_type: "qris" };
  p.signature_key = createHash("sha512").update(p.order_id + p.status_code + p.gross_amount + SK).digest("hex");
  return p;
}

describe("notifikasi Midtrans", () => {
  async function onlineOrder(d: CheckoutDeps) {
    const r = await placeOrder(d, body({ payment_method: "other_qris" }));
    return String(r.body.order_code);
  }

  it("dua notifikasi bersamaan: lunas sekali, kirim Lincah sekali", async () => {
    const d = deps();
    const code = await onlineOrder(d);
    (d.midtrans.getStatus as ReturnType<typeof vi.fn>).mockResolvedValue({ transaction_status: "settlement", gross_amount: "175000.00", payment_type: "qris" });
    const [a, b] = await Promise.all([handleMidtransNotify(d, notify(code, "175000.00")), handleMidtransNotify(d, notify(code, "175000.00"))]);
    expect([a.status, b.status]).toEqual([200, 200]);
    const o = (await getOrderByCode(db, code))!;
    expect(o.payment_status).toBe("paid");
    expect(o.payment_type).toBe("qris");
    expect(o.log.match(/Pembayaran lunas/g)?.length).toBe(1);
    expect(d.lincah!.createShipment).toHaveBeenCalledTimes(1);
    expect(o.lincah_no_order).toBe("LC-1");
  });

  it("nominal beda: status tidak berubah (dijawab 200 agar tidak dikirim ulang)", async () => {
    const d = deps();
    const code = await onlineOrder(d);
    (d.midtrans.getStatus as ReturnType<typeof vi.fn>).mockResolvedValue({ transaction_status: "settlement", gross_amount: "1000.00" });
    const r = await handleMidtransNotify(d, notify(code, "1000.00"));
    expect(r.status).toBe(200);
    expect((await getOrderByCode(db, code))?.payment_status).toBe("pending");
  });

  it("signature salah 403, order tak dikenal diabaikan", async () => {
    const d = deps();
    expect((await handleMidtransNotify(d, { ...notify("RGI-X", "1"), signature_key: "00" })).status).toBe(403);
    expect((await handleMidtransNotify(d, notify("RGL-LAIN", "1"))).body).toEqual({ success: true, message: "ignored" });
  });

  it("kedaluwarsa = failed", async () => {
    const d = deps();
    const code = await onlineOrder(d);
    (d.midtrans.getStatus as ReturnType<typeof vi.fn>).mockResolvedValue({ transaction_status: "expire", gross_amount: "175000.00", payment_type: "qris" });
    await handleMidtransNotify(d, notify(code, "175000.00", "expire"));
    expect((await getOrderByCode(db, code))?.payment_status).toBe("failed");
  });
});

describe("orderStatus", () => {
  it("cek Midtrans paling sering sekali per 10 detik, tanpa alamat/HP", async () => {
    let t = new Date("2026-12-16T03:00:00Z");
    const d = deps({ now: () => t });
    const code = String((await placeOrder(d, body({ payment_method: "gopay" }))).body.order_code);
    const gs = d.midtrans.getStatus as ReturnType<typeof vi.fn>;
    gs.mockResolvedValue({ transaction_status: "pending", gross_amount: "175000.00" });
    const r1 = await orderStatus(d, code);
    t = new Date(t.getTime() + 5000);
    await orderStatus(d, code);
    expect(gs).toHaveBeenCalledTimes(1);
    t = new Date(t.getTime() + 6000);
    await orderStatus(d, code);
    expect(gs).toHaveBeenCalledTimes(2);
    expect(r1.body).toMatchObject({ success: true, order_code: code, first_name: "Sari", payment_status: "pending", snap_token: "snap-tok", total: 175000, pixels: [] });
    expect(r1.body.items).toEqual([{ id: "shp-1", name: "Serum", qty: 2, price: 100000, image: "https://cdn/s.jpg" }]);
    expect(JSON.stringify(r1.body)).not.toContain("Mawar");
    expect(JSON.stringify(r1.body)).not.toContain("0812");
    expect((await orderStatus(d, "TIDAK")).status).toBe(404);
  });
});

describe("webhook Lincah", () => {
  it("secret salah 403; pickup menyimpan resi", async () => {
    const d = deps();
    const code = String((await placeOrder(d, body())).body.order_code);
    const o = (await getOrderByCode(db, code))!;
    await db.query("update orders set lincah_order_id = 'L9' where id = $1", [o.id]);
    expect((await handleLincahWebhook(d, { event: "order.pickup", data: { orderId: "L9" } }, "salah")).status).toBe(403);
    const r = await handleLincahWebhook(d, { event: "order.pickup", data: { orderId: "L9", awb: "JNE777" } }, "WS");
    expect(r.status).toBe(200);
    const after = (await getOrder(db, o.id))!;
    expect([after.shipping_status, after.resi]).toEqual(["pickup", "JNE777"]);
    expect(after.log).toContain("Paket sudah dijemput kurir (resi JNE777).");
  });
});

describe("status gagal datang terlambat tidak menimpa order lunas", () => {
  // getStatus palsu: selagi menunggu Midtrans, notifikasi lain menandai order lunas.
  const racing = (code: () => string, reply: Record<string, unknown>) => vi.fn(async () => {
    await db.query("update orders set payment_status = 'paid' where order_code = $1", [code()]);
    return reply;
  });

  it("notifikasi deny", async () => {
    let code = "";
    const d = deps();
    code = String((await placeOrder(d, body({ payment_method: "credit_card" }))).body.order_code);
    d.midtrans.getStatus = racing(() => code, { transaction_status: "deny", gross_amount: "175000.00", payment_type: "credit_card" });
    await handleMidtransNotify(d, notify(code, "175000.00", "deny"));
    expect((await getOrderByCode(db, code))?.payment_status).toBe("paid");
  });

  it("polling halaman terima kasih", async () => {
    let code = "";
    const d = deps();
    code = String((await placeOrder(d, body({ payment_method: "gopay" }))).body.order_code);
    d.midtrans.getStatus = racing(() => code, { transaction_status: "expire", gross_amount: "175000.00" });
    await orderStatus(d, code);
    expect((await getOrderByCode(db, code))?.payment_status).toBe("paid");
  });
});

describe("klaim pengiriman Lincah", () => {
  async function paidOrder(d: CheckoutDeps) {
    const code = String((await placeOrder(d, body({ payment_method: "gopay" }))).body.order_code);
    const o = (await getOrderByCode(db, code))!;
    await db.query("update orders set payment_status = 'paid' where id = $1", [o.id]);
    return o.id;
  }
  it("klaim macet > 2 menit bisa diambil ulang, klaim baru tidak", async () => {
    const { ship } = await import("@/lib/checkout/service");
    const d = deps();
    const id = await paidOrder(d);
    await db.query("update orders set lincah_order_id = '__proses__', ship_claimed_at = $2 where id = $1", [id, new Date("2026-12-16T02:59:30Z").toISOString()]);
    expect(await ship(d, id)).toBe(false);
    await db.query("update orders set ship_claimed_at = $2 where id = $1", [id, new Date("2026-12-16T02:55:00Z").toISOString()]);
    expect(await ship(d, id)).toBe(true);
    expect((await getOrder(db, id))?.lincah_no_order).toBe("LC-1");
  });
  it("gagal: klaim dilepas dan log meminta cek Lincah dulu", async () => {
    const { ship } = await import("@/lib/checkout/service");
    const d = deps({ lincah: { createShipment: vi.fn(async () => { throw new Error("timeout"); }), track: vi.fn() } });
    const id = await paidOrder(d);
    expect(await ship(d, id)).toBe(false);
    const o = (await getOrder(db, id))!;
    expect(o.lincah_order_id).toBe("");
    expect(o.log).toContain("Lincah GAGAL buat pengiriman: timeout. Cek dashboard Lincah sebelum mencoba lagi agar tidak dobel.");
  });
});

describe("kecamatan tujuan diikat ke hasil pencarian server", () => {
  it("kode yang tidak pernah muncul di pencarian ditolak", async () => {
    const r = await placeOrder(deps(), body({ district_code: "999" }));
    expect([r.status, r.body.message]).toEqual([400, "Kecamatan tidak dikenal. Pilih ulang kecamatan dari daftar."]);
  });
  it("label dari server, bukan dari browser", async () => {
    const r = await placeOrder(deps(), body({ district_label: "Jayapura, Papua" }));
    expect((await getOrderByCode(db, String(r.body.order_code)))?.district_label).toBe("Tebet, Jakarta Selatan");
  });
});

describe("Meta CAPI dari alur order", () => {
  function metaDeps() {
    const queue: (() => Promise<void>)[] = [];
    const sent: string[] = [];
    const capiFetch = (async (_u: string, init: RequestInit) => {
      sent.push(JSON.parse(String(new URLSearchParams(String(init.body)).get("data")))[0].event_id);
      return new Response("{}", { status: 200 });
    }) as unknown as typeof fetch;
    const d = deps({ pixels: [{ key: "bca", pixel_id: "1304364997462204", token: "TOK", test_code: "" }], defer: (fn) => { queue.push(fn); }, capiFetch });
    const flush = async () => { while (queue.length) await queue.shift()!(); };
    return { d, sent, flush };
  }

  it("COD: tracking disimpan, InitiateCheckout + Purchase dikirim setelah respons", async () => {
    const { d, sent, flush } = metaDeps();
    const r = await placeOrder(d, body({ pixels: ["bca", "palsu"], fbp: "fb.1.1.9", fbc: "fb.1.1.abc", page: "https://reglowindonesia.com/checkout?x=1" }), { ip: "9.9.9.9", ua: "UA-1" });
    const code = String(r.body.order_code);
    expect(sent).toEqual([]);
    await flush();
    expect(sent).toEqual([`IC-${code}`, `PUR-${code}`]);
    const o = (await getOrderByCode(db, code))!;
    expect(o.tracking).toEqual({ pixels: ["bca"], fbp: "fb.1.1.9", fbc: "fb.1.1.abc", ip: "9.9.9.9", ua: "UA-1", url: "https://reglowindonesia.com/checkout?x=1" });
    expect((await orderStatus(d, code)).body.pixels).toEqual(["1304364997462204"]);
  });

  it("Purchase hanya ke Pixel akun iklan yang diklik (rg_px di link iklan)", async () => {
    const queue: (() => Promise<void>)[] = [];
    const sent: string[] = [];
    const capiFetch = (async (u: string, init: RequestInit) => {
      sent.push(`${u.split("/")[4]}:${JSON.parse(String(new URLSearchParams(String(init.body)).get("data")))[0].event_name}`);
      return new Response("{}", { status: 200 });
    }) as unknown as typeof fetch;
    const pixels = [{ key: "bca", pixel_id: "111", token: "A", test_code: "" }, { key: "hkm", pixel_id: "222", token: "B", test_code: "" }];
    const d = deps({ pixels, defer: (fn) => { queue.push(fn); }, capiFetch });
    const r = await placeOrder(d, body({ pixels: ["bca", "hkm"], rg_px: "hkm" }));
    expect(r.body.pixels).toEqual(["222"]);
    while (queue.length) await queue.shift()!();
    expect(sent).toEqual(["111:InitiateCheckout", "222:InitiateCheckout", "222:Purchase"]);
    const code = String(r.body.order_code);
    expect((await orderStatus(d, code)).body.pixels).toEqual(["222"]);
    expect((await getOrderByCode(db, code))!.utm).toMatchObject({ rg_px: "hkm" });
  });

  it("WhatsApp otomatis ke pembeli lewat n8n setelah COD dibuat", async () => {
    const queue: (() => Promise<void>)[] = [];
    const calls: string[] = [];
    const capiFetch = (async (u: string) => { calls.push(u); return new Response("{}", { status: 200 }); }) as unknown as typeof fetch;
    const d = deps({ defer: (fn) => { queue.push(fn); }, capiFetch, settings: { ...CHECKOUT_DEFAULTS, shipping_provider: "lincah", cod_enabled: true }, secrets: { ...secrets, waAccess: { url: "https://n8n.test/webhook/akses", secret: "S" } } });
    const r = await placeOrder(d, body({ payment_method: "cod" }));
    expect(r.status).toBe(200);
    while (queue.length) await queue.shift()!();
    expect(calls).toContain("https://n8n.test/webhook/akses");
  });

  it("online: InitiateCheckout saat order, Purchase sekali walau notifikasi dobel", async () => {
    const { d, sent, flush } = metaDeps();
    const code = String((await placeOrder(d, body({ payment_method: "gopay" }))).body.order_code);
    await flush();
    expect(sent).toEqual([`IC-${code}`]);
    (d.midtrans.getStatus as ReturnType<typeof vi.fn>).mockResolvedValue({ transaction_status: "settlement", gross_amount: "175000.00", payment_type: "gopay" });
    await handleMidtransNotify(d, notify(code, "175000.00"));
    await handleMidtransNotify(d, notify(code, "175000.00"));
    await flush();
    expect(sent).toEqual([`IC-${code}`, `PUR-${code}`]);
  });

  it("TikTok Events API: InitiateCheckout + CompletePayment ke semua Pixel TikTok, event_id sama dengan browser", async () => {
    const queue: (() => Promise<void>)[] = [];
    const calls: { url: string; body: Record<string, unknown>; token: string }[] = [];
    const capiFetch = (async (u: string, init: RequestInit) => {
      if (u.includes("tiktok")) calls.push({ url: u, body: JSON.parse(String(init.body)), token: (init.headers as Record<string, string>)["Access-Token"] });
      return new Response("{\"code\":0}", { status: 200 });
    }) as unknown as typeof fetch;
    await saveTiktokPixel(db, { key: "tt1", pixel_code: "CTT0001", token: "TTOK", test_code: "" });
    await saveTiktokPixel(db, { key: "tt2", pixel_code: "CTT0002", token: "", test_code: "" });
    const d = deps({ defer: (fn) => { queue.push(fn); }, capiFetch });
    const r = await placeOrder(d, body({ ttp: "ttp-9", ttclid: "clk-1" }), { ip: "9.9.9.9", ua: "UA-1" });
    const code = String(r.body.order_code);
    while (queue.length) await queue.shift()!();
    expect(calls).toHaveLength(2);
    expect(calls.every((c) => c.token === "TTOK" && c.body.event_source_id === "CTT0001")).toBe(true);
    const evs = calls.map((c) => (c.body.data as Record<string, unknown>[])[0]);
    expect(evs.map((e) => [e.event, e.event_id])).toEqual([["InitiateCheckout", `IC-${code}`], ["CompletePayment", `PUR-${code}`]]);
    expect(evs[1]).toMatchObject({ user: { ip: "9.9.9.9", user_agent: "UA-1", ttp: "ttp-9", ttclid: "clk-1" }, properties: { currency: "IDR", order_id: code } });
    expect(String((evs[1].user as Record<string, unknown>).phone)).toMatch(/^[a-f0-9]{64}$/);
    expect((await getOrderByCode(db, code))!.log).toContain("TikTok CompletePayment terkirim ke Pixel tt1.");
  });

  it("CAPI gagal tidak menggagalkan order", async () => {
    const { d, flush } = metaDeps();
    d.capiFetch = (async () => { throw new Error("graph down"); }) as unknown as typeof fetch;
    const r = await placeOrder(d, body());
    expect(r.status).toBe(200);
    await flush();
    expect((await getOrderByCode(db, String(r.body.order_code)))!.log).toContain("Meta CAPI Purchase GAGAL ke Pixel bca: graph down");
  });
});

describe("transfer bank (VA) lewat Core API", () => {
  const va = { type: "va" as const, method: "bca_va", bank: "bca", label: "Bank BCA", number: "12608956132628", biller_code: "", expires_at: "2026-12-18T02:39:00.000Z" };
  it("VA dibuat langsung, disimpan, dan tampil di status selama menunggu", async () => {
    const d = deps();
    d.midtrans.chargeVa = vi.fn(async () => va);
    const r = await placeOrder(d, body({ payment_method: "bca_va" }));
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ payment: va, total: 175000 });
    expect(d.midtrans.createSnap).not.toHaveBeenCalled();
    const st = await orderStatus(d, String(r.body.order_code));
    expect(st.body).toMatchObject({ payment_status: "pending", payment: va, snap_token: "" });
    expect(d.midtrans.getStatus).toHaveBeenCalled();
  });
  it("Core API gagal: otomatis memakai Snap", async () => {
    const d = deps();
    d.midtrans.chargeVa = vi.fn(async () => { throw new Error("Payment channel is not activated."); });
    const r = await placeOrder(d, body({ payment_method: "bca_va" }));
    expect(r.body).toMatchObject({ token: "snap-tok" });
    expect((await getOrderByCode(db, String(r.body.order_code)))?.log).toContain("memakai Snap");
  });
  it("metode non-VA tetap Snap", async () => {
    const d = deps();
    d.midtrans.chargeVa = vi.fn();
    await placeOrder(d, body({ payment_method: "gopay" }));
    expect(d.midtrans.chargeVa).not.toHaveBeenCalled();
  });
});
