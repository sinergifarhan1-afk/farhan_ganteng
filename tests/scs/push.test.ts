import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { getOrder } from "@/lib/checkout/orders";
import { saveAdNames } from "@/lib/checkout/ad-names";
import { STORES } from "@/lib/store/site";
import { SCS_URL, scsActive, scsRow, scsSyncHttp, sendToScs, sweepScs, type ScsDeps } from "@/lib/scs/push";

let db: Db;
let now: Date;
const T0 = "2026-12-25T05:00:00Z"; // 12:00 WIB
const later = (min: number) => { now = new Date(now.getTime() + min * 60_000); };

async function order(code: string, o: Record<string, unknown> = {}) {
  const v = {
    order_code: code, customer_name: "Rina Contoh", customer_phone: "081200000000", address: "Jl. Melati No. 8\nRT 03", district_code: "1",
    district_label: "Sukamaju, Cilodong, Depok, Jawa Barat, 16415", note: "titip satpam", store_id: "reglow",
    items: JSON.stringify([{ id: "shp-1", name: "Day Cream", price: 100000, qty: 2, weight: 200, sku: "RG-IW-20 RG-PG-20" }]),
    subtotal: 200000, shipping_cost: 18000, voucher_product: 25000, voucher_shipping: 10000, service_fee: 7320, other_fee: 4000, total: 194320,
    payment_status: "cod", payment_type: "cod", utm: "{}", created_at: T0, paid_at: null, ...o,
  };
  const keys = Object.keys(v);
  const [r] = await db.query<{ id: number }>(`insert into orders (${keys.join(",")}) values (${keys.map((_, i) => `$${i + 1}`).join(",")}) returning id`, Object.values(v));
  return Number(r.id);
}
const reply = (status: number, body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status }));
const accepted = (duplicate = false) => reply(duplicate ? 200 : 201, { ok: true, data: { order_no: "X", status: "menunggu", duplicate } });
const deps = (f: ReturnType<typeof vi.fn>, over: Partial<ScsDeps> = {}): ScsDeps => ({ db, now: () => now, fetch: f as unknown as typeof fetch, apiKey: "kunci-rahasia", since: "2026-12-25", ...over });
const sentBody = (f: ReturnType<typeof vi.fn>, i = 0) => JSON.parse(String((f.mock.calls[i] as unknown as [string, RequestInit])[1].body));

beforeEach(async () => { ({ db } = await createTestDb()); now = new Date(T0); });

