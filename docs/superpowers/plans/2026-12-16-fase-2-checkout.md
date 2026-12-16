# Fase 2: Checkout, Pembayaran, Ongkir, Order — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pembeli bisa checkout di reglowindonesia.com (COD atau Midtrans Snap, ongkir RajaOngkir/Lincah), melihat status pesanan, dan admin mengelola order di `/admin/order`.

**Architecture:** Sama seperti Fase 1: tampilan lama dipakai apa adanya. `rgcs.js/rgcs.css` (checkout) dan `rgct.js/rgct.css` (terima kasih) dari plugin Reglow Checkout 1.14.0 disalin ke `public/checkout/`. Halaman Next.js merender markup shortcode PHP sebagai JSX dan mengisi `window.RGCS_CONFIG` / `window.RGCT_CONFIG`. Endpoint REST plugin (`/districts`, `/rates`, `/order`, `/order-status`, `/midtrans-notify`, `/lincah-webhook`) dibuat ulang sebagai route handler di `/api/checkout/*` dengan bentuk JSON yang sama. Semua harga dihitung ulang di server dari database. Logika (harga, voucher, paket, ETA, status Midtrans) berupa fungsi murni di `lib/checkout/` yang dites; HTTP ke Midtrans/RajaOngkir/Lincah lewat `fetch` yang bisa diganti di tes.

**Tech Stack:** Next.js 16 (App Router, route handlers), TypeScript, postgres.js / PGlite (tes), zod, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-15-reglow-store-design.md` (§5.6 Checkout, §6 Order, §10 Keputusan Fase 2). Acuan perilaku: plugin `reglow-checkout` 1.14.0 (`class-rgc-settings.php`, `class-rgc-rest.php`, `class-rgc-orders.php`, `class-rgc-midtrans.php`, `class-rgc-rajaongkir.php`, `class-rgc-lincah.php`, `class-rgc-shopee.php`, `class-rgc-thankyou.php`, `class-rgc-admin.php`) dan `reglow-toko/includes/class-rgt-checkout.php`.

## Global Constraints

- Harga final, voucher, ongkir, biaya layanan, dan total **selalu dihitung di server**. Nilai dari browser hanya `id`, `qty`, `rate_key`, `payment_method`, dan flag lepas voucher.
- Biaya layanan **hanya COD**: `ceil((subtotal − voucher_produk + ongkir − voucher_ongkir) × persen / 100)`, default 4%.
- Kunci rahasia hanya dari env server: `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_PRODUCTION` (`yes`/`no`), `RAJAONGKIR_API_KEY`, `LINCAH_API_TOKEN`, `LINCAH_PARTNER_ID`, `LINCAH_WEBHOOK_SECRET`, `SITE_URL` (mis. `https://reglowindonesia.com`). Client key Midtrans boleh ke browser; yang lain tidak.
- Tabel order: RLS aktif, **tanpa** policy untuk anon/authenticated (hanya service role).
- Prefix kode order **`RGI`** (beda dengan `RGL` milik reglowofficial.com yang memakai akun Midtrans sama): `RGI-yymmdd-XXXXXX`.
- Notifikasi Midtrans per transaksi lewat header `X-Append-Notification: ${SITE_URL}/api/checkout/midtrans-notify`; URL di dashboard Midtrans tidak diubah.
- `public/checkout/rgcs.js`, `rgcs.css`, `rgct.js`, `rgct.css` tidak diedit.
- Bahasa antarmuka Indonesia; kode Inggris.

## Review Focus

1. Dua notifikasi Midtrans untuk order yang sama datang bersamaan → order ditandai lunas sekali, log satu kali, pengiriman Lincah dibuat paling banyak sekali.
2. Notifikasi dengan signature benar tetapi `gross_amount` ≠ total order → ditolak 400, status tidak berubah.
3. `rg_items` berisi id tak dikenal, qty 0/negatif/999, atau produk stok 0/draft → baris dibuang, qty dibatasi 50, order ditolak bila kosong.
4. Pembeli melepas voucher (`use_voucher_product: false`) → potongan 0; mengirim flag lain tidak bisa menambah potongan.
5. Voucher dengan `until` lewat (zona Jakarta) tidak dipakai di checkout walau masih tersimpan.

