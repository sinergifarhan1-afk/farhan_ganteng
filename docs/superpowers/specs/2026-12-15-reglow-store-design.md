# Desain: Toko Reglow Mandiri (Next.js + Supabase di Vercel), reglowindonesia.com

Tanggal: 15 Desember 2026 (revisi; menggantikan desain Laravel di hari yang sama)
Pemilik: Rene (Reglow / Sinergi Group)

## 1. Maksud dan alasan

Semua fitur toko yang sekarang berjalan di WordPress reglowofficial.com
(plugin **Reglow Toko 1.17.1** dan **Reglow Checkout 1.14.0**) dipindahkan
ke website baru di **reglowindonesia.com**, tanpa WordPress.

Alasannya: pengembangan lebih leluasa dan tidak bergantung pada plugin,
tema, atau cache WordPress. Untuk sekarang yang mengurus adalah Rene,
dibantu Claude.

Hosting: **Vercel**, jenis yang sama dengan scs.sinergisuperapp.com.
Keputusan ini dipilih Rene setelah membandingkan VPS dan Laravel.

Ukuran keberhasilan:
- Semua fitur yang sudah dibuat ada di situs baru dan bekerja sama.
- Panel admin bisa dipakai Rene tanpa ngoding.
- Setiap perubahan kode online otomatis lewat GitHub → Vercel.

## 2. Tujuan, bukan tujuan, anti-tujuan

**Tujuan**
- Fitur pengunjung setara dengan yang sekarang (§5).
- Panel admin menggantikan semua halaman WP Admin plugin (§6).
- Kode di repo GitHub private, deploy otomatis ke Vercel.

**Bukan tujuan** (tidak dikerjakan sekarang)
- Memindahkan order atau data lama. Website baru mulai dari kosong;
  produk diimpor ulang dari file Shopee.
- Akun atau login pembeli. Checkout tanpa akun.
- Lebih dari satu peran admin. Hanya satu akun admin penuh (Rene).
- Live streaming mandiri tanpa YouTube (ditahan).
- Mengubah atau mematikan reglowofficial.com.

**Anti-tujuan** (dianggap gagal walaupun "jalan")
- Kunci rahasia masuk repo atau terkirim ke browser.
- Harga atau voucher dihitung hanya di browser. Harga final selalu
  dihitung di server.
- Data buatan: rating, terjual, atau ulasan palsu.
- Database terbuka untuk ditulis dari browser. Penulisan hanya lewat
  server dengan service role; publik hanya boleh membaca data toko.

## 3. Batasan

- **Vercel**: fungsi server punya batas waktu per request. Pekerjaan
  panjang (unduh ratusan foto) dipecah jadi batch kecil, dipicu admin
  berulang atau oleh Vercel Cron. Tidak ada disk permanen: semua file ada
  di Supabase Storage.
- **Supabase**: project baru khusus toko di region Singapura
  (ap-southeast-1), paket gratis dulu. Database Postgres, Storage untuk
  foto, Auth untuk login admin, Realtime untuk komentar live.
- **Domain**: reglowindonesia.com, DNS di akun Hostinger Rene. Sekarang
  mengarah ke 159.223.92.26 dan akan diarahkan ke Vercel.
- **YouTube**: player minimal 200×200 px. Pop-up kecil tetap memakai
  thumbnail.
- **Lincah**: kredensial belum beres (API Key production tidak cocok
  dengan Partner ID dev). Ongkir default memakai RajaOngkir; Lincah bisa
  diaktifkan dari admin nanti.
- **Pembayaran**: Midtrans production (Snap) dan COD.

## 4. Pendekatan

| Pendekatan | Kelebihan | Kekurangan |
|---|---|---|
| A. Laravel + Filament di VPS | Fase 1 sudah jadi (53 tes), admin instan | Perlu VPS; beda dengan stack scs |
| **B. Next.js + Supabase di Vercel (dipilih)** | Sama dengan scs, tanpa urus server, deploy otomatis, komentar live real-time | Admin dibuat sendiri; logika dipindah dari PHP ke TypeScript |
| C. Laravel di hosting PHP terkelola | Fase 1 dipakai, tanpa VPS | Beda dengan Vercel |

