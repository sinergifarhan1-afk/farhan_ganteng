import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { CHECKOUT_DEFAULTS, type CheckoutSecrets } from "@/lib/checkout/config";
import { lead, type HttpCtx } from "@/lib/checkout/http";
import { leadCounts, leadStats, markLeadsOrdered, queryLeads, saveLead, setLeadContacted, waLink } from "@/lib/checkout/leads";
import type { CheckoutProduct } from "@/lib/checkout/pricing";
import { rememberDistricts } from "@/lib/checkout/shipping";
import { placeOrder, type CheckoutDeps } from "@/lib/checkout/service";

let db: Db;
beforeEach(async () => { ({ db } = await createTestDb()); });

const products: Record<string, CheckoutProduct> = {
  "shp-1": { id: "shp-1", name: "Serum", price: 100000, weight: 200, length: 0, width: 0, height: 0, image: "", compare_price: 0, catalog: true },
};
const client = { ip: "1.1.1.1", ua: "UA" };
const LID = "a1b2c3d4-e5f6-4789-a012-3456789abcde";
const form = (over: Record<string, unknown> = {}) => ({
  lead_id: LID, name: "Sari", phone: "0812-3456-7890", email: "", address: "Jl. Mawar 1", district_label: "Tebet",
  note: "", website: "", items: [{ id: "shp-1", qty: 2 }, { id: "palsu", qty: 1 }], utm_source: "ig", ...over,
});
const all = async () => (await queryLeads(db, {})).rows;

describe("saveLead", () => {
  it("menyimpan formulir; produk & harga dari server; nomor dinormalkan", async () => {
    expect(await saveLead(db, products, form(), client)).toEqual({ saved: true });
    const [l] = await all();
    expect(l).toMatchObject({
      customer_name: "Sari", customer_phone: "081234567890", address: "Jl. Mawar 1", district_label: "Tebet",
      items: [{ id: "shp-1", name: "Serum", price: 100000, qty: 2 }], subtotal: 200000, status: "open", order_code: "", utm: { utm_source: "ig" },
    });
  });

  it("menyimpan ID iklan dan rg_px supaya akun iklan sumbernya bisa ditampilkan", async () => {
    await saveLead(db, products, form({ utm_campaign: "52600000567956", utm_term: "52600000569556", utm_content: "52600001600756", utm_id: "52600000567956", rg_px: "hkm_12" }), client);
    const [l] = await all();
    expect(l.utm).toMatchObject({ utm_id: "52600000567956", rg_px: "hkm_12", utm_content: "52600001600756" });
  });

  it("tanpa nomor WhatsApp valid, ID salah, atau honeypot: tidak disimpan", async () => {
    expect(await saveLead(db, products, form({ phone: "0812" }), client)).toEqual({ saved: false, reason: "phone" });
    expect(await saveLead(db, products, form({ lead_id: "x" }), client)).toEqual({ saved: false, reason: "lead_id" });
    expect(await saveLead(db, products, form({ website: "spam" }), client)).toEqual({ saved: false, reason: "honeypot" });
    expect(await all()).toEqual([]);
  });

  it("isi ulang memperbarui baris yang sama; keranjang kosong tidak menghapus produk sebelumnya", async () => {
    await saveLead(db, products, form(), client);
    await saveLead(db, products, form({ name: "Sari Dewi", items: [] }), client);
    const rows = await all();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ customer_name: "Sari Dewi", subtotal: 200000 });
  });

  it("order masuk: calon pembeli jadi 'Jadi beli', dan tidak kembali ke 'belum beli' saat formulir terkirim lagi", async () => {
    await saveLead(db, products, form(), client);
    expect(await markLeadsOrdered(db, "62812-3456-7890", "RGI-1")).toBe(1);
    await saveLead(db, products, form({ name: "Lain" }), client);
    const [l] = await all();
    expect(l).toMatchObject({ status: "ordered", order_code: "RGI-1", customer_name: "Sari" });
  });

  it("formulir terkirim sesudah order dibuat (beacon terlambat) langsung tercatat 'Jadi beli'", async () => {
    await db.query(`insert into orders (order_code, customer_name, customer_phone, address, district_code) values ('RGI-9','Sari','081234567890','Jl. Mawar 1','1')`);
    await saveLead(db, products, form(), client);
    expect((await all())[0]).toMatchObject({ status: "ordered", order_code: "RGI-9" });
  });

  it("perangkat yang sama belanja lagi setelah order lama (> 48 jam): mulai lagi dari 'belum beli'", async () => {
    await saveLead(db, products, form(), client);
    await markLeadsOrdered(db, "081234567890", "RGI-1");
    await db.query(`update checkout_leads set updated_at = now() - interval '3 days'`);
    await saveLead(db, products, form(), client);
    expect((await all())[0]).toMatchObject({ status: "open", order_code: "" });
  });
});

