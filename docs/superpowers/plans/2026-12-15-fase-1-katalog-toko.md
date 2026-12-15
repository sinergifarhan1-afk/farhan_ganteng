# Fase 1 — Fondasi, Katalog & Tampilan Toko (Next.js + Supabase): Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Toko Reglow berjalan di Vercel dengan data produk asli dari Shopee, dan admin bisa mengelola produk, kategori, rutinitas, ulasan, pengaturan, serta impor.

**Architecture:**
- Next.js App Router. Data di Supabase Postgres (RLS: publik hanya membaca), foto di Supabase Storage, login admin lewat Supabase Auth.
- Halaman `/` merender JSON `#rgt-data`, lalu memuat `toko.js` dan `toko.css` lama.
- Logika domain berupa fungsi murni di `lib/`, diporting dari Laravel Fase 1 (`/home/claude/reglow-app`).

**Tech Stack:**
- Next.js (stabil terbaru), TypeScript, Vitest, PGlite (tes database).
- `@supabase/supabase-js` dan `@supabase/ssr`.
- Tailwind dan shadcn/ui.
- `fflate` + `fast-xml-parser` (xlsx), `papaparse` (CSV).
- Playwright untuk cek visual.

**Spec:** `docs/superpowers/specs/2026-12-15-reglow-store-design.md`

**Fase berikutnya** (plan terpisah): Fase 2 Checkout/Midtrans/ongkir/order, Fase 3 Live + komentar Realtime + Sesi Live, Fase 4 Meta Pixel/CAPI.

## Global Constraints

- Sumber acuan perilaku:
  - `/home/claude/reglow-toko/` dan `/home/claude/rgc-src/reglow-checkout/`, yaitu plugin lama.
  - `/home/claude/reglow-app/`, yaitu port Laravel yang sudah dites. Logika dan tesnya disalin dari sini.
- Rahasia hanya di env. `SUPABASE_SERVICE_ROLE_KEY` hanya boleh diimpor dari file yang diawali `import 'server-only'`.
- RLS aktif di semua tabel.
  - Policy `select` untuk `anon`: produk `status='publish'`, kategori, varian, gambar, rutinitas, ulasan, dan settings yang bukan rahasia.
  - Tidak ada policy tulis untuk `anon` maupun `authenticated`.
- Teks UI bahasa Indonesia, kode bahasa Inggris. Uang dalam integer rupiah.
- Tidak ada data buatan: rating/terjual default 0. `badge_all` default `Mall`.
- `stock === 0` disembunyikan dari toko; `stock === null` berarti tidak dibatasi.
- Bentuk payload `#rgt-data` sama persis dengan `RGT_Front::data` dan `StorePayload` Laravel.

## Review Focus

1. **Impor ulang** tidak menggandakan produk/varian/gambar. Dites di Task 4.
2. **Entitas HTML** (`&#038;`) di nama, dan JSON aman dari `</script>`. Dites di Task 2 dan Task 6.
3. **xlsx salah atau kurang** ditolak dengan pesan jelas. Dites di Task 3.
4. **Foto Shopee gagal diunduh**: produk tetap ada, foto dilewati. Dites di Task 4.
5. **Kunci anon** tidak bisa menulis ke tabel mana pun, dan tidak bisa membaca produk draft. Dites di Task 2 dengan PGlite + RLS.

---

## File Structure

```
supabase/migrations/20261215000001_catalog.sql   # tabel, index, RLS, bucket
lib/text.ts                     # plain()
lib/catalog/xlsx.ts             # readXlsxRows()
lib/catalog/builder.ts          # buildCatalog(), skuTokens(), isBundle(), bpom()
lib/catalog/importer.ts         # importCatalog(db, built)
lib/catalog/images.ts           # downloadPendingImages(db, storage, limit)
lib/catalog/stats.ts            # parseCount(), importStats(db, csv)
lib/store/product.ts            # toStoreProduct()
lib/store/payload.ts            # buildStorePayload(db)
lib/config.ts                   # categories, skuSeries, concerns, skinTypes, times, defaults (salin config/reglow.php)
lib/db/types.ts                 # tipe baris tabel
lib/db/server.ts                # client service role (server-only)
lib/settings.ts                 # getSetting(), putSetting()
app/page.tsx                    # toko
app/admin/(auth)/login/page.tsx
app/admin/(panel)/layout.tsx    # cek sesi + ADMIN_EMAILS
app/admin/(panel)/produk/…, kategori/…, rutinitas/…, ulasan/…, impor/…, pengaturan/…
app/api/admin/…/route.ts        # server action / route untuk tulis
public/store/toko.js, toko.css
tests/** (Vitest), tests/fixtures/** (salin dari reglow-app/tests/fixtures)
```