---

### Task 1: Skema order, cache API, dan batas request

**Files:**
- Create: `supabase/migrations/20261216000001_orders.sql`
- Create: `lib/checkout/orders.ts`
- Test: `tests/checkout/orders.test.ts`, tambah kasus di `tests/db/rls.test.ts`

**Interfaces:**
- Produces:
  - Tabel `orders` (kolom = `rgc_orders` plugin: `order_code` unique, `customer_*`, `address`, `district_code`, `district_label`, `note`, `items jsonb`, `subtotal`, `shipping_cost`, `service_fee`, `voucher_product`, `voucher_shipping`, `total`, `courier`, `courier_service`, `courier_label`, `payment_status` check in `pending|paid|cod|failed|refunded`, `payment_type`, `snap_token`, `paid_at`, `lincah_order_id`, `lincah_no_order`, `resi`, `shipping_status`, `utm jsonb`, `tracking jsonb`, `log text not null default ''`, `last_polled_at`, `created_at`, `updated_at`), index `payment_status`, `created_at`, `lincah_order_id`.
  - Tabel `api_cache (key text pk, value jsonb, expires_at timestamptz)` dan `rate_hits (bucket text, ip text, window_start timestamptz, count int, pk (bucket, ip, window_start))`. Ketiganya RLS tanpa policy publik.
  - `newOrderCode(now: Date, rand?: () => string): string` → `RGI-yymmdd-XXXXXX` (tanggal Jakarta, 6 huruf/angka besar).
  - `createOrder(db, row: NewOrder): Promise<OrderRow>`, `getOrder(db, id)`, `getOrderByCode(db, code)`, `getOrderByLincah(db, id, noOrder)`, `updateOrder(db, id, patch)`, `addLog(db, id, msg, now?)` (baris `[YYYY-MM-DD HH:mm:ss] msg\n`, waktu WIB, ditambahkan dengan `log = log || $2`).
  - `queryOrders(db, {status, search, page, perPage=30}) → {total, rows}` (cari di kode, nama, HP, resi; urut id desc) dan `orderStats(db, now) → {today, paid, cod, pending, revenue}` (30 hari; omzet = paid+cod).
  - `cacheGet<T>(db, key)`, `cacheSet(db, key, value, ttlSeconds)`, `throttle(db, bucket, ip, limit, windowSeconds): Promise<boolean>`.

- [ ] **Step 1: Tulis tes gagal** — `newOrderCode(new Date("2026-12-16T20:00:00Z"), () => "ABC123")` = `"RGI-261217-ABC123"`; create → getByCode mengembalikan baris dengan `items` array; `addLog` dua kali → dua baris berurutan; `queryOrders({search:"0812"})` menemukan berdasar HP; `orderStats` menghitung omzet hanya paid+cod; `throttle` limit 2 → true, true, false; `cacheGet` setelah kedaluwarsa → null; RLS: anon `select * from orders` gagal/0 baris.
- [ ] **Step 2: Jalankan** `npx vitest run tests/checkout/orders.test.ts tests/db/rls.test.ts` — Expected: FAIL (modul/tabel belum ada).
- [ ] **Step 3: Implementasi** migrasi + `lib/checkout/orders.ts` (memakai `Db` dari `lib/db/sql.ts`; jsonb ditulis dengan `$n::text::jsonb` seperti `putSetting`).
- [ ] **Step 4: Jalankan ulang** — Expected: PASS. Lalu `npx vitest run` — semua hijau.
- [ ] **Step 5: Commit** `feat(checkout): tabel order, cache API, batas request`.

### Task 2: Pengaturan checkout dan rahasia

