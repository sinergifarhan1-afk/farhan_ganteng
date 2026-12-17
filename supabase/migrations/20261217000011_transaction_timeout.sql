-- Pengaman koneksi pooler yang macet (role aplikasi postgres, Supavisor mode transaksi).
-- statement_timeout tidak menghitung waktu menunggu klien: kalau fungsi serverless berhenti di tengah
-- protokol (setelah PARSE, sebelum SYNC), backend tetap "active / ClientRead" berapa pun lamanya dan
-- menahan koneksi pooler. Akibatnya endpoint lain (mis. /api/live/status → pop-up Live) ikut antre.
-- transaction_timeout (PostgreSQL 17) memutus sesi seperti itu setelah 60 detik.
-- Catatan: berlaku juga untuk SQL editor Supabase dengan user postgres.
alter role postgres set transaction_timeout = '60s';
