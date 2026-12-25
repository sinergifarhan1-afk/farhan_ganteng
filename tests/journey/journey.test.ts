import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "../db/harness";
import type { Db } from "@/lib/db/sql";
import { hasPromoConsent, linkVisitor, recordConsent } from "@/lib/journey/contacts";
import { inHoldout, quietUntil, tick, waitEnd, type TickDeps } from "@/lib/journey/engine";
import { UNPAID_TEMPLATE, validate, type Draft } from "@/lib/journey/graph";
import { ENSURE_STATEMENTS } from "@/lib/journey/schema";
import { createJourney, finishTask, inbox, isPublicHook, listJourneys, openTasks, publish, report, results, saveControls, saveDraft, setEntry, setSending, stopAll } from "@/lib/journey/store";

const S = "ceritacantikku", MIN = 60_000, HOUR = 60 * MIN;
let pg: PGlite, db: Db, clock: number;
const T0 = () => Date.now();
const deps = (over: Partial<TickDeps> = {}): TickDeps => ({ db, store: S, siteUrl: "https://bydokshin.com", now: () => new Date(clock), expiryMinutes: 1440, ...over });
const at = (ms: number) => { clock = ms; return tick(deps()); };
let seq = 0;
async function addOrder(o: { phone?: string; store?: string; created?: number; status?: string } = {}) {
  const code = `CCK${++seq}`;
  const [r] = await db.query<{ id: number }>(
    `insert into orders (order_code, store_id, customer_name, customer_phone, address, district_code, total, payment_status, created_at)
     values ($1, $2, 'Sari Dewi', $3, 'x', '1', 150000, $4, $5) returning id`, [code, o.store ?? S, o.phone ?? "081234567890", o.status ?? "pending", new Date(o.created ?? clock).toISOString()]);
  return { id: Number(r.id), code };
}
const pay = (id: number) => db.query("update orders set payment_status = 'paid', paid_at = now() where id = $1", [id]);
const messages = () => db.query<{ channel: string; status: string; detail: string }>("select channel, status, detail from journey_messages order by id");
async function live(draft: Draft = UNPAID_TEMPLATE, holdout = 0) {
  const id = await createJourney(db, S, "Belum bayar", draft);
  await saveDraft(db, S, id, { name: "Belum bayar", draft, settings: { holdout } });
  await publish(db, S, id, "fai");
  await setSending(db, S, true);
  return id;
}
const flow = (...mid: Draft["nodes"][number][]): Draft => {
  const nodes = [{ id: "m", type: "entry" as const, x: 0, y: 0, config: { event: "order_unpaid" } }, ...mid, { id: "z", type: "end" as const, x: 0, y: 0, config: {} }];
  return { nodes, edges: nodes.slice(0, -1).map((n, i) => ({ from: n.id, out: "next", to: nodes[i + 1].id })) };
};
const hook = { id: "h", type: "webhook" as const, x: 0, y: 0, config: { name: "ingat_bayar" } };

beforeAll(async () => { ({ pg, db } = await createTestDb()); });
afterAll(() => pg.close());
beforeEach(async () => { await db.query("truncate journeys, journey_events, journey_settings, contact_links, contact_consents, orders restart identity cascade"); clock = T0() + 1000; });

describe("definisi", () => {
  it("template belum bayar sah", () => expect(validate(UNPAID_TEMPLATE).problems).toEqual([]));
  it("menolak cabang buntu, alur berputar, dan langkah lepas", () => {
    const cek = { id: "c", type: "check" as const, x: 0, y: 0, config: { condition: "paid" } };
    const d = flow(cek);
    expect(validate({ ...d, edges: [d.edges[0], { from: "c", out: "yes", to: "z" }] }).problems).toContainEqual({ node: "c", message: 'Cabang "Tidak" belum disambungkan' });
    expect(validate({ ...d, edges: [d.edges[0], { from: "c", out: "yes", to: "z" }, { from: "c", out: "no", to: "c" }] }).problems.map((p) => p.message)).toContain("Alur berputar. Setiap jalur harus berakhir di Selesai");
    expect(validate({ nodes: [...flow().nodes, { ...hook }], edges: flow().edges }).problems.map((p) => p.node)).toContain("h");
  });
  it("menolak link javascript dan situs tanpa https", () => {
    const p = (link: string) => validate(flow({ id: "p", type: "popup", x: 0, y: 0, config: { title: "a", body: "b", button: "c", link } })).problems.length;
    expect([p("javascript:alert(1)"), p("//jahat.com"), p("http://a.com"), p("/produk/x"), p("{link_bayar}")]).toEqual([1, 1, 1, 0, 0]);
  });
  it("migrasi dan pembuatan otomatis bisa diulang", async () => { for (const s of ENSURE_STATEMENTS) await db.query(s); });
});

