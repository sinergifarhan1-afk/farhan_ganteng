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
