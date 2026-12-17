-- Jumlah "Membantu" per ulasan (tombol 👍 di halaman Penilaian & Ulasan).
-- Kode juga membuat kolom ini otomatis bila belum ada (ensureMultiStore di lib/store/schema.ts).
alter table reviews add column if not exists helpful int not null default 0;
