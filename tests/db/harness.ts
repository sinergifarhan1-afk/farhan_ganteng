import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Db } from "@/lib/db/sql";

const MIGRATIONS = path.resolve(__dirname, "../../supabase/migrations");

/** Postgres dalam proses dengan role ala Supabase dan migrasi yang sama. */
export async function createTestDb(): Promise<{ pg: PGlite; db: Db }> {
  const pg = new PGlite();
  await pg.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant select on tables to anon, authenticated;
    alter default privileges in schema public grant all on tables to service_role;
    alter default privileges in schema public grant all on sequences to service_role;
  `);
  for (const f of readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort()) {
    await pg.exec(readFileSync(path.join(MIGRATIONS, f), "utf8"));
  }
  return { pg, db: pgliteDb(pg) };
}

export function pgliteDb(pg: PGlite): Db {
  const make = (q: { query: PGlite["query"] }): Db => ({
    async query(text, params = []) {
      const r = await q.query(text, params as unknown[]);
      return r.rows as never[];
    },
    async tx(fn) {
      return pg.transaction((t) => fn(make(t as never))) as never;
    },
  });
  return make(pg);
}
