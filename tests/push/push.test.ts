import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { readFileSync } from "node:fs";
import { randomBytes, createECDH } from "node:crypto";
import { createTestDb } from "../db/harness";
import type { Db } from "@/lib/db/sql";
import { popupEvent, pushSubscribe } from "@/lib/push/http";
import { isSafeLink } from "@/lib/push/link";
import { activePopups, deletePopup, listPopups, popupsOn, publicPopups, savePopup, setPopupsOn, togglePopup, type PopupInput } from "@/lib/push/popup";
import { buildPayload, createMessage, listMessages, sendBatch, type MessageInput } from "@/lib/push/send";
import { isPushEndpoint, parseSubscription, saveSubscription, subscriberStats } from "@/lib/push/subscriptions";
import { vapidKeys } from "@/lib/push/vapid";
import { SECRET_KEYS, storedSecrets } from "@/lib/checkout/secrets";

const A = "ceritacantikku", B = "reglow";
const media = (p: string) => `https://cdn.example/${p}`;
let db: Db;
let pg: Awaited<ReturnType<typeof createTestDb>>["pg"];

const columns = async () => (await db.query<{ c: string }>(
  `select table_name || '.' || column_name || ' ' || data_type || ' ' || is_nullable || ' ' || coalesce(column_default, '') c from information_schema.columns
   where table_name in ('store_popups', 'popup_stats', 'push_subscriptions', 'push_messages', 'store_popup_settings') order by 1`,
)).map((r) => r.c);

beforeAll(async () => { ({ db, pg } = await createTestDb()); });
beforeEach(async () => { if (created) await pg.exec("delete from push_subscriptions; delete from push_messages; delete from store_popups; delete from store_popup_settings; delete from rate_hits;"); });
let created = false;

function subscription(host = "fcm.googleapis.com") {
  const ec = createECDH("prime256v1");
  ec.generateKeys();
  return { endpoint: `https://${host}/fcm/send/${randomBytes(12).toString("hex")}`, keys: { p256dh: ec.getPublicKey().toString("base64url"), auth: randomBytes(16).toString("base64url") } };
}
const add = async (store: string, n: number) => {
  const out = [];
  for (let i = 0; i < n; i++) { const t = parseSubscription(subscription())!; await saveSubscription(db, store, t); out.push(t.endpoint); }
  return out;
};
const BASE: PopupInput = {
  name: "Uji", enabled: true, priority: 0, title: "Halo", body: "", image: null, button_label: "", button_link: "", ask_push: false, starts_at: null, ends_at: null,
  trigger_type: "product_idle", trigger_value: 30, event_name: "", event_count: 1, event_not: "", event_product: "", pages: ["product"], device: "all", visitor: "all", cart: "all", frequency: "session", freq_days: 1, stop_on_click: true,
};
const MSG: MessageInput = { title: "Promo", body: "Diskon hari ini", url: "#/produk", image: "popup/a.png" };

test("tabel dibuat sendiri bila migrasi belum dijalankan, sama persis dengan migrasi, dan tertutup untuk anon", async () => {
  const migrated = await columns();
  await pg.exec("drop table popup_stats; drop table store_popups; drop table push_subscriptions; drop table push_messages; drop table store_popup_settings;");
  expect(await popupsOn(db, A)).toBe(true);
  expect(await listPopups(db, A)).toEqual([]);
  expect(await activePopups(db, A, media)).toEqual([]);
  expect(await columns()).toEqual(migrated);
  created = true;
  await pg.exec("set role anon");
  try { await expect(pg.query("select * from push_subscriptions")).rejects.toThrow(/permission denied/); } finally { await pg.exec("reset role"); }
});

test("tabel dari migrasi pertama dilengkapi otomatis, isinya tetap ada, hasilnya sama dengan migrasi kedua", async () => {
  const con = async () => (await db.query<{ d: string }>("select pg_get_constraintdef(oid) d from pg_constraint where conname = 'store_popups_trigger_type_check'"))[0].d;
  const [cols, check] = [await columns(), await con()];
  await pg.exec("drop table store_popup_settings, popup_stats, store_popups, push_subscriptions, push_messages");
  await pg.exec(readFileSync("supabase/migrations/20261225000001_popup_notifikasi.sql", "utf8"));
  expect(await columns()).not.toEqual(cols);
  const [{ id }] = await db.query<{ id: number }>("insert into store_popups (store_id, name, enabled, trigger_type, trigger_value) values ($1, 'Lama', true, 'product_idle', 30) returning id::int id", [A]);
  vi.resetModules();
  const fresh = await import("@/lib/push/popup");
  expect(await fresh.listPopups(db, A)).toMatchObject([{ id, enabled: true, event_name: "", event_count: 1 }]);
  expect(await columns()).toEqual(cols);
  expect(await con()).toBe(check);
  expect(check).toContain("event");
});

