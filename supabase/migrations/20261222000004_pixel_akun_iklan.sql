-- ID akun iklan Meta pemilik tiap Pixel: Purchase hanya dikirim ke Pixel akun iklan yang diklik pembeli.
alter table meta_pixels add column if not exists ad_account_id text;
