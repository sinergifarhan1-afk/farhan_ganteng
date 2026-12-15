# Reglow Store

Toko online Reglow untuk **reglowindonesia.com**, dibangun dengan Next.js dan Supabase, lalu dideploy ke Vercel.

- Desain: `docs/superpowers/specs/2026-12-15-reglow-store-design.md`
- Rencana kerja: `docs/superpowers/plans/`

## Setup lokal

```bash
npm install --legacy-peer-deps
cp .env.example .env.local   # isi kunci Supabase
npm run dev
```

- Toko: http://localhost:3000
- Admin: http://localhost:3000/admin

## Tes

```bash
npm test
```

Tes database memakai PGlite, yaitu Postgres yang berjalan di dalam proses, dengan file migrasi yang sama dengan Supabase. Docker tidak diperlukan.

## Kunci rahasia

Isi semua kunci di **Vercel → Project → Settings → Environment Variables**. Jangan masukkan kunci ke Git.

`SUPABASE_SERVICE_ROLE_KEY` hanya dipakai di kode server, yaitu file yang diawali `import "server-only"`.

## Uji coba lokal tanpa Supabase

```bash
npm run db:dev          # Postgres lokal (PGlite) di :5433, berisi 129 produk dari fixture
npm run mock:supabase   # tiruan Supabase Auth + Storage di :54321
# .env.local:
# DATABASE_URL=postgres://postgres@127.0.0.1:5433/postgres
# NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
# NEXT_PUBLIC_SUPABASE_ANON_KEY=anon-test
# SUPABASE_SERVICE_ROLE_KEY=service-test
# ADMIN_EMAILS=admin@example.com
npm run build && npm start   # login admin@example.com / rahasia123
```

## Admin

- Masuk di `/admin/login` dengan akun Supabase Auth yang emailnya tercantum di `ADMIN_EMAILS`.
- **Impor dari Shopee:**
  - Unggah 3 file Mass Update, klik **Pratinjau**, lalu **Impor**.
  - Foto diunduh bertahap otomatis. Kalau terputus, klik "Lanjutkan unduh foto".
  - Impor ulang tidak mengubah rating, terjual, label manual, atau status Live.
- Setiap kali menyimpan, toko langsung diperbarui.
