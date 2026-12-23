-- Judul singkat produk untuk toko (kosong = pakai nama lengkap). Impor Shopee hanya menimpa name, bukan title.
alter table products add column if not exists title text;