test("mati satu, mati semua, dan aktif lagi mengembalikan status semula; toko lain tidak ikut", async () => {
  const names = async (s = A) => (await activePopups(db, s, media)).map((p) => p.title).sort();
  const status = async () => (await listPopups(db, A)).map((p) => [p.name, p.enabled]).sort();
  const one = await savePopup(db, A, null, { ...BASE, name: "satu", title: "satu" });
  await savePopup(db, A, null, { ...BASE, name: "dua", title: "dua" });
  await savePopup(db, B, null, { ...BASE, title: "lain" });
  await togglePopup(db, A, one, false);
  expect(await names()).toEqual(["dua"]);
  const before = await status();
  await setPopupsOn(db, A, false);
  expect(await popupsOn(db, A)).toBe(false);
  expect(await names()).toEqual([]);
  expect(await names(B)).toEqual(["lain"]);
  expect(await status()).toEqual(before);
  await setPopupsOn(db, A, true);
  expect(await names()).toEqual(["dua"]);
  expect(await status()).toEqual(before);
});

test("pemicu event: disimpan, dikirim ke toko, dan ditolak bila salah", async () => {
  const E: PopupInput = { ...BASE, trigger_type: "event", event_name: "ViewContent", event_not: "AddToCart" };
  await db.query("insert into products (store_id, slug, name) values ($1, 'serum-uji', 'Serum Uji')", [A]);
  const id = await savePopup(db, A, null, { ...E, event_product: "serum-uji" });
  expect(publicPopups(await activePopups(db, A, media), Date.now())[0]).toMatchObject({ trigger: "event", event: { event: "ViewContent", count: 1, not: "AddToCart", wait: 30, product: "serum-uji" } });
  await expect(savePopup(db, B, null, { ...E, event_product: "serum-uji" })).rejects.toThrow(/tidak ada di toko/);
  for (const [x, m] of [[{ event_name: "Purchase" }, /event yang memulai/], [{ event_not: "ViewContent" }, /berbeda/], [{ event_count: 21 }, /1 sampai 20/], [{ trigger_value: 3601 }, /3600/], [{ event_not: "PopupShown" }, /tidak dikenal/]] as const) await expect(savePopup(db, A, null, { ...E, ...x })).rejects.toThrow(m);
  await savePopup(db, A, id, { ...E, trigger_type: "delay" });
  expect((await listPopups(db, A))[0]).toMatchObject({ event_name: "", event_not: "", event_count: 1 });
  expect((await activePopups(db, A, media))[0].event).toBeNull();
});

test("banyak pop-up per toko, terpisah antar toko, urut prioritas, dan mengikuti jadwal", async () => {
  const id = await savePopup(db, A, null, { ...BASE, image: "popup/x.png", starts_at: "2026-12-26T10:00", ends_at: "2026-12-27T10:00" });
  const top = await savePopup(db, A, null, { ...BASE, name: "Utama", priority: 5, pages: [] });
  await savePopup(db, A, null, { ...BASE, name: "Mati", enabled: false });
  expect(await activePopups(db, B, media)).toEqual([]);
  const list = await activePopups(db, A, media);
  expect(list.map((p) => p.id)).toEqual([top, id]);
  expect(list[1]).toMatchObject({ image: "https://cdn.example/popup/x.png", trigger: "product_idle", trigger_value: 30, pages: ["product"] });
  const at = (t: string) => publicPopups(list, Date.parse(t)).map((p) => p.id);
  expect(at("2026-12-26T09:59:00+07:00")).toEqual([top]);
  expect(at("2026-12-26T10:00:00+07:00")).toEqual([top, id]);
  expect(at("2026-12-27T10:00:00+07:00")).toEqual([top]);
  expect(publicPopups(list, Date.parse("2026-12-26T10:00:00+07:00"))[1]).not.toHaveProperty("ends");
  expect((await listPopups(db, A)).find((p) => p.id === id)).toMatchObject({ starts_at: "2026-12-26T10:00", shown: 0 });

  await expect(savePopup(db, B, id, BASE)).rejects.toThrow(/tidak ditemukan/);
  await expect(togglePopup(db, B, id, false)).rejects.toThrow(/tidak ditemukan/);
  await deletePopup(db, B, id);
  await togglePopup(db, A, top, false);
  expect((await activePopups(db, A, media)).map((p) => p.id)).toEqual([id]);
  await deletePopup(db, A, id);
  expect((await listPopups(db, A)).length).toBe(2);
});

