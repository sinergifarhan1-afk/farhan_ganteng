-- Status pengiriman order website ke SCS (lib/scs/push.ts). Tabel sendiri: tabel orders tidak diubah.
create table if not exists scs_orders (
  order_id bigint primary key references orders(id) on delete cascade,
  state text not null default 'sending' check (state in ('sending', 'sent', 'retry', 'rejected', 'failed')),
  tries int not null default 0,
  first_at timestamptz not null default now(),
  claimed_at timestamptz not null default now(),
  next_at timestamptz,
  sent_at timestamptz,
  scs_status text not null default '',
  error text not null default ''
);
alter table scs_orders enable row level security;
revoke all on scs_orders from anon, authenticated;
