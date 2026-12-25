import { readFileSync } from "node:fs";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { createTestDb } from "../db/harness";
import type { Db } from "@/lib/db/sql";

const state = vi.hoisted(() => ({ db: null as unknown, touched: 0 }));
vi.mock("next/server", () => ({ connection: async () => {}, after: () => {} }));
vi.mock("@/lib/db/server", () => ({ db: () => { state.touched++; return state.db; } }));

import { GET as inboxGet, POST as inboxPost } from "@/app/api/journey/inbox/route";
import { POST as tickPost } from "@/app/api/journey/tick/route";
import { inboxHttp, linkAfterOrder, reportHttp, tickHttp } from "@/lib/journey/http";
import { tickSecret } from "@/lib/journey/store";
import { STORE_LIST } from "@/lib/store/site";

const S = "ceritacantikku";
let pg: PGlite, db: Db;
beforeAll(async () => { ({ pg, db } = await createTestDb()); state.db = db; });
afterAll(() => pg.close());
afterEach(() => { vi.unstubAllEnvs(); state.touched = 0; });
const req = (o: { cookie?: string; origin?: string; secret?: string; body?: string } = {}) => new Request("https://bydokshin.com/api/journey/inbox", {
  method: "POST", body: o.body ?? "{}",
  headers: { ...(o.cookie && { cookie: o.cookie }), ...(o.origin && { origin: o.origin }), ...(o.secret && { "x-journey-secret": o.secret }) },
});
const VID = "a=1; rg_vid=vpengunjung1";

it("hanya bydokshin.com yang punya journey", () => expect(STORE_LIST.filter((s) => s.journeys).map((s) => s.id)).toEqual([S]));

it.each(["reglow", "mybeautyspace", ""])("STORE_ID=%s: semua API 404 tanpa menyentuh database", async (id) => {
  vi.stubEnv("STORE_ID", id);
  for (const r of [await inboxGet(req()), await inboxPost(req()), await tickPost(req())]) expect(r.status).toBe(404);
  expect(state.touched).toBe(0);
});

it("penjadwal: tanpa rahasia ditolak, rahasia benar jalan", async () => {
  const deps = vi.fn(async () => ({ siteUrl: "https://bydokshin.com", now: () => new Date(), expiryMinutes: 1440 }));
  const secret = await tickSecret(db, S);
  expect(secret).toMatch(/^[0-9a-f]{64}$/); expect(await tickSecret(db, S)).toBe(secret);
  expect((await tickHttp(req(), { db, store: S }, deps)).status).toBe(401);
  expect((await tickHttp(req({ secret: "0".repeat(64) }), { db, store: S }, deps)).status).toBe(401);
  expect(deps).not.toHaveBeenCalled();
  expect(await (await tickHttp(req({ secret }), { db, store: S }, deps)).json()).toMatchObject({ ok: true, on: false });
});

it("laporan pop-up: situs lain, tanpa cookie, dan isi aneh ditolak", async () => {
  const send = async (o: Parameters<typeof req>[0]) => (await reportHttp(req(o), { db, store: S })).status;
  expect(await send({ cookie: VID, origin: "https://jahat.com" })).toBe(403);
  expect(await send({ origin: "https://bydokshin.com" })).toBe(403);
  expect(await send({ cookie: VID, origin: "https://bydokshin.com", body: '{"id":1,"e":"done"}' })).toBe(400);
  expect(await send({ cookie: VID, origin: "https://bydokshin.com", body: '{"id":1,"e":"shown"}' })).toBe(200);
  expect(await (await inboxHttp(req({ cookie: VID }), { db, store: S })).json()).toEqual({ popup: null });
});

it("order berhasil ditandai; order gagal dan database rusak tidak mengubah jawaban checkout", async () => {
  await db.query("insert into orders (order_code, store_id, customer_name, customer_phone, address, district_code, total) values ('CCK9', $1, 'Sari', '081234567890', 'x', '1', 1)", [S]);
  const jobs: Promise<void>[] = [], later = (fn: () => Promise<void>) => { jobs.push(fn()); };
  const ok = () => Response.json({ success: true, order_code: "CCK9" });
  const res = await linkAfterOrder(req({ cookie: VID }), ok(), () => ({ db, store: S }), later);
  await Promise.all(jobs);
  expect(await res.json()).toEqual({ success: true, order_code: "CCK9" });
  expect(res.headers.get("set-cookie")).toContain("rg_jrn=1");
  expect(await db.query("select visitor_id from contact_links")).toEqual([{ visitor_id: "vpengunjung1" }]);

  const bad = await linkAfterOrder(req({ cookie: VID }), Response.json({ success: false }, { status: 409 }), () => ({ db, store: S }), later);
  expect([bad.status, bad.headers.get("set-cookie")]).toEqual([409, null]);
  vi.spyOn(console, "error").mockImplementation(() => {});
  const down = await linkAfterOrder(req({ cookie: VID }), ok(), () => { throw new Error("db mati"); }, later);
  await Promise.all(jobs); expect(down.status).toBe(200);
});

it("JSON dikirim ke database lewat ::text::jsonb (postgres.js membungkus dobel parameter ::jsonb)", () => {
  for (const f of ["engine", "store", "contacts"]) expect(readFileSync(`lib/journey/${f}.ts`, "utf8")).not.toMatch(/\$\d+::jsonb/);
});