Rene memilih **B**. Kode Laravel Fase 1 tidak dipakai lagi, tapi logika
dan tesnya menjadi acuan untuk port ke TypeScript.

## 5. Fitur pengunjung (harus setara)

Sumber acuan perilaku: `reglow-toko/assets/toko.js` (SPA, sekitar 1.860
baris), `toko.css`, dan `reglow-checkout/assets/rgcs.js`.

1. **Toko (SPA)**:
   - Cover header gaya video Shopee, dengan "Tarik ke bawah untuk
     membuka Live".
   - Tab, search bar, banner, dan kategori/series.
   - Badge "Mall" di semua produk. Produk dengan stok 0 disembunyikan.
   - Data dikirim sebagai JSON `#rgt-data`.
2. **Detail produk**:
   - Galeri, varian (urutan opsi Shopee), harga, dan flash sale.
   - Penegasan Original/BPOM/Halal; BPOM kosong untuk bundel.
   - Rutinitas per series dan ulasan foto.
   - Rating dan terjual asli dari CSV.
3. **Keranjang**: localStorage `rgt_cart`, klaim voucher, dan follow toko.
4. **Kuis kulit** yang menghasilkan rekomendasi produk.
5. **Live**:
   - Pop-up kecil yang bisa digeser dan ditutup.
   - Sumber video: YouTube Live real-time (YouTube Data API v3, cache 60
     detik) atau video .mp4.
   - Tampilan penuh ala Shopee Live: suara otomatis, produk dipin, badge
     voucher, chip, tombol share/⋯/like 48 px, keranjang live, quick sheet
     varian/qty, tambah keranjang, dan beli langsung.
   - Komentar web lewat **Supabase Realtime**:
     - nama pengirim dan jumlah penonton;
     - moderasi di server: tolak link, nomor HP, dan kata kasar; batas
       4 detik per pengirim; honeypot.
6. **Checkout**:
   - Barang dari keranjang (`rg_items`); beli langsung tidak mengosongkan
     keranjang (`rg_keep`).
   - Alamat: cari kecamatan dan alamat tersimpan (`rgcs_addr`).
   - Ongkir RajaOngkir atau Lincah; layanan tertentu disembunyikan (JTR,
     SPS); estimasi tiba.
   - Voucher produk bertingkat (otomatis yang terbaik) dan voucher ongkir
     COD/transfer.
   - Pembayaran Midtrans Snap atau COD. Biaya layanan 4% **hanya untuk
     COD**, dihitung dari (produk + ongkir) setelah voucher, dibulatkan
     ke atas.
   - Halaman terima kasih dan status order.
7. **Pelacakan**: Meta Pixel + Conversions API.

## 6. Panel admin (`/admin`)

Login: email + password lewat Supabase Auth. Hanya email admin yang
terdaftar di env `ADMIN_EMAILS` yang bisa masuk.

Halaman:

- **Produk**:
  - Daftar dengan cari dan filter.
  - Form: varian (bisa diurutkan), harga, harga coret, flash sale, stok,
    berat, galeri upload, kategori, BPOM, label, rating/terjual, dan
    flag Live.
- **Kategori, Rutinitas (langkah + kuis), Ulasan (foto).**
- **Impor dari Shopee**:
  - 3 file Mass Update, pratinjau, impor (cocokkan `shopee_id`), dan
    unduh foto bertahap.
  - CSV rating & terjual.
- **Pengaturan Toko**: identitas, logo/cover, aksen, banner, voucher
  (terstruktur), penegasan, membership, link live.
- **Sesi Live**: produk Live, urutan, Pin, dan moderasi komentar.
  Dibangun di Fase 3.
- **Order**: dibangun di Fase 2.

## 7. Arsitektur yang diputuskan

- **Next.js** (App Router, versi stabil terbaru) + **TypeScript**, di
  Vercel. Tes memakai **Vitest**. Admin memakai komponen **shadcn/ui** +
  Tailwind.
