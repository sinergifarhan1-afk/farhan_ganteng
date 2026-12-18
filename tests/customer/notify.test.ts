import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { setupLinkCustomer, redeemSetupLink } from "@/lib/customer/account";
import { notifyOrderAccess, resendAccess } from "@/lib/customer/notify";

let db: Db, orderId: number;
const NOW = new Date("2026-12-18T05:00:00Z");
beforeEach(async () => {
  ({ db } = await createTestDb());
  const [o] = await db.query<{ id: number }>(
    `insert into orders (order_code, customer_name, customer_phone, address, district_code, total, items, store_id)
     values ('RGI-261218-AAAA01', 'Rina', '081234567890', 'Jl. A', '1', 150000, '[]', 'reglow') returning id`);
  orderId = Number(o.id);
});

function hook(status = 200) {
  const calls: { url: string; headers: Record<string, string>; body: Record<string, unknown> }[] = [];
  const fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, headers: init.headers as Record<string, string>, body: JSON.parse(String(init.body)) });
    return new Response("{}", { status });
  }) as unknown as typeof globalThis.fetch;
  return { calls, fetch };
}
const base = { url: "https://n8n.example/webhook/akses", secret: "rahasia", siteUrl: "https://reglowindonesia.com", storeName: "Reglow Indonesia", site: "reglow", now: () => NOW };
const log = async () => (await db.query<{ log: string }>("select log from orders where id = $1", [orderId]))[0].log;

describe("akses akun lewat WhatsApp (n8n)", () => {
  it("pesanan pertama: akun baru, link buat password dikirim ke webhook n8n (tanpa password), link tidak masuk log", async () => {
    const h = hook();
    expect(await notifyOrderAccess({ ...base, db, fetch: h.fetch }, orderId)).toBe("sent");
    expect(h.calls).toHaveLength(1);
    const c = h.calls[0];
    expect(c.url).toBe(base.url);
    expect(c.headers["X-Reglow-Secret"]).toBe("rahasia");
    expect(c.body).toMatchObject({ event: "order_created", new_account: true, phone: "6281234567890", username: "081234567890",
      customer_name: "Rina", order_code: "RGI-261218-AAAA01", login_url: "https://reglowindonesia.com/akun", store_name: "Reglow Indonesia" });
    expect(c.body).not.toHaveProperty("password");
    const url = String(c.body.setup_url);
    expect(url).toMatch(/^https:\/\/reglowindonesia\.com\/akun\/atur\?t=[A-Za-z0-9_-]{40,}$/);
    const token = decodeURIComponent(url.split("t=")[1]);
    expect((await setupLinkCustomer(db, token, NOW))?.phone).toBe("6281234567890");
    expect(await log()).toContain("link buat password");
    expect(await log()).not.toContain(token);
  });

  it("pesanan berikutnya: password belum dibuat → link baru; sudah dibuat → info pesanan saja", async () => {
    await notifyOrderAccess({ ...base, db, fetch: hook().fetch }, orderId);
    let h = hook();
    await notifyOrderAccess({ ...base, db, fetch: h.fetch }, orderId);
    const token = decodeURIComponent(String(h.calls[0].body.setup_url).split("t=")[1]);
    await redeemSetupLink(db, token, "rahasiaku1", NOW);
    h = hook();
    await notifyOrderAccess({ ...base, db, fetch: h.fetch }, orderId);
    expect(h.calls[0].body).toMatchObject({ new_account: false, setup_url: null });
  });

  it("webhook belum diatur: akun tetap dibuat, tidak mengirim; webhook gagal tercatat di log", async () => {
    const h = hook();
    expect(await notifyOrderAccess({ ...base, url: "", db, fetch: h.fetch }, orderId)).toBe("skipped");
    expect(h.calls).toHaveLength(0);
    expect(await notifyOrderAccess({ ...base, db, fetch: hook(500).fetch }, orderId)).toBe("failed");
    expect(await log()).toContain("gagal");
  });

  it("kirim ulang akses dari admin: link baru, event access_reset", async () => {
    await notifyOrderAccess({ ...base, db, fetch: hook().fetch }, orderId);
    const h = hook();
    const r = await resendAccess({ ...base, db, fetch: h.fetch }, orderId);
    expect(r).toMatchObject({ sent: true, phone: "6281234567890", username: "081234567890" });
    expect(h.calls[0].body).toMatchObject({ event: "access_reset", setup_url: r.setup_url });
    const token = decodeURIComponent(r.setup_url.split("t=")[1]);
    expect((await setupLinkCustomer(db, token, NOW))?.phone).toBe("6281234567890");
  });
});