---

### Task 1: Kerangka Next.js, tes, repo

**Files:** proyek Next.js di `/home/claude/reglow-next`, `vitest.config.ts`, `.env.example`, `README.md`, `tests/smoke.test.ts`

**Interfaces:**
- Produces: `npm test` menjalankan Vitest; `npm run build` lolos.
- `.env.example` berisi: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAILS`, `MIDTRANS_*`, `RAJAONGKIR_API_KEY`, `LINCAH_*`, `YOUTUBE_API_KEY`.

- [ ] **Step 1:** Buat proyek dengan `npx create-next-app@latest` (TypeScript, App Router, Tailwind, ESLint, tanpa src/). Pasang `vitest`, `@electric-sql/pglite`, `@supabase/supabase-js`, `@supabase/ssr`, `server-only`, `fflate`, `fast-xml-parser`, `papaparse`. Lalu `npx shadcn@latest init`.
- [ ] **Step 2:** Tulis `tests/smoke.test.ts`: `expect(plain('A &#038; B')).toBe('A & B')`. Jalankan `npm test`. Expected: FAIL (modul tidak ada).
- [ ] **Step 3:** Implementasikan `lib/text.ts` `plain(s: string | null | undefined): string`.
- [ ] **Step 4:** Jalankan `npm test`. Expected: PASS. `npm run build`: sukses.
- [ ] **Step 5:** Tulis README (setup, env, tes). `git init`, commit `chore: kerangka Next.js + Vitest`.

### Task 2: Skema Supabase, RLS, bentuk produk

**Files:** `supabase/migrations/20261215000001_catalog.sql`, `lib/db/types.ts`, `lib/store/product.ts`, `lib/config.ts`, `lib/settings.ts`, `tests/db/harness.ts`, `tests/db/rls.test.ts`, `tests/store/product.test.ts`

**Interfaces:**
- Produces:
  - Tabel seperti skema Laravel (`/home/claude/reglow-app/database/migrations/*`), dengan tipe Postgres. `products.badges` bertipe `text[]`; `settings.value` bertipe `jsonb`.
  - `bucket public-media` dibuat lewat `insert into storage.buckets` hanya kalau schema `storage` ada.
  - `toStoreProduct(row: ProductWithRelations, badgeAll: string, now: Date, mediaUrl: (path: string) => string): StoreProduct`. Kuncinya sama dengan `Product::toStoreArray()` Laravel. `rgc_id` varian = `'shp-'+shopee_variation_id`.
  - `tests/db/harness.ts`: `createTestDb(): Promise<PGlite>` membuat role `anon`/`authenticated`/`service_role`, lalu menjalankan migrasi.
  - `getSetting(db, key)` dan `putSetting(db, key, value)`, dengan fallback ke `config.defaults`.

- [ ] **Step 1: Tulis tes gagal.**
  - Port 6 tes dari `/home/claude/reglow-app/tests/Unit/ProductStoreArrayTest.php` ke `tests/store/product.test.ts`, dengan nilai yang sama: badge Mall di depan tanpa dobel, flash sale yang sudah lewat → 0/'', flash sale aktif dalam ms, entitas didekode, varian/kategori/gambar/stok null.
  - Tambah `tests/db/rls.test.ts`. Dengan `set role anon`:
    - `select` produk draft → 0 baris;
    - `insert into products` → error `permission denied` atau `row-level security`;
    - `update settings` → error.
- [ ] **Step 2:** Jalankan `npm test`. Expected: FAIL.
- [ ] **Step 3:** Tulis migrasi, `types.ts`, `product.ts`, `config.ts` (salin dari `/home/claude/reglow-app/config/reglow.php`), dan `settings.ts`.
- [ ] **Step 4:** Jalankan `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: skema katalog Supabase dengan RLS`.

### Task 3: xlsx reader & CatalogBuilder

**Files:** `lib/catalog/xlsx.ts`, `lib/catalog/builder.ts`, `tests/fixtures/shopee/{basic,sales,media}.xlsx`, `tests/fixtures/stats.csv`, `tests/catalog/builder.test.ts`

**Interfaces:**
- Produces:
  - `readXlsxRows(buf: Uint8Array): string[][]` (sheet pertama).
  - `catalogKind(rows): 'basic'|'sales'|'media'|null`.
  - `buildCatalog(files: {name: string, data: Uint8Array}[]): BuiltProduct[]`.
  - Kesalahan dilempar sebagai `CatalogError` dengan pesan `File Mass Update tidak dikenali: <nama>` atau `File Informasi … belum diunggah.`
  - `BuiltProduct = {shopee_id, name, description, price, stock, bpom, categories, badges, images, variants[{name, price, sku, shopee_variation_id, stock}], sort}`.
  - Port dari `/home/claude/reglow-app/app/Services/Shopee/CatalogBuilder.php`.

- [ ] **Step 1:** Salin fixtures. Port 7 tes dari `/home/claude/reglow-app/tests/Unit/CatalogBuilderTest.php` ke `tests/catalog/builder.test.ts`: 129 produk; tidak ada "TIDAK UNTUK DIJUAL"; urutan file bebas; bundel `paket-hemat` dengan BPOM ''; bentuk data; file kurang; file bukan xlsx.
- [ ] **Step 2:** Jalankan. Expected: FAIL.
- [ ] **Step 3:** Implementasikan.
- [ ] **Step 4:** Jalankan. Expected: PASS (129).
- [ ] **Step 5:** Commit `feat: pembangun katalog dari Shopee Mass Update`.

### Task 4: Impor ke database + unduh foto bertahap

**Files:** `lib/catalog/importer.ts`, `lib/catalog/images.ts`, `tests/catalog/importer.test.ts`

**Interfaces:**
- Consumes: `buildCatalog` (Task 3), harness PGlite (Task 2).
- Produces:
  - `importCatalog(sql: Sql, built: BuiltProduct[]): Promise<{created, updated, drafted, errors: string[]}>`. `Sql` adalah antarmuka query tipis `(text, params) => rows` supaya PGlite dan Postgres Supabase bisa dipakai.
  - Aturan sama dengan `CatalogImporter.php`:
    - produk dicocokkan lewat `shopee_id`;
    - varian bernama disimpan sebagai baris varian; varian tunggal tanpa nama → `products.rgc_id='shp-…'`;
    - nama varian kosong → 'Standar'; varian yang hilang dihapus;
    - produk yang tidak ada di impor → draft;
    - rating/sold/live/badge manual dipertahankan, Clearance disinkron;
    - `bpom` manual dipertahankan kalau hasil build kosong.
  - URL foto baru disimpan sebagai baris `product_images` dengan `path = null` dan `src_url` (antrian).
  - `downloadPendingImages(sql, upload: (path, bytes, type) => Promise<void>, fetchFn, limit = 20): Promise<{done, failed, remaining}>`. Foto gagal ditandai `failed_at` dan tidak dicoba lebih dari 2×.

- [ ] **Step 1:** Port tes dari `/home/claude/reglow-app/tests/Feature/CatalogImporterTest.php`: impor 2× tanpa duplikat; antrian foto sekali per URL; draft dan field manual; varian dihapus; varian tunggal tanpa nama; foto 404; foto sukses tersimpan. Pakai PGlite dan `fetchFn` palsu.
- [ ] **Step 2:** Jalankan. Expected: FAIL.
- [ ] **Step 3:** Implementasikan. Satu transaksi per produk. Slug unik dari nama, maksimal 80 karakter.
- [ ] **Step 4:** Jalankan. Expected: PASS.
- [ ] **Step 5:** Commit `feat: impor katalog ke Supabase + antrian foto`.

### Task 5: CSV rating & terjual

**Files:** `lib/catalog/stats.ts`, `tests/catalog/stats.test.ts`

**Interfaces:** `parseCount(s: string): number`. `importStats(sql, csvText): Promise<{matched: number, missing: string[]}>`; kalau kolom `kode_produk` tidak ada, lempar error.

- [ ] **Step 1:** Port 4 tes dari `StatsCsvImporterTest.php`. Kasus parse: `1,2RB`→1200, `10RB+`→10000, `1,5JT`→1500000, `350`, `''`→0, `abc`→0. Fixture: 110 cocok, dan `42057550175` → rating 4.9, terjual 10000. Rating dengan koma. Kolom hilang.
- [ ] **Step 2:** Jalankan. Expected: FAIL.
- [ ] **Step 3:** Implementasikan.
- [ ] **Step 4:** Jalankan. Expected: PASS.
- [ ] **Step 5:** Commit.

### Task 6: Halaman toko

**Files:** `lib/store/payload.ts`, `app/page.tsx`, `public/store/toko.js`, `public/store/toko.css` (salin dari `/home/claude/reglow-toko/assets/`), `tests/store/payload.test.ts`

**Interfaces:**
- Consumes: `toStoreProduct`, `getSetting`.
- Produces: `buildStorePayload(sql, opts: {baseUrl, mediaUrl, now}): Promise<StorePayload>`. Kuncinya sama dengan `StorePayload.php`:
  - `checkout_url = baseUrl + '/checkout'`;
  - live `source: 'video'` tanpa endpoint sampai Fase 3;
  - voucher yang kedaluwarsa dibuang;
  - kategori dihitung ulang tanpa produk stok 0 atau draft.
  - `app/page.tsx` merender `<script type="application/json" id="rgt-data">`. JSON di-escape: `<` jadi `<`.
  - `export const revalidate = 60`. Admin memanggil `revalidatePath('/')` setelah menyimpan.

- [ ] **Step 1:** Port 6 tes dari `StorePageTest.php` ke `payload.test.ts`: produk habis disembunyikan; escape `</script>` (lewat fungsi `serializePayload`); draft; hitungan kategori; kunci payload; voucher kedaluwarsa.
- [ ] **Step 2:** Jalankan. Expected: FAIL.
- [ ] **Step 3:** Implementasikan.
- [ ] **Step 4:** Jalankan. Expected: PASS. Lalu `npm run build && npm start` dengan Supabase lokal digantikan data seed, dan ambil screenshot Playwright 414×896. Expected: header cover, badge Mall, kartu produk, dan 0 error JS.
- [ ] **Step 5:** Commit `feat: halaman toko`.

### Task 7: Panel admin

**Files:** `app/admin/**`, `lib/admin/auth.ts`, `lib/admin/actions/*.ts`, `tests/admin/*.test.ts`

**Interfaces:**
- Consumes: semua lib di atas.
- Produces:
  - `requireAdmin(): Promise<{email}>`: sesi Supabase Auth valid dan email ada di `ADMIN_EMAILS` (dipisah koma, case-insensitive). Kalau tidak, redirect ke `/admin/login`.
  - Server action tulis untuk produk, kategori, rutinitas, ulasan, dan pengaturan. Setiap action memanggil `requireAdmin()` dulu, lalu `revalidatePath('/')`.
  - Validasi dengan `zod`. Skema form sama dengan form Filament Laravel (`/home/claude/reglow-app/app/Filament/**`).
  - Halaman Impor:
    - unggah 3 xlsx → pratinjau `"N produk, V varian, K kategori siap diimpor."` → konfirmasi → impor;
    - setelah itu loop `downloadPendingImages` per batch dengan progress bar;
    - unggah CSV rating.

- [ ] **Step 1: Tulis tes gagal** (Vitest, memanggil fungsi action dengan `requireAdmin` palsu dan PGlite):
  - `requireAdmin` menolak email yang tidak ada di daftar;
  - simpan produk + 2 varian (urutan dipertahankan);
  - simpan pengaturan voucher → kode jadi huruf besar dan tersimpan terstruktur;
  - action impor dengan 3 fixture → 129 produk;
  - action tanpa sesi admin → melempar error.
- [ ] **Step 2:** Jalankan. Expected: FAIL.
- [ ] **Step 3:** Implementasikan halaman dan action dengan shadcn/ui. Navigasi: Produk, Kategori, Rutinitas, Ulasan, Impor dari Shopee, Pengaturan Toko.
- [ ] **Step 4:** Jalankan `npm test` dan `npm run build`. Expected: PASS. Cek Playwright: login → buka setiap halaman → tidak ada halaman kosong, 0 error JS.
- [ ] **Step 5:** Commit `feat: panel admin`.

### Task 8: Supabase + Vercel + domain

**Butuh akses dari Rene:** GitHub terhubung, akun Vercel, dan izin membuat project Supabase.

- [ ] **Step 1:** Buat project Supabase `reglow-store` (ap-southeast-1). Sebelum dibuat, minta konfirmasi Rene soal biaya. Terapkan migrasi, lalu `get_advisors` (security). Expected: tidak ada peringatan RLS.
- [ ] **Step 2:** Push repo ke GitHub `reglow-store` (private), lalu hubungkan ke Vercel. Rene mengisi env di Vercel. Yang mengisi `SUPABASE_SERVICE_ROLE_KEY` adalah Rene, bukan lewat chat.
- [ ] **Step 3:** Buat akun admin di Supabase Auth. Rene memasukkan password sendiri lewat link undangan.
- [ ] **Step 4:** Tambahkan domain reglowindonesia.com di Vercel. Ubah DNS di Hostinger: A `@` → IP Vercel, CNAME `www` → `cname.vercel-dns.com`. Konfirmasi ke Rene dulu, karena domain ini sekarang mengarah ke 159.223.92.26.
- [ ] **Step 5:** Impor 3 file Shopee dan CSV lewat admin produksi; foto diunduh lewat batch. Cek: toko tampil dengan foto asli, dan axe 0 pelanggaran.
