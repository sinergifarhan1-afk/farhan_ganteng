# Aturan kerja di repo ini

Repo ini adalah kode toko Reglow (reglowindonesia.com dan reglowofficial.com). Setiap push ke `main`
langsung dipasang otomatis ke server produksi, jadi `main` harus selalu dalam keadaan siap tayang.

## Jangan commit atau push langsung ke `main`

1. Buat branch baru dari `main` terbaru untuk setiap perubahan, dengan nama yang menjelaskan isinya,
   misalnya `fitur/calon-pembeli`, `perbaikan/harga-voucher`, `data/ulasan-shopee`.
2. Commit ke branch itu, lalu push branch-nya (bukan `main`).
3. Buka pull request ke `main`. Di deskripsinya tulis dalam bahasa Indonesia:
   - apa yang berubah dan kenapa,
   - apa yang perlu dicek Rene setelah tayang,
   - perubahan database (file migrasi baru) bila ada.
4. Tunggu cek otomatis "Cek" (lint, TypeScript, tes, build) selesai dan hijau. Kalau merah, perbaiki di
   branch yang sama sampai hijau.
5. Setelah cek "Cek" hijau, Claude langsung merge ke `main` dan deploy ke produksi (reglowindonesia.com
   lewat Vercel) tanpa menunggu persetujuan di chat (aturan dari Rene, 17 Des 2026). Setelah deploy,
   cek situs live masih normal; kalau rusak, perbaiki atau rollback segera lalu laporkan.

Satu-satunya pengecualian: Rene secara eksplisit meminta push langsung ke `main` untuk perbaikan darurat.
Tetap tulis alasannya di pesan commit.

## Perubahan database

- Setiap perubahan skema ditambahkan sebagai file baru di `supabase/migrations/`, nomornya setelah file terakhir.
- Server produksi tidak menjalankan file migrasi saat deploy. Kode harus aman ketika tabel/kolom baru belum ada
  (buat otomatis dengan `create ... if not exists`, lihat `ensureLeadsTable` di `lib/checkout/leads.ts`),
  atau tulis di pull request langkah manual yang harus dijalankan.

## Bahasa

Teks antarmuka, pesan commit, dan pull request dalam bahasa Indonesia. Kode dalam bahasa Inggris.
