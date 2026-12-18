-- Stok dipotong saat pesanan dibuat dan dikembalikan bila pesanan gagal/kedaluwarsa.
-- {"held": [{"t":"p"|"v","id":..,"qty":..}], "at": "..."} selama stok dipotong; "released" setelah dikembalikan.
alter table orders add column if not exists stock_hold jsonb;
create index if not exists orders_stock_hold_pending on orders (id) where payment_status = 'pending' and stock_hold ? 'held';