**Files:**
- Modify: `lib/config.ts` (defaults), `lib/admin/settings.ts` (schema)
- Create: `lib/checkout/config.ts`, `app/admin/(panel)/pengaturan-checkout/page.tsx`, `components/admin/checkout-settings-form.tsx`
- Modify: `components/admin/nav.tsx`, `app/admin/actions.ts`
- Test: `tests/checkout/config.test.ts`

**Interfaces:**
- Produces:
  - Kunci setting baru (non-rahasia, nilai default = plugin): `shipping_provider` (`rajaongkir`|`lincah`, default `rajaongkir`), `rajaongkir_couriers` (`jne:jnt`), `rajaongkir_origin_id`, `rajaongkir_origin_label`, `lincah_sandbox` (bool, true), `lincah_sender_type` (`picked up`), `lincah_couriers`, `lincah_dimension_unit` (`mm`), `lincah_auto_ship` (true), `origin_name`, `origin_address_ref`, `origin_district_code`, `origin_district_name`, `origin_contact_name`, `origin_contact_phone`, `origin_print_name` (`Reglow Official`), `origin_print_phone`, `hide_services` (`JTR, SPS`), `cod_enabled` (true), `service_fee_percent` (4), `eta_buffer` (1), `eta_buffer_remote` (3), `eta_remote_areas` (`Papua, Maluku, Nusa Tenggara Timur`), `eta_fallback` (`1`), `midtrans_enabled_payments` (``), `midtrans_expiry_minutes` (1440), `admin_whatsapp` (``), `thankyou_wa_text` (`Halo admin, saya sudah order {kode}`).
  - `checkoutSecrets(env = process.env)` → `{midtrans:{serverKey, clientKey, production}, rajaongkirKey, lincah:{token, partnerId, webhookSecret}, siteUrl}` (server-only).
  - `getCheckoutSettings(db) → CheckoutSettings` (gabungan default + tersimpan, tipe tetap).
  - Halaman admin "Pengaturan Checkout" dengan tab Pengiriman / Pembayaran / Lainnya; kolom rahasia tidak ada, hanya keterangan status env (`Terpasang` / `Belum diisi di Vercel`). Tombol "Cari origin RajaOngkir" memanggil `/api/checkout/districts` (Task 4) untuk mengisi `rajaongkir_origin_id/label`.
