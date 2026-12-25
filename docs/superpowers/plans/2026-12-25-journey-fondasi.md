# Journey bydokshin.com: mesin node dan journey "Belum bayar"

**Tujuan:** tim bisa menyusun journey sendiri dari node (seperti CleverTap), dengan "Belum bayar" sebagai template pertama.

**Arsitektur:** journey = graph JSON (node + sambungan). Draf bebas diubah; tayang membuat versi baru yang tidak bisa diubah. Mesin di Postgres dijalankan `POST /api/journey/tick` tiap menit. Event order diturunkan dari tabel `orders` saat tick, jadi kode checkout bersama tidak berubah. Kanvas memakai React Flow (MIT). Repo n8n tidak disalin: editornya Vue dan terikat server n8n, dan n8n tidak menyimpan status per pelanggan. n8n tersedia sebagai node.

## Batasan

- Hanya toko dengan tanda `journeys` (bydokshin.com). Toko lain: menu tidak ada, `/api/journey/*` menjawab 404, tidak ada tabel baru yang dibuat.
- Bawaan mati: sakelar utama `sending_on = false`, journey baru belum tayang.
- Setiap query disaring `store_id`. Satu kiriman per (run, node). Jawaban penyedia yang tidak jelas tidak dikirim ulang.
- Pengingat WhatsApp lama tidak disentuh.

## Node

| Node | Isi | Keluaran |
|---|---|---|
| entry | event order, sekali per order atau per orang | next |
| wait | sekian lama / sebelum pembayaran kedaluwarsa / hari dan jam WIB | next |
| check | satu kondisi | yes, no |
| wait_until | kondisi dengan batas waktu | yes, timeout |
| split | persen A | a, b |
| popup, cs_task, webhook | isi pesan | next |
| end | - | - |

## Tugas

- [ ] 1. `lib/journey/graph.ts`: tipe, validasi, template belum bayar
- [ ] 2. `lib/journey/schema.ts` + migrasi
- [ ] 3. `lib/journey/engine.ts`: event, masuk, keluar, jalan, kirim
- [ ] 4. `lib/journey/store.ts`: simpan draf, tayang, tutup pintu masuk, hentikan kiriman, hasil
- [ ] 5. HTTP: tick, inbox pop-up; hubungkan pengunjung ke order
- [ ] 6. Dashboard: daftar, kanvas, hasil, tugas CS
- [ ] 7. Uji tiga toko, audit keamanan, PR

## Kasus yang harus diuji

1. Bayar tepat sebelum kirim: pesan batal.
2. Dua tick bersamaan: tidak ada kiriman dobel.
3. Server mati di tengah webhook: ditandai tidak jelas, tidak dikirim ulang.
4. Journey baru ditayangkan: order lama tidak ikut masuk.
5. Versi baru ditayangkan: run lama tetap memakai versi lama.
