-- Penanda follow up akses akun pelanggan oleh CS (dashboard Follow Up Akun).
-- Kode juga menambah kolom ini otomatis bila belum ada (lib/customer/followup.ts).
alter table orders add column if not exists access_sent_at timestamptz;
