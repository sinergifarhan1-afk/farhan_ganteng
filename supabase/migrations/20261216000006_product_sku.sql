-- Kode SKU produk (master "Nama SKU Reglow (perpack)"), dipisah spasi untuk paket. Varian punya SKU sendiri.
alter table products add column sku text;
