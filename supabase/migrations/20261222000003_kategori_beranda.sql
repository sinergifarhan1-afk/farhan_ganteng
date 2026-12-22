-- Banner kategori dan tanda "tampil di beranda" (blok banner + etalase produk di beranda toko).
alter table categories add column if not exists banner text;
alter table categories add column if not exists home boolean not null default false;
