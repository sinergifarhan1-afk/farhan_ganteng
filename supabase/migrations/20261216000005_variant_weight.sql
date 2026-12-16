-- Berat per varian (gram). Null = pakai berat produk, lalu weight_default x jumlah produk di SKU.
alter table product_variants add column weight int check (weight is null or weight >= 0);