- **Supabase**:
  - Postgres. Skema lewat file migrasi SQL di `supabase/migrations/`.
  - **RLS aktif** di semua tabel: publik hanya `select` data toko yang
    tampil; semua tulis lewat server memakai service role key.
  - Storage bucket `public-media` untuk foto produk, banner, dan logo.
  - Auth untuk admin.
  - Realtime untuk komentar live (Fase 3).
- **Halaman toko**: server component membangun payload `#rgt-data`
  dengan bentuk sama seperti `RGT_Front::data`, lalu memuat `toko.js` dan
  `toko.css` lama apa adanya dari `public/store/`. Di-cache ISR dan
  di-revalidate saat admin menyimpan.
- **Logika domain** di `lib/` sebagai fungsi murni yang dites. Porting
  dari Laravel Fase 1:
  - xlsx reader, CatalogBuilder, StatsCsv parseCount;
  - `toStoreProduct`;
  - pricing/voucher (Fase 2).
- **Tes database** memakai **PGlite** (Postgres di dalam proses) dengan
  file migrasi yang sama, tanpa Docker.
- **Rahasia** di Environment Variables Vercel; `.env.example` berisi kunci
  kosong. Service role key hanya dipakai di kode server (`server-only`).
- **Deploy**: repo GitHub private `reglow-store` terhubung ke project
  Vercel. Branch `main` = produksi; branch lain = preview.

## 8. Diserahkan ke pembangun

- Detail kolom tabel. Acuan: skema Laravel Fase 1, yaitu tabel
  `products`, `product_variants`, `product_images`, `categories`,
  `category_product`, `settings`, `routines`, `routine_steps`, `reviews`.
- Pemecahan `toko.js`: tetap satu file kalau tidak ada alasan memecah.
- README bahasa Indonesia: setup lokal, env, migrasi Supabase, deploy,
  dan cara impor produk.

## 9. Keputusan Claude (bisa dikoreksi)

- Project Supabase baru `reglow-store`, terpisah dari
  `wa-bot-bundacantikalami`.
- Unduh foto dari Shopee dilakukan per batch (sekitar 20 foto per
  request) dari halaman impor admin, dengan progress bar.
- Ongkir default RajaOngkir sampai Lincah beres.
- Bahasa antarmuka Indonesia; kode dalam bahasa Inggris.

## 10. Keputusan Fase 2 (Claude, bisa dikoreksi)

- Tampilan checkout dan terima kasih memakai `rgcs.js/css` dan
  `rgct.js/css` dari plugin apa adanya; endpoint REST dibuat ulang di
  `/api/checkout/*` dengan bentuk JSON yang sama.
- Kode order berawalan **RGI** supaya tidak bentrok dengan order RGL di
  akun Midtrans yang sama. Notifikasi Midtrans dikirim ke situs baru lewat
  header `X-Append-Notification`; pengaturan dashboard Midtrans tidak diubah.
- Ongkir default RajaOngkir. Kode Lincah ikut dibangun (ongkir, kirim
  otomatis setelah lunas, webhook) dan bisa diaktifkan dari Pengaturan
  Checkout setelah kredensial beres.
- Tambahan dari plugin: admin bisa mengisi resi dan status kirim secara
  manual (dipakai saat RajaOngkir, karena RajaOngkir tidak membuat
  pengiriman).
- Pengaturan non-rahasia di halaman admin "Pengaturan Checkout"; kunci
  rahasia hanya di Environment Variables Vercel.
- Stok tidak dikurangi saat order (sama dengan plugin).
- Meta Pixel/CAPI tetap Fase 4; di Fase 2 `pixels` dikirim kosong.

## 11. Keputusan Fase 3 (Claude, bisa dikoreksi)

- Komentar live dibaca penonton lewat `GET /api/live/chat` yang di-cache CDN
  Vercel 2 detik, bukan Supabase Realtime. Alasannya `toko.js` tetap tidak
  diedit, dan `toko.js` membaca komentar dengan polling tiap 3 detik.
  Realtime bisa ditambahkan nanti kalau `toko.js` boleh diubah.
- Kunci YouTube Data API bisa diisi di admin (seperti kunci checkout).
