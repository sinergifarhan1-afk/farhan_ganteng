/**
 * Database lokal untuk uji coba tanpa Supabase: PGlite + migrasi + data fixture Shopee,
 * dibuka sebagai server Postgres di 127.0.0.1:5433.
 * Pakai: npx tsx scripts/dev-db.ts   lalu DATABASE_URL=postgres://postgres@127.0.0.1:5433/postgres
 */
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { createTestDb } from "../tests/db/harness";
import { buildCatalog } from "../lib/catalog/builder";
import { importCatalog } from "../lib/catalog/importer";
import { importStats } from "../lib/catalog/stats";
import { shopeeFiles, statsCsv } from "../tests/catalog/fixtures";

async function main() {
  const { pg, db } = await createTestDb();
  const r = await importCatalog(db, buildCatalog(shopeeFiles()));
  const s = await importStats(db, statsCsv());
  const server = new PGLiteSocketServer({ db: pg, port: 5433, host: "127.0.0.1", maxConnections: 20 });
  await server.start();
  console.log(`dev-db siap: ${r.created} produk, ${s.matched} rating. postgres://postgres@127.0.0.1:5433/postgres`);
}

main();
