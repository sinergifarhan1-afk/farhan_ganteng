-- Chat pembeli <-> admin toko. Pembeli memegang token rahasia (di browser); yang disimpan hanya hash-nya.
-- Kode juga membuat tabel ini otomatis bila belum ada (ensureChatTables). Hanya server (service role).
create table if not exists chat_threads (
  id bigint generated always as identity primary key,
  token_hash text not null unique,
  site text not null default 'reglow',
  name text not null,
  phone text not null,
  last_text text not null default '',
  last_at timestamptz not null default now(),
  unread_admin int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists chat_threads_last on chat_threads (last_at desc);

create table if not exists chat_messages (
  id bigint generated always as identity primary key,
  thread_id bigint not null references chat_threads on delete cascade,
  sender text not null check (sender in ('customer', 'admin')),
  text text not null,
  product_slug text,
  admin_email text,
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_thread on chat_messages (thread_id, id);

alter table chat_threads enable row level security;
alter table chat_messages enable row level security;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on chat_threads, chat_messages from anon, authenticated';
  end if;
end $$;
