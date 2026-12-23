-- Biaya lainnya (Rp) per order, berlaku untuk COD dan transfer (Pengaturan Checkout → Biaya lainnya).
alter table orders add column if not exists other_fee bigint not null default 0;