describe("waktu", () => {
  const wib = (s: string) => Date.parse(`${s}+07:00`);
  it("jam tenang melewati tengah malam", () => {
    expect(quietUntil(wib("2026-12-25T22:00:00"), 21, 8)).toBe(wib("2026-12-26T08:00:00"));
    expect(quietUntil(wib("2026-12-26T02:00:00"), 21, 8)).toBe(wib("2026-12-26T08:00:00"));
    expect(quietUntil(wib("2026-12-26T08:00:00"), 21, 8)).toBeNull();
  });
  it("jam yang sudah lewat pindah ke besok", () => {
    expect(waitEnd({ mode: "clock", days: 0, time: "09:00" }, wib("2026-12-25T10:00:00"), 0)).toBe(wib("2026-12-26T09:00:00"));
    expect(waitEnd({ mode: "clock", days: 2, time: "09:00" }, wib("2026-12-25T10:00:00"), 0)).toBe(wib("2026-12-27T09:00:00"));
  });
});

describe("belum bayar", () => {
  it("pop-up setelah 1 jam, tugas CS 3 jam sebelum kedaluwarsa, lalu selesai", async () => {
    await live(); const t = clock; const o = await addOrder();
    expect(await linkVisitor(db, S, "vpengunjung1", o.code)).toBe(true);
    // Orang lain yang memesan dengan nomor yang sama tidak boleh melihat nama dan link bayar pemesan pertama.
    const lain = await addOrder({ status: "failed" }); await linkVisitor(db, S, "voranglain1", lain.code);
    expect(await linkVisitor(db, S, "voranglain1", o.code)).toBe(false);
    expect((await at(t + MIN)).entered).toBe(1);
    await at(t + 50 * MIN); expect(await messages()).toEqual([]);
    await at(t + 62 * MIN); expect((await messages()).map((m) => m.channel)).toEqual(["popup"]);
    const p = await inbox(db, S, "vpengunjung1");
    expect(p?.body).toContain("Hai Sari, order CCK"); expect(p?.link).toMatch(/^https:\/\/bydokshin\.com\/terima-kasih\?order=CCK/);
    expect(await inbox(db, S, "voranglain1")).toBeNull();
    expect(await report(db, S, "voranglain1", p!.id, "clicked")).toBe(false);
    expect(await report(db, S, "vpengunjung1", p!.id, "clicked")).toBe(true);
    await at(t + 20 * HOUR); expect(await openTasks(db, S)).toEqual([]);
    await at(t + 21 * HOUR + MIN);
    const [task] = await openTasks(db, S); expect(task.note).toContain("Rp150.000");
    await finishTask(db, S, task.id, "cs"); await expect(finishTask(db, S, task.id, "cs")).rejects.toThrow();
    expect((await db.query("select status from journey_runs"))).toEqual([{ status: "done" }]);
  });
  it("bayar sebelum kirim: keluar dan pesan yang menunggu batal", async () => {
    await live(); const t = clock; const a = await addOrder(); const b = await addOrder({ phone: "081200000002" });
    await linkVisitor(db, S, "vpengunjung1", a.code);
    await at(t + MIN); await pay(b.id);
    await at(t + 62 * MIN); expect(await messages()).toHaveLength(1);
    await pay(a.id); expect(await inbox(db, S, "vpengunjung1")).toBeNull();
    await at(t + 63 * MIN);
    expect((await messages())[0]).toMatchObject({ status: "cancelled", detail: "paid" });
    expect(await db.query("select distinct status, exit_reason from journey_runs")).toEqual([{ status: "exited", exit_reason: "paid" }]);
  });
  it("order lama dan order toko lain tidak masuk", async () => {
    await addOrder({ created: clock - 2 * HOUR }); await addOrder({ store: "reglow" });
    await live(); const t = clock; await addOrder({ store: "reglow", created: t + MIN });
    expect((await at(t + 2 * MIN)).entered).toBe(0);
    expect(await db.query("select 1 from journey_events where store_id <> $1", [S])).toEqual([]);
  });
  it("sakelar utama mati: tidak ada yang jalan", async () => {
    await live(); await setSending(db, S, false); const t = clock; await addOrder();
    expect(await at(t + MIN)).toMatchObject({ on: false, entered: 0, sent: 0 });
  });
  it("kelompok pembanding tidak menerima apa pun tapi tetap dihitung", async () => {
    const id = await live(UNPAID_TEMPLATE, 50); const t = clock;
    for (let i = 0; i < 60; i++) await addOrder({ phone: `0812000${1000 + i}` });
    await at(t + MIN); await at(t + 62 * MIN);
    const g = (await results(db, S, id)).groups; const held = g.find((x) => x.group === "holdout")!.people;
    expect(held).toBeGreaterThan(15); expect(held).toBeLessThan(45);
    expect(await messages()).toHaveLength(60 - held);
    expect(inHoldout(1, "0812", 50)).toBe(inHoldout(1, "0812", 50));
  });
  it("versi baru tidak mengubah yang sedang berjalan", async () => {
    const id = await live(); const t = clock; await addOrder(); await at(t + MIN);
    await saveDraft(db, S, id, { name: "x", draft: flow(), settings: { holdout: 0 } });
    expect((await listJourneys(db, S))[0].changed).toBe(true);
    expect(await publish(db, S, id, "fai")).toBe(2); expect((await listJourneys(db, S))[0].changed).toBe(false);
    await at(t + 62 * MIN); expect(await messages()).toHaveLength(1);
  });
  it("tutup pintu masuk vs hentikan semua kiriman", async () => {
    const id = await live(); const t = clock; await addOrder(); await at(t + MIN);
    await setEntry(db, S, id, false); await addOrder({ phone: "081200000009" });
    expect((await at(t + 2 * MIN)).entered).toBe(0); await at(t + 62 * MIN); expect(await messages()).toHaveLength(1);
    expect(await stopAll(db, S, id)).toBe(1); expect((await messages())[0].status).toBe("cancelled");
    await expect(stopAll(db, "reglow", id)).rejects.toThrow(); await expect(publish(db, "reglow", id, "x")).rejects.toThrow();
  });
});

