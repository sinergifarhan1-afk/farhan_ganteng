import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { createSetupLink, ensureCustomer, redeemSetupLink, setupLinkCustomer } from "@/lib/customer/account";
import { followupList, followupMessage, markFollowup } from "@/lib/customer/followup";

let db: Db;
const NOW = new Date("2026-12-18T05:00:00Z");
const base = { siteUrl: "https://reglowindonesia.com", storeName: "Reglow Indonesia", site: "reglow", now: () => NOW };
async function order(code: string, phone: string, status = "pending", at = "2026-12-18T04:00:00Z") {
  const [o] = await db.query<{ id: number }>(
    `insert into orders (order_code, customer_name, customer_phone, address, district_code, total, items, store_id, payment_status, created_at)
     values ($1, 'Rina', $2, 'Jl. A', '1', 150000, '[]', 'reglow', $3, $4) returning id`, [code, phone, status, at]);
  return Number(o.id);
}
beforeEach(async () => { ({ db } = await createTestDb()); });

describe("follow up akses akun manual (dashboard)", () => {
  it("pesan untuk pelanggan baru: link buat password, wa.me ke nomor pembeli, ditandai sudah dihubungi", async () => {
    const id = await order("RGI-1", "081234567890");
    const m = await followupMessage({ ...base, db }, id);
    expect(m.wa_url.startsWith("https://wa.me/6281234567890?text=")).toBe(true);
    expect(m.text).toContain("RGI-1");
    expect(m.text).toContain("https://reglowindonesia.com/akun");
    const link = /https:\/\/reglowindonesia\.com\/akun\/atur\?t=([A-Za-z0-9_-]+)/.exec(m.text);
    expect(link).not.toBeNull();
    expect((await setupLinkCustomer(db, decodeURIComponent(link![1]), NOW))?.phone).toBe("6281234567890");
    expect(decodeURIComponent(m.wa_url.split("text=")[1])).toBe(m.text);
    const [o] = await db.query<{ access_sent_at: Date | null; log: string }>("select access_sent_at, log from orders where id = $1", [id]);
    expect(o.access_sent_at).not.toBeNull();
    expect(o.log).toContain("dikirim manual");
    expect(o.log).not.toContain(link![1]);
  });

  it("link yang sudah terkirim tetap bisa dibuka setelah CS kirim ulang atau order kedua masuk; semua mati setelah password dibuat", async () => {
    const tokenOf = (t: string) => decodeURIComponent(/atur\?t=([A-Za-z0-9_-]+)/.exec(t)![1]);
    const a = await order("RGI-1", "081234567890");
    const b = await order("RGI-2", "081234567890");
    const first = tokenOf((await followupMessage({ ...base, db }, a)).text);
    const resent = tokenOf((await followupMessage({ ...base, db }, a)).text);
    const second = tokenOf((await followupMessage({ ...base, db }, b)).text);
    for (const t of [first, resent, second]) expect((await setupLinkCustomer(db, t, NOW))?.phone).toBe("6281234567890");
    await redeemSetupLink(db, first, "rahasiaku1", NOW);
    for (const t of [first, resent, second]) expect(await setupLinkCustomer(db, t, NOW)).toBeNull();
  });

  it("pelanggan yang sudah punya password: tanpa link buat password", async () => {
    const a = await ensureCustomer(db, "reglow", "081234567890", "Rina", NOW);
    await redeemSetupLink(db, await createSetupLink(db, a.id, NOW), "rahasiaku1", NOW);
    const m = await followupMessage({ ...base, db }, await order("RGI-2", "081234567890"));
    expect(m.text).not.toContain("/akun/atur");
    expect(m.text).toContain("https://reglowindonesia.com/akun");
    expect(m.has_password).toBe(true);
  });

  it("daftar: belum dihubungi vs sudah, tanpa order gagal, 30 hari terakhir; bisa ditandai manual", async () => {
    const a = await order("RGI-A", "081111111111");
    const b = await order("RGI-B", "082222222222", "paid");
    await order("RGI-GAGAL", "083333333333", "failed");
    await order("RGI-LAMA", "084444444444", "paid", "2026-10-01T00:00:00Z");
    expect((await followupList(db, { sent: false, now: NOW })).map((o) => o.order_code)).toEqual(["RGI-B", "RGI-A"]);
    await markFollowup(db, a, true, NOW);
    expect((await followupList(db, { sent: false, now: NOW })).map((o) => o.order_code)).toEqual(["RGI-B"]);
    expect((await followupList(db, { sent: true, now: NOW })).map((o) => o.order_code)).toEqual(["RGI-A"]);
    await markFollowup(db, a, false, NOW);
    expect((await followupList(db, { sent: false, now: NOW })).length).toBe(2);
    void b;
  });
});
