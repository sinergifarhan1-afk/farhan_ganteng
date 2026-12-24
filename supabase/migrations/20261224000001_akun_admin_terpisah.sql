-- Akun admin terpisah per toko (seperti reglowindonesia.com dan reglowofficial.com).
-- Satu baris per (toko, email). Akun lama disalin ke setiap toko yang dicentang di kolom stores
-- (kosong = semua toko), lalu kolom stores dihapus.
alter table admin_users add column if not exists store_id text not null default 'reglow';
alter table admin_users drop constraint if exists admin_users_pkey;
do $$
begin
  if exists (select 1 from information_schema.columns where table_name = 'admin_users' and column_name = 'stores') then
    insert into admin_users (store_id, email, role, created_at, updated_at)
    select s.id, a.email, a.role, a.created_at, a.updated_at
      from admin_users a cross join (values ('ceritacantikku'), ('mybeautyspace')) s(id)
     where a.store_id = 'reglow' and (a.stores is null or cardinality(a.stores) = 0 or s.id = any(a.stores));
    delete from admin_users where store_id = 'reglow' and stores is not null and cardinality(stores) > 0 and not ('reglow' = any(stores));
    alter table admin_users drop column stores;
  end if;
end $$;
alter table admin_users add primary key (store_id, email);