test("versi berubah hanya bila isinya berubah", async () => {
  const id = await savePopup(db, A, null, BASE);
  const v = async () => (await activePopups(db, A, media))[0].version;
  const first = await v();
  await savePopup(db, A, id, { ...BASE, trigger_value: 45, priority: 3 });
  expect(await v()).toBe(first);
  await savePopup(db, A, id, { ...BASE, title: "Baru" });
  expect(await v()).not.toBe(first);
});

test("pop-up menolak isian yang salah dan aturan yang mustahil", async () => {
  const no = (x: Partial<Record<keyof PopupInput, unknown>>, m?: RegExp) => expect(savePopup(db, A, null, { ...BASE, ...x } as PopupInput)).rejects.toThrow(m);
  await no({ title: " " }, /judul/);
  await no({ name: "" }, /nama/);
  await no({ button_label: "Beli" }, /tulisan dan tautan/);
  await no({ button_label: "Beli", button_link: "javascript:alert(1)" }, /https/);
  await no({ starts_at: "2026-12-27T10:00", ends_at: "2026-12-26T10:00" }, /setelah/);
  await no({ image: "https://lain.example/x.png" });
  await no({ trigger_type: "alert(1)" }, /Pemicu/);
  await no({ trigger_value: 4 }, /5 sampai 600/);
  await no({ trigger_value: NaN });
  await no({ trigger_value: 30.5 });
  await no({ pages: ["checkout"] });
  await no({ priority: 101 });
  await no({ frequency: "days", freq_days: 0 });
  await no({ pages: ["home"] }, /Detail produk/);
  await no({ trigger_type: "exit", pages: [], device: "phone" }, /desktop/);
  await no({ trigger_type: "cart", pages: [], cart: "empty" }, /keranjang/);
  expect(await listPopups(db, A)).toEqual([]);
});

test("hitungan tampil, klik, tutup: hanya angka, hanya pop-up toko ini, hanya dari situs sendiri", async () => {
  const id = await savePopup(db, A, null, BASE);
  const hit = (body: unknown, headers: Record<string, string> = {}, site = A) =>
    popupEvent(new Request("https://bydokshin.com/api/push/popup", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers: { origin: "https://bydokshin.com", host: "bydokshin.com", ...headers } }), { db, site });
  for (const e of ["shown", "shown", "click", "close"]) expect((await hit({ id, e })).status).toBe(200);
  await hit({ id, e: "shown" }, {}, B);
  expect((await hit({ id: 999999, e: "shown" })).status).toBe(200);
  for (const bad of ["x", "null", { id, e: "constructor" }, { id: "1", e: "shown" }, { id: -1, e: "shown" }, { id, e: "shown", x: "y".repeat(300) }]) expect((await hit(bad)).status).toBe(400);
  expect((await hit({ id, e: "shown" }, { origin: "https://jahat.example" })).status).toBe(403);
  expect((await listPopups(db, A))[0]).toMatchObject({ shown: 2, clicked: 1, closed: 1 });
});

test("tautan aman", () => {
  for (const ok of ["/", "/checkout", "#/produk", "https://wa.me/62"]) expect(isSafeLink(ok)).toBe(true);
  for (const no of ["", "//jahat.example", "/\\jahat.example", "http://a.example", "data:text/html,x", "javascript:alert(1)", "https://u:p@a.example", "/a b"]) expect(isSafeLink(no)).toBe(false);
});

test("hanya endpoint layanan push browser yang diterima", () => {
  for (const h of ["fcm.googleapis.com", "updates.push.services.mozilla.com", "wns2-sg2p.notify.windows.com", "web.push.apple.com"]) expect(isPushEndpoint(`https://${h}/x/y`)).toBe(true);
  for (const u of ["http://fcm.googleapis.com/x", "https://fcm.googleapis.com:8443/x", "https://fcm.googleapis.com.jahat.example/x", "https://a@fcm.googleapis.com/x", "https://169.254.169.254/latest", "https://localhost/x", "https://jahatfcm.googleapis.com/x", "https://xpush.apple.com/x", `https://fcm.googleapis.com/${"a".repeat(1000)}`]) expect(isPushEndpoint(u)).toBe(false);
  const s = subscription();
  expect(parseSubscription(s)).not.toBeNull();
  expect(parseSubscription({ ...s, keys: { ...s.keys, auth: "abc" } })).toBeNull();
  expect(parseSubscription({ ...s, keys: { ...s.keys, p256dh: randomBytes(64).toString("base64url") } })).toBeNull();
  expect(parseSubscription(null)).toBeNull();
});

const post = (body: string, headers: Record<string, string> = {}) =>
  pushSubscribe(new Request("https://bydokshin.com/api/push/subscribe", { method: "POST", body, headers: { origin: "https://bydokshin.com", host: "bydokshin.com", "x-forwarded-for": "1.2.3.4", ...headers } }), { db, site: A });

