-- Komentar live, penonton, dan blokir dipisah per toko (sebelumnya satu untuk semua toko).
alter table live_messages add column if not exists store_id text not null default 'reglow';
alter table live_viewers add column if not exists store_id text not null default 'reglow';
alter table live_viewers drop constraint if exists live_viewers_pkey;
alter table live_viewers add primary key (store_id, id);
alter table live_blocked add column if not exists store_id text not null default 'reglow';
alter table live_blocked drop constraint if exists live_blocked_pkey;
alter table live_blocked add primary key (store_id, who);
create index if not exists live_messages_store_session on live_messages (store_id, session, id desc);
