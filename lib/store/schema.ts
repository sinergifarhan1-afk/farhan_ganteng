import type { Db } from "@/lib/db/sql";

/**
 * Kolom multi-toko (migrasi 20261217000005). Server tidak menjalankan file migrasi saat deploy,
 * jadi kolom dibuat otomatis sekali per proses bila belum ada. Dicek lewat information_schema dulu
 * supaya tidak mengunci tabel di setiap cold start.
 */
const COLUMNS: [table: string, column: string, ddl: string][] = [
  ["products", "brand", "alter table products add column if not exists brand text not null default 'reglow'"],
  ["orders", "store_id", "alter table orders add column if not exists store_id text not null default 'reglow'"],
  ["checkout_leads", "store_id", "alter table checkout_leads add column if not exists store_id text not null default 'reglow'"],
  ["meta_pixels", "store_id", "alter table meta_pixels add column if not exists store_id text not null default 'reglow'"],
  ["reviews", "helpful", "alter table reviews add column if not exists helpful int not null default 0"],
];

export async function ensureMultiStore(db: Db): Promise<void> {
  const rows = await db.query<{ table_name: string; column_name: string }>(
    `select table_name, column_name from information_schema.columns
      where table_schema = 'public' and (table_name, column_name) in (${COLUMNS.map((_, i) => `($${i * 2 + 1}, $${i * 2 + 2})`).join(", ")})`,
    COLUMNS.flatMap(([t, c]) => [t, c]),
  );
  const tables = await db.query<{ table_name: string }>(
    "select table_name from information_schema.tables where table_schema = 'public' and table_name = any($1)",
    [COLUMNS.map(([t]) => t)],
  );
  const hasCol = new Set(rows.map((r) => `${r.table_name}.${r.column_name}`));
  const hasTable = new Set(tables.map((r) => r.table_name));
  for (const [t, c, ddl] of COLUMNS) {
    if (hasTable.has(t) && !hasCol.has(`${t}.${c}`)) await db.query(ddl);
  }
}