- [ ] **Step 1: Tes gagal** — `getCheckoutSettings` tanpa data → `service_fee_percent` 4, `cod_enabled` true, `shipping_provider` "rajaongkir"; `saveSettings({service_fee_percent: -1})` ditolak; `saveSettings({shipping_provider:"x"})` ditolak; `checkoutSecrets({MIDTRANS_PRODUCTION:"yes"}).midtrans.production` true.
- [ ] **Step 2: Jalankan** `npx vitest run tests/checkout/config.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implementasi** (schema `.partial().strict()` diperluas; halaman memakai pola `pengaturan/page.tsx` + `connection()`; action memanggil `requireAdmin()` lalu `updateTag('store')`).
- [ ] **Step 4: Jalankan ulang + seluruh suite** — Expected: PASS.
- [ ] **Step 5: Commit** `feat(checkout): pengaturan checkout di admin`.

### Task 3: Katalog checkout, harga, voucher, paket, ETA

**Files:**
- Create: `lib/checkout/catalog.ts`, `lib/checkout/pricing.ts`
- Test: `tests/checkout/pricing.test.ts`, `tests/checkout/catalog.test.ts`

**Interfaces:**
- Consumes: `getSettings` (vouchers, weight_default), tabel produk Fase 1, `skuTokens` dari `lib/catalog/builder.ts`, `mediaUrl`.
- Produces:
  - `CheckoutProduct {id, name, price, weight, length:0, width:0, height:0, image, compare_price, catalog:true}`.
  - `checkoutProducts(db, now): Promise<Record<string, CheckoutProduct>>` — port `RGT_Checkout::products`: hanya `status='publish'` dan `stock !== 0`; harga flash bila `flash_price>0 && flash_end>now` (berlaku juga untuk varian), selain itu harga varian atau harga produk; entri produk memakai `rgc_id` bila ada, entri varian memakai `shp-<shopee_variation_id>` dengan nama `Produk - Varian`; harga 0 dibuang. Berat: `products.weight` bila >0, selain itu `weight_default × jumlah item`, jumlah item = `max(1, skuTokens(sku).length)` atau 2 bila sku berakhiran ` 2` (sku varian; untuk entri produk pakai sku varian pertama bila ada).
  - `productVouchers(settings, now)` — voucher toko bertipe `nominal|persen` yang `until` kosong atau ≥ hari ini (Jakarta). `shipVouchers(settings, now)` → `{cod:{value,min}, online:{value,min}}` dari `ongkir_cod` / `ongkir_tf` (default 0).
  - `voucherAmount(v, subtotal)`, `bestProductVoucher(vouchers, subtotal) → [amount, code]`, `serviceFee(pct, subtotal, shipping)`, `pricing({subtotal, shipping, isCod, useProd, useShip, vouchers, ship, feePercent}) → {voucher_product, voucher_code, voucher_shipping, service_fee, total}` — persis `RGC_Settings`.
  - `buildLines(products, rawItems) → {product, qty}[]` (qty integer, dibuang bila ≤0 atau id tak dikenal, digabung per id, maks 50).
  - `packageFromLines(lines, unit) → {weight_grams (min 100), value, dimensions}` dan `etaRange(etd, destLabel, {buffer, bufferRemote, remoteAreas, fallback})`, `filterHidden(rates, hideServices)`, `normalizePhone(p)`.
- [ ] **Step 1: Tes gagal** (angka dari PHP):
  - `pricing({subtotal:200000, shipping:15000, isCod:true, vouchers:[DISKON10 min 60000, DISKON20 min 150000, DISKON25 min 200000], ship:{cod:{value:10000,min:0}}, feePercent:4})` → voucher 25000 kode `DISKON25`, voucher ongkir 10000, fee `ceil((175000+5000)*0.04)=7200`, total 187200.
  - Sama tetapi `isCod:false` dan ship online `{value:20000,min:0}` → voucher ongkir 15000 (maks ongkir), fee 0, total 175000.
  - `useProd:false` → voucher_product 0.
  - persen 10 max 5000 pada 100000 → 5000.
  - `etaRange("2-3", "Kab. Jayapura, Papua", {buffer:1, bufferRemote:3, remoteAreas:"Papua, Maluku", fallback:"1"})` → `"2-6"`; `etaRange("", "Bogor", …)` → `"1-2"`; `etaRange("1","Bogor",…)` → `"1-2"`.
  - `buildLines` qty 80 → 50; id tak dikenal dibuang; id sama digabung.
  - `packageFromLines` 2× berat 200 → `weight_grams` 400; berat total 50 → 100; tanpa dimensi → `[1,1,1]`.
  - `normalizePhone("+62 812-3456")` → `"08123456"`.
  - `filterHidden` membuang service yang diawali `JTR`.
  - `checkoutProducts` (PGlite): produk stok 0 tidak ada; varian dengan flash aktif memakai harga flash; draft tidak ada; berat fallback bundel sku `KGS-SR KGS-TN` = 400 dengan `weight_default` 200.
- [ ] **Step 2: Jalankan** `npx vitest run tests/checkout` — Expected: FAIL.
- [ ] **Step 3: Implementasi** `lib/checkout/pricing.ts` (murni) dan `catalog.ts`.
- [ ] **Step 4: Jalankan ulang + seluruh suite** — Expected: PASS.
- [ ] **Step 5: Commit** `feat(checkout): harga, voucher, paket, ETA di server`.

### Task 4: Klien ongkir RajaOngkir dan Lincah

**Files:**
- Create: `lib/checkout/shipping/rajaongkir.ts`, `lib/checkout/shipping/lincah.ts`, `lib/checkout/shipping/index.ts`
- Test: `tests/checkout/shipping.test.ts`

**Interfaces:**
- Consumes: `cacheGet/cacheSet` (Task 1), `CheckoutSettings`, `checkoutSecrets`, `packageFromLines`, `filterHidden`, `etaRange` (Task 3).
- Produces:
  - `Rate {key, courier, courier_name, service, service_name, cost, etd}`; `District {code, label}`.
  - `interface ShippingProvider { searchDistricts(q): Promise<District[]>; rates(dest, pkg): Promise<Rate[]> }`, error dilempar sebagai `ShippingError(message, status)`.
  - `rajaOngkir({key, settings, db, fetch})` — port `RGC_RajaOngkir` (base `https://rajaongkir.komerce.id/api/v1`, header `key`, cari min 3 huruf, 404 → `[]`, label `ucwords(lower)`, cache tujuan 7 hari, tarif 6 jam, kurir dari `rajaongkir_couriers`, urut termurah).
  - `lincah({token, partnerId, sandbox, settings, db, fetch})` — port `RGC_Lincah` (`searchDistricts`, `rates` dengan `cost.afterDiscount/1000`, `createShipment(order, products)`, `track(id)`, `me()`); base dev/prod dari `lincah_sandbox`.
  - `shippingProvider(settings, secrets, db, fetch = globalThis.fetch): ShippingProvider` (pilih dari `shipping_provider`).
  - `getRates(provider, settings, dest, pkg, destLabel) → Rate[]` (ambil, buang layanan tersembunyi, isi `etd` dengan `etaRange`).