describe("admin calon pembeli", () => {
  it("tandai dihubungi, filter, cari, ringkasan; 'Jadi beli' tidak bisa diubah manual", async () => {
    await saveLead(db, products, form(), client);
    await saveLead(db, products, form({ lead_id: "b1b2c3d4-e5f6-4789-a012-3456789abcde", name: "Budi", phone: "081111111111" }), client);
    const budi = (await queryLeads(db, { search: "budi" })).rows[0];
    await setLeadContacted(db, budi.id, true);
    expect((await queryLeads(db, { status: "contacted" })).rows.map((r) => r.customer_name)).toEqual(["Budi"]);
    expect((await queryLeads(db, { status: "open" })).rows.map((r) => r.customer_name)).toEqual(["Sari"]);
    await markLeadsOrdered(db, "081234567890", "RGI-1");
    const sari = (await queryLeads(db, { search: "sari" })).rows[0];
    await expect(setLeadContacted(db, sari.id, true)).rejects.toThrow("sudah jadi beli");
    expect(await leadStats(db)).toEqual({ open: 0, contacted: 1, ordered: 1 });
  });

  it("link WhatsApp memakai 62", () => {
    expect(waLink("0812-3456-7890", "Halo")).toBe("https://wa.me/6281234567890?text=Halo");
  });
});

describe("integrasi", () => {
  const secrets: CheckoutSecrets = { midtrans: { serverKey: "", clientKey: "", production: false }, rajaongkirKey: "", lincah: { token: "", partnerId: "", webhookSecret: "" }, siteUrl: "" };
  const deps = (): CheckoutDeps => ({
    db, now: () => new Date(), settings: { ...CHECKOUT_DEFAULTS, shipping_provider: "lincah", cod_enabled: true }, store: { vouchers: [] }, secrets, products,
    shipping: { searchDistricts: async () => [], rates: async () => [{ key: "jne_reg", courier: "jne", courier_name: "JNE", service: "REG", service_name: "REG", cost: 15000, etd: "2-3" }] },
    midtrans: { createSnap: vi.fn(), getStatus: vi.fn() },
  });

  it("order COD menandai calon pembeli dengan nomor sama", async () => {
    await rememberDistricts(db, "lincah", [{ code: "123", label: "Tebet" }]);
    await saveLead(db, products, form(), client);
    const r = await placeOrder(deps(), {
      name: "Sari", phone: "6281234567890", address: "Jl. Mawar No. 1 RT 01", district_code: "123", website: "",
      items: [{ id: "shp-1", qty: 2 }], rate_key: "jne_reg", payment_method: "cod",
    });
    expect(r.status).toBe(200);
    expect((await all())[0]).toMatchObject({ status: "ordered", order_code: r.body.order_code });
  });

  it("POST /api/checkout/lead: 200 + saved, body rusak 400, batas 60 per 10 menit", async () => {
    const ctx: HttpCtx = { db, deps: async () => deps() };
    const post = (b: string) => new Request("https://x/api/checkout/lead", { method: "POST", body: b, headers: { "x-forwarded-for": "9.9.9.9" } });
    const ok = await lead(post(JSON.stringify(form())), ctx);
    expect([ok.status, await ok.json()]).toEqual([200, { success: true, saved: true }]);
    expect((await lead(post("{rusak"), ctx)).status).toBe(400);
    for (let i = 0; i < 58; i++) await lead(post("{rusak"), ctx);
    expect((await lead(post(JSON.stringify(form())), ctx)).status).toBe(429);
  });
});

describe("tabel belum ada (server tanpa migrasi)", () => {
  it("dibuat otomatis, lalu menyimpan seperti biasa", async () => {
    vi.resetModules();
    const fresh = await import("@/lib/checkout/leads");
    await db.query("drop table checkout_leads");
    expect(await fresh.saveLead(db, products, form(), client)).toEqual({ saved: true });
    expect((await fresh.queryLeads(db, {})).rows).toHaveLength(1);
    const [r] = await db.query<{ rls: boolean }>("select relrowsecurity rls from pg_class where relname = 'checkout_leads'");
    expect(r.rls).toBe(true);
  });
});

describe("leads per toko", () => {
  it("queryLeads & leadStats hanya menampilkan toko yang diminta", async () => {
    await saveLead(db, products, form(), client);
    await db.query("insert into checkout_leads (lead_id, customer_name, customer_phone, address, district_label, note, items, subtotal, utm, ip, ua, status, store_id) values ('b1b2c3d4-e5f6-4789-a012-3456789abcde','Rina','081200000000','','','','[]',0,'{}','','','open','mybeautyspace')");
    expect((await queryLeads(db, { store: "reglow" })).rows.map((r) => r.customer_name)).toEqual(["Sari"]);
    expect((await queryLeads(db, { store: "mybeautyspace" })).rows.map((r) => r.customer_name)).toEqual(["Rina"]);
    expect((await queryLeads(db, {})).total).toBe(2);
    expect((await leadStats(db, "mybeautyspace")).open).toBe(1);
  });
});

describe("leadCounts", () => {
  it("jumlah per status sama dengan isi daftar, dan hanya toko yang diminta", async () => {
    await saveLead(db, products, form(), client);
    await saveLead(db, products, form({ lead_id: "b1b2c3d4-e5f6-4789-a012-3456789abcde", phone: "081299998888" }), client);
    const [first] = await all();
    await setLeadContacted(db, first.id, true);
    expect(await leadCounts(db)).toMatchObject({ all: 2, open: 1, contacted: 1 });
    expect(await leadCounts(db, "toko-lain")).toEqual({ all: 0 });
  });
});
