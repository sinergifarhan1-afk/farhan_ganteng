import type { Db } from "@/lib/db/sql";

/** Gabungan migrasi 20261225000001_popup_notifikasi.sql dan 20261225000002_popup_event_sakelar.sql (server produksi tidak menjalankan migrasi). */
export const ENSURE_STATEMENTS = [
  `create table if not exists store_popups (
  id bigint generated always as identity primary key,
  store_id text not null,
  name text not null,
  enabled boolean not null default false,
  priority int not null default 0,
  title text not null default '',
  body text not null default '',
  image text,
  button_label text not null default '',
  button_link text not null default '',
  ask_push boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  trigger_type text not null default 'delay',
  trigger_value int not null default 0,
  pages text[] not null default '{}',
  device text not null default 'all' check (device in ('all', 'phone', 'desktop')),
  visitor text not null default 'all' check (visitor in ('all', 'new', 'returning')),
  cart text not null default 'all' check (cart in ('all', 'empty', 'filled')),
  frequency text not null default 'session' check (frequency in ('session', 'days')),
  freq_days int not null default 1,
  stop_on_click boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
)`,
  `alter table store_popups
  drop constraint if exists store_popups_trigger_type_check,
  add constraint store_popups_trigger_type_check check (trigger_type in ('delay', 'product_idle', 'scroll', 'idle', 'exit', 'views', 'added', 'cart', 'search_empty', 'event'))`,
  `alter table store_popups
  add column if not exists event_name text not null default '',
  add column if not exists event_count int not null default 1,
  add column if not exists event_not text not null default '',
  add column if not exists event_product text not null default ''`,
  `create index if not exists store_popups_store_idx on store_popups (store_id, id)`,
  `create table if not exists popup_stats (
  popup_id bigint not null references store_popups (id) on delete cascade,
  day date not null,
  shown int not null default 0,
  clicked int not null default 0,
  closed int not null default 0,
  primary key (popup_id, day)
)`,
  `create table if not exists store_popup_settings (
  store_id text primary key,
  popups_on boolean not null default true,
  updated_at timestamptz not null default now()
)`,
  `create table if not exists push_subscriptions (
  id bigint generated always as identity primary key,
  store_id text not null,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  unique (store_id, endpoint)
)`,
  `create table if not exists push_messages (
  id bigint generated always as identity primary key,
  store_id text not null,
  title text not null,
  body text not null,
  url text not null default '/',
  image text,
  sent_by text not null default '',
  total int not null default 0,
  sent int not null default 0,
  failed int not null default 0,
  removed int not null default 0,
  cursor_id bigint not null default 0,
  until_id bigint not null default 0,
  created_at timestamptz not null default now(),
  finished_at timestamptz
)`,
  `create index if not exists push_messages_store_idx on push_messages (store_id, id desc)`,
  `alter table store_popups enable row level security`,
  `alter table popup_stats enable row level security`,
  `alter table store_popup_settings enable row level security`,
  `alter table push_subscriptions enable row level security`,
  `alter table push_messages enable row level security`,
  `do $$ begin if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on store_popups, popup_stats, store_popup_settings, push_subscriptions, push_messages from anon; end if; end $$`,
  `do $$ begin if exists (select 1 from pg_roles where rolname = 'authenticated') then revoke all on store_popups, popup_stats, store_popup_settings, push_subscriptions, push_messages from authenticated; end if; end $$`,
];

let ensured = false;
/** Sekali per proses; cek murah sebelum membuat atau melengkapi tabel. */
export async function ensurePushTables(db: Db): Promise<void> {
  if (ensured) return;
  const [r] = await db.query<{ ok: boolean }>(
    "select exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'store_popups' and column_name = 'event_product') and to_regclass('public.store_popup_settings') is not null and to_regclass('public.popup_stats') is not null and to_regclass('public.push_subscriptions') is not null and to_regclass('public.push_messages') is not null ok",
  );
  // Satu transaksi dan satu kunci: server yang menyala bersamaan tidak bertabrakan, dan tabel tidak pernah tertinggal tanpa RLS.
  if (!r?.ok) await db.tx(async (t) => {
    await t.query("select pg_advisory_xact_lock(hashtext('ensurePushTables'))");
    for (const s of ENSURE_STATEMENTS) await t.query(s);
  });
  ensured = true;
}
