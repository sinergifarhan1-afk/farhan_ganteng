import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { payRemindersHttp, sendPayReminders } from "@/lib/checkout/pay-reminder";

let db: Db;
const NOW = new Date("2026-12-23T05:00:00Z"); // 12:00 WIB
const hook = { url: "https://n8n.test/webhook/reglow-pengingat-bayar", secret: "rahasia-123" };
const ago = (min: number) => new Date(NOW.getTime() - min * 60_000).toISOString();
async function order(code: string, status: string, createdMinAgo: number, o: { phone?: string; info?: object } = {}) {
  const [r] = await db.query<{ id: number }>(
    `insert into orders (order_code, customer_name, customer_phone, address, district_code, total, items, store_id, payment_status, payment_type, created_at, payment_info)
     values ($1, 'Rina Ayu', $2, 'Jl. A', '1', 150000, '[]', 'reglow', $3, 'bank_transfer', $4, $5) returning id`,
    [code, o.phone ?? "081234567890", status, ago(createdMinAgo), JSON.stringify(o.info ?? {})]);
  return Number(r.id);
}
const deps = (f: ReturnType<typeof vi.fn>) => ({ db, fetch: f as unknown as typeof fetch, now: () => NOW, siteUrl: "https://reglowindonesia.com", hook, afterMinutes: 60, expiryMinutes: 1440 });
const ok = () => vi.fn(async () => new Response('{"ok":true}', { status: 200 }));
const bodies = (f: ReturnType<typeof vi.fn>) => f.mock.calls.map((c) => JSON.parse(String((c as unknown as [string, RequestInit])[1].body)));

beforeEach(async () => { ({ db } = await createTestDb()); });

describe("pengingat bayar transfer (lewat n8n)", () => {
  it("kirim sekali ke order transfer yang belum dibayar >= 1 jam, dengan link halaman pembayaran", async () => {
    await order("RGI-A", "pending", 90);
    const f = ok();
    expect(await sendPayReminders(deps(f))).toEqual({ sent: 1, failed: 0 });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(hook.url);
    expect((init.headers as Record<string, string>)["x-reglow-secret"]).toBe("rahasia-123");
    expect(bodies(f)[0]).toEqual({
      type: "pay_reminder", phone: "6281234567890", customer_name: "Rina", order_code: "RGI-A",
      total: "Rp150.000", pay_url: "https://reglowindonesia.com/terima-kasih?order=RGI-A",
    });
    expect(await sendPayReminders(deps(f))).toEqual({ sent: 0, failed: 0 });
    const [l] = await db.query<{ log: string }>("select log from orders where order_code = 'RGI-A'");
    expect(l.log).toContain("Pengingat bayar WhatsApp terkirim");
  });

  it("lewati: belum 1 jam, sudah lunas/COD/gagal, sudah kedaluwarsa, VA sudah lewat batas, atau pembeli sudah order lain yang closing", async () => {
    await order("RGI-BARU", "pending", 30);
    await order("RGI-LUNAS", "paid", 90);
    await order("RGI-COD", "cod", 90, { phone: "081111111111" });
    await order("RGI-GAGAL", "failed", 90, { phone: "082222222222" });
    await order("RGI-LAMA", "pending", 1500, { phone: "083333333333" });
    await order("RGI-VA", "pending", 120, { phone: "084444444444", info: { type: "va", expires_at: ago(5) } });
    await order("RGI-PINDAH", "pending", 120, { phone: "085555555555" });
    await order("RGI-PINDAH-COD", "cod", 100, { phone: "085555555555" });
    const f = ok();
    expect(await sendPayReminders(deps(f))).toEqual({ sent: 0, failed: 0 });
    expect(f).not.toHaveBeenCalled();
  });

  it("gagal kirim (n8n bukan 2xx): dicatat dan dicoba lagi pada putaran berikutnya", async () => {
    await order("RGI-X", "pending", 90);
    const bad = vi.fn(async () => new Response("err", { status: 502 }));
    expect(await sendPayReminders(deps(bad))).toEqual({ sent: 0, failed: 1 });
    const [l] = await db.query<{ log: string }>("select log from orders where order_code = 'RGI-X'");
    expect(l.log).toContain("Pengingat bayar WhatsApp GAGAL");
    const f = ok();
    expect(await sendPayReminders(deps(f))).toEqual({ sent: 1, failed: 0 });
  });

  it("belum diatur: tidak mengirim apa pun", async () => {
    await order("RGI-Y", "pending", 90);
    const f = ok();
    expect(await sendPayReminders({ ...deps(f), hook: { url: "", secret: "" } })).toEqual({ sent: 0, failed: 0 });
    expect(f).not.toHaveBeenCalled();
  });
});

describe("POST /api/checkout/pay-reminders", () => {
  const req = (secret?: string) => new Request("https://reglowindonesia.com/api/checkout/pay-reminders", { method: "POST", headers: secret ? { "x-reglow-secret": secret } : {} });
  it("tolak tanpa rahasia / rahasia salah; jalankan dengan rahasia benar", async () => {
    await order("RGI-H", "pending", 90);
    const f = ok();
    const d = deps(f);
    expect((await payRemindersHttp(req(), d)).status).toBe(401);
    expect((await payRemindersHttp(req("salah"), d)).status).toBe(401);
    expect(f).not.toHaveBeenCalled();
    const r = await payRemindersHttp(req("rahasia-123"), d);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true, sent: 1, failed: 0 });
  });
  it("belum diatur di admin: 503", async () => {
    expect((await payRemindersHttp(req("x"), { ...deps(ok()), hook: { url: "", secret: "" } })).status).toBe(503);
  });
});
