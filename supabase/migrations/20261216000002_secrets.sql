-- Kunci API checkout yang diisi lewat admin. Hanya server (service role) yang bisa membaca.
create table secrets (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table secrets enable row level security;
revoke all on secrets from anon, authenticated;
