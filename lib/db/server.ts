import "server-only";
import postgres from "postgres";
import type { Db } from "./sql";
import { ensureMultiStore } from "@/lib/store/schema";
import { withTimeout } from "./timeout";

/** Lebih pendek dari statement_timeout server (20 dtk) + jeda jaringan; cukup agar halaman tidak menggantung. */
const QUERY_TIMEOUT_MS = 25_000;

let client: postgres.Sql | null = null;

function sql(): postgres.Sql {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL belum diisi.");
    // Supabase transaction pooler (port 6543) tidak mendukung prepared statement.
    client = postgres(url, {
      prepare: false,
      // Fluid compute: satu instance melayani banyak permintaan sekaligus; max 1 membuat semuanya antre.
      max: 4,
      // Supabase mewajibkan TLS dari luar jaringannya; tanpa batas waktu, koneksi macet tampak sebagai "hang".
      ssl: /127\.0\.0\.1|localhost/.test(url) ? false : "require",
      connect_timeout: 10,
      idle_timeout: 20,
      max_lifetime: 60 * 5,
    });
  }
  return client;
}

/** Buang klien yang macet; permintaan berikutnya membuka koneksi baru. */
function resetClient(): void {
  const stale = client;
  client = null;
  ready = null;
  stale?.end({ timeout: 0 }).catch(() => {});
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

let ready: Promise<void> | null = null;

/** Kolom multi-toko dibuat sekali per proses sebelum query pertama. Gagal = dicoba lagi di query berikutnya. */
function ensureReady(raw: Db): Promise<void> {
  ready ??= ensureMultiStore(raw).catch((e) => {
    ready = null;
    console.error("ensureMultiStore gagal:", e);
  });
  return ready;
}

/** Koneksi database dengan hak penuh (melewati RLS). Hanya untuk kode server. */
export function db(): Db {
  const raw = wrap(sql());
  const guard = <T>(work: Promise<T>) => withTimeout(work, QUERY_TIMEOUT_MS, resetClient);
  return {
    async query(text, params) {
      await guard(ensureReady(raw));
      return guard(raw.query(text, params));
    },
    async tx(fn) {
      await guard(ensureReady(raw));
      return guard(raw.tx(fn));
    },
  };
}
