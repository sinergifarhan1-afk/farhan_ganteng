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

## Beberapa toko dari satu kode

Satu repo dan satu database Supabase dipakai beberapa toko. Tiap deploy memilih tokonya lewat env `STORE_ID`
(daftar toko di `lib/store/site.ts`):

| `STORE_ID` | Domain | Brand yang tampil | Awalan order |
|---|---|---|---|
| `reglow` (default) | reglowindonesia.com | Reglow | `RGI` |
| `ceritacantikku` | bydokshin.com (ceritacantikku.com redirect ke sini) | Reglow + Amura | `CCK` |
| `mybeautyspace` | mybeautyspace.id | Reglow + Amura + Purela | `MBS` |

`SITE_URL` tiap project Vercel harus sama dengan domain utamanya (project ceritacantikku: `https://bydokshin.com`), karena dipakai untuk URL notifikasi Midtrans dan halaman terima kasih.

- **Dipakai bersama:** produk, harga, voucher, berat default, moderasi komentar, kunci checkout, akun admin.
- **Per toko:** brand yang tampil, identitas & tampilan (Pengaturan Toko di `/admin` domain itu), Meta Pixel, awalan kode order.
- Produk punya kolom `brand` (dipilih di form produk dan saat impor Shopee). Impor file Amura hanya men-draft produk Amura.
- Tampilan mybeautyspace.id ada di `public/store/tema-space.css` dan bagian "Tema space" di `public/store/toko.js`. Foto produknya memakai cover katalog, sama seperti toko lain.
- Scan Wajah (`#/scan`, hanya mybeautyspace.id) ada di `public/store/scan/`. Analisis berjalan di HP pembeli; foto tidak dikirim ke server. Produk yang boleh direkomendasikan dan kecocokannya diatur di `lib/store/scan-products.ts`.
- Daftar Order bisa disaring per toko.
- Simpan di admin satu domain langsung memperbarui toko itu; toko lain menyusul dalam beberapa menit (cache).
- Sesi Live (produk yang dipin dan komentar) masih dipakai bersama.

## Checkout (Fase 2)

Halaman: `/checkout` (dibuka dari keranjang toko lewat `?rg_items=id:qty,...`) dan `/terima-kasih?order=KODE`.
Tampilannya memakai `public/checkout/rgcs.*` dan `rgct.*` dari plugin Reglow Checkout 1.14.0 apa adanya.

Endpoint (bentuk JSON sama dengan REST plugin):

| Endpoint | Fungsi |
|---|---|
| `GET /api/checkout/districts?q=` | cari kecamatan (RajaOngkir/Lincah) |
| `POST /api/checkout/rates` | ongkir, dihitung di server |
| `POST /api/checkout/order` | buat order (COD atau Midtrans Snap) |
| `GET /api/checkout/order-status?code=` | status untuk halaman terima kasih |
| `POST /api/checkout/midtrans-notify` | notifikasi Midtrans (signature + cek ulang status) |
| `POST /api/checkout/lincah-webhook` | update pengiriman Lincah (header secret) |

Kunci Midtrans, RajaOngkir, dan Lincah bisa diisi di **Admin → Pengaturan Checkout** (disimpan di tabel
`secrets`, hanya server yang bisa membaca) atau di Vercel; nilai di Vercel selalu menang.
Environment Variables di Vercel (Production + Preview): `SITE_URL`, `MIDTRANS_PRODUCTION` (`yes`/`no`),
`MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `RAJAONGKIR_API_KEY`, dan bila memakai Lincah:
`LINCAH_API_TOKEN`, `LINCAH_PARTNER_ID`, `LINCAH_WEBHOOK_SECRET`. Setelah mengubah env, deploy ulang.

Pengaturan non-rahasia ada di **Admin → Pengaturan Checkout** (penyedia ongkir, origin gudang, kurir,
COD, biaya layanan, metode Midtrans, WhatsApp admin). Voucher diambil dari **Pengaturan Toko → Voucher**.

Catatan:
- Kode order berawalan `RGI` supaya tidak bentrok dengan order `RGL` dari reglowofficial.com di akun
  Midtrans yang sama. URL notifikasi dikirim per transaksi (`X-Append-Notification`), jadi pengaturan
  dashboard Midtrans tidak perlu diubah.
- Tanpa kunci Midtrans, checkout tetap bisa COD saja.
- Order dikelola di **Admin → Order**: cek status Midtrans, isi resi manual, atau kirim lewat Lincah.

Cara uji: tambah produk ke keranjang → Checkout → isi alamat (cari kecamatan) → pilih kurir →
pilih COD → Buat Pesanan → halaman terima kasih → order muncul di Admin → Order.