test("endpoint daftar: simpan, ganti langganan lama, tolak data buruk, asal lain, terlalu besar, dan terlalu sering", async () => {
  const s = subscription();
  expect((await post(JSON.stringify({ subscription: s }))).status).toBe(200);
  expect((await post(JSON.stringify({ subscription: s }))).status).toBe(200);
  expect(await subscriberStats(db, A)).toEqual({ total: 1, week: 1 });
  expect(await subscriberStats(db, B)).toEqual({ total: 0, week: 0 });
  expect((await post(JSON.stringify({ subscription: subscription(), old_endpoint: s.endpoint }))).status).toBe(200);
  expect((await subscriberStats(db, A)).total).toBe(1);
  expect((await post("bukan json")).status).toBe(400);
  expect((await post("null")).status).toBe(400);
  expect((await post(JSON.stringify({ subscription: subscription("jahat.example") }))).status).toBe(400);
  expect((await post(JSON.stringify({ subscription: subscription() }), { origin: "https://jahat.example" })).status).toBe(403);
  expect((await post("x".repeat(5000))).status).toBe(413);
  for (let i = 0; i < 20; i++) await post("{}");
  expect((await post(JSON.stringify({ subscription: subscription() }))).status).toBe(429);
});

test("kunci VAPID dibuat sekali per toko dan tidak muncul di kunci API checkout", async () => {
  const [a1, a2] = [await vapidKeys(db, A), await vapidKeys(db, A)];
  expect(a1).toEqual(a2);
  expect((await vapidKeys(db, B)).publicKey).not.toBe(a1.publicKey);
  expect(SECRET_KEYS.some((k) => k.includes("VAPID"))).toBe(false);
  expect(JSON.stringify(await storedSecrets(db))).not.toContain(a1.privateKey);
});

test("kirim bertahap ke pelanggan toko ini saja; 404/410 dihapus, gagal lain dibiarkan", async () => {
  const mine = await add(A, 5), other = await add(B, 1);
  const status: Record<string, number> = { [mine[1]]: 410, [mine[2]]: 404, [mine[3]]: 500 };
  const hits: string[] = [];
  const send = vi.fn(async (t: { endpoint: string }) => { hits.push(t.endpoint); return status[t.endpoint] ?? 201; });
  const m = await createMessage(db, A, MSG, "admin@example.com");
  expect(m.total).toBe(5);
  await add(A, 1); // mendaftar setelah pengiriman dibuat: tidak ikut
  let r = await sendBatch(db, A, m.id, send, media, 2);
  expect(r).toMatchObject({ sent: 1, removed: 1, finished_at: null });
  while (!r.finished_at) r = await sendBatch(db, A, m.id, send, media, 2);
  expect(r).toMatchObject({ sent: 2, failed: 1, removed: 2 });
  expect(hits.sort()).toEqual([...mine].sort());
  expect(hits).not.toContain(other[0]);
  expect((await subscriberStats(db, A)).total).toBe(4);
  await sendBatch(db, A, m.id, send, media, 2);
  expect(send).toHaveBeenCalledTimes(5);
  await expect(sendBatch(db, B, m.id, send, media)).rejects.toThrow(/tidak ditemukan/);
  expect((await listMessages(db, A)).map((x) => x.id)).toEqual([m.id]);
  expect(await listMessages(db, B)).toEqual([]);
});

test("dua pengirim bersamaan tidak mengirim dua kali ke orang yang sama", async () => {
  await add(A, 6);
  const hits: string[] = [];
  const send = async (t: { endpoint: string }) => { hits.push(t.endpoint); return 201; };
  const m = await createMessage(db, A, MSG, "x");
  for (let i = 0; i < 4; i++) await Promise.all([sendBatch(db, A, m.id, send, media, 2), sendBatch(db, A, m.id, send, media, 2)]);
  expect(hits.length).toBe(6);
  expect(new Set(hits).size).toBe(6);
  expect((await listMessages(db, A))[0]).toMatchObject({ sent: 6 });
});

test("pesan: isi wajib, tanpa pelanggan ditolak, dan payload hanya berisi isi pesan", async () => {
  await expect(createMessage(db, A, MSG, "x")).rejects.toThrow(/Belum ada pelanggan/);
  await add(A, 1);
  await expect(createMessage(db, A, { ...MSG, title: "" }, "x")).rejects.toThrow();
  await expect(createMessage(db, A, { ...MSG, url: "http://a.example" }, "x")).rejects.toThrow();
  expect(JSON.parse(buildPayload(MSG, "rgt-1", media))).toEqual({ title: "Promo", body: "Diskon hari ini", url: "/#/produk", image: "https://cdn.example/popup/a.png", tag: "rgt-1" });
});