- [ ] **Step 1: Tes gagal** dengan `fetch` palsu: RajaOngkir mengirim `origin`, `destination`, `weight`, `courier=jne:jnt`, `price=lowest` sebagai form-urlencoded dan header `key`; respons `{data:[{code:"jne",service:"REG",cost:15000,etd:"2-3 day"}]}` → rate `{key:"jne_reg", cost:15000, etd:"2-3"}`; hasil kedua dari cache (fetch dipanggil sekali); `searchDistricts("te")` → `[]` tanpa fetch; 404 → `[]`; origin kosong → `ShippingError`. Lincah: body `/ongkir` berisi `origin.code`, `destination.code`, `isPickup`; `cost.afterDiscount 15000000` → 15000. `getRates` membuang `JTR`.
- [ ] **Step 2: Jalankan** `npx vitest run tests/checkout/shipping.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implementasi.**
- [ ] **Step 4: Jalankan ulang + seluruh suite** — Expected: PASS.
- [ ] **Step 5: Commit** `feat(checkout): klien ongkir RajaOngkir dan Lincah`.

### Task 5: Klien Midtrans

**Files:**
- Create: `lib/checkout/midtrans.ts`
- Test: `tests/checkout/midtrans.test.ts`

**Interfaces:**
- Produces:
  - `PAY_METHODS` (sama `RGC_Midtrans::all_methods`: other_qris, gopay, shopeepay, bca_va, bni_va, bri_va, echannel, permata_va, cimb_va, credit_card dengan label/group/desc).
  - `enabledMethods(settings)` (saring dengan `midtrans_enabled_payments` bila diisi; tanpa deteksi otomatis).
  - `snapBody(order, {expiryMinutes, enabledPayments, onlyPayment, finishUrl})` — item produk, `ONGKIR`, voucher bernilai negatif (`VOUCHER-PRODUCT`, `VOUCHER-SHIPPING`), `BIAYA-LAYANAN`, `customer_details` (email dihapus bila kosong), `expiry` min 15, `callbacks.finish = ${SITE_URL}/terima-kasih?order=KODE`.
  - `midtrans({serverKey, production, siteUrl, fetch})` → `{createSnap(order, method) → {token, redirect_url}, getStatus(code)}`; header `Authorization: Basic base64(serverKey + ":")` dan `X-Append-Notification`.
  - `snapJsUrl(production)`, `verifySignature(payload, serverKey)` (sha512 `order_id+status_code+gross_amount+serverKey`, timing-safe), `mapStatus(data) → paid|pending|failed|refunded`.
- [ ] **Step 1: Tes gagal** — jumlah `item_details` price×qty sama dengan `gross_amount` untuk order dengan voucher + fee; email kosong tidak dikirim; `onlyPayment:"gopay"` → `enabled_payments:["gopay"]`; signature benar → true, diubah satu karakter → false; `mapStatus({transaction_status:"capture", fraud_status:"challenge"})` → pending; `settlement` → paid; `expire` → failed; `partial_refund` → refunded; `createSnap` mengirim header `X-Append-Notification` = `https://reglowindonesia.com/api/checkout/midtrans-notify`; HTTP 400 → error dengan `error_messages`.
- [ ] **Step 2: Jalankan** — Expected: FAIL.
- [ ] **Step 3: Implementasi** (`node:crypto` untuk sha512 dan `timingSafeEqual`).
- [ ] **Step 4: Jalankan ulang + seluruh suite** — Expected: PASS.
- [ ] **Step 5: Commit** `feat(checkout): klien Midtrans Snap`.

