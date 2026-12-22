import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { createSetupLink, ensureCustomer, redeemSetupLink, setupLinkCustomer } from "@/lib/customer/account";
import { sendAccessWebhook } from "@/lib/customer/auto-access";

let db: Db;
const NOW = new Date("2026-12-22T05:00:00Z");
const hook = { url: "https://n8n.test/webhook/reglow-akses-pelanggan", secret: "rahasia-123" };
async function order(code: string, phone = "081234567890") {
  const [o] = await db.query<{ id: number }>(
    `insert into orders (order_code, customer_name, customer_phone, address, district_code, total, items, store_id, payment_status)
     values ($1, 'Rina Ayu', $2, 'Jl. A', '1', 150000, '[]', 'reglow', 'cod') returning id`, [code, phone]);
  return Number(o.id);
}
const deps = (fetchFn: ReturnType<typeof vi.fn>) => ({ db, fetch: fetchFn as unknown as typeof fetch, now: () => NOW, siteUrl: "https://reglowindonesia.com", hook });
beforeEach(async () => { ({ db } = await createTestDb()); });

describe("WhatsApp otomatis setelah closing (lewat n8n)", () => {
  it("pelanggan baru: kirim link buat password + link pesanan ke n8n dengan header rahasia, sekali saja", async () => {
    const f = vi.fn(async () => new Response("{}", { status: 200 }));
    const id = await order("RGI-1");
    expect(await sendAccessWebhook(deps(f), id)).toBe(true);
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(hook.url);
    expect((init.headers as Record<string, string>)["x-reglow-secret"]).toBe("rahasia-123");
    const body = JSON.parse(String(init.body));
    expect(body).toMatchObject({ phone: "6281234567890", customer_name: "Rina", order_code: "RGI-1", login_url: "https://reglowindonesia.com/akun" });
    const token = /\/akun\/atur\?t=(.+)$/.exec(body.setup_url)![1];
    expect(await setupLinkCustomer(db, decodeURIComponent(token), NOW)).not.toBeNull();
    expect(await sendAccessWebhook(deps(f), id)).toBe(false);
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("pelanggan yang sudah punya password: tanpa link buat password", async () => {
    const f = vi.fn(async () => new Response("{}", { status: 200 }));
    const acc = await ensureCustomer(db, "reglow", "081234567890", "Rina", NOW);
    await redeemSetupLink(db, await createSetupLink(db, acc.id, NOW), "rahasiaku1", NOW);
    await sendAccessWebhook(deps(f), await order("RGI-2"));
    expect(JSON.parse(String((f.mock.calls[0] as unknown as [string, RequestInit])[1].body)).setup_url).toBe("");
  });

  it("gagal kirim: dicatat dan bisa dicoba lagi; belum diatur: tidak mengirim apa pun", async () => {
    const bad = vi.fn(async () => new Response("err", { status: 500 }));
    const id = await order("RGI-3");
    expect(await sendAccessWebhook(deps(bad), id)).toBe(false);
    const [o] = await db.query<{ access_sent_at: Date | null }>("select access_sent_at from orders where id = $1", [id]);
    expect(o.access_sent_at).toBeNull();
    const none = vi.fn();
    expect(await sendAccessWebhook({ ...deps(none), hook: { url: "", secret: "" } }, id)).toBe(false);
    expect(none).not.toHaveBeenCalled();
  });
});
