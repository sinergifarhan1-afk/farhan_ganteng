-- Info pembayaran Virtual Account (nomor VA, bank, batas bayar) dari Midtrans Core API,
-- supaya halaman pembayaran toko bisa menampilkan nomor VA. Kode juga membuat kolom ini otomatis bila belum ada.
alter table orders add column if not exists payment_info jsonb not null default '{}';