### Task 6: Layanan order (buat, status, lunas, webhook)

**Files:**
- Create: `lib/checkout/service.ts`
- Test: `tests/checkout/service.test.ts`

**Interfaces:**
- Consumes: Task 1–5.
- Produces (semua menerima `deps: {db, now, settings, secrets, shipping, midtrans, products}` agar bisa dites):
  - `placeOrder(deps, input) → {status, body}` — port `RGC_Rest::create_order`: honeypot `website` → 400; Midtrans belum dikonfigurasi → 503 (kecuali COD aktif dan metode COD); validasi nama ≥2, HP `^08\d{7,12}$`, alamat ≥10, kecamatan, produk, kurir (pesan digabung); tarif dihitung ulang dan dicocokkan `rate_key` → 409 bila hilang; `pricing`; simpan order; log voucher; COD → status `cod`, `payment_type 'cod'`, log, respons `{success, cod:true, order_code, total}`; selain itu `createSnap` → simpan `snap_token`, log, respons `{success, order_code, token, redirect_url, total}`; gagal Snap → status `failed`, log, 502. `utm` dari `utm_* fbclid ttclid page`.
  - `orderStatus(deps, code)` — port `order_status` termasuk cek langsung ke Midtrans maksimal sekali per 10 detik (`last_polled_at`), respons tanpa alamat/HP, `pixels: []`, `image` dari `products`.
  - `markPaid(deps, order, paymentType)` — idempoten dengan `update … where id=$1 and payment_status <> 'paid' returning *`; bila baris berubah: log "Pembayaran lunas (…)". Lalu bila provider lincah + `lincah_auto_ship` → `ship`.
  - `ship(deps, order)` — hanya `paid` dan `lincah_order_id=''`; kunci dengan `update orders set lincah_order_id='…pending' where id=$1 and lincah_order_id='' returning id`; gagal → kembalikan ke `''` dan log.
  - `handleMidtransNotify(deps, payload)` dan `handleLincahWebhook(deps, payload, providedSecret)` — port `midtrans_notify`, `verify_lincah`, `lincah_webhook`.
- [ ] **Step 1: Tes gagal** (PGlite + fake shipping/midtrans):
  - COD valid → order `cod`, total sesuai `pricing`, fee >0, log berisi voucher.
  - Online → `snap_token` tersimpan, respons berisi token.
  - `rate_key` tak ada → 409; HP `12345` → 400 berisi "Nomor WhatsApp tidak valid."; honeypot → 400.
  - Dua `handleMidtransNotify` paralel dengan settlement → `payment_status` paid, log "lunas" satu kali, `createShipment` dipanggil satu kali (provider lincah).
  - gross_amount beda → 400, status tetap pending.
  - order_id tak dikenal → `{success:true, message:"ignored"}`.
  - `orderStatus` dua kali dalam 10 detik → `getStatus` dipanggil sekali.
  - Lincah webhook secret salah → 403; `order.pickup` → `shipping_status` `pickup` + resi tersimpan.
