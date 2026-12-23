import type { Db } from "@/lib/db/sql";

/** Buat tabel akun pelanggan bila migrasi belum dijalankan di server (sekali per proses). */
let done = false;
let pending: Promise<void> | null = null;
export const CUSTOMER_DDL = `
create table if not exists customers (
  id bigserial primary key, store_id text not null default 'reglow', phone text not null, name text not null default '',
  password_hash text not null, must_change boolean not null default true, created_at timestamptz not null default now(),
  last_login_at timestamptz, unique (store_id, phone));
create table if not exists customer_sessions (
  id bigserial primary key, customer_id bigint not null references customers (id) on delete cascade,
  token_hash text not null unique, expires_at timestamptz not null, created_at timestamptz not null default now());
create index if not exists customer_sessions_customer on customer_sessions (customer_id);
create table if not exists customer_links (
  id bigserial primary key, customer_id bigint not null references customers (id) on delete cascade,
  token_hash text not null unique, expires_at timestamptz not null, created_at timestamptz not null default now());
alter table customer_links enable row level security;
alter table customers enable row level security;
alter table customer_sessions enable row level security;
alter table customers add column if not exists email text not null default '';`;

export async function ensureCustomerTables(db: Db): Promise<void> {
  if (done) return;
  pending ??= (async () => {
    const [r] = await db.query<{ t: string | null }>("select to_regclass('public.customer_links')::text t");
    if (!r?.t) for (const stmt of CUSTOMER_DDL.split(";").map((s) => s.trim()).filter(Boolean)) await db.query(stmt);
    done = true;
  })().finally(() => { pending = null; });
  await pending;
}