describe("kirim order ke SCS", () => {
  it("COD: bentuk kiriman sesuai panduan SCS dan total cocok dengan rumusnya", async () => {
    await saveAdNames(db, { "120000000000000000": "121226 - Website Reglow" }, now);
    const id = await order("RGI-A", { utm: JSON.stringify({ utm_source: "ig", utm_medium: "paid", utm_campaign: "120000000000000000", utm_id: "120000000000000000", page: "https://x" }) });
    const f = accepted();
    expect(await sendToScs(deps(f), id)).toBe("sent");
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(SCS_URL);
    expect(init.headers).toMatchObject({ "x-api-key": "kunci-rahasia", "content-type": "application/json" });
    const b = sentBody(f);
    expect(b).toEqual({
      order_no: "RGI-A", domain: "reglowindonesia.com", ordered_at: "2026-12-25T12:00:00+07:00",
      customer: { name: "Rina Contoh", phone: "081200000000", address: "Jl. Melati No. 8 RT 03", kelurahan: "Sukamaju", kecamatan: "Cilodong", city: "Kota Depok", province: "Jawa Barat", postal_code: "16415" },
      items: [{ sku: "RG-IW-20", name: "Day Cream (bundling)", qty: 2, price: 50000 }, { sku: "RG-PG-20", name: "Day Cream (bundling)", qty: 2, price: 50000 }],
      discount: 25000, shipping_fee: 8000, other_fee: 11320, total: 194320, payment_type: "cod", note: "titip satpam",
      attribution: { utm_source: "ig", utm_medium: "paid", utm_campaign: "121226 - Website Reglow", campaign_id: "120000000000000000" },
    });
    expect(b.items.reduce((s: number, i: { qty: number; price: number }) => s + i.qty * i.price, 0) - b.discount + b.shipping_fee + b.other_fee).toBe(b.total);
    expect(await scsRow(db, id)).toMatchObject({ state: "sent", scs_status: "menunggu", tries: 1 });
    expect((await getOrder(db, id))!.log).toContain("SCS: order masuk (status menunggu).");
    expect(await sendToScs(deps(f), id)).toBeNull(); // sekali saja
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("bundling Amura dipecah ke SKU master SCS memakai harga satuan toko; total tetap cocok", async () => {
    for (const [sku, price] of [["AMDSP", 100000], ["AMBRT", 120000]] as const) {
      await db.query("insert into products (store_id, shopee_id, slug, name, price, sku, status, brand) values ('ceritacantikku', $1, $1, $1, $2, $1, 'publish', 'amura')", [sku, price]);
    }
    const id = await order("CCK-A", {
      store_id: "ceritacantikku", items: JSON.stringify([{ id: "shp-2", name: "Duo Flek", price: 200001, qty: 1, weight: 100, sku: "AMDSP AMBRT" }]),
      subtotal: 200001, voucher_product: 0, shipping_cost: 10000, voucher_shipping: 0, service_fee: 0, other_fee: 0, total: 210001,
    });
    const f = accepted();
    expect(await sendToScs(deps(f, { site: STORES.ceritacantikku }), id)).toBe("sent");
    const b = sentBody(f);
    expect(b.domain).toBe("bydokshin.com");
    expect(b.items.map((i: { sku: string }) => i.sku)).toEqual(["AM-DSP-10", "AM-BRT-20"]);
    expect(b.items[0].price).toBeLessThan(b.items[1].price);
    const sum = b.items.reduce((s: number, i: { qty: number; price: number }) => s + i.qty * i.price, 0);
    expect(sum - b.discount + b.shipping_fee + b.other_fee).toBe(b.total);
  });

  it("transfer: hanya sesudah lunas, tanpa bukti transfer; tukar poin masuk potongan", async () => {
    const id = await order("RGI-B", { payment_status: "pending", payment_type: "", voucher_product: 0, points_used: 200000, voucher_shipping: 0, service_fee: 0, other_fee: 0, total: 18000 });
    const f = accepted();
    expect(await sendToScs(deps(f), id)).toBeNull();
    expect(f).not.toHaveBeenCalled();
    await db.query("update orders set payment_status = 'paid', payment_type = 'bank_transfer', paid_at = $2 where id = $1", [id, T0]);
    expect(await sendToScs(deps(f), id)).toBe("sent");
    expect(sentBody(f)).toMatchObject({ payment_type: "transfer", discount: 200000, shipping_fee: 18000, other_fee: 0, total: 18000 });
    expect(sentBody(f)).not.toHaveProperty("payment_proof_url");
    expect(sentBody(f)).not.toHaveProperty("attribution");
  });

  it("mati: tanpa tanggal, tanpa kunci, atau tanggal belum tiba tidak mengirim dan tidak membuat apa pun", async () => {
    const id = await order("RGI-C");
    const f = accepted();
    for (const o of [{ since: "" }, { apiKey: "" }, { since: "2026-12-26" }]) {
      expect(scsActive(deps(f, o))).toBe(false);
      expect(await sendToScs(deps(f, o), id)).toBeNull();
      expect(await sweepScs(deps(f, o))).toEqual({ sent: 0, failed: 0 });
    }
    expect(f).not.toHaveBeenCalled();
    expect(await scsRow(db, id)).toBeNull();
  });

  it("order sebelum tanggal mulai dan order toko lain dilewati; tombol manual tetap bisa untuk toko sendiri", async () => {
    const old = await order("RGI-OLD", { created_at: "2026-12-24T16:59:00Z" }); // 23:59 WIB sehari sebelumnya
    const paidLater = await order("RGI-MALAM", { created_at: "2026-12-24T16:00:00Z", payment_status: "paid", paid_at: "2026-12-24T18:00:00Z" });
    const other = await order("CCK-1", { store_id: "ceritacantikku" });
    const f = accepted();
    expect(await sweepScs(deps(f))).toEqual({ sent: 1, failed: 0 });
    expect(sentBody(f).order_no).toBe("RGI-MALAM");
    expect(await scsRow(db, paidLater)).toMatchObject({ state: "sent" });
    expect(await sendToScs(deps(f, { since: "" }), other, true)).toBeNull();
    expect(await sendToScs(deps(f, { since: "" }), old, true)).toBe("sent");
  });

  it("gangguan: diulang 1, 5, 30, 60 menit dengan order_no sama, menyerah setelah 24 jam", async () => {
    const id = await order("RGI-D");
    const down = vi.fn(async () => { throw new Error("network"); });
    expect(await sendToScs(deps(down), id)).toBe("retry");
    expect(await sweepScs(deps(down))).toEqual({ sent: 0, failed: 0 }); // belum waktunya
    for (const [i, m] of [1, 5, 30, 60, 60].entries()) {
      later(m - 0.5); await sweepScs(deps(down)); expect(down).toHaveBeenCalledTimes(i + 1);
      later(0.5); await sweepScs(deps(down)); expect(down).toHaveBeenCalledTimes(i + 2);
    }
    expect((await getOrder(db, id))!.log.match(/SCS GAGAL/g)).toHaveLength(1);
    later(24 * 60);
    const busy = reply(500, { ok: false, error: { code: "server_error", message: "x" } });
    await sweepScs(deps(busy));
    expect(await scsRow(db, id)).toMatchObject({ state: "failed", error: "HTTP 500 · server_error · x" });
    later(120);
    expect(await sweepScs(deps(accepted()))).toEqual({ sent: 0, failed: 0 });
    expect(await sendToScs(deps(accepted(true)), id, true)).toBe("sent");
    expect((await getOrder(db, id))!.log).toContain("SCS: order sudah ada");
  });

  it("ditolak 400/401/403/409: tidak diulang otomatis, alasan tersimpan, bisa manual", async () => {
    for (const status of [400, 401, 403, 409]) {
      const id = await order(`RGI-${status}`);
      const f = reply(status, { ok: false, error: { code: "kode", message: "alasan" } });
      expect(await sendToScs(deps(f), id)).toBe("rejected");
      later(180);
      await sweepScs(deps(f));
      expect(f).toHaveBeenCalledTimes(1);
      expect(await scsRow(db, id)).toMatchObject({ state: "rejected", error: `HTTP ${status} · kode · alasan` });
      expect(await sendToScs(deps(accepted()), id, true)).toBe("sent");
    }
  });

  it("429/503 dan jawaban 200 yang bukan JSON SCS dianggap gangguan sementara", async () => {
    expect(await sendToScs(deps(reply(429, {})), await order("RGI-429"))).toBe("retry");
    expect(await sendToScs(deps(reply(503, {})), await order("RGI-503"))).toBe("retry");
    expect(await sendToScs(deps(vi.fn(async () => new Response("<html>", { status: 200 }))), await order("RGI-HTML"))).toBe("retry");
  });

  it("alamat tidak terbaca: tidak dikirim, ditandai perlu dicek", async () => {
    const id = await order("RGI-E", { district_label: "Tebet" });
    const f = accepted();
    expect(await sendToScs(deps(f), id)).toBe("rejected");
    expect(f).not.toHaveBeenCalled();
  });

  it("dua proses bersamaan hanya mengirim sekali; klaim macet dilepas setelah 2 menit", async () => {
    const id = await order("RGI-F");
    const f = accepted();
    const r = await Promise.all([sendToScs(deps(f), id), sendToScs(deps(f), id)]);
    expect(r.filter((x) => x === "sent")).toHaveLength(1);
    expect(f).toHaveBeenCalledTimes(1);
    await db.query("update scs_orders set state = 'sending', claimed_at = $2 where order_id = $1", [id, now.toISOString()]);
    later(1); expect(await sweepScs(deps(f))).toEqual({ sent: 0, failed: 0 });
    later(2); expect(await sweepScs(deps(f))).toEqual({ sent: 1, failed: 0 });
  });

  it("tabel dibuat otomatis bila migrasi belum dijalankan, tertutup untuk publik", async () => {
    await db.query("drop table scs_orders");
    const id = await order("RGI-G");
    expect(await scsRow(db, id)).toBeNull();
    expect(await sendToScs(deps(accepted()), id)).toBe("sent");
    const [t] = await db.query<{ rls: boolean; anon: boolean }>("select relrowsecurity rls, has_table_privilege('anon', 'scs_orders', 'select') anon from pg_class where relname = 'scs_orders'");
    expect(t).toEqual({ rls: true, anon: false });
  });
});

describe("POST /api/checkout/scs-sync", () => {
  const req = (s?: string) => new Request("https://reglowindonesia.com/api/checkout/scs-sync", { method: "POST", headers: s ? { "x-reglow-secret": s } : {} });
  it("butuh rahasia yang benar", async () => {
    await order("RGI-H");
    const d = deps(accepted());
    expect((await scsSyncHttp(req("x"), d, "")).status).toBe(503);
    expect((await scsSyncHttp(req(), d, "r")).status).toBe(401);
    expect((await scsSyncHttp(req("salah"), d, "r")).status).toBe(401);
    expect(await (await scsSyncHttp(req("r"), d, "r")).json()).toEqual({ ok: true, active: true, sent: 1, failed: 0 });
  });
});