describe("kiriman n8n", () => {
  const setup = async () => { await live(flow(hook)); await saveControls(db, S, { quiet_from: 0, quiet_to: 0, daily_cap: 1, webhook_url: "https://n8n.contoh.com/webhook/x", webhook_secret: "r" }); };
  it("dua tick bersamaan hanya mengirim sekali", async () => {
    await setup(); await addOrder(); clock += MIN;
    const f = vi.fn(async (...a: Parameters<typeof fetch>) => { void a; return new Response("ok"); });
    await Promise.all([tick(deps({ fetch: f })), tick(deps({ fetch: f }))]); await tick(deps({ fetch: f }));
    expect(f).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(f.mock.calls[0][1]?.body))).toMatchObject({ name: "ingat_bayar", customer_name: "Sari" });
  });
  it("jawaban tidak jelas dan server mati di tengah tidak dikirim ulang", async () => {
    await setup(); await addOrder(); clock += MIN;
    const f = vi.fn(async () => { throw new Error("putus"); });
    await tick(deps({ fetch: f })); clock += HOUR; await tick(deps({ fetch: f }));
    expect(f).toHaveBeenCalledTimes(1); expect((await messages())[0].status).toBe("unclear");
    await db.query("update journey_messages set status = 'sending'"); await db.query("update journey_runs set status = 'active', node_id = 'h', ended_at = null, claimed_until = null");
    await tick(deps({ fetch: f })); expect(f).toHaveBeenCalledTimes(1); expect((await messages())[0].status).toBe("unclear");
  });
  it("jam tenang menunda, batas harian melewati", async () => {
    await setup(); const f = vi.fn(async () => new Response("ok")); const h = new Date(clock + 7 * HOUR).getUTCHours();
    await db.query("update journey_settings set quiet_from = $1, quiet_to = $2", [h, (h + 2) % 24]); await addOrder(); clock += 1000;
    await tick(deps({ fetch: f })); expect(f).not.toHaveBeenCalled();
    clock += 2 * HOUR; await tick(deps({ fetch: f })); expect(f).toHaveBeenCalledTimes(1);
    await addOrder(); clock += 1000; await tick(deps({ fetch: f })); expect(f).toHaveBeenCalledTimes(1);
    expect((await messages())[1]).toMatchObject({ status: "skipped", detail: "Batas pesan harian tercapai" });
  });
  it("hanya menerima alamat publik https", () => {
    expect(["https://n8n.contoh.com/x", "http://n8n.contoh.com", "https://127.0.0.1/", "https://[::1]/", "https://localhost/", "https://db.internal/", "https://2130706433/", "https://u:p@a.com/", "https://a.com:5432/"].map(isPublicHook))
      .toEqual([true, false, false, false, false, false, false, false, false]);
  });
});

it("tunggu sampai: ya saat kondisi terpenuhi, waktu habis bila tidak", async () => {
  const w = { id: "w", type: "wait_until" as const, x: 0, y: 0, config: { condition: "popup_clicked", amount: 1, unit: "hour" } };
  const d = flow({ id: "p", type: "popup", x: 0, y: 0, config: { title: "a", body: "b", button: "c", link: "/" } }, w);
  d.edges = [...d.edges.slice(0, 2), { from: "w", out: "yes", to: "z" }, { from: "w", out: "timeout", to: "t" }, { from: "t", out: "next", to: "z" }];
  d.nodes.push({ id: "t", type: "cs_task", x: 0, y: 0, config: { title: "a", note: "b" } });
  await live(d); const t = clock; await addOrder(); await addOrder({ phone: "081200000002" }); await at(t + MIN);
  await db.query("update journey_messages set status = 'clicked' where phone = '6281234567890'");
  await at(t + 10 * MIN); await at(t + 65 * MIN);
  expect((await openTasks(db, S)).map((x) => x.phone)).toEqual(["6281200000002"]);
});

it("izin promo: catatan terakhir yang berlaku, per toko", async () => {
  expect(await hasPromoConsent(db, S, "6281234567890")).toBe(false);
  await recordConsent(db, S, { phone: "6281234567890", granted: true, source: "checkout" });
  expect([await hasPromoConsent(db, S, "6281234567890"), await hasPromoConsent(db, "reglow", "6281234567890")]).toEqual([true, false]);
  await recordConsent(db, S, { phone: "081234567890", granted: false, source: "akun" });
  expect(await hasPromoConsent(db, S, "6281234567890")).toBe(false);
});