- [ ] **Step 2: Jalankan** — Expected: FAIL.
- [ ] **Step 3: Implementasi.**
- [ ] **Step 4: Jalankan ulang + seluruh suite** — Expected: PASS.
- [ ] **Step 5: Commit** `feat(checkout): buat order, status, lunas, webhook`.

### Task 7: Route handler `/api/checkout/*`

**Files:**
- Create: `lib/checkout/deps.ts` (server-only, merakit deps dari env + db), `app/api/checkout/districts/route.ts`, `rates/route.ts`, `order/route.ts`, `order-status/route.ts`, `midtrans-notify/route.ts`, `lincah-webhook/route.ts`
- Test: `tests/checkout/routes.test.ts`

**Interfaces:**
- Consumes: Task 6, `throttle`.
- Produces: endpoint dengan batas sama plugin (districts 120/10 menit, rates 60/10 menit, order 10/10 menit per IP dari `x-forwarded-for` pertama); semua `await connection()`; respons error `{success:false, message}` dengan status yang sama dengan plugin; header `Cache-Control: no-store`.
- [ ] **Step 1: Tes gagal** — panggil `POST` handler `order` dengan `Request` buatan dan deps palsu (handler mengekspor fungsi `handle(req, deps)` di samping `POST`): body bukan JSON → 400; percobaan ke-11 dari IP sama → 429 dengan pesan "Terlalu banyak percobaan order. Coba lagi 10 menit lagi."
- [ ] **Step 2: Jalankan** — Expected: FAIL.
- [ ] **Step 3: Implementasi.**
- [ ] **Step 4: Jalankan ulang + seluruh suite + `npx tsc --noEmit`** — Expected: PASS, tanpa error tipe.
- [ ] **Step 5: Commit** `feat(checkout): endpoint API checkout`.

### Task 8: Halaman `/checkout` dan `/terima-kasih`

**Files:**
- Create: `public/checkout/rgcs.js`, `rgcs.css`, `rgct.js`, `rgct.css` (salinan byte-exact dari reglowofficial.com `wp-content/plugins/reglow-checkout/assets/*?ver=1.14.0`; ambil dengan `curl` bila domain diizinkan, atau Firecrawl `rawHtml`)
- Create: `app/checkout/page.tsx`, `app/terima-kasih/page.tsx`, `lib/checkout/page-config.ts`
- Test: `tests/checkout/page-config.test.ts`

**Interfaces:**
- Consumes: `checkoutProducts`, `productVouchers`, `shipVouchers`, `enabledMethods`, `getCheckoutSettings`, `checkoutSecrets`.
- Produces:
  - `checkoutConfig(...) → RGCS_CONFIG` = bentuk `RGC_Shopee::render`: `rest:'/api/checkout'`, `snapJs`, `clientKey`, `thankyouUrl:'/terima-kasih'`, `adminWa` (digit saja), `products` (semua produk checkout, `catalog:true`, `compare`), `limited:false`, `cartKey:'rgt_cart'`, `preselect:[]`, `payMethods` (COD dulu bila aktif, lalu Midtrans), `pixels:[]`, `feePercent`, `vouchers:{tiers, shipCod, shipCodMin, shipOnline, shipOnlineMin}`.
  - `thankyouConfig(...) → RGCT_CONFIG` = `{rest, snapJs, clientKey, adminWa, waText, shopUrl:'/'}`.
  - Halaman: markup JSX setara template PHP (`class-rgc-shopee.php` baris 106–239 dan `class-rgc-thankyou.php` baris 56–61), shop "Reglow Official", badge "Official", judul "Checkout"; config disuntik lewat `<script>window.RGCS_CONFIG=…</script>` (JSON di-escape seperti `serializePayload`); `rgcs.js` dimuat `afterInteractive`; render saat request (`connection()`), `robots: noindex`.
