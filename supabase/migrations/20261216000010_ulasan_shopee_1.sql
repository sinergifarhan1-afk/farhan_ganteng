-- Ulasan Shopee (ekspor ShopEDown) untuk Combo Sederhana Cream Malam & Serum (Shopee item 27753850282).
-- Nama pembeli disamarkan seperti di Shopee. Foto memakai URL Shopee. Aman dijalankan berulang (ext_id unik).
insert into reviews (product_id, name, rating, text, photos, source, ext_id, reviewed_at)
select p.id, 'w**********p', 5,
  E'Daya Serap:cepat menyerap, lembut banget\nAroma:Tidak ad aroma, soft banget\nKualitas:semoga oke ya, blm tau krna baru coba\n\nBismillah\nSemoga cocok,,\nSkrng skin barrier aq bner2 kusam banget terus wajah jerawat berutusan, flek hitam, semoga serangkaian reglow skin barrier, acne, perfect glowing and whitening ini hasil nya mantul ya, dan cocok d aq',
  array[
    'https://down-id.img.susercontent.com/file/id-11134103-7rase-m573lnpttms80e',
    'https://down-id.img.susercontent.com/file/id-11134103-7ras9-m573y1oqrpbc11',
    'https://down-id.img.susercontent.com/file/id-11134103-7rasj-m573y1oqt3vsdd',
    'https://down-id.img.susercontent.com/file/id-11134103-7rasc-m573y1oquig8fe',
    'https://down-id.img.susercontent.com/file/id-11134103-7rase-m573y1oqvx0o64'
  ],
  'Shopee', 'shopee:28933610899', '2025-01-19T11:12:06Z'
from products p
where p.shopee_id = '27753850282'
on conflict (ext_id) do nothing;
