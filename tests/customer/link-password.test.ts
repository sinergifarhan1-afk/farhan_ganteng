import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { changePassword, createSetupLink, ensureCustomer, login, redeemSetupLink, setupLinkCustomer } from "@/lib/customer/account";
import { sendAccessWebhook } from "@/lib/customer/auto-access";
import { followupMessage } from "@/lib/customer/followup";
import { STORE_LIST } from "@/lib/store/site";

let db: Db;
const NOW = new Date("2026-12-18T05:00:00Z");
const PHONE = "081234567890";
const BYDOKSHIN = "ceritacantikku";
const OTHERS = ["reglow", "mybeautyspace"];
const later = (hours: number) => new Date(NOW.getTime() + hours * 3600000);
const customer = async (store: string) => (await ensureCustomer(db, store, PHONE, "Rina", NOW)).id;
const alive = async (t: string, at = NOW) => !!(await setupLinkCustomer(db, t, at));
beforeEach(async () => { ({ db } = await createTestDb()); });
afterEach(() => { vi.unstubAllEnvs(); });

test("hanya bydokshin.com yang mempertahankan link lama", () => {
  expect(STORE_LIST.filter((s) => s.keepSetupLinks).map((s) => s.id)).toEqual([BYDOKSHIN]);
});

// STORE_ID sengaja diisi toko lain: yang menentukan adalah toko pemilik akun.
test.each(OTHERS)("%s: link baru mematikan semua link lama, apa pun STORE_ID-nya", async (store) => {
  vi.stubEnv("STORE_ID", BYDOKSHIN);
  const id = await customer(store);
  const old = await createSetupLink(db, id, NOW);
  const t = await createSetupLink(db, id, NOW);
  expect([await alive(old), await alive(t)]).toEqual([false, true]);
  expect(await db.query("select id from customer_links")).toHaveLength(1);
});

test("bydokshin.com: link lama tetap berlaku 72 jam dari pembuatannya, apa pun STORE_ID-nya", async () => {
  vi.stubEnv("STORE_ID", "reglow");
  const id = await customer(BYDOKSHIN);
  const old = await createSetupLink(db, id, NOW);
  const t = await createSetupLink(db, id, later(24));
  expect([await alive(old, later(71)), await alive(t, later(71))]).toEqual([true, true]);
  expect([await alive(old, later(73)), await alive(t, later(73))]).toEqual([false, true]);
  await createSetupLink(db, id, later(73)); // yang kedaluwarsa dibersihkan
  expect(await db.query("select id from customer_links")).toHaveLength(2);
});

test("bydokshin.com: link baru tidak menyentuh akun lain dan token hanya disimpan sebagai hash", async () => {
  const a = await customer(BYDOKSHIN), b = await customer("reglow");
  const tb = await createSetupLink(db, b, NOW);
  const ta = await createSetupLink(db, a, NOW);
  await createSetupLink(db, a, NOW);
  expect([await alive(ta), await alive(tb)]).toEqual([true, true]);
  const rows = await db.query<{ token_hash: string }>("select token_hash from customer_links");
  for (const r of rows) { expect(r.token_hash).toMatch(/^[0-9a-f]{64}$/); expect([ta, tb]).not.toContain(r.token_hash); }
});

test("bydokshin.com: semua link mati setelah password dibuat, termasuk yang dibuat bersamaan", async () => {
  const id = await customer(BYDOKSHIN);
  const old = await createSetupLink(db, id, NOW), t = await createSetupLink(db, id, NOW);
  await redeemSetupLink(db, old, "rahasiaku1", NOW);
  expect(await db.query("select id from customer_links")).toHaveLength(0);
  const late = await createSetupLink(db, id, NOW);
  for (const x of [old, t, late]) {
    expect(await alive(x)).toBe(false);
    await expect(redeemSetupLink(db, x, "rahasiaku2", NOW)).rejects.toThrow("Link sudah tidak berlaku");
  }
  expect(await login(db, BYDOKSHIN, PHONE, "rahasiaku1", NOW)).not.toBeNull();
});

test("bydokshin.com: dua link dipakai bersamaan, hanya satu yang berhasil", async () => {
  const id = await customer(BYDOKSHIN);
  const a = await createSetupLink(db, id, NOW), b = await createSetupLink(db, id, NOW);
  const r = await Promise.allSettled([redeemSetupLink(db, a, "rahasiaku1", NOW), redeemSetupLink(db, b, "rahasiaku2", NOW)]);
  expect(r.map((x) => x.status).sort()).toEqual(["fulfilled", "rejected"]);
  const works = [await login(db, BYDOKSHIN, PHONE, "rahasiaku1", NOW), await login(db, BYDOKSHIN, PHONE, "rahasiaku2", NOW)].map(Boolean);
  expect(works).toEqual(r.map((x) => x.status === "fulfilled"));
});

test("bydokshin.com: link yang tersisa mati setelah password diganti dari halaman akun", async () => {
  const id = await customer(BYDOKSHIN);
  await redeemSetupLink(db, await createSetupLink(db, id, NOW), "rahasiaku1", NOW);
  await db.query("update customers set must_change = true where id = $1", [id]);
  const t = await createSetupLink(db, id, NOW);
  expect(await alive(t)).toBe(true);
  await changePassword(db, id, "rahasiaku1", "passwordbaru");
  expect(await alive(t)).toBe(false);
});

test.each([[BYDOKSHIN, true], ["reglow", false]])("%s: WhatsApp otomatis lalu kirim ulang CS, link pertama berlaku = %s", async (store, expected) => {
  const [o] = await db.query<{ id: number }>(
    `insert into orders (order_code, customer_name, customer_phone, address, district_code, total, items, store_id, payment_status, created_at)
     values ('X-1', 'Rina', $1, 'Jl. A', '1', 150000, '[]', $2, 'cod', $3) returning id`, [PHONE, store, NOW.toISOString()]);
  const token = (s: string) => /atur\?t=([A-Za-z0-9_-]+)/.exec(s)![1];
  let sent = "";
  const fetch = (async (_u: string, init: RequestInit) => { sent = JSON.parse(String(init.body)).setup_url; return new Response("{}"); }) as unknown as typeof globalThis.fetch;
  expect(await sendAccessWebhook({ db, fetch, now: () => NOW, siteUrl: "https://toko.test", hook: { url: "https://n8n.test", secret: "x" } }, Number(o.id))).toBe(true);
  const m = await followupMessage({ db, siteUrl: "https://toko.test", storeName: "Toko", site: store, now: () => NOW }, Number(o.id));
  expect(await alive(token(sent))).toBe(expected);
  expect(await alive(token(m.text))).toBe(true);
});
