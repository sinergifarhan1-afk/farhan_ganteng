import { afterAll, beforeAll, expect, test } from "vitest";
import postgres from "postgres";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { wrap } from "@/lib/db/server";
import { getSetting, getSettings, putSetting } from "@/lib/settings";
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
