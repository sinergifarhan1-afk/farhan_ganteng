import { afterAll, beforeAll, expect, test } from "vitest";
import postgres from "postgres";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { wrap } from "@/lib/db/server";
import { getSetting, getSettings, putSetting } from "@/lib/settings";
import { queryLeads, saveLead } from "@/lib/checkout/leads";
import { savePaymentInfo } from "@/lib/checkout/orders";
import { createTestDb } from "./harness";

// Driver produksi (postgres.js) lewat protokol Postgres sungguhan: jsonb harus tidak ter-encode ganda.
let server: PGLiteSocketServer;
let sql: postgres.Sql;
beforeAll(async () => {
  const { pg } = await createTestDb();
  server = new PGLiteSocketServer({ db: pg, port: 54399, host: "127.0.0.1" });
  await server.start();
  sql = postgres("postgres://postgres@127.0.0.1:54399/postgres", { prepare: false, max: 1 });
});
afterAll(async () => { await sql.end(); await server.stop(); });

test("settings jsonb tersimpan dan terbaca sebagai objek lewat postgres.js", async () => {
  const db = wrap(sql);
  await putSetting(db, "vouchers", [{ code: "A", value: 1 }]);
  await putSetting(db, "badge_all", "Official");
  await putSetting(db, "membership_enabled", false);
  expect(await getSetting(db, "vouchers")).toEqual([{ code: "A", value: 1 }]);
  expect((await getSettings(db)).badge_all).toBe("Official");
  expect(await getSetting(db, "membership_enabled")).toBe(false);
});

test("array text[] dan transaksi lewat postgres.js", async () => {
  const db = wrap(sql);
  const id = await db.tx(async (t) => {
    const [r] = await t.query<{ id: number }>("insert into products (slug, name, badges) values ('drv', 'Drv', $1) returning id", [["A", "B"]]);
    return r.id;
  });
  const [p] = await db.query<{ badges: string[] }>("select badges from products where id = $1", [id]);
  expect(p.badges).toEqual(["A", "B"]);
});

test("calon pembeli: items & utm tersimpan sebagai array/objek jsonb lewat postgres.js", async () => {
  const db = wrap(sql);
  const products = { a: { id: "a", name: "Serum", price: 100000, weight: 100, length: 0, width: 0, height: 0, image: "", compare_price: 0, catalog: true } };
  await saveLead(db, products, { lead_id: "a1b2c3d4-e5f6-4789-a012-3456789abcde", phone: "081234567890", items: [{ id: "a", qty: 1 }], utm_source: "ig" }, { ip: "", ua: "" });
  const [t] = await db.query<{ i: string; u: string }>("select jsonb_typeof(items) i, jsonb_typeof(utm) u from checkout_leads");
  expect(t).toEqual({ i: "array", u: "object" });
  const [l] = (await queryLeads(db, {})).rows;
  expect(l.items.map((x) => x.name)).toEqual(["Serum"]);
  expect(l.utm).toEqual({ utm_source: "ig" });
});

test("migrasi 000011 memperbaiki items/utm yang tersimpan sebagai string JSON", async () => {
  const db = wrap(sql);
  await db.query(`insert into checkout_leads (lead_id, customer_phone, items, utm) values ('b1b2c3d4-e5f6-4789-a012-3456789abcde', '081111111111', to_jsonb('[{"id":"a","qty":1}]'::text), to_jsonb('{"utm_source":"fb"}'::text))`);
  const { readFileSync } = await import("node:fs");
  await sql.unsafe(readFileSync("supabase/migrations/20261216000011_perbaiki_jsonb_leads.sql", "utf8"));
  const rows = await db.query<{ i: string; u: string }>("select jsonb_typeof(items) i, jsonb_typeof(utm) u from checkout_leads");
  expect(rows.every((r) => r.i === "array" && r.u === "object")).toBe(true);
});

test("info VA tersimpan sebagai objek jsonb lewat postgres.js", async () => {
  const db = wrap(sql);
  const [o] = await db.query<{ id: number }>("insert into orders (order_code, customer_name, customer_phone, address, district_code) values ('RGO-VA-1','A','081','x','1') returning id");
  await savePaymentInfo(db, Number(o.id), { type: "va", number: "126089" });
  const [r] = await db.query<{ t: string; n: string }>("select jsonb_typeof(payment_info) t, payment_info->>'number' n from orders where id = $1", [o.id]);
  expect(r).toEqual({ t: "object", n: "126089" });
});
