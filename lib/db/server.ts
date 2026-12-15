import "server-only";
import postgres from "postgres";
import type { Db } from "./sql";

let client: postgres.Sql | null = null;

function sql(): postgres.Sql {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL belum diisi.");
    // Supabase transaction pooler (port 6543) tidak mendukung prepared statement.
    client = postgres(url, {
      prepare: false,
      max: 1,
      // Supabase mewajibkan TLS dari luar jaringannya; tanpa batas waktu, koneksi macet tampak sebagai "hang".
      ssl: /127\.0\.0\.1|localhost/.test(url) ? false : "require",
      connect_timeout: 10,
      idle_timeout: 20,
    });
  }
  return client;
}

/** Adapter postgres.js -> Db (diekspor untuk tes integrasi driver). */
export function wrap(q: postgres.Sql | postgres.TransactionSql): Db {
  return {
    async query(text, params = []) {
      return (await q.unsafe(text, params as never[])) as never[];
    },
    async tx(fn) {
      if ("begin" in q) return (q as postgres.Sql).begin((t) => fn(wrap(t))) as never;
      return fn(wrap(q));
    },
  };
}

/** Koneksi database dengan hak penuh (melewati RLS). Hanya untuk kode server. */
export function db(): Db {
  return wrap(sql());
}
