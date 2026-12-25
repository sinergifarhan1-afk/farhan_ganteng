import type { Db } from "@/lib/db/sql";

const TABLES = ["journeys", "journey_versions", "journey_events", "journey_runs", "journey_messages", "journey_settings", "contact_links", "contact_consents"];

/** Sama dengan migrasi 20261225000003_journey.sql (server produksi tidak menjalankan migrasi). */
export const ENSURE_STATEMENTS = [
  `create table if not exists journeys (
  id bigint generated always as identity primary key,
  store_id text not null,
  name text not null,
  draft jsonb not null,
  settings jsonb not null default '{}',
  live_version int,
  entry_open boolean not null default false,
  open_since timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
)`,
  `create index if not exists journeys_store_idx on journeys (store_id, id)`,
  `create table if not exists journey_versions (
  journey_id bigint not null references journeys (id) on delete cascade,
  version int not null,
  graph jsonb not null,
  settings jsonb not null,
  published_by text not null default '',
  published_at timestamptz not null default now(),
  primary key (journey_id, version)
)`,
  `create table if not exists journey_events (
  id bigint generated always as identity primary key,
  store_id text not null,
  order_id bigint not null references orders (id) on delete cascade,
  event text not null,
  at timestamptz not null,
  unique (order_id, event)
)`,
  `create index if not exists journey_events_store_idx on journey_events (store_id, event, at)`,
  `create table if not exists journey_runs (
  id bigint generated always as identity primary key,
  store_id text not null,
  journey_id bigint not null references journeys (id) on delete cascade,
  version int not null,
  order_id bigint not null references orders (id) on delete cascade,
  phone text not null,
  status text not null default 'active' check (status in ('active', 'done', 'exited', 'holdout')),
  exit_reason text not null default '',
  node_id text not null,
  waiting boolean not null default false,
  due_at timestamptz not null,
  deadline_at timestamptz,
  claimed_until timestamptz,
  entered_at timestamptz not null default now(),
  ended_at timestamptz,
  unique (journey_id, order_id)
)`,
  `create index if not exists journey_runs_due_idx on journey_runs (store_id, due_at) where status = 'active'`,
  `create index if not exists journey_runs_phone_idx on journey_runs (store_id, phone)`,
  `create table if not exists journey_messages (
  id bigint generated always as identity primary key,
  store_id text not null,
  run_id bigint not null references journey_runs (id) on delete cascade,
  node_id text not null,
  channel text not null check (channel in ('popup', 'cs_task', 'webhook')),
  status text not null check (status in ('pending', 'sending', 'sent', 'shown', 'clicked', 'closed', 'done', 'failed', 'unclear', 'skipped', 'cancelled')),
  phone text not null,
  payload jsonb not null default '{}',
  detail text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (run_id, node_id)
)`,
  `create index if not exists journey_messages_inbox_idx on journey_messages (store_id, channel, status, id)`,
  `create index if not exists journey_messages_phone_idx on journey_messages (store_id, phone, created_at)`,
  `create table if not exists journey_settings (
  store_id text primary key,
  sending_on boolean not null default false,
  quiet_from int not null default 21 check (quiet_from between 0 and 23),
  quiet_to int not null default 8 check (quiet_to between 0 and 23),
  daily_cap int not null default 3 check (daily_cap between 1 and 20),
  webhook_url text not null default '',
  webhook_secret text not null default '',
  tick_secret text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  last_tick_at timestamptz,
  updated_at timestamptz not null default now()
)`,
  `create table if not exists contact_links (
  store_id text not null,
  order_id bigint primary key references orders (id) on delete cascade,
  visitor_id text not null,
  linked_at timestamptz not null default now()
)`,
  `create index if not exists contact_links_visitor_idx on contact_links (store_id, visitor_id)`,
  `create table if not exists contact_consents (
  id bigint generated always as identity primary key,
  store_id text not null,
  phone text not null,
  purpose text not null default 'promo',
  granted boolean not null,
  source text not null,
  wording text not null default '',
  at timestamptz not null default now()
)`,
  `create index if not exists contact_consents_phone_idx on contact_consents (store_id, phone, purpose, id desc)`,
  ...TABLES.map((t) => `alter table ${t} enable row level security`),
  ...["anon", "authenticated"].map((r) => `do $$ begin if exists (select 1 from pg_roles where rolname = '${r}') then revoke all on ${TABLES.join(", ")} from ${r}; end if; end $$`),
];

let ensured = false;
/** Sekali per proses; satu transaksi dan satu kunci supaya server yang menyala bersamaan tidak bertabrakan. */
export async function ensureJourneyTables(db: Db): Promise<void> {
  if (ensured) return;
  const [r] = await db.query<{ ok: boolean }>(`select ${TABLES.map((t) => `to_regclass('public.${t}') is not null`).join(" and ")} ok`);
  if (!r?.ok) await db.tx(async (t) => {
    await t.query("select pg_advisory_xact_lock(hashtext('ensureJourneyTables'))");
    for (const s of ENSURE_STATEMENTS) await t.query(s);
  });
  ensured = true;
}
