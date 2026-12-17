-- Akun admin dengan role (superadmin, supervisor, cs). Email di env ADMIN_EMAILS selalu superadmin
-- dan tidak disimpan di sini. Kode juga membuat tabel ini otomatis bila belum ada (ensureAdminUsersTable).
create table if not exists admin_users (
  email text primary key check (email = lower(email)),
  role text not null check (role in ('superadmin', 'supervisor', 'cs')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table admin_users enable row level security;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then execute 'revoke all on admin_users from anon, authenticated'; end if;
end $$;
