-- Fase 3: komentar live di website, blokir, dan penonton. Hanya server (service role).
create table live_messages (
  id bigint generated always as identity primary key,
  session text not null default '',
  name text not null,
  text text not null,
  role text not null default 'viewer' check (role in ('viewer', 'host')),
  who text not null default '',
  created_at timestamptz not null default now()
);
create index live_messages_session on live_messages (session, id desc);
create index live_messages_who on live_messages (who) where who <> '';

create table live_blocked (
  who text primary key,
  created_at timestamptz not null default now()
);

create table live_viewers (
  id text primary key,
  seen_at timestamptz not null
);
create index live_viewers_seen on live_viewers (seen_at);

alter table live_messages enable row level security;
alter table live_blocked enable row level security;
alter table live_viewers enable row level security;
revoke all on live_messages, live_blocked, live_viewers from anon, authenticated;
