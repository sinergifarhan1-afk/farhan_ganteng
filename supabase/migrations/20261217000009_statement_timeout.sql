-- Batas waktu query untuk role aplikasi (postgres, lewat pooler Supavisor mode transaksi).
-- Seluruh situs berbagi sedikit koneksi pooler. Kalau fungsi serverless berhenti di tengah query
-- (setelah PARSE, sebelum BIND/SYNC), koneksi pooler tertahan sampai statement_timeout. Bawaan 2 menit
-- membuat seluruh toko menggantung 2 menit; 20 detik membatasi dampaknya.
-- Catatan: berlaku juga untuk SQL editor Supabase dengan user postgres.
alter role postgres set statement_timeout = '20s';
