-- Sakelar pop-up satu toko dan pemicu "setelah event tertentu".
-- Dibuat otomatis juga oleh aplikasi (lib/push/schema.ts), jadi file ini aman dijalankan kapan saja atau tidak sama sekali.
create table if not exists store_popup_settings (
  store_id text primary key,
  popups_on boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table store_popup_settings enable row level security;
do $$ begin if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on store_popup_settings from anon; end if; end $$;
do $$ begin if exists (select 1 from pg_roles where rolname = 'authenticated') then revoke all on store_popup_settings from authenticated; end if; end $$;

alter table store_popups
  drop constraint if exists store_popups_trigger_type_check,
  add constraint store_popups_trigger_type_check check (trigger_type in ('delay', 'product_idle', 'scroll', 'idle', 'exit', 'views', 'added', 'cart', 'search_empty', 'event'));
alter table store_popups
  add column if not exists event_name text not null default '',
  add column if not exists event_count int not null default 1,
  add column if not exists event_not text not null default '',
  add column if not exists event_product text not null default '';
