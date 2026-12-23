-- Akun admin dibatasi per toko. stores kosong/null = boleh ke semua toko (akun lama tetap bisa masuk).
alter table admin_users add column if not exists stores text[];