- [ ] **Step 1: Tes gagal** — `checkoutConfig` dengan COD aktif → `payMethods[0].key === "cod"`; `clientKey` ada tetapi tidak ada string `serverKey` di JSON; voucher kedaluwarsa tidak muncul di `tiers`.
- [ ] **Step 2: Jalankan** — Expected: FAIL.
- [ ] **Step 3: Implementasi** + salin aset; cek `node --check public/checkout/rgcs.js public/checkout/rgct.js`.
- [ ] **Step 4: Jalankan ulang + seluruh suite + `npm run build`** — Expected: PASS, build sukses.
- [ ] **Step 5: Commit** `feat(checkout): halaman checkout dan terima kasih`.

### Task 9: Admin Order

**Files:**
- Create: `app/admin/(panel)/order/page.tsx`, `app/admin/(panel)/order/[id]/page.tsx`, `components/admin/order-actions.tsx`, `lib/admin/orders.ts`
- Modify: `components/admin/nav.tsx` (menu "Order" paling atas), `app/admin/actions.ts`
- Test: `tests/admin/orders.test.ts`

**Interfaces:**
- Consumes: `queryOrders`, `orderStats`, `markPaid`, `ship`, `midtrans.getStatus`, `lincah.track`.
- Produces:
  - Daftar: kartu statistik 30 hari (Order hari ini, Lunas, COD, Menunggu bayar, Omzet), tab status (Semua/Lunas/COD/Menunggu/Gagal-Expired), cari, paginasi 30, kolom sama dengan plugin (Order, Tanggal WIB, Pembeli, Produk, Total, Bayar, Kurir/Resi, Kirim).
  - Detail: Pembeli (link wa.me), Rincian, Pengiriman, Sumber Traffic, Log.
  - Aksi server: `syncMidtrans(id)`, `shipLincah(id)` (hanya bila provider lincah), `trackLincah(id)`, dan **tambahan**: `setShipping(id, {resi, shipping_status})` untuk input resi manual (dipakai saat RajaOngkir), dicatat di log.
  - `setShippingInput` zod: resi ≤60 karakter, status salah satu `''|diproses|dikirim|diterima|retur`.
- [ ] **Step 1: Tes gagal** — `setShipping` dengan resi 61 karakter ditolak; resi valid → tersimpan dan log berisi "Resi diisi admin"; aksi menolak tanpa admin (pola tes `tests/admin/admin.test.ts`).
- [ ] **Step 2: Jalankan** — Expected: FAIL.
- [ ] **Step 3: Implementasi.**
- [ ] **Step 4: Jalankan ulang + seluruh suite + `npm run build`** — Expected: PASS.
- [ ] **Step 5: Commit** `feat(admin): halaman order`.

### Task 10: Deploy, env, uji di produksi

**Files:**
- Modify: `README.md` (bagian Checkout: env, URL webhook Lincah, cara uji), `.env.example`

- [ ] **Step 1:** Terapkan migrasi ke Supabase `roaguwfvtpvpxddbwjbb` (Supabase MCP `apply_migration`), lalu `get_advisors` security — Expected: 0 lint baru.
- [ ] **Step 2:** Rene memasukkan env di Vercel (Production + Preview): `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_PRODUCTION`, `RAJAONGKIR_API_KEY`, `SITE_URL`; Lincah menyusul. Claude hanya menambah `SITE_URL` dan `MIDTRANS_PRODUCTION` lewat CLI.
- [ ] **Step 3:** Deploy dari PC Rene (`vercel deploy --prod`) — Expected: "Aliased https://reglowindonesia.com".
- [ ] **Step 4:** Rene mengisi origin RajaOngkir di Admin → Pengaturan Checkout (Sukaraja, Bogor seperti situs lama).
- [ ] **Step 5:** Uji: tambah produk ke keranjang → checkout → cari kecamatan → ongkir muncul → order COD → halaman terima kasih "Pesanan COD Berhasil Dibuat" → order tampil di Admin → Order. Lalu satu pembayaran QRIS nominal kecil → status berubah Lunas otomatis.
- [ ] **Step 6: Commit** `docs: panduan checkout`.
