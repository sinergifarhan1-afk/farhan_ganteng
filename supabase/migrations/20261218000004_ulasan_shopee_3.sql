-- Ulasan Shopee (ekspor ShopEDown, 17 Des 2026): 1212 ulasan untuk 11 produk, dicocokkan lewat Shopee item ID.
-- Nama pembeli disamarkan seperti di Shopee (huruf pertama + * + huruf terakhir). Foto memakai URL Shopee.
-- Aman dijalankan berulang (ext_id unik); ulasan yang sudah ada dilewati.
insert into reviews (product_id, name, rating, text, photos, source, ext_id, reviewed_at)
select p.id, v.name, v.rating, nullif(v.text, ''), v.photos, 'Shopee', v.ext_id, v.reviewed_at::timestamptz
from (values
  ('28703848546', E'd*****4', 5, E'Tekstur:cream & cair
Cocok untuk:wajah
Kenyamanan:nyaman, mudah meresap

terimakasihh paketnya sudah sampai dengan aman dan barang sesuai pesanan, bismillah baru pertama kali nyoba reglow, semoga cocok.. bau nya seger dan tekstur nya mudah meresap', array['https://down-id.img.susercontent.com/file/id-11134103-7rasj-m361wok4ebzd0a', 'https://down-id.img.susercontent.com/file/id-11134103-7rasm-m361wok4fqjt84', 'https://down-id.img.susercontent.com/file/id-11134103-7rasd-m361wok4h54913', 'https://down-id.img.susercontent.com/file/id-11134103-7rasa-m361wok4ijop3b', 'https://down-id.img.susercontent.com/file/id-11134103-7ras8-m361wok4jy950e']::text[], 'shopee:19908856199', E'2024-11-29T06:45:48Z'),
  ('28703848546', E'l******a', 5, E'Tekstur:memuaskan
Cocok untuk:baru pertama kali, semoga cocok
Aroma:wangi

Alhamdulillah pesanannya udah sampai 
Semoga cocok di muka aku, (foto di atas foto pipi dengan bekas jerawat yang menghitam)

Kalau udah ada perubahan di muka aku, aku akan tambahkan foto perubahannya

Terimakasih seller', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkd-m9tr9elkjggt3a', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk7-m9tr9elkkuqaa1', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk7-m9tr9elkkv1937']::text[], 'shopee:42632875296', E'2025-05-16T05:23:24Z'),
  ('28703848546', E'k******6', 5, E'Tekstur:kental
Cocok untuk:semua kulit
Aroma:wangi

Harga worth it dan cocok untuk pemula yg mempunyai
masalah kulit wajah kusam dan susah cerah/putih
Tekstur: tidak terlalu cair dan pas tekstur nya
Efek: First time beli ku kira ngga cocok ternyata kurang dari
7 hari bisa mencerahkan wajah+glowing dengan pemakaian
teratur komedo hilang, flek hitam juga memudar
Kenyamanan: sangat nyaman dan terasa dingin saat di oles
di kulit wajah, tidak membuat iritasi/kemerahan saat siang
hari', array['https://down-id.img.susercontent.com/file/id-11134103-82251-mjjxarjss4xs90', 'https://down-id.img.susercontent.com/file/id-11134103-8224u-mjjxarjstji8d5']::text[], 'shopee:85547043179', E'2026-01-16T13:35:58Z'),
  ('28703848546', E'l*****a', 5, E'Tekstur:lembut
Cocok untuk:semua kulit
Kenyamanan:sangat nyaman

Penggunaan kesekian kalinya tapi ini coba serum nya, semoga hasilnya semakin maksimal. 🙏🏻🙂', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk0-m6v77ylihegc22', 'https://down-id.img.susercontent.com/file/id-11134103-7rbke-m6v77ym2gl9pc0', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk7-m6v77ylsgzrd58', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk4-m6v77ylsgzu4af', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk0-m6v77ym2gldg74']::text[], 'shopee:31945974391', E'2025-03-02T13:36:18Z'),
  ('28703848546', E'j*****3', 5, E'Tekstur:sesuai
Cocok untuk:semua kulit
Aroma:wangi dan segar

Baru pertama coba,semoga aku cocok ya,karna susah bgt cari yg cocok sama jenis kulit saya,efek nya berjerawat terus.bismillah cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mff7g6rdh2j1a5', 'https://down-id.img.susercontent.com/file/id-11134103-81ztq-mff7g6rj8yks5a']::text[], 'shopee:75437019786', E'2025-10-04T08:46:24Z'),
  ('28703848546', E'n******7', 5, E'Kenyamanan:nyaman
Tekstur:lembut

Baru sehari pakek, tp emang nyaman di pakek, lembuuut n cepat meresap, g lengket 🥰💖 
Semoga cocok ya dikulit ku, buat hempaskan flek hitam', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-ml7vcsfbyrr735', 'https://down-id.img.susercontent.com/file/id-11134103-822wn-ml7vcsfczaiqa1']::text[], 'shopee:90269008036', E'2026-02-27T13:28:40Z'),
  ('28703848546', E's****************a', 5, E'Tekstur:nyaman
Cocok untuk:menghilangkan bekas jerawat
Kualitas:mencerahkan dan mengencangkan

Semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7rasm-m18zr4506qqv57', 'https://down-id.img.susercontent.com/file/id-11134103-7rasi-m18zyxawcity93', 'https://down-id.img.susercontent.com/file/id-11134103-7rasl-m18zyxawdxee7f', 'https://down-id.img.susercontent.com/file/id-11134103-7rasj-m18zyxawfbyu32', 'https://down-id.img.susercontent.com/file/id-11134103-7rask-m18zyxawgqja51']::text[], 'shopee:17095626533', E'2024-10-11T21:33:20Z'),
  ('28703848546', E'y*****4', 5, E'Tekstur:lembut dan meresap ke wajah
Kenyamanan:nyaman pakai produk ini

Alhamdulillah... 
Barang sudah sampai dengan selamat
Sudah diterima dengan baik
Seller ramah
Toko amanah
Terimakasih 
Semoga langganan
Semoga berkah untuk kita semua
Aamiin...', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mqdj5hwvggsi13']::text[], 'shopee:103913302814', E'2026-07-07T15:23:57Z'),
  ('28703848546', E'd*****a', 5, E'Manfaat:mencerahkan
Tekstur:gel cream
Cocok Untuk:wajah kusam

pengiriman sangat cepat , packing baik , lengkap . baru coba semalam memang langsung kelihatan pagi ini hasilnyaa jadi semangat skincare an lagi setelah hamil kalau memang cocok pasti repurchase sih', array['https://down-id.img.susercontent.com/file/id-11134103-8224q-mkd17uuheqrp86']::text[], 'shopee:87651866027', E'2026-02-05T22:56:28Z'),
  ('28703848546', E'l*******a', 5, E'Tekstur:cream
Cocok untuk:kering dan kusam
Aroma:menenangkan

Sdh pernah beli hasilnya bagus dikulitku makanya beli kedua kalinya soalnya serum dan cream paginya habis. 
Kali ininaku beli lengkap supaya hasilnya maksimal', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mflnxlvxup7191', 'https://down-id.img.susercontent.com/file/id-11134103-81ztl-mflnxlvxw3rh90']::text[], 'shopee:75580321914', E'2025-10-08T21:33:28Z'),
  ('28703848546', E'd******a', 5, E'Tekstur:ok
Cocok untuk:ok
Aroma:ok

Pemakaian 1 minggu udah kelihatan hasilnya. Dari yg kusam jadi cerah.
Cuman di kulit aku sempat purging 3 hari.
Untuk kulit kering kyk aku, harus di layer moiz. Soalnya tipe cream nya yg lgsg kering gitu abis di bland.', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkc-m7m1oi22d4820d']::text[], 'shopee:33461698596', E'2025-03-21T09:03:25Z'),
  ('28703848546', E's**************i', 5, E'Manfaat:untuk menyamarkan kulit yang gelap
Cocok Untuk:semua jenis kulit
Tekstur:ringan

Barang dikirim cepat sekali, terimakasih jasa kurir. Pengemasan sangat rapi dan aman, pakai double wrapping. Recommended pokoknya.', array['https://down-id.img.susercontent.com/file/id-11134103-8224o-mklzo4l1dkw69b', 'https://down-id.img.susercontent.com/file/id-11134103-82251-mklzo4l1ezgm3c', 'https://down-id.img.susercontent.com/file/id-11134103-8224p-mklzo4l1ge125d', 'https://down-id.img.susercontent.com/file/id-11134103-8224t-mklzo4l1hsli9d']::text[], 'shopee:88475076392', E'2026-02-12T05:39:32Z'),
  ('28703848546', E'p*****4', 5, E'Kenyamanan:saya merasa cocok dan nyaman pakai Skincare dari reglow ini
Tekstur:mudah di applay ke wajah dan mudah meresap tidak nunggu lama lama

Tidak pernah kecewa dengan produk reglow selalu buat aman di wajah', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mmmoggylgveua5']::text[], 'shopee:94637862200', E'2026-04-04T09:36:14Z'),
  ('28703848546', E'k*****1', 5, E'Tekstur:lembut dan mudah meresap ke kulit
Kenyamanan:nyaman di pakai

Paket sudah datang dengan keadaan aman, pengemasan dan pengiriman cepat. Produk bagus dan banyak yang suka. Terimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-822wh-mpg2w3utvg25e6']::text[], 'shopee:100538197363', E'2026-06-14T04:53:50Z'),
  ('28703848546', E'r*********7', 5, E'Manfaat:mencerahkan
Cocok Untuk:semua jenia kulit
Tekstur:cream dan cair

Pertama kali pembelian semoga cocok, serumnya cepat meresap, cream siangnya ada wanginya dan enak dan cream malamnya tidak ada wangi', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mtdkwjqsyivdfd']::text[], 'shopee:110645249893', E'2026-09-21T08:13:49Z'),
  ('28703848546', E'a********x', 5, E'Tekstur:lembut
Kenyamanan:tidak lengket dan cepat meresap

kesekian kalinya pakai paket skincare ini, alhamdulillah so far cocok, pengemasan rapi dan produk yang diterima sudah sesuai. terimakasih ya', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mqcs8zr6gjd8e8', 'https://down-id.img.susercontent.com/file/id-11134103-81zth-mqcs8zr6hxxod8']::text[], 'shopee:103851749929', E'2026-07-07T02:55:42Z'),
  ('28703848546', E'p*************3', 5, E'Tekstur:lembut dan mudah meresap d muka
Kenyamanan:sangat bagus👍

Alhamdulillah, paket yg di tunggu akhirnya datang juga, baru pertama kali mau coba pkek cream ini. Smoga aj cocok buat ngilangin flek membandel yg bikin stress 🤦‍♀️mksih seller smoga tetap jaya 👍', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mrts6cn58ah41e']::text[], 'shopee:107092525335', E'2026-08-13T06:02:07Z'),
  ('28703848546', E'a********i', 5, E'Produknya mendarat dengan baik, dan pengirimannya cepat,, makasih ya reseller, produknya ori dan ini baru aja nyoba semoga aja bisa cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7rasj-m25cbx1sgryi1f', 'https://down-id.img.susercontent.com/file/id-11134103-7rasb-m25cbx1si6iyfd', 'https://down-id.img.susercontent.com/file/id-11134103-7rase-m25cbx1sjl3eeb', 'https://down-id.img.susercontent.com/file/id-11134103-7rasj-m25cbx1skznu55']::text[], 'shopee:17730967105', E'2024-11-03T13:33:35Z'),
  ('28703848546', E'b*******i', 5, E'Tekstur:mudah meresap tidak lengket
Kenyamanan:produk ini  nyaman di pakai, tidak stag.

Saya sudah 4x membeli produk ini, jujur memang hasilnya sangat memuaskan, flek blm hilang tapi menipis, isinya juga banyak, baik cream maupun serumnya. Recommend buat yg mau cari cream n serum ini termasuk yg berhasil.', array['https://down-id.img.susercontent.com/file/id-11134103-81ztc-mrvltz0ifu2qad']::text[], 'shopee:107124464395', E'2026-08-14T12:44:40Z'),
  ('28703848546', E'n***********a', 5, E'Pengiriman cepat packing rapih dan aman sekali sesuai dengan pesanan semoga cocok dimuka saya dan bisa mencerahkan wajah membuat kulit sehat supaya bisa langganan terimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-8224z-mj84wy7e0tmr0d']::text[], 'shopee:84528631412', E'2026-01-08T07:14:05Z'),
  ('28703848546', E'i***8', 5, E'mudah meresap:cepat meresap
aroma segar:segar
tekstur lembut:lembut

Paket sudah kami terima dengan lenfkap, packing bagus, barang aman tidak ada yg rusak twrimakah ka next order lagi kalau sdh habis...', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-mux41vztzdhm5e', 'https://down-id.img.susercontent.com/file/id-11134103-81ztq-mux41vzwk2ysfe', 'https://down-id.img.susercontent.com/file/id-11134103-81ztn-mux41vzwlhj862', 'https://down-id.img.susercontent.com/file/id-11134103-81ztl-mux41vzwmw3o8d']::text[], 'shopee:116043930662', E'2026-10-30T06:01:42Z'),
  ('28703848546', E's*******3', 5, E'Tekstur:sangat lembut
Cocok untuk:kulit berjerawat dan berminyak
Kenyamanan:sangat nyaman

Baru dicoba sehari, dikulit terasa lembut, agak cerah dikit. Semoga aja cocok 👌', array['https://down-id.img.susercontent.com/file/id-11134103-7rash-m2qcb3odu7w2a2']::text[], 'shopee:19191632166', E'2024-11-18T06:30:48Z'),
  ('28703848546', E's*****7', 5, E'aroma segar:segar
tekstur lembut:lembut
mudah meresap:mudah meresap

Alhamdulillaah paket datang . Sudah tiga kali order 
Dan mmng ada perubahan di wajah aku
Makin cerah, makin cantik kata org org pdahal lagi hamil', array['https://down-id.img.susercontent.com/file/id-11134103-81ztm-mua1uusf1reue6', 'https://down-id.img.susercontent.com/file/id-11134103-81ztg-mua1uusf35za0a', 'https://down-id.img.susercontent.com/file/id-11134103-81zth-mua1uusf4kjqeb', 'https://down-id.img.susercontent.com/file/id-11134103-81ztf-mua1uusf5z4630', 'https://down-id.img.susercontent.com/file/id-11134103-81zto-mua1uusf7doma9']::text[], 'shopee:113853715605', E'2026-10-14T02:17:52Z'),
  ('28703848546', E'd*****i', 5, E'Tekstur:halus
Cocok untuk:kulit
Aroma:wangi

Makasih ya, penggunaan kedua paket ini. Semoga bisa mencerahkan wajah dan mengurangi flek hitam', array['https://down-id.img.susercontent.com/file/id-11134103-7rbke-m9kxquqaxb32cb']::text[], 'shopee:41665248372', E'2025-05-10T01:22:01Z'),
  ('28703848546', E's*****8', 5, E'Cocok Untuk:kulit
Manfaat:mencerahkan
Tekstur:lembut

Sudah 2 tahun pake produk ini, sangat cocok di kulit aku, ini sudah orderan yang kesekian kali, walaupun beda toko belinya, pas liat ada promo langsung CO walaupun masih ada stok dirumah..', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mkhlpmme6adjaa']::text[], 'shopee:88133134796', E'2026-02-09T03:47:05Z'),
  ('28703848546', E'd*****i', 5, E'Tekstur:lembut
Cocok untuk:semua kulit
Aroma:segar

Makasih seller, dah produk yg ketiga. Alhamdulillah cocok di wajah 🥰🥰', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0l-mc2r3b93qkkh33']::text[], 'shopee:59402385251', E'2025-07-11T23:20:07Z'),
  ('28703848546', E'a*****3', 5, E'Tekstur:lembut
Cocok untuk:untuk semua kulit

Sudah sampai, alhamdulillah... Datang sebelum lebaran, Terima kasih seller, cocok sekali dengan re glow, sudah kesekian kalinya', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkc-m7ym8tpa2p65e9', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk4-m7ym8tpa43qled']::text[], 'shopee:35018938456', E'2025-03-30T10:48:14Z'),
  ('28703848546', E'w**********9', 5, E'Tekstur:lembut
Cocok untuk:semua jenis kulit
Aroma:wangi khas

Baru pertama kali beli, mudah2an cocok💛', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mkvqat1dtbeo80', 'https://down-id.img.susercontent.com/file/id-11134103-8224u-mkvqat1b06it42', 'https://down-id.img.susercontent.com/file/id-11134103-82250-mkvqat1ixbsx61', 'https://down-id.img.susercontent.com/file/id-11134103-8224s-mkvqat1dupz41c']::text[], 'shopee:89248861736', E'2026-02-19T01:19:16Z'),
  ('28703848546', E'p*****3', 5, E'tekstur lembut:teksturnya lembut dan terasa segar saat di aplikasi kan
tidak lengket:seger adem dan tidak lengket walaupun di pakai satu harian
aroma segar:aroma segar dan harum baunya

Alhamdulillah pesanan yg kedua kalinya, smoga tetap cocok dan tokonya Amanah yaa kak👍🙏', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-mtmabtvjarcw1c']::text[], 'shopee:111470092107', E'2026-09-27T10:40:38Z'),
  ('28703848546', E'i******k', 5, E'Tekstur:lembut nyaman
Cocok untuk:kulit wajah
Kualitas:smg cocok ya baru mau cb..bismillah

Alhamdulillah tks pak kurir
Packing aman sampai tujuan...tks kakak dan tim
Recommendes Seller, amanah, responsif dan gercep ..pertahankan ya kakak dan tim
Smg cocok dan bs beli lg ..aamiin 
Trmksh kakak dan tim sehat dan sukses selalu ya 👍🏻😘', array['https://down-id.img.susercontent.com/file/id-11134103-7rasm-m23mp5nudtw065']::text[], 'shopee:17701101366', E'2024-11-02T10:16:06Z'),
  ('28703848546', E'n*****l', 5, E'Kenyamanan:teksturnya nyaman
Tekstur:lembut

pertama kali beli reglow. semoga cocok dan bisa mencerahkan wajahku yg kusam ini aamiin', array['https://down-id.img.susercontent.com/file/id-11134103-822wj-mp31asbz589afd']::text[], 'shopee:99292434808', E'2026-06-05T01:31:41Z'),
  ('28703848546', E'e***************i', 5, E'Kenyamanan:Alhamdulilah pemakaian sepekan sudah ada perubahan di wajah saya
Tekstur:Tekstur lembut dan mudah meresap di wajah', array['https://down-id.img.susercontent.com/file/id-11134103-822wt-mmuz8bpi46iu4d', 'https://down-id.img.susercontent.com/file/id-11134103-822wo-mmuz8bpmbvuw53', 'https://down-id.img.susercontent.com/file/id-11134103-822wo-mmuz8bpmdafc40', 'https://down-id.img.susercontent.com/file/id-11134103-822wi-mmuz8bpmeozsc0', 'https://down-id.img.susercontent.com/file/id-11134103-822wq-mmuz8bpmg3k86d']::text[], 'shopee:95280238960', E'2026-04-09T23:23:08Z'),
  ('28703848546', E'a***********0', 5, E'Tekstur:tekstur lembut dan mudah meresap di wajah
Kenyamanan:nyaman dipakai, tidak lengket

Beli 1 paket lebih murah. Pengiriman aman, dan produknya asli', array['https://down-id.img.susercontent.com/file/id-11134103-81ztm-mrcgwv3e1vkca9', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mrcgwv3e3a4sd0', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-mrcgwv3e4op80e']::text[], 'shopee:105916134528', E'2026-08-01T02:53:32Z'),
  ('28703848546', E'a*****i', 5, E'Kenyamanan:nyaman dan wangi
Tekstur:lembut

Udh beberapa kali mencoba produk ini , suka karena  aromanya wangi  tdk bau kimia', array['https://down-id.img.susercontent.com/file/id-11134103-822wk-mmq418hdv7cybc', 'https://down-id.img.susercontent.com/file/id-11134103-822wo-mmq418huddkx63', 'https://down-id.img.susercontent.com/file/id-11134103-822ws-mmq418hytibp80', 'https://down-id.img.susercontent.com/file/id-11134103-822wl-mmq418helw5he8', 'https://down-id.img.susercontent.com/file/id-11134103-822wq-mmq418iivi850f']::text[], 'shopee:94906438526', E'2026-04-06T13:31:39Z'),
  ('28703848546', E'f*****************y', 5, E'Kenyamanan:nyaman dipakai dan tdk lengket
Tekstur:lembut dan mudah meresap

Semoga cocok untuk kulitku buang memilki flek membandel. Paket diterima dalam keadaan baik, thanks seller...', array['https://down-id.img.susercontent.com/file/id-11134103-822wm-mox45rsmy497aa', 'https://down-id.img.susercontent.com/file/id-11134103-822wu-mox45rsmwpor27', 'https://down-id.img.susercontent.com/file/id-11134103-822wn-mox45rrdevikb5', 'https://down-id.img.susercontent.com/file/id-11134103-822wi-mox45rsrcuf428']::text[], 'shopee:99216895506', E'2026-05-31T21:59:33Z'),
  ('28703848546', E'w**********5', 5, E'Cocok Untuk:semua wajah
Tekstur:ringan
Manfaat:lebih cerah

Sejauh ini cocok aja pakai cream ini.', array['https://down-id.img.susercontent.com/file/id-11134103-822wt-mp85ysckstfv85', 'https://down-id.img.susercontent.com/file/id-11134103-822wu-mp85yscku80bcd', 'https://down-id.img.susercontent.com/file/id-11134103-822wh-mp85ysckvmkr18']::text[], 'shopee:99950632361', E'2026-06-08T15:51:36Z'),
  ('28703848546', E'e*****6', 5, E'mudah meresap:produk pesan kedua kalinya sangat cocok dengan kulit wajah sensitif
aroma segar:wangi nya lumayan kaga ada bau kimia nya
tekstur lembut:sangat cocok buat kulit wajah sensitif', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-muw2nj92nz7m99']::text[], 'shopee:115956796297', E'2026-10-29T12:33:41Z'),
  ('28703848546', E'y****n', 5, E'Tekstur:sangat lembut dan nyaman
Cocok untuk:wajah dan leher
Aroma:wanginya menenangkan

Terdapat sendok spatula, cream cepat meresap, dingin diwajah', array['https://down-id.img.susercontent.com/file/id-11134103-8224x-mfxj3v5l9qml5b', 'https://down-id.img.susercontent.com/file/id-11134103-8224u-mfxj3v5lb57112', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mfxj3v5lcjrh12', 'https://down-id.img.susercontent.com/file/id-11134103-8224s-mfxj3v5ldybxe8', 'https://down-id.img.susercontent.com/file/id-11134103-8224x-mfxj3v5lfcwdcc']::text[], 'shopee:76822079700', E'2025-10-17T05:02:04Z'),
  ('28703848546', E'n*****h', 5, E'Tekstur:kental
Cocok untuk:wajah
Aroma:tidak memiliki aroma

Barang PO dan sesuai yang di pesan dulu pakai reglow sempat berhenti lama karena males skincarean tapi sekarang mau mencoba skincarean lagi semoga masih cocok di wajahku', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk6-m9hza0mgvfujfa']::text[], 'shopee:41323640044', E'2025-05-07T23:20:46Z'),
  ('28703848546', E'r******h', 5, E'Tekstur:teksturnya lembut dan mudah menyerap
Kenyamanan:masih merasa nyaman memakai produk ini

Baru pertama mencoba semoga cocok dan bisa glowing', array['https://down-id.img.susercontent.com/file/id-11134103-822wm-mpatv4f16osg24']::text[], 'shopee:100229508489', E'2026-06-10T12:35:30Z'),
  ('28703848546', E'm*****n', 5, E'Alhamdulillah. Barang nya sampai dengan selamat +aman. Pengiriman juga cepat. 

Jujur g expect bakal dapet harga segitu di 3 produk . Thanks selerrr😍 
 Awalnya deg dekan karna takut cuma isi dua😭 soalnya cuma 2 produk yg tertera di bungkus paket. Dan alhamdulillah  ternyata beneran 3 😍  bener" G expect bgetttttttttttttttttttttttt', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-mt44g4yk0lc5b1']::text[], 'shopee:109795441691', E'2026-09-14T17:25:40Z'),
  ('28703848546', E'Pembeli Shopee', 5, E'Tekstur:nyaman dan halus
Cocok untuk:berbagai jenis kulit
Aroma:harum dan menyegarkan

Alhamdulillah paket sudah sampai . Sesuai dengan pesanan.
Pertama kali order.
Semoga cocok di kulitku 😊
Sukses selalu buat tokonya dan kurirnya 👍👍', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mgz7paipjj0t65']::text[], 'shopee:78739708205', E'2025-11-12T14:29:59Z'),
  ('28703848546', E'd*****i', 5, E'Tekstur:halus lembut
Cocok untuk:wajah
Kenyamanan:sangat nyaman diaplikasikan dikulit

Cream ini asli bagus banget baru pake sekali kelihatan hasilnya. Smg cocok terus.', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk7-m7a2gdaz3xnia1']::text[], 'shopee:32752647331', E'2025-03-12T23:37:40Z'),
  ('28703848546', E'w******5', 5, E'Cocok Untuk:semua jenis kulit
Tekstur:lembut
Manfaat:untuk kulit wajah semoga cocok

Pesanan cepat sampainya, kurir ramah dan kalem, krimnya lembut, akan segera di coba semoga cocok. 
Makasih seller', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-mq7dl2d63jm422']::text[], 'shopee:103258402023', E'2026-07-03T08:00:56Z'),
  ('28703848546', E'u**********h', 5, E'Kenyamanan:produk ini sangat bagus dan nyaman  saat digunakan
Tekstur:tekstur lembut dan menyerap di wajah', array['https://down-id.img.susercontent.com/file/id-11134103-822wl-mmkzdphhewau20', 'https://down-id.img.susercontent.com/file/id-11134103-822wq-mmkzdphlpero1a']::text[], 'shopee:94377981888', E'2026-04-02T23:17:02Z'),
  ('28703848546', E'p*****6', 5, E'mudah meresap:iya
tekstur lembut:iya
tidak lengket:iya

Terima kasih Gan pesenan nya dah sampe dengan selamat moga bermanfaat buat istri, moga jualannya makin laris manis gan hatur nuhun 👍👍👍👍', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-mu7ugfvs3oqt91', 'https://down-id.img.susercontent.com/file/id-11134103-81ztk-mu7ui2ab1ipzf1', 'https://down-id.img.susercontent.com/file/id-11134103-81ztg-mu7uidleycy02d']::text[], 'shopee:113627564710', E'2026-10-12T13:10:45Z'),
  ('28703848546', E'i***********e', 5, E'Tekstur:baik
Kenyamanan:semoga nyaman

sy sdh 3kali order barangnya insya allah ada perubahan sedikit demi sedikit flek hitam berkurang', array['https://down-id.img.susercontent.com/file/id-11134103-822ws-mpj8cecifm6kb1', 'https://down-id.img.susercontent.com/file/id-11134103-822wq-mpj8cecih0r092']::text[], 'shopee:100706429743', E'2026-06-16T10:02:30Z'),
  ('28703848546', E'k*************0', 5, E'Tekstur:lembut
Manfaat:mencerahkan kulit
Cocok Untuk:kulit kusam

Pengiriman cpt
Kemasan rapi
Kualitas baik
Bru pertama kali coba 
Smoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-822wn-mo247vy0969s1b']::text[], 'shopee:97768491435', E'2026-05-10T04:50:56Z'),
  ('28703848546', E'a****************a', 5, E'Tekstur:saya merasa teksturnya sangat lembut merasap ke kulit
Kenyamanan:saya merasa nyaman pke ini g lengket di kulit', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mrieajkwbt35c5', 'https://down-id.img.susercontent.com/file/id-11134103-81ztl-mrieajlplb0s7a', 'https://down-id.img.susercontent.com/file/id-11134103-81ztg-mrieajlu7210b6']::text[], 'shopee:106493804103', E'2026-08-05T06:33:58Z'),
  ('28703848546', E'w*****t', 5, E'Tekstur:cream yg pagi nya wangi bangettt
Cocok Untuk:kulit kusam dan noda hitam
Manfaat:katanya mencerahkan semoga cocok ya', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-murex1jhnocl45', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-murex1jrq2v9ee']::text[], 'shopee:115500087867', E'2026-10-26T06:14:10Z'),
  ('28703848546', E'y******m', 5, E'Trimaksih reglow paketannya sudah dtg dan sesuai pesanan..pengirimannya juga cepet kemaren order hari ini sudah dtg.. ini pertama kali mau coba pake reglow dan klw cocok aku mau order lg..trimaksih 👍', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-mt1xnkz8c1s782', 'https://down-id.img.susercontent.com/file/id-11134103-81ztq-mt1xnkz8dgcn50', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-mt1xnkz8eux3c2']::text[], 'shopee:109614743086', E'2026-09-13T05:20:32Z'),
  ('28703848546', E'e**************a', 5, E'Tekstur:lembut
Cocok untuk:semua jenis kulit
Aroma:wangi

Baru pertama coba,dipake langsung nempel,lembut dikulit, padahal kulitku rawannjerawatan , tapi pake reglow kulitku ga brontak, malah jadi lembut,terimakasih reglow', array['https://down-id.img.susercontent.com/file/id-11134103-81ztm-me3kmnap8dmrc9']::text[], 'shopee:71001026044', E'2025-08-31T23:50:40Z'),
  ('28703848546', E'Pembeli Shopee', 5, E'Pengemasan nya kurang memuaskan.
Keamanannya kurg.
Buble wrapnya tipis banget.
Barg nya asli.
Bagus
Pengiriman cepat', array['https://down-id.img.susercontent.com/file/id-11134103-7rasi-m5nyuuodv0ue18', 'https://down-id.img.susercontent.com/file/id-11134103-7rase-m5nyuuodwfeu28', 'https://down-id.img.susercontent.com/file/id-11134103-7rasd-m5nyuuodxtzae2', 'https://down-id.img.susercontent.com/file/id-11134103-7ras9-m5nyuuoe0n46e9']::text[], 'shopee:29759672535', E'2025-01-31T06:41:29Z'),
  ('28703848546', E'n*****q', 5, E'Pertama kali coba. Produknya bagus, pengiriman cepet bgt, packagingnya oke, warnanya juga eye-catching, cuman pouchnya bisa lebih di upgrade sih, jujur pouchnya terlalu biasa. Tp overall oke, semoga cocok di aku~', array['https://down-id.img.susercontent.com/file/id-11134103-8224q-mglm5a3nkpajc4', 'https://down-id.img.susercontent.com/file/id-11134103-8224q-mglm5a3nm3uz83']::text[], 'shopee:78177206118', E'2025-11-03T02:02:31Z'),
  ('28703848546', E'p*****i', 5, E'Tekstur:lembut
Manfaat:skincare wajah
Cocok Untuk:semua jenis kulit

Serumnya wangi, krim paginya juga baunya segar, semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mtunvju9jx8lc6', 'https://down-id.img.susercontent.com/file/id-11134103-81ztk-mtunvjv785caf7']::text[], 'shopee:112308663319', E'2026-10-03T07:28:49Z'),
  ('28703848546', E'n*****8', 5, E'Tekstur:cair
Cocok Untuk:muka yang tidak sensitif
Manfaat:untuk membuat muka lebih cerah', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-mtl425hzk2dea8', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mtl425hzlgxu4b']::text[], 'shopee:111301148905', E'2026-09-26T15:04:29Z'),
  ('28703848546', E'f****************i', 5, E'mudah meresap:bgus dn meyerap
tidak lengket:tidak lengkey
aroma segar:arama nya sprti biasa

pembelian ke sekian x nya bgus aku sdh jln 4 bulan muka ku jdi bgus dn cerah', array['https://down-id.img.susercontent.com/file/id-11134103-81ztc-mw8bsixaojr95a', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mw8bsixapybpf8']::text[], 'shopee:120043365643', E'2026-12-02T07:56:02Z'),
  ('28703848546', E'm*****_', 5, E'mudah meresap:cepat meresap, gak terlalu lengket
aroma segar:aromanya gak kuat
tekstur lembut:lembut, nyaman dipakai

Udh 2 kali pakai ini, cocok dan bikin muka agak cerahan', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mvqws4ndm8zse4', 'https://down-id.img.susercontent.com/file/id-11134103-81ztq-mvqws4n6ilmued']::text[], 'shopee:118647219657', E'2026-11-20T03:04:18Z'),
  ('28703848546', E'a**********i', 5, E'mudah meresap:produk terasa mudah meresap
tidak lengket:tidak lengket saat dipakai

Baru 3 hari pemakaian jd blm begitu bisa mereview, sejauh ini aman di kulit saya dan tidak beruntusan.', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mw995wuyearvdc']::text[], 'shopee:120117973949', E'2026-12-02T23:30:58Z'),
  ('28703848546', E'd*****i', 5, E'mudah meresap:mantap dipakai ke tubuh
tekstur lembut:enak dipakai
aroma segar:mantap

Produk  cepat meresap, tdk membuat kulit berat, tekstur lembut saat diaplikasikan di kulit, aromanya segar dan tidak bau kimia', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-mw3yyhjhzx8kf8', 'https://down-id.img.susercontent.com/file/id-11134103-81ztk-mw3yyhjjliiv9e', 'https://down-id.img.susercontent.com/file/id-11134103-81zto-mw3yyhkbype0eb', 'https://down-id.img.susercontent.com/file/id-11134103-81ztj-mw3yyhjlbbiece', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mw3yyhjlcq2ub8']::text[], 'shopee:119574123595', E'2026-11-29T06:45:42Z'),
  ('28703848546', E'r************3', 5, E'Tekstur:suka dengan teksturnya Krn lembut dan mudah meresap
Kenyamanan:merasa nyaman memakainya tiap hari karena ringan dan tidak dempul

Cocok dengan kulitku dan ini orderan yg kedua kalinya', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-mszpyejqv37o54', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-mszpyejoit5222']::text[], 'shopee:109392172103', E'2026-09-11T15:11:47Z'),
  ('28703848546', E'n*****8', 5, E'Tekstur:cair dan lembut gampang meresap
Kenyamanan:nyaman saat di pakai di muka', array['https://down-id.img.susercontent.com/file/id-11134103-822wj-mpb08in6u0i4fc']::text[], 'shopee:100232244922', E'2026-06-10T15:38:08Z'),
  ('28703848546', E'n*****2', 5, E'Tekstur:lembut cepat meresap
Kenyamanan:nyaman dipakai, baunya harum semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mr2m6a1tz40726']::text[], 'shopee:105078946836', E'2026-07-25T06:57:46Z'),
  ('28703848546', E'r*****6', 5, E'Tekstur:bagus
Cocok untuk:kulit semua orang
Aroma:harum banget

Recommended seller Dateng lengkap ada 3 barang', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk4-manhrh9hqbrye9']::text[], 'shopee:46821103670', E'2025-06-06T01:24:40Z'),
  ('28703848546', E'6********x', 5, E'Kenyamanan:nyaman mudah menyerap kewajah tdk lengket
Tekstur:halus lembut wangi

Cream nya ringan tdk lengket dan mudah menyerap ke wajah.. Semoga cocok dan cepat hasil nya... Pengiriman nya cepat dan amanah terimakasih', array[]::text[], 'shopee:96832801759', E'2026-04-23T21:45:59Z'),
  ('28703848546', E't*****_', 5, E'Pesanan sudah sampai dan pesanan juga sesuai, terima Kasih yaa..', array['https://down-id.img.susercontent.com/file/id-11134103-822wo-mlj0f8z78d8v0f', 'https://down-id.img.susercontent.com/file/id-11134103-822wh-mlj0fe13cgzm80']::text[], 'shopee:91213865808', E'2026-03-07T08:46:51Z'),
  ('28703848546', E'Pembeli Shopee', 5, E'Tekstur:lembut
Cocok untuk:semua jenis kulit
Kenyamanan:halus

Aq pesan paket produk kemasan baru.. 
Tp untuk Serum d kirim kemasan lama
Tp pesan 1 dikirim 2, gpp deh
Terimakasih min.. 

Untuk day + night cream nya udah produk kemasan baru 
Sip', array['https://down-id.img.susercontent.com/file/id-11134103-7rasl-m5y34zmhmizh6a', 'https://down-id.img.susercontent.com/file/id-11134103-7rash-m5y34znlji1i3e']::text[], 'shopee:30357271700', E'2025-02-07T08:45:45Z'),
  ('28703848546', E'i*****o', 5, E'Seller nya gercep, dikirim di hari yg sama. Sesama Bogor, sehari sampai. Packing rapi pake bubblewrap tebel. Baru pertama coba', array['https://down-id.img.susercontent.com/file/id-11134103-822wl-mpbrl0jcpbtb9e']::text[], 'shopee:100362049009', E'2026-06-11T04:31:23Z'),
  ('28703848546', E'a*****p', 5, E'Tekstur:sangat lembut dan nyaman. lengket juga.
Cocok untuk:wajah dan leher.
Kualitas:serum memberikan hasil yang memuaskan.', array['https://down-id.img.susercontent.com/file/id-11134103-7rasi-m1awuum1w6n989']::text[], 'shopee:17130573972', E'2024-10-13T06:17:35Z'),
  ('28703848546', E'f*****o', 5, E'Pengiriman cepat
Packing rapi.
Lumayan dapat harga diskon
Respon penjual cepat
Yang di order sesuai', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mf3on345slcce1']::text[], 'shopee:75266747997', E'2025-09-26T13:21:58Z'),
  ('28703848546', E'i*****2', 5, E'Kenyamanan:saya nyaman pakai produk ini setiap hari
Tekstur:tekstur lembut dan mudah meresap diwajah saya', array['https://down-id.img.susercontent.com/file/id-11134103-822wr-mn7pz9aigufcbf', 'https://down-id.img.susercontent.com/file/id-11134103-822wn-mn7pz9ashudk75']::text[], 'shopee:96229287545', E'2026-04-18T21:38:13Z'),
  ('28703848546', E's***********t', 5, E'Kenyamanan:sangat nyaman
Tekstur:lembut

Makasih seller dan maksih shopee pesananku uda sampai, baru pertama nyoba semoga cocok dn bersih flek aku', array['https://down-id.img.susercontent.com/file/id-11134103-822wq-mncsj02hvaioc6']::text[], 'shopee:96653471901', E'2026-04-22T11:18:57Z'),
  ('28703848546', E't*******a', 5, E'Tekstur:lembut wangi cepat meresap
Cocok untuk:semua jenis kulit
Aroma:wanginya enak seger

Sudah langganan ,hasilnya sampai saat ini aman nyaman sehat kulit wajah..perlahan keluhan mulai berkurang', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mff68usb0f7y66']::text[], 'shopee:75436565449', E'2025-10-04T08:13:54Z'),
  ('28703848546', E's*******1', 5, E'Cocok untuk:semoga cocok
Tekstur:lembut
Kualitas:mantap', array['https://down-id.img.susercontent.com/file/id-11134103-7rasl-m0vnev9ptlxye0']::text[], 'shopee:16902528737', E'2024-10-02T13:09:40Z'),
  ('28703848546', E'i*****e', 5, E'Tekstur:lembut
Cocok untuk:perawatan
Kenyamanan:nyaman

Semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7rasi-m2nz78bflgw475', 'https://down-id.img.susercontent.com/file/id-11134103-7rasa-m2nz78bpl1made', 'https://down-id.img.susercontent.com/file/id-11134103-7rasg-m2nz78bpl1rz09', 'https://down-id.img.susercontent.com/file/id-11134103-7rash-m2nz78bflghv7d', 'https://down-id.img.susercontent.com/file/id-11134103-7rasg-m2nz78bpl2a9f9']::text[], 'shopee:19173675063', E'2024-11-16T14:45:27Z'),
  ('28703848546', E't*************1', 5, E'Tekstur:teksturnya lembut banget
Kenyamanan:produk nyaman saat di pakai di kuka

Semoga ada khasiatnya ya, ini buat mamah saya semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mr3yipv72ebk5a', 'https://down-id.img.susercontent.com/file/id-11134103-81ztn-mr3yj0b3bq4gee']::text[], 'shopee:105091486182', E'2026-07-26T03:45:32Z'),
  ('28703848546', E'v*****1', 5, E'Ikhtiar yg kesekian kalinya, semoga cocok pakai rangkaian skincare ini thank you kak dpt harga flash sale', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mv1r9qtpf7d0e3']::text[], 'shopee:116469151752', E'2026-11-02T12:06:53Z'),
  ('28703848546', E'm*****i', 5, E'Tekstur:ringan dan mudah meresap
Kenyamanan:tidak lengket nyaman

Baru seminggu pemakain overall lumayan bagus', array[]::text[], 'shopee:101143188938', E'2026-06-19T00:45:25Z'),
  ('28703848546', E's************3', 5, E'Tekstur:lembut mudah meresap
Kenyamanan:cocok dikulit saya

Alhamdulillah sdh sampai 
untuk pemakaian disaya cocok 
terimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mpbm6bzni77v22', 'https://down-id.img.susercontent.com/file/id-11134103-822wm-mpbm6c10bfnzbd']::text[], 'shopee:100328249199', E'2026-06-11T01:48:49Z'),
  ('28703848546', E'a*****r', 5, E'Kemarin coba serum amuranya enak banget di kulit, sekarang coba krim dan serumnya semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0r-mdstgbd4bwr353', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0u-mdstgbd4bwjy7a', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0t-mdstgbd4bwwo47', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0p-mdstgbd4n5jffa']::text[], 'shopee:69648465867', E'2025-08-24T10:55:50Z'),
  ('28703848546', E's********0', 5, E'Cocok Untuk:skin care biar glowing
Manfaat:mencerahkan
Tekstur:crem

Baru mau coba ini produk. Moga cocok.', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-msi37rbpktmo0f']::text[], 'shopee:107920428097', E'2026-08-30T06:44:01Z'),
  ('28703848546', E'a*****x', 5, E'Alhamdulillah paket diterima dengan baik dan benar sesuai dengan kebutuhan', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mkx7e4ot6ih25c', 'https://down-id.img.susercontent.com/file/id-11134103-8224w-mkx7e4oywzy97b']::text[], 'shopee:89334771790', E'2026-02-20T02:06:54Z'),
  ('28703848546', E'a*********5', 5, E'Tekstur:lembut
Kenyamanan:nyaman di pake dan meresap dikulit

Baru pertama pakai, smoga cocok😍', array['https://down-id.img.susercontent.com/file/id-11134103-7rasd-m3ks1ccd5vbo68']::text[], 'shopee:21350734506', E'2024-12-09T14:18:34Z'),
  ('28703848546', E's********h', 5, E'Tekstur:ringan
Cocok untuk:kulit kering
Aroma:haruum', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mj27d0zhklqbe7', 'https://down-id.img.susercontent.com/file/id-11134103-82252-mj27d0zhm0ar85', 'https://down-id.img.susercontent.com/file/id-11134103-8224t-mj27d0zrptdvd7', 'https://down-id.img.susercontent.com/file/id-11134103-8224q-mj27d0zrr7yb03']::text[], 'shopee:84077191500', E'2026-01-04T03:40:14Z'),
  ('28703848546', E't*******a', 5, E'Tekstur:tekstur baik mudah menyerap
Cocok untuk:semua jenis kulit
Aroma:wangi segar

kulit terasa cerah dan sehat ternutrisi', array['https://down-id.img.susercontent.com/file/id-11134103-82251-mh0jeupiobv3c1']::text[], 'shopee:78893178465', E'2025-11-13T12:50:05Z'),
  ('28703848546', E'd*****i', 5, E'Tekstur:belum dicoba
Cocok untuk:belum dicoba
Kenyamanan:belum dicoba

Makasih kak, paketnya sesuai pesanan. Exp tahun 2027. Maaf belum bisa kasih komentar, karena belum dicoba. Semoga cocok di muka. 🙏🏻🙏🏻🙏🏻', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkc-m6tdnw6wobw4f9']::text[], 'shopee:31857953752', E'2025-03-01T06:58:14Z'),
  ('28703848546', E'a*****a', 5, E'Kenyamanan:lembut n nyaman dikulit
Tekstur:lembut

Baru mw coba... semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-822wp-moagw84sfwum76', 'https://down-id.img.susercontent.com/file/id-11134103-822wq-moagw84shbf259']::text[], 'shopee:98349940893', E'2026-05-16T01:16:26Z'),
  ('28703848546', E'a**************n', 5, E'Tekstur:teksturnya lembut
Kenyamanan:bangus banvet tidaknlengket

Mudah menyerap ke kulit', array['https://down-id.img.susercontent.com/file/id-11134103-822wu-mprnn1kmdedd5e', 'https://down-id.img.susercontent.com/file/id-11134103-822wp-mprnn1kmesxt48', 'https://down-id.img.susercontent.com/file/id-11134103-822wo-mprnn1kmg7i972']::text[], 'shopee:101610203594', E'2026-06-22T07:35:28Z'),
  ('28703848546', E'y*****1', 5, E'Kenyamanan:nyaman dipake smoga cocok
Tekstur:lembut ceoat meresap', array['https://down-id.img.susercontent.com/file/id-11134103-822ws-mopf8ppf8etdb9', 'https://down-id.img.susercontent.com/file/id-11134103-822wq-mopf8ppf9tdt97', 'https://down-id.img.susercontent.com/file/id-11134103-822wi-mopf8ppfb7y93b', 'https://down-id.img.susercontent.com/file/id-11134103-822wp-mopf8ppfcmip80']::text[], 'shopee:99118151495', E'2026-05-26T12:39:16Z'),
  ('28703848546', E'v*****a', 5, E'Tekstur:lembut
Cocok untuk:kulit sensitif
Kenyamanan:nyaman

smoga cocok dan bakal jd skincare aku
pengiriman cepat poll harga bersahabat👍🏻👍🏻❤‍🔥❤‍🔥', array['https://down-id.img.susercontent.com/file/id-11134103-7ras9-m5oxxy35yjya59', 'https://down-id.img.susercontent.com/file/id-11134103-7rask-m5oxxy35yjrsef', 'https://down-id.img.susercontent.com/file/id-11134103-7ras9-m5oxxy35yjwg3e']::text[], 'shopee:29850419143', E'2025-01-31T23:02:03Z'),
  ('28703848546', E'c*****e', 5, E'Kenyamanan:saya merasa nyaman memakai produk ini setiap hari
Tekstur:teksturnya lembut

Udah repeat order beberapa kali.trima kasih seller dan shopee', array['https://down-id.img.susercontent.com/file/id-11134103-822wk-mp7s62pv8a2oec']::text[], 'shopee:99944170006', E'2026-06-08T09:34:09Z'),
  ('28703848546', E's******************r', 5, E'Tekstur:Lembut tidak lengket mudah menyerap
Cocok untuk:Kulit bejerawat dan flek
Aroma:Wanginya enak tidak menyengat', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mik5zycovfggd0', 'https://down-id.img.susercontent.com/file/id-11134103-8224s-mik5zycw3aivba', 'https://down-id.img.susercontent.com/file/id-11134103-8224u-mik5zycw4p3b8e']::text[], 'shopee:82549882908', E'2025-12-22T12:16:35Z'),
  ('28703848546', E'i**********1', 5, E'Kenyamanan:nyaman saat dipakai
Tekstur:lembut dan mudah menyerap di kulit

Alhamdulillah barang sudah diterima dengan baik dan recommended banget belanja disini... terimakasih', array[]::text[], 'shopee:99990812167', E'2026-06-08T21:55:44Z'),
  ('28703848546', E'r*******0', 5, E'Tekstur:lembut dan nyaman
Cocok untuk:semua jenis kulit
Aroma:harum', array['https://down-id.img.susercontent.com/file/id-11134103-8224s-mk6r0fpqyqdd23', 'https://down-id.img.susercontent.com/file/id-11134103-82252-mk6r0fpqt43p90']::text[], 'shopee:87242393199', E'2026-02-01T13:17:55Z'),
  ('28703848546', E'e**********0', 5, E'Tekstur:kental
Cocok untuk:semua jenis kulit
Aroma:harum yg kembut

Pengemasan bagus, rapi, pengiriman tepat wkt, produk ori dan dpt harga hemat 😊', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk6-mapfgsbv599gd2']::text[], 'shopee:47122152020', E'2025-06-07T09:56:24Z'),
  ('28703848546', E'h*****2', 5, E'Tekstur:nyaman
Cocok untuk:semua kulit mungkin
Aroma:wangi

Barang udah sampai.. udah di coba jg tekstur nya lembut.. semoga cocok di aku', array['https://down-id.img.susercontent.com/file/id-11134103-8224x-mh46jy543f9pf2']::text[], 'shopee:79098394837', E'2025-11-16T02:03:19Z'),
  ('28703848546', E't******_', 5, E'Pesanan sudah sampai dan sesuai pengiriman juga cepat gerima kasih', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-muisuvlowbus20', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-muisvb6nwnwq5d']::text[], 'shopee:114667530276', E'2026-10-20T05:21:44Z'),
  ('28703848546', E'y*****2', 5, E'mudah meresap:produk asli, semoga cocok
aroma segar:segar
tekstur lembut:lembut', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mvlcwv6qtcsl85', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-mvlcwv6xztag9c', 'https://down-id.img.susercontent.com/file/id-11134103-81zto-mvlcwv6y17uw58', 'https://down-id.img.susercontent.com/file/id-11134103-81ztc-mvlcwv6y2mfc80']::text[], 'shopee:118235409215', E'2026-11-16T05:44:58Z'),
  ('28703848546', E'n*********n', 5, E'Tekstur:lembut
Manfaat:mencerahkan

Dari kandungannya sangat cocok untuk mencerahkan wajah', array['https://down-id.img.susercontent.com/file/id-11134103-82251-mkg1sogx7ri8aa', 'https://down-id.img.susercontent.com/file/id-11134103-82251-mkg1soh7ttza96', 'https://down-id.img.susercontent.com/file/id-11134103-8224x-mkg1soh7v8jq04', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mkg1soh7wn4602', 'https://down-id.img.susercontent.com/file/id-11134103-8224q-mkg1soh7y1om13']::text[], 'shopee:87996349013', E'2026-02-08T01:43:28Z'),
  ('28703848546', E'd********f', 5, E'Tekstur:lembut
Cocok untuk:seblmnya bagus
Aroma:wangi', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0l-mdfr06cjxpp4f8', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0g-mdfr06cjz49kbd', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0h-mdfr06ck0iu0fa', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0h-mdfr06ck1xeg55', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0i-mdfr06ck3byw30']::text[], 'shopee:68241711223', E'2025-08-15T07:13:50Z'),
  ('28703848546', E'g**************a', 5, E'Alhamdulillah paketnya sudah diterima dengan baik dan sesuai dengan pesanan. Semoga berjodoh dengan kulit wajahku.', array['https://down-id.img.susercontent.com/file/id-11134103-822wu-mny2o6zb0g028a']::text[], 'shopee:97682051449', E'2026-05-07T08:45:00Z'),
  ('28703848546', E'e*******1', 5, E'Pesanannya diterima dengan baik. dan pengiriman sangat cepat
baru mau coba, kalau cocok bakalan order lagi', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mv18x6rnkkjp44', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mv18x6rmy3gpeb', 'https://down-id.img.susercontent.com/file/id-11134103-81ztn-mv18x6rrtog1ec']::text[], 'shopee:116449795940', E'2026-11-02T03:31:44Z'),
  ('28703848546', E'r*************9', 5, E'Manfaat:menyehatkan kulit wajah
Tekstur:Lembut
Cocok Untuk:kulit wajah

Brg udah sampe pengiriman cepat packing rapi barang aman
Terimakasih seller aku cocok bgt pakai produk ini karena kulitku sensitif jadi gabisa sembarang asal pakai produk tp nemu ini jd jatuh cinta kulitku sehat dan cerah
Ada sedikit perubahan kemasan mungkin ya, kemasan skrg agak beda dari sebelumnya yg sisinya bulat oval tp yg skrg jadi kotak', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-muj4bpdvtclh68', 'https://down-id.img.susercontent.com/file/id-11134103-81ztk-muj4bpdwlfy8b4']::text[], 'shopee:114693093794', E'2026-10-20T10:44:47Z'),
  ('28703848546', E'b********p', 5, E'tekstur lembut:lembut
mudah meresap:gampang meresap
tidak lengket:tidak lengket dikulit

Udah cocok pake ini', array[]::text[], 'shopee:119109780980', E'2026-11-25T08:32:39Z'),
  ('28703848546', E'u*****a', 5, E'Tekstur:sangat lembut dan nyaman
Cocok untuk:all type skin
Aroma:wangi dan menenangkan', array['https://down-id.img.susercontent.com/file/id-11134103-82250-mkvicyibiwhv40']::text[], 'shopee:89201325676', E'2026-02-18T21:39:29Z'),
  ('28703848546', E'i**********i', 5, E'Tekstur:lembut dan ringan di pakai
Cocok untuk:kulit sensitif
Aroma:wanginya kembut dan tidak menyengat', array['https://down-id.img.susercontent.com/file/id-11134103-8224y-mkrdd8fkxudg56', 'https://down-id.img.susercontent.com/file/id-11134103-8224y-mkrdd8f619fq22']::text[], 'shopee:88913144593', E'2026-02-16T00:02:10Z'),
  ('28703848546', E'f*****8', 5, E'Kenyamanan:saya merasa nyaman memakai produk ini setiap hari
Tekstur:teksturnya lembut dan mudah meresap di kulit saya, wajah saya menjadi lebih cerah dan halus setelah pakai ini', array[]::text[], 'shopee:96019126946', E'2026-04-16T23:37:09Z'),
  ('28703848546', E'n*****i', 4, E'Kenyamanan:nyaman seger
Tekstur:halus, lembut

Serumnya wangi cepet menyerap 
Reglow skincare new perfect glowing waitening serum di formulasikan dengan perpaduan tranexamic Niacinemide dpt membantu mencerahkan kulit wajah', array['https://down-id.img.susercontent.com/file/id-11134103-822wl-mn1j3uliornk2f', 'https://down-id.img.susercontent.com/file/id-11134103-822wk-mn1j455urlkx64']::text[], 'shopee:95738478017', E'2026-04-14T13:41:25Z'),
  ('18868478621', E'd***********i', 5, E'Tekstur:ringan dan mudah menyerap
Pencerahan:lebih cerah dg pemakaian rutin

Selalu repeat order karena secocok itu pake serum ini. Wajah q yang tadinya kusam dan belang sekarang perlahan² jadi lebih cerah dan warna kulit lebih merata. Terima kasih seller', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mq9rfzmvydjj19', 'https://down-id.img.susercontent.com/file/id-11134103-81ztg-mq9rfzmvzs3z37', 'https://down-id.img.susercontent.com/file/id-11134103-81ztj-mq9rfzmw2l8vd6', 'https://down-id.img.susercontent.com/file/id-11134103-81ztc-mq9rfzmw3ztb24']::text[], 'shopee:103545566092', E'2026-07-05T00:03:10Z'),
  ('18868478621', E'd***********i', 5, E'Tekstur:ringan
Pencerahan:setelah pemakaian rutin bisa merata kan warna kulit

Ini pembelian entah keberapa kali, karena q merasa cocok bgt pake serum ini. Wajah jadi lebih cerah dan halus. Bisa menyamarkan warna hitam di bawa mata jg. Terima kasih seller', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mq9rfzmqyku832', 'https://down-id.img.susercontent.com/file/id-11134103-81ztj-mq9rfzmqzzeo88', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mq9rfzmqap6z9a', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mq9rfzpat5oia7']::text[], 'shopee:103545103662', E'2026-07-05T00:00:22Z'),
  ('18868478621', E'u*****h', 5, E'Mantap banget pokonya,dah kedua kalinya beli ini dan emang semuanya bagus banget dimuka
Cocok pokonya pake ini,gada lagi jerawat yg muncul dan bekas jerawat juga pudar
Mantap deh pokonya,semoga sukses selalu dan menjadi berkah bagi semua', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk5-m6svxrkycies2d', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk9-m6svxrkydwz8ca']::text[], 'shopee:31834240093', E'2025-02-28T22:44:54Z'),
  ('18868478621', E'm*****************a', 5, E'Tekstur:lembut
Keaslian:belum tau
Efek:br pertama pakai

aQ pesen nya  yang putih ,,
Kenapa yg datang kuning', array['https://down-id.img.susercontent.com/file/id-11134103-7rase-m5gz7gcrsxdy6d', 'https://down-id.img.susercontent.com/file/id-11134103-7rasb-m5gz7gdvraw8f2', 'https://down-id.img.susercontent.com/file/id-11134103-7rasc-m5gz7gcrsxeeb9']::text[], 'shopee:29321097412', E'2025-01-26T09:08:05Z'),
  ('18868478621', E's*****h', 5, E'Serumnya bagus bgt buat kukit wajah ku makin cerah jadi berasa sehat bangen kulit ku. Makasih reglow next order disini lagi..', array['https://down-id.img.susercontent.com/file/id-11134103-7r98w-lxbzb22u46tp8c']::text[], 'shopee:15726153891', E'2024-07-05T02:22:57Z'),
  ('18868478621', E'm****m', 5, E'Pengiriman cepat, udah repeat kesekian kali produknya bagus original, terimakasih seller 🥰', array['https://down-id.img.susercontent.com/file/id-11134103-7r98x-lxq8q82ch40a15']::text[], 'shopee:15845459427', E'2024-07-15T02:07:34Z'),
  ('18868478621', E'r*****5', 5, E'Profil Kecantikan:untuk smua jenis kulit
Wangi:segar
Tips Pengguna:gunakan stiap pagi dan malam hari

Barang sudah sampai sesuai dengan pesanan, makasih yaa..
Maaf Bru kasih ulasan, karna dicobain dlu. Tp sejauh ini muka ok smoga cocok terus biar bisa order lgi.', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mr7hjf1gx5vreb']::text[], 'shopee:105351249693', E'2026-07-28T15:06:11Z'),
  ('18868478621', E'4*****n', 5, E'Baru pertama kali beli dan baru mau coba semoga cocok.... 
Puas dg layanan toko, pengemasan sngat rapi, aman, dan pengiriman cepat sekali 3 hari sdh sampai rumah (kalimantan) best deh pokoknya... Semoga produknya best juga di kulit akuh
Thanks, semoga slalu amanah', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mnl47ybidpfk05']::text[], 'shopee:97299216275', E'2026-04-28T06:54:47Z'),
  ('18868478621', E'i***8', 5, E'efek lembap:kulit lembab dan halus
daya serap:bagus
tekstur serum:ringan

Maaf baru review....paket sudah kami terima 2 hari yang lalu oacking aman dan barang aman juga, untuk kedua kalinya co disini, tetimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mu2ws43i7qiu93', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mu2ws43i0pon6e']::text[], 'shopee:113166825704', E'2026-10-09T02:10:57Z'),
  ('18868478621', E'd******_', 5, E'Tekstur:cair
Keaslian:asi
Efek:flek hitam

Pengiriman cepat , isi serumnya hanya setengah dari botolnya. Semog cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7rasc-m3dozka0diq70a']::text[], 'shopee:20423096214', E'2024-12-04T15:12:29Z'),
  ('18868478621', E'e*********a', 5, E'Tekstur:lembut dan halus
Pencerahan:efektif kalo rajin pake

Udh hampir 2th pke cuma tipe kulitku mmg membandel jg gak terlalu efektif krna gak rajin pake hehehe', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mrjq12tj8kcla9', 'https://down-id.img.susercontent.com/file/id-11134103-81ztf-mrjq2fs6407aa0']::text[], 'shopee:106680134854', E'2026-08-06T04:50:23Z'),
  ('18868478621', E'd*****y', 5, E'Tekstur:sangat lembut dan nyaman dipakai
Keaslian:peoduk asli
Efek:moist atau lembab

terima kasih reglow , saya sdh pakai 2 tahun dan aman , nyaman, bikin wajah glowing. sukses berkah selalu aamiin', array['https://down-id.img.susercontent.com/file/id-11134103-7rask-m3iwtxg1uoen1d']::text[], 'shopee:21333836688', E'2024-12-08T06:56:51Z'),
  ('18868478621', E'd***********i', 5, E'Tekstur:cair
Pencerahan:warna kulit lebih merata

Sudah repeat order kesekian kalinya untuk produk ini, karena bener² cocok. Dg pemakaian teratur kulit q yng belang karena paparan matahari, pelan² jadi lebih merata warnanya.', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-msq59csl883s07', 'https://down-id.img.susercontent.com/file/id-11134103-81ztk-msq59csh0iru56', 'https://down-id.img.susercontent.com/file/id-11134103-81ztq-msq59ct9oy6e56', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-msq59d1f40sif7', 'https://down-id.img.susercontent.com/file/id-11134103-81ztd-msq59d28ly4lc6']::text[], 'shopee:108475857114', E'2026-09-04T22:11:28Z'),
  ('18868478621', E'5********t', 5, E'Tekstur:Serumnya ringan, mudah menyerap dan tidak lengket di kulit
Pencerahan:Wajah jadi lebih cerah, lembab dan halus

Sudah pesan yang kedua kali
Alhamdulillah cocok di kulit
Dan kulit jadi lebih cerah dan halus', array['https://down-id.img.susercontent.com/file/id-11134103-822wh-mnf1ryveaha91b', 'https://down-id.img.susercontent.com/file/id-11134103-822wj-mnf1ryvft9fs35']::text[], 'shopee:96864037142', E'2026-04-24T00:52:27Z'),
  ('18868478621', E'n*****n', 5, E'Tekstur:konsisten yg kental dan mudah diaplikasikan
Efek:mencerahkan kulit
Keaslian:terverifikasi dan otentik

Sudah lama pakai produk ini, wajah jadi halus, lembut, TDK ada jerawat,, sukses selalu', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk4-maruhbq7uyhwa3', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk2-maruhbq7wd2cdd', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk2-maruhbq7xrms6b', 'https://down-id.img.susercontent.com/file/id-11134103-7rbkb-maruhbq7z678d5', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk3-maruhbq80kro36']::text[], 'shopee:47583439512', E'2025-06-09T02:35:43Z'),
  ('18868478621', E'y*****4', 5, E'Tekstur:menyerap
Pencerahan:cocok

Alhamdulillah... 
Barang sudah sampai dengan selamat
Sudah diterima dengan baik
Seller ramah
Toko amanah
Terimakasih 
Semoga langganan
Semoga berkah untuk kita semua
Aamiin...', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mqez1na4d8g28a']::text[], 'shopee:103977906595', E'2026-07-08T15:38:48Z'),
  ('18868478621', E'n*********3', 5, E'Tekstur:kental tapi cair..gimana ya...
Pencerahan:belum tau

Alhamdulillah akhirnya kebeli ini..semoga ada diskon lagi. ,,aku belum punya night cream nya.. packing mah ga usah diragukan,,super duper aman...terimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-822wk-mpk8qu0on7ymf6']::text[], 'shopee:100850873387', E'2026-06-17T02:54:04Z'),
  ('18868478621', E'r*****o', 5, E'Tekstur:lembut dan wangi
Keaslian:original
Efek:lembab dan mencerahkan

cocok bgt pke produk reglow. new packaging nya bagus mewah.  tp agak sulit buka facial wash nya. . heeheh', array['https://down-id.img.susercontent.com/file/id-11134103-7rash-m5u44h2zt0gt01', 'https://down-id.img.susercontent.com/file/id-11134103-7rasi-m5u44h2zuf19c2', 'https://down-id.img.susercontent.com/file/id-11134103-7rasl-m5u44h2zvtlp4a', 'https://down-id.img.susercontent.com/file/id-11134103-7rash-m5u44h2zymql8d']::text[], 'shopee:30089038193', E'2025-02-04T14:02:32Z'),
  ('18868478621', E'd*****5', 5, E'Tekstur:nyaman gabikin gatal dimuka
Efek:mencerahkan
Keaslian:ori

Baru 3 hari pemakaian alhamdulillah amaan dan semoga glowing gak lama lagi', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mifv78rx9ers6f', 'https://down-id.img.susercontent.com/file/id-11134103-8224r-mifv78rvxngh3c']::text[], 'shopee:82252226269', E'2025-12-19T11:53:06Z'),
  ('18868478621', E't*********i', 5, E'Tekstur:ringan
Pencerahan:cukup baik

Aku udah pake reglow habis 4 paket dan hasilnya emang bagusss, tapi aku sempet berenti karena mau coba skincare lain 
Tapi sekarang aku mau balik lagi ke reglow ini karena emang bagus dan aku juga cocokk, yang sekarang versi kemasan baru lebih menarik perhatian dan creamnya juga sekarang ada spatulanya jadi lebih higienis 🫶🫶🥰', array[]::text[], 'shopee:96920144513', E'2026-04-24T13:26:18Z'),
  ('18868478621', E's*****6', 5, E'Tekstur:cair
Keaslian:ori
Efek:mencerahkan kulit

Paket sudah nyampe pengemasan rapih pengiriman cepat barang ori sesuai pesanan, mudah2an cocok pake ini', array['https://down-id.img.susercontent.com/file/id-11134103-7rasa-m2f6lht31pz498']::text[], 'shopee:18071804646', E'2024-11-10T10:53:17Z'),
  ('18868478621', E's*****8', 5, E'Tekstur:cair
Efek:bagus
Keaslian:asli

efeknya bgs banget kalo dipake rutin tiap skincare', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk6-maqqtvjs8j94e3']::text[], 'shopee:47404205033', E'2025-06-08T08:03:25Z'),
  ('18868478621', E'c*********7', 5, E'Tekstur:tekstur serumny lembut dan tidak lengket
Pencerahan:warna kulit lebih seger menggunakan serum ini... mantap

pesanan datang kemasan rapi sangat suka nyaman dipakai... tekstur lembut dan glowing yah semoga cocok terus terimakasih ya semoga sehat selalu', array[]::text[], 'shopee:106252349056', E'2026-08-03T14:28:22Z'),
  ('18868478621', E'p*********a', 5, E'Tekstur:cair
Keaslian:insha Allah amanah penjualnya
Efek:smoga kulit muka sy jd lebih sehat', array['https://down-id.img.susercontent.com/file/id-11134103-7ras8-m5cym1u8zeae7f']::text[], 'shopee:29275226897', E'2025-01-23T13:36:29Z'),
  ('18868478621', E'l*****4', 5, E'produk ori dan pesanan sesuai. sampai nya juga cpt bgt seduai estimadii', array['https://down-id.img.susercontent.com/file/id-11134103-7rasa-m1rpvmch3in235']::text[], 'shopee:17349106362', E'2024-10-25T00:24:12Z'),
  ('18868478621', E'd*****e', 5, E'Manfaat:mencerahkan wajah
Pengalaman Penggunaan:membuat wajah sehat
Kemasan:simple

Alhamdulillah... 
Barang sudah sampai 
barang dikirim sesuai pesanan 
Tidak ada yang kurang 
Pengemasan rapi dan aman
Barang sesuai gambar
Barang bagus 
Jangan ragu beli disini

Trima kasih...', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-mtdh6khrpuyv31']::text[], 'shopee:110640081064', E'2026-09-21T06:30:45Z'),
  ('18868478621', E'a*****3', 5, E'Wangi:enak wanginya
Profil Kecantikan:aman untuk semua usia dan bisa memudarkan flek maupun bekas jerawat walaupun harus rutin dan sabar supaya hasilnya keliatan
Manfaat:membuat kulit lebih halus dan lembut

Semoga sih kalau rutin bener2 dapet hasil yang maksimal', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mt7qwhqqw93d68']::text[], 'shopee:110182771706', E'2026-09-17T06:46:22Z'),
  ('18868478621', E'v**************a', 5, E'Tekstur:oke
Efek:mencerahkan kulit
Keaslian:ori

sudah 2 bulan ini pakai reglow Alhamdulilah....yg totol jerawat masih pertama kali nyoba semoga cocok,tks yaa kak dah diusahakan cpt kirimnya', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkb-m9jymjtihfya8c']::text[], 'shopee:41533198122', E'2025-05-09T08:46:00Z'),
  ('18868478621', E'a*********r', 5, E'Manfaat:memberikan nutrisi untuk kulit wajah
Pengalaman Penggunaan:mudah digunakan
Profil Kecantikan:warna kulit sawo matang dan kulit normal

Terimakasih seller sudah amanah dan semoga sehat selalu 🙏🏼', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mv0v9yxrltl240']::text[], 'shopee:116396342771', E'2026-11-01T21:10:45Z'),
  ('18868478621', E'a*****3', 5, E'Tekstur:lembut ringan
Keaslian:oke
Efek:oke

Pembelian ke2 alhamdulillah cocok bagus juga serumnya, packingnya bagus make buble wrap', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk0-m6fzncj79qpo25']::text[], 'shopee:31309028178', E'2025-02-19T21:53:28Z'),
  ('18868478621', E'd***********_', 5, E'Pertama kali cobain produk reglow dr. Shindy semoga serumnya cocok,  next kalo cocok beli yg paketan, aromanya enak lembur tekstur nya aga cair dibnding skincare aku yg sblm nya 👍', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mugidac95b0m63']::text[], 'shopee:114468337783', E'2026-10-18T14:54:12Z'),
  ('18868478621', E'x********h', 5, E'Tekstur:lembut tidak lengket dan cepat menyerap di kulit,bikin kulit jdi lembab
Pencerahan:warna kulit jadi merata

Saya suda ke sekian x nya beli alhmdulillah cocok kulitvwajah jdi kenyal dan bercahaya', array[]::text[], 'shopee:109641350815', E'2026-09-13T11:52:18Z'),
  ('18868478621', E'm*****k', 5, E'Tekstur:tekstur cair
Efek:memberikan hasil yang bagus
Keaslian:terverifikasi dan otentik

Udh cocok pemakaian bbrp bulan semoga kualitas selalu amanah', array['https://down-id.img.susercontent.com/file/id-11134103-8224z-mi0tasqj79qbe3']::text[], 'shopee:81089687414', E'2025-12-08T22:45:08Z'),
  ('18868478621', E's***********h', 5, E'Keaslian:teejamin asli
Kualitas:serum nya bagus banget

Serum reglow bagus bangen buat kulit ku yg aga berminyak bisa untuk mencerahkan jugaa suka sukaa. Next order disini lagi. Makasih ya miinn,😄🤗', array['https://down-id.img.susercontent.com/file/id-11134103-7r992-lxg8tkj88v1a80']::text[], 'shopee:15759044929', E'2024-07-08T02:04:45Z'),
  ('18868478621', E'y*****a', 5, E'Tekstur:pas
Efek:bagus
Keaslian:asli

Alhamdulillah sudah sampai pesanan nya, packing nya aman banget meski beli nya cuma 1. Terimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-8224q-mgj4dsb3qtqm7b']::text[], 'shopee:78043724982', E'2025-11-01T08:01:46Z'),
  ('18868478621', E'5********t', 5, E'Tekstur:Serumnya ringan cepat menyerap dan tidak lengket
Pencerahan:Wajah jadi lebih cerah

Beli serumnya yg kesekian kali
Hasilnya SDH keliatan di pembelian pertama', array['https://down-id.img.susercontent.com/file/id-11134103-822wj-mo9awp4tx8uc25', 'https://down-id.img.susercontent.com/file/id-11134103-822wn-mo9awp4tynesda', 'https://down-id.img.susercontent.com/file/id-11134103-822wr-mo9awp4u01z836', 'https://down-id.img.susercontent.com/file/id-11134103-822wk-mo9awp4u1gjo74', 'https://down-id.img.susercontent.com/file/id-11134103-822ws-mo9awp4u2v448c']::text[], 'shopee:98233691271', E'2026-05-15T05:49:37Z'),
  ('18868478621', E'a*****8', 5, E'Tekstur:memiliki tekstur yang bagus
Keaslian:produk autentik
Efek:memberikan hasil yang bagus

👍👍', array['https://down-id.img.susercontent.com/file/id-11134103-7rasb-m5jqch9now0644', 'https://down-id.img.susercontent.com/file/id-11134103-7rasj-m5jqch9now0m68']::text[], 'shopee:29531627410', E'2025-01-28T07:48:33Z'),
  ('18868478621', E'a*********r', 5, E'Tips Pengguna:digunakan pagi dan malam
Kemasan:aman dan tebal
Wangi:enak

Pertama kali beli. Semoga cocok. Terima kasih seller sudah amanah dan semoga sehat selalu 🙏', array['https://down-id.img.susercontent.com/file/id-11134103-822wr-mmg2bj6kkkcha8']::text[], 'shopee:93907740496', E'2026-03-30T12:35:40Z'),
  ('18868478621', E'd***********i', 5, E'Tekstur:ringan dan tidak lengket
Efek:mencerahkan kulit
Keaslian:original

Cukup efektif mencerahkan kulit wajah. Ini adalah pembelian kedua. Terima kasih seller', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mk27is2h13baed', 'https://down-id.img.susercontent.com/file/id-11134103-8224v-mk27is2l4kxw81']::text[], 'shopee:86822916140', E'2026-01-29T08:59:33Z'),
  ('18868478621', E'd***********i', 5, E'Tekstur:ringan mudah menyerap
Pencerahan:wajah lebih cerah setelah pemakaian rutin

Udah beberapa kali repeat order untuk produk ini. Karena sebagus itu.  Best bgt.', array['https://down-id.img.susercontent.com/file/id-11134103-822wl-mnyzn2c1ayv59f', 'https://down-id.img.susercontent.com/file/id-11134103-822wn-mnyzn2c1cdfle0', 'https://down-id.img.susercontent.com/file/id-11134103-822wg-mnyzn2c1ds0160']::text[], 'shopee:97717393543', E'2026-05-08T01:46:40Z'),
  ('18868478621', E'i***********4', 5, E'Tekstur:serumnya ringan, cepat menyerap dan tidak lengket
Pencerahan:wajah saya jadi lebih cerah dan kulit wajah jadi kenyal', array['https://down-id.img.susercontent.com/file/id-11134103-822wk-mo0hjjmx1pfm76', 'https://down-id.img.susercontent.com/file/id-11134103-822wh-mo0hjjmwrvgh63', 'https://down-id.img.susercontent.com/file/id-11134103-822wt-mo0hjjmwuolda1']::text[], 'shopee:97749595094', E'2026-05-09T01:26:17Z'),
  ('18868478621', E'p*****4', 5, E'Tekstur:teksturnya ringan, wangi dan mudah menyerah di wajah
Pencerahan:produk yang mbuat wahh saya cerah

Sudah nyaman pakai serum ini', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mnukwua2lptv51', 'https://down-id.img.susercontent.com/file/id-11134103-822wg-mnukwua2n4eb90']::text[], 'shopee:97564388558', E'2026-05-04T22:21:50Z'),
  ('18868478621', E'n******4', 5, E'Tekstur:ringan dan sangat cepat menyerap
Pencerahan:dipuji paksu karna sudah ada perubahan

Insyaallah mau order lagi😍', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-mq2i0nru4tfxe1', 'https://down-id.img.susercontent.com/file/id-11134103-81ztf-mq2i0nrug1z6e6']::text[], 'shopee:102719517457', E'2026-06-29T21:53:35Z'),
  ('18868478621', E'f*****3', 5, E'Tekstur:tekstur ringan cepat meresap
Pencerahan:seminggu pakai lebih cerah

Bagus, cair, cepat meresap, wangi sdikit, adem', array['https://down-id.img.susercontent.com/file/id-11134103-822wo-mptef294jg241a', 'https://down-id.img.susercontent.com/file/id-11134103-822wj-mptef294kumk04']::text[], 'shopee:101797076677', E'2026-06-23T13:13:21Z'),
  ('18868478621', E'r*****5', 5, E'Tekstur:kental

Sdh beberapa kali pakai, nyaman di kulit, tp tolong banyakin isinya dong owner, atau ganti warna botol yg transparan biar tau kapan semuanya mau habis', array['https://down-id.img.susercontent.com/file/id-11134103-822wh-mpsulbjrutjf54', 'https://down-id.img.susercontent.com/file/id-11134103-822wq-mpsulbjrw83v0e']::text[], 'shopee:101728437224', E'2026-06-23T03:39:09Z'),
  ('18868478621', E'e*********7', 5, E'Alhamdulillah serum nya datang dengan selamat sampai tujuan, pengiriman cepat sby ke sidoarjo,sip pokok e, perdana baru mau nyoba smga cocok....Aamiin ...makasih seller, shopee n kurir.', array['https://down-id.img.susercontent.com/file/id-11134103-822ws-mpvxbk7940ekd0', 'https://down-id.img.susercontent.com/file/id-11134103-822wr-mpvxbk83cmj32c']::text[], 'shopee:102016417308', E'2026-06-25T07:20:19Z'),
  ('18868478621', E'n*****4', 5, E'Tekstur:lembut dan tidak lengket
Pencerahan:Alhamdulillah di puji pak suami

Rekomended banget, pembelian ke3 sesuka itu🥰', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mrqxqwbcqlmp26', 'https://down-id.img.susercontent.com/file/id-11134103-81ztq-mrqxqwbfs5xc69', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mrqxqwbftkhs19']::text[], 'shopee:107045398608', E'2026-08-11T06:13:17Z'),
  ('18868478621', E'd*************i', 5, E'Tekstur:kental
Efek:hasil bagus
Keaslian:original

Alhamdulillah cocok di kulit harga juga bersahabat terima kasih', array['https://down-id.img.susercontent.com/file/id-11134103-8224o-mk5lu9gbjcat8e', 'https://down-id.img.susercontent.com/file/id-11134103-8224u-mk5lu9gbkqv983']::text[], 'shopee:87060454382', E'2026-01-31T18:05:35Z'),
  ('18868478621', E'n*********1', 5, E'Tekstur:lembut
Keaslian:adem
Efek:mencerahkan kulit

Alhamdulillah paket baru nyampe
Langsung di unboxing 
Barangnya sesuai pesanan
Dapt harga promo 🥳🥳🥳🥳
Thanks seller🙏', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk9-m8hcbbwyow7hc3']::text[], 'shopee:36904670320', E'2025-04-12T07:19:21Z'),
  ('18868478621', E'a************3', 5, E'pencerahan kulit:untuk noda hitam belum pudar, namun wajah terlihat lebih cerah
tekstur serum:testruknya ringan bikin kenyal,', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-muhripin1d6tba', 'https://down-id.img.susercontent.com/file/id-11134103-81ztq-muhripirycqv95']::text[], 'shopee:114599187622', E'2026-10-19T11:57:20Z'),
  ('18868478621', E'l****************7', 5, E'Tekstur:agak gel
Efek:gel
Keaslian:asli

Semoga cocok di kulitku, pengiriman aman dan cepat, thanks seller dan shopee..', array['https://down-id.img.susercontent.com/file/id-11134103-82251-mfs7b82sxij22c', 'https://down-id.img.susercontent.com/file/id-11134103-8224u-mfs7b82syx3i6f']::text[], 'shopee:76339408522', E'2025-10-13T11:30:59Z'),
  ('18868478621', E'f****3', 5, E'tekstur serum:ringan nyaman dikulit
pencerahan kulit:wajah lebih lembut
daya serap:cepat diserap

Prudok smpai dengan aman, masih dengan serum reglow tidak bisa pindah ke lain hati', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mvn4zc0xgjk88b', 'https://down-id.img.susercontent.com/file/id-11134103-81zth-mvn4zc0xhy4od9']::text[], 'shopee:118373633546', E'2026-11-17T11:47:46Z'),
  ('18868478621', E'd***********n', 5, E'tekstur serum:ringan dan nyaman saat diaplikasikan
pencerahan kulit:wajah terasa lebih cerah
daya serap:serum cepat menyerap

Barangnya ori semoga flek cepat hilanf dan mukaku tdk kusam lg makasih ya', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-mvq2gra94lqce3', 'https://down-id.img.susercontent.com/file/id-11134103-81ztj-mvq2gra9lgjl2f', 'https://down-id.img.susercontent.com/file/id-11134103-81ztg-mvq2gra9mv4134', 'https://down-id.img.susercontent.com/file/id-11134103-81ztf-mvq2gra9o9ohcd', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mvq2gra9po8xdf']::text[], 'shopee:118559897136', E'2026-11-19T13:03:35Z'),
  ('18868478621', E'y********n', 5, E'tekstur serum:tektru ringan cair, mudah d apkikasikan
pencerahan kulit:wajah lebih cerah, flek memudar
daya serap:serum cepat menyerap  dan nyaman

Sudah langganan d tmpt ini, pengiriman jg cepat', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mvtrxzfcd98m4f', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-mvtrxzfcg2diea']::text[], 'shopee:118819779371', E'2026-11-22T03:15:02Z'),
  ('18868478621', E'a*******0', 5, E'Tekstur:cair agak kental
Keaslian:asli
Efek:mencerahkan

Baru pakai sekali mudah2an cocok dan kembali beli lagi', array['https://down-id.img.susercontent.com/file/id-11134103-7rask-m2rpkhbpeakf27']::text[], 'shopee:19339635976', E'2024-11-19T05:35:05Z'),
  ('18868478621', E'n*****4', 5, E'Tekstur:ringan dan tidak panas
Pencerahan:Alhamdulillah pembelian ke2, sudah ada perubahan', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-mqadrjmcwwe81e', 'https://down-id.img.susercontent.com/file/id-11134103-81ztl-mqadrjl9w8hte0', 'https://down-id.img.susercontent.com/file/id-11134103-81ztj-mqadrjl9utxd6b']::text[], 'shopee:103615785213', E'2026-07-05T10:25:14Z'),
  ('18868478621', E'h****k', 5, E'Tekstur:serumnya ringan, cepat menyerap
Pencerahan:menyerahkan wajah yang kusam

Kulit saya yang berminyak cocok dengan serum ini', array['https://down-id.img.susercontent.com/file/id-11134103-822wn-mn10bfc9l2bs6c']::text[], 'shopee:95729332067', E'2026-04-14T04:56:53Z'),
  ('18868478621', E'h*********n', 5, E'Tekstur:halus
Efek:lembab
Keaslian:original

Udah lama saya make produk ini. Dan belum bersedia ganti dgn yang lain karena cocok', array['https://down-id.img.susercontent.com/file/id-11134103-8224o-mkw76130q1vka7', 'https://down-id.img.susercontent.com/file/id-11134103-8224z-mkw764ihs6bod7']::text[], 'shopee:89320473490', E'2026-02-19T09:16:55Z'),
  ('18868478621', E'i*****2', 5, E'Terimakasih paketnya sudah sampai dengan aman 👍🏻 produknya original dan sesuai, bagus untuk semua jenis kulit. Untuk yg pemula sangat cocok pakai Reglow 🥰', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mejj2bearif9fc', 'https://down-id.img.susercontent.com/file/id-11134103-81ztq-mejj2beev01u4b', 'https://down-id.img.susercontent.com/file/id-11134103-81ztl-mejj2behqy2r2b', 'https://down-id.img.susercontent.com/file/id-11134103-81zto-mejj2beqrf9dc3', 'https://down-id.img.susercontent.com/file/id-11134103-81ztk-mejj2beqstttbd']::text[], 'shopee:72858112096', E'2025-09-12T04:07:18Z'),
  ('18868478621', E'm********2', 5, E'Tekstur:cair cepet menyerap
Pencerahan:membuat kulit lembab dan mencerahkan kulit wajah', array['https://down-id.img.susercontent.com/file/id-11134103-822wh-mpa746luk3db42', 'https://down-id.img.susercontent.com/file/id-11134103-822wr-mpa746lulhxrbc', 'https://down-id.img.susercontent.com/file/id-11134103-822wo-mpa746lumwi71b', 'https://down-id.img.susercontent.com/file/id-11134103-822wh-mpa746luob2n77', 'https://down-id.img.susercontent.com/file/id-11134103-822wk-mpa746luppn30c']::text[], 'shopee:100223002924', E'2026-06-10T06:31:04Z'),
  ('18868478621', E'a*****_', 5, E'Tekstur:tidak terlalu cair
Keaslian:terverifikasi
Efek:lembab

Barang tiba tepat waktu, dalam kondisi aman dan sesuai', array['https://down-id.img.susercontent.com/file/id-11134103-7rasd-m406ff40xfa13e']::text[], 'shopee:24079005793', E'2024-12-20T09:16:36Z'),
  ('18868478621', E't*******y', 5, E'Tekstur:gel
Efek:mencerahkan kulit
Keaslian:ori

Udh brp bln pake serum reglow..so far so good...bagus.', array['https://down-id.img.susercontent.com/file/id-11134103-8224y-mhvh8haudkp40f', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mhvh8hapt88z33', 'https://down-id.img.susercontent.com/file/id-11134103-8224t-mhvh8hapumtf75', 'https://down-id.img.susercontent.com/file/id-11134103-8224t-mhvh8hapw1dv11']::text[], 'shopee:80753677332', E'2025-12-05T05:08:41Z'),
  ('18868478621', E'f********s', 5, E'Tekstur:ringan
Pencerahan:lebih cerah

Sudah pakai 3 hari ini, melembabkan kulit', array['https://down-id.img.susercontent.com/file/id-11134103-822wt-mllg1su1jx8oae', 'https://down-id.img.susercontent.com/file/id-11134103-822wg-mllg1su1mqdk8f', 'https://down-id.img.susercontent.com/file/id-11134103-822wk-mllg1su1lbt4e9', 'https://down-id.img.susercontent.com/file/id-11134103-822wh-mllg1su1o4y089', 'https://down-id.img.susercontent.com/file/id-11134103-822wg-mllg1su1iio82f']::text[], 'shopee:91420905505', E'2026-03-09T01:58:29Z'),
  ('18868478621', E'm******e', 5, E'Tekstur:cair
Keaslian:asli
Efek:mencerahkan

Barang yang dipesan sesuai dengan pesanan dan murah', array['https://down-id.img.susercontent.com/file/id-11134103-7rasl-m5lfxvzyxs1s25', 'https://down-id.img.susercontent.com/file/id-11134103-7rasg-m5lfxvzyz6m811']::text[], 'shopee:29610381915', E'2025-01-29T12:13:31Z'),
  ('18868478621', E'r***************7', 5, E'Tekstur:eingan dan nyaman saat dipakai
Keaslian:produk autentik
Efek:memberikan hasil yang bagus', array['https://down-id.img.susercontent.com/file/id-11134103-7rasl-m5o1tnqf36gyf0']::text[], 'shopee:29760344317', E'2025-01-31T08:02:06Z'),
  ('18868478621', E'n*********i', 5, E'Tekstur:ringan cepat meresap
Pencerahan:ngefek bgt jd lebih bersih, makanya co lg langsung 2 pcs', array['https://down-id.img.susercontent.com/file/id-11134103-822wu-mo0yq4hdo6iw89']::text[], 'shopee:97757115898', E'2026-05-09T09:21:40Z'),
  ('18868478621', E'j******a', 5, E'Tekstur:cair
Keaslian:asli
Efek:lembab

Kualitas produk baik, kecepatan pengiriman baik. Terimakasih ka :)', array['https://down-id.img.susercontent.com/file/id-11134103-7rask-m48vmn1dtw8o24']::text[], 'shopee:25444986807', E'2024-12-26T11:33:29Z'),
  ('18868478621', E'a*****3', 5, E'Tekstur:oke
Keaslian:oke
Efek:bagus

Paketnya sudah sampai dengan cepet, semoga cocok dimukakuu', array['https://down-id.img.susercontent.com/file/id-11134103-7rasl-m5v5xaae1c8w21', 'https://down-id.img.susercontent.com/file/id-11134103-7rasg-m5v5xiknwujccf']::text[], 'shopee:30101106877', E'2025-02-05T07:41:04Z'),
  ('18868478621', E'e*******3', 5, E'Pengalaman Penggunaan:tekstur baik
Profil Kecantikan:putih
Kemasan:tebal

Alhamdulillah baik juga kok barangnya baik dan pengiriman juga baik saya suka banget dengan barangnya semoga bermanfaat dan tokonya laris', array['https://down-id.img.susercontent.com/file/id-11134103-8224x-mkg2iikl4pom7e']::text[], 'shopee:88000239156', E'2026-02-08T07:14:21Z'),
  ('18868478621', E'i***********2', 5, E'daya serap:bagus
efek lembap:lembab
pencerahan kulit:lumayan

Masih habis satu paket tapi serumnya habis duluan untuk ke muka perubahannya sedikit', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-muk3j1bebr4173', 'https://down-id.img.susercontent.com/file/id-11134103-81ztj-muk3j1bed5oh96']::text[], 'shopee:114829791925', E'2026-10-21T03:10:19Z'),
  ('18868478621', E'a********2', 5, E'Tekstur:cair
Efek:lembab
Keaslian:ya asli Made in dr....

Baru mau coba', array['https://down-id.img.susercontent.com/file/id-11134103-7rasl-m541jy4avax243', 'https://down-id.img.susercontent.com/file/id-11134103-7rash-m541jy4awphicf', 'https://down-id.img.susercontent.com/file/id-11134103-7rash-m541jy4ay41y10', 'https://down-id.img.susercontent.com/file/id-11134103-7rase-m541jy4azime90']::text[], 'shopee:28908671160', E'2025-01-17T07:38:02Z'),
  ('18868478621', E'd*****i', 5, E'Tekstur:kental
Keaslian:asli
Efek:lembab

Pertama x nyoba reglow, semoga cocok karna waktu mengaplikasikan serum wajah terasa nyaman dan tidak berat...', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkd-m68j0bat7z7q55', 'https://down-id.img.susercontent.com/file/id-11134103-7rbke-m68j0bat9ds6cf']::text[], 'shopee:30930995158', E'2025-02-14T16:29:24Z'),
  ('18868478621', E't*****a', 5, E'Keaslian:original
Pemakaian:nyaman dipakai
Efek:memberikan efek mencerahkan

Seneng banget sama serum nya ringan, ga lengket dan buat wajah aku cerah dan noda bekas jerawat juga pudar', array['https://down-id.img.susercontent.com/file/id-11134103-7r98s-ly2a0x5bnmve42']::text[], 'shopee:15937096176', E'2024-07-23T12:35:42Z'),
  ('18868478621', E's*********5', 5, E'Tekstur:ringan gampang menyerap
Keaslian:ori
Efek:memudarkan jerawat dan mencerahkan

Pembelian yang ke 2, yang pertama belum habis tapi udah ada hasilnya, luv banget 🥰 semoga selalu cocok untuk jangka panjang', array['https://down-id.img.susercontent.com/file/id-11134103-7rasi-m4ac4gp2t5tm45']::text[], 'shopee:25456800238', E'2024-12-27T12:06:42Z'),
  ('18868478621', E'a*****r', 5, E'Tekstur:gak lengket
Efek:mencerahkan kulit menyamarkan flek di wajah
Keaslian:ORI donk

Alhamdulillah bagus bgt produknya ini pemakaian botol k 2 flek aq udh memudar pemakaian kurg lebih 3 mggu 
Mudh2n isinya ditambah yaa', array['https://down-id.img.susercontent.com/file/id-11134103-8224s-mi7j67wx5e6e77']::text[], 'shopee:81621396463', E'2025-12-13T15:47:30Z'),
  ('18868478621', E'n*****4', 5, E'efek lembap:kulit wajah terasa lembab dan nyaman
pencerahan kulit:wajah terlihat lebih sehat dan cerah
tekstur serum:teksturnya ringan saat diaplikasikan ke wajah

Terimakasih tokonya semoga berkah amin', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mthtyj2n51xge0']::text[], 'shopee:111023808455', E'2026-09-24T07:58:33Z'),
  ('18868478621', E'm*****7', 5, E'Baru pertama coba semoga cocok dan paket juga sampai dg aman, thank you seller 👍👍👍', array['https://down-id.img.susercontent.com/file/id-11134103-7r98p-lzhnpcpznup44d']::text[], 'shopee:16331177356', E'2024-08-28T12:29:06Z'),
  ('18868478621', E'r**********a', 5, E'Manfaat:melembabkan, bisa menghilangkan flek sedikit demi sedikit. kandungan ny juga aman', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mtre7rrp7sao31']::text[], 'shopee:111936703683', E'2026-10-01T00:30:35Z'),
  ('18868478621', E's*****3', 5, E'Tekstur:oke
Keaslian:asli
Efek:lembab

Alhamdulillah nyampe dg selamat, mudah2an cepet ada hasilnya, soalnya udh 2bulan pake blm ngefek jg', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk2-m6qcjmhwdwh94a', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk7-m6qcjmhwfb1p1c', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk3-m6qcjmhwgpm5d5', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk5-m6qcjmhwi46l82']::text[], 'shopee:31690540958', E'2025-02-27T04:03:58Z'),
  ('18868478621', E'l************5', 5, E'Tekstur:ringan dan nyaman saat dipakai
Efek:lembab
Keaslian:terverifikasi dan otentik

Pesanan sudah diterima
Suka deh dgn Reglow, bikin glowing
Makasih', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mfon9vfblij0d9']::text[], 'shopee:75946847336', E'2025-10-10T23:31:16Z'),
  ('18868478621', E'r*****y', 5, E'Tekstur:lembut
Pencerahan:bagus

Bagus banget produk nya .. pengiriman cepat 
Udah langganan beli disini.. produk nya sesuai yang di harapkan.. terimakasih seller', array[]::text[], 'shopee:95581113915', E'2026-04-13T03:37:50Z'),
  ('18868478621', E'f*****i', 5, E'tekstur serum:cair
pencerahan kulit:wajah jd cerah
daya serap:cepat meresap

Beli untuk ke 2x wajah lebih cerah dan flex agak memudar.tq seller dan pak kurir🙏🏻', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mvsxv7cknabnc8', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mvsxv7cj5wqu14']::text[], 'shopee:118727704737', E'2026-11-21T13:13:49Z'),
  ('18868478621', E'f*****o', 5, E'Warna produk bagus
Kualitas produk sesuai harga 
Harga produk sesuai kualitas
Pengiriman cepat
Semua baik
Terimakasih seller
Tingakatkan lagi kualitas semuanya', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0s-mcc1drcbeqpxbd']::text[], 'shopee:61240696457', E'2025-07-18T11:41:37Z'),
  ('18868478621', E'c*****t', 5, E'Tips Pengguna:sesuai dengan anjuran yg tertulis di product
Profil Kecantikan:warna kulit
Kemasan:baik

Cocok pakai ini kulit jadi lebih sehat', array['https://down-id.img.susercontent.com/file/id-11134103-8224t-mkko73ce50jrd7']::text[], 'shopee:88429410515', E'2026-02-11T10:31:37Z'),
  ('18868478621', E'e*****e', 5, E'Tekstur:ringan dan untjk moistnya tuh lembutt dan halus banget. kayak gel tp bukan gel
Efek:aku suka karna lembab
Keaslian:original', array['https://down-id.img.susercontent.com/file/id-11134103-8224s-mh0fkubz75sa08']::text[], 'shopee:78891013330', E'2025-11-13T11:01:13Z'),
  ('18868478621', E'd*****a', 5, E'Tekstur:serumnya ringan mudah menyerap
Pencerahan:wajah saya jadi lebih cerah

Harganya terjangkau dan pengirimannya cepat', array['https://down-id.img.susercontent.com/file/id-11134103-822wu-mn787ykyuuiu0b']::text[], 'shopee:96208178937', E'2026-04-18T13:19:38Z'),
  ('18868478621', E'n*****************e', 5, E'Tekstur:tekstur nya ringan tidak lengket
Pencerahan:setelah beberapa hari pakai kulit nampak cerah

Serumnya ringan bagus pengiriman cepat', array['https://down-id.img.susercontent.com/file/id-11134103-822wr-mq0o78u78niabf']::text[], 'shopee:102480105908', E'2026-06-28T15:15:57Z'),
  ('18868478621', E'm********6', 5, E'Tekstur:ringan dan cepat menyerap
Pencerahan:melembutkan kulit wajah

Produk yang sangat bagus, cocok untuk semua jenis kulit', array[]::text[], 'shopee:96960120655', E'2026-04-25T00:32:14Z'),
  ('18868478621', E's********4', 5, E'Tekstur:cair
Efek:mencerahkan dan menghioangkan flek
Keaslian:original

Alhamdulillah paket udah dateng blum di coba semoga cocok ya makasih...', array['https://down-id.img.susercontent.com/file/id-11134103-8224s-mkrxlsiux5hj5d', 'https://down-id.img.susercontent.com/file/id-11134103-8224x-mkrxlsixui2o55', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mkrxlsj0yvid76']::text[], 'shopee:88930715452', E'2026-02-16T09:27:07Z'),
  ('18868478621', E'y*******n', 5, E'Keaslian:asli
Tekstur:cair
Efek:lembab

Produk autentik, tekstur cair, lembab sesuai, produknya bagus rekomen banget semoga cocok pake ini', array['https://down-id.img.susercontent.com/file/id-11134103-7rasd-m28272jqx5xq2e']::text[], 'shopee:17879954384', E'2024-11-05T11:08:23Z'),
  ('18868478621', E'a***********r', 5, E'Tekstur:Mudah meresap
Pencerahan:Kulit lebih merata

Alhamdulillah paket udah sampai sesuai pesanan, packingan aman dan rapi 👍 Kurirx jga baik 👍', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-msf43n9agikq4d', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-msf43n9754aoa5', 'https://down-id.img.susercontent.com/file/id-11134103-81ztd-msf43n9754au47']::text[], 'shopee:107669412446', E'2026-08-28T04:39:50Z'),
  ('18868478621', E'w************a', 5, E'Alhamdulillah paket nya dah sampai dengan baik, tokonya amanah kurirnya ramah 👍🏻', array[]::text[], 'shopee:101271345043', E'2026-06-19T15:46:10Z'),
  ('18868478621', E's*****2', 5, E'Tekstur:menyenangkan dan sesuai harapan
Efek:memberikan hasil yang bagus

Pengiriman sangat cepat, packing aman, terimakasih seller 🙏', array['https://down-id.img.susercontent.com/file/id-11134103-8224y-mgq29njo9wcufa']::text[], 'shopee:78393534291', E'2025-11-06T04:38:39Z'),
  ('18868478621', E'd**********7', 5, E'Tekstur:lembut
Pencerahan:sudah terlihat ini pembelian ke2', array['https://down-id.img.susercontent.com/file/id-11134103-822wp-mmi3kzcym5mr02', 'https://down-id.img.susercontent.com/file/id-11134103-822wi-mmi3kzd48fet0a', 'https://down-id.img.susercontent.com/file/id-11134103-822wg-mmi3kzd49tz9de', 'https://down-id.img.susercontent.com/file/id-11134103-822ws-mmi3kzd4b8jp0f', 'https://down-id.img.susercontent.com/file/id-11134103-822wp-mmi3kzd4cn45f4']::text[], 'shopee:94126262530', E'2026-03-31T22:51:10Z'),
  ('18868478621', E'm********8', 5, E'tekstur serum:lembut
pencerahan kulit:mencerahkan kulit wajah
daya serap:cepat menyerap dan tidak lengket

Beli kesekian kalinya', array[]::text[], 'shopee:117559067656', E'2026-11-11T10:45:10Z'),
  ('18868478621', E'r********************u', 5, E'tekstur serum:ringan cair
pencerahan kulit:sudah mencoba lumayan lebih cerah dr sebelum pakai
daya serap:cepat menyerap', array[]::text[], 'shopee:116228073333', E'2026-10-31T10:58:30Z'),
  ('18868478621', E'n******a', 5, E'daya serap:bagus bgtt nyerap dan tidak lengket
tekstur serum:ringan
efek lembap:cerahh dan lembabb

baguss', array[]::text[], 'shopee:114431612651', E'2026-10-18T07:07:48Z'),
  ('18868478621', E'e*****n', 5, E'Tekstur:cair
Efek:mencerahkan
Keaslian:asli

Baru nyoba pertama semoga cocok.kemasannya bagus dan packing aman', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mfayyokkym193a']::text[], 'shopee:75369416069', E'2025-10-01T09:33:52Z'),
  ('18868478621', E'm************5', 5, E'Tekstur:kental tidak cair
Efek:memberikan efek mencerahkan
Keaslian:terverifikasi dan otentik

Keliatan banget perubahannya dipemakaian pertama', array['https://down-id.img.susercontent.com/file/id-11134103-7rbka-matz5b4tk1aq2e']::text[], 'shopee:47808852637', E'2025-06-10T14:34:28Z'),
  ('18868478621', E'l********0', 5, E'Tekstur:lembut dan mudah diaplikasikan ke wajah
Keaslian:produk terjamin keasliannya
Efek:menghilangkan noda bekas jerawat dan membersihkan wajah', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkb-m8h550nb77v2f6', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk4-m8h550nb1l5q96', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk5-m8h550nb1lgt76']::text[], 'shopee:36902351883', E'2025-04-12T03:53:02Z'),
  ('18868478621', E'f************3', 5, E'Paket mendarat dengan sempurna, udh 2 thn pake reglow tapi baru pertama x beli di toko ini, di scan barcode ori,', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-mt16df5vxwy2ac', 'https://down-id.img.susercontent.com/file/id-11134103-81zto-mt16df72pfcx12']::text[], 'shopee:109512913780', E'2026-09-12T15:39:19Z'),
  ('18868478621', E'f********m', 5, E'Tekstur:tekstur serumnya lembut dan tidak lengekwt saaat digunakan
Pencerahan:saya melihat kulit saya merata  menggunakann s', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-ms81nxyfz2the4', 'https://down-id.img.susercontent.com/file/id-11134103-81ztg-ms81o2h5gmq0f8']::text[], 'shopee:107308563511', E'2026-08-23T05:49:07Z'),
  ('18868478621', E'a****m', 5, E'Packing nya aman.. Satu2 di bubble warp.. Cepat juga.. Akhirnya lengkap semua rangkaian reglow ku..', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk1-m915ag8kp1x7bf']::text[], 'shopee:39376919863', E'2025-04-26T04:16:18Z'),
  ('18868478621', E'm********8', 5, E'Tekstur:lembut, nyaman dipakai
Pencerahan:semoga bisa menghilangkan flek dan lebih cerah dikulit

Baru 2x ini beli', array[]::text[], 'shopee:107103558800', E'2026-08-13T14:35:19Z'),
  ('18868478621', E'r*************1', 5, E'efek lembap:kulit terasa lembab
tekstur serum:cair.. ringan
daya serap:langsung meresap ga lengket

Mencerahkan kulit.. barang aman ..cepet datengnya', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mu0mwjmf4m4k81', 'https://down-id.img.susercontent.com/file/id-11134103-81ztn-mu0mwjmdj0ui1a']::text[], 'shopee:112926491728', E'2026-10-07T11:54:56Z'),
  ('18868478621', E'p********p', 5, E'Baru pertama kami pemakaian jadi ga tau nih gimana hasilnya. Semoga aja cocok dimukaku', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mtuzy2nmgmiwd7']::text[], 'shopee:112342583678', E'2026-10-03T13:07:33Z'),
  ('18868478621', E'm**********4', 5, E'Tekstur:ringan dan nyaman
Efek:masih di coba
Keaslian:terverifikasi

Ringan dan harum ketika di aplikasikan ke wajah', array[]::text[], 'shopee:72853912849', E'2025-09-12T02:47:52Z'),
  ('18868478621', E'm*********8', 5, E'Tekstur serumnya ringan wangi ini botol ke 3,makasih seller shopee sukses dan amanah selalu.', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mu6dch2lvksma9', 'https://down-id.img.susercontent.com/file/id-11134103-81ztq-mu6dch2lydxi71', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mu6dch2lzshyf9']::text[], 'shopee:113478622878', E'2026-10-11T12:49:35Z'),
  ('18868478621', E'e**************6', 5, E'tekstur serum:ringan ,cepat meresap
daya serap:ringan

Baru mau coba ,muda2han cocok', array[]::text[], 'shopee:118890253563', E'2026-11-23T01:45:38Z'),
  ('18868478621', E'z*******_', 5, E'Tekstur:cair
Efek:mencerahkan
Keaslian:bagus

Sangat sangat bagus, setiap bulan stok 2', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk9-m9mh2mmusdb223']::text[], 'shopee:41810132188', E'2025-05-11T02:54:10Z'),
  ('18868478621', E'm*****f', 5, E'Tekstur:dingin
Keaslian:asli
Efek:lembab

sangat bagus, packingan aman dan tdk bonyok, paket sampai dg cepat 🤗😁', array[]::text[], 'shopee:31575633609', E'2025-02-26T00:03:18Z'),
  ('18868478621', E'u********a', 5, E'Uda repeat order karena cocok.. Tekstur ringan dan cepat meresap', array['https://down-id.img.susercontent.com/file/id-11134103-822wp-mplwcgbkfz7mca']::text[], 'shopee:101051798435', E'2026-06-18T06:44:48Z'),
  ('18868478621', E's*********3', 5, E'Pembelian ke 2 , waktu bulan kemarin krim maalamnya masiha da sampe sekarang, serumnya tinggal dikit langsung beli, ada perubahan dikit buat bekas jerawat yg kecil" Hitam udah mulai memudar❤makasih seller', array[]::text[], 'shopee:113625410525', E'2026-10-12T12:43:48Z'),
  ('18868478621', E'n************6', 5, E'oke pesanan saya udh nyampe and saya suka soalnya dapat harga murah pas co 8.8 kemarin', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0i-mdirj69sx2no3f']::text[], 'shopee:68619746079', E'2025-08-17T09:54:28Z'),
  ('18868478621', E'a*****d', 5, E'Bagus bikin lemabab, packaging nya gak bocor. Untuk packingnya pun aman sampai dengan rumah', array[]::text[], 'shopee:90001631561', E'2026-02-25T13:26:21Z'),
  ('18868478621', E'm*****************a', 5, E'Tekstur:menyenangkan
Efek:lembab
Keaslian:semoga asli

Baru pertama pakai', array['https://down-id.img.susercontent.com/file/id-11134103-7rasf-m3ub7b0050wz9c', 'https://down-id.img.susercontent.com/file/id-11134103-7ras8-m3ub7a899m5r4a', 'https://down-id.img.susercontent.com/file/id-11134103-7rasa-m3ub79i6bs2k11']::text[], 'shopee:22924856972', E'2024-12-16T06:36:52Z'),
  ('18868478621', E'n******3', 5, E'Tekstur:lembut
Pencerahan:pencerah terbaik

Reglow merupakan produk skincare terbaik.', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-msapjmutyccmc0', 'https://down-id.img.susercontent.com/file/id-11134103-81ztd-msapjmuad79j19']::text[], 'shopee:107345962581', E'2026-08-25T02:36:40Z'),
  ('18868478621', E'n********6', 5, E'Barang sampai tujuan dengan selamat, barang sesuai pesanan, packing aman, pengiriman standar', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0j-md7dqw9zhxesd3']::text[], 'shopee:66819703099', E'2025-08-09T10:28:52Z'),
  ('18868478621', E's**************7', 5, E'Manfaat:memudarkan flek hitam

Baru pertama coba, semoga cocok
Terimakasih seller, kurir & shopee', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-mvclegi0wb2ece', 'https://down-id.img.susercontent.com/file/id-11134103-81ztl-mvclegi0xpmu98', 'https://down-id.img.susercontent.com/file/id-11134103-81ztd-mvclegi0z47a53']::text[], 'shopee:117464727026', E'2026-11-10T02:37:50Z'),
  ('18868478621', E's*****0', 5, E'Tekstur:gitu
Efek:bagus
Keaslian:ori

Bagus mantap selalu pake reglow ini tapi tumben baru kali ini packingnya gapake kotak walaupun bubble wrapnya tebel bgt sih jd aman', array['https://down-id.img.susercontent.com/file/id-11134103-8224s-mj0ta4etid5026', 'https://down-id.img.susercontent.com/file/id-11134103-8224q-mj0tboxdkbgib4']::text[], 'shopee:83944435874', E'2026-01-03T04:06:11Z'),
  ('18868478621', E'r*****5', 5, E'Tekstur:enakan mudah menyerap

Terimakasih seller barang datang dgn baik', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mrqkd5n5lwcl68', 'https://down-id.img.susercontent.com/file/id-11134103-81ztq-mrqkd5n5nax1f2']::text[], 'shopee:107039897260', E'2026-08-10T23:55:40Z'),
  ('18868478621', E's*****0', 5, E'Tekstur:cair kental
Efek:lembab
Keaslian:ori

Rutin pake ini mantap ori mantap pokoknya', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0m-mbavtijex8inb5']::text[], 'shopee:52657015261', E'2025-06-22T10:40:09Z'),
  ('18868478621', E'n***9', 5, E'Tekstur:agak encer untuk moist
Keaslian:asli karna belinya kan di mall
Efek:alhamdulillah udh pake 3 paket lumayan bersih muka tetap ad jerawat cuma udh gak sebanyak dulu mau coba serumnya siapa tau mukanya agak cerahan intinya kalo pke basic jangan berhrap putih macam vamvire😅 dia lebih terlihat ke cerah sehat aja', array['https://down-id.img.susercontent.com/file/id-11134103-7ras9-m5jlns70wcd93c']::text[], 'shopee:29530247344', E'2025-01-28T05:13:16Z'),
  ('18868478621', E'd*****i', 5, E'Tekstur:cair
Efek:lembab
Keaslian:asli

Makasih ya kak, penggunaan kedua. Semoga bisa mencerahkan wajah', array[]::text[], 'shopee:41665248364', E'2025-05-10T01:22:01Z'),
  ('18868478621', E'r*****9', 5, E'Tekstur:mudah di apply
Keaslian:asli
Efek:lembab

Enak gampang meresap,lembab,dan wangi', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk9-m6xivoqe1tt6a1']::text[], 'shopee:32067450913', E'2025-03-04T04:55:54Z'),
  ('18868478621', E'a*****_', 5, E'Tekstur:tdk terlalu cair
Keaslian:terjamin asli
Efek:lembab', array['https://down-id.img.susercontent.com/file/id-11134103-7rasi-m2f95ssi9h34c9']::text[], 'shopee:18072627060', E'2024-11-10T12:06:59Z'),
  ('18868478621', E'a*****g', 5, E'daya serap:cepat menyerap lembab
efek lembap:kulit lembab
pencerahan kulit:kulit cerah

Sudah habis 1 botol, repeat order yg ke 2, kulit cerah', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mukcwhaohgxvf9']::text[], 'shopee:114857247901', E'2026-10-21T07:33:13Z'),
  ('18868478621', E'c*******u', 5, E'Tekstur:oke
Efek:bgs
Keaslian:ya

Siap kan aku bagus suka deh', array['https://down-id.img.susercontent.com/file/id-11134103-8224x-mh08u0jckt1l61']::text[], 'shopee:78876296525', E'2025-11-13T07:52:01Z'),
  ('18868478621', E'm********0', 5, E'Tekstur:serumnya ringan, cepat menyerap, dn tidak lengket dikulit', array['https://down-id.img.susercontent.com/file/id-11134103-822wm-mmt1p7op1pfq98']::text[], 'shopee:95139221952', E'2026-04-08T14:52:40Z'),
  ('18868478621', E'f*******2', 5, E'pencerahan kulit:wajah lebih cerah
tekstur serum:agak lengket, cocok untuk base makeup', array[]::text[], 'shopee:113304636119', E'2026-10-10T15:46:57Z'),
  ('18868478621', E'i*****2', 5, E'Kemasan:bagus
Pengalaman Penggunaan:siang mlm
Profil Kecantikan:mencerahkan flek hitam', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mtmiafcng0zn4a']::text[], 'shopee:111487932102', E'2026-09-27T14:20:53Z'),
  ('18868478621', E'm***********5', 5, E'tekstur serum:ringan cair nyaman
pencerahan kulit:wajah terlihat lebih glowing dan cerah
daya serap:menyerap dengan baik tidak lengket

Botol kedua semoga cepet kelihatan hasilnya,  pemakaian 1 botol udh terlihat lebih cerah', array[]::text[], 'shopee:116739445304', E'2026-11-04T13:11:43Z'),
  ('18868478621', E'm********2', 5, E'Tekstur:cair
Pencerahan:wajah jadi lembab dan glowing', array['https://down-id.img.susercontent.com/file/id-11134103-8224r-ml5oy7syul1f7d']::text[], 'shopee:90043422401', E'2026-02-26T00:52:03Z'),
  ('18868478621', E'r************5', 5, E'Tekstur:kenyal
Efek:cerah
Keaslian:asli

Ud langganan banget bli paket krim disni. Ga nyesel krn bneran bagus. Kulitku awalny berjerawat bruntus. Ikutin saran adm, akhirnya glowing dunk kulit ku skrg. Rajin aj bersih sm treatment nya.', array[]::text[], 'shopee:87561130229', E'2026-02-04T14:27:30Z'),
  ('18868478621', E'w*****6', 5, E'Alhamdulillah paket sudah sampai tanpa pecah ,semoga cocok diwajah Q  memiliki tektur yg bagus,', array['https://down-id.img.susercontent.com/file/id-11134103-7rasg-m43fd234cww758', 'https://down-id.img.susercontent.com/file/id-11134103-7rasj-m43fd234ebgnd5']::text[], 'shopee:24417781247', E'2024-12-22T16:12:27Z'),
  ('18868478621', E'l*****b', 5, E'Alhamdulillah paket sudah sampe dengan baik, akhir2 ini pngen coba skincare reglow smoga aja berefek', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk0-m73fnu5owfi4a6']::text[], 'shopee:32437301185', E'2025-03-08T08:19:03Z'),
  ('18868478621', E'n*********j', 5, E'Tekstur:lembut
Efek:lembab
Keaslian:auntentik

Lembut ringan wangi sukaaa', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-mebgf0tj6mti10', 'https://down-id.img.susercontent.com/file/id-11134103-81ztf-mebgf0tj81dy4f']::text[], 'shopee:71858449217', E'2025-09-06T12:21:40Z'),
  ('18868478621', E'a*************5', 5, E'Tekstur:cair
Pencerahan:bagus

Udah botol ke 3 dannn progresnya bagusss flek memudar bgt😊😊 mudh2an next ada yg 60/80 ml biar awet gitu, next order lagi dapet gift ya kak😁', array[]::text[], 'shopee:106984639089', E'2026-08-08T08:32:17Z'),
  ('42057550175', E'c*******e', 5, E'Aroma:Wanginya soft calm
Kualitas:oke
Pengalaman Penggunaan:bagus bangat buat ekspoliasi

Oke. Recomended. Ngak hanya buat wajah, aku pakai buat siku dan belakang leher juga oke.', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-menoq8f81ybkc1', 'https://down-id.img.susercontent.com/file/id-11134103-81ztk-menoqpfpszk7c7']::text[], 'shopee:73108302139', E'2025-09-15T02:00:01Z'),
  ('42057550175', E's*****s', 5, E'kemudahan penggunaan:teksturnya gel yang lembut dan sangat mudah diaplikasikan di kulit terutama di wajah
efek mengangkat sel kulit mati:hasilnya cepat mengangkat sel kulit mati dan membuat kulit terasa lebih halus
aroma:aromanya wangi segar dan terasa menenang kan saat dipakai', array[]::text[], 'shopee:111760968637', E'2026-09-29T15:29:51Z'),
  ('42057550175', E'u*********l', 5, E'Aroma:harum
Kemudahan Penggunaan:praktis
Keaslian:bagus

Aromanya wangi
Baru coba
Mudah2an cocok
Pengiriman cepat', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-mfj0e82bqeq72f', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mfj0e82brtan31']::text[], 'shopee:75543637860', E'2025-10-07T00:45:22Z'),
  ('42057550175', E'e*****r', 5, E'Wewangian:tidak ada bau
Tekstur:seperti gel tpi tidak lengket
Fungsi:menghilangkan komedo membandel di wajah', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mt0v0mrq6znk57']::text[], 'shopee:109491384428', E'2026-09-12T10:24:32Z'),
  ('42057550175', E'y********6', 5, E'Aroma:harum yang amab
Kemudahan Penggunaan:praktis dari packaging nya tube
Keaslian:sesuai deskripsi

Tekstur gel, apply nya di oles sambil dipijat dan gi gosok...', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mh20l4cuz1fxdc', 'https://down-id.img.susercontent.com/file/id-11134103-8224z-mh20l4cv0g0d02', 'https://down-id.img.susercontent.com/file/id-11134103-8224u-mh20l4cv1ukt3c', 'https://down-id.img.susercontent.com/file/id-11134103-8224v-mh20l4cv395947']::text[], 'shopee:78960999778', E'2025-11-14T13:40:20Z'),
  ('42057550175', E'a*****0', 5, E'Aroma:segar
Kemudahan Penggunaan:mudah
Keaslian:insyaAllah ori

Pengiriman barang cepat. Semoga sesuai harapan.', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mh4fimv6aive0a', 'https://down-id.img.susercontent.com/file/id-11134103-8224y-mh4fimv3r7yna3', 'https://down-id.img.susercontent.com/file/id-11134103-8224x-mh4fimv3smj325']::text[], 'shopee:79107734828', E'2025-11-16T06:16:09Z'),
  ('42057550175', E'a*********5', 5, E'Pengalaman Penggunaan:baik
Wangi:baik
Tips Pengguna:baik

Sesuai orderan Alhamdulillah, produk sangat bermanfaat🤩
Jangan ragu di jamin puas, tokonya amanah😍
terimakasih banyak kak berkah barokah jualannya 🙏🏻☺️', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mto36e8i8q2t63', 'https://down-id.img.susercontent.com/file/id-11134103-81ztl-mto36e8ia4n949']::text[], 'shopee:111581803139', E'2026-09-28T16:59:37Z'),
  ('42057550175', E'a*****0', 5, E'Paketnya sudah sampai.. packing baik, kemasan bagus.. semoga cocok di wajahku.. thanks seller', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mtqphnpqi6mic1', 'https://down-id.img.susercontent.com/file/id-11134103-81ztf-mtqphnoxeaysc2']::text[], 'shopee:111821543206', E'2026-09-30T12:57:52Z'),
  ('42057550175', E'b*****d', 5, E'Aroma:harum
Kemudahan Penggunaan:sangat mudah
Keaslian:original', array['https://down-id.img.susercontent.com/file/id-11134103-8224w-mgug9hjgrdagd5', 'https://down-id.img.susercontent.com/file/id-11134103-8224s-mgug9hjgsruw47']::text[], 'shopee:78657654746', E'2025-11-09T06:27:41Z'),
  ('42057550175', E'i*****i', 5, E'Manfaat:membantu mengangkat sel kulit mati dan membersihkan wajah
Wangi:lumayan wangi', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-mtt18xgjt4ox77', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mtt18xgjuj9dfb']::text[], 'shopee:112119796038', E'2026-10-02T04:08:46Z'),
  ('42057550175', E'c*****i', 5, E'Aroma:harum
Kemudahan Penggunaan:mudah diaplikasikan
Keaslian:sesuai deskripsi

Produknya bagus,lembut juga ,kulit jadi halus setelah dipakai', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mfnuqm855ez3be']::text[], 'shopee:75806590395', E'2025-10-10T10:22:58Z'),
  ('42057550175', E'n*****5', 5, E'Manfaat:belum tau
Profil Kecantikan:jenis kulit
Wangi:wangi tapi ga enek

Barang sampai sesuai pesanan oke lah dengan harga 54 rb ...
Mudah2an bisa mengangkat sel kulit mati ku yang di hidung mudah2an ga keracunan tiktok ya hehe mudah2an manfaat nya bneran kya karyawan nya bunda sindi yg kta nya make ini komedo d hidung ke angkat smua 😁', array['https://down-id.img.susercontent.com/file/id-11134103-81ztc-mtqoctcpxedg35', 'https://down-id.img.susercontent.com/file/id-11134103-81ztc-mtqoctcpysxw5c', 'https://down-id.img.susercontent.com/file/id-11134103-81ztg-mtqoctcq07ic12']::text[], 'shopee:111819391563', E'2026-09-30T12:27:29Z'),
  ('42057550175', E'a*****8', 5, E'Wangi:wangi
Profil Kecantikan:untuj wajah bersih cerah
Manfaat:semoga cocok tanpa efek samping', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-muy3nzqm7v9jb2', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-muy3o05cshkw9f']::text[], 'shopee:116142174605', E'2026-10-30T22:39:46Z'),
  ('42057550175', E'r********a', 5, E'Profil Kecantikan:35,putih,kulit cerah
Pengalaman Penggunaan:siang dan malam hari.setiap hari
Kemasan:desan oke,kemasan menarik', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mtazi8yp962sac', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mtazi8ypakn8d8']::text[], 'shopee:110447555536', E'2026-09-19T12:39:32Z'),
  ('42057550175', E'm*****4', 5, E'hasil menghilangkan komedo:Belum ada hasil
kemudahan penggunaan:Sangat mudah
aroma:Gak tau, saya sinus

After pemakaian, wajah lebih terasa halus. Masih on progress, semoga hasilnya bagus.', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mukeump58f7q39']::text[], 'shopee:114864360489', E'2026-10-21T08:52:21Z'),
  ('42057550175', E'l**************1', 5, E'Wangi:wangi nya seger
Tips Pengguna:blm tau
Kemasan:baik

Baru pertama beli 
,,Alhamdulillah udah nyampe semoga cocok, terimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mu973kr77hmt5d']::text[], 'shopee:113790992739', E'2026-10-13T11:56:05Z'),
  ('42057550175', E'r*********n', 4, E'Wewangian:tidak ada aroma
Tekstur:tekstur lembut
Fungsi:untuk membersihkan sel sel kulit mati di wajah

semoga cocok lah ya soalnya uda coba beberapa produk kurang nampol hasilnya', array['https://down-id.img.susercontent.com/file/id-11134103-822wj-mlax173u0qh166', 'https://down-id.img.susercontent.com/file/id-11134103-822ws-mlax1dhk69zjb1']::text[], 'shopee:90517153602', E'2026-03-01T16:41:35Z'),
  ('42057550175', E'_*****n', 5, E'Wewangian:wangi
Tekstur:gel lembut
Fungsi:untuk sel kulit mati

Baru pertama kali nyoba semoga cocok', array[]::text[], 'shopee:96990277640', E'2026-04-25T09:33:15Z'),
  ('42057550175', E'r*****4', 5, E'Baru mau coba  peeling solution nya,semoga cocok di wajah,,', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0k-mdd5kmn97d5v8c', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0p-mdd5kmn98rqb4d']::text[], 'shopee:67916693481', E'2025-08-13T11:38:50Z'),
  ('42057550175', E'o********s', 5, E'Pengalaman Penggunaan:tekstur gel bagus buat kulit aku yg gradakan
Wangi:bau nya enak ga bikin neg
Manfaat:membuat kulit lbih halus glowing bersih bner2 bgus klau abis pasti lgi trimksh', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-mu8jkoogz8xy9b']::text[], 'shopee:113728039590', E'2026-10-13T00:53:11Z'),
  ('42057550175', E'a***************0', 5, E'Aroma:wangi
Kualitas:bagus
Pengalaman Penggunaan:menyenangkan

Sangat" wangi dan mudah di aplikasikan. Ga bikin iritasi syuka banget 😍😍', array['https://down-id.img.susercontent.com/file/id-11134103-81ztc-mf6t5r02cd8t74']::text[], 'shopee:75296720117', E'2025-09-28T11:55:23Z'),
  ('42057550175', E'b***********d', 5, E'Kecewa. paket nya bocor. Isi nya tinggal dikit. Ini video ke 2 yg bisa di upload. Video pertama unboxing nya lebih dri 60 detik jdi gak bisa di upload. Pertama kali buka produk nya dah meleber kemana2 dan sudah kering. Pantas isi nya tinggal dikit. Sampai kotaknya pun udah lembek.', array[]::text[], 'shopee:111427172266', E'2026-09-27T04:02:26Z'),
  ('42057550175', E'n************3', 5, E'Profil Kecantikan:semoga cocok
Manfaat:mengakat sel kulit mati
Pengalaman Penggunaan:tekstur gel

Baru sampai semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-mtrxs9vhji8686']::text[], 'shopee:112025473012', E'2026-10-01T09:39:12Z'),
  ('42057550175', E'n*****i', 5, E'Kualitas produk baik, produk original, harga produk baik.', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mff91g2legi3e3']::text[], 'shopee:75439369516', E'2025-10-04T11:27:17Z'),
  ('42057550175', E'e*****r', 5, E'Aroma:sangat khas', array['https://down-id.img.susercontent.com/file/id-11134103-8224q-mg984y5z553gd0']::text[], 'shopee:77521913114', E'2025-10-25T09:30:24Z'),
  ('42057550175', E'r******h', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-mt8yfqvhqsjre6', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mt8yfqvhs747a8']::text[], 'shopee:110264456460', E'2026-09-18T02:33:10Z'),
  ('42057550175', E'a******************n', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mu70agadmcxyc7', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mu70agaijcht6c']::text[], 'shopee:113551500804', E'2026-10-11T23:02:59Z'),
  ('42057550175', E's*******y', 5, E'Wangi:baik
Kemasan:baik
Tips Pengguna:di diamkan di wajah dan di bilas', array[]::text[], 'shopee:116179287345', E'2026-10-31T01:48:30Z'),
  ('42057550175', E'n********7', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztm-mv5h6vj6ncaub4', 'https://down-id.img.susercontent.com/file/id-11134103-81zth-mv5h6vj2o2dd52', 'https://down-id.img.susercontent.com/file/id-11134103-81ztn-mv5h6vj2pgxt89', 'https://down-id.img.susercontent.com/file/id-11134103-81ztd-mv5h6vj2qvi980', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mv5h6vj2sa2p5c']::text[], 'shopee:116798354134', E'2026-11-05T02:40:10Z'),
  ('42057550175', E'e*****2', 5, E'aroma:wangi
keamanan di kulit:kalo dikulit aku, baru pertama kali mencoba ada rasa cekit2 sedikit, tapi setelah dibilas aman aja sih, gk ada cekit2nya lgi, dan gk ada iritasi juga setelahnya
kemudahan penggunaan:teksturnya itu gel yang agak kental dari tekstur gel pada umumnya, jadi ketika diaplikasikan itu kek langsung bisa menggumpal, tapi masih bisa diratain ke wajah

Pesanan datang dengan aman dan lengkap. 
Saya beli ya kak.. Terimakasih', array[]::text[], 'shopee:116404630184', E'2026-11-01T22:06:21Z'),
  ('42057550175', E'p********a', 5, E'Beli pertama, semoga cocok dan sesui iklanya. Packing aman, pengiriman cepat.', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-mt7wroj44cg055', 'https://down-id.img.susercontent.com/file/id-11134103-81ztq-mt7wroj0j47b5a']::text[], 'shopee:110192827661', E'2026-09-17T08:54:21Z'),
  ('42057550175', E'p**************h', 5, E'Alhamdulillah paket sudah sampai dengan selamat. Thanks seller. Mantul', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mt89z7ubgg0937']::text[], 'shopee:110217061056', E'2026-09-17T15:03:44Z'),
  ('42057550175', E'r*****6', 3, E'Aroma:harum
Efek:tidak ampuh menghilangkan komedo

Sangat kecewa dengan isinya yang sedikit dengan harga segitu🥲', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mfdjd0poym18c6']::text[], 'shopee:75416327948', E'2025-10-03T04:41:31Z'),
  ('42057550175', E'e*****a', 5, E'aroma:aromanya wangi, segar, dan menyenangkan
keamanan di kulit:dipakai terasa aman dan tidak bikin kulit iritasi
kemudahan penggunaan:tekstur nya lembut', array[]::text[], 'shopee:116735996994', E'2026-11-04T11:53:35Z'),
  ('42057550175', E'a***********5', 5, E'Baru pertama kali coba semoga cocok, sudah capek gonta ganti produk untuk ngilangin komedo dan ngecilin pori-pori', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mtc9xbhn11c2d8']::text[], 'shopee:110525709595', E'2026-09-20T10:25:51Z'),
  ('42057550175', E'a********t', 5, E'Wangi:wanginya suka bngt... 😊
Pengalaman Penggunaan:bari pertama kali mencoba
Manfaat:mengangkat sel kulit mati

Brng sdh dtng... Aroma wanginya q suka, br pertama kali mencoba dan rasany nyaman d kulit dan keliatan lbih bersih,mudah2an cocok.', array[]::text[], 'shopee:110524062944', E'2026-09-20T09:52:27Z'),
  ('42057550175', E'r*******6', 5, E'Untuk peeling nya baru pertama kali beli, semoga hasilnya sama bagusnya dgn produk yg lain, thankyou', array[]::text[], 'shopee:78702217981', E'2025-11-10T10:22:41Z'),
  ('42057550175', E'w*********p', 5, E'aroma:wangi banget dari kemasan dibuka
keamanan di kulit:semoga cocok dikulit aku', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-mv8oxocet5oj6e']::text[], 'shopee:117076310751', E'2026-11-07T08:48:13Z'),
  ('42057550175', E'f***********7', 5, E'aroma:aroma nya enak tidak menusuk hidung
keamanan di kulit:tidak membuat iritasi
kemudahan penggunaan:tekstur gel mudah di aplikasikan

Menolong banget sich buat yang komedoan kayak aku.suka malu.semenjak ada ini jdi bias pembersihan sendiri di rumah hasil mulus lagi dch..harus punya ini lho di rumah', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mvjwsnultqfb15', 'https://down-id.img.susercontent.com/file/id-11134103-81ztc-mvjwsnulv4zrac']::text[], 'shopee:118097542714', E'2026-11-15T05:24:43Z'),
  ('42057550175', E'u*****z', 5, E'aroma:tidak ada aroma
keamanan di kulit:aman
kemudahan penggunaan:sangat mudah

bentuk gel  yang sangat lembut  dan tidak beraroma.Sangat mudah pemakaiannya , lgs dibuat scrub  di kulit yg kusam, lgs kliatan hasilnya, Kukit jd cerah, dan tidak bruntusan, komedo berkurang.', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-mw148pwruvwle3', 'https://down-id.img.susercontent.com/file/id-11134103-81ztn-mw148pwg6w3zc4']::text[], 'shopee:119277287526', E'2026-11-27T06:45:55Z'),
  ('42057550175', E'l*****a', 5, E'aroma:ok
keamanan di kulit:panas di aku
kemudahan penggunaan:ok

Pengiriman aman cepat. Tidak ada kurang apapun. Penjual teliti. Terima kasih sudah amanah. Kalau ada rejeki nanti pasti beli lagi di toko ini. Sukses selalu.', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mvo6mz57ngub3d']::text[], 'shopee:118478314959', E'2026-11-18T05:12:16Z'),
  ('42057550175', E'r********t', 5, E'hasil menghilangkan komedo:menghilangkan komedo
keamanan di kulit:terasa aman tidak iritasi
aroma:wangi dan segar

Pengiriman lebih cepat dari Estimasi
Pelayanan penjual cepat respon Ramah
Bkal beli lgi klau sudah habis
Karena sudah cocok di muka Saya', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mvygt0ooy5fref']::text[], 'shopee:119111438582', E'2026-11-25T10:17:09Z'),
  ('42057550175', E'i***************0', 5, E'aroma:Segar dan menenangkan
keamanan di kulit:Dipakai terasa aman dan tidak iritasi kulit
kemudahan penggunaan:Tekstur nya geli dan sangat mudah di aplikasikan

Alhamdulillah sudah lama ingin produk ini.. Akhirnya bisa pakai..', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mvij7q1auh3b29', 'https://down-id.img.susercontent.com/file/id-11134103-81ztg-mvij7q14kbnue4', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mvij7q14lq8a87']::text[], 'shopee:118021666546', E'2026-11-14T06:25:34Z'),
  ('42057550175', E'r*****1', 5, E'aroma:aromanya wangi, segar dan terasa menenangkan
keamanan di kulit:pemakaian 1 kali kulit sudah terasa halus
kemudahan penggunaan:gelnya lembut tida sakit saat pemakaian

untuk menghilangkan komedo hitam', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mvq5gqmlpdze43', 'https://down-id.img.susercontent.com/file/id-11134103-81ztd-mvq5ipwusw7977']::text[], 'shopee:118565506727', E'2026-11-19T14:19:55Z'),
  ('42057550175', E'z*****w', 5, E'Wewangian:wangi segar
Tekstur:gel lembut, nyaman digunakan dikulit
Pelembut:kulit jadi lebih bersih, halus, lembut', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mwax8dyk88b4ec', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mwax8dyk9mvkda']::text[], 'shopee:120341778653', E'2026-12-04T03:37:56Z'),
  ('42057550175', E'm*****8', 5, E'aroma:wangi
keamanan di kulit:aman
kemudahan penggunaan:tekstur gel

Pas dicoba ditangn langsung kluar kaya daki gitu,mudah2an aman dan cocok buat muka ya.', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mvhdvjfh6qdj94', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mvhdvjfh84xzc3', 'https://down-id.img.susercontent.com/file/id-11134103-81zth-mvhdvjfh9jifcc']::text[], 'shopee:117873595127', E'2026-11-13T11:07:32Z'),
  ('42057550175', E'j********e', 5, E'Alhamdulillah paketnya sudah sampai, semoga cocok sma wajahku, packingannya aman pengirimannya jga lumayan cepat', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mvr7rmvlqf43fb', 'https://down-id.img.susercontent.com/file/id-11134103-81ztq-mvr7rmvlrtoj91']::text[], 'shopee:118671185604', E'2026-11-20T08:13:00Z'),
  ('42057550175', E'm*****a', 5, E'Packing super aman banget, semoga cocok yaa di wajah aku, soalnya baru mau coba', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mw6nprvqnpqp9f']::text[], 'shopee:119841105980', E'2026-12-01T03:51:41Z'),
  ('42057550175', E's**********s', 5, E'Baru mau coba semoga cocok di kulit aku yg berminyak dan pori² besar ini', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mvgp8mnzrytm0b', 'https://down-id.img.susercontent.com/file/id-11134103-81ztc-mvgp8mnztde226']::text[], 'shopee:117789995620', E'2026-11-12T23:41:57Z'),
  ('42057550175', E'z******a', 5, E'efek mengangkat sel kulit mati:menenagkan kulit
keamanan di kulit:aman
aroma:wangi

Enak bnget kalo lagi habis expoliasi', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mw862d3c35s266', 'https://down-id.img.susercontent.com/file/id-11134103-81ztl-mw862d3c4kci09']::text[], 'shopee:120028887378', E'2026-12-02T05:16:51Z'),
  ('42057550175', E'm*****************i', 5, E'aroma:aroma wangi
keamanan di kulit:tidak buat iritasi
kemudahan penggunaan:tekstur gel dan mudah dipakai', array[]::text[], 'shopee:118092557382', E'2026-11-15T03:09:01Z'),
  ('42057550175', E'r******e', 5, E'aroma:wangi
keamanan di kulit:aman d pakai untuk kulit
kemudahan penggunaan:teksturnya gel dan mudah di aplikasikan

Bagus banget aku saranin buat kalian beli deh, aku sdh cobain dan ternyata sesuai, habis pakai di bagian leher langsung terlihat sdh memudar kehitamannya. 
Dari pada sibuk gonta-ganti skincare coba deh dulu coba feeling gel ini, karena bisa jadi sel kulit mati yg menumpuk jadi skincare nya gak maksimal. 

Aku pasti order lagi karena puas dengan hasilnya', array[]::text[], 'shopee:118380678243', E'2026-11-17T13:16:25Z'),
  ('42057550175', E'l*****o', 5, E'aroma:wangi dan seger
keamanan di kulit:aman dan tidak iritasi
kemudahan penggunaan:tekstur gel yg lembut dan mudah diaplikasikan', array[]::text[], 'shopee:118035033033', E'2026-11-14T09:00:44Z'),
  ('42057550175', E'a*****i', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mw1eoedf4q2x24']::text[], 'shopee:119301617412', E'2026-11-27T11:33:39Z'),
  ('42057550175', E'n*****9', 4, E'Kemasan:bagus
Manfaat:glowing
Tips Pengguna:dipakai seminggu 2 kali sehari

Untuk membersihkan sel kulit mati, udah 2 kali beli nih semoga makin cocok sih', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mtvytezni8shc2']::text[], 'shopee:112416024285', E'2026-10-04T05:23:37Z'),
  ('42057550175', E'n************5', 5, E'Alhamdulillah nyampe dengan selamat. Mudah²an sesuai dgn yg diharapkan', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mt3wvy67qk90e4', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mt3wvy651n2d47']::text[], 'shopee:109776104079', E'2026-09-14T13:39:34Z'),
  ('42057550175', E'h**********8', 5, E'Mesen dari tgl 15, nyampe tgl 23🤣 muter-muter dulu di Makassar baru ke Tangerang lanjut jakarta, di rest dulu dah dia kesian takut kecapean dijalan', array['https://down-id.img.susercontent.com/file/id-11134103-81ztm-mthntbiio6brcd']::text[], 'shopee:111012446846', E'2026-09-24T04:50:45Z'),
  ('42057550175', E's************7', 5, E'Aroma:wanginya enak bnget
Efek:membersihkan
Kemudahan Penggunaan:sangat mudah', array[]::text[], 'shopee:75368495279', E'2025-10-01T08:28:39Z'),
  ('42057550175', E'd*******8', 3, E'Tips Pengguna:oleskan tipis
Profil Kecantikan:komedo
Manfaat:belum terlihat komedo terangkat

Emang karna tekstur bahannya lengket jadi ketika diaplikasikan bisa seperti ngeluarkan kulit kotor. Udahannya kulit wajah aku jadi agak panas karna digosok gosok gitu', array['https://down-id.img.susercontent.com/file/id-11134103-81ztm-mt7w3hefi03rd2']::text[], 'shopee:110191199194', E'2026-09-17T08:36:26Z'),
  ('42057550175', E's*****1', 5, E'Wewangian:aroma wangi
Tekstur:gel lembut
Fungsi:kulit terasa halus', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-msmirjssyha8f3']::text[], 'shopee:108156485054', E'2026-09-02T09:12:35Z'),
  ('42057550175', E'b********3', 5, E'keamanan di kulit:best
aroma:biasa
kemudahan penggunaan:best peeling yg pernh Q pakek ... walaupun gel dia gak bikin nempel ke bulu halus diwajah ... enk bgt makekx', array[]::text[], 'shopee:114444309386', E'2026-10-18T10:40:56Z'),
  ('42057550175', E'i*****e', 5, E'Wewangian:samar
Fungsi:clean face or something

Baru coba peeling nya, 
Peeling skrg blom di gosok udh ngegumpal, tp tekstur lembut, klo dlu, kasar dan gumpalan ada klo memang ada kotoran, yg penting bisa melembabkan/melembutkan serta ga bikin alergi  aja sih buat aq, selebih nya bonus klo emang ada', array[]::text[], 'shopee:107170456360', E'2026-08-16T22:09:51Z'),
  ('42057550175', E'j*****o', 5, E'Reaglow andalan 💗', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-mer53bjaton93f']::text[], 'shopee:73901840554', E'2025-09-17T12:04:10Z'),
  ('42057550175', E'd************i', 3, E'aroma:wangi
keamanan di kulit:cocok
kemudahan penggunaan:praktis

Bagus bisa membersihkan sel kulit mati, baunya harum tapi udah pakai hampir 7 hari tapi komedo nya belum ada perubahannya', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mvqsvowqrzsya5']::text[], 'shopee:118632693063', E'2026-11-20T01:15:03Z'),
  ('42057550175', E'h******************4', 5, E'baru mau coba, semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81ztm-muyt3u157w92c6']::text[], 'shopee:116226869283', E'2026-10-31T10:31:17Z'),
  ('42057550175', E'i************1', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mw8grfj0qxhp17']::text[], 'shopee:120056397920', E'2026-12-02T10:14:11Z'),
  ('42057550175', E'i*****1', 5, E'Wewangian:saya suka aromanya yang wangi dan segar saat digunakan
Tekstur:tekstur gelnya lembut mudah di aplikasikan ke kulit
Fungsi:produk ini cepat mengangkat sel kulit mati dan membuat kulit lembut', array[]::text[], 'shopee:94889232514', E'2026-04-06T04:27:22Z'),
  ('42057550175', E'd******y', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-822wk-mniv03na2igwcf', 'https://down-id.img.susercontent.com/file/id-11134103-822wu-mniv03nnvrie58']::text[], 'shopee:97121864617', E'2026-04-26T16:56:05Z'),
  ('42057550175', E'y**********a', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mh4iermvh63392']::text[], 'shopee:79110862256', E'2025-11-16T07:36:58Z'),
  ('42057550175', E'1***************1', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-8224q-mimn8dp5e4nb56', 'https://down-id.img.susercontent.com/file/id-11134103-8224w-mimn8dif8s928c']::text[], 'shopee:82758446442', E'2025-12-24T05:50:30Z'),
  ('42057550175', E'f********a', 5, E'Kemasan rusak dan bocor, apa masih bisa di pake? 
Tp ttp aku kasih bintang 5 ya walaupun sedikit kecewa krna kemasan bocor, semoga reglow ini cocok di aku', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-mtkod8e8v95486', 'https://down-id.img.susercontent.com/file/id-11134103-81ztk-mtkod8du2vwhf3']::text[], 'shopee:111283583564', E'2026-09-26T07:37:03Z'),
  ('42057550175', E'a*******i', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0i-mdb8d3h36ryw51']::text[], 'shopee:67517810622', E'2025-08-12T03:13:53Z'),
  ('42057550175', E'i********k', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mv44us80gbuu98', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mv44us8zdi4p82']::text[], 'shopee:116710333395', E'2026-11-04T04:03:51Z'),
  ('42057550175', E'i*****n', 5, E'Alhamdulillah sesuai .. terima kasih', array[]::text[], 'shopee:110979555025', E'2026-09-23T23:18:34Z'),
  ('42057550175', E'w*********a', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-822wp-mnbb0rrlm8zned']::text[], 'shopee:96506578097', E'2026-04-21T09:54:09Z'),
  ('42057550175', E'f*****5', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-me3ttpqs1amefb']::text[], 'shopee:71003490257', E'2025-09-01T04:06:55Z'),
  ('42057550175', E'd******************i', 5, E'', array[]::text[], 'shopee:118906756448', E'2026-11-26T09:24:26Z'),
  ('42057550175', E's********1', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mw2rhpp3vci8fd']::text[], 'shopee:119463804628', E'2026-11-28T10:21:32Z'),
  ('42057550175', E'l*****h', 5, E'Manfaat:peeling solution
Tips Pengguna:baguss
Pengalaman Penggunaan:sudah dari lama', array[]::text[], 'shopee:110038603058', E'2026-09-16T11:40:14Z'),
  ('42057550175', E'1********h', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mvkyo6t68t8k7c']::text[], 'shopee:118174831039', E'2026-11-15T23:02:00Z'),
  ('42057550175', E'e*********3', 5, E'', array[]::text[], 'shopee:116818327648', E'2026-11-05T10:23:24Z'),
  ('42057550175', E'a************9', 5, E'', array[]::text[], 'shopee:117091292894', E'2026-11-07T11:39:59Z'),
  ('42057550175', E'v********n', 5, E'', array[]::text[], 'shopee:103389352526', E'2026-07-04T01:43:15Z'),
  ('42057550175', E'e*********n', 5, E'', array[]::text[], 'shopee:114950838701', E'2026-10-22T00:50:05Z'),
  ('42057550175', E'n********2', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mudahz9f1yioaa']::text[], 'shopee:114174551792', E'2026-10-16T08:42:55Z'),
  ('42057550175', E't*****3', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztm-mvn207qn4vlz29']::text[], 'shopee:118365703383', E'2026-11-17T10:13:29Z'),
  ('42057550175', E'e*****6', 5, E'aroma:aromanya oke
kemudahan penggunaan:tekstur gel

Baru 1x pake mudah*n cocok di muka aku', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mvcdcw1bpwjn7e']::text[], 'shopee:117422956176', E'2026-11-09T22:34:16Z'),
  ('42057550175', E'b********m', 5, E'', array[]::text[], 'shopee:120150880536', E'2026-12-03T03:42:43Z'),
  ('42057550175', E'e*****1', 5, E'', array[]::text[], 'shopee:109877461453', E'2026-09-15T03:07:35Z'),
  ('42057550175', E'n******3', 4, E'Aroma:harum
Kemudahan Penggunaan:sangat praktis
Keaslian:Produk Ori sesuai deskripsi', array['https://down-id.img.susercontent.com/file/id-11134103-82250-mh479vhkabd664', 'https://down-id.img.susercontent.com/file/id-11134103-8224w-mh479vhkbpxm6e']::text[], 'shopee:79099219674', E'2025-11-16T02:33:28Z'),
  ('42057550175', E'f*************8', 5, E'', array[]::text[], 'shopee:118920432888', E'2026-11-23T14:47:57Z'),
  ('42057550175', E'r*****************2', 5, E'aroma:wangi,seger,menenangkan saat di pakai
keamanan di kulit:semoga cocok di aku
kemudahan penggunaan:lembut sangat mudah di aplikasikan

Semoga cocok dengan kulit sensitifku👍', array[]::text[], 'shopee:115926791707', E'2026-10-29T07:24:56Z'),
  ('42057550175', E'u*************4', 5, E'aroma:wangi
keamanan di kulit:tidak bikin iritasi dan gatal
kemudahan penggunaan:murah diaplikasikan', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-mvennrbxhxc757', 'https://down-id.img.susercontent.com/file/id-11134103-81zth-mvennrbxcb2f5c']::text[], 'shopee:117570390774', E'2026-11-11T13:00:23Z'),
  ('42057550175', E'b*********2', 5, E'Semoga cocok di aku. Aku tertarik karna aku jarang exfoliasi', array[]::text[], 'shopee:114460208983', E'2026-10-18T13:25:09Z'),
  ('42057550175', E'a********5', 5, E'Wangi:wangi sekali
Tips Pengguna:cukup d aplikasikan dbagian tubuh
Kemasan:rapih bagus', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mu5xtks778xyfb']::text[], 'shopee:113430300698', E'2026-10-11T05:05:32Z'),
  ('42057550175', E'9********9', 5, E'aroma:wangi
keamanan di kulit:aman', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mvk2jea1zle1f7', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mvk2jea20zyh8f', 'https://down-id.img.susercontent.com/file/id-11134103-81ztl-mvk2jea22eix0f', 'https://down-id.img.susercontent.com/file/id-11134103-81ztg-mvk2jea23t3d29']::text[], 'shopee:118103770329', E'2026-11-15T08:07:20Z'),
  ('42057550175', E'h*********i', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-8224t-mi9zlcnab7cz1b', 'https://down-id.img.susercontent.com/file/id-11134103-8224t-mi9zlcnae0hvde']::text[], 'shopee:81834532475', E'2025-12-15T09:13:59Z'),
  ('42057550175', E'a******6', 5, E'teksturnya gel lembut dan mudah diaplikasikan. ini orderan pertama saya, semoga cocok', array[]::text[], 'shopee:105078888696', E'2026-07-25T06:54:01Z'),
  ('42057550175', E'd*******x', 5, E'Baru pertama kali nyoba, mudah2an cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mfmfrox0c4y599']::text[], 'shopee:75593481797', E'2025-10-09T10:19:23Z'),
  ('42057550175', E'i*****a', 5, E'', array[]::text[], 'shopee:118368542208', E'2026-11-17T10:50:42Z'),
  ('42057550175', E'i*****m', 5, E'packing rapi, barang sampai dengan utuh, kemasan aman, perdana order yang ini, semoga cocok...', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-muc1xsrntvk13c']::text[], 'shopee:114076359532', E'2026-10-15T11:53:03Z'),
  ('42057550175', E'h***9', 5, E'Wewangian:aroma wangi dan segar saat digunakan
Tekstur:tekstur nya gel dan lembut saat diaplikasin dikulit
Fungsi:setelah pemakaian kulit terasa bersih dan lembut', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-mt506j2m09vu9b']::text[], 'shopee:109895989571', E'2026-09-15T08:01:16Z'),
  ('42057550175', E'p********l', 5, E'aroma:wangi, segar
keamanan di kulit:aman tidak iritasi
kemudahan penggunaan:gel lembut

Enak banget dipakai, lembut. Bikin wajah terasa lebih cerah. Bisa mengangkat sel kulit mati', array[]::text[], 'shopee:118478572320', E'2026-11-18T05:20:41Z'),
  ('42057550175', E'a**************7', 5, E'Bagus packing nya juga bagus barang aman sampe tempat di coba juga aman di kulit 👌🏻', array[]::text[], 'shopee:115497438956', E'2026-10-26T03:55:24Z'),
  ('42057550175', E'd**********n', 5, E'Baru pernah nyobain beli, semoga cocok. Lembut nyaman di kulit.', array['https://down-id.img.susercontent.com/file/id-11134103-81ztc-mug3uf4l84xv5f']::text[], 'shopee:114434397317', E'2026-10-18T08:03:45Z'),
  ('42057550175', E'r****************2', 5, E'Aroma:harun
Kemudahan Penggunaan:mudah
Keaslian:asli

Produk syakep', array[]::text[], 'shopee:84862021368', E'2026-01-10T07:56:36Z'),
  ('42057550175', E'z*****1', 5, E'Paket udah sampai, sesuai gambar exp masih lama, baru  nyobain produknya semoga cocok dan hasilnya memuaskan seperti iklannya ya! Tengkyu seller.', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mt7b0qnjrnr6b6']::text[], 'shopee:110111137781', E'2026-09-16T22:44:18Z'),
  ('42057550175', E'z************t', 5, E'Semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mtuu8vuml4hyb3']::text[], 'shopee:112325496111', E'2026-10-03T10:25:45Z'),
  ('26053960923', E'n***************7', 5, E'Tekstur:enak lembut langsung meresap
Ukuran:standar
Keaslian:insya allah asli

Baru pertama kali pakai, dateng sore langsung coba saat malam, micellar waternya nyaman bnget terangkat kotoran, waternya ga ada efek berbusa, baru kali ini face wash bikin nyaman, sehabis dibilas langsung keset bersih, ga bikin muka licin jadi ga effort gosok”, (tapi ga bikin muka ketarik apalagi kering) semoga cocok DAN DISKON TERUSSSSSS !! •.-', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk3-m8c4qjs6aosxa0']::text[], 'shopee:36161945236', E'2025-04-08T15:46:24Z'),
  ('26053960923', E'o*****b', 5, E'Tekstur:saya saat ini lagi mengunakan creem malam aja
Pemutihan:setelah beberapa minggu menggunakan cocok d muka sampai d kira saya pakai pemutih wkwkw

Suka banget sama tekstur.y yg cepat meresap aman d gunakan', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-mrr1516ujocke3', 'https://down-id.img.susercontent.com/file/id-11134103-81ztd-mrr15o0de70kaa']::text[], 'shopee:107046935978', E'2026-08-11T07:42:50Z'),
  ('26053960923', E'5********t', 5, E'Tekstur:Saya suka karena teksturnya lembut dan mudah meresap
Pemutihan:Setelah beberapa minggu pemakaian kulit saya menjadi lebih cerah

Kali ini beli paket lengkap dan dapat tas makeup 
Alhamdulillah 
Terimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-822wj-mpdqhvv6earza1', 'https://down-id.img.susercontent.com/file/id-11134103-822wt-mpdqhvv6fpcfe4', 'https://down-id.img.susercontent.com/file/id-11134103-822wl-mpdqhvv6h3wvd2', 'https://down-id.img.susercontent.com/file/id-11134103-822wm-mpdqhvv6iihb6c']::text[], 'shopee:100505693070', E'2026-06-12T13:33:01Z'),
  ('26053960923', E'r***********h', 5, E'Tekstur:mudah menyerap
Ukuran:pas

Krim pagi dan malam mudah menyerap, krim pagi ad efek tone up, tonernya mantul banget...muka lebih cerah setelah pemakaian kurleb 2 mggu. Over all Cukup puas dgn produknya', array['https://down-id.img.susercontent.com/file/id-11134103-822wt-mncjo3yoclj46d', 'https://down-id.img.susercontent.com/file/id-11134103-822wh-mncjo3z1hywx7d']::text[], 'shopee:96637875161', E'2026-04-22T06:55:11Z'),
  ('26053960923', E'n*************t', 5, E'hasil mencerahkan:blm tau hasilnya krn bru sekali pake
aroma nyaman:tdk beraroma
tekstur lembut:lembut

Semoga cocok dan bisa berlangganan terus
Krn udh 3x gnti2 dngn merk berbeda semoga ini yg twrakhir cocok d mukaku', array['https://down-id.img.susercontent.com/file/id-11134103-81ztm-mtvjgguryvpd01']::text[], 'shopee:112381566074', E'2026-10-03T22:15:07Z'),
  ('26053960923', E't*************7', 5, E'Tekstur:tekstur nya lembut dan meresap ke kulit
Ukuran:ukuran pas untuk sehari hari

Suka sama tekstur cream nya lembut cepat meresap..semoga cocok kalo cocok pasti beli lagi', array['https://down-id.img.susercontent.com/file/id-11134103-822wo-mnc6hxerkpadf0']::text[], 'shopee:96593516864', E'2026-04-22T00:44:22Z'),
  ('26053960923', E'r*****y', 5, E'Tekstur:menyenangkan dan sesuai harapan
Ukuran:sedang untuk ukuran skincare
Keaslian:terverifikasi dan autentik

Reglownya sudah sampai dan tidak ada yang kurang
Suka pakai reglow dipakainya ringan dan kulit menjadi lebih sehat
Udah beberapa kali pakai dan wajah aku sudah lumayan berubah tapi bertahap ya guys tidak instan
Terimakasih reglow Shopee dan kurirnya sukses selalu', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk0-m878oarnykua47', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk7-m878oarnzzeq81', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk5-m878oaro1dz6fe', 'https://down-id.img.susercontent.com/file/id-11134103-7rbkb-m878oaro2sjmbd', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk5-m878oaro4742a1']::text[], 'shopee:35850071000', E'2025-04-05T05:33:17Z'),
  ('26053960923', E'c*******i', 5, E'Tekstur:bagus lembut dan tidak mengecewakan
Ukuran:sangat bagus untuk khasiat yang berkualitas
Keaslian:asli banget dan sudah teruji aman dari bahan yg berbahaya

Alhamdulillah paket reglow memang bagus banget maa syaa Allah 
Dari sekian skincar yang di gunakan cuman skincare reglow yang buat aku puas banget 
Aku bakal jadi pencinta skincare reglow', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk2-m6puu7u605c950', 'https://down-id.img.susercontent.com/file/id-11134103-7rbke-m6puu7ss26jxe8', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk6-m6puu7si3zucc3']::text[], 'shopee:31628688430', E'2025-02-26T19:49:46Z'),
  ('26053960923', E'a************2', 5, E'Tekstur:memiliki tekstur yang bagus
Keaslian:terjamin asli

Terimakasih pengemasaannya sangat rapi dn aman, pengiriman juga sangat cepat. Respon nya sangat cepat ketika konsul.. Ini saya baru pertama kali pemakaian, semoga saya cocok dengan paket reglow❤', array['https://down-id.img.susercontent.com/file/id-11134103-7rasb-m20nryvtwclb40', 'https://down-id.img.susercontent.com/file/id-11134103-7rasj-m20nryvtwd8d8f']::text[], 'shopee:17633181300', E'2024-10-31T06:41:05Z'),
  ('26053960923', E'p************8', 5, E'Cocok Untuk:all skin
Tekstur:ringan
Manfaat:mencerahkan kulit

Baru pakai 3 hari Langsung kelihatan hasilnya muka jadi glowing🥰', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-murn7vf8ufwl26', 'https://down-id.img.susercontent.com/file/id-11134103-81ztd-murn7vfbjd35e0']::text[], 'shopee:115504356993', E'2026-10-26T10:05:24Z'),
  ('26053960923', E'n**************6', 5, E'Tekstur:bagus
Ukuran:mungil😁
Keaslian:In Syaa Allah Ori soalnya dimall store langsung

Alhamdulillah paketku sudah sampai, ya Allah pengirimannya cepet banget Bogor-Sukabumi 7 jam doang pake JNT, Tapi kalau pake spx pasti ke Depok dulu sampainya besok😁
Pengemasan TOP banget 1 persatu 1 pake buble wrapnya👍👍', array['https://down-id.img.susercontent.com/file/id-11134103-7rasc-m2rs9vp47ferba', 'https://down-id.img.susercontent.com/file/id-11134103-7rasf-m2rs9vp460m860']::text[], 'shopee:19340415038', E'2024-11-19T06:50:15Z'),
  ('26053960923', E'n*****2', 5, E'Tekstur:Lembut
Ukuran:Sesuai
Keaslian:Asli

Reglow cocok untuk wanita hami dan menyusui yang cari skincare dengan kandungan aman', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk3-m7jhku03h6w025', 'https://down-id.img.susercontent.com/file/id-11134103-7rbkd-m7jhku03k00wd1', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk8-m7jhku03lelc7b', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk0-m7jj4lizfpvo07']::text[], 'shopee:33289939734', E'2025-03-19T14:43:21Z'),
  ('26053960923', E'd***********8', 5, E'Tekstur:mudah meresap
Ukuran:pas dan sesuai dengan gambar
Keaslian:asli

Untuk barang lumayan lama nyampenya mungkin karena kemarin sempat ada banjir di daerah kota Sri juga untuk kualitas barang itu bagus banget karena mengandung Trenexamic acid. Mantulity pokoknya', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk1-m75pkw1vkxilf8', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk8-m75pkw1vmc3138', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk1-m75pkw1vnqnh50', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk3-m75pkw1vp57x2c', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk8-m75pkw1vqjsdab']::text[], 'shopee:32527132476', E'2025-03-09T22:22:15Z'),
  ('26053960923', E'f************3', 5, E'Tekstur:saya suka karena teksturnya lembut
Pemutihan:perlu waktu beberapa bulan

Produk ini sangat bagus soalnya saya pakai sudah lama jadi cocok di kulitku.
  Sebelumnya terima kasih untuk penjual nya karena sudah kasih bonus juga😊', array['https://down-id.img.susercontent.com/file/id-11134103-822wq-mpt4snuowpamaa']::text[], 'shopee:101764942231', E'2026-06-23T08:27:32Z'),
  ('26053960923', E'v**********n', 5, E'Tekstur:aku udah pake sebelum nya efek nya nenangin terus ga ada yang perih atau panas gt jadi semua pas dipake itu adem buat cuci muka dia ga kasih efek putih setelah pemakaian ya gusy dia cuma membersihkan dan menenangkan tapi 20persen kerasa agak ketarik tapi cocok buat yang oily serum nya jangan boros boros soalnya dapet dikit', array['https://down-id.img.susercontent.com/file/id-11134103-822wk-mpkfe20hau4r3e', 'https://down-id.img.susercontent.com/file/id-11134103-822wl-mpkfe20h57v0ac']::text[], 'shopee:100889060084', E'2026-06-17T05:59:19Z'),
  ('26053960923', E'a********i', 5, E'mudah meresap:cepat meresap
hasil mencerahkan:mencerahkan dan menghaluskan kulit
tekstur lembut:sangat lembut

Cocok untuk semua jenis kulit,, menghilangkan plek hitam, memutihkan kan dan mencerahkan', array['https://down-id.img.susercontent.com/file/id-11134103-81ztc-mur3jsen1ji94f']::text[], 'shopee:115483436603', E'2026-10-26T00:55:24Z'),
  ('26053960923', E's*********r', 5, E'Tekstur:Cream dan cair
Ukuran:Pas
Keaslian:Asli

Pengemasan cepat, pengiriman sehari sampai, packing rapih, sudah pemakaian kurang lebih 2 mingguan review ibu saya terasa perbedaannya kulit sudah mulai terasa halus dan lembut, mudah2an bisa mencapai hasil maksimal', array['https://down-id.img.susercontent.com/file/id-11134103-8224t-mhmw9nuklu6e95', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mhmw9nukn8quaa']::text[], 'shopee:80142277863', E'2025-11-29T09:15:39Z'),
  ('26053960923', E't**********i', 5, E'Tekstur:tekstur lembut ringan mudah menyerap
Pemutihan:cocok di aku bikin kulit glowing

Pemakaian lagi setelah stop karena hamil tpi emang bagus bikin cerah cocok di aku juga 🥰', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mr86m043bcp1dd']::text[], 'shopee:105485406281', E'2026-07-29T02:47:06Z'),
  ('26053960923', E'j*********_', 5, E'Tekstur:memberikan sensasi dingin pada kulit
Ukuran:fungsional
Keaslian:produk autentik

yaampuun kemasannya lucuuu bgttt😭 semogaa cocok❤️‍🔥🫶🏻', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk0-m73qqt087yqvc8', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk4-m73qr594ezhm9f', 'https://down-id.img.susercontent.com/file/id-11134103-7rbke-m73qredcyfmv43', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk3-m73qrn85zw4h7e', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk8-m73qyayz5r5388']::text[], 'shopee:32441514829', E'2025-03-08T13:23:49Z'),
  ('26053960923', E's**********a', 5, E'Tekstur:lembut tidak lengket. wangi lembut
Manfaat:menyamarkan noda hitam
Cocok Untuk:kulit normal', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mufqlh3vo9af45', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mufqlh3vpnuv28', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mufqlh3vr2fbaf', 'https://down-id.img.susercontent.com/file/id-11134103-81zto-mufqlh3vsgzrab']::text[], 'shopee:114416280384', E'2026-10-18T01:52:53Z'),
  ('26053960923', E'a*****i', 4, E'Baru berapa hari make udah keliatan banget wajah agak cerah alhamdulilah bangetttt, kulit wajah juga terasa halus. Suka banget dehh alhamdulilah ngefek di aku, ga sabar mau lihat hasil perubahan setelah nanti habis 1 paketttt. Btw dapet juga kok facial wash tapi engga kefoto', array['https://down-id.img.susercontent.com/file/id-11134103-7r991-m06t2gcdndjq60', 'https://down-id.img.susercontent.com/file/id-11134103-7r990-m06t2gcdq6om76']::text[], 'shopee:16586716519', E'2024-09-15T03:24:14Z'),
  ('26053960923', E'b*************5', 5, E'Tekstur:mudah diaplikasikan
Ukuran:sesuai
Keaslian:oriiii

Skincare yg super lengkappp, for all skin type', array['https://down-id.img.susercontent.com/file/id-11134103-8224r-mj0hqe3s4e13aa', 'https://down-id.img.susercontent.com/file/id-11134103-8224t-mj0hqe3s5slja7', 'https://down-id.img.susercontent.com/file/id-11134103-8224t-mj0hqe3s775zaf', 'https://down-id.img.susercontent.com/file/id-11134103-8224z-mj0hqe3s8lqf2d']::text[], 'shopee:83906889680', E'2026-01-02T22:49:01Z'),
  ('26053960923', E'w**********u', 5, E'Tekstur:ringan suka banget gak panas diwajah
Keaslian:terjamin asli

Pertama kali pake semoga hasilnya memuaskan, formula n aromanya aku suka banget, ringan gak berat diwajah m menyerap banget.', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk3-m7hi78965x5zc5']::text[], 'shopee:33168623370', E'2025-03-18T04:39:06Z'),
  ('26053960923', E'a*****a', 5, E'Tekstur:lembut dan harum
Ukuran:pas
Keaslian:asli

Terimakasih .. suka pakai Reglow', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk5-m6s5rz6rczng95', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk0-m6s5rz6rbl3052']::text[], 'shopee:31767579246', E'2025-02-28T10:29:34Z'),
  ('26053960923', E'h**********a', 5, E'Tekstur:nyaman
Ukuran:suka,karna unik
Keaslian:ori

Sudah berapa produk reglow yg aku pake dari kemasan lama dan skrang dah pake kemasan baru🥰,alhamdulillah cocok dimukaku yang sensitif ini🫠love it bangett sama produk reglow by dokter sindy😍😍 kali2 bisa yaa kasih diskon🤑😍', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkd-m9lh6xgvm3gbf8', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk6-m9lh6xgvni0r1b']::text[], 'shopee:41676591577', E'2025-05-10T10:09:49Z'),
  ('26053960923', E'm***********a', 5, E'Tekstur:lembut
Ukuran:pas n mudah dibawa kemana-mana

Baru mau coba pakai, semoga cocok sama reglow ini, tq seller n shopee', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-ml6doyq5o0zzd1', 'https://down-id.img.susercontent.com/file/id-11134103-8224r-ml6doyq5pfkf93', 'https://down-id.img.susercontent.com/file/id-11134103-8224q-ml6doyq5qu4v43', 'https://down-id.img.susercontent.com/file/id-11134103-8224w-ml6doyq5s8pb67']::text[], 'shopee:90057101798', E'2026-02-26T12:25:46Z'),
  ('26053960923', E'n**********i', 5, E'Manfaat:harapannya dapat menghilangkan kekusaman wajah
Tekstur:lembut sekali
Cocok Untuk:usia 30+', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mu7p5tfigwsm9a']::text[], 'shopee:113613340412', E'2026-10-12T10:44:13Z'),
  ('26053960923', E'o*****e', 5, E'Barang sudh datang 
Cremny lembut....
Semoga cocok Karn baru pertama kali ini pakai...
Pengiriman barang sangat baik pengemasan rapih...
Trm kasih kakak datang tepat waktu.', array['https://down-id.img.susercontent.com/file/id-11134103-82250-mkxcykcqecch52', 'https://down-id.img.susercontent.com/file/id-11134103-8224q-mkxcykcnl7gi7e', 'https://down-id.img.susercontent.com/file/id-11134103-8224p-mkxcykcnmm0y8e', 'https://down-id.img.susercontent.com/file/id-11134103-8224y-mkxcykcnpf5u40']::text[], 'shopee:89336639752', E'2026-02-20T04:43:44Z'),
  ('26053960923', E'a********i', 5, E'Tekstur:lembut
Pemutihan:belum terasa

Baru 4 hari pake tp belum ada perubahan semoaga aja nnti bisa bikin pleknya ilang', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mqfzxs57r8qp4d']::text[], 'shopee:104098650769', E'2026-07-09T08:51:38Z'),
  ('26053960923', E'w********1', 5, E'Tekstur:ok
Ukuran:pas
Keaslian:ori

Bagus mskipn prosesnya lama tapi aku syuka', array['https://down-id.img.susercontent.com/file/id-11134103-8224z-mgp6xnyh6ubv11', 'https://down-id.img.susercontent.com/file/id-11134103-82252-mgp6xnyh88wb4b', 'https://down-id.img.susercontent.com/file/id-11134103-82251-mgp6xnyh9ngrc7', 'https://down-id.img.susercontent.com/file/id-11134103-8224s-mgp6xnyhb2179f']::text[], 'shopee:78364223703', E'2025-11-05T14:05:47Z'),
  ('26053960923', E't***********k', 5, E'tekstur lembut:lembut dan ringan
aroma nyaman:aroma harum kalem
hasil mencerahkan:lumayan cerah

Pembelian ke 2x nya bismillah semoga makin pudar dan hilang flek nya', array['https://down-id.img.susercontent.com/file/id-11134103-81ztc-mun6qws9w64if5', 'https://down-id.img.susercontent.com/file/id-11134103-81zto-mun6qwsi8rnta8', 'https://down-id.img.susercontent.com/file/id-11134103-81ztc-mun6qwsibksp8c']::text[], 'shopee:115130645252', E'2026-10-23T07:07:11Z'),
  ('26053960923', E'e*****s', 5, E'Tekstur:ringan banget
Ukuran:bagus
Keaslian:produk autentik

Ringan banget,  enak di pakai, baru pertama nyoba, moga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-8224y-mhngo4ut37y81b', 'https://down-id.img.susercontent.com/file/id-11134103-82250-mhngo4uowx6t1a', 'https://down-id.img.susercontent.com/file/id-11134103-8224p-mhngo4uoybr977', 'https://down-id.img.susercontent.com/file/id-11134103-8224t-mhngo4uozqbpcc', 'https://down-id.img.susercontent.com/file/id-11134103-8224p-mhngo4up14w588']::text[], 'shopee:80155922852', E'2025-11-29T14:18:09Z'),
  ('26053960923', E'i****q', 5, E'Baru pertama kali coba .. begitu datang langsung pake 
Semoga membawa perubahan di mukaku yg flek ini', array['https://down-id.img.susercontent.com/file/id-11134103-8224o-mj49khwrss1ue1', 'https://down-id.img.susercontent.com/file/id-11134103-8224t-mj49ku8j1ipz5b', 'https://down-id.img.susercontent.com/file/id-11134103-8224z-mj49l4iob3t1a7']::text[], 'shopee:84178642939', E'2026-01-05T14:08:43Z'),
  ('26053960923', E'r***************2', 2, E'Ya ampunnn😭😭😭 nangis dong baru pertama beli baru may nyoba, ehhh yang dikirim salah, cream nya yg dikirm malah night cream semuaaa😬😬😬', array['https://down-id.img.susercontent.com/file/id-11134103-7rase-m2l03fov7npxd9', 'https://down-id.img.susercontent.com/file/id-11134103-7rasl-m2l03fov7njz5a', 'https://down-id.img.susercontent.com/file/id-11134103-7rasd-m2l03fovn3r74d', 'https://down-id.img.susercontent.com/file/id-11134103-7rasm-m2l03fov7na823']::text[], 'shopee:18394310105', E'2024-11-14T12:49:24Z'),
  ('26053960923', E'5********t', 5, E'Tekstur:Saya suka karena teksturnya lembut dan ringan
Pemutihan:Setelah beberapa minggu pemakaian kulit terlihat lebih cerah

Beli kesekian kali
Cocok dan aman di kulit', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-mqbj5rcj0n4c1d', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mqbj5rd05af5b2', 'https://down-id.img.susercontent.com/file/id-11134103-81ztg-mqbj5rd06ozlbd']::text[], 'shopee:103701487018', E'2026-07-06T05:45:56Z'),
  ('26053960923', E's********r', 5, E'Tekstur:saya  suka  karna teksturnya  ringan  dan  mudah  meresap
Pemutihan:setelah  sebulan  pemakaian  jerawat  sudah  berkurang  tinggal  bekasnya  saya  pake  acne spot nya  juga  untuk  jerawat

Terimakasih  seller  barang  cepat   sampai  ,, udah   order  yng  ketiga  kalinya  ,, ini  buat   stok   mumpung  lg  promo', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-msc83ft0av4453']::text[], 'shopee:107366410045', E'2026-08-26T04:07:39Z'),
  ('26053960923', E'u************1', 5, E'Tekstur:lembut
Pemutihan:baru pertama kali coba

Pengiriman cepet bgtt, packing aman bgttt, dapet pouch keren, semoga cocok pake ini', array['https://down-id.img.susercontent.com/file/id-11134103-822wr-mp9aff0e4xe6ba', 'https://down-id.img.susercontent.com/file/id-11134103-822wi-mp9aff1n7bb5bd', 'https://down-id.img.susercontent.com/file/id-11134103-822wt-mp9aff15kemle1']::text[], 'shopee:100125842585', E'2026-06-09T10:42:00Z'),
  ('26053960923', E's*******6', 5, E'Tekstur:lembut
Cocok Untuk:kulit wajah
Manfaat:perawatan wajah

Baru pertama kali beli reglow
Barangnya lengkap
Cpet smpenya
Klu cocok, bakal order lagi dsini
Trims ya kak🙏', array['https://down-id.img.susercontent.com/file/id-11134103-822wt-mnb9u2u8v4ed48']::text[], 'shopee:96505245092', E'2026-04-21T09:22:54Z'),
  ('26053960923', E'p*****2', 5, E'Manfaat:bermanfaat
Tekstur:lembut
Cocok Untuk:kulit normal

Bagus..ga tau ini termasuk cocok apa engga dikulitku. Jadi keluar jerawat besar2', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mgjznpqbl9u691', 'https://down-id.img.susercontent.com/file/id-11134103-82251-mgjznpqbmoem57']::text[], 'shopee:78072679160', E'2025-11-01T22:33:52Z'),
  ('26053960923', E'd*****a', 5, E'hasil mencerahkan:semoga lebih mencerahkan dan cocok di wajah
tekstur lembut:teksturnya cepat meresap setelah di apply
mudah meresap:mudah meresap', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mv6qjllo67ly7c', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mv6qjllq08atac']::text[], 'shopee:116903965460', E'2026-11-05T23:50:21Z'),
  ('26053960923', E'a*****n', 5, E'Tekstur:blm coba smoga bagus
Ukuran:ukuran produk cukup pas dan smw miat di dalam tas', array['https://down-id.img.susercontent.com/file/id-11134103-822wh-mmlvhiyo9ix448']::text[], 'shopee:94515405914', E'2026-04-03T14:17:24Z'),
  ('26053960923', E'a*****i', 5, E'Tekstur:belum di coba
Keaslian:semoga asli bkn kw
Kualitas:baik

semoga ory,soalnya dulu prna beli lwt google☺️', array['https://down-id.img.susercontent.com/file/id-11134103-7ras9-m0oekt9b955o91', 'https://down-id.img.susercontent.com/file/id-11134103-7ras9-m0oektcn49wg6d', 'https://down-id.img.susercontent.com/file/id-11134103-7rash-m0oekt5pef5jf4']::text[], 'shopee:16782325872', E'2024-09-29T02:42:52Z'),
  ('26053960923', E'a****1', 5, E'Tekstur:lembut
Ukuran:cukup
Keaslian:original

First time pake produk reglow...semoga cocok dan ada perubahan yg baik utk wajah aku..semoga hasilnya memuaskan...klo cocok aku bakalan beli lagi..tx ya seller', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mhb9z1lig17359', 'https://down-id.img.susercontent.com/file/id-11134103-8224v-mhb9z1lo3pjf41']::text[], 'shopee:79437334532', E'2025-11-21T01:25:13Z'),
  ('26053960923', E'd*****3', 5, E'Tekstur:lembut, wangi dan langsung meresap ke kulit
Ukuran:ukuran pas sesuai pesanan

Pemakaian sudah lebih dari satu tahun. Dan cocok', array['https://down-id.img.susercontent.com/file/id-11134103-822wj-mmpuifuu93ib61', 'https://down-id.img.susercontent.com/file/id-11134103-822wn-mmpuifuuai2r30']::text[], 'shopee:94902213664', E'2026-04-06T09:47:02Z'),
  ('26053960923', E'a***************0', 5, E'Tekstur:nyaman halus
Ukuran:pas
Keaslian:produk autentik

Udah kesekian x nya order, alhamdulillah udah ada 2 paket buat stok kedepanya. Kmaren dpet hrga ambyar pas 11.11 thanks seller thanks shoope thanks kurir 🥰', array['https://down-id.img.susercontent.com/file/id-11134103-8224x-mh1mtamv50cpcb', 'https://down-id.img.susercontent.com/file/id-11134103-82252-mh1mtao0dqmie3', 'https://down-id.img.susercontent.com/file/id-11134103-8224v-mh1mtaqjrgnge6']::text[], 'shopee:78930227756', E'2025-11-14T07:12:17Z'),
  ('26053960923', E'c************a', 5, E'Tekstur:cair
Ukuran:simple dibawa kemana2
Keaslian:asli', array['https://down-id.img.susercontent.com/file/id-11134103-8224s-mj59irmq1ypy0b', 'https://down-id.img.susercontent.com/file/id-11134103-82250-mj59jdf4y70k61', 'https://down-id.img.susercontent.com/file/id-11134103-8224s-mj59l82m7951d3', 'https://down-id.img.susercontent.com/file/id-11134103-8224t-mj59mhlgz1tu46']::text[], 'shopee:84301976287', E'2026-01-06T06:59:13Z'),
  ('26053960923', E'c*****e', 5, E'Tekstur:lembut,ringan diwajah
Pemutihan:bikin wajah glowing', array['https://down-id.img.susercontent.com/file/id-11134103-822wo-mp7s62pv42dc84']::text[], 'shopee:99943807345', E'2026-06-08T09:21:35Z'),
  ('26053960923', E's*****1', 5, E'Tekstur:halus
Ukuran:sesuai
Keaslian:terverifikasi

Semoga cocok sih, baru mau mencoba ..kalau cocok nanti beli lagi', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0p-md076o7zke1z01', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0h-md076o7zolrb7b']::text[], 'shopee:65427268432', E'2025-08-04T09:42:51Z'),
  ('26053960923', E'h********5', 5, E'Tekstur:lembut
Pemutihan:bertahap ya pokok rutin bisa glowing', array['https://down-id.img.susercontent.com/file/id-11134103-822wt-mp30p89c9sej8e']::text[], 'shopee:99292277024', E'2026-06-05T01:16:21Z'),
  ('26053960923', E'v*****p', 5, E'Since 2023😍
Secinta itu sama reglow🫶🏻
Usaha tidak mengkhianati hasil🥰', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mkmjdqj56r5sbe']::text[], 'shopee:88484486615', E'2026-02-12T14:45:01Z'),
  ('26053960923', E'f************a', 5, E'mudah meresap:cepet meresap dan tidak berat diwajah
aroma nyaman:sangat nyaman
tekstur lembut:lembut banget

Terima kasih kak, datengnya cepet banget', array['https://down-id.img.susercontent.com/file/id-11134103-81ztm-muhuucbv8pvp5f']::text[], 'shopee:114603307015', E'2026-10-19T13:30:33Z'),
  ('26053960923', E'i********9', 5, E'Tekstur:enak bneget dimuka, lembut gak lengket ditangan makanya sllu pesan
Ukuran:ukuran nya enak dibawa travelling, pas uk nya segitu
Keaslian:asli 100℅ selalu beli disini, krn pengiriman nya juga cpt, dan cocok bnget yg muka aq flek', array['https://down-id.img.susercontent.com/file/id-11134103-82251-mjcgellt0p353c']::text[], 'shopee:84935530885', E'2026-01-11T07:52:51Z'),
  ('26053960923', E'a*****i', 5, E'aroma nyaman:wangi
mudah meresap:wangi
tekstur lembut:lembut

Lembut dan wangi . Semoga saja cocok dg produk ini', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-musupzkuus5mf5', 'https://down-id.img.susercontent.com/file/id-11134103-81zth-musupzkuw6q23b']::text[], 'shopee:115634007020', E'2026-10-27T06:25:21Z'),
  ('26053960923', E'm**********i', 5, E'hasil mencerahkan:setelah pemakaian hmpir 2 mnggu SDH keliatan hsil nya,mnyak d wajah br krg & wajah kusam mnjdi cerah
tekstur lembut:tekstur lembut sangat suka dgn wangi nya
mudah meresap:produk cpat meresap k kulit wajah', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mvlana0d6akk12', 'https://down-id.img.susercontent.com/file/id-11134103-81ztn-mvlana0d7p5028']::text[], 'shopee:118229565704', E'2026-11-16T04:42:49Z'),
  ('26053960923', E'e**********9', 5, E'Tekstur:baik
Ukuran:cukup
Keaslian:asli

Akhirnya sampai juga skincare nya, baru mau coba semoga cocok bisa jd langganan, syukur dikasih pouch meski yg dr plastik mksh ya.', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk0-m6lyxupnyaav49', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk5-m6lyxupnzovb86', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk3-m6lyxupo13fra5']::text[], 'shopee:31495402431', E'2025-02-24T02:27:41Z'),
  ('26053960923', E'f*********5', 5, E'hasil mencerahkan:terlihat lebih cerah setelah pemakaian
tekstur lembut:nyaman pakai di wajah
aroma nyaman:harum baunya gak seperti merk lain yg baunya menyengat

Alhamdulillah sudah order yg ketiga kalinya, pertama paket hemat kedua paket serum n skrg paket lengkap', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mtyz1fd37v2de3', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-mtyz1fd657nl37']::text[], 'shopee:112714543852', E'2026-10-06T07:57:43Z'),
  ('26053960923', E't*****3', 5, E'Tekstur:memiliki tekstur yang bagus
Ukuran:ukuran standar dan fungsional
Keaslian:terverifikasi dan otentik', array['https://down-id.img.susercontent.com/file/id-11134103-7rasm-m5e2l2ep9r86ff', 'https://down-id.img.susercontent.com/file/id-11134103-7rase-m5e2l2epb5sm93']::text[], 'shopee:29291824133', E'2025-01-24T08:17:08Z'),
  ('26053960923', E'p**************h', 5, E'Alhamdulillah paket sudah sampai dengan selamat. Thanks seller. Barangnya komplit, gk ada yg kurang', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mt89z7ubf1ftb0']::text[], 'shopee:110217061053', E'2026-09-17T15:03:44Z'),
  ('26053960923', E's*****i', 5, E'Alhamdulillah paket sdh sampe.... Sering² ada discound nya ya kaaa..... 🤭 Makasih kk dan abang kurir...', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkc-ma2mfn26awpp85', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk0-ma2mfn26cba50b', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk7-ma2mfn26f4f1a7', 'https://down-id.img.susercontent.com/file/id-11134103-7rbka-ma2mfn26gizhaa', 'https://down-id.img.susercontent.com/file/id-11134103-7rbke-ma2mfn26hxjx0c']::text[], 'shopee:43547159611', E'2025-05-22T14:27:38Z'),
  ('26053960923', E'i*****0', 5, E'Tekstur:ringan
Pemutihan:bagus ...perlahan dan rutin..

Sudah pakai 3 paket hasilnya memuaskan', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-ms6r0e2an9500b', 'https://down-id.img.susercontent.com/file/id-11134103-81ztf-ms6r0e2aonpge8']::text[], 'shopee:107288968125', E'2026-08-22T08:01:23Z'),
  ('26053960923', E'y*********i', 5, E'Tekstur:Lembut
Ukuran:sedang
Keaslian:Asli

Sudah nyobain yg produk basic nya, hasilnya bikin cerah wajah, sekarang mau cobain yg paket lengkap mudah2an cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7rasd-m3q5b5lo66jkcf']::text[], 'shopee:22433893748', E'2024-12-13T08:35:40Z'),
  ('26053960923', E'4****a', 5, E'Tekstur:lembut dan mudah meresap
Ukuran:ukurannya pas buat penggunaan sehari hari

Baru nyobain reglow mudah mudahan cocok dengan produk ini.
Pertama pake udah meresap dan gak lengket dimuka,suka banget c kesan pertama ini.mudah2n cocok dan bisa order lagi', array['https://down-id.img.susercontent.com/file/id-11134103-822wl-mnp21v48a6meae', 'https://down-id.img.susercontent.com/file/id-11134103-822wi-mnp21v4ib6km97']::text[], 'shopee:97407470402', E'2026-05-01T01:12:46Z'),
  ('26053960923', E'i***********2', 5, E'Ini baru pertama kali nyoba semoga cocok di aku, sebelum nya aku make yang buat pwrkuat skin barier dan cocok Alhamdulillah semoga yang ini cocok juga', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-msckso0i328742', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-msckso3amvpee6']::text[], 'shopee:107372343160', E'2026-08-26T10:02:27Z'),
  ('26053960923', E's**************9', 5, E'aroma nyaman:Aromanya nyaman dan tidak menyengat.
tekstur lembut:Teksturnya lumayan lembut.
hasil mencerahkan:Bissmillah nanti malam perdana pakai ini.

Yukkk kita rutin menjaga wajah buk 🥰', array[]::text[], 'shopee:111704793427', E'2026-09-29T05:01:22Z'),
  ('26053960923', E's*****6', 5, E'Sudah habis satu paket, sekarang paket kedua, Alhamdulillah cocok, yg pertama ngga dapet pouch, sekarang dapat pouch', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mpp38fr8c9oua6']::text[], 'shopee:101351455656', E'2026-06-20T12:22:33Z'),
  ('26053960923', E'r*************i', 5, E'Manfaat:mencerahkan wajah
Tekstur:lembut
Cocok Untuk:kulit kusam

Pengiriman cepat barang sesuai dan aman bangettt karena dikasih buble banyak poul
1 hr langsung nyampe 
Seller amanah 
Semoga cocok ya kaa 
Maaf baru sempet kasih penilaian', array['https://down-id.img.susercontent.com/file/id-11134103-82250-mgkblqvwcu8a89']::text[], 'shopee:78094587434', E'2025-11-02T05:51:35Z'),
  ('26053960923', E'u*****1', 5, E'Tekstur:cair
Ukuran:mudah di bawa
Keaslian:asli

Cocok. Tapi awal"nya masih suka berjerawat', array['https://down-id.img.susercontent.com/file/id-11134103-8224q-mg4eh7yftmvja7']::text[], 'shopee:77225663453', E'2025-10-22T02:13:18Z'),
  ('26053960923', E'b*******h', 5, E'Tekstur:lembut
Ukuran:mudah2 an cocok,
Keaslian:amanah

Alhamdulillah sudah datang semua, siap2 di uji cb', array['https://down-id.img.susercontent.com/file/id-11134103-7rasg-m5faxdoqy26w1d']::text[], 'shopee:29300503986', E'2025-01-25T04:55:54Z'),
  ('26053960923', E'a*****a', 5, E'Tekstur:ringan nyaman
Ukuran:cukup imut
Keaslian:asli mudah mudahan

Alhamdulillah paket nya sudah tiba, semoga cocok di kulit sy yg kusam ini semoga dgn pakai skincare re glow bisa cerah dan lebih sehat kembali.', array['https://down-id.img.susercontent.com/file/id-11134103-82250-mj44qjk3ndol7f', 'https://down-id.img.susercontent.com/file/id-11134103-8224q-mj44qjk3os9119']::text[], 'shopee:84176843947', E'2026-01-05T12:19:29Z'),
  ('26053960923', E'h*****s', 5, E'Pertama kali beli produk Reglow di shopee, ternyata oke, paketnya sampai dengan selamat. Semoga cocok ✨ terima kasih banyak kakak seller', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mtw5i4r29g5mc6', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mtw5i4sc14av6d', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mtw5i4v7nwn802']::text[], 'shopee:112419396280', E'2026-10-04T08:31:15Z'),
  ('26053960923', E's*****i', 5, E'Tekstur:saya suka teksturnya lembut
Pemutihan:setelah beberapa minggu pemakaian muka jadi lebih cerah', array['https://down-id.img.susercontent.com/file/id-11134103-822wj-mockjjkbbpc9d1', 'https://down-id.img.susercontent.com/file/id-11134103-822wu-mockjjka2r6475']::text[], 'shopee:98492540351', E'2026-05-17T12:31:21Z'),
  ('26053960923', E'r*******1', 5, E'Tekstur:sudah sesuai yg diinginkan
Ukuran:sngat simple, mudah dibawa
Keaslian:sesuai dengan deskripsi yang ada

Baru pertama kali pakai, udh testi dan cocok dengan kulit, suka produknya, smga cocok terus digunakan. Thanks reglow.', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0j-mdg0dcxwkpe660']::text[], 'shopee:68245383994', E'2025-08-15T11:36:31Z'),
  ('26053960923', E't*****a', 5, E'Tekstur:lembut
Keaslian:produk sesuai dengan deskripsi

Pengiriman cepat., packing aman. Back to reglow setelah trial and error sama produk lain.. hee', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mkytpcyuof0m85', 'https://down-id.img.susercontent.com/file/id-11134103-8224t-mkytpcyusmpw60']::text[], 'shopee:89488417115', E'2026-02-21T05:21:57Z'),
  ('26053960923', E'u******4', 5, E'Tekstur:wangix enak menenangkan, GK lengket
Pemutihan:kulit jadi sehat

Dr pertama kali reglow launching sampe skrng masih pake, gimana mau move on sdngkn AQ sll teringat pertama kali wajahku hancur yg sembuhin adalah reglow waktu itu 😭😘 besst bngt ... Yg orang kira mukaku kena penyakit kulit Krn jerawat parah sampe bernanah Alhamdulillah d sembuhin oleh reglow klw gak salah d THN 2021 apa 2022, sejak itu AQ GK pernah mau beralih skin care sampe skrng masih setia sma reglow, cinta bngt sma reglow, gak fomo sma yg viral2, pasti balikx ttp ke reglow😘💜', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mq53mg1xph59f5']::text[], 'shopee:103004503025', E'2026-07-01T18:37:47Z'),
  ('26053960923', E'k*****o', 5, E'Maaf baru sempat ngasih ulasan 🙏 Alhamdulillah barang sudah diterima dlm keadaan baik. Terimakasih 🙏', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0p-md5r8u5hpnsl09', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0p-md5r8u5hsgxhfe']::text[], 'shopee:66357175848', E'2025-08-08T07:11:11Z'),
  ('26053960923', E's*********e', 5, E'Tekstur:tekstur bagus dan lemhut
Ukuran:pas bisa buat dirumah dan traveling
Keaslian:ori dan aman smoga ya😁🙏

Udh repeat order. Sejauh ini cocok. Perubahan lambat tp pasti. Smoga cocok trus dan aman smua produknya ya 😇😊😁 tq seller atas fast respon nya jg.. 😇🙏👍', array['https://down-id.img.susercontent.com/file/id-11134103-7rasi-m4nwxh7n849vb4', 'https://down-id.img.susercontent.com/file/id-11134103-7rasf-m4nwxh7n9iub7c']::text[], 'shopee:26476344107', E'2025-01-06T00:24:11Z'),
  ('26053960923', E'i**********i', 5, E'Bagus banget bakalan langganan semoga sesuai dengan kulit aku.. pertama kali nyoba enak, wangi teksturnya tidak lengket dikulit wajah', array['https://down-id.img.susercontent.com/file/id-11134103-82250-mhr7xfhwt98gdf']::text[], 'shopee:80386122930', E'2025-12-02T05:27:06Z'),
  ('26053960923', E'j*****h', 5, E'Paket sampai dengan pesanan bagus aman cepat semoga cocok yaa soalnya buat mama', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mt5dsu4ox0cqe0', 'https://down-id.img.susercontent.com/file/id-11134103-81ztl-mt5du6e1c0sp19']::text[], 'shopee:109918463194', E'2026-09-15T14:23:33Z'),
  ('26053960923', E'p******9', 5, E'Tekstur:lembut dan cepat meresap
Pemutihan:semoga cocok pas pakai krn kulit sensitif', array['https://down-id.img.susercontent.com/file/id-11134103-822wl-mq1eotfq366l13']::text[], 'shopee:102592361124', E'2026-06-29T03:30:44Z'),
  ('26053960923', E's*****y', 5, E'Tekstur:mudah menyerap
Ukuran:kecil
Keaslian:ori

Alhamdulillah sudah sampai semua semoga cocok..baru mulai coba semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7rasc-m5xyi7u9ebh97b']::text[], 'shopee:30355635003', E'2025-02-07T06:38:17Z'),
  ('26053960923', E'm*********y', 5, E'Real picture 
Pengiriman cepat pakcing aman 
Terdiri dari serum, facial toner, facial wash, day cream dan night cream
Pembelian pertama kali 
Semoga cocok di kulit ku
Menghilangkan flek serta kusam di wajah', array['https://down-id.img.susercontent.com/file/id-11134103-7rasi-m1tguat2pcv0e8']::text[], 'shopee:17468342433', E'2024-10-26T05:44:33Z'),
  ('26053960923', E'd*****a', 5, E'Tekstur:lembut
Ukuran:pas
Keaslian:ok

Pengiriman cepat,pesan kemarin lgsg di kirim hari itu jg,hari ini paketan ku sampai.mskh seller 🙏', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk3-m9u7l3p3otgw24']::text[], 'shopee:42646878328', E'2025-05-16T13:01:58Z'),
  ('26053960923', E'd*****a', 5, E'Tekstur:Nyaman
Ukuran:Standar
Keaslian:Asli

Paket sampai dengan aman, kualitas baik dan sudah berlangganan disini.
Alhamdulillah dikasih tabis, pouch dan bag mini. Terimakasih reglow, berkah selalu.
Salam Ramadhan 🙏🏻', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkd-m7d6vxzu8aao60', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk9-m7d6vxzu9ov4e7']::text[], 'shopee:32994532761', E'2025-03-15T04:13:18Z'),
  ('26053960923', E'r*********a', 5, E'Kualitas:sangat bagus
Pengalaman Penggunaan:cocok

Rangkaiannya cocok di muka aku, bukan cuman cewe aja yang bisa pakai', array['https://down-id.img.susercontent.com/file/id-11134103-7r98w-lxhscna5mhqz1b']::text[], 'shopee:15771892589', E'2024-07-09T03:56:41Z'),
  ('26053960923', E'n******3', 5, E'Tekstur:Lembut
Ukuran:lebih bsr dr yg diharapkan
Keaslian:ORI', array['https://down-id.img.susercontent.com/file/id-11134103-8224z-micxo74eo5j6b3', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-micxo74eqyo2cf']::text[], 'shopee:82033546404', E'2025-12-17T10:44:15Z'),
  ('26053960923', E'a********b', 5, E'Tekstur:menyenangkan dan sesuai harapan
Ukuran:sesuai
Keaslian:original

Barang terkirim sesuai pesanan,,packing aman dan rapi,,belum dicoba pemakaian ,semoga cocok dan hasilnya baik', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk8-m7h7b5rwzwmk98', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk3-m7h7b5s6zhxxe0', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk4-m7h7b5rwzvvi09', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk3-m7h7b5rwzwlg15']::text[], 'shopee:33146995685', E'2025-03-17T23:38:06Z'),
  ('26053960923', E'n*****u', 5, E'hasil mencerahkan:mencerahkan sekaligus melembabkan wajah
tekstur lembut:tekstur lembut
mudah meresap:cepat meresap diwajah', array[]::text[], 'shopee:116717234708', E'2026-11-04T06:05:30Z'),
  ('26053960923', E'i************8', 5, E'Tekstur:lembut
Keaslian:asli
Kualitas:bagus

Semoga cocok baru mau mulai voba', array[]::text[], 'shopee:16936215949', E'2024-10-04T05:24:29Z'),
  ('26053960923', E'a***************0', 5, E'Tekstur:ringan
Ukuran:pas
Keaslian:asli

Sedikit worry td krna kemasanya penyok" tp pas di buka alhhamdulillah aman semua. Udah ke 4 x nya order. Ak suka sama semua produk reglow. Thank seller 🙏', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0m-mdpisl2o8x769f']::text[], 'shopee:69247036345', E'2025-08-22T03:49:10Z'),
  ('26053960923', E'v*****7', 5, E'Makasih seller,. Alhamdulillah sampai dengan selamat dan lumayan cepet nyampe nya', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkb-m77odo25t9ee30', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk2-m77odo25unyuc6']::text[], 'shopee:32619503058', E'2025-03-11T07:30:24Z'),
  ('26053960923', E'd*************0', 5, E'hasil mencerahkan:baru pakai untuk pertama kalinya semoga cocok dan mencerahkan
tekstur lembut:lembut wangi cepat meresap di permukaan muka
mudah meresap:cepat meresap', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mv6xtter48p0ca']::text[], 'shopee:116943846276', E'2026-11-06T03:15:20Z'),
  ('26053960923', E'y*****3', 5, E'Tekstur:lembut
Ukuran:pas

Pengiriman lumayan lama. Tapi barangx bagus tdk memuaskan. Dapat bonus pouch. Ukurannya lumayan besar bisa buat taruh printilan make up.', array['https://down-id.img.susercontent.com/file/id-11134103-822wk-mle094x8hbew4a', 'https://down-id.img.susercontent.com/file/id-11134103-822wu-mle094x8eia022', 'https://down-id.img.susercontent.com/file/id-11134103-822wm-mle094x8k4js96', 'https://down-id.img.susercontent.com/file/id-11134103-822wh-mle094x8ipzc03']::text[], 'shopee:90773825426', E'2026-03-03T21:32:52Z'),
  ('26053960923', E'a*******0', 5, E'Tekstur:lembut
Ukuran:lebih luas
Keaslian:semoga asli

Baru mau coba semoga cocok.', array['https://down-id.img.susercontent.com/file/id-11134103-82250-mj3jzvdguu4i5e', 'https://down-id.img.susercontent.com/file/id-11134103-8224v-mj3jzvd8z3ep13']::text[], 'shopee:84153413403', E'2026-01-05T02:14:09Z'),
  ('26053960923', E'f******d', 5, E'Sabun pembersih mukanya bikin wajah saya kering. Serum dan creamnya cukup bagus. Mudah2an ada efeknya setelah pemakaian sampai habis', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mrylx4q97a4ob6']::text[], 'shopee:107167268640', E'2026-08-16T15:08:10Z'),
  ('26053960923', E'p**************h', 5, E'Alhamdulillah paket sdh sampai dengan selamat. Thanks seller.', array['https://down-id.img.susercontent.com/file/id-11134103-82252-mh1uyul9ltze8c']::text[], 'shopee:78949823154', E'2025-11-14T11:08:41Z'),
  ('26053960923', E'g********s', 5, E'Tekstur:sangat lembut
Ukuran:lebih kecil size nya
Keaslian:produk bagus

Udah paket yang kesekian kalinya pake reglow cocok, mendingan banget mukany dan menjadi cerahan', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk7-m7tkptpeo3t0fa']::text[], 'shopee:34217600963', E'2025-03-26T15:38:57Z'),
  ('26053960923', E'm***********i', 5, E'Tekstur:memberikan sesasi dingin dikulit
Ukuran:lebih luas dari yang diharapkan
Keaslian:terjamin asli

Uda order yg kedua kalinya. Sejauh ini bikin cerah diwajah. Tp noda bekas jerawat blm pudar sempurna. Proses kali ya ga secapat itu klo pake skincare yg aman.', array['https://down-id.img.susercontent.com/file/id-11134103-7rbke-maqnya2bvut05a']::text[], 'shopee:47403193150', E'2025-06-08T06:43:44Z'),
  ('26053960923', E'n******9', 5, E'Teksturnya lembut, ringan dan mudah meresap', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mrqhamf48feo38', 'https://down-id.img.susercontent.com/file/id-11134103-81ztj-mrqhamf4qosnf6']::text[], 'shopee:107039046644', E'2026-08-10T22:28:24Z'),
  ('26053960923', E'i*****4', 5, E'Tekstur:lembut dipakai
Ukuran:yah lumayan sama seperti yg lain tp emg agak kecil
Keaslian:asli dan terjamin', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkc-m7njrf03pxz81f', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk9-m7njrf03rcjo0a']::text[], 'shopee:33541285024', E'2025-03-22T10:19:06Z'),
  ('26053960923', E'a*****a', 5, E'Masa kemas lama sekali lewat estimasi kemas jd agak lama dikirim, produk yg dikirim sesuai pesanan, pd gambar facial wash uda dipake ga sempat foto. Aromanya harum wangi kecuali serum, packaging tonernya agak repot karena lubangnya cukup besar jd rawan tumpah, semuanya mudah meresap dan menyatu pada kulit. Tq seller', array['https://down-id.img.susercontent.com/file/id-11134103-7rbka-m768kccq5xnr0f']::text[], 'shopee:32532932178', E'2025-03-10T07:14:24Z'),
  ('26053960923', E's********************a', 5, E'mudah meresap:yes
aroma nyaman:yes
hasil mencerahkan:yes

Alhamdulillah trima kasih reglow paket sudah tiba,, Alhamdulillah untuk semua aku cocok kecuali sunscreen 🙏', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mtrkpj4uzchs1b']::text[], 'shopee:111982997397', E'2026-10-01T05:25:45Z'),
  ('26053960923', E'e********g', 5, E'Tekstur:halus dan lembut
Ukuran:besar
Keaslian:original

bagus, baru pertama kali sih membeli produk ini mudah"n cocok supaya  bisa jd lngganan dan sellernya amanah . terima kasih seller dan shopee sukses selalu', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0r-mbwccag76njh99', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0i-mbwccaet8ny425']::text[], 'shopee:57534583512', E'2025-07-07T11:42:58Z'),
  ('26053960923', E'2************r', 5, E'hasil mencerahkan:baru mau coba,, mudah²an cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mtw1g7u30n4182', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-mtw1g7vu3zera4']::text[], 'shopee:112417374453', E'2026-10-04T06:36:48Z'),
  ('26053960923', E'l******a', 5, E'Pengirimannya cepat
Packingnya oke
Kualitas barang oke
Semoga cocok
👍👍👍👍', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk1-m6y6zp4dl1t8ec']::text[], 'shopee:32075499484', E'2025-03-04T15:54:23Z'),
  ('26053960923', E'y*****3', 5, E'Tekstur:lembut
Ukuran:pas untuk penggunaan sehari-hari

Alhamdulillah paketnya sudah datang. Semoga sesuai dan memberikan hasil yang terbaik', array['https://down-id.img.susercontent.com/file/id-11134103-822wo-mlixd6m0hamd25', 'https://down-id.img.susercontent.com/file/id-11134103-822wt-mlixd6m0r4le6a']::text[], 'shopee:91206257049', E'2026-03-07T07:36:55Z'),
  ('26053960923', E'd*****s', 5, E'Tekstur:oke
Ukuran:oke
Keaslian:oke

Alhamdulillah paketnya sudah datang semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7rash-m3dgp3dq8a736a']::text[], 'shopee:20370715154', E'2024-12-04T11:20:54Z'),
  ('26053960923', E'v********j', 5, E'Tekstur:tekstur nya lembut dan cepat kering tidak lengket dan nyaman
Pemutihan:kalau pakai malam besok paginya kulit terlihat lebih cerah', array[]::text[], 'shopee:109756759248', E'2026-09-14T09:52:09Z'),
  ('26053960923', E'u*****h', 5, E'Pertama Kali nyobain, semoga aja cocok, utk pengiriman nya juga cepat, dan paking nya lumayan aman, terus di kasih bonus', array['https://down-id.img.susercontent.com/file/id-11134103-822wo-mla9dxrm7ugy59', 'https://down-id.img.susercontent.com/file/id-11134103-822wm-mla9dxrcw4qsc4']::text[], 'shopee:90453728002', E'2026-03-01T05:39:54Z'),
  ('21768846856', E'a**********8', 5, E'Manfaat:membantu meredakan jerawat
Tips Pengguna:setelah menggunakan serum
Wangi:enak

Kalau di pakai adem', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-me5y9th9n281c7', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-me5y9th9ogsh46']::text[], 'shopee:71101021725', E'2025-09-02T15:53:28Z'),
  ('21768846856', E'l****************7', 5, E'Tekstur:krim
Kondisi Barang:baik
Aroma:aroma nya nenangin, fresh

Baru mau nyoba, semoga cocok dan bagus di kulitku, pengiriman baik, teksturnya krim dan mudah nyerap, exp masih lama 2 th lagi, thanks seller dan Shopee...', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-meplrx5sbrid8d', 'https://down-id.img.susercontent.com/file/id-11134103-81ztg-meplrx5sfz7p63', 'https://down-id.img.susercontent.com/file/id-11134103-81zth-mepmbac1mwp315', 'https://down-id.img.susercontent.com/file/id-11134103-81ztg-mepmbac1ob9jb2']::text[], 'shopee:73577678851', E'2025-09-16T10:33:01Z'),
  ('21768846856', E'a*****9', 5, E'Tekstur:creamy, lembut
Kondisi Barang:diterima dengan baik
Keaslian:asli

Terimakasih sudah datang paket nya. Sudah kesekian kali pake produk reglow. Alhamdulillah cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0u-mczy4bmc80t45e', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0o-mczy4bmc9fdk10', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0j-mczy4bmcaty021', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0j-mczy4bmcc8ig0e']::text[], 'shopee:65424224526', E'2025-08-04T05:34:36Z'),
  ('21768846856', E'k******6', 5, E'Tekstur:lembut
Kondisi Barang:baik
Aroma:wangi

Harga worth it dan cocok untuk pemula yg mempunyai
masalah kulit wajah kusam dan susah cerah/putih
Tekstur: tidak terlalu cair dan pas tekstur nya
Efek: First time beli ku kira ngga cocok ternyata kurang dari
7 hari bisa mencerahkan wajah+glowing dengan pemakaian
teratur komedo hilang, flek hitam juga memudar
Kenyamanan: sangat nyaman dan terasa dingin saat di oles
di kulit wajah, tidak membuat iritasi/kemerahan saat siang
hari', array['https://down-id.img.susercontent.com/file/id-11134103-82250-mjjyq2eryb5yc5', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mjjyq2erzpqe7e']::text[], 'shopee:85547658020', E'2026-01-16T14:16:04Z'),
  ('21768846856', E'b*****h', 5, E'Manfaat:aku udh 3 kali make day cream reglow dan jujur bikin glowing gitu
Kemasan:desainnya tu tebel banget terus tutup nya tuh rapih
Tips Pengguna:tips ny di pake pas sesudah make sunscreen sih aku', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-muajs1htt89301']::text[], 'shopee:113882090850', E'2026-10-14T10:36:03Z'),
  ('21768846856', E'm*****y', 5, E'Tekstur:krim ringan
Pencerahan:mencerahkan

Krimnya ringan mudah menyerap dia kayak punya efek tone up abis dipakai, sukanya bisa di pakai siang dan malam jadi praktis, buat aku ngaruh sih krna ke muka udah kelihatan lebih cerah', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-mr8kl7ygn6dj8e', 'https://down-id.img.susercontent.com/file/id-11134103-81ztn-mr8kl7ygokxz90']::text[], 'shopee:105546436272', E'2026-07-29T09:22:27Z'),
  ('21768846856', E'm********7', 5, E'Kondisi Barang:baik
Tekstur:lembut
Keaslian:asli

Kemarin coba cream malem sm pembersih muka alhamdulillah cocok padahal muka aku susah banget cari skincare yg cocok
Ini coba yg cream siang', array['https://down-id.img.susercontent.com/file/id-11134103-7rasm-m549oldjra3s0d', 'https://down-id.img.susercontent.com/file/id-11134103-7rasa-m549oldjra1pe0']::text[], 'shopee:28911534943', E'2025-01-17T11:24:04Z'),
  ('21768846856', E'p***********n', 5, E'Tekstur:lembut mudah menyerap
Pencerahan:setelah pemakaian wajah cerah

Sudah sering pakai Alhamdulillah cocok buat aku wajah jd cerah', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-mqoil407h1ce5d', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mqoil40g4veob2', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-mqoil40g69z4dc']::text[], 'shopee:104813198980', E'2026-07-15T08:06:35Z'),
  ('21768846856', E'k*************o', 5, E'Tekstur:lembut
Kondisi Barang:baik
Keaslian:ori

Alhamdulillah barang sudah sampai dengan selamat. Terimakasih 🙏', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk1-m9trpe2qfu5a49', 'https://down-id.img.susercontent.com/file/id-11134103-7rbkb-m9trpe2qh8pqfd', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk9-m9trpe2qina672', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk4-m9trpe2qk1um27']::text[], 'shopee:42634029514', E'2025-05-16T05:41:04Z'),
  ('21768846856', E'l*****5', 5, E'Performa:baik
Keaslian:asli
Kondisi Barang:diterima dengan baik

baru pertama kali nyoba semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7r991-lzimemynb2sb38']::text[], 'shopee:16337406645', E'2024-08-29T04:39:40Z'),
  ('21768846856', E'k******6', 5, E'Tekstur:nyaman
Kondisi Barang:baik
Aroma:wangi

Harga worth it dan cocok untuk pemula yg mempunyai
masalah kulit wajah kusam dan susah cerah/putih
Tekstur: tidak terlalu cair dan pas tekstur nya
Efek: First time beli ku kira ngga cocok ternyata kurang dari
7 hari bisa mencerahkan wajah+glowing dengan pemakaian
teratur komedo hilang, flek hitam juga memudar
Kenyamanan: sangat nyaman dan terasa dingin saat di oles
di kulit wajah, tidak membuat iritasi/kemerahan saat siang
hari', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mjjyq2es14au4a', 'https://down-id.img.susercontent.com/file/id-11134103-8224r-mjjyq2es2ivaaf']::text[], 'shopee:85547697145', E'2026-01-16T14:18:45Z'),
  ('21768846856', E'p***********n', 5, E'Tips Pengguna:bagus
Profil Kecantikan:wajah jd bersih
Wangi:wangi

Sudah sering pake dan cocok buat wajah aku jauh lebih cerah dan membuat wajah jd cantik', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-muad9uq0y0oy65', 'https://down-id.img.susercontent.com/file/id-11134103-81ztk-muad9uqimbyi3c', 'https://down-id.img.susercontent.com/file/id-11134103-81ztd-muad9uqinqiy81', 'https://down-id.img.susercontent.com/file/id-11134103-81ztq-muad9uqip53ecb', 'https://down-id.img.susercontent.com/file/id-11134103-81ztg-muad9uqiqjnu00']::text[], 'shopee:113873826159', E'2026-10-14T07:37:29Z'),
  ('21768846856', E'r*************9', 5, E'Tekstur:lembut
Kenyamanan:nyaman dipakai
Pencerahan:Tampak cerah

Barang udah sampe pengiriman cepat barang aman packing rapi bubble wrap
Cocok bgt krim ini di wajah aku, ga kaya krim lain cekit cekit inimah sumpah santai bgt gaharus proses cepat tapi nyakitin tapi reglow ini pelan tapu pasti pokonya cinta deh sama produk ini
Next pasti order terus terimakasih seller dok shindy juga udah ciptain produk ini', array['https://down-id.img.susercontent.com/file/id-11134103-822ws-mnx46q5xxn2b5b', 'https://down-id.img.susercontent.com/file/id-11134103-822wt-mnx46q5v5wqtf1']::text[], 'shopee:97648051944', E'2026-05-06T16:41:33Z'),
  ('21768846856', E'a*******p', 5, E'Tekstur:lembut dan mudah menyerap
Pencerahan:lebih cerah

Paketnya sudah sampai Pengirimannya cepat pengemasannya rapi barangnya sesuai pesanan Trimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mqh4g1z1uscu8b', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mqh4gah0hkwb6a', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mqh4gu6y8bv234']::text[], 'shopee:104215295083', E'2026-07-10T03:47:39Z'),
  ('21768846856', E'o*****h', 5, E'Packing aman, produk bagus, kemasan baik dan rapih, semua good', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mix82tdeg9vmcb', 'https://down-id.img.susercontent.com/file/id-11134103-8224x-mix82tdqz6682d']::text[], 'shopee:83668009312', E'2025-12-31T15:44:36Z'),
  ('21768846856', E'w********d', 5, E'Tekstur:lembut
Kondisi Barang:original
Aroma:wangi

Semoga cocok pake ini harga lumayan terjangkau awet di pake 2 bulan pengiriman cepat paking aman habis saya order lagi terimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-8224r-mh4ooum01g5n75', 'https://down-id.img.susercontent.com/file/id-11134103-8224y-mh4ooum7lybs49']::text[], 'shopee:79114863480', E'2025-11-16T10:32:00Z'),
  ('21768846856', E'a********9', 5, E'Tekstur:lembur banget cepat menyerap
Kenyamanan:sangat nyaman digunakan, harum
Pencerahan:GK dempul, ringan dikulit

Recommend banget skincare nya', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mnzudmb43y81f3', 'https://down-id.img.susercontent.com/file/id-11134103-822wj-mnzudmb45csh54', 'https://down-id.img.susercontent.com/file/id-11134103-822wh-mnzudmb46rcxa4', 'https://down-id.img.susercontent.com/file/id-11134103-822wr-mnzudmb485xd57']::text[], 'shopee:97743864098', E'2026-05-08T14:39:14Z'),
  ('21768846856', E'w*****a', 5, E'Tekstur:baik
Kenyamanan:baik dan nyaman
Pencerahan:cukup baik dikulit wajah

sudah oemakaian kesekian kalinya semoga semaiin baik', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mnr1nzasbax01c']::text[], 'shopee:97477262092', E'2026-05-02T10:34:53Z'),
  ('21768846856', E'l*****a', 5, E'kelembapan:ok
penyerapan:ok
tekstur krim:lembut

Sudah sampe reglownya, terima kasih kak🙏😊', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mv60ueve6yvcdd']::text[], 'shopee:116822989739', E'2026-11-05T11:52:19Z'),
  ('21768846856', E'a**********y', 5, E'tekstur krim:lembut
pencerahan:bagus
kelembapan:bagus

Cocok pakai ini, teksturnya ringan dan melembabkan. sudah repeat order terus. Sampenya juga cepet,', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mu8kvaxhnl6u1b']::text[], 'shopee:113735814930', E'2026-10-13T01:30:28Z'),
  ('21768846856', E'r************a', 5, E'Tips Pengguna:gunakan sblm..serum
Kemasan:ok
Manfaat:kulit lebih cerah

Alhamdulillah paket sudah sampai barang terkirim dengan baik packing rapih dan aman realpect yaa pengiriman cepat thanks for shopee dan seller nya jg kurir nya 🙏', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mkqga097zkzqcc']::text[], 'shopee:88874377294', E'2026-02-15T11:20:15Z'),
  ('21768846856', E's*****2', 5, E'Tekstur:tekstur tidak lengket dan nyaman saat di gunakan
Pencerahan:setelah di gunakan kulit tampak lebih cerah dan glowing

Pengiriman sangat cepat, packing aman, terimakasih seller 🙏🏻', array['https://down-id.img.susercontent.com/file/id-11134103-822wj-mpcwklgu28zmd7']::text[], 'shopee:100484943002', E'2026-06-11T23:33:46Z'),
  ('21768846856', E'm*****3', 5, E'Performa:sangat memuaskan
Keaslian:asli
Kondisi Barang:diterima dalam keadaan baik

Alhamdulillah paket sdh diterima dlm keadaan baik, pengiriman cepat. Semoga cocok. Terimakasih seller, kurirnya ramah . Terimakasih Shoppe 👍🏻😊', array['https://down-id.img.susercontent.com/file/id-11134103-7rasc-m2j0rp062oxs73']::text[], 'shopee:18293949653', E'2024-11-13T04:02:23Z'),
  ('21768846856', E'a**********r', 5, E'Pengalaman Penggunaan:menjadikan kulit halus cerah
Tips Pengguna:digunakan setiap hari
Profil Kecantikan:segala macam kulit dan usia

Sudah menjadi pelanggan lama dan sudah cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-muagtau17ev45a', 'https://down-id.img.susercontent.com/file/id-11134103-81ztd-muagtau18tfk96', 'https://down-id.img.susercontent.com/file/id-11134103-81ztk-muagtau1a8005d']::text[], 'shopee:113878101607', E'2026-10-14T09:33:22Z'),
  ('21768846856', E'z***********t', 5, E'Kondisi Barang:baik
Tekstur:meresap cepet
Kenyamanan:nyaman

Paket sudah dateng. Alhamdulillah cocok banget pakai reglow. Udah hampir 1 tahun pakai reglow
Bruntusan yang tadinya banyak gak sembuh, sekarang udah hempasss
Makasih reglow..', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk0-m8cmx4qxtofhd2']::text[], 'shopee:36169463827', E'2025-04-09T00:11:53Z'),
  ('21768846856', E'a**********n', 5, E'Tekstur:krimnya tidak lengket dan ringan dipakai alhamdulillah cocok muka jadi makin cerah 😊

alhamdulillah barang ori bisa discen jangan ragu beli disini 👍
sellernya ramah mksh 🙏', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-ms5hf3kjoava5b', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-ms5hf3la8vlu62', 'https://down-id.img.susercontent.com/file/id-11134103-81ztc-ms5hf3kvf3t009']::text[], 'shopee:107266415919', E'2026-08-21T10:46:59Z'),
  ('21768846856', E'a**************2', 5, E'Tekstur:Tekstur lembut dan mudah menyerap kulit
Pencerahan:Setelah pemakaian kulit tampak cerah dan Glowing

Mantap..👍👍👍👍👍', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mq0k2v71ydxr34', 'https://down-id.img.susercontent.com/file/id-11134103-822wr-mq0k2v755kht1e', 'https://down-id.img.susercontent.com/file/id-11134103-822wr-mq0k2v756z29dd']::text[], 'shopee:102477793736', E'2026-06-28T13:14:28Z'),
  ('21768846856', E'n********1', 5, E'Tekstur:cream
Kondisi Barang:bagus
Aroma:wangi

Semoga cocok di wajah aku, nanti kalo cocok beli lagi. Terima lasih', array['https://down-id.img.susercontent.com/file/id-11134103-8224z-mkvp1mf27s3od6']::text[], 'shopee:89242788027', E'2026-02-19T00:44:34Z'),
  ('21768846856', E'u*****h', 5, E'Mantap banget pokonya,dah kedua kalinya beli ini dan emang semuanya bagus banget dimuka
Cocok pokonya pake ini,gada lagi jerawat yg muncul dan bekas jerawat juga pudar
Mantap deh pokonya,semoga sukses selalu dan menjadi berkah bagi semua', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk8-m6svxrkykxtgc2', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk6-m6svxrkymcdw1d']::text[], 'shopee:31834240094', E'2025-02-28T22:44:54Z'),
  ('21768846856', E'n*****a', 5, E'Tekstur:baik
Kondisi Barang:diterima dengan selamat
Aroma:segar

Saya pakai kurang lebih 3 bulan, Alhamdulillah bintik hitam memudar', array['https://down-id.img.susercontent.com/file/id-11134103-8224r-mgds1a0l1c0dec', 'https://down-id.img.susercontent.com/file/id-11134103-8224u-mgds1a0e3ax7db']::text[], 'shopee:77761934200', E'2025-10-28T14:07:46Z'),
  ('21768846856', E'a*****7', 5, E'Tekstur:tekstur nya kyk cream gitu ya lembut tpi ga encer
Kenyamanan:after applyingnya kering sih
Pencerahan:beberapa hari mukanya cerahan mulai hilang bekas" pimple ini', array['https://down-id.img.susercontent.com/file/id-11134103-822ws-mllpimevugw576']::text[], 'shopee:91461463819', E'2026-03-09T06:08:50Z'),
  ('21768846856', E'a*****2', 5, E'Kondisi Barang:diterima dalam keadaan baik
Performa:bagus
Keaslian:barang dijamin original', array['https://down-id.img.susercontent.com/file/id-11134103-7rasc-m2zwbjnh0wjnd7']::text[], 'shopee:19624590011', E'2024-11-24T23:11:10Z'),
  ('21768846856', E's*****h', 5, E'Alhamdulillah pesananku smp
Cocok sama kulitku yg cendrung kering pake ini jd lembab

Semoga selalu jd produk bagus dngn harga yg terjangkau', array['https://down-id.img.susercontent.com/file/id-11134103-82250-mkamy2arnwn6b0']::text[], 'shopee:87549946778', E'2026-02-04T06:40:02Z'),
  ('21768846856', E'v************a', 5, E'Tekstur:cream
Pencerahan:baru mau coba

Masa expired masih lama, pengemasan super safety di dobel bubble wrap, pengiriman juga cepet cuma sehari aja pake reguler 
Thank you reglow', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-msw40j305gqq19', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-msw40j306vb629']::text[], 'shopee:109072399554', E'2026-09-09T06:01:54Z'),
  ('21768846856', E'n********6', 5, E'Tekstur:lembut halus
Pencerahan:muka jadi makin cerah

Bagus banget produknya sukak!', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mrtr3aheb4zr11', 'https://down-id.img.susercontent.com/file/id-11134103-81zto-mrtr3agc5dl4ba', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-mrtr3ahegr9ie1']::text[], 'shopee:107091806414', E'2026-08-13T05:28:13Z'),
  ('21768846856', E'i*****a', 5, E'Tekstur:lembut
Kondisi Barang:baik
Aroma:wangi

Kualitas produk sangat baik original pemgiriman cepat pemakaiannya enak recomended seller', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mexx6tm9feh0c7']::text[], 'shopee:74660562705', E'2025-09-22T06:07:46Z'),
  ('21768846856', E'e*********6', 5, E'penyerapan:krimnya mudah menyerap
pencerahan:wajah terlihat lebih cerah dan glowing
tekstur krim:teksturnya lembut, ringat dan ringan saat digunakan

Terimakasih seller, krimnya sesuai pesanan, saya sudah beberapa kali pesan disini 👍👍👍', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-muui58zgqcxt7c']::text[], 'shopee:115757206765', E'2026-10-28T10:11:26Z'),
  ('21768846856', E'r*******3', 5, E'Barang sudah sampai, sesuai pesanan, pengiriman cepat, paking aman,enak di kulit cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mtq5fwf3w075af']::text[], 'shopee:111789418931', E'2026-09-30T03:36:34Z'),
  ('21768846856', E'r********8', 5, E'Krimnya lembut, bsaemudarkan flak walaupun lambat, nyaman di gunakan TDK lengket di kulit', array['https://down-id.img.susercontent.com/file/id-11134103-822wj-mo9idbkoa1vr6a']::text[], 'shopee:98246204234', E'2026-05-15T09:13:48Z'),
  ('21768846856', E'e*****i', 5, E'Tekstur:kental
Kondisi Barang:baik
Aroma:harum

Beli pas event 11.11 jadi harganya jauh lebih murah packaging aman banget barang sesuai pesanan terimakasih seller', array['https://down-id.img.susercontent.com/file/id-11134103-8224r-mh16c91qivws4b']::text[], 'shopee:78910876942', E'2025-11-13T23:31:54Z'),
  ('21768846856', E'h*********n', 5, E'Tekstur:memuaskan
Kondisi Barang:dalam keadaan baik
Aroma:wangi nya saya suka

Mungkin karena udah cocok kali ya', array['https://down-id.img.susercontent.com/file/id-11134103-8224y-mkw77wxm38joc7', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mkw78t5kn37m64']::text[], 'shopee:89320473515', E'2026-02-19T09:16:55Z'),
  ('21768846856', E'e*****i', 5, E'Tekstur:kental
Kondisi Barang:bagus
Keaslian:original

Datang nya agak lama pakaging nya udah rusak gtu tapi untung dalem nya bagus', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-me9adibog4qo8f']::text[], 'shopee:71674182715', E'2025-09-04T23:56:46Z'),
  ('21768846856', E'i****************1', 5, E'Tekstur:lembut dan mudah menyerap di kulit
Pencerahan:kulit tampak lebih cerah dan glowing.

Alhamdulillah sudah sampai dengan selamat,aman,dan baik. Thanks seller🙏🏻', array['https://down-id.img.susercontent.com/file/id-11134103-822wl-mp34m3w39q8d79', 'https://down-id.img.susercontent.com/file/id-11134103-822wt-mp34m3w3b4st23']::text[], 'shopee:99293487416', E'2026-06-05T03:07:46Z'),
  ('21768846856', E'r*******6', 5, E'Udah 1th lebih pakai reglow, alhamdulillah cocok. Next semoga dapet buy 1 get 1 ya 😄 thanks dokter sudah buat produk yang bagus', array['https://down-id.img.susercontent.com/file/id-11134103-82252-mgw3x9rlggeg0a']::text[], 'shopee:78702217978', E'2025-11-10T10:22:41Z'),
  ('21768846856', E'h*****0', 5, E'Tekstur:Teksturnya lembut dan mudah menyerap di kulit
Pencerahan:Setelah beberapa hari kulit saya tampak lebih cerah dan glowing', array['https://down-id.img.susercontent.com/file/id-11134103-822wp-mmegedvahnnz02', 'https://down-id.img.susercontent.com/file/id-11134103-822wi-mmegedvaj28fe4']::text[], 'shopee:93847086488', E'2026-03-29T12:17:34Z'),
  ('21768846856', E's*****2', 5, E'Kondisi Barang:baik
Tekstur:cair
Kenyamanan:Nyaman

Selalu cocok, Dapat mencerahkan kulit wajah dan melembabkan kulit..', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk3-m754ubc8ield69', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk5-m754ubc8jt5ta2']::text[], 'shopee:32518774865', E'2025-03-09T12:59:26Z'),
  ('21768846856', E'w*********l', 5, E'Untuk kulit normal berjerawat,tp cocok jg untuk kulit kering,ada wangi mentimun', array['https://down-id.img.susercontent.com/file/id-11134103-8224y-mkro0dz7vgg7bf', 'https://down-id.img.susercontent.com/file/id-11134103-82251-mkro0dzayfba2e']::text[], 'shopee:88927062366', E'2026-02-16T05:01:15Z'),
  ('21768846856', E'6********w', 5, E'Tekstur:Sangat menyenangkan
Kondisi Barang:Di terima dlm keadaan baik
Aroma:Sangat harum

Barangy udh sampai,maksih seler yg selalu amanah,', array['https://down-id.img.susercontent.com/file/id-11134103-8224x-mfvxzn1m1x5665', 'https://down-id.img.susercontent.com/file/id-11134103-8224x-mfvxzn1idvrgb0', 'https://down-id.img.susercontent.com/file/id-11134103-8224w-mfvxzn1ifabwc0', 'https://down-id.img.susercontent.com/file/id-11134103-82250-mfvxzn1igowc8e', 'https://down-id.img.susercontent.com/file/id-11134103-8224p-mfvxzn1ii3gs98']::text[], 'shopee:76670024090', E'2025-10-16T02:15:57Z'),
  ('21768846856', E'm*****1', 5, E'Wangi:lembut
Kemasan:unyu comellll

First time coba
Semoga cocok Yaa Allah', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-mtwhiaqrpnup26', 'https://down-id.img.susercontent.com/file/id-11134103-81ztj-mtwhiaqrr2f55d', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mtwhiaqrsgzl9a']::text[], 'shopee:112445652168', E'2026-10-04T14:10:24Z'),
  ('21768846856', E'e*****p', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-mu8tv65sqtjcb6']::text[], 'shopee:113773507244', E'2026-10-13T05:40:48Z'),
  ('21768846856', E'a*******0', 5, E'Tekstur:lembut dan mudah menyerap dikulit
Kenyamanan:nyaman dipakai
Pencerahan:Kulit saya sudah mulai glowing

Bagus, semoga cocok dimuka saya', array['https://down-id.img.susercontent.com/file/id-11134103-8224s-ml5zprivxszld8', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-ml5zprivwef5bb']::text[], 'shopee:90050249743', E'2026-02-26T05:52:33Z'),
  ('21768846856', E'r*******6', 5, E'Alhamdulillah paket mendarat dengan selamat.
Aku selalu order skincare reglow di tokoh ini Alhamdulillah selalu amanah . Packaging nya rapi tidak ada kerusakan apa ² . Cuman lupa videonya aja maaf', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk9-m9cwdiwuppfx2c']::text[], 'shopee:40692357168', E'2025-05-04T09:53:34Z'),
  ('21768846856', E'm*************7', 5, E'kelembapan:kalau di aq krim ini cocok untuk jerawat
penyerapan:krimnya mudah meresap tidak perlu lagi pakai mecap
tekstur krim:teksturnya lembut', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mvmvsv3pu4nbad', 'https://down-id.img.susercontent.com/file/id-11134103-81zth-mvmvsv3pvj7r04']::text[], 'shopee:118355665142', E'2026-11-17T07:28:49Z'),
  ('21768846856', E'y******n', 5, E'kelembapan:kulit terasa lembab setelah pakai
penyerapan:krimnya mudah menyerap dan tidak lengket
pencerahan:wajah terlihat lebih cerah dan glowing setelah pemakaian

Pertama kali coba day creamnya karena kemarin night and serumnya bagus banget efek lebih cerah, produk asli karena order ditoko resmi dan berlabel asli', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mwcce5ia64ul5f', 'https://down-id.img.susercontent.com/file/id-11134103-81ztn-mwcce5ia7jf189']::text[], 'shopee:120458924131', E'2026-12-05T03:30:14Z'),
  ('21768846856', E'f********c', 5, E'Tekstur:saya merasa teksturnya lembut dikulit
Kenyamanan:nyaman dipakai dan barang sesuai dengan pesanan saya
Pencerahan:setelah beberapa hari kulit saya menjadi glowing dan cerah', array[]::text[], 'shopee:97648244476', E'2026-05-06T17:08:33Z'),
  ('21768846856', E'p******9', 5, E'tekstur krim:tekstur lembut dan ringan
pencerahan:wajah lbih cerah
kelembapan:kulit terlihat lebih sehat', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-muhfuy7cvfgk8a', 'https://down-id.img.susercontent.com/file/id-11134103-81ztl-muhfuy7cwu1044']::text[], 'shopee:114585262117', E'2026-10-19T06:36:40Z'),
  ('21768846856', E'p***********n', 5, E'Tekstur:lembut
Pencerahan:kulit tampak cerah

Tidak panas dikulit wajah adem dan bagus', array['https://down-id.img.susercontent.com/file/id-11134103-822ws-mp4k17m6zsb0e9', 'https://down-id.img.susercontent.com/file/id-11134103-822wi-mp4k17m693im3a', 'https://down-id.img.susercontent.com/file/id-11134103-822wo-mp4k17m6ai3272']::text[], 'shopee:99500419374', E'2026-06-06T03:07:24Z'),
  ('21768846856', E's*****f', 5, E'Tekstur:aman
Pencerahan:baik

paket telah sampai dengan baik dan produk sesuai', array['https://down-id.img.susercontent.com/file/id-11134103-81ztm-msv2hk6fk0so3d']::text[], 'shopee:108935233448', E'2026-09-08T08:56:54Z'),
  ('21768846856', E'f********a', 5, E'Pengalaman Penggunaan:sebulan
Kemasan:bagus
Profil Kecantikan:semu ajenis kulit

Alhamdulillah sampai juga mksi kak', array['https://down-id.img.susercontent.com/file/id-11134103-8224w-mkeuy6d5ne2rb9']::text[], 'shopee:87911586293', E'2026-02-07T05:38:18Z'),
  ('21768846856', E'f*****a', 5, E'Tekstur:halus
Kondisi Barang:ok
Keaslian:semoga asli

Packing oke
Barang oke sesuai request
Smg cocok
Makasih seller+kurir🤗', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0p-mcqmq9cjobhjcd', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0t-mcqmq9cjob9zdf', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0q-mcqmq9cjobj713', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0n-mcqmq9dxmaef4d', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0h-mcqmq9ddn3qw9d']::text[], 'shopee:64117985509', E'2025-07-28T16:49:23Z'),
  ('21768846856', E'n**********7', 5, E'Gemez bgt sm packaging yg baruuuz isinya jg lbh banyaak pertama kali beli di toko ini semoga langganan tp kok tumben ya gk dapet dompet makeup reglownya apa hrz sepaket kali ya karna ak sabun muka gk beli msh byk sabun mukanya', array['https://down-id.img.susercontent.com/file/id-11134103-7rasl-m5v0cobsi22u4c', 'https://down-id.img.susercontent.com/file/id-11134103-7rasg-m5v0cobsjgna30']::text[], 'shopee:30099137569', E'2025-02-05T05:05:11Z'),
  ('21768846856', E'n***********2', 5, E'Tekstur:kental
Kondisi Barang:bagus
Aroma:enak

Alhamdulillah cocok pakai skincare reglow', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mi2xg79r6rk10e', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mi2xgj2pyuire4']::text[], 'shopee:81241316727', E'2025-12-10T10:19:33Z'),
  ('21768846856', E'l*****i', 5, E'Tekstur:lembut tidak lengket
Kondisi Barang:bagus
Aroma:wangi segar

Di pakai ringan lgsg meresap di kulit dan tidak lengket pokoknya TOP lah 👍🏻', array['https://down-id.img.susercontent.com/file/id-11134103-8224z-mjqqexjqb5s491', 'https://down-id.img.susercontent.com/file/id-11134103-8224r-mjqqexjhyk93ce', 'https://down-id.img.susercontent.com/file/id-11134103-8224r-mjqqexjq9r7o33']::text[], 'shopee:85971787433', E'2026-01-21T07:59:08Z'),
  ('21768846856', E'd*****4', 5, E'barang diterima dengan baik, sangat cocok dan gatau ini udah pembelian keberapa', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk5-m9egwqaqrlyzc8']::text[], 'shopee:40710849599', E'2025-05-05T12:16:40Z'),
  ('21768846856', E'j*****a', 5, E'Tekstur:oke
Pencerahan:oke

Kualitas produk baik, kecepatan pengiriman baik. Terimakasih ka :)', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mrs4p0o3iznpa3', 'https://down-id.img.susercontent.com/file/id-11134103-81ztq-mrs4p0odttl34e']::text[], 'shopee:107062801274', E'2026-08-12T02:11:29Z'),
  ('21768846856', E'1*******1', 5, E'Kondisi Barang:sangat baik
Tekstur:lembut
Keaslian:ori

Paket sudah datang pembelian pas lagi promo jadi lumayan ada diskon, sudah biasa pake produk ini terimakasih shopee dan seller', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk8-m9llh7vjet4rbf']::text[], 'shopee:41678196077', E'2025-05-10T12:12:46Z'),
  ('21768846856', E'j******a', 5, E'Kondisi Barang:oke
Tekstur:mudah meresap
Keaslian:asli

Kualitas produk baik, kecepatan pengiriman baik. Terimakasih ka :)', array['https://down-id.img.susercontent.com/file/id-11134103-7rase-m48uwb0fchaf46']::text[], 'shopee:25444844979', E'2024-12-26T11:22:24Z'),
  ('21768846856', E'c*****t', 5, E'Tekstur:lembut
Kondisi Barang:baik
Aroma:harum herbal

Cocok dengan product ini.
Ini sudah kebotol yg kesekian nya saya beli', array['https://down-id.img.susercontent.com/file/id-11134103-8224w-mk8srvoho9ol03', 'https://down-id.img.susercontent.com/file/id-11134103-8224w-mk8srvofsufb91']::text[], 'shopee:87371408624', E'2026-02-02T23:43:53Z'),
  ('21768846856', E'v**********a', 5, E'Tekstur:tdk lengket
Kondisi Barang:bagus packaging aman
Aroma:harum

Sudah biasa pake produk ini cocok, jadi bakal pake terus insya Allah', array['https://down-id.img.susercontent.com/file/id-11134103-8224w-mjm4z96k4l52bf', 'https://down-id.img.susercontent.com/file/id-11134103-8224p-mjm4z96lx79j89', 'https://down-id.img.susercontent.com/file/id-11134103-8224z-mjm4z96lyltzb9']::text[], 'shopee:85705383525', E'2026-01-18T02:41:57Z'),
  ('21768846856', E'r*****3', 5, E'Barang diterima dengan baik 
Pengemasan dan pelayanan juga baik', array['https://down-id.img.susercontent.com/file/id-11134103-8224q-mft8180xaj2naa']::text[], 'shopee:76419651874', E'2025-10-14T05:23:54Z'),
  ('21768846856', E'w*********l', 5, E'Langganan krim ini, melembabkan kulit wajah,ada wangi mentimun segar', array['https://down-id.img.susercontent.com/file/id-11134103-8224w-mj2njl3ea4naa1', 'https://down-id.img.susercontent.com/file/id-11134103-82252-mj2njl3emrr612']::text[], 'shopee:84104664436', E'2026-01-04T11:02:39Z'),
  ('21768846856', E's***************n', 5, E'kelembapan:bgus lembut
penyerapan:mudah menyerap
pencerahan:cerah

Cocok di segala bidang', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-mw9a11f5mfbcdc', 'https://down-id.img.susercontent.com/file/id-11134103-81ztk-mw9a11f5ntvs8d']::text[], 'shopee:120163170415', E'2026-12-03T05:20:13Z'),
  ('21768846856', E'a******8', 5, E'Tekstur:cream
Pencerahan:kulit lebih cerah alami dengan kandungannya😍🥰bolak balik ganti skincare tapi selalu balik lagi ke reglow karna memang secocok itu🥺', array[]::text[], 'shopee:106627878396', E'2026-08-06T00:14:33Z'),
  ('21768846856', E'i**************6', 5, E'penyerapan:tidak terasa lengket
pencerahan:lebih cerah di kulit
kelembapan:terasa lembut dan lembab

Alhamdulillah', array[]::text[], 'shopee:119110351162', E'2026-11-25T09:07:06Z'),
  ('21768846856', E'i*****2', 5, E'Manfaat:melembabkan
Pengalaman Penggunaan:kulit bersih
Wangi:tahan lama

Bagu', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mtmiafckmw3mab']::text[], 'shopee:111488043948', E'2026-09-27T14:23:14Z'),
  ('21768846856', E'm*****4', 5, E'Kondisi Barang:bagus
Tekstur:cream
Performa:bagus

Alhamdulillah paketnya sudah datang bagus banget sesuai pesanan semoga selalu amanah dan bisa berlangganan terus menerus 👍👍👍', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk9-m8rkbjsp20vvc0']::text[], 'shopee:38238073558', E'2025-04-19T11:21:40Z'),
  ('21768846856', E'h*************3', 5, E'Tekstur:cair gampang meresap ada tone up nya tp sedikit
Kondisi Barang:baik
Keaslian:asli original', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-me0padl3fxtz45']::text[], 'shopee:70651844735', E'2025-08-29T23:30:55Z'),
  ('21768846856', E's*****1', 5, E'Performa:sangat bagus dan memuaskan
Keaslian:terjamin asli
Kondisi Barang:diterima dlm keadaan baik', array['https://down-id.img.susercontent.com/file/id-11134103-7rasc-m2uw1wnxtvwx32', 'https://down-id.img.susercontent.com/file/id-11134103-7rasc-m2uw1wlfxiu8cc', 'https://down-id.img.susercontent.com/file/id-11134103-7rask-m2uw1wlpx4g354']::text[], 'shopee:19478424546', E'2024-11-21T10:59:05Z'),
  ('21768846856', E'r**********a', 5, E'Manfaat:cocok di kulit saya
Wangi:wanginya lembut
Pengalaman Penggunaan:kulitku sensitif bngt

Aku umur 41th, dah lama bngt gk pke skincare, krn kulitku sensitif, terpaksa pke skincare krn kulitku kondisi lg kering bngt sampe perih bagian pelipis, kyk ngelupas.. pke Np*re cocok tp gak bisa di ke tiap hr, klo tiap hari langsung bruntusan, harus di jeda (2-3hari sekali), tp alhamdulillah pke produk reglow day cream yg ijo cocok, bisa di pke tiap hari.. utk toner yg ijo jg gak bs di pake tiap hari, dan di peke nya cm buat micelar water aja, coz kulitku bener2 sensitif,  gampang kering, gampang bruntusan, dan gampang jerawatan', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-me6oy6bchn9g50', 'https://down-id.img.susercontent.com/file/id-11134103-81ztd-me6oy6befvnn12']::text[], 'shopee:71392610194', E'2025-09-03T04:26:39Z'),
  ('21768846856', E'a*****z', 5, E'Tekstur:nyaman dan halus
Kondisi Barang:diterima dengan keadaaan baik

Terima kasih swller dan kurrir', array['https://down-id.img.susercontent.com/file/id-11134103-8224w-mhrminqynyf49e']::text[], 'shopee:80405774287', E'2025-12-02T12:16:30Z'),
  ('21768846856', E'u**********i', 5, E'Tekstur:kental
Kondisi Barang:baik
Aroma:wangi

Recommended pokoknya, makasih untuk sellernya,laris manisss', array['https://down-id.img.susercontent.com/file/id-11134103-82250-mgvq6tmv1l3gdc']::text[], 'shopee:78695081002', E'2025-11-10T03:54:00Z'),
  ('21768846856', E'v*****0', 5, E'Tekstur:lembut mudah nyerah agak lengket
Pencerahan:glowing

Udh 4thn kurleb 👍', array['https://down-id.img.susercontent.com/file/id-11134103-822wm-moxle4fzhqmnec']::text[], 'shopee:99224153249', E'2026-06-01T06:09:42Z'),
  ('21768846856', E'h******8', 5, E'Tekstur:lembut
Pencerahan:kulit jadi merona

Alhamdulillah udh pemakaian 2thun, muka c b aja, TPI keliatan aman aja ,bersih gitu, heheee...', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-mrjv11igxvya1a', 'https://down-id.img.susercontent.com/file/id-11134103-81zth-mrjv11iii2o46c']::text[], 'shopee:106693778201', E'2026-08-06T07:13:14Z'),
  ('21768846856', E'a*****s', 5, E'GK pernah pindah hati sll pakek rangkayan reglow,kalau salah satu produknya habis sll beli eceran meski agak mahalan', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mi1hjycz4utee4']::text[], 'shopee:81173918246', E'2025-12-09T10:07:51Z'),
  ('21768846856', E'a************f', 5, E'Alhamdulillah barangnya udah nyampe rumah dan suda di gunakan untuk sehari hari', array['https://down-id.img.susercontent.com/file/id-11134103-8224t-mj5ct7rb4cnbc4', 'https://down-id.img.susercontent.com/file/id-11134103-82250-mj5ct7rb5r7rbd']::text[], 'shopee:84306105784', E'2026-01-06T08:35:46Z'),
  ('21768846856', E'n*********j', 5, E'Tekstur:memuaskan
Kondisi Barang:baik
Keaslian:asli

Sukaaaa lembab dan ringan', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mebgf0tj9fye0c', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mebgf0tjauiu42']::text[], 'shopee:71858449220', E'2025-09-06T12:21:40Z'),
  ('21768846856', E'r***********2', 5, E'Kondisi Barang:diterima dalam keadaan baik
Tekstur:memiliki tekstur yang bagus
Keaslian:terverifikasi dan outentik', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkb-maqizdvsfgxk43']::text[], 'shopee:47403193063', E'2025-06-08T06:43:44Z'),
  ('21768846856', E'u********a', 5, E'Tekstur:tekstur lembab dan menyerap di kulit
Pencerahan:tampak lebih cerah dan glowing', array['https://down-id.img.susercontent.com/file/id-11134103-822wp-mplwcgbsbpxq25']::text[], 'shopee:101051798436', E'2026-06-18T06:44:48Z'),
  ('21768846856', E's********7', 5, E'Tekstur:lembut dan mudah menyerap
Pencerahan:kulit tampak glowing dan cerah

Sudah 3 x Order sudah cocok di wajah..', array['https://down-id.img.susercontent.com/file/id-11134103-822wn-mp90uprv785r3d']::text[], 'shopee:100090617042', E'2026-06-09T06:16:51Z'),
  ('21768846856', E'c*******u', 5, E'Tekstur:nyaman
Kondisi Barang:bgus
Aroma:wangi

Mantaap', array['https://down-id.img.susercontent.com/file/id-11134103-8224z-mh08u0jcjeh556']::text[], 'shopee:78876176655', E'2025-11-13T07:50:56Z'),
  ('21768846856', E'n*****7', 4, E'Teksturnya lembut dan mudah menyerap di kulit,,cocok untuk menggunaan sehari-hari,,saya sudah habis 2 tube, untuk hasil lebih cerah dan glowing belum signifikan,,hasilnya untuk setiap orang berbeda-beda kali,,yang penting cocok aja dulu kalo buat saya tidak menjadikan kulit bruntusan,jerawat ataw iritasi lainnya,pelayanan penjual,kecepatan kirim dan jasa kurir,,semuanya bagus,,overall saya suka,,tks', array['https://down-id.img.susercontent.com/file/id-11134103-822wi-moar1qbyhtzgde', 'https://down-id.img.susercontent.com/file/id-11134103-822wg-moar1qbykn4c8c']::text[], 'shopee:98390545748', E'2026-05-16T06:06:04Z'),
  ('21768846856', E'p***********a', 5, E'Langganan.. pengemasan aman tapi pengiriman yang agak lelet dikit.', array['https://down-id.img.susercontent.com/file/id-11134103-822wu-mlku72ye25tv2d', 'https://down-id.img.susercontent.com/file/id-11134103-822wr-mlku72ye3keb27', 'https://down-id.img.susercontent.com/file/id-11134103-822wj-mlku72ye4yyrfa']::text[], 'shopee:91327703798', E'2026-03-08T17:49:34Z'),
  ('21768846856', E'y*****a', 5, E'Tekstur:lembut
Pencerahan:bagus

Barang sudah sampai, sesuai pesanan semoga cocok,  barang bagusada segelnya', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mq7h4msm6tc1a4', 'https://down-id.img.susercontent.com/file/id-11134103-81zth-mq7h4msm87wh4d']::text[], 'shopee:103268830346', E'2026-07-03T09:34:14Z'),
  ('21768846856', E'a*****h', 5, E'Keaslian:original
Pengalaman Penggunaan:bikin cerah

Cocok bgt di wajah aku, udah berkali-kali pake bwneran bikin cerah. Pengiriman juga cepat, seller ramah', array['https://down-id.img.susercontent.com/file/id-11134103-7r990-lxpgnh22gdguc4']::text[], 'shopee:15841569587', E'2024-07-14T13:00:06Z'),
  ('21768846856', E'a**********r', 5, E'Tekstur:nyaman dan halus
Kondisi Barang:barang sampai dengan baik dan utuh
Aroma:wangi seger

Aromanya harum dan wangi
Menjadikan kulit lebih cerah dan sehat', array['https://down-id.img.susercontent.com/file/id-11134103-8224t-mid4h047f5dv1c', 'https://down-id.img.susercontent.com/file/id-11134103-82250-mid4h04ap5353a', 'https://down-id.img.susercontent.com/file/id-11134103-8224s-mid4h04aqjnleb', 'https://down-id.img.susercontent.com/file/id-11134103-8224p-mid4h04ary8188']::text[], 'shopee:82041172262', E'2025-12-17T13:50:44Z'),
  ('21768846856', E'f*****8', 5, E'Tekstur:lembut creamy
Kondisi Barang:oke
Keaslian:oke

Skincare andalan👍🏻', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0j-mcob67qehpyw8d', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0o-mcob67qej4jc2a']::text[], 'shopee:63817094394', E'2025-07-27T01:50:54Z'),
  ('21768846856', E'x*****e', 4, E'Kondisi Barang:diterima dengan baik
Tekstur:creamy
Kenyamanan:nyaman di-apply

cocok banget di kulitku yang oily dan acne prone. dan makin kelihatan hasilnya kalau lengkap', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk7-m81pbuzob332d7', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk7-m81pbuzochni6a']::text[], 'shopee:35209647092', E'2025-04-01T08:23:40Z'),
  ('21768846856', E't*********5', 5, E'Tekstur:lembut
Pencerahan:kulit tampak cerah

Pesnn SDH ymp sesuai pesnn trima ksih', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mrfzfqcgi32cdf', 'https://down-id.img.susercontent.com/file/id-11134103-81ztg-mrfzfqckr6yvfd']::text[], 'shopee:106249073990', E'2026-08-03T13:57:22Z'),
  ('21768846856', E'a**********i', 5, E'Yeyÿ datang, sudah beberapa kali chekout disini, amanah barang juga ori', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-musxs9w14ow448', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-musxs9w163gk6d', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-musxs9w17i10d8']::text[], 'shopee:115646658633', E'2026-10-27T10:55:12Z'),
  ('21768846856', E'1*****y', 5, E'Kondisi Barang:Baik

2 minggu pakai, Alhamdulillah cocok dan tidak ada masalah. Wangi dan nyaman dipakai.', array['https://down-id.img.susercontent.com/file/id-11134103-7rasa-m5bdyldxa18z95']::text[], 'shopee:29253035974', E'2025-01-22T11:38:44Z'),
  ('21768846856', E'p*******a', 5, E'Kondisi Barang:diterima dgn keadaan baik
Tekstur:sangat lembut
Keaslian:terjamin asli

paket aman rapih, harga terjangkau murah, next order lg, kurir ramah langganan,tko amanah', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0h-mcfwmjyh9miv34']::text[], 'shopee:62204661304', E'2025-07-21T04:42:10Z'),
  ('21768846856', E'l*********p', 5, E'Tekstur:lembut
Kenyamanan:nyaman cepat meresap
Pencerahan:buat kulit wajah cerah

Alhamdulillah sampai cepat. Pas" lagi habis cream day aku. Terimakasih👍🫰', array['https://down-id.img.susercontent.com/file/id-11134103-822wm-mn3ziac6n3lw65']::text[], 'shopee:95950451878', E'2026-04-16T06:52:47Z'),
  ('21768846856', E'w********d', 5, E'Tekstur:lembut
Kenyamanan:nyaman
Pencerahan:cerah

Enak di pakai semoga cocok nanti habis order lagi terimakasih bakal langganan belanja disini', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mliv0c49xsle06']::text[], 'shopee:91196363797', E'2026-03-07T06:15:34Z'),
  ('21768846856', E'Pembeli Shopee', 4, E'Kondisi Barang:baik
Performa:bagus

Maaf baru sempat menilai, ini sudah pemakaian yang ke 2 bagus ada efek bikin cerahnya juga', array['https://down-id.img.susercontent.com/file/id-11134103-7ras9-m35we17dkt3hf6', 'https://down-id.img.susercontent.com/file/id-11134103-7rasg-m35we17dm7nx98']::text[], 'shopee:19900987034', E'2024-11-29T04:09:04Z'),
  ('21768846856', E'n*****a', 5, E'Tekstur:tidak lengket
Pencerahan:cerah

Sdh cocok sama day creamnya reglow, cepat meresap dan nyaman di kulit', array['https://down-id.img.susercontent.com/file/id-11134103-822wh-mpbg47eke2h9dc']::text[], 'shopee:100287940549', E'2026-06-10T22:58:25Z'),
  ('21768846856', E'a******a', 5, E'Tekstur:lembut
Kondisi Barang:baik
Aroma:menyenangkan

Bagus lembut dikulit', array['https://down-id.img.susercontent.com/file/id-11134103-8224z-mj5ph65wxs0660', 'https://down-id.img.susercontent.com/file/id-11134103-8224r-mj5ph65zpibl0f']::text[], 'shopee:84321718434', E'2026-01-06T14:25:35Z'),
  ('21768846856', E'a*****h', 5, E'Alhamdulillah barang sudah datang dan sesuai pesanan. Terimakasih.', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mnpidk756vwl3a']::text[], 'shopee:97415984450', E'2026-05-01T08:50:05Z'),
  ('21768846856', E'1*************3', 5, E'Tekstur:teksturnya lembut dan mudah meresap di kulit
Kenyamanan:enak di pakai', array[]::text[], 'shopee:96766957691', E'2026-04-23T10:28:56Z'),
  ('29603839095', E'l*****a', 5, E'Kenyamanan:Saya merasa sangat nyaman dan lembut saat mengaplikasikan krim ini
Tekstur:Teksturnya lembut, ringan, dan mudah meresap di kulit

Setelah pakai krim ini kulit jadi cerah dan lembab', array[]::text[], 'shopee:95784147925', E'2026-04-15T02:27:19Z'),
  ('29603839095', E'a************3', 5, E'Saya sudah mencobanya dan hasilnya cukup memuaskan teksturnya lembut membuat kulit wajah terlihat halus cerah merata..pengirimannya pun cepat dan packingnya juga aman.terimaksih seller dan kurir..', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mpyth6atf47684']::text[], 'shopee:102327944608', E'2026-06-27T08:01:22Z'),
  ('29603839095', E't*********6', 5, E'Kenyamanan:enak bangett pas d aplikasiin d mukaa
Tekstur:tekstur nyaa ringan bangett sukakkkk❤️❤️❤️

aku pake reglow udah dari 2022 emg bagus bagus smua loh produk nyaaa❤️❤️ apalagi day cream nya gacor banget 🔥🔥', array['https://down-id.img.susercontent.com/file/id-11134103-822wj-mp8w08czxh4x93']::text[], 'shopee:100073668845', E'2026-06-09T03:59:09Z'),
  ('29603839095', E'a*********a', 5, E'Tekstur:tekstur cair
Efek:mencerahkan pada kulit wajah
Kenyamanan:ringan dan nyaman saat di pakai

Alhamdulillah barang sudah sampai reglow BPOM aman utk wajah yang sensitif, membuat kulit wajah jadi sehat alami😍😍😍😍', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mguhdxl10w7jde', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mguhdxl12arzc6', 'https://down-id.img.susercontent.com/file/id-11134103-8224p-mguhdxl13pcfc5', 'https://down-id.img.susercontent.com/file/id-11134103-8224r-mguhdxl153wv2b']::text[], 'shopee:78660457621', E'2025-11-09T07:06:02Z'),
  ('29603839095', E'n*****************e', 5, E'Kenyamanan:sangat nyaman saat mengaplikasikan cream nya
Tekstur:tekstur nya sangat mudah meresap

Pesanan sudah sampai cepat sekali respon nya cocok sekali di kulitku', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mnr3xqo2wzyc29']::text[], 'shopee:97478333846', E'2026-05-02T11:40:40Z'),
  ('29603839095', E'k******6', 5, E'Tekstur:kental
Efek:mencerahkan
Kenyamanan:ringan

Harga worth it dan cocok untuk pemula yg mempunyai
masalah kulit wajah kusam dan susah cerah/putih
Tekstur: tidak terlalu cair dan pas tekstur nya
Efek: First time beli ku kira ngga cocok ternyata kurang dari
7 hari bisa mencerahkan wajah+glowing dengan pemakaian
teratur komedo hilang, flek hitam juga memudar
Kenyamanan: sangat nyaman dan terasa dingin saat di oles
di kulit wajah, tidak membuat iritasi/kemerahan saat siang
hari', array['https://down-id.img.susercontent.com/file/id-11134103-82252-mjjxarjsuy2o8d', 'https://down-id.img.susercontent.com/file/id-11134103-8224z-mjjxarjswcn420']::text[], 'shopee:85547089909', E'2026-01-16T13:38:43Z'),
  ('29603839095', E'i*********a', 5, E'Tekstur:ringan dan mudah meresap di kulit
Efek:baru nyoba pake ini.

Semoga cocok di kulit aku yang susah putih ini. Bingung banget pilih skincare', array['https://down-id.img.susercontent.com/file/id-11134103-822wt-mmh1lkybw0zzfe']::text[], 'shopee:94022500039', E'2026-03-31T05:02:35Z'),
  ('29603839095', E'a*******2', 5, E'Tekstur:cream cepat meresap n bkin wajah glowing
Kenyamanan:sangat cocok pakai reglow sdh langganan pakai reglow

Membuat kulit jdi lembut kenyal n glowing, packing sangat rapih n pengiriman cepat', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mr0tj1p4dlvqf5', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mr0tj1p4f0g608', 'https://down-id.img.susercontent.com/file/id-11134103-81ztj-mr0tj1p4gf0m5f']::text[], 'shopee:105055719941', E'2026-07-23T23:01:50Z'),
  ('29603839095', E'a*****3', 5, E'Tekstur:nyaman dan halus

Sudah langganan,cocok di kulit ku,bikin muka cerah', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mk0y0zdnjoy092', 'https://down-id.img.susercontent.com/file/id-11134103-8224v-mk0y0zdnl3ig40']::text[], 'shopee:86723754541', E'2026-01-28T11:48:32Z'),
  ('29603839095', E'a*****5', 5, E'Tekstur:nyaman dan halus
Efek:memberikan efek cerah
Kenyamanan:lembut dan nyaman d kulit

gampang d aplikasikan d wajah', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk8-m91djd4j2pstbf']::text[], 'shopee:39379486558', E'2025-04-26T08:15:52Z'),
  ('29603839095', E'm*****g', 5, E'Kemasan:sangat rapih
Tips Pengguna:cuci wajah bersih sebelum digunakan baik siang maupun malam
Wangi:suka sama baunya apalagi cream siangnya, tidak terlalu menyengat

Mudah²an cocok di saya🙏', array['https://down-id.img.susercontent.com/file/id-11134103-82252-mkfyv82sp4p4d6', 'https://down-id.img.susercontent.com/file/id-11134103-8224x-mkfyv82p5b0n86', 'https://down-id.img.susercontent.com/file/id-11134103-8224u-mkfyv82p6pl343', 'https://down-id.img.susercontent.com/file/id-11134103-82252-mkfyv82p9ipzef']::text[], 'shopee:87994024306', E'2026-02-08T00:24:22Z'),
  ('29603839095', E'p**********a', 5, E'Kenyamanan:nyaman bgttt, cakep bgt ada aplikator di dalem nya jadi gak bakal kotor masyaallah
Tekstur:tekstur nya enak, ringan di kulit, ada tone up nya dikit, gak lengket

Semoga cocok aamiin 🥰', array['https://down-id.img.susercontent.com/file/id-11134103-822wm-mpytqx4cfwuldc']::text[], 'shopee:102328379197', E'2026-06-27T08:04:42Z'),
  ('29603839095', E'd*****n', 5, E'Kenyamanan:sangat merasa nyaman dan lembut dikulit
Tekstur:teksturnya lembut, ringan dan mudah meresap di kulit

Terima kasih seller...', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-mqitgcxb7aiz70']::text[], 'shopee:104394735564', E'2026-07-11T08:23:21Z'),
  ('29603839095', E'i*****a', 5, E'Efek:belum tau karena baru pertama coba
Tekstur:krim
Kenyamanan:lembut

paket sampai dengan pengemasan yg rapi', array['https://down-id.img.susercontent.com/file/id-11134103-7rasc-m1e0qmw1gun291']::text[], 'shopee:17182633398', E'2024-10-15T09:59:54Z'),
  ('29603839095', E'a*****3', 5, E'Tekstur:ringan,mudah meresap
Kenyamanan:nyaman dipakainya

Selalu langganan ,cocok anakku yang remaja juga nyoba pakai lumayan bikin cerah diwajah', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-msfi8mwqhxxi34', 'https://down-id.img.susercontent.com/file/id-11134103-81ztf-msfi8mx3x5aie9']::text[], 'shopee:107695705752', E'2026-08-28T11:16:22Z'),
  ('29603839095', E'r*************9', 5, E'Tekstur:sangat lembut dan nyaman
Efek:memberikan efek mencerahkan kulit
Kenyamanan:saat nyaman saat dikenakan', array['https://down-id.img.susercontent.com/file/id-11134103-8224w-mhn4125kxjb783', 'https://down-id.img.susercontent.com/file/id-11134103-8224u-mhn4125kyxvnff', 'https://down-id.img.susercontent.com/file/id-11134103-8224v-mhn4125l0cg349', 'https://down-id.img.susercontent.com/file/id-11134103-8224s-mhn4125l1r0j6f']::text[], 'shopee:80139534932', E'2025-11-29T08:25:10Z'),
  ('29603839095', E'm**********5', 5, E'Tekstur:lembut nyaman
Efek:melembabkan mencerahkan
Kenyamanan:ringan dipake

Cocok sama re glow udah pemakaian mau 2 tahun,', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mf8f29yevea6d1']::text[], 'shopee:75324182524', E'2025-09-29T14:36:22Z'),
  ('29603839095', E'w*****1', 5, E'Tekstur:tekstur lembut dan halus

baru nyoba makai dan semoga ccok dikulit aku', array['https://down-id.img.susercontent.com/file/id-11134103-822wq-mnycqvha7ls16e', 'https://down-id.img.susercontent.com/file/id-11134103-822wh-mnycqvha677l8a']::text[], 'shopee:97688030711', E'2026-05-07T13:38:51Z'),
  ('29603839095', E's***********t', 5, E'Tekstur:lembut dan ringan
Kenyamanan:saya nyaman pakainya

Saya uda beli yg ke duanya, alhamdulillah sekarang uda mulai menipis flek saya, ni beli, lagi, maksih seller dan makasih shopee pesanan saya uda sampai', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mrk9t1b7in0m31']::text[], 'shopee:106730428379', E'2026-08-06T14:03:53Z'),
  ('29603839095', E'r*****o', 5, E'Tekstur:menyenangkan sesuai keinginan
Efek:memberikan mencerahkan kulit
Kenyamanan:sangat nyaman

Semoga cocok dengan kulit saya', array['https://down-id.img.susercontent.com/file/id-11134103-8224x-mh351rupcutl42', 'https://down-id.img.susercontent.com/file/id-11134103-8224s-mh351rupe9e12f']::text[], 'shopee:79049992826', E'2025-11-15T08:38:54Z'),
  ('29603839095', E'r**********3', 5, E'Tekstur:lembut
Efek:menyamarkan flek
Kenyamanan:nyaman di wajah

Paketnya udah dtang..pengiriman cepat..packingnya rapih..pesanan nya komplit..makasih', array['https://down-id.img.susercontent.com/file/id-11134103-7rasm-m4sjab7nuq5ke6', 'https://down-id.img.susercontent.com/file/id-11134103-7rasj-m4sjab7nw4q0f2']::text[], 'shopee:27315278288', E'2025-01-09T06:09:35Z'),
  ('29603839095', E'w*****1', 5, E'Tekstur:lembut, tidak lengket
Efek:menghilangkan bekas jerawat
Kenyamanan:ringan & nyaman setelah dipakai', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0o-mc0uyygzwiqq7d']::text[], 'shopee:58838591311', E'2025-07-10T15:34:45Z'),
  ('29603839095', E'c*******o', 5, E'Tekstur:cair
Efek:berpengaruh untuk kulit
Kenyamanan:nyaman untuk kulit

Barang diterima dengan baik👍🏻', array['https://down-id.img.susercontent.com/file/id-11134103-8224x-miwfmofh81s6f0', 'https://down-id.img.susercontent.com/file/id-11134103-82250-miwfmofh9gcm12']::text[], 'shopee:83632354437', E'2025-12-31T08:05:10Z'),
  ('29603839095', E'k*****i', 5, E'Kenyamanan:nyaman
Tekstur:rimgan ga berbau

Baru pake 2x blm kliatan hasilnya tp ringan diwajah ga lengkt smg memang bagus', array['https://down-id.img.susercontent.com/file/id-11134103-822wl-mpyek1u3tb0r81', 'https://down-id.img.susercontent.com/file/id-11134103-822wm-mpyek1tyuwwea3']::text[], 'shopee:102331805357', E'2026-06-27T08:39:10Z'),
  ('29603839095', E'8****************a', 5, E'Manfaat:Membuat Glowing
Tips Pengguna:Di oleskan di wajah
Wangi:Wangi

Cocok dengan produk reglow,sudah jadi langganan sejak lama.. Aman hahal & BPOM .', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mst62q8na9z558', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mst62qa72y2ud3', 'https://down-id.img.susercontent.com/file/id-11134103-81ztq-mst62q97hw5ef1']::text[], 'shopee:108755329676', E'2026-09-07T01:02:59Z'),
  ('29603839095', E'r*****8', 5, E'Efek:blm tau
Tekstur:standar krim
Kenyamanan:blm tau

Sesuai pesanan ibu saya thx', array['https://down-id.img.susercontent.com/file/id-11134103-7rasb-m297equ6jibu80', 'https://down-id.img.susercontent.com/file/id-11134103-7rase-m297equ6kwwaf7']::text[], 'shopee:17976022754', E'2024-11-06T12:22:00Z'),
  ('29603839095', E's*****7', 5, E'Tekstur:ringan dan nyaman saat dipakai
Efek:menghidrasi kulit
Kenyamanan:lembut dan nyaman dikulit', array['https://down-id.img.susercontent.com/file/id-11134103-8224x-mgyzdtkaw4crca']::text[], 'shopee:78735279631', E'2025-11-12T10:38:01Z'),
  ('29603839095', E'n***********s', 5, E'Tekstur:lembut
Efek:melembabkan
Kenyamanan:nyaman

Produk sesuai, kemasan unik, ada \'sendok\' untuk ambil produk, jadi higienis, pengiriman termasuk cepat, packing aman, free kunciran, makasi ya Kak', array['https://down-id.img.susercontent.com/file/id-11134103-7rasf-m5he0an8vrtp57', 'https://down-id.img.susercontent.com/file/id-11134103-7rasc-m5he0an8x6e5e7']::text[], 'shopee:29324643484', E'2025-01-26T16:01:17Z'),
  ('29603839095', E'n*****8', 5, E'Tekstur:ringan dan tidak lengket di mukaa
Kenyamanan:sangat nyaman saat di pakai', array['https://down-id.img.susercontent.com/file/id-11134103-8224w-mhuuhavnhzb866', 'https://down-id.img.susercontent.com/file/id-11134103-8224s-mhuuhavnjdvo68']::text[], 'shopee:80633454493', E'2025-12-04T18:27:29Z'),
  ('29603839095', E'd*****n', 5, E'Kenyamanan:nyaman dan lembut saat mengaplikasikan krim ini
Tekstur:teksturnya lembut, ringan dan mudah meresap di kulit

Terima kasih seller,,', array['https://down-id.img.susercontent.com/file/id-11134103-822wq-mmy3991t3abncd']::text[], 'shopee:95501025404', E'2026-04-12T03:59:35Z'),
  ('29603839095', E'd*****e', 5, E'Kenyamanan:serum dan krim malamnya nyaman dan ringan di pakai
Tekstur:benar teksturnya lembut. Semoga 3 rangkaian ini bisa cepat menghilangkan flek di wajah saya..', array['https://down-id.img.susercontent.com/file/id-11134103-822wo-mo83l98cstfk68', 'https://down-id.img.susercontent.com/file/id-11134103-822wg-mo83l98cu800e1']::text[], 'shopee:98149589931', E'2026-05-14T09:29:18Z'),
  ('29603839095', E'o***************2', 5, E'Tekstur:ringan
Efek:nyaman dikulit
Kenyamanan:lembut

Udah dateng paket nya.. Makasih ya kurir dama tokonya amanah, cm sayang kemasan nya dapet yg lama padahal dsana kemasan baru.. Nyesel seh dan kecawa karna isinya beda bearapa gram harga sama kayanya..kl yg kemasan baru itu lbh banyak isinya, tapi sebenarnya tp terobati juga karna emang yg oaling penting khasiatnya itu bikin kulit glowing.. Udah lama pake reglow jd sealku setia can blm berani ganti ke yg lain..', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk9-m6c80b3e28pp1c', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk2-m6c80b3e3na5fd', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk1-m6c80b3e51ul5f', 'https://down-id.img.susercontent.com/file/id-11134103-7rbkc-m6c80b3e7uzhe3']::text[], 'shopee:31166829292', E'2025-02-17T06:41:07Z'),
  ('29603839095', E'm**********r', 5, E'Tekstur:tekstur cepat meresap
Efek:efek yang mencerahkan
Kenyamanan:ringan dan nyaman saat dipakai

semoga cocok di kulit tetanggaku 😊', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mgxm7bleha8f40']::text[], 'shopee:78719018634', E'2025-11-11T11:47:51Z'),
  ('29603839095', E'z*****9', 5, E'Tekstur:cair dan lembut
Efek:memberikan efek mencerahkan
Kenyamanan:sangat nyaman digunakan

Bagus buat kulit kusam untuk mencerahkan', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mfbdwfzj2f4a9c']::text[], 'shopee:75375193434', E'2025-10-01T16:37:11Z'),
  ('29603839095', E'm*******1', 5, E'Tekstur:bagus
Efek:baru nyoba
Kenyamanan:lembut dan nyaman di kulit

Produk sesuai pesanan, semoga original.. baru dicoba mudahan cocok dengan kulit wajah saya dan bisa order lagi..terima kasih banyakkkkkkkk', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mefs6l2lngg760', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mefs6l2lov0n55']::text[], 'shopee:72478898532', E'2025-09-09T13:06:37Z'),
  ('29603839095', E'o*****0', 5, E'Tekstur:lembut
Efek:belum tau

Semoga barang nya  barokah sukses selalu untuk yang jual Aamiin 🤲', array['https://down-id.img.susercontent.com/file/id-11134103-822wo-mliq2iu6el1rb9', 'https://down-id.img.susercontent.com/file/id-11134103-822wo-mliqq4wco7ib95', 'https://down-id.img.susercontent.com/file/id-11134103-822wl-mliqq4wcr0n7df']::text[], 'shopee:91181667781', E'2026-03-07T04:16:24Z'),
  ('29603839095', E's*****.', 5, E'udah berkali2 beli reglow yang 2 ini karena cocok di kulit aku yang condong ke dry skin tapi kombinasi dan gampang jerawatan, biasanya pake tonernya dulu, tapi tonernya baru aja beli jadi restok krim pagi sama malamnya aja 😁', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mi7c24vi75z8ea', 'https://down-id.img.susercontent.com/file/id-11134103-8224y-mi7c2xz1pvd3dd']::text[], 'shopee:81611215763', E'2025-12-13T12:26:32Z'),
  ('29603839095', E'a*****s', 5, E'Baru mau coba, smg cocok, pengiriman cpt, produk sesuai yg dipesan, trmksh, berkah selalu 🙏', array['https://down-id.img.susercontent.com/file/id-11134103-822wl-ml8ymtc1llac2e', 'https://down-id.img.susercontent.com/file/id-11134103-822wi-ml8ymtc22g3o0e', 'https://down-id.img.susercontent.com/file/id-11134103-822wi-ml8ymtbyeepu74', 'https://down-id.img.susercontent.com/file/id-11134103-822wu-ml8ymtc23uo089']::text[], 'shopee:90310543801', E'2026-02-28T07:50:13Z'),
  ('29603839095', E'e*****a', 5, E'Kenyamanan:nyaman saat diaplikasin ke wajah
Tekstur:tekstur ringan dan mudah meresap', array[]::text[], 'shopee:98150356657', E'2026-05-14T09:52:37Z'),
  ('29603839095', E'a****m', 5, E'Sdh kesekian kali nya.. Packing aman dan cepat.. brg ori krn lgsg ke toko nya..', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mh0d86vu2pl4e6', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mh0d86vu445k93', 'https://down-id.img.susercontent.com/file/id-11134103-8224v-mh0d86vu6xag19']::text[], 'shopee:78889542408', E'2025-11-13T09:57:37Z'),
  ('29603839095', E'0********a', 5, E'Kenyamanan:lumayan semoga hasilnya memuaskan dan cocok
Tekstur:rasanya beda cream siang sama malam', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-mqa6rcpsb28c95', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mqa6rdiqam17c6', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mqa6rdinzqio15']::text[], 'shopee:103605127750', E'2026-07-05T07:09:07Z'),
  ('29603839095', E'p*****7', 5, E'Pengalaman Penggunaan:tahan lama saat digunakan
Wangi:aromanya menyegarkan
Kemasan:desain menarik

Cocok sekali dengan produk ini', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mt9o31xh7keh27']::text[], 'shopee:110290490247', E'2026-09-18T14:29:44Z'),
  ('29603839095', E'e*****i', 5, E'Alhamdulillah pesanan sudah sampai dan sesuai.
Baru mau coba, semoga cocok yaaa.', array['https://down-id.img.susercontent.com/file/id-11134103-822wk-moelnb5vnoqpde', 'https://down-id.img.susercontent.com/file/id-11134103-822wm-moelnb5n198red', 'https://down-id.img.susercontent.com/file/id-11134103-822wg-moelnb5ql2x8af']::text[], 'shopee:98667888685', E'2026-05-18T22:39:21Z'),
  ('29603839095', E'0*****5', 5, E'Tekstur:tekstur lembut, ringan, cepet banget meresap di kulit
Kenyamanan:enak dikulit

Baru pertama pake produk ini, semoga cocok', array[]::text[], 'shopee:106795356525', E'2026-08-07T00:21:36Z'),
  ('29603839095', E'i****s', 5, E'Tekstur:tambah nyaman tekturnya
Efek:bagusss
Kenyamanan:nyaman

Udh make ini 2 tahun hasilnya bner2 maksimal, perubahan 2 bulan pemakaian sudah kliatan hasilnya, thanks reglowww', array['https://down-id.img.susercontent.com/file/id-11134103-7rasj-m61vixmfnrpyd5']::text[], 'shopee:30574179250', E'2025-02-10T00:28:35Z'),
  ('29603839095', E'f*************a', 5, E'Tekstur:ringan
Efek:cocok dikulit
Kenyamanan:nyaman

Aku cocok banget sama produknya, jadi bakalan langganan karna kebutuhan wajah. Dari yg awalnya beruntusan jadi normal alhamdulillah', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mkaywzhlvwn496', 'https://down-id.img.susercontent.com/file/id-11134103-8224z-mkaz7xqc2sci9e']::text[], 'shopee:87558119485', E'2026-02-04T12:21:50Z'),
  ('29603839095', E't********2', 5, E'Tekstur:ringan nyaman di pake
Efek:aku dalam 1 bulan udah keliatan Perubahann
Kenyamanan:aku Co cream siang malam dan pertama cobain Bgs bnget truss isinya banyak aku 1 pot habis 3bulan mknya skrng co lagi', array[]::text[], 'shopee:78635726053', E'2025-11-09T01:54:38Z'),
  ('29603839095', E'p*****6', 5, E'Efek:bagus, cocok di kulitku,
Tekstur:lembut nyaman dipakai tidak lengket

Kulit jadi halus, bersih, komedo hilang n pori² semakin mengecil flek hilang
Pengemasan rapi banget aman amanah', array[]::text[], 'shopee:17107248058', E'2024-10-12T11:39:08Z'),
  ('29603839095', E'_*****8', 5, E'Tekstur:ringan dan nyaman saat dipakai
Efek:menyediakan hidrasi yang efektif untuk kulit
Berat:sangat ringan saat dipakai', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk1-m7c5fr2r8uufcd']::text[], 'shopee:32895929429', E'2025-03-14T10:36:09Z'),
  ('29603839095', E'l*****4', 5, E'packaging aman, ada lapisan bublewrap nya jadi ngga perlu worry', array['https://down-id.img.susercontent.com/file/id-11134103-7rasi-m1rpvmch4x7iab']::text[], 'shopee:17349106364', E'2024-10-25T00:24:12Z'),
  ('29603839095', E'd*****6', 5, E'Barang sudah sampai. Sesuai pesanan. Pengiriman cukup cepat. Hatur nuhun.', array['https://down-id.img.susercontent.com/file/id-11134103-7rasb-m62clk60c68tb9']::text[], 'shopee:30589425285', E'2025-02-10T08:42:01Z'),
  ('29603839095', E'i*****2', 5, E'Tekstur:cream
Efek:belum tau
Kenyamanan:baru mau coba

Paket sudah sampai mudah mudahan cocok ,next order lagii', array['https://down-id.img.susercontent.com/file/id-11134103-7rasj-m2fap5m00hj409']::text[], 'shopee:18073081858', E'2024-11-10T12:47:29Z'),
  ('29603839095', E'a*******p', 5, E'kelembapan:kulit terasa lebih lembab
daya serap:cepat meresap pada kulit
tekstur krim:lembut dan ringan saat di pakai

Paketnya sudah sampai Pengirimannya cepat pengemasannya rapi barangnya sesuai pesanan Trimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mw5kyfg0lic0a1', 'https://down-id.img.susercontent.com/file/id-11134103-81ztn-mw5kyffxjy1824', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-mw5kyffxlcloaf']::text[], 'shopee:119754404908', E'2026-11-30T09:48:18Z'),
  ('29603839095', E'a*****g', 5, E'mencerahkan:mencerahkan wajah
kelembapan:kulit lembab
daya serap:cepat meresap

Pengiriman cepat, sudah pernah pakai, orderan yg ke 2 kali, mencerahkan kulit', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mvd05ahl02ywc5']::text[], 'shopee:117498892418', E'2026-11-10T09:13:07Z'),
  ('29603839095', E'l************i', 5, E'Kenyamanan:baru pake semoga nyaman dan cocok
Tekstur:lembut dan meresap

Semoga cocok utk mengikis flek ku', array['https://down-id.img.susercontent.com/file/id-11134103-822wk-mnms6ompzf2896']::text[], 'shopee:97337851075', E'2026-04-29T10:53:06Z'),
  ('29603839095', E'm********a', 5, E'Tekstur:sangat lembut dan nyaman
Efek:menyediakan hedrasib utk kulis
Kenyamanan:sangat nyman di kenakan', array['https://down-id.img.susercontent.com/file/id-11134103-8224t-mkkznpxc47ph46', 'https://down-id.img.susercontent.com/file/id-11134103-8224y-mkkznpxbncw705', 'https://down-id.img.susercontent.com/file/id-11134103-82250-mkkznpy2hrly92', 'https://down-id.img.susercontent.com/file/id-11134103-8224w-mkkznpxc5m9x75']::text[], 'shopee:88434560146', E'2026-02-11T12:43:39Z'),
  ('29603839095', E'd*****n', 5, E'Tekstur:ringan dan nyaman saat dipakai
Efek:menyediakan hidrasi yang epektif ubtuk kulit
Kenyamanan:ringan dan nyaman saat dipakai

Terima kasih seller..', array['https://down-id.img.susercontent.com/file/id-11134103-8224o-mijougswka2wfa']::text[], 'shopee:82538671231', E'2025-12-22T04:12:42Z'),
  ('29603839095', E'f*************3', 5, E'Tekstur:lembut cair
Kenyamanan:gak lengket

Emang cream malam nya modelnya gitu ya? . Ini model baru atau gimana.', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk7-m7kr0ba1fuu163']::text[], 'shopee:33377071336', E'2025-03-20T11:11:49Z'),
  ('29603839095', E'm*****************a', 5, E'Alhamdulillah dpat hrga promo ni..

promo akhir tahun 2025❤️
mksih seller', array[]::text[], 'shopee:83652715984', E'2025-12-31T11:53:55Z'),
  ('29603839095', E'n*******7', 4, E'Packing rapi bagus,kemasanya perpaduan warna elegan,semoga aman produknya sesuai dengan  serum yg sy pake selama ini,untuk hasil belom keliatan,karena tidak instan pasti keliatan hasilnya lama tp semga tdk lama😁,,mamank kurir terimakasih🙏', array['https://down-id.img.susercontent.com/file/id-11134103-8224y-mknnwfsz4dfk21', 'https://down-id.img.susercontent.com/file/id-11134103-8224w-mknnwft5ws9200']::text[], 'shopee:88673388313', E'2026-02-13T09:47:08Z'),
  ('29603839095', E'i**********a', 4, E'Sejauh ini make cream²an reglow sbnrnya ok. Cuma menurut ku cream pagi nya itu bikin banyak komedo. Cuma dia itu finishing nya kayak bedak Jd naik tone kulit wajah JD lebih cerah. Tp kalo udh keringetan udh meleleh kawan 😌 cream malamnya ok cuma agak lambat aja mencerahkan nya. Smoga bagus nih kali ini', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk8-m9uytfdsmcy5a7']::text[], 'shopee:42859073276', E'2025-05-17T01:43:19Z'),
  ('29603839095', E'n*******6', 5, E'Tekstur:lembut, nyaman, bagus, kayaknya ori kalau dilihat
Kenyamanan:lumayan nyaman tapi saya pakai satu bulan belum ada perubahan sama sekali', array[]::text[], 'shopee:106720152672', E'2026-08-06T11:44:42Z'),
  ('29603839095', E'p*****6', 5, E'Tekstur:bagus lembut,ringan di kulit
Cocok untuk:dipakai sehari² tidak lengket,
Efek:mencerahkan menghaluskan kulit', array[]::text[], 'shopee:16030165837', E'2024-08-01T10:41:25Z'),
  ('29603839095', E'p*****4', 5, E'Profil Kecantikan:kulit normal cenderung kering
Kemasan:tebal
Wangi:aroma wanngi

Barangnya sesuai dengan pesanan, dipakai di kulit aq,  baru pake sekali, lumayan cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mtkwmjzbgtfs2b']::text[], 'shopee:111287712658', E'2026-09-26T11:26:20Z'),
  ('29603839095', E'j**********i', 5, E'Kenyamanan:nyaman
Tekstur:lembut

Bagus alhmdulillah produk cocok untuk orang tua juga msh aman', array[]::text[], 'shopee:95203958257', E'2026-04-09T05:23:15Z'),
  ('29603839095', E'k**************9', 5, E'Tekstur:creamy g lengket d kulit
Efek:menghierasi kulit
Kenyamanan:lembut mudah meresap

Pengiriman cepat bgt,, cocok bgt d kulit muka aq.. Makasih seller', array[]::text[], 'shopee:19172578633', E'2024-11-16T13:13:38Z'),
  ('29603839095', E'r*****5', 5, E'Kenyamanan:nyaman
Tekstur:lembut

Sdh beberapa kali pakai ini cocok, terimakasih seller', array['https://down-id.img.susercontent.com/file/id-11134103-822wh-mpsv2z021iwyfb', 'https://down-id.img.susercontent.com/file/id-11134103-822wl-mpsv2z022xhe5d']::text[], 'shopee:101730747664', E'2026-06-23T03:53:31Z'),
  ('29603839095', E'y**********h', 5, E'Maaf baru kasih ulasan 🙏🙏 produk yang bagus, harganya murce pokony bagus deh', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mr319fvl13bb2b']::text[], 'shopee:105083768072', E'2026-07-25T12:16:32Z'),
  ('29603839095', E'r*****5', 5, E'Kemasan:ori
Wangi:tidak berbau
Pengalaman Penggunaan:lumayan bagus

Barang sudah sampai sesuai dengan pesanan, smoga cocok..', array['https://down-id.img.susercontent.com/file/id-11134103-822wi-mq1jfc9nva4s0a']::text[], 'shopee:102613766633', E'2026-06-29T05:47:38Z'),
  ('29603839095', E'o*****3', 5, E'Tekstur:tekstur lembut adem di kulit
Kenyamanan:menyerap di kulit tdk berminyak', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-msoxdbnkgi6ha4']::text[], 'shopee:108383891460', E'2026-09-04T01:40:35Z'),
  ('29603839095', E'e*****m', 5, E'Tekstur:lembut
Efek:halus
Kenyamanan:nyaman

Liucu kemasan nya..semoga cocok.g ada bau pula', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0p-mdujev9977v46d']::text[], 'shopee:69868660453', E'2025-08-25T15:52:23Z'),
  ('29603839095', E'a*****3', 5, E'Alhamdulillah sudah sampai, selalu langganan memang secocok itu, Terima kasih', array['https://down-id.img.susercontent.com/file/id-11134103-82250-mgc745r6q70v07', 'https://down-id.img.susercontent.com/file/id-11134103-8224r-mgc745r6rllb5c']::text[], 'shopee:77688575167', E'2025-10-27T11:31:55Z'),
  ('29603839095', E'f***********1', 5, E'Tekstur:lembut
Efek:semoga bisa menghilangkan flek melasma ku
Kenyamanan:nyaman', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mk9goujsvdvm54']::text[], 'shopee:87488010176', E'2026-02-03T11:02:28Z'),
  ('29603839095', E'i*****************6', 5, E'Testur krim pagi nya skrng lengket yaa. Trus ada tone up nya, dlu juga tone up tapi natural, kalau skng tu kalau wajah lagi berminyak jdinya luntur blentong2 😭

Skrng malah suka bgt sama krim malemnya soalnya uda ga lengket kyk dulu. Enak di pake nya juga ringan', array[]::text[], 'shopee:32264859082', E'2025-03-06T03:36:09Z'),
  ('29603839095', E'r*****u', 5, E'Tekstur:lembut nyaman digunakan
Efek:belum ada

Alhamdulillah paket diterima dengan kondisi baik, rapih dan saya baru buka pake pulang kerja dimalam hari, langsung coba aplikasi kan night cream nya. Ringan dikulit dan tidak lengket. Semoga hasilnya terlihat sebelum hari raya yah hehhe, terimakasih banyak kak', array[]::text[], 'shopee:91085647261', E'2026-03-06T16:17:15Z'),
  ('29603839095', E'l*****a', 5, E'Tekstur:lembut

Baru coba, smg cocok.. terima kasih kak😊', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-ms2qwjm7sjd474']::text[], 'shopee:107219593636', E'2026-08-19T12:42:40Z'),
  ('29603839095', E'a**************a', 5, E'Pengalaman Penggunaan:tidak terlalu cair dan tidak lengket', array[]::text[], 'shopee:114189396867', E'2026-10-16T11:31:59Z'),
  ('29603839095', E'c*********y', 4, E'Tekstur:cairan
Efek:mencerahkan
Kenyamanan:ringan dan nyaman

Terima kasih seller, barang diterima dengan kondisi baik dan sesuai pesanan, packing barang aman. Sudah lama pakai reglow...cocok.', array['https://down-id.img.susercontent.com/file/id-11134103-8224q-mhnv5d16rguc13', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mhnv5d16sves0f']::text[], 'shopee:80186294433', E'2025-11-30T02:38:24Z'),
  ('29603839095', E'k*****f', 5, E'Tekstur:cream, bagus kaya tekstur krim kelly gitu atau salep resep dokter
Efek:untuk skin barier
Kenyamanan:suka bgt krn finish nya bikin glowing ga white cast dan lumayan cpt nyerap nya', array[]::text[], 'shopee:27751500780', E'2025-01-11T17:41:23Z'),
  ('29603839095', E'n********5', 5, E'Tekstur:lembut
Efek:melembabkan
Kenyamanan:nyaman dipakai

Terimakasih, paketan sudah sampai', array['https://down-id.img.susercontent.com/file/id-11134103-7rase-m2rvweqhozptd7', 'https://down-id.img.susercontent.com/file/id-11134103-7rasa-m2rvweqhozpg40']::text[], 'shopee:19341449552', E'2024-11-19T08:27:54Z'),
  ('29603839095', E'm*****5', 5, E'Baru kali ini mau memulai skin care ini.
Wahhh,,, baru kali ini nerima paket skin care dg packing yg gk aman padaha official strore, kardusnya besar, bublenya ngasal dan solasinya dh lepas dr kardusnya,  otomatis terbuka lah, barangnya keluar dh dr kardus begitu nerima dr s abang paketnya, klu cocok skincare ini kayaknya hrs pindah toko nihhh beli nya.', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0n-mbdujggmo67s5d']::text[], 'shopee:53314320200', E'2025-06-24T12:40:58Z'),
  ('29603839095', E'm*****d', 5, E'Udh langganan dan udh hampir 2 tahun pakai semua produk reglow semoga makin amanah, dan menjaga kwalitas semua produk.', array['https://down-id.img.susercontent.com/file/id-11134103-8224o-micaqjnf79qb03']::text[], 'shopee:81972001539', E'2025-12-16T23:52:24Z'),
  ('29603839095', E'p*****6', 5, E'Tekstur:lembut
Cocok untuk:mencerahkan kulit, menghaluskan kulit, mengecilkan pori² dan menghilangkan flek & bekas jerawat

Sesuai pesanan, pengemasan rapi,pakai dus n bublle, pengiriman cepat, seneng ma produk reglow', array[]::text[], 'shopee:16473864308', E'2024-09-06T19:58:37Z'),
  ('29603839095', E'r*******n', 5, E'Tekstur:lembut , ringan dan mudah meresap

Pertama kali beli, semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mpgbconnk36678']::text[], 'shopee:100542269533', E'2026-06-14T08:49:57Z'),
  ('29603839095', E's*****a', 5, E'Packing rapi dan mudah2an cocok', array['https://down-id.img.susercontent.com/file/id-11134103-822wj-mmym4b3lse8536', 'https://down-id.img.susercontent.com/file/id-11134103-822wg-mmym4b25ciyq5d']::text[], 'shopee:95510301984', E'2026-04-12T12:29:18Z'),
  ('29603839095', E's**********a', 5, E'Kenyamanan:sangat nyaman
Tekstur:lembut, wangi mudah menyerap', array['https://down-id.img.susercontent.com/file/id-11134103-822wm-moxvf08ssv0i9b']::text[], 'shopee:99229100770', E'2026-06-01T10:42:50Z'),
  ('29603839095', E'h*****a', 5, E'Ini udah pod kedua. Cream yg hijau best sih, bikin look kita seger terus.. yg malem nya juga melembabkan banget, pas bangun pagi jadi enak aja kulitnya lembut dan kenyal', array[]::text[], 'shopee:43356674889', E'2025-05-21T03:42:50Z'),
  ('29603839095', E'i**********1', 5, E'Tekstur:lembut, ringan dan mudah menyerap di kulit
Kenyamanan:sangat nyaman dan lembut setelah memakai cream ini

Alhamdulillah barang sudah diterima dengan baik dan recommended banget belanja disini... Terimakasih', array[]::text[], 'shopee:109262726963', E'2026-09-10T22:33:33Z'),
  ('29603839095', E'n*****a', 5, E'Semoga cocok pake reglow baru pertama coba soalnya packaging nya bagus', array[]::text[], 'shopee:87679819539', E'2026-02-06T00:43:15Z'),
  ('29603839095', E'n********a', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-822wp-mmohc5riqtxk71']::text[], 'shopee:94746765784', E'2026-04-05T10:06:54Z'),
  ('29603839095', E'o********k', 5, E'Tekstur:lembut
Kenyamanan:nyaman

Baru mau coba pakai', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk7-m80jo9jvgl8ube']::text[], 'shopee:35111194979', E'2025-03-31T12:56:19Z'),
  ('29603839095', E'a*****i', 5, E'mencerahkan:terlihat lebih cerah dan merata
kelembapan:membuat kulit lembab
daya serap:menyerap ke kulit dan tidak berminyak

Harga murah meriah, dan lumayan melembabkan kulit. Thanks', array[]::text[], 'shopee:118318027154', E'2026-11-16T23:00:29Z'),
  ('29603839095', E'n*********o', 4, E'Kemasan:utuh rapat insyaalloh Asli
Wangi:wangj

Dulu pernah beli lebih murah kemasanplastik  tengah sudah berlubang', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mmrlqdgqpg5k7a', 'https://down-id.img.susercontent.com/file/id-11134103-822wu-mmrlqdgqquq0be']::text[], 'shopee:95003705037', E'2026-04-07T14:40:24Z'),
  ('29603839095', E'a************3', 5, E'Kenyamanan:pesanan sdh sampai untuk, sudah mulai cocok dengan pemakaian', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mr1maik5btold0', 'https://down-id.img.susercontent.com/file/id-11134103-81ztj-mr1maik0uaddb0']::text[], 'shopee:105067327021', E'2026-07-24T12:24:19Z'),
  ('29603839095', E's***i', 5, E'di kasi ikat rambut 🤩produk aman', array['https://down-id.img.susercontent.com/file/id-11134103-7rasj-m5oazpfbo5ozfb']::text[], 'shopee:29762714695', E'2025-01-31T12:17:09Z'),
  ('29603839095', E't**********i', 5, E'Paket datang aman,baru pertama kali pakai smoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7rasc-m4h3sa494hib31']::text[], 'shopee:25504653169', E'2025-01-01T05:55:19Z'),
  ('29603839095', E'r********e', 5, E'Kenyamanan:semoga enak di kulit
Tekstur:lembut

Alhamdulillah sdh sampai di rumah saya murah dan bagus', array[]::text[], 'shopee:98249161141', E'2026-05-15T09:50:59Z'),
  ('29603839095', E'e********n', 5, E'Tekstur:cream
Efek:masih dicoba

Sejauh ini 2-3x pemakaian nyaman banget', array[]::text[], 'shopee:93133012027', E'2026-03-24T05:31:48Z'),
  ('29603839095', E'i************8', 5, E'Pertama kali sampai langsung dipakai... Baunya harum sekali semoga cocok di muka sy', array[]::text[], 'shopee:70987475891', E'2025-08-31T07:55:28Z'),
  ('29603839095', E'a**************n', 5, E'Tekstur:lembut
Efek:cepat meresap. dan cocok mukaku yang sensitif', array[]::text[], 'shopee:84311898611', E'2026-01-06T10:44:04Z'),
  ('29603839095', E'z********c', 5, E'Tekstur:Lembut dn Tdk lengket
Efek:Alhamdulillah flek dh nyamar walaupun dikit
Berat:Ringan

Ini pesenan yg kesekian kalix, mg flek qu kehempas smua, tpi Alhamdulillah step by step dh sdikit memudar flek bandelx.
Klo MW ORI pesen disini, packingx rapi banget tiap produk dikasih bubble jdi g bakalan rusak
Alhamdulillah dikasih free tasbih cntik n pouch lucu
Thanks yh🙏,  brkah n sukses trus yh tkox 🤲', array[]::text[], 'shopee:32490371005', E'2025-03-08T21:02:08Z'),
  ('29603839095', E'a*****3', 5, E'Selalu langganan produk reglow udah cocok dengan kulitku, ga bikin ketergantungan', array[]::text[], 'shopee:105032379351', E'2026-07-22T14:46:45Z'),
  ('29603839095', E'e**************9', 5, E'Kenyamanan:cream lembut CPT meresap , tidak lengket . semoga cocok', array[]::text[], 'shopee:96745728947', E'2026-04-23T03:55:40Z'),
  ('29603839095', E'e**********o', 5, E'Tekstur:lembut tidak lengket
Efek:tidak ada efek samping
Kenyamanan:lembut dan cepat meresap diKulit', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk8-m6xb38qy2f56a9']::text[], 'shopee:32061821504', E'2025-03-04T01:02:12Z'),
  ('29603839095', E'l**********n', 4, E'Kenyamanan:saya merasa nyaman memakai krim ini
Tekstur:tekstur nya lembut dan mudah meresap kekulit', array['https://down-id.img.susercontent.com/file/id-11134103-81ztc-mqtpyydplixa3c']::text[], 'shopee:104967119776', E'2026-07-18T23:35:32Z'),
  ('29603839095', E'f********8', 5, E'Kenyamanan:mudah di aplikasikan
Tekstur:mudah meresap kulitm tidak lengket', array[]::text[], 'shopee:100136378279', E'2026-06-09T12:08:32Z'),
  ('29603839095', E'h************w', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk0-m8x3jl04afpt75']::text[], 'shopee:38657316358', E'2025-04-23T08:10:00Z'),
  ('29603839095', E'n**********h', 5, E'Tekstur:semoga lbih bagus dengan kmasan baru', array[]::text[], 'shopee:31590208667', E'2025-02-26T04:07:08Z'),
  ('29603839095', E'g*****9', 5, E'Tekstur:lembut
Efek:cocok
Kenyamanan:nyaman

Recommended', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk9-m6cplfqjmtg88b']::text[], 'shopee:31172410004', E'2025-02-17T14:42:33Z'),
  ('29603839095', E'3********x', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-7rasd-m56n6nh8lbkj7d', 'https://down-id.img.susercontent.com/file/id-11134103-7rash-m56n6nh8mq4zf8']::text[], 'shopee:28928581149', E'2025-01-19T03:18:26Z'),
  ('29603839095', E'r*****_', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-822wo-mnuaf48bgsn8c5', 'https://down-id.img.susercontent.com/file/id-11134103-822wl-mnuaf48n3dvs2b']::text[], 'shopee:97555518569', E'2026-05-04T17:06:08Z'),
  ('29603839095', E'r*****_', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-mt5f9x3t6eiy36', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mt5f9x3yu2v95b']::text[], 'shopee:109920689164', E'2026-09-15T15:03:40Z'),
  ('29603839095', E'r*****_', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-muef4jrfe5tude', 'https://down-id.img.susercontent.com/file/id-11134103-81zth-muef4jrffkeaf7']::text[], 'shopee:114326535391', E'2026-10-17T03:40:10Z'),
  ('29603839095', E'n**********i', 5, E'Kenyamanan:nyaman
Tekstur:lembut', array[]::text[], 'shopee:100570879237', E'2026-06-15T12:31:20Z'),
  ('29603839095', E'h********a', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkc-m9isecz0k4nmae', 'https://down-id.img.susercontent.com/file/id-11134103-7rbke-m9isecz0lj82a2']::text[], 'shopee:41381980938', E'2025-05-08T12:57:58Z'),
  ('29603839095', E'm*******9', 5, E'', array[]::text[], 'shopee:99203587078', E'2026-05-31T06:05:19Z'),
  ('29603839095', E'r**************7', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mj2fh0uj3mkn7b', 'https://down-id.img.susercontent.com/file/id-11134103-8224x-mj2fh0ugdatgd2']::text[], 'shopee:84095674860', E'2026-01-04T07:15:43Z'),
  ('29603839095', E'k*********6', 5, E'', array[]::text[], 'shopee:95768931183', E'2026-04-17T08:29:58Z'),
  ('29603839095', E'7********v', 5, E'Kenyamanan:rasanya enteng diwajah.mudah meresap.tidak panas.ringan...enak Banget pokoknya
Tekstur:teksturny lembut.ringan.dan mudah meresap saat dipakai', array['https://down-id.img.susercontent.com/file/id-11134103-822wo-mow6qec5t91p7b']::text[], 'shopee:99203841322', E'2026-05-31T06:24:18Z'),
  ('29603839095', E'p********5', 5, E'', array[]::text[], 'shopee:119756760492', E'2026-11-30T10:23:01Z'),
  ('22612712466', E'5********t', 5, E'Pelembapan:Kulit saya jadi lebih lembab n moist setelah pakai  ini
Kenyamanan:produknya sangat ringan dan tidak berat di kulit

Beli yang kedua kali
Sangat bagus
Next beli lagi kalau sudah habis', array['https://down-id.img.susercontent.com/file/id-11134103-822wh-mo9awp4u5o905e']::text[], 'shopee:98233691274', E'2026-05-15T05:49:37Z'),
  ('22612712466', E'k******6', 5, E'Efek:melembabkan
Kenyamanan:nyaman
Keaslian:asli

Udah setahun make produk ini dari kemasan lama sampe
baru. Secocok itu pake reglow bikin mukaku yg kusem flek
cenderung kering jd lembab dan Ibh moist. Kadang males
bgt pake krim mlm yg penting bersihin muka pake ini pagi tu
muka ttp lembab moist gt lho', array['https://down-id.img.susercontent.com/file/id-11134103-82252-mjjyq2ersow6b7', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mjjyq2eru3gmda']::text[], 'shopee:85547583703', E'2026-01-16T14:11:05Z'),
  ('22612712466', E'k******6', 5, E'Efek:bagus
Kenyamanan:nyaman
Keaslian:asli

Udah setahun make produk ini dari kemasan lama sampe
baru. Secocok itu pake reglow bikin mukaku yg kusem flek
cenderung kering jd lembab dan Ibh moist. Kadang males
bgt pake krim mlm yg penting bersihin muka pake ini pagi tu
muka ttp lembab moist gt lho', array['https://down-id.img.susercontent.com/file/id-11134103-8224w-mjjxarjsxr7kb8', 'https://down-id.img.susercontent.com/file/id-11134103-8224s-mjjxarjsz5s08b']::text[], 'shopee:85547144486', E'2026-01-16T13:42:23Z'),
  ('22612712466', E'p*****e', 5, E'Kenyamanan:sangat nyaman
Efek:bikin muka moist
Kualitas:asli

Udah setahun make produk ini dari kemasan lama sampe baru. Secocok itu pake reglow bikin mukaku yg kusem flek cenderung kering jd lembab dan lbh moist. Kadang males bgt pake krim mlm yg penting bersihin muka pake ini pagi tu muka ttp lembab moist gt lho', array[]::text[], 'shopee:75389443297', E'2025-10-02T09:46:50Z'),
  ('22612712466', E's*****8', 5, E'Kenyamanan:nyaman
Efek Pembersihan:bersi
Efek:bagus

bagus banget karena 2in1 jadi ga perlu repot2 beli micelar juga hehe', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk6-maqqt1gaa3acbf', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk2-maqqt436f8ih40']::text[], 'shopee:47404205037', E'2025-06-08T08:03:25Z'),
  ('22612712466', E'p*****e', 5, E'Kenyamanan:nyaman di kulit
Efek Pembersihan:lebih bersih
Efek:bersih kenyal

Udah ke-6 kalinya purchase dan emang secocok ini dimukaku yg cenderung kering dan sensitif
After pemakaian di kulit tu jd lbh lembab kenyal bgt', array[]::text[], 'shopee:60916509222', E'2025-07-17T10:15:21Z'),
  ('22612712466', E'r*******3', 5, E'Barang sudah sampai, sesuai pesanan, pengiriman cepat, paking aman,pakai reglow cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-muoy5xhes2yr31']::text[], 'shopee:115262903481', E'2026-10-24T12:44:28Z'),
  ('22612712466', E'k*************9', 5, E'Pelembapan:kulit menjadi lebih lembab
Kenyamanan:nyaman di pakai

Alhamdulillah barang sudah sampai dengan selamat dan baik,, semoga cepet terlihat hasilnya,,', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mqdc3mddhdky8c']::text[], 'shopee:103902609012', E'2026-07-07T12:05:44Z'),
  ('22612712466', E'a*****i', 5, E'Profil Kecantikan:warna kulit,jenis kulit
Manfaat:mencerahkan wajah
Wangi:manis

Alhamdulillah pesanan yg kedua kalinya secandu ini dengan produk Reglow kulit wajah aku yg kusam yg susah cerah kek kulit badak dengan Reglow bisa teratasi wajah cerah alami suka suka pertahankan kualitasnya ya ..review JUJUR', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-muunrinusttt4d']::text[], 'shopee:115768753623', E'2026-10-28T12:52:17Z'),
  ('22612712466', E'a************y', 5, E'Efek:cair lembut
Kenyamanan:nyaman
Kualitas:bagus

2 tahun pakai skincare ini. Alhamdulillah cocok. Thanks seller', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mhy58ialh81wf4', 'https://down-id.img.susercontent.com/file/id-11134103-8224x-mhy58iaqv2f7d6', 'https://down-id.img.susercontent.com/file/id-11134103-8224u-mhy58iaqxvk352']::text[], 'shopee:80914416136', E'2025-12-07T01:55:31Z'),
  ('22612712466', E'a****m', 5, E'Packing nya aman.. Satu2 di bubble warp.. Cepat juga.. Akhirnya lengkap semua rangkaian reglow ku..semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk9-m915ag8kqghn48']::text[], 'shopee:39376919865', E'2025-04-26T04:16:18Z'),
  ('22612712466', E'r*******3', 5, E'Barang sudah sampai, sesuai pesanan, pengiriman cepat, paking aman,exp msh lama', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mtphg1v122vbd4']::text[], 'shopee:111763322974', E'2026-09-29T16:23:54Z'),
  ('22612712466', E'n*****a', 5, E'Kenyamanan:nyaman
Efek Pembersihan:bersih
Efek:membersihkan

Alhamdulillah paketnya udah datang bagus banget sesuai pesanan semoga selalu amanah dan bisa berlangganan terus menerus👍👍👍', array['https://down-id.img.susercontent.com/file/id-11134103-7rasf-m5y8q0m5a98ga8', 'https://down-id.img.susercontent.com/file/id-11134103-7ras8-m5y8q0m5bnsw2b']::text[], 'shopee:30359653714', E'2025-02-07T11:27:43Z'),
  ('22612712466', E's*****2', 5, E'Kenyamanan:sangat nyaman saat di kenakan
Efek Pembersihan:lebih bersih

Pengiriman sangat cepat, packing aman terimakasih seller🙏', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0k-mcjw7ad5lc1o75']::text[], 'shopee:62807025018', E'2025-07-23T23:32:13Z'),
  ('22612712466', E's**********9', 5, E'Toner andalan bwt wjah.q .
Gg bkin lengket dan kulu2', array['https://down-id.img.susercontent.com/file/id-11134103-81ztm-mu0g9vqxlogaa1']::text[], 'shopee:112916723714', E'2026-10-07T08:48:18Z'),
  ('22612712466', E'i*****n', 5, E'Pelembapan:lembab
Kenyamanan:nyaman

Digunakan untuk membersihkan wajah semua kotoran dan sisa make up terangkat wajah menjadi lebih bersih dan cerah, pengiriman cepat , pengemasan aman dan rapi', array['https://down-id.img.susercontent.com/file/id-11134103-822wm-mp8vxuhnu9sdc7']::text[], 'shopee:100130735230', E'2026-06-09T11:20:49Z'),
  ('22612712466', E'd*********a', 5, E'Kenyamanan:sangat nyaman
Efek Pembersihan:bersih
Efek:adem di wajah

Udah 2x blnja dsni,,, bagusss', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk6-m7xu64pz1q8hb8']::text[], 'shopee:34907282230', E'2025-03-29T15:17:53Z'),
  ('22612712466', E's*****i', 5, E'Alhamdulillah paket sudah sampe, untuk kali ini agak kecewa krn lama pengiriman, kendala mungkin di expedisi nya yg lambat dlm penjemputan, dan pacaging (dus) sdh agak rusak, untuk produck yg dikirim lengkap sesuai dg orderan, makasih kk dan abang kurir, tetap ⭐5 kok....', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0p-mbgjn1ozcexcd1', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0s-mbgjn1ozdthse8', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0o-mbgjn1ozf828df']::text[], 'shopee:54200754752', E'2025-06-26T09:56:04Z'),
  ('22612712466', E'f********a', 5, E'Pengalaman Penggunaan:sebulan
Kemasan:bagus
Profil Kecantikan:semua jenis kulit

Alhamdulillah sampai makasi kak', array['https://down-id.img.susercontent.com/file/id-11134103-8224x-mkeuy6d0f5z9fb']::text[], 'shopee:87911586296', E'2026-02-07T05:38:18Z'),
  ('22612712466', E'd************i', 5, E'kebersihan wajah:wajah bersih
fungsi 2-in-1 (toner dan micellar water):sangat bermanfaat
kesegaran dan rasa adem:segar dan fresh', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mtuq5sews0758f', 'https://down-id.img.susercontent.com/file/id-11134103-81zto-mtuq5seg9tz6e1']::text[], 'shopee:112314369683', E'2026-10-03T08:31:38Z'),
  ('22612712466', E'a*********8', 5, E'Pelembapan:melembabkan dan membersihkan kulit
Kenyamanan:tidak bikin perih atau rasa terbakar

Menyegarkan , melembabkan serta membersihkan kulit', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-msqevvzhjzly05']::text[], 'shopee:108532683283', E'2026-09-05T02:41:01Z'),
  ('22612712466', E'm************5', 5, E'Kenyamanan:ringan dan nyaman saat digunakan
Efek Pembersihan:lebih bersih

Semoga cocok terus sama reglow, makin suka sama skincare ini 😍', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0n-mcgmvacwup0860', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0k-mcgmvacwuou493', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0q-mcgmvacmv3ufb0']::text[], 'shopee:62344627884', E'2025-07-21T16:45:14Z'),
  ('22612712466', E'm*****i', 5, E'kesegaran dan rasa adem:terasa segar dan adem untuk kulit wajah
pelembapan:kulit terasa lembab dan nyaman
fungsi 2-in-1 (toner dan micellar water):suka karena bisa dipake toner sekaligus micellar water , jadi lebih praktis', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mu8121h1tfcz35']::text[], 'shopee:113645837683', E'2026-10-12T16:14:44Z'),
  ('22612712466', E's*************2', 5, E'Efek:memberikan hasil yang bagus
Kenyamanan:sangat nyaman saat di kenakan
Kualitas:bagus

Pengiriman sangat cepat, packing aman, terimakasih seller 🙏', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mg5vec9gs0ztea']::text[], 'shopee:77299959873', E'2025-10-23T01:08:30Z'),
  ('22612712466', E't*****a', 5, E'Kenyamanan:ringan dan nyaman dipakai
Keaslian:original
Kualitas:sangat baik

Ini the best banget bisa jadi toner dan micellar jadi semakin irit biaya skincare, bagus bgt ini mantul', array['https://down-id.img.susercontent.com/file/id-11134103-7r98t-ly2a0x5bp1fu52']::text[], 'shopee:15937096180', E'2024-07-23T12:35:42Z'),
  ('22612712466', E'4********_', 5, E'Kenyamanan:ringan dan nyaman saat dipakai
Efek Pembersihan:lebih bersih

bagus untuk exfol, dan alhamdulillah cocok di kulit wajah ku', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0n-mcdkrqp91crdbd', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0u-mcdkrqp92rbtda', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0i-mcdkrqp945w9e2']::text[], 'shopee:61736007132', E'2025-07-19T13:40:43Z'),
  ('22612712466', E'c*****1', 5, E'Bagus suka segar di pake cocok dengan produk ini wajah saya jadi tidak berjerawat', array['https://down-id.img.susercontent.com/file/id-11134103-7r98w-lyajtxzelq72b6']::text[], 'shopee:15995366157', E'2024-07-29T07:38:59Z'),
  ('22612712466', E's*****2', 5, E'Efek:melembutkan
Kenyamanan:ringan dan nyaman saat di pakai
Efek Pembersihan:lebih bersih

Pengiriman sangat cepat, packing aman, Terimakasih seller🙏', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0k-mds4agvntt4k9b']::text[], 'shopee:69621878048', E'2025-08-23T23:11:46Z'),
  ('22612712466', E'y************4', 5, E'Pelembapan:kualitasnya okey
Kenyamanan:produknya bagus

Recomended bnget beli di toko ini produknya selalu bagus, sudah sering beli dan pengirimannya cepet bnget', array['https://down-id.img.susercontent.com/file/id-11134103-822wl-mos8mwmz668bea']::text[], 'shopee:99164278275', E'2026-05-28T11:59:37Z'),
  ('22612712466', E'r*******3', 5, E'Barang sudah sampai, sesuai pesanan, pengiriman cepat, paking aman,cocok pakai toner reglow', array['https://down-id.img.susercontent.com/file/id-11134103-822ws-mno0rqpvcuf6cc']::text[], 'shopee:97394195213', E'2026-04-30T07:43:32Z'),
  ('22612712466', E's*****i', 5, E'Alhamdulillah paket nya sdh sampe, trimakasih kk dan abang kurir', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-mv5xocchnqq0e5', 'https://down-id.img.susercontent.com/file/id-11134103-81ztd-mv5xoccwhiit73', 'https://down-id.img.susercontent.com/file/id-11134103-81ztf-mv5xoccwix39aa']::text[], 'shopee:116818253095', E'2026-11-05T10:21:31Z'),
  ('22612712466', E'e********i', 5, E'Pelembapan:lembab
Kenyamanan:nyaman dipakai

Nyaman dipakai , recommended banget, sukses terus ya', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mrwlb8j4z8y0c8']::text[], 'shopee:107137416061', E'2026-08-15T05:19:37Z'),
  ('22612712466', E'y*****e', 5, E'Dulu pernah beli pas kemasan lama, lumayan cocok. Sekarang baru beli lagi, semoga makin cocok.', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mhjwyal4tero5d']::text[], 'shopee:79856180835', E'2025-11-27T02:37:49Z'),
  ('22612712466', E's*****7', 5, E'Pelembapan:baik
Kenyamanan:baik

Alhamdulillah pengiriman cepat packing rapih kurir ramah', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mrbb5g0l3klic8']::text[], 'shopee:105824496720', E'2026-07-31T07:22:04Z'),
  ('22612712466', E'd*****i', 5, E'Kenyamanan:sangat nyaman lembut dikulit

Seneng banget belanja ditoko ini, banyak diskon² dari toko jadinya dapet harga murce... makasih seller....', array[]::text[], 'shopee:93305023220', E'2026-03-25T04:58:13Z'),
  ('22612712466', E'e********i', 5, E'Efek:melembabkan kulit
Kenyamanan:sangat nyaman dipakai
Kualitas:terjamin

Alhamdulillah pesenan nya sudah sampai, cocok banget dipakai nya di kulit aku, sukses terus ya', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mgjd0741em1629']::text[], 'shopee:78050541639', E'2025-11-01T11:56:57Z'),
  ('22612712466', E's*****i', 5, E'Alhamdulillah paket nya sdh sampe, trimakasi kk dan abang kurir', array['https://down-id.img.susercontent.com/file/id-11134103-822wq-mptbq9zw0jrj0b', 'https://down-id.img.susercontent.com/file/id-11134103-822wm-mptbq9zw1ybz73']::text[], 'shopee:101786557920', E'2026-06-23T11:42:34Z'),
  ('22612712466', E's*****i', 5, E'Alhamdulillah paket nya sdh sampe, makasih kk dan abang kurir', array['https://down-id.img.susercontent.com/file/id-11134103-8224y-mglenz4kp7uy5c', 'https://down-id.img.susercontent.com/file/id-11134103-82251-mglenz4kqmfe11']::text[], 'shopee:78152989412', E'2025-11-02T22:22:12Z'),
  ('22612712466', E's**********9', 5, E'Toner yg gg bkin wjah lengket bkin kulit seger dn gg perih', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mrp2tjvywr9ga4']::text[], 'shopee:107019543448', E'2026-08-09T22:57:19Z'),
  ('22612712466', E'x*****q', 5, E'Kemasan:bagus
Manfaat:bikin kulit wajah jadi lembut dan bersih', array['https://down-id.img.susercontent.com/file/id-11134103-8224o-mkmca4gd15og27', 'https://down-id.img.susercontent.com/file/id-11134103-8224s-mkmca4gpshdx8c']::text[], 'shopee:88480866667', E'2026-02-12T11:29:55Z'),
  ('22612712466', E's*****2', 5, E'Kenyamanan:ringan dan nyaman saat di pakai
Efek Pembersihan:lebih bersih

Pengiriman sangat cepat, packing aman, terimakasih seller🙏', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk2-m9ihcr0fb2maba']::text[], 'shopee:41378850861', E'2025-05-08T09:39:27Z'),
  ('22612712466', E'r*****r', 3, E'Kenyamanan:ringan dan nyaman dipakai
Kesegaran:terasa segar
Kualitas:baik

barusan di coba sebagai micellar water dan lanjut mencuci wajah, berasa lebih bersih hasilnya dan semoga cocok dipakai sebagai toner nantinya', array['https://down-id.img.susercontent.com/file/id-11134103-7rash-m0wytd6im64w21']::text[], 'shopee:16921726146', E'2024-10-03T11:12:43Z'),
  ('22612712466', E's*****a', 5, E'Efek:baru mau coba
Kenyamanan:sebelum nya susah pernah pakai reglow yg edisi lama.yg baru blm pernah coba
Kualitas:kualitas baik', array['https://down-id.img.susercontent.com/file/id-11134103-81ztc-mfgngopeou1b55', 'https://down-id.img.susercontent.com/file/id-11134103-81zth-mfgngopeq8lr8b']::text[], 'shopee:75452741780', E'2025-10-05T12:35:13Z'),
  ('22612712466', E'a*****h', 5, E'Alhamdulillah barang sudah datang dan sesuai pesanan Terima kasih', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0j-mdtxp4w2catnfe']::text[], 'shopee:69866501419', E'2025-08-25T12:26:24Z'),
  ('22612712466', E'n*****8', 5, E'Alhamdulillah sudah saya terima, sellernya amanah produknya juga cocok dimuka saya', array[]::text[], 'shopee:74377996396', E'2025-09-20T16:10:21Z'),
  ('22612712466', E's*****9', 5, E'Belum dicoba baru datang paketnya, semoga cocok pakai ini karena udah gonta ganti skincare kulit masih saja terasa kering dan panas', array['https://down-id.img.susercontent.com/file/id-11134103-82251-ml60z5p6qxvs18', 'https://down-id.img.susercontent.com/file/id-11134103-8224u-ml60z5p3jrbh9a']::text[], 'shopee:90050912136', E'2026-02-26T06:33:08Z'),
  ('22612712466', E'j*****n', 4, E'Alhamdulillah paket sampai dengan cepat dan selamat, packing rapi dan aman cz ada bubble wrap nya, udah nyaman pokoknya pake produk ini, terima kasih 🙏', array['https://down-id.img.susercontent.com/file/id-11134103-822wn-mp940ohad3b676', 'https://down-id.img.susercontent.com/file/id-11134103-822ws-mp940oh94557bb']::text[], 'shopee:100102165072', E'2026-06-09T07:54:01Z'),
  ('22612712466', E'm*****4', 5, E'Kenyamanan:nyaman
Efek Pembersihan:bersih
Efek:membersihkan

Alhamdulillah paketnya sudah datang bagus banget sesuai pesanan semoga selalu amanah dan bisa berlangganan terus menerus 👍👍👍', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk4-m8rkbjsp3fgbe1']::text[], 'shopee:38238096755', E'2025-04-19T11:23:47Z'),
  ('22612712466', E'a*****t', 5, E'Pelembapan:Saya merasa kulit saya lebih lembab
Kenyamanan:nyaman dan membantu meredakan kemerahan

Sudah pakai produknya sekitar 2 tahunan karena memang sudah cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-ms13knomzlza5e']::text[], 'shopee:107195298766', E'2026-08-18T09:03:24Z'),
  ('22612712466', E'd*******4', 5, E'Pesanan sampai
Packing rapi dan aman
Udah cocok pake reglow', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-metnj4gp2w3p8a']::text[], 'shopee:74233593357', E'2025-09-19T06:21:03Z'),
  ('22612712466', E'k*****r', 5, E'Cocok banget sama Reglow, udah pembelian kesekian disini dan original selalu produknya, Co pas promo jadi dapet harga super miring bngt', array['https://down-id.img.susercontent.com/file/id-11134103-7r98y-lxy2ciap11yi03']::text[], 'shopee:15908222616', E'2024-07-20T13:39:36Z'),
  ('22612712466', E'g*****i', 5, E'Kenyamanan:nyaman
Kesegaran:segar
Kualitas:baik juga

Produk ini cocok untuk kulit saya, pengiriman sesuai jadwal, pelayanannya dr adminnya baik juga', array['https://down-id.img.susercontent.com/file/id-11134103-7rash-m2qd6yhzojsvcc']::text[], 'shopee:19191920977', E'2024-11-18T06:54:29Z'),
  ('22612712466', E'e*****r', 5, E'kebersihan wajah:setelah di pakai di muka ku terasa adem lembab seger bener
kesegaran dan rasa adem:terasa kental halus mulus

Iya Alhamdulillah MasyaAllah tabarakallah Murah tapi seperti abis perawatan di klinik', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mw8n8xbk622xca']::text[], 'shopee:120066813585', E'2026-12-02T13:17:09Z'),
  ('22612712466', E'4********8', 5, E'fungsi 2-in-1 (toner dan micellar water):Bisa dipakai sebagai toner dn bisa membersihkan wajah, juga sangat cocok pemakaian sehari hari, apa aku SDH lama berlangganan dgn produk ini👍
pelembapan:Kulit terasa lebih lembab dn segar setelah pemakaian
kebersihan wajah:Setelah dipakai wajah terasa lebih bersih dan bercahaya dr riasan', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mvpsjm73vlz780']::text[], 'shopee:118547630779', E'2026-11-19T08:23:49Z'),
  ('22612712466', E'a*************l', 5, E'fungsi 2-in-1 (toner dan micellar water):baik
pelembapan:kulit terasa halus
kebersihan wajah:mengangkat kotoran dgn bersih', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mv7g3d8dxwjld3']::text[], 'shopee:116981122137', E'2026-11-06T11:48:08Z'),
  ('22612712466', E'd*******4', 5, E'Pesanan sampai 
Packing rapi dan aman 
Udah cocok pake produk reglow', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mj2s9ihsqv4692']::text[], 'shopee:84109919545', E'2026-01-04T13:15:45Z'),
  ('22612712466', E'0********8', 5, E'Efek:baek d kilit
Kenyamanan:nyaman n tenang d kulit
Kualitas:bagus

Rekomended banget utk toner ini... Alhamdulillah dpt hrg 50 an d live..... Trimksh', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mi5qxx0qvf2f51']::text[], 'shopee:81429516935', E'2025-12-12T10:05:42Z'),
  ('22612712466', E'e********9', 5, E'Kenyamanan:lbh bagus
Efek Pembersihan:bagus
Efek:blm tau

Kemasan lebih bagus isi lbh banyak mamtaf', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk0-m6riy57mryi471']::text[], 'shopee:31760031715', E'2025-02-27T23:48:26Z'),
  ('22612712466', E's****************r', 5, E'Sampai sesuai pesanan. Packing aman.rapi dg buble warp jga. Sangat bermanfaat dikulitku.', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mkihyfgeztvsb6']::text[], 'shopee:88195111852', E'2026-02-09T18:52:59Z'),
  ('22612712466', E'e*****i', 5, E'Efek:melembabkan dan melembutkan
Kenyamanan:lembut dipakai
Kualitas:2in1 lebih hemat toner dan micellar water jadi satu', array['https://down-id.img.susercontent.com/file/id-11134103-82251-mj58s7ztnsaq1b']::text[], 'shopee:84300952300', E'2026-01-06T06:34:56Z'),
  ('22612712466', E'5********t', 5, E'Pelembapan:Kulit terasa lebih lembab
Kenyamanan:Sangat nyaman

Membersihkan dan melembutkan', array['https://down-id.img.susercontent.com/file/id-11134103-822wu-mms2xd9j5xj558', 'https://down-id.img.susercontent.com/file/id-11134103-822wt-mms2xd9lxnuuf9']::text[], 'shopee:95052686085', E'2026-04-07T22:40:09Z'),
  ('22612712466', E's********s', 5, E'Makasih ya pesanan aq sudah mendarat dengan baik dan selamat, barang bagus,  recomded', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk5-m6ib4pjbwujx7c']::text[], 'shopee:31374090544', E'2025-02-21T12:50:44Z'),
  ('22612712466', E'a*****9', 5, E'Kenyamanan:nyman di pakakai aromanya menenangkan.
Kesegaran:terasa lebih segar di kulit muka.
Kualitas:blum tau.

bru pertama cba semoga cocok.', array['https://down-id.img.susercontent.com/file/id-11134103-7rasi-m280f4706csu49']::text[], 'shopee:17874035928', E'2024-11-05T10:24:23Z'),
  ('22612712466', E'w********n', 5, E'Kenyamanan:enak di pakai
Efek Pembersihan:lebih bersih

Suka banget dengan produk reglow,respon penjual juga sangat baik saat di chat,puas bgt pesan di sini', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk4-m9onm6mij9r19d']::text[], 'shopee:41936830869', E'2025-05-12T15:34:50Z'),
  ('22612712466', E'o*****h', 5, E'Efek:oke
Kenyamanan:oke
Kualitas:oke asli

Good product, semoga cocok, pengiriman dan pengemasan baik', array[]::text[], 'shopee:79446685117', E'2025-11-21T06:10:07Z'),
  ('22612712466', E'c*****1', 5, E'Suka sekali karena setelah menggunakannini tidak pernah jerawatan lgi', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0m-mb4ru6khvu603e']::text[], 'shopee:49830839350', E'2025-06-18T03:55:59Z'),
  ('22612712466', E'a********i', 5, E'Pelembapan:bagus
Kenyamanan:nyaman

Bagus pengiriman cepat, hilangkan plek hitam', array['https://down-id.img.susercontent.com/file/id-11134103-822wl-mpytmn8z1cemb8']::text[], 'shopee:102327992464', E'2026-06-27T08:02:23Z'),
  ('22612712466', E'a********a', 5, E'skincare andalan pengiriman cepat pengemasan rapi recomend sekali', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0r-mcmyelqexdtbc7']::text[], 'shopee:63537552472', E'2025-07-26T03:01:47Z'),
  ('22612712466', E'g**********t', 5, E'Manfaat:perawatan muka
Profil Kecantikan:semua jenis kulit
Tips Pengguna:pembersih

Lebih murah beli online.....semoga asli yaaaaaa', array[]::text[], 'shopee:109912929902', E'2026-09-15T12:51:07Z'),
  ('22612712466', E'r***************i', 5, E'Kenyamanan:ringan dan nyaman dipakai
Efek Pembersihan:lebih bersih
Efek:mencerahkan

Baru pertama nyoba yang kemasan baru ini. 
Dulu beberapa kali nyoba yang kemasan lama.
Produknya gak diragukan lagi.
Tapi kadang yang pengirimannya yang nunggu agak lama.', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0r-mbgoovpnx5030c']::text[], 'shopee:54272652053', E'2025-06-26T12:15:41Z'),
  ('22612712466', E'a*****y', 5, E'Efek:bagus
Kenyamanan:nyaman dipakai
Keaslian:ori

ibuk yg pake, katanya cocok jd langganan deh beli di sini', array['https://down-id.img.susercontent.com/file/id-11134103-8224z-mjbyf8l37n5sa9']::text[], 'shopee:84914577520', E'2026-01-10T23:28:55Z'),
  ('22612712466', E's***********h', 5, E'Tonernya membuat wajah seger bgt udh paktis bgt lagi. Toner dan micellar water. Next order lagi kmarin seklian order sermnya bagus bgt 🥰', array['https://down-id.img.susercontent.com/file/id-11134103-7r98q-lxg8tkj8a9lq16']::text[], 'shopee:15759044931', E'2024-07-08T02:04:45Z'),
  ('22612712466', E'a*****i', 5, E'Alhamdulillah pesanannya sdh sampai dgn aman tnp ada kerusakan...  Suka dgn 2 fungsi. Toner sekaligus micellar water jadi lebih praktis.', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mvnspqxkivib80']::text[], 'shopee:118442801230', E'2026-11-17T22:50:32Z'),
  ('22612712466', E'u*********a', 5, E'Pelembapan:kulit lebih halus
Kenyamanan:sang nyaman', array[]::text[], 'shopee:104079472396', E'2026-07-09T05:44:26Z'),
  ('22612712466', E'c***************3', 5, E'Psanan sesuai.. smoga cocok cuman yg toner tutupnya susah bngt di bukanya', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkd-m6mjr4gl512l86']::text[], 'shopee:31501532659', E'2025-02-24T12:05:53Z'),
  ('22612712466', E'u*****9', 5, E'Kenyamanan:sangat nyaman  digunakan
Efek Pembersihan:bersih
Efek:mnjdi bersih dan segar', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0j-mcd6bkc6q3et6b']::text[], 'shopee:61574241253', E'2025-07-19T06:39:30Z'),
  ('22612712466', E'n*****3', 5, E'Efek:membersihkan
Kenyamanan:adem
Kesegaran:segar

nyaman di kulit dan berasa bersih', array['https://down-id.img.susercontent.com/file/id-11134103-7ras8-m4llaahzgv3odb', 'https://down-id.img.susercontent.com/file/id-11134103-7rase-m4llaahzi9q2bf']::text[], 'shopee:25836426500', E'2025-01-04T09:18:53Z'),
  ('22612712466', E'k*****a', 5, E'Kenyamanan:bagus
Efek Pembersihan:bagus
Efek:bagus

Sesuai deskripsi', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkb-m7d7jxc0vo4s18']::text[], 'shopee:32994729222', E'2025-03-15T04:28:11Z'),
  ('22612712466', E'e***********a', 5, E'Pelembapan:lembab
Kenyamanan:nyaman

Nyoba produk baru, sejauh ini nyaman, dan cocok untuk kulit saya, kalau untuk efek glowing yg seperti di klaim produk  blum terlihat krn baru beberapa kali pemakaian, untuk kemasan dikemas dengan aman dan rapi, barang datang sesuai deskripsi produk', array[]::text[], 'shopee:105457792022', E'2026-07-29T01:03:32Z'),
  ('22612712466', E'k******6', 5, E'Efek:baik
Kenyamanan:nyaman
Keaslian:asli

Tipe kulitku sensitif dan berjerawat (jerawat yg muncul
palingan 1 atau 2) tp setelah pakai produknya pemakaian 1
mingguan jerawat gede2 dan bruntusan langsung muncul..
dan ku stop pakai.
Mungkin di kulit setiap org beda2 ada yang cocok dan ada yg
tdk cocok.', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mjkrc6gl1n2e0d']::text[], 'shopee:85579309089', E'2026-01-17T03:32:10Z'),
  ('22612712466', E'f*********y', 5, E'Pelembapan:kulit jadi lebih lembab
Kenyamanan:nyaman dipake', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mrjo4eny718h4f']::text[], 'shopee:106674531954', E'2026-08-06T03:56:37Z'),
  ('22612712466', E'i*************7', 5, E'Pelembapan:kulit saya jdi lembab
Kenyamanan:ringan untuk di wajah sya', array[]::text[], 'shopee:107988801978', E'2026-08-31T02:48:51Z'),
  ('22612712466', E'z***********1', 5, E'Efek:melembutkan
Kenyamanan:nyamann
Kualitas:baik dam ori

Semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mj5tpf003y841c']::text[], 'shopee:84323515374', E'2026-01-06T16:21:42Z'),
  ('22612712466', E'd*****i', 5, E'Kualitas:top
Profil Kecantikan:ok
Pengalaman Penggunaan:bagus bgt

Pke ini buat toner exfo, kirain akan purging ternyata enggak. Enak jg buat dipake exfo mingguan. Kadang dipake as micellar water jg gonta ganti tp as exfo best bgt sih angkat komedo di wajah 🫶🏻', array[]::text[], 'shopee:15899228948', E'2024-07-19T16:29:34Z'),
  ('22612712466', E'm***************0', 5, E'Pelembapan:bagus, muda mudahan cocok, soalnya baru pakai', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-mqq6rsvvv3sy5d']::text[], 'shopee:104860093875', E'2026-07-16T12:10:29Z'),
  ('22612712466', E'd****************1', 5, E'Baru pertama kali coba bismillah semoga cocok🫰🏻', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-mreb2ct3hatod5']::text[], 'shopee:106141762357', E'2026-08-02T09:44:54Z'),
  ('22612712466', E'c*****0', 5, E'fungsi 2-in-1 (toner dan micellar water):ga tau pembelian ke brapa kali. Udh ga mau ganti soal toner', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-muaktox9eoead0']::text[], 'shopee:113882862328', E'2026-10-14T11:05:31Z'),
  ('22612712466', E'v*****p', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-mtrk8k6es8ht85', 'https://down-id.img.susercontent.com/file/id-11134103-81ztf-mtrk8vokwglc72']::text[], 'shopee:111979326093', E'2026-11-01T06:07:16Z'),
  ('22612712466', E'a***************i', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-7rasf-m2n9ux0bstz785']::text[], 'shopee:19028376326', E'2024-11-16T02:54:19Z'),
  ('22612712466', E'h*******************0', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-muh3nr71wzd2ab']::text[], 'shopee:114551609972', E'2026-10-19T00:45:49Z'),
  ('22612712466', E'd*****m', 5, E'Bagus double manfaatnya bisa buat micellar, dan bikin lembab di kulit', array['https://down-id.img.susercontent.com/file/id-11134103-7r98w-lxq8o7xu26uib1']::text[], 'shopee:15845467168', E'2024-07-15T02:08:24Z'),
  ('22612712466', E'b*******i', 5, E'Alhamdulillah dua hari paket sudah datang semoga hasilnya memuaskan trimakasih semua yang berjasa', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mszn2zllx8224e']::text[], 'shopee:109384932152', E'2026-09-11T13:50:29Z'),
  ('22612712466', E't*************4', 5, E'', array[]::text[], 'shopee:90528959446', E'2026-03-01T21:26:04Z'),
  ('22612712466', E'e*****r', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-8224z-miacj0ttdamg53', 'https://down-id.img.susercontent.com/file/id-11134103-8224r-miacj0ttep6wd4']::text[], 'shopee:81850077343', E'2025-12-15T15:11:52Z'),
  ('22612712466', E't***********3', 5, E'Kenyamanan:nyaman bgt
Pembersihan:bekerja secara optimal dan mantap', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mkmc3yswie4hc7']::text[], 'shopee:88480863808', E'2026-02-12T11:29:49Z'),
  ('22612712466', E'n*****8', 5, E'Alhamdulillah sudah saya terima paketnya seller juga amanah', array[]::text[], 'shopee:30574559819', E'2025-02-10T01:18:28Z'),
  ('22612712466', E'a*****3', 4, E'Kenyamanan:nyaman digunakan
Efek Pembersihan:bersih dari bekas make up
Efek:wajah bersih

Barang sesuai dengan pesanan', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkb-m6qzxlixtq3la7', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk1-m6qzxlixv4o185']::text[], 'shopee:31698116398', E'2025-02-27T14:56:48Z'),
  ('22612712466', E's****************r', 5, E'Produk sampai sesuai pesanan.pengemasan dan pengiriman cepat..', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mseefsnw2cjt6b']::text[], 'shopee:107553418359', E'2026-08-27T16:40:52Z'),
  ('22612712466', E'r****b', 5, E'Lengkap sesuai pesanan semoga untuk sy yg umunrnya mulai 40+ dan belum pernah pakai krim dokter semoga cocok', array[]::text[], 'shopee:98488924415', E'2026-05-17T11:17:33Z'),
  ('22612712466', E'b*****************g', 5, E'Pelembapan:udah biasa make reglow tahunan, yg paling aku suka adalah tonernya mampu mengangkat semua kotoran di kulit. makanya cepat habis
Kenyamanan:sangat cocok sama tonernya jerawat ku calm semua', array[]::text[], 'shopee:102882157017', E'2026-07-01T02:46:22Z'),
  ('22612712466', E't*****h', 4, E'Kenyamanan:ringan
Efek:melembutkan
Efek Pembersihan:lebih bersih

Bismillah cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0h-mda2opvpi3zpc1']::text[], 'shopee:67337900537', E'2025-08-11T07:48:06Z'),
  ('22612712466', E's********a', 5, E'Pelembapan:saya cocok dengan reglow
Kenyamanan:sangat nyaman

Sudah mau 3 tahun pake', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mqbwe44iitjg2e']::text[], 'shopee:103727603693', E'2026-07-06T11:54:56Z'),
  ('22612712466', E'w*******_', 5, E'Kenyamanan:Nyaman saat dipakai
Efek Pembersihan:Bersih
Efek:Buat kulit nyaman

Hallo kak aku engga tau review ku dibaca atau engga namun tolong untuk packing lebih diperhatikan, pesananku terjadi kebocoran dari tutupnya dan meninggalkan bekas basah di kotak produk. Salahnya aku engga memvideokan nya sebagai bukti namun dengan sangat semoga diperhatikan lagi tutup dari wadahnya', array[]::text[], 'shopee:31569805021', E'2025-02-25T22:51:57Z'),
  ('22612712466', E'l*********7', 5, E'Kemasan:pengemasan rapi dan safety 🙏', array['https://down-id.img.susercontent.com/file/id-11134103-81ztm-mugb6mqv1erl05']::text[], 'shopee:114448501997', E'2026-10-18T11:28:04Z'),
  ('22612712466', E'r*************1', 5, E'Kenyamanan:nyaman
Pembersihan:ok

Dah pesen ke.2x', array['https://down-id.img.susercontent.com/file/id-11134103-8224s-ml0c2iekw2dgf9']::text[], 'shopee:89566235940', E'2026-02-22T10:35:34Z'),
  ('22612712466', E'd********a', 5, E'Brg sdh dtg dgn aman,semoga cocok di aku', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkb-m8hk07vpz3eq5b']::text[], 'shopee:36907109916', E'2025-04-12T10:50:53Z'),
  ('22612712466', E's*****9', 5, E'Efek:memberikan hasil yang maksimal
Kenyamanan:sangat nyaman digunakan
Efek Pembersihan:lebih bersih', array[]::text[], 'shopee:72583044216', E'2025-09-10T08:49:04Z'),
  ('22612712466', E'd*****4', 5, E'Tips Pengguna:bagus
Profil Kecantikan:cocok usia 30 THN ke atas
Manfaat:glowing bangetttts', array[]::text[], 'shopee:113192193466', E'2026-10-09T07:43:26Z'),
  ('24610536800', E'i*****2', 5, E'Padahal cuma order 1 aja karna yg habis cuma night krim aja. tapi packingnya itu loh setebal & seaman ituu.🥹🙏🏻 terimakasih Reglow selalu puas dengan semua pelayanan & produknya.', array['https://down-id.img.susercontent.com/file/id-11134103-82250-mg1vnzfwmxote9', 'https://down-id.img.susercontent.com/file/id-11134103-8224x-mg1vnzfni8ss4f', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mg1vnzfrbwg88e', 'https://down-id.img.susercontent.com/file/id-11134103-8224v-mg1vnzfwbp5755']::text[], 'shopee:77063550982', E'2025-10-20T06:00:38Z'),
  ('24610536800', E's*****i', 5, E'Tekstur:tekstur cream, ringan dipakai dan mudah menyerap
Kenyamanan:sangat nyaman saat digunakan
Performa:hasilnya bagus, bikin halus dikulit dan kenyal

Cream malam reglow ini bagus, lembut. Bikin halus dan kenyal dikulit', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk1-m750lr2rp20c90']::text[], 'shopee:32516935413', E'2025-03-09T10:44:46Z'),
  ('24610536800', E'r*************9', 5, E'Tekstur:Lembut
Kenyamanan:Nyaman bgt
Fungsi:mudarin flek dan mencerahkan

Barang udah sampe pengiriman cepat barang aman packing rapi bubble wrap
Cocok bgt krim ini di wajah aku, ga kaya krim lain cekit cekit inimah sumpah santai bgt gaharus proses cepat tapi nyakitin tapi reglow ini pelan tapu pasti pokonya cinta deh sama produk ini
Next pasti order terus terimakasih seller dok shindy juga udah ciptain produk ini', array['https://down-id.img.susercontent.com/file/id-11134103-822wo-mnx4b7gl7itc22', 'https://down-id.img.susercontent.com/file/id-11134103-822wu-mnx4b7gl8xds5f']::text[], 'shopee:97648051945', E'2026-05-06T16:41:33Z'),
  ('24610536800', E'n*********3', 5, E'Tekstur:creamy
Kenyamanan:nyaman
Fungsi:semoga memudarkan bekas jerawat,,wajah saya bisa bersih dan glowing tentunya

Setelah sekian lama berhenti pake,, Alhamdulillah bisa pake lagi.. banyak-banyakin diskon ya..biar kebeli terus..aamiin🤲', array['https://down-id.img.susercontent.com/file/id-11134103-822wj-mps2n0if1szz44']::text[], 'shopee:101617482942', E'2026-06-22T14:41:30Z'),
  ('24610536800', E'a***************9', 5, E'Tekstur:tidak terlalu kental dan tidak terlalu cair
Kenyamanan:sangat nyaman saat dipakai
Aroma:memiliki wangi yang menyenangkan

Pengiriman nya cepet bangett, packaging nya juga aman karena pake bubble banyak, harganya standar laa, dan pas dipakai tuh langsung nyerap di kulit😍', array['https://down-id.img.susercontent.com/file/id-11134103-8224q-mgxtfei0marsd1', 'https://down-id.img.susercontent.com/file/id-11134103-8224p-mgxtfeiaopag38']::text[], 'shopee:78722051108', E'2025-11-11T15:03:27Z'),
  ('24610536800', E'h*************4', 5, E'Tekstur:lembut dan mudah menyerap di kulit
Kenyamanan:nyaman dipake dimalam hari menjelang tidur
Fungsi:baru Makai satu kali, semoga cocok untuk saya

Terimakasih..., pengiriman cepat, amanah. Saya baru sekali pake, semoga cocok dan saya selalu ada rejeki buat beli lagi', array['https://down-id.img.susercontent.com/file/id-11134103-822wj-mnd14v0ol2ip65', 'https://down-id.img.susercontent.com/file/id-11134103-822wq-mnd14v0omh3522']::text[], 'shopee:96667181810', E'2026-04-22T14:57:52Z'),
  ('24610536800', E't**********i', 5, E'Udah nyamn banget pake krim malam ini, wajah jadi lembap dan cerah... Aku suka nyimpen nya di kulkas jadi pas dipake itu dingin dan sejuk di kulit', array['https://down-id.img.susercontent.com/file/id-11134103-7rbka-m6p7zrxdmu0sa6', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk8-m6p7zrxdlfond0']::text[], 'shopee:31594585426', E'2025-02-26T09:07:15Z'),
  ('24610536800', E'x********h', 5, E'Kenyamanan:sangat nyaman saat di pakai
Performa:sangat bagus dan memuaskan
Manfaat:mengatasi kulit kering

Alhamdulillah paket udah Sampek sesuai dengan pesanan,krim ORI,toko amanah', array['https://down-id.img.susercontent.com/file/id-11134103-7rase-m2j57g5dxjey7d']::text[], 'shopee:18305535082', E'2024-11-13T05:29:12Z'),
  ('24610536800', E'r*****6', 5, E'Kenyamanan:nyaman
Performa:baik
Manfaat:mengatasi kulit kering

Pertama kali pakai ini, sudah 2x pemakaian di kulit ku masih belum terlihat hasil nya, mungkin harus nunggu lebih lama lagi.
kemasan nya mungil 10gram, semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7rase-m1qdk4475c52c0', 'https://down-id.img.susercontent.com/file/id-11134103-7rasj-m1qdk43n64vvea', 'https://down-id.img.susercontent.com/file/id-11134103-7rasi-m1qdk43n652669', 'https://down-id.img.susercontent.com/file/id-11134103-7ras8-m1qdk4475bqp18']::text[], 'shopee:17332118242', E'2024-10-24T01:48:40Z'),
  ('24610536800', E'a************4', 5, E'Tekstur:lembut dan nyaman di kulit
Kenyamanan:sangat nyaman saat di aplikasikan di wajah

puas bangett belanja di toko nya dr.sindy pelayanan nyaa sangat ramah dan jugaa paking nya sangat tebal meskipun saya pesan satu tapi paking nyaa tidak tipis jadi barang datang dalam keadaan baik tidak ada yang rusak atau pecah', array['https://down-id.img.susercontent.com/file/id-11134103-822wt-mlgpw0uirdoge2', 'https://down-id.img.susercontent.com/file/id-11134103-822wo-mlgpw0uipz40c4', 'https://down-id.img.susercontent.com/file/id-11134103-822wg-mlgpw0uiss8w5e']::text[], 'shopee:91034647796', E'2026-03-05T18:16:20Z'),
  ('24610536800', E'j***************7', 5, E'Alhamdulillah paketannya sudah sampai..pengiriman cepat..packing aman..expayer  nya masih lama... skrg sudah ada di shopee..jadi lebih ada promo promo yang di dapat..toko amanah..makasih shopee..makasih seller..makasih abang kurir yg menginpokan sampainya pesanan', array['https://down-id.img.susercontent.com/file/id-11134103-7rasg-m5b4duoehw1u49']::text[], 'shopee:29247590102', E'2025-01-22T06:40:56Z'),
  ('24610536800', E'r*****a', 5, E'Tekstur:gel cream
Kenyamanan:nyaman
Performa:bagus

Di mamahku ga ada efek sesuai kegunaan series ini, maap videonya brand lain, barangnya di mamah soalnya. Tapi bikin kulit cerah dan mengkilap gitudeh', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk5-m7att00lj3700e']::text[], 'shopee:32865702823', E'2025-03-13T21:45:06Z'),
  ('24610536800', E'k*****a', 5, E'Tipe kulit saya kombinasi,mencerahkan udh pakai sebulan, tapi kurang cocok untuk kulit berminyak karna malah nambah berminyak , kayaknya klo kulit kering cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7ras9-m32vqq0bthu9e4', 'https://down-id.img.susercontent.com/file/id-11134103-7ras9-m32vqq0buwepc1']::text[], 'shopee:19758172645', E'2024-11-27T01:23:53Z'),
  ('24610536800', E'd******_', 5, E'Kenyamanan:untuk flek
Performa:bagus
Manfaat:untuk menghilangkan flek hitam

Teksturnya lembut tidk lengkeet di muka , smeoga cocok dengn produk dokter sindy', array['https://down-id.img.susercontent.com/file/id-11134103-7rasc-m3dozka0exan70']::text[], 'shopee:20423096216', E'2024-12-04T15:12:29Z'),
  ('24610536800', E'k******6', 5, E'Tekstur:bagus
Aroma:wangi
Kenyamanan:nyaman

Harga worth it dan cocok untuk pemula yg mempunyai
masalah kulit wajah kusam dan susah cerah/putih
Tekstur: tidak terlalu cair dan pas tekstur nya
Efek: First time beli ku kira ngga cocok ternyata kurang dari
7 hari bisa mencerahkan wajah+glowing dengan pemakaian
teratur komedo hilang, flek hitam juga memudar
Kenyamanan: sangat nyaman dan terasa dingin saat di oles
di kulit wajah, tidak membuat iritasi/kemerahan saat siang
hari', array['https://down-id.img.susercontent.com/file/id-11134103-8224t-mjjyq2ervi129c', 'https://down-id.img.susercontent.com/file/id-11134103-8224z-mjjyq2erwwlif7']::text[], 'shopee:85547620922', E'2026-01-16T14:13:50Z'),
  ('24610536800', E'k******6', 5, E'Tekstur:baik
Aroma:wangi
Kenyamanan:lembut

Harga worth it dan cocok untuk pemula yg mempunyai
masalah kulit wajah kusam dan susah cerah/putih
Tekstur: tidak terlalu cair dan pas tekstur nya
Efek: First time beli ku kira ngga cocok ternyata kurang dari
7 hari bisa mencerahkan wajah+glowing dengan pemakaian
teratur komedo hilang, flek hitam juga memudar
Kenyamanan: sangat nyaman dan terasa dingin saat di oles
di kulit wajah, tidak membuat iritasi/kemerahan saat siang
hari', array['https://down-id.img.susercontent.com/file/id-11134103-8224s-mjjyq2es3xfqcb', 'https://down-id.img.susercontent.com/file/id-11134103-8224z-mjjyq2es5c0618']::text[], 'shopee:85547717936', E'2026-01-16T14:20:12Z'),
  ('24610536800', E'i*******s', 5, E'Tekstur:saya merasa tekstur lembut dan menyerap di kulit
Kenyamanan:krim ini nyaman dibpakai dan tidak membuat kulit iritasi
Fungsi:setelah beberapa kali menggunakan flek hitam memudar dan pori pori mengecil

Semoga cocok terus 👍🏿', array[]::text[], 'shopee:97507021307', E'2026-05-03T05:35:35Z'),
  ('24610536800', E'n*****1', 5, E'Tekstur:ada sensasi lembut dingin gitu, enak di muka
Kenyamanan:ga berat di muka', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-meh3vu528b2daa', 'https://down-id.img.susercontent.com/file/id-11134103-81ztc-meh3vu5337k0d4']::text[], 'shopee:72585452393', E'2025-09-10T11:22:47Z'),
  ('24610536800', E'e*********r', 5, E'Kenyamanan:menghilangkan noda hitam dan bekas jerawat membandel
Tekstur:ringan di muka', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mt0v0mrqb7cw09', 'https://down-id.img.susercontent.com/file/id-11134103-81ztn-mt0v0mrqclxcc9']::text[], 'shopee:109491793094', E'2026-09-12T10:30:04Z'),
  ('24610536800', E'd*****i', 5, E'Tekstur:kental dan mudah diaplikasikan
Aroma:harum
Kenyamanan:lembut dan nyaman di kulit

Barang ori
Bismillah pertama pakai semoga cocok ya 😍', array['https://down-id.img.susercontent.com/file/id-11134103-8224y-mk9gbho7emf9a0', 'https://down-id.img.susercontent.com/file/id-11134103-8224w-mk9gbho7g0zp4c']::text[], 'shopee:87486997323', E'2026-02-03T10:46:05Z'),
  ('24610536800', E'e*****6', 5, E'Manfaat:kulit muka menjadi lebih cerah dan halus
Tips Pengguna:cara pakai simple, tinggal di oleskan ke seluruh wajah', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mubq4dwv0b9f15', 'https://down-id.img.susercontent.com/file/id-11134103-81ztl-mubq4dwu5ermff']::text[], 'shopee:114043161968', E'2026-10-15T06:22:20Z'),
  ('24610536800', E'b*****i', 5, E'Tekstur:cream
Kenyamanan:nyaman saat di kulit
Aroma:soft

Baru pertama pemakaian semalam ,smoga cocok , packing tebal aman terimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mgpxewv7mt574a']::text[], 'shopee:78389213611', E'2025-11-06T02:23:16Z'),
  ('24610536800', E's*********e', 5, E'Kenyamanan:lagi mencoba
Performa:bagus dan smoga hasil bagus
Manfaat:perawatan cerah dan dari spot

Sedang mencoba dan smoga cocok ya.. 😇😊😚 kirim cepat. Tq seller 😇😊🥰🙏🙏', array['https://down-id.img.susercontent.com/file/id-11134103-7rasi-m39c0v58f9im67']::text[], 'shopee:20045036475', E'2024-12-01T13:52:27Z'),
  ('24610536800', E'k*****a', 5, E'Tekstur:creamy
Kenyamanan:oke
Fungsi:efektif mencerahkan

Alhamdulillah cocok dikulitku jd beli lagi. Ini efektif mencerahkan, trus awet juga 👍🏻', array['https://down-id.img.susercontent.com/file/id-11134103-822wm-mnh1uo22lres83', 'https://down-id.img.susercontent.com/file/id-11134103-822wt-mnh1uo20hwqo94']::text[], 'shopee:96994076263', E'2026-04-25T10:31:50Z'),
  ('24610536800', E'e**********0', 5, E'Kenyamanan:tidak lengket
Tekstur:lembut
Performa:cocok di kulit

Sudah lama pake reglow dan Cocok di wajahku, kelihatan bersih', array['https://down-id.img.susercontent.com/file/id-11134103-7rasa-m3r5s8t4iw603e']::text[], 'shopee:22485331322', E'2024-12-14T01:42:34Z'),
  ('24610536800', E'e********a', 5, E'Kenyamanan:sangat nyaman
Performa:bagusss
Manfaat:flek hitam

Nyaman semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7rasa-m2exbfxdgv2m3c', 'https://down-id.img.susercontent.com/file/id-11134103-7rasc-m2exbfxdjo7id1', 'https://down-id.img.susercontent.com/file/id-11134103-7rase-m2exbfxdl2ry9c', 'https://down-id.img.susercontent.com/file/id-11134103-7ras9-m2exbfxdnvwu47']::text[], 'shopee:18069111782', E'2024-11-10T06:37:53Z'),
  ('24610536800', E'd*****d', 5, E'Manfaat:membuat kulit lebih cerah
Tips Pengguna:gunakan malam hari sebelum tidur
Kemasan:kemasan aman lucu dan simpel', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mkemyxk3hxqd26', 'https://down-id.img.susercontent.com/file/id-11134103-8224p-mkemzbnqby8360']::text[], 'shopee:87866773154', E'2026-02-07T01:54:23Z'),
  ('24610536800', E'b*****n', 5, E'Reglow nya datang baik dan aman.
Baru pertama beli dan mau mencoba, cream nya berwarna putih. lembut.
semoga cocok dan efek baik di wajah saya. terimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-7rasj-m578e3twkjd2ff']::text[], 'shopee:28935046152', E'2025-01-19T13:16:43Z'),
  ('24610536800', E'n*****i', 5, E'Tekstur:lembut
Kenyamanan:nyaman
Keaslian:original

Terima kasih pesanannya sudah sampai. Semoga amanah terus.', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk3-matwvytir0dw6c', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk3-matwvytipltg66', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk6-matwvytiseyc6e']::text[], 'shopee:47807825312', E'2025-06-10T13:21:25Z'),
  ('24610536800', E't*****i', 5, E'tekstur nya lembut ,cpt meresap , gak lengket , enak dipake ,
soal hasil belum kelihatan masih pake 2x', array['https://down-id.img.susercontent.com/file/id-11134103-7rasi-m5kuyjdc217ha4', 'https://down-id.img.susercontent.com/file/id-11134103-7rasg-m5kuyjdc3frxb2', 'https://down-id.img.susercontent.com/file/id-11134103-7ras8-m5kuyjdc4ucda8']::text[], 'shopee:29605243429', E'2025-01-29T02:22:36Z'),
  ('24610536800', E'y************6', 5, E'Tekstur:lembut dan nyaman
Kenyamanan:enak adem lembut GK lengket
Performa:baru coba dua hari pake', array['https://down-id.img.susercontent.com/file/id-11134103-7rasf-m418jwd8mduhf7']::text[], 'shopee:24381914643', E'2024-12-21T03:24:39Z'),
  ('24610536800', E'n***********2', 5, E'Tekstur:mudah di aplikasikan
Kenyamanan:cocok untuk semua jenis kulit
Keaslian:original

Alhamdulillah cocok sama skincare reglow, repeat order terus', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-me76kpyzug3l98']::text[], 'shopee:71446119774', E'2025-09-03T12:28:25Z'),
  ('24610536800', E'r*****2', 5, E'Tekstur:ringan dan nyaman saat dipakai
Kenyamanan:sangat nyaman saat dipakai
Keaslian:produk autentik', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0j-mdaa164tx63c23', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0t-mdaa164tyknsf6']::text[], 'shopee:67388727155', E'2025-08-11T11:14:04Z'),
  ('24610536800', E's*****f', 5, E'Kenyamanan:nyaman
Tekstur:aman

paket telah sampai dengan baik dan produk sesuai', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-msv2hk6a3daa85']::text[], 'shopee:108935233451', E'2026-09-08T08:56:54Z'),
  ('24610536800', E's*****2', 5, E'Tekstur:lembut dan cepat meresap ke kulit
Kenyamanan:sangat nyaman saat di kenakan
Efek:memberikan hasil yang bagus

Pengiriman sangat cepat ,packing aman ,terimakasih seller🙏', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk2-m98p31gyhn9t56']::text[], 'shopee:40197301560', E'2025-05-01T11:17:21Z'),
  ('24610536800', E'n*******a', 5, E'tidak lengket:tidak lengket dan gampang meresap
kelembapan:lebih lembab setelah digunakan
hasil mencerahkan:dipakai setiap hari lebih sehat kulit

Udah sering pake ini, emang bagus kalo digunakan teratur. Hasilnya kulit lebih sehat ajah', array[]::text[], 'shopee:113198687754', E'2026-10-09T09:52:23Z'),
  ('24610536800', E'f*****3', 5, E'Tekstur:Sepertinya lembut, seperti krim malam pada umumnya
Kenyamanan:Kebanyakan review sangat nyaman dan bisa diterima sebagian besar kulit Indonesia
Performa:Bagus

Belum dicoba, karna baru di unboxing. Semoga cocok dengan produk lokal, biar udah ngga ganti² lagi capek. Dan bekas jerawat hitam yang sudah bertahun² dapat memudar. Aamiin', array['https://down-id.img.susercontent.com/file/id-11134103-7rasf-m3xrywlr9xwi8f']::text[], 'shopee:23490338308', E'2024-12-18T16:54:19Z'),
  ('24610536800', E'u*****h', 5, E'Mantap banget pokonya,dah kedua kalinya beli ini dan emang semuanya bagus banget dimuka
Cocok pokonya pake ini,gada lagi jerawat yg muncul dan bekas jerawat juga pudar
Mantap deh pokonya,semoga sukses selalu dan menjadi berkah bagi semua', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk6-m6svxrkyfbjo56', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk5-m6svxrkygq445b']::text[], 'shopee:31834240098', E'2025-02-28T22:44:54Z'),
  ('24610536800', E'a*****2', 5, E'Kenyamanan:cocok untuk kulitku
Performa:baik
Manfaat:membersihkan dan mencerahkan kulit wajah', array['https://down-id.img.susercontent.com/file/id-11134103-7rasi-m2ag9ikfr80z33']::text[], 'shopee:18001068803', E'2024-11-07T03:18:27Z'),
  ('24610536800', E'e*****d', 5, E'Tekstur:ok
Kenyamanan:ok
Fungsi:ok

Lumayan dapet harga murceu banget, semiga bagus Kaya biasa', array['https://down-id.img.susercontent.com/file/id-11134103-822wh-mnnx7a7ach6ueb']::text[], 'shopee:97392631127', E'2026-04-30T06:02:36Z'),
  ('24610536800', E'h*********n', 5, E'Tekstur:sesuai harapan
Aroma:suka dengan wanginya
Kenyamanan:nyaman banget

Langganan udah sama produk ini', array['https://down-id.img.susercontent.com/file/id-11134103-8224t-mkw7c5cq2cxu13', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mkw7c9zmzev960', 'https://down-id.img.susercontent.com/file/id-11134103-8224q-mkw7cew6gow4c3', 'https://down-id.img.susercontent.com/file/id-11134103-8224t-mkw7cmrwpm2o9d', 'https://down-id.img.susercontent.com/file/id-11134103-8224t-mkw7cr47isjoe6']::text[], 'shopee:89320473517', E'2026-02-19T09:16:55Z'),
  ('24610536800', E'j**************q', 5, E'Kenyamanan:saya merasa sangat nyaman saat mengaplikasikan cream ini
Tekstur:lembut, ringan dan mudah menyerap', array['https://down-id.img.susercontent.com/file/id-11134103-81ztc-mstq7n5b10jpd7', 'https://down-id.img.susercontent.com/file/id-11134103-81ztk-mstq7n5ox2pufb']::text[], 'shopee:108817327035', E'2026-09-07T10:26:21Z'),
  ('24610536800', E's*************e', 5, E'Tekstur:Creamy lembut
Kenyamanan:Sangat nyaman
Fungsi:Mencerahkan

Cocok sudah lama pakai series glass skin ini, dan terbukti wajah jd lebih cerah.', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mrmk3mgm5d6sc4']::text[], 'shopee:106967983320', E'2026-08-08T04:40:34Z'),
  ('24610536800', E'a*****7', 5, E'Tekstur:tektir tidak lengket
Kenyamanan:nyaman saat dipakai
Fungsi:mumudarkan flek hitam

Barang sampai dengan cepat, dan produk aman buat kulit saya, terimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mnlbe9bho7b60d']::text[], 'shopee:97315904415', E'2026-04-28T10:21:37Z'),
  ('24610536800', E'd*****0', 5, E'Tekstur:lembut
Kenyamanan:nyaman

Barangnya sudah sampai pengiriman sangat cepat kemasan juga aman', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk8-m8ouh45weahed6']::text[], 'shopee:37873754103', E'2025-04-17T13:26:28Z'),
  ('24610536800', E'e*****i', 5, E'Tekstur:kental
Kenyamanan:nyaman
Keaslian:original

kardus barangnya udah rusak pengiriman agak lama tapi barangnya untung gapapa', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-me9adiboeq6810']::text[], 'shopee:71674182758', E'2025-09-04T23:56:46Z'),
  ('24610536800', E'm*****4', 5, E'Tekstur:lembut
Kenyamanan:nyaman
Performa:bagus

Alhamdulillah paketnya sudah datang bagus banget sesuai pesanan semoga selalu amanah dan bisa berlangganan terus menerus 👍👍👍', array['https://down-id.img.susercontent.com/file/id-11134103-7rasi-m5o8xdjji24gd6']::text[], 'shopee:29762209452', E'2025-01-31T11:25:17Z'),
  ('24610536800', E'a*****0', 5, E'Barang datang sesuai pesanan, aman, tdk ada cacat, pengemasan rapi, cuma agak lama nyampeknya aja heheheh', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk5-m6xkmf6yve3ua9', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk3-m6xkmf6ywsoa91']::text[], 'shopee:32067856744', E'2025-03-04T05:29:01Z'),
  ('24610536800', E'e*****r', 5, E'Cocok buat aku yang mudah berjerawat dan berminyak
Terimakasih ya 
Udah bikin rangkaian skincare ini', array['https://down-id.img.susercontent.com/file/id-11134103-822wm-mpnjvrg72q6lb3']::text[], 'shopee:101233839757', E'2026-06-19T10:36:48Z'),
  ('24610536800', E'e********h', 5, E'Tekstur:lembut
Kenyamanan:nyaman lgsg meresap
Fungsi:semoga mmg bsa menghilangkan flek diwajah ku', array['https://down-id.img.susercontent.com/file/id-11134103-822wu-mnwnjy5kfxmp1d']::text[], 'shopee:97641342933', E'2026-05-06T09:04:00Z'),
  ('24610536800', E'e*****n', 5, E'Tekstur:kental
Kenyamanan:nyaman
Keaslian:asli

Semoga cocok ya kak...besok beli lg', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mfayyokzlczvbc']::text[], 'shopee:75369416075', E'2025-10-01T09:33:52Z'),
  ('24610536800', E'k*********7', 5, E'kelembapan:kulit terasa lembab
tidak lengket:tidak lengket
tekstur krim:lembut dan ringan

Barang sudah sampai sesuai dengan pesanan pengiriman lumayan cepat', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-mttfu9v84a2ya1']::text[], 'shopee:112135314681', E'2026-10-02T11:09:29Z'),
  ('24610536800', E'a************f', 5, E'Alhamdulillah barangnya udah nyampe rumah dan suda di gunakan untuk sehari hari', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mj5ct7rb1jifcf']::text[], 'shopee:84306049274', E'2026-01-06T08:34:30Z'),
  ('24610536800', E's*****f', 5, E'Tekstur:baik
Kenyamanan:aman
Efek:aman

paket telah sampai dengan baik dan produk sesuai', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk6-ma4xwtzxmjse7e']::text[], 'shopee:43799734522', E'2025-05-24T01:24:12Z'),
  ('24610536800', E'm**********n', 5, E'Tekstur:lembut
Kenyamanan:nyaman dipakai
Performa:bagus

Sesuai pesanan.. bagus,dapet kemasan baru tambah cantik', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk0-m6i74sotgcwx57', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk9-m6i74sothrqfca', 'https://down-id.img.susercontent.com/file/id-11134103-7rbke-m6i74sotgcxo9d']::text[], 'shopee:31372710874', E'2025-02-21T10:56:09Z'),
  ('24610536800', E'r*********************h', 5, E'Wangi:wangi
Profil Kecantikan:jenis kulit
Kemasan:tebal

Langganan selalu pke reglow', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mknih4fi0suad5', 'https://down-id.img.susercontent.com/file/id-11134103-8224r-mknih4fnoh6u66', 'https://down-id.img.susercontent.com/file/id-11134103-8224u-mknih4fnpvra03']::text[], 'shopee:88655356449', E'2026-02-13T07:12:07Z'),
  ('24610536800', E'u***************g', 5, E'Wangi:aroma lembut
Profil Kecantikan:cocok untuk flek dan jerawat
Manfaat:pmakain ke 4 paket alhamdulillah ada prubahn', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mw9ifl0q7w1y9e', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mw9ifr1ri80b47']::text[], 'shopee:120152126773', E'2026-12-04T10:01:23Z'),
  ('24610536800', E'r***************i', 5, E'Tekstur:konsistensi yang pas, tidak terlalu kental
Kenyamanan:lembut dan nyaman dikulit
Aroma:aroma wangi dan menyenangkan

Luar biasa, cocok dikulit, ini sudah pembelian ke 3', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mh1sqfow5pfx85']::text[], 'shopee:78944214713', E'2025-11-14T10:00:15Z'),
  ('24610536800', E'z***********4', 5, E'Tekstur:lembut
Kenyamanan:oke
Performa:bagus

Baru mau coba

Semoga cocok

Bagus buat saya', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk7-m6owabva3sqc97', 'https://down-id.img.susercontent.com/file/id-11134103-7rbkc-m6phr6lqv0jga1']::text[], 'shopee:31598025197', E'2025-02-26T13:37:39Z'),
  ('24610536800', E'r************a', 5, E'Performa:baik
Kenyamanan:nyaman
Manfaat:untuk wajah cerah

Reglow skincare ku 🫰🏻, thx seller 👍', array['https://down-id.img.susercontent.com/file/id-11134103-7r98w-lywwn7kh8v2d98']::text[], 'shopee:16174855062', E'2024-08-13T23:32:01Z'),
  ('24610536800', E'r**********3', 5, E'hasil mencerahkan:pori² semakin mengecil, wajah semakin bersih
tidak lengket:krimnya lembut dan cepat meresap
kelembapan:kulit terasa lebih lembab', array[]::text[], 'shopee:119725395729', E'2026-11-30T04:14:45Z'),
  ('24610536800', E'e*****i', 5, E'baru petama kali order dan baru mau mancoba produk ini. semoga cocok untuk pengemasan baik', array['https://down-id.img.susercontent.com/file/id-11134103-7rasf-m1v4ezhf5mexc9']::text[], 'shopee:17514128330', E'2024-10-27T09:33:25Z'),
  ('24610536800', E'r*****8', 5, E'Tekstur:ok
Kenyamanan:nyanan
Keaslian:asli

Sesuai pesanan cuma kemasan baru ngga ada by dr ....', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0n-mcj12tpderfn18', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0p-mcj12tpnecrr58']::text[], 'shopee:62694813719', E'2025-07-23T08:59:35Z'),
  ('24610536800', E'h*****7', 5, E'barang sesuai pesanan proses pengiriman aman dan cepat sampainya baru cb smg cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-mqmmho9jhngs69']::text[], 'shopee:104734324552', E'2026-07-14T00:15:20Z'),
  ('24610536800', E'g********s', 5, E'Tekstur:nyaman dan halus
Aroma:wangi segar dan tahan lama
Kenyamanan:sangat nyaman saat dipakai

Bagus bikin flek hitam memudar, lembut', array['https://down-id.img.susercontent.com/file/id-11134103-8224t-mjjyq6ain18h2b', 'https://down-id.img.susercontent.com/file/id-11134103-82252-mjjyqruln0nb39']::text[], 'shopee:85547543906', E'2026-01-16T14:08:17Z'),
  ('24610536800', E'e****7', 5, E'Tekstur:lembut
Kenyamanan:aman
Keaslian:original

Sudah pemakaian kedua, lengkap tp praktis,, bersiin muka cuci pake kream', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0t-mcbmhv9cu98l57', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0h-mcbmhv9cvnt16f', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0g-mcbmhv9cx2dh40']::text[], 'shopee:61166527891', E'2025-07-18T04:32:45Z'),
  ('24610536800', E'a*********i', 5, E'Kenyamanan:sangat nyaman di wajah
Performa:sangat memuaskan
Manfaat:mengatasi flek hitam', array['https://down-id.img.susercontent.com/file/id-11134103-7rasa-m3ga1on8hk2i72']::text[], 'shopee:21012650804', E'2024-12-06T10:42:37Z'),
  ('24610536800', E'f*****o', 5, E'Warna produk bagus
Kualitas produk sesuai harga 
Harga produk sesuai kualitas
Pengiriman cepat
Semua baik
Terimakasih seller
Tingakatkan lagi kualitas semuanya', array[]::text[], 'shopee:61240623971', E'2025-07-18T11:40:55Z'),
  ('24610536800', E'o*****l', 5, E'Pengalaman Penggunaan:tekstur lembut tidak lengket wamgi
Profil Kecantikan:biar glowing
Manfaat:belum terlihat perubahan secara significant', array[]::text[], 'shopee:110267964038', E'2026-09-18T04:47:37Z'),
  ('24610536800', E's*****2', 5, E'Tekstur:sangat lembut dan nyaman
Kenyamanan:lembut dan nyaman di kulit
Efek:memberikan hasil yang bagus

Pengiriman sangat cepat, packing aman, terimakasih seller🙏', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkd-m97zkbhmc457c3']::text[], 'shopee:40144944695', E'2025-04-30T23:20:23Z'),
  ('24610536800', E'n*****a', 5, E'Baru coba semoga cocok ya ka, thank seller cepat banget sampenya', array['https://down-id.img.susercontent.com/file/id-11134103-8224r-mkgupf8qfx8ld4']::text[], 'shopee:88007954966', E'2026-02-08T15:09:15Z'),
  ('24610536800', E'l*****2', 5, E'Alhamdulillah ..
Sdh kami terima brg nya. 
Exp date aman, msh panjang.
Smg cocok dengan kulit wajah Usia 27 thn (cowok).
Minta free gift gk di kasih 🙄', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mk9y9bfijw9260']::text[], 'shopee:87505773129', E'2026-02-03T19:07:51Z'),
  ('24610536800', E'd*********3', 5, E'Tekstur:sangat lembut dan nyaman
Kenyamanan:sangat nyaman saat dikenakan di kulit
Performa:sangat bagus dan memuaskan', array['https://down-id.img.susercontent.com/file/id-11134103-7ras8-m4bwv21zn5au1f']::text[], 'shopee:25469527086', E'2024-12-28T14:35:10Z'),
  ('24610536800', E'y************4', 5, E'Tekstur:produkny oke
Kenyamanan:cocok d kulit
Fungsi:bagus banget

Recomended bnget beli di toko ini produknya selalu bagus, sudah sering beli dan pengirimannya cepet bnget', array['https://down-id.img.susercontent.com/file/id-11134103-822wp-mos8mwn1a0wdd0']::text[], 'shopee:99164314292', E'2026-05-28T12:01:49Z'),
  ('24610536800', E'r***************i', 5, E'Tekstur:lembut dan cepat meresap dikulit
Kenyamanan:terasa sejuk dan nyaman
Performa:sangat bagus dan memuaskan

Sesuai pesanan dan tepat waktu', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkd-m680kcv9nk1s9e']::text[], 'shopee:30925441933', E'2025-02-14T07:51:35Z'),
  ('24610536800', E'd*****s', 5, E'Tekstur:oke
Kenyamanan:oke
Performa:oke

Alhamdulillah paketnya sudah datang, dapet bonus 2 kuncir juga, Terimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-7rasf-m5jvhf2yscrc61']::text[], 'shopee:29532790146', E'2025-01-28T09:56:14Z'),
  ('24610536800', E's*****h', 5, E'Produk bagus cocok untuk wajah saya bikin creah dan makin glowing pokonya harus order disini deh. Reglow mantull 🥰🤗🤗🤗', array['https://down-id.img.susercontent.com/file/id-11134103-7r98o-lxbzb22tzz4dc1', 'https://down-id.img.susercontent.com/file/id-11134103-7r992-lxbzb22u1dotca']::text[], 'shopee:15726153892', E'2024-07-05T02:22:57Z'),
  ('24610536800', E'e***********1', 5, E'Tekstur:mudah diaplikasikan
Kenyamanan:sangat nyaman
Efek:memberikan efek yang bagus

Terimakasih seller reglownya sudah sampai dan packingnya aman banget', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk7-m7u4n8odwn6xa6']::text[], 'shopee:34369002022', E'2025-03-27T00:56:14Z'),
  ('24610536800', E'g*******6', 5, E'Tekstur:nyaman
Kenyamanan:nyaman di gunakan
Efek:mencerahkan.

Paket sampai dengan aman. Produk ori. Tokonya juga amanah.', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk5-map0jttr1apk51']::text[], 'shopee:47101247189', E'2025-06-07T02:59:20Z'),
  ('24610536800', E't*********n', 5, E'Pesanan sudah datang
Untuk kedua kalinya pesan night cream
Cocok aku', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mf43bijn3jez32']::text[], 'shopee:75267134314', E'2025-09-26T13:50:52Z'),
  ('24610536800', E'a**************3', 5, E'Tekstur:bagus
Fungsi:flek hitam

Bismilah semoga cocok ya ka krn saya pngn punya wajah seperti dr. Sindy hehe', array[]::text[], 'shopee:89565416344', E'2026-02-22T09:37:12Z'),
  ('24610536800', E'm************5', 5, E'Tekstur:lembut dan cepat meresap
Kenyamanan:sangat nyaman saat dipakai
Keaslian:produk autentik

Recommended bangett Bun sayyyyyy, thanks seller sukses selalu', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0o-mcgmvacmwiev54', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0l-mcgmvacmxwzb40', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0l-mcgmvacmzbjr6e']::text[], 'shopee:62344632107', E'2025-07-21T16:47:29Z'),
  ('24610536800', E'a***********m', 5, E'Tekstur:lembut
Keaslian:asli

Efek kb bikin kulitku jd kusam parah, udah gonta ganti krim malam ttp gk ngefek. Nyoba reglow dan udah hmpir 1 bln dipake kulit makin membaik, blm yg cerah bgt tp udh gk sekusam kmrn. Moga bisa makin cerah dan repurchase trs deh', array['https://down-id.img.susercontent.com/file/id-11134103-8224y-mg0msnuw5xcc6f']::text[], 'shopee:77003719074', E'2025-10-19T09:31:15Z'),
  ('24610536800', E'm******a', 5, E'Alhamdulillah paket sampe juga. Barang original, harga lumayan murcee, sesuai pesanan, tidak ada yang kurang. Mantap, makasih. .', array['https://down-id.img.susercontent.com/file/id-11134103-7ras8-m3vwh3f7onj15a']::text[], 'shopee:23261397291', E'2024-12-17T09:20:21Z'),
  ('24610536800', E'a*****a', 5, E'Bismillah, semoga cocok ya di wajahku yg udah lama gapernah coba krim krim wajah ini.. pas order ke 2 klo cocok dikirim foto before afternya ya 🤭', array['https://down-id.img.susercontent.com/file/id-11134103-7rasd-m27v337egjy18e']::text[], 'shopee:17857262447', E'2024-11-05T07:46:54Z'),
  ('24610536800', E'r*****n', 5, E'Kenyamanan:sangat cocok
Performa:sangat bagus
Manfaat:mengatasi kulit kering dan flek hitam

Baru pakai yg ke 2x nya, tapi dr pertama pakai udah cocok banget..', array['https://down-id.img.susercontent.com/file/id-11134103-7rasm-m3egkt3p0tp40b']::text[], 'shopee:20552692890', E'2024-12-05T04:04:15Z'),
  ('24610536800', E'n*****4', 5, E'Tekstur:lembut
Kenyamanan:nyaman
Performa:baik

Dapet harga terjangkau dan rekomendasi banget
Terimakasih saya puas', array['https://down-id.img.susercontent.com/file/id-11134103-7rasj-m5qihex880yw64']::text[], 'shopee:29950498903', E'2025-02-02T01:25:06Z'),
  ('24610536800', E'a*****8', 4, E'Kenyamanan:oke
Performa:bagus
Manfaat:mencerahkan

barangnya sudah datang kemarin maaf telat untuk menilainya', array['https://down-id.img.susercontent.com/file/id-11134103-7rasg-m2ckxjvkl956be']::text[], 'shopee:18035707228', E'2024-11-08T15:10:49Z'),
  ('24610536800', E'l**********n', 5, E'tekstur krim:lembut dan mudah diserap oleh kulit
hasil mencerahkan:wajah terasa lebih cerah dan glowing
tidak lengket:tidak lengket dan nyaman diwajah', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mvvok9yup153e1']::text[], 'shopee:118907864117', E'2026-11-23T11:18:10Z'),
  ('24610536800', E'a*****.', 5, E'Tekstur:perfect sekali bagus
Kenyamanan:nyaman digunakan untuk kulit
Keaslian:asli dan keren', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkc-mav5frv3gno927', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk5-mav5frv3gnc476', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk8-mav5frv3i28pe1']::text[], 'shopee:47997234678', E'2025-06-11T10:08:00Z'),
  ('24610536800', E's*****y', 5, E'Tekstur:lembut mudah meresap
Kenyamanan:nyaman dipake
Fungsi:buat cerahan aja muka, tapi kayanya klo utk memudarkan kurang ya, krn udh repurches 3x wajah jd lebih cerah dan bersih aja, flek nya ada, menyamarkan sedikit tp mgkn klo dipke terus²N bisa mudar bgt kali ya?', array[]::text[], 'shopee:99087460654', E'2026-05-25T09:25:59Z'),
  ('24610536800', E'a*****r', 5, E'semoga bener2 ori.. sempet berhenti pakai karena kantong kering.. dan bisa beli lagi', array['https://down-id.img.susercontent.com/file/id-11134103-7rasa-m20obaca7xyg81', 'https://down-id.img.susercontent.com/file/id-11134103-7ras9-m20obaca9ciw5a']::text[], 'shopee:17633345437', E'2024-10-31T06:57:00Z'),
  ('24610536800', E'm****************i', 5, E'Tekstur:lembut dan mudah menyerap dikulit
Kenyamanan:nyaman dipakai
Fungsi:setelah pemakaian rutin wajah menjadi lebih bersih dan flek hitam lumayan memudar

Pengemasannya juga rapi jadi aman', array['https://down-id.img.susercontent.com/file/id-11134103-822wh-moyyf6h2dnv36f', 'https://down-id.img.susercontent.com/file/id-11134103-822wj-moyyf6h2f2fjb1']::text[], 'shopee:99243465470', E'2026-06-02T05:00:00Z'),
  ('24610536800', E's*********5', 5, E'Tekstur:ringan dan gampang menyerap
Kenyamanan:nyaman
Performa:bagus

Pembelian yang kedua kalinya, yang pertama belum habis sisa dikit, hasilnya udah keliatan, luv banget 🥰', array['https://down-id.img.susercontent.com/file/id-11134103-7rasm-m4ac4gp2uke227']::text[], 'shopee:25456800240', E'2024-12-27T12:06:42Z'),
  ('24610536800', E'n********6', 5, E'Barang datang dalam keadaan baik, barang sesuai pesanan, packing aman, pengiriman standar', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0s-mbdzwws56xg68e']::text[], 'shopee:53347268443', E'2025-06-24T15:01:44Z'),
  ('24610536800', E'd*****0', 5, E'Tekstur:nyaman
Kenyamanan:dingin
Performa:ok

Barangnya sudah sampe kemasan aman barang sesuai yang dipesan meski dapatnya masih kemasan lama..pembelian kedua smoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk3-m6dab58gf47qc9']::text[], 'shopee:31218214162', E'2025-02-18T00:22:01Z'),
  ('24610536800', E'o*****3', 5, E'tekstur krim:tekstur lembut mudah meresap
hasil mencerahkan:wajah menjadi cerah
tidak lengket:tidak lengket di kulit', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-mvn2ijj4ymtm49']::text[], 'shopee:118366873450', E'2026-11-17T10:29:42Z'),
  ('24610536800', E'd*******4', 5, E'Pesanan sampai
Packing rapi dan aman
Cocok sm produk nya
next order lagi klu udh habis', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0p-mcne7fwdou2f0f']::text[], 'shopee:63602334750', E'2025-07-26T12:45:19Z'),
  ('24610536800', E'e*****i', 5, E'sudah pakai ini beberapa kali hasilnya bagus Alhamdulillah cocok ya packaging aman terimakasih seller', array['https://down-id.img.susercontent.com/file/id-11134103-8224w-mh16c91o2e4p3c']::text[], 'shopee:78910876944', E'2025-11-13T23:31:54Z'),
  ('24610536800', E'a*****3', 5, E'Tekstur:oke
Kenyamanan:oke
Performa:oke

Alhamdulillah paketnya dateng dengan capet, pembelian kedua dengan kemasan yang berbeda', array['https://down-id.img.susercontent.com/file/id-11134103-7rasf-m5v5zd18nkeucc']::text[], 'shopee:30101106879', E'2025-02-05T07:41:04Z'),
  ('24610536800', E'd*******4', 5, E'Pesanan sampai 
Packing rapi dan aman 
Udah cocok pake produk ini', array['https://down-id.img.susercontent.com/file/id-11134103-8224q-mj2s9ihuups5c4']::text[], 'shopee:84109890528', E'2026-01-04T13:14:02Z'),
  ('24610536800', E'r************a', 5, E'Kenyamanan:nyaman dipakai
Performa:baik
Manfaat:untuk mencerahkan wajah

Thx seller, repeat again￼', array['https://down-id.img.susercontent.com/file/id-11134103-7rash-m2kxas0q0kwhbb']::text[], 'shopee:18394107602', E'2024-11-14T12:37:07Z'),
  ('24610536800', E'n**************i', 5, E'Tekstur:tekstur lembut
Aroma:wangi segar tahan lama
Kenyamanan:cocok buat kulit ku

Alhamdulillah cocok', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mkqpfm26i0avcd']::text[], 'shopee:88875766317', E'2026-02-15T13:02:48Z'),
  ('24610536800', E's**********a', 5, E'Pengalaman Penggunaan:hasil pngunaan 2 produk bangus kulit lmbut noda hitam mulai berkurang.', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mtv2n2bqvx8lab']::text[], 'shopee:112346132674', E'2026-10-03T14:21:48Z'),
  ('24610536800', E'a*****6', 5, E'Kenyamanan:Belom dicoba semoga cocok

Baru x ini pesen dishopee pengiriman lamaaaaa bgt pesen dari tgl 15 baru sampe tgl 20. Pdhl perkiran sampe tgl 17_18.', array['https://down-id.img.susercontent.com/file/id-11134103-7rasg-m59jd6esqf199c', 'https://down-id.img.susercontent.com/file/id-11134103-7rasf-m59jd6esqf4m5d']::text[], 'shopee:29194279252', E'2025-01-21T04:03:03Z'),
  ('24610536800', E'f********************g', 5, E'Kenyamanan:belum dicoba semoga cocok
Performa:bagus
Manfaat:untuk bekas jerawat katanya

Semoga cocok ya Allaah', array['https://down-id.img.susercontent.com/file/id-11134103-7rask-m2c8jhxfdi7710']::text[], 'shopee:18031591036', E'2024-11-08T09:20:13Z'),
  ('24610536800', E'm********a', 5, E'Tekstur:ringan di wajah & finishnya matte

Aq yg sring berganti ganti skincare ,smga pakai produk ini cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mr2876981iiu63']::text[], 'shopee:105072675678', E'2026-07-24T22:37:56Z'),
  ('24610536800', E'w*****p', 5, E'Tekstur:lembut
Aroma:wangi
Kenyamanan:nyaman di kulit', array['https://down-id.img.susercontent.com/file/id-11134103-8224q-mk99utj8vkzn9d', 'https://down-id.img.susercontent.com/file/id-11134103-8224p-mk99utjbnbb64a', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mk99utjbq4g277']::text[], 'shopee:87474454467', E'2026-02-03T07:46:30Z'),
  ('22711607802', E'k******6', 5, E'Tekstur:lembut
Aroma:wangi
Keaslian:asli

Harga worth it dan cocok untuk pemula yg mempunyai
masalah kulit wajah kusam dan susah cerah/putih
Tekstur: tidak terlalu cair dan pas tekstur nya
Efek: First time beli ku kira ngga cocok ternyata kurang dari
7 hari bisa mencerahkan wajah+glowing dengan pemakaian
teratur komedo hilang, flek hitam juga memudar
Kenyamanan: sangat nyaman dan terasa dingin saat di oles
di kulit wajah, tidak membuat iritasi/kemerahan saat siang
hari', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mjjxarjspbsw95', 'https://down-id.img.susercontent.com/file/id-11134103-8224w-mjjxarjsqqdc76']::text[], 'shopee:85547043177', E'2026-01-16T13:35:58Z'),
  ('22711607802', E'l************i', 5, E'Kenyamanan:facial wash ini nyaman dan tidak membuat iritasi
Tekstur:tekstur gel yang lembut', array['https://down-id.img.susercontent.com/file/id-11134103-822wr-mmpv3vio0yrn7a', 'https://down-id.img.susercontent.com/file/id-11134103-822wq-mmpv3vio2dc356']::text[], 'shopee:94901929835', E'2026-04-06T09:31:53Z'),
  ('22711607802', E'l*****a', 5, E'Kenyamanan:Saya merasa facial wash ini nyaman dan tidak membuat iritasi
Tekstur:Teksturnya gel yang lembut dan mudah menyerap tanpa lengket

Cocok banget di kulit ga bikin kulit ketarik', array[]::text[], 'shopee:95784147921', E'2026-04-15T02:27:19Z'),
  ('22711607802', E'm*****6', 5, E'Tekstur:lembut, halus
Aroma:wangi menyegarkan
Keaslian:original

Pake ini kulit wajah jadi kenyal, lembut, halus, bersih bagus deh menurutku', array['https://down-id.img.susercontent.com/file/id-11134103-8224r-mgq5jkwbev4c22', 'https://down-id.img.susercontent.com/file/id-11134103-8224s-mgq5jkwb280979', 'https://down-id.img.susercontent.com/file/id-11134103-82252-mgq5jkwb3mkp72', 'https://down-id.img.susercontent.com/file/id-11134103-8224v-mgq5jkwb515564']::text[], 'shopee:78396529641', E'2025-11-06T06:14:04Z'),
  ('22711607802', E'e*********6', 5, E'Kenyamanan:facial wash sangat nyaman jika dipakai dan tidak menyebabkan iritasi
Tekstur:teksturnya halus dan tidak lengket saat dipakai

Terimakasih seller, paketnya mendarat dengan aman, barangnya juga sesuai dengan yang digambar 👍👍', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-msy50eqxxb7rf5']::text[], 'shopee:109206212025', E'2026-09-10T12:34:59Z'),
  ('22711607802', E'd*****6', 5, E'Aroma:wangi soft
Keaslian:asli
Kenyamanan:nyaman

Sudah pakai rangkaian reglow yang lain mulai dari facial wash, krim pagi+malam dan agne gel nya juga alhamdulillah aman. Sukaaa, kemasan bagus aman bgt, teksturnya lembut wangi gampang menyerap dan gak lengket gak licin juga buat facial washnya makanya repeat order.. Sekarang nyobain sunscreen nya juga, semoga cocok jugaa.. 
Adminnya gercep ramah tanya cara pakai juga dikasih taunya detail. Kurir ramah, pengiriman nya juga sangat cepat. Kemarin order hari ini sampe. Makasiihhh reglow sukses.. Ditunggu orderan yg 1 lagi sampe ya miinn hehe', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk4-m6qo3v387jhd72']::text[], 'shopee:31694210034', E'2025-02-27T09:32:55Z'),
  ('22711607802', E'm********2', 5, E'Kemasan:kemasan aman anti tumpah di bawa pergi aman
Wangi:wanginya sof enak di muka
Tips Pengguna:gunakan 2 kali sehari pagi dan malam hari sebelum tidur cuci muka dulu ambil produk jangan terlalu banyak secukupnya aja aku biasanya 2 kali pam aja udah cukup', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-mtc3bp4tdvye67', 'https://down-id.img.susercontent.com/file/id-11134103-81ztg-mtc3bp4vrklgab', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mtc3bp4tyygxe7', 'https://down-id.img.susercontent.com/file/id-11134103-81ztg-mtc3bp4z5s09e0', 'https://down-id.img.susercontent.com/file/id-11134103-81ztf-mtc3bp4ttc7a0d']::text[], 'shopee:110515587719', E'2026-09-20T07:12:39Z'),
  ('22711607802', E'a*****t', 5, E'Kenyamanan:Wajah bersih dan tidak ada rasa kulit tertarik setelah pemakaian
Tekstur:Lembut dan mudah menyerap

Kandungan centellanya betul-betul menenangkan kulit sehingga cocok untuk kulit yang mudah kemerahan', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-ms13knon10jq49', 'https://down-id.img.susercontent.com/file/id-11134103-81zth-ms13knon2f4612']::text[], 'shopee:107195298767', E'2026-08-18T09:03:24Z'),
  ('22711607802', E'i*****s', 5, E'Tekstur:bagus
Aroma:harum
Keaslian:asli

orderan kedua kalinya,alhamdulillah cocok sama produk ini,teksturnya bagus,meresap dengan baik di kulit,next bisa order lagi,hasilnya memuaskan,thanks seller

next bisa coba produk reglow lainnya...', array['https://down-id.img.susercontent.com/file/id-11134103-8224t-mg7sbil7bm6jd4']::text[], 'shopee:77425237252', E'2025-10-24T09:25:29Z'),
  ('22711607802', E'p**********4', 5, E'Kenyamanan:terasa nyaman saat dipakai
Tekstur:gel yg dingin dan lembut

Barangnya bagus, kali ini dapat harga diskon yg super murah. Tapi kualitasnya juga bgus. Kemasan rapi. Cocok di kulit saya', array['https://down-id.img.susercontent.com/file/id-11134103-822wn-mnjjjtn6rzsxb5']::text[], 'shopee:97178758638', E'2026-04-27T04:39:20Z'),
  ('22711607802', E'a************y', 5, E'Tekstur:cair
Aroma:harum
Keaslian:oriii

Udah langgeng langganan skincare ini. Cocok & alami. Makasih seller emang best seller. Promo in yaaa', array['https://down-id.img.susercontent.com/file/id-11134103-8224z-mkz3ijjano5ibe', 'https://down-id.img.susercontent.com/file/id-11134103-82250-mkz3ijjap2py6b', 'https://down-id.img.susercontent.com/file/id-11134103-8224q-mkz3ijjaqhae4c', 'https://down-id.img.susercontent.com/file/id-11134103-82250-mkz3ijjarvuu7d', 'https://down-id.img.susercontent.com/file/id-11134103-8224z-mkz3ijjatafa09']::text[], 'shopee:89526102481', E'2026-02-21T09:57:32Z'),
  ('22711607802', E'y*****4', 5, E'Kenyamanan:nyaman tidak menyebabkan iritasi
Tekstur:halus di wajah

Alhamdulillah... 
Barang sudah sampai dengan selamat
Sudah diterima dengan baik
Seller ramah
Toko amanah
Terimakasih 
Semoga langganan
Semoga berkah untuk kita semua
Aamiin...', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mqez1na4en0i6f']::text[], 'shopee:103978042400', E'2026-07-08T15:40:40Z'),
  ('22711607802', E'm********2', 5, E'Kenyamanan:nyaman di gunakan tidak bikin ketarik di wajah busa tidak melimpah
Tekstur:gel lembut di wajah

Udah langganan sama reglow produk nya bagus', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mpagxdbcvfgg00', 'https://down-id.img.susercontent.com/file/id-11134103-822wh-mpagxdbcwu0w06', 'https://down-id.img.susercontent.com/file/id-11134103-822wr-mpagxdbcy8lccd', 'https://down-id.img.susercontent.com/file/id-11134103-822wk-mpagxdbczn5sa3', 'https://down-id.img.susercontent.com/file/id-11134103-822wn-mpagxdbd11q80e']::text[], 'shopee:100223118002', E'2026-06-10T06:36:16Z'),
  ('22711607802', E'a********7', 5, E'Pemakaian:wangi enak di pakai
Kualitas:bagus', array['https://down-id.img.susercontent.com/file/id-11134103-7r98u-lyt25e6q7zkua9', 'https://down-id.img.susercontent.com/file/id-11134103-7r98t-lyt25e6q7z9h6d', 'https://down-id.img.susercontent.com/file/id-11134103-7r992-lyt25e7a9zh7ea']::text[], 'shopee:16142140264', E'2024-08-11T06:48:52Z'),
  ('22711607802', E'i**********9', 5, E'Aroma:wanginya enak
Keaslian:produk autentik
Tekstur:lembut

Bagus banget produknya,biasa pakai benings sekarang tiba” mau coba reglow dan emang sebagus itu,wanginya seger” enak gituu,bakal betah di reglow ni spertinya', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk1-m7d50g6dz3t2eb']::text[], 'shopee:32993830944', E'2025-03-15T03:15:47Z'),
  ('22711607802', E's********g', 5, E'Aroma:tidak bay
Keaslian:ori
Tekstur:creamy

Cepet sampai nya barang original..wajah mulai tampak bersih stelah habis pemakaian satu pot...semiga aja terus membaik dan cocok selalu
Mkasih seller', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkd-m7600ikre7qlb7', 'https://down-id.img.susercontent.com/file/id-11134103-7rbka-m7600ikrbejw2f']::text[], 'shopee:32529689364', E'2025-03-10T03:10:08Z'),
  ('22711607802', E'e*****d', 5, E'Pengalaman Penggunaan:sudah lebih dari 2 tahun memakai reglow
Manfaat:membersihkan wajah
Wangi:harum

alhamdulillah paket sampai sesuai alamat dengan baik. dan packing aman. terimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-8224q-mkc585rgwrno80']::text[], 'shopee:87579229418', E'2026-02-05T07:59:50Z'),
  ('22711607802', E'n*****h', 5, E'Keaslian:ori soalnya di official store wkwk

lucuu bgt packaging produknya ganti, jadi lebih higienis jugaakk', array['https://down-id.img.susercontent.com/file/id-11134103-7rasl-m5odebnminiw7d']::text[], 'shopee:29763346287', E'2025-01-31T13:26:54Z'),
  ('22711607802', E'n*****2', 5, E'Tekstur:lembut dikulit
Aroma:harum
Keaslian:ori

Alhamdulillah. Sudah pemakaian yg ke sekian kalinya.. Cocok', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mhbvdpnf48p428']::text[], 'shopee:79455896494', E'2025-11-21T11:29:59Z'),
  ('22711607802', E't*****d', 5, E'Tekstur:Jell
Aroma:aroma sabun
Keaslian:Autentik

Tekstur nya gell,  gantle, setelah pemakaian gak bikin ketarik muka. Dan qw uda di 4 botol pemakaian ini, cocok di kulitku yang kering ini', array['https://down-id.img.susercontent.com/file/id-11134103-8224y-mjigcwkl2s5hb3', 'https://down-id.img.susercontent.com/file/id-11134103-82252-mjigcwklgttv04', 'https://down-id.img.susercontent.com/file/id-11134103-8224s-mjigcwkli8ebfa']::text[], 'shopee:85386681447', E'2026-01-15T12:57:37Z'),
  ('22711607802', E'z*****l', 5, E'Kenyamanan:nyaman, ringan
Tekstur:gel halus

Sudah setia dengan reglow sejak hamil sampai sekarang anak 3 thn', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-msrwpqrihki120', 'https://down-id.img.susercontent.com/file/id-11134103-81ztf-msrwpqriiz2h6c']::text[], 'shopee:108646478014', E'2026-09-06T03:54:01Z'),
  ('22711607802', E'i*****7', 5, E'Kemasan:rapi tapi dus bagian luar penyok
Tips Pengguna:2x sehari pagi dan sore
Manfaat:insyaallah membuat kulit sehat lembut dan cantik hehe

Terima kasih reglow saya sudah pakai untuk yg ke 2x nya dlm jarak waktu yg berjauhan karna ini awet sii', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-mu71qarkpbt629']::text[], 'shopee:113556939928', E'2026-10-11T23:44:54Z'),
  ('22711607802', E'p*********s', 5, E'Kenyamanan:bersih di wajah seger
Tekstur:gel

Enak di pakai sabun reglow', array['https://down-id.img.susercontent.com/file/id-11134103-822ws-motrnu2tgp3g1d']::text[], 'shopee:99183982111', E'2026-05-29T13:41:39Z'),
  ('22711607802', E'm********2', 5, E'Kenyamanan:wajah jadi bersih lembab lembut  dan tidak ada rasa ketarik setelah cuci muka
Tekstur:cair', array['https://down-id.img.susercontent.com/file/id-11134103-82250-ml5oy7srjwul4e', 'https://down-id.img.susercontent.com/file/id-11134103-82252-ml5oy7srlbf148']::text[], 'shopee:90043422405', E'2026-02-26T00:52:03Z'),
  ('22711607802', E'h*********n', 5, E'Tekstur:suka sama tekstur nya
Aroma:wanginya natural
Keaslian:original

Udah lama kali make ini jadi bagus donk', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mkw7aez93m6cde', 'https://down-id.img.susercontent.com/file/id-11134103-8224p-mkw7ahupj01y91', 'https://down-id.img.susercontent.com/file/id-11134103-8224x-mkw7al7f61hc2d', 'https://down-id.img.susercontent.com/file/id-11134103-8224t-mkw7apvuy1vq47', 'https://down-id.img.susercontent.com/file/id-11134103-8224v-mkw7au2980zm91']::text[], 'shopee:89320473516', E'2026-02-19T09:16:55Z'),
  ('22711607802', E'n*********3', 5, E'Kenyamanan:nyaman,lembut
Tekstur:gel

Nyaman dipakai...packing super aman..jangan khawatir takut bocor.. terimakasih..', array['https://down-id.img.susercontent.com/file/id-11134103-822wp-mowbf888x53g60']::text[], 'shopee:99206136846', E'2026-05-31T08:37:10Z'),
  ('22711607802', E'l*****l', 5, E'Kenyamanan:Nyaman dioleskan untuk penggunaan sehari-hari
Tekstur:lembut dan dingin di wajah

Pembersih wajah sekaligus vitamin untuk kesehatan wajah', array['https://down-id.img.susercontent.com/file/id-11134103-822wn-mo0jlkt7vocle0', 'https://down-id.img.susercontent.com/file/id-11134103-822wu-mo0jm096z3sw86']::text[], 'shopee:97750268649', E'2026-05-09T02:19:08Z'),
  ('22711607802', E'm********0', 5, E'Kenyamanan:saya merasa facial Washington ini nyaman dn tidak membuat iritasi', array['https://down-id.img.susercontent.com/file/id-11134103-822wr-mmt1p7p1j7600c']::text[], 'shopee:95139254777', E'2026-04-08T14:55:24Z'),
  ('22711607802', E'2*******.', 5, E'Keaslian:asli
Pemakaian:baik
Kenyamanan:sangat nyaman

Produk ori 100% , sudah berlangganan memakai reglow dan alhamdulillah cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7ras8-m3lpy0t9r2sae6']::text[], 'shopee:21449447321', E'2024-12-10T06:08:48Z'),
  ('22711607802', E'm*****7', 5, E'Semoga cocok dg ini, dan membantuk kulit yg kering. Thank you seller paket sampai dg aman..👍👍', array['https://down-id.img.susercontent.com/file/id-11134103-7r98s-lzhnpcpzp99k3a', 'https://down-id.img.susercontent.com/file/id-11134103-7r992-lzhnr3qjg3q616']::text[], 'shopee:16331177357', E'2024-08-28T12:29:06Z'),
  ('22711607802', E'1****************y', 5, E'Kenyamanan:nyaman
Tekstur:gel ringan

Pengirima standart, sesuai sama yang dipesan juga', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mrwhq0j7xlvla7', 'https://down-id.img.susercontent.com/file/id-11134103-81zto-mrwid6skm9za47']::text[], 'shopee:107135712466', E'2026-08-15T03:49:20Z'),
  ('22711607802', E'l*****u', 5, E'Tekstur:lembut d muka tektsur gel

Alhamdulillah paket facial wash sudah sampai makasih reglow 🤩👍😍', array['https://down-id.img.susercontent.com/file/id-11134103-822wh-mmfjexoiavibc7']::text[], 'shopee:93897796841', E'2026-03-30T03:44:54Z'),
  ('22711607802', E'a*****3', 5, E'Kenyamanan:enak nyaman ga ada rasa ketarik afternya
Tekstur:gel wanginya jugaa ga menyengat', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-msf23i60bocl91']::text[], 'shopee:107665868704', E'2026-08-28T03:43:13Z'),
  ('22711607802', E'd**************************s', 5, E'Keaslian:asli
Pemakaian:enak lembut diwajah
Kenyamanan:sangat nyaman', array['https://down-id.img.susercontent.com/file/id-11134103-7rasd-m2uut7pug23k67', 'https://down-id.img.susercontent.com/file/id-11134103-7rase-m2uut7pun2xs5e']::text[], 'shopee:19478051865', E'2024-11-21T10:31:11Z'),
  ('22711607802', E'2*****8', 5, E'Kenyamanan:nyaman banget
Tekstur:gel terasa dingin dan lembab di kulit wajah pokoknya cocok

Terima kasih buat seller toko dan semua yang terkait, sukses selalu untuk semuanya.', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mq4o0rdtul8vc2']::text[], 'shopee:102947771058', E'2026-07-01T10:22:03Z'),
  ('22711607802', E'v***********s', 5, E'Dapat harga murce untuk pembelian pertama. Ini official shopnya, murah dan udah pasti original. Aku udah pakai 4 tahun dan kulitku Alhamdulillah membaik setelah jadi acne fighter pas zaman covid. Semoga selalu amana reglow:)', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-moxv0jg6t8ul00']::text[], 'shopee:99228945202', E'2026-06-01T10:34:00Z'),
  ('22711607802', E'i*****2', 5, E'Terimakasih paketnya sudah sampai dengan aman 👍🏻 produknya original dan sesuai, bagus untuk semua jenis kulit. Untuk yg pemula sangat cocok pakai Reglow 🥰', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mejj2beqvmypdf', 'https://down-id.img.susercontent.com/file/id-11134103-81ztj-mejj2beqx1j5bb', 'https://down-id.img.susercontent.com/file/id-11134103-81ztd-mejj2beqzuo1b0']::text[], 'shopee:72858112102', E'2025-09-12T04:07:18Z'),
  ('22711607802', E's*********1', 5, E'Kenyamanan:tidak lengket saat pemakaian juga terasa bersih
Tekstur:ringan di wajah', array['https://down-id.img.susercontent.com/file/id-11134103-822wi-mlfm9ducxzwj71', 'https://down-id.img.susercontent.com/file/id-11134103-822wt-mlfm9duczegz87']::text[], 'shopee:90876373552', E'2026-03-04T23:45:44Z'),
  ('22711607802', E'z*****a', 5, E'Kenyamanan:nyaman
Tekstur:gel tanpa scrub

Termurah seh d toko ini, dapet disc banyak, pengiriman cepat', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-mrgpdcmpik9299', 'https://down-id.img.susercontent.com/file/id-11134103-81ztc-mrgpdcmzte6858']::text[], 'shopee:106365536649', E'2026-08-04T02:04:34Z'),
  ('22711607802', E'd*************6', 5, E'Tips Pengguna:cuci muka dengan air lalu pakai facial ke muka supaya bersih
Pengalaman Penggunaan:teksturnya lembut dimuka cocok untuk muka sensitif
Wangi:wangi tumbuhan', array['https://down-id.img.susercontent.com/file/id-11134103-81ztm-mukl0zb5gd8l11']::text[], 'shopee:114877686995', E'2026-10-21T11:20:07Z'),
  ('22711607802', E'd*****e', 5, E'Keaslian:asli
Pemakaian:pas
Kenyamanan:nyaman dipakai

Expired masih lama..unik isi facial washnya😍 packing aman rapih thanks yaa', array['https://down-id.img.susercontent.com/file/id-11134103-7rasm-m3g6qxckwkir25']::text[], 'shopee:20970282330', E'2024-12-06T09:11:32Z'),
  ('22711607802', E'd*****6', 5, E'Tekstur:lembut
Aroma:harum
Keaslian:asli

Alhamdulillah sudah langganan sama toko ini barang datang dengan selamat dan selalu amanah', array['https://down-id.img.susercontent.com/file/id-11134103-8224t-miua8hwfnvuu2f']::text[], 'shopee:83410674602', E'2025-12-29T14:19:37Z'),
  ('22711607802', E'c********1', 5, E'Tekstur:lembut
Aroma:soft
Keaslian:asli

Packing rapi dan aman 
Exp produk masih panjang', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mks3oieszj7r70', 'https://down-id.img.susercontent.com/file/id-11134103-8224r-mks3oietq80265']::text[], 'shopee:88933158563', E'2026-02-16T12:18:52Z'),
  ('22711607802', E'h******8', 5, E'Wangi:menyegarkan
Profil Kecantikan:up to normal skin
Pengalaman Penggunaan:Alhamdulillah udh langganan dsini

Pake reglow udh 4 th , Alhamdulillah, gak instan TPI enak aja dikulitku yg oily', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-mttfntci69kwe0', 'https://down-id.img.susercontent.com/file/id-11134103-81ztf-mttfntci7o5c8d']::text[], 'shopee:112134467663', E'2026-10-02T10:53:05Z'),
  ('22711607802', E'y*****z', 5, E'Pertama kali beli , semoga cocok
Pengemasan aman banget, pengiriman juga cepat
Seller sat set', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0g-mcegh5h9kxa369', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0n-mcegh5h9mbuj19']::text[], 'shopee:61872475376', E'2025-07-20T04:11:12Z'),
  ('22711607802', E'o***************2', 5, E'Aroma:menyengarkan
Keaslian:original
Kenyamanan:nyaman dkulit

Paket udah dterima td maksih ya kurir sama tokonya amanah
Selalu setia pale reglow jd blm bisa ganti taw coba ke yg lain, udah gitu halal lagi reglow ini makanya suka pake produk ini, makasih ya facial wash nya dapet kemasan baru meskipun yg cream siang malam nya dapet yg lama dan sesikit kecewa menyedalkan karna isinya beda gram lbh babyak yg baru.. Kl harga kayanya sama', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk3-m6c80b3dv7vh9b', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk8-m6c80b3dwmfx8e', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk1-m6c80b3dy10d4e', 'https://down-id.img.susercontent.com/file/id-11134103-7rbkb-m6c80b3e0u5988']::text[], 'shopee:31166829290', E'2025-02-17T06:41:07Z'),
  ('22711607802', E'd*****i', 5, E'Kenyamanan:nyaman

Udah pake re glow udah lama bgt ... Sudah lebih dari 3 tahun', array['https://down-id.img.susercontent.com/file/id-11134103-822wn-mosrnm3iornk11']::text[], 'shopee:99170033936', E'2026-05-28T20:55:15Z'),
  ('22711607802', E'y************4', 5, E'Kenyamanan:produknya oke banget

Recomended sekali beli di toko ini produknya selalu bagus, sudah sering beli dan pengirimannya cepet bnget', array['https://down-id.img.susercontent.com/file/id-11134103-822wm-mos7wikhacr0e8', 'https://down-id.img.susercontent.com/file/id-11134103-822wp-mos7wikirqbv52']::text[], 'shopee:99163897048', E'2026-05-28T11:41:55Z'),
  ('22711607802', E'a*****z', 5, E'Tekstur:menyenangkan dan memuaskan
Aroma:memiliki wangi yang enak dan tahan lama
Keaslian:produk autentik

Barang sesuai pesanan, sehari langsung sampe, beli yg kedua kalinya Alhamdulillah hasilnya bagus', array['https://down-id.img.susercontent.com/file/id-11134103-8224r-mhbvbwrn4weh09', 'https://down-id.img.susercontent.com/file/id-11134103-8224p-mhbvbejtz2ff1c']::text[], 'shopee:79455635445', E'2025-11-21T11:20:47Z'),
  ('22711607802', E'a************y', 5, E'Tekstur:lembut busa sedikit
Aroma:harum
Keaslian:ori

Sudah langganan karena cocok di wajah. Thanks seller.', array['https://down-id.img.susercontent.com/file/id-11134103-8224x-mgcc5oqmhyq6f7', 'https://down-id.img.susercontent.com/file/id-11134103-82251-mgcc5oqid2j378', 'https://down-id.img.susercontent.com/file/id-11134103-8224z-mgcc5oqieh3j38', 'https://down-id.img.susercontent.com/file/id-11134103-8224w-mgcc5oqifvnz31']::text[], 'shopee:77690537329', E'2025-10-27T13:51:45Z'),
  ('22711607802', E'a********a', 5, E'tekstur gel:Gel lembut
kelembapan kulit:Lembab enakeun
kenyamanan dan tidak iritasi:Nyaman ga bikin iritasi

Udh mke dari semenjak ganti skincare ini g perna ganti sabun muka lagi makenya irit banget karna licin d muka pas d pke tp ccok mantapp', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mvenkl1o5jwl45', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-mvenkl1o6yh17f']::text[], 'shopee:117571485761', E'2026-11-11T13:11:58Z'),
  ('22711607802', E'h*****s', 5, E'tekstur gel:Cair dan lembut
kelembapan kulit:Kulit lembap dan terhidrasi dg baik
kenyamanan dan tidak iritasi:nyaman dan tanpa iritasi

Produk dari Reglow sudah saya gunakan lama, sehingga efek yg diberikan juga dapat dirasakan dan tentunya aman karena sudah BPOM', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mviqbeu6emmb8e']::text[], 'shopee:118037782975', E'2026-11-14T09:31:31Z'),
  ('22711607802', E'l************i', 5, E'kelembapan kulit:setelah pemakaian kulit terasa lembut
aroma:wangi dan menyegarkan saat dipakai
tekstur gel:tekstur gel.yang lembut', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-mw1foadvrgn45a', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mw1foadvsv7kd8']::text[], 'shopee:119305828917', E'2026-11-27T12:36:07Z'),
  ('22711607802', E'd**********6', 5, E'Tips Pengguna:gunakan 2x sehari
Pengalaman Penggunaan:saya sudah 1 th
Kemasan:keren

Alhamdulillah cocok di kulit saya, dengan type kulit normal,', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mvvh1vsky4ncc7']::text[], 'shopee:118901383377', E'2026-11-23T07:48:11Z'),
  ('22711607802', E'd*****7', 5, E'Aroma:harum
Keaslian:asli
Kenyamanan:sangat nyaman saat di gunakan di kulit. Lembut dan halus

Botol kedua. Packaging baru', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk0-m71rejkqh4c423', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk9-m71rexbghdf8ee']::text[], 'shopee:32343979027', E'2025-03-07T03:54:39Z'),
  ('22711607802', E's*************l', 5, E'Tekstur:nyaman
Aroma:wangi
Keaslian:asli

Barang sesuai dan Alhamdulillah cocok.next order lagi...pake reglow wajahq bersih dan jarang jerawatan.makasih kak...', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk4-matps75ta07m1a', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk1-matps75tbes29b', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk7-matps75sys66f7', 'https://down-id.img.susercontent.com/file/id-11134103-7rbkc-matps75t06qmb9']::text[], 'shopee:47804730751', E'2025-06-10T10:08:46Z'),
  ('22711607802', E't*****9', 5, E'Tekstur:Sangat menyenangkan
Aroma:Harum
Keaslian:Original

Sudah langganan di toko ini Alhamdulillah selalu amanah ❤️❤️❤️ pake ini itu ada perubahannya cuma agak lama tapi bagus bangettt bangett', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mi8vdd1061ae02']::text[], 'shopee:81712031725', E'2025-12-14T14:15:51Z'),
  ('22711607802', E'a********n', 5, E'Pengalaman Penggunaan:cepat sampai
Profil Kecantikan:30 keatas

Barangnya bagus dan recomended...byk manfaatnya dan akan jdi langganan', array['https://down-id.img.susercontent.com/file/id-11134103-8224o-mkia1gq97ocja0', 'https://down-id.img.susercontent.com/file/id-11134103-82252-mkia1gq992wzea', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mkia1gq9ahhf1c']::text[], 'shopee:88192225277', E'2026-02-09T15:15:58Z'),
  ('22711607802', E'e*********r', 5, E'Kenyamanan:udah 4 tahun pakai rangkaian skincare reqlow ini cocok untuk semua jenis kulit', array['https://down-id.img.susercontent.com/file/id-11134103-822wt-mpnjvrg6zx1p0e']::text[], 'shopee:101233630323', E'2026-06-19T10:34:41Z'),
  ('22711607802', E's*********2', 5, E'Aku cocok sih pakai ini udh sekitar 7 bulanan. Rangkaian skincare dr Reglow emang bagus. Jerawat cuma sehari hempas dan ga ada bekasnya. Keren Reglow. Sukses terus yaa.', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkc-maqsy4jvanqwb8', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk4-maqsy4jvc2bccb']::text[], 'shopee:47404988754', E'2025-06-08T09:03:51Z'),
  ('22711607802', E'e*********r', 5, E'Tekstur:seperti gel tpi ada bau
Aroma:tidak ada
Keaslian:ori 100 persen

Baru kali ini beli sabun nya reqlow 
Karena mahal
Heheh, nunggu gajian dulu', array['https://down-id.img.susercontent.com/file/id-11134103-8224r-mkympsisb30h1f']::text[], 'shopee:89456592875', E'2026-02-21T02:07:30Z'),
  ('22711607802', E'e******p', 5, E'Kenyamanan:nyaman
Tekstur:lembut

Sabun baunya enak, sdh habis 2 botol pemakaian', array['https://down-id.img.susercontent.com/file/id-11134103-822ws-mnfv9lciwwsi03']::text[], 'shopee:96921261272', E'2026-04-24T14:39:10Z'),
  ('22711607802', E'a*****3', 5, E'Aroma:wangi
Keaslian:oke
Kenyamanan:oke

Pembelian ke2 alhamdulillah cocok bagus cuci mukanya baunya wangi, packingnya bagus make buble wrap', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk8-m6fzps690pk125']::text[], 'shopee:31309028179', E'2025-02-19T21:53:28Z'),
  ('22711607802', E'm************a', 5, E'Keaslian:produk ori
Pemakaian:nyaman pas digunakan
Kenyamanan:nyaman saat di gunakan

Sangat cocok untuk kulit berjerawat berminyak dan mampu membersihkan dan mencerahkan wajah', array['https://down-id.img.susercontent.com/file/id-11134103-7rash-m3veiekmi9sf75', 'https://down-id.img.susercontent.com/file/id-11134103-7rasl-m3veiekmjocvf4']::text[], 'shopee:23260921702', E'2024-12-17T08:48:12Z'),
  ('22711607802', E'v******y', 5, E'Udah cocok pake ini udah repeat order berkali kali sayang ga pernah dpt gift atau apapun🤣🤭, lumayan biros tapi di aku si larena bentuknya gel kali ya', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mtfhq5zb2n0oc5', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mtfhq5zb18g836', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mtfhq5zhmmf5c9', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mtfhq5ze5lvrc6']::text[], 'shopee:110789995259', E'2026-09-22T16:22:38Z'),
  ('22711607802', E'z*******7', 5, E'Udah langganan. udab yang ke berapa beli nya. pengemasan aman dan pengiriman juga aman.', array['https://down-id.img.susercontent.com/file/id-11134103-822wl-mldrqy0z66820b', 'https://down-id.img.susercontent.com/file/id-11134103-822ws-mldrqy0r67sw8f']::text[], 'shopee:90759541049', E'2026-03-03T16:39:09Z'),
  ('22711607802', E'5********g', 5, E'Kenyamanan:saya merasa facial wash nya sangat nyaman dan tidak bikin kulit iritasi', array['https://down-id.img.susercontent.com/file/id-11134103-822ws-mmzzkw7olpfs05', 'https://down-id.img.susercontent.com/file/id-11134103-822wg-mmzzkw7on4087f']::text[], 'shopee:95628477218', E'2026-04-13T11:42:10Z'),
  ('22711607802', E'1*****6', 5, E'Kenyamanan:byaman digunakan, wajah tetap lembab
Tekstur:teksturnya gel', array['https://down-id.img.susercontent.com/file/id-11134103-822wl-mpq0xlnzng23cd']::text[], 'shopee:101467700880', E'2026-06-21T04:06:44Z'),
  ('22711607802', E'w*****y', 5, E'Tekstur:lembut
Aroma:standar
Keaslian:kurang tau juga sih kalo bagian ini

Barang sampai dengan selamat', array['https://down-id.img.susercontent.com/file/id-11134103-8224w-mhqubbbj6ghxaf', 'https://down-id.img.susercontent.com/file/id-11134103-8224x-mhqubbbj7v2d54']::text[], 'shopee:80363970544', E'2025-12-01T23:17:05Z'),
  ('22711607802', E'f***********3', 5, E'kelembapan kulit:lembut enak
tekstur gel:ringan diwajah bikin cerah
aroma:harum

Pembelian kesekian kalinya..di toko yang sama Alhamdulillah cocok sama ni cream', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mtqzealjdb0o35', 'https://down-id.img.susercontent.com/file/id-11134103-81zth-mtqzealngsn8e4']::text[], 'shopee:111848811637', E'2026-09-30T17:35:53Z'),
  ('22711607802', E'y*****0', 5, E'Tekstur:memuaskan
Aroma:harum
Keaslian:asli

Paket sudah datang...packingnya sangat rapi barang datang sesuai pesanan...terimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-82250-mij0pex98kqu76', 'https://down-id.img.susercontent.com/file/id-11134103-8224s-mij0pexgov7m51']::text[], 'shopee:82514229924', E'2025-12-21T16:54:32Z'),
  ('22711607802', E'h******8', 5, E'Kenyamanan:nyaman bingit
Tekstur:lembut

Alhamdulillah, dimuka aku cocok, abis beli lagi dan lagi, gak berharap glowing yg penting bersih aja gak jrewian😁', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mrjv11ill1jc93', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mrjv11ilmg3sb5']::text[], 'shopee:106693778205', E'2026-08-06T07:13:14Z'),
  ('22711607802', E'a*********3', 5, E'Kenyamanan:terasa bersih
Tekstur:halus

Setelah pakai sabun ini muka benar² cerah', array[]::text[], 'shopee:106800659765', E'2026-08-07T01:22:17Z'),
  ('22711607802', E'r*****o', 5, E'Tekstur:lembut dan wangi
Aroma:wangi
Keaslian:produk auntetik

Semoga cocok dengan kulit saya', array['https://down-id.img.susercontent.com/file/id-11134103-8224s-mh351rupbg959c']::text[], 'shopee:79049992819', E'2025-11-15T08:38:54Z'),
  ('22711607802', E'r************i', 5, E'Tekstur:sangat lembut nyaman
Aroma:tidak ada
Keaslian:asli sudah di scan barcode

Facial washnya enak banget di mukaa recomen dehh!!', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk5-m987d34uwjqz3c']::text[], 'shopee:40191802970', E'2025-05-01T02:55:23Z'),
  ('22711607802', E'p**********i', 5, E'Pengiriman cepat barang sampai sesuai dengan pesanan. Packing produk aman sekali
Produk asli', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk1-m7kjrs3mqc4678']::text[], 'shopee:33374221161', E'2025-03-20T07:49:21Z'),
  ('22711607802', E'k*************o', 5, E'Tekstur:halus
Aroma:wanginya lembut
Keaslian:ori

Alhamdulillah barang sudah sampai dengan selamat. Terimakasih 🙏', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkd-m9trpe2qlgf271', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk3-m9trpe2qmuzicf', 'https://down-id.img.susercontent.com/file/id-11134103-7rbka-m9trpe2qo9jya7', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk4-m9trpe2qr2oubb']::text[], 'shopee:42634029528', E'2025-05-16T05:41:04Z'),
  ('22711607802', E'i*****2', 5, E'Wangi:tdk menyengat
Pengalaman Penggunaan:pagi siang sore
Manfaat:membersihkan wajah

Kulit halus pakai facial wash.. Segar', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mtmiafckoao2d1']::text[], 'shopee:111488158268', E'2026-09-27T14:25:23Z'),
  ('22711607802', E'w*****y', 5, E'Tekstur:nyaman
Aroma:enak
Keaslian:kurang tau juga kalo tentang ini

Barang sampai dengan selamat', array['https://down-id.img.susercontent.com/file/id-11134103-8224o-mhqubbbj3nd166', 'https://down-id.img.susercontent.com/file/id-11134103-8224w-mhqubbbj51xhda']::text[], 'shopee:80363841783', E'2025-12-01T23:13:46Z'),
  ('22711607802', E'm*****8', 5, E'Kenyamanan:nyaman di gunakan untuk wajah sensitif
Tekstur:lembut dan mudah meresap

Udah lama pake, hasil nya memang sedikit lama karna bahan dan kualitas nya terjamin, klo ga pake 1 bulan wajah ga berubah jdi kusam', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-ms4yao36vbwked', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-ms4yao36y51ga5']::text[], 'shopee:107254777814', E'2026-08-21T01:53:54Z'),
  ('22711607802', E'r**********5', 5, E'Tekstur:bagus
Aroma:wangi
Keaslian:asli

Alhamdulillah barang sampai dalam kondisi baik.... Recommended seller', array['https://down-id.img.susercontent.com/file/id-11134103-8224z-mjyqakf66u4n31']::text[], 'shopee:86525217016', E'2026-01-26T22:24:37Z'),
  ('22711607802', E'l************5', 5, E'Tekstur:nyaman dan halus
Aroma:wangi yang menyenangkan
Keaslian:autentik

Makasih yaa
Paketnya dah diterima
👍👍', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-mfon9vf3k5jd9b']::text[], 'shopee:75946847341', E'2025-10-10T23:31:16Z'),
  ('22711607802', E's*****2', 5, E'Tekstur:kental
Aroma:wangi menyegarkan
Keaslian:sangat bagus

Terima kasih sellau langganan beli di sini. Semua pesenan ramah cepet sampe🤗', array['https://down-id.img.susercontent.com/file/id-11134103-82251-mhvj41mqzt3a93']::text[], 'shopee:80757627653', E'2025-12-05T06:00:23Z'),
  ('22711607802', E'r**********3', 5, E'Keaslian:ori
Pemakaian:nyaman di wajah
Kenyamanan:nyaman saat di gunakan

Paketnya udah datang..pengiriman cepat..packingnya rapih..pesanannya komplit..makasih', array['https://down-id.img.susercontent.com/file/id-11134103-7rasi-m4sjab7nrx0o97', 'https://down-id.img.susercontent.com/file/id-11134103-7rasd-m4sjab7ntbl4ac']::text[], 'shopee:27315278281', E'2025-01-09T06:09:35Z'),
  ('22711607802', E'a******d', 5, E'Kemasan nya tebal, aromanya juga harum, textur nya lembut,', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-mubxgfn3rcox27', 'https://down-id.img.susercontent.com/file/id-11134103-81ztm-mubxgfn29z4200']::text[], 'shopee:114063522538', E'2026-10-15T09:49:29Z'),
  ('22711607802', E'0*****.', 5, E'Paket dikemas rapi. Pembelian yang kesekian kalinya. Semoga tokonya tetap amanah.', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-mso5p2n1y4g148', 'https://down-id.img.susercontent.com/file/id-11134103-81ztk-mso5p2n1zj0hac']::text[], 'shopee:108312431520', E'2026-09-03T12:54:06Z'),
  ('22711607802', E's*****i', 5, E'Alhamdulillah paket nya sdh sampe, makasih kk dan abang kurir', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mglenz4kjll648', 'https://down-id.img.susercontent.com/file/id-11134103-8224q-mglenz4kl05m13', 'https://down-id.img.susercontent.com/file/id-11134103-8224y-mglenz4kmeq2b0']::text[], 'shopee:78152989454', E'2025-11-02T22:22:12Z'),
  ('22711607802', E'l*****u', 5, E'Alhamdulillah paket reglow facial wash udah sampai seller terimakasih packaging rapih dan aman', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mu626tj9jgna40']::text[], 'shopee:113442745728', E'2026-10-11T07:07:33Z'),
  ('22711607802', E'n*****5', 5, E'Kenyamanan:wajah JD lembab dan tidak kering
Tekstur:cair', array['https://down-id.img.susercontent.com/file/id-11134103-822wq-mlascozeo9hha2']::text[], 'shopee:90515689972', E'2026-03-01T14:30:07Z'),
  ('22711607802', E'a*****0', 5, E'Pengemasan rapih
Pengiriman cepat
Thanx seller
Makasih shopee', array['https://down-id.img.susercontent.com/file/id-11134103-7rasb-m4vth7bt8iooc1']::text[], 'shopee:27746402166', E'2025-01-11T13:45:35Z'),
  ('22711607802', E'a*****7', 5, E'alhamdulillah cocok diwajah saya, next bakalan order lagi', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mh39ucwy5h569f']::text[], 'shopee:79057817773', E'2025-11-15T10:47:07Z'),
  ('22711607802', E'e*****p', 5, E'aroma:Aromanya harum wangi dan yetasa segar di pakai
kelembapan kulit:Setelah pakain kilit trsa lembit lembab dan tidak reaaa ketatij dak nlerinh
kenyamanan dan tidak iritasi:Dipakai trasa sangat nyaman dan tidak perih  di lambunhjh', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mu8tv65sz8xu00']::text[], 'shopee:113773507247', E'2026-10-13T05:40:48Z'),
  ('22711607802', E'n*****i', 5, E'Sudah langganan sama produk ini. Semoga cocok terus. Terima kasih.', array['https://down-id.img.susercontent.com/file/id-11134103-81ztc-msied255efpk3b', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-msied255fua088']::text[], 'shopee:107927211551', E'2026-08-30T11:57:23Z'),
  ('22711607802', E'1*******1', 5, E'Tekstur:cair
Aroma:wanginya lrmbut
Keaslian:sesuai deskripsi

Sudah langganan beli skincare ini produknya bagus dan lembut dimuka', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk6-ma1ak9j6dc4220']::text[], 'shopee:43362949449', E'2025-05-21T12:29:20Z'),
  ('22711607802', E'a****m', 5, E'Sudah pembelian ntah keberapa kali.. Pengemasan cepat, rapi dan aman..', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0o-mcha33nkt7hzd0']::text[], 'shopee:62373852148', E'2025-07-22T03:35:27Z'),
  ('22711607802', E't*****9', 5, E'Tekstur:cair
Aroma:wangi
Keaslian:real

Terimakasih telah mengirim barang sesuai pesanan semoga sukses selaluu', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0s-mda3zktqwf1358']::text[], 'shopee:67347839270', E'2025-08-11T08:24:54Z'),
  ('22711607802', E'h******8', 5, E'Kenyamanan:nyaman bgt
Tekstur:lembut

Facial wash favoritku😍🎉', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mn05uo4riy2wa7', 'https://down-id.img.susercontent.com/file/id-11134103-822wk-mn05uo4p2gaqc6']::text[], 'shopee:95641458041', E'2026-04-13T14:32:28Z'),
  ('22711607802', E'd********************i', 5, E'Tekstur:lembut
Aroma:wangi
Keaslian:asli

Rutin pakai jadi nyaman dipakai', array['https://down-id.img.susercontent.com/file/id-11134103-8224p-mgc5rcyt93pr6b', 'https://down-id.img.susercontent.com/file/id-11134103-8224q-mgc5rcytaia76c']::text[], 'shopee:77688016858', E'2025-10-27T10:55:48Z'),
  ('22711607802', E's*****8', 5, E'Tekstur:nyaman
Aroma:harum
Keaslian:asli

bagus banget, efek after cuci muka jadi lebih segar', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk7-maqqu51mcamxcd', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk4-maqquipkce6x66']::text[], 'shopee:47404205039', E'2025-06-08T08:03:25Z'),
  ('22711607802', E't*****9', 5, E'Tekstur:cair
Aroma:harum
Keaslian:original

Terimakasih sudah mengirim barang sesuai pesanan semoga sukses selalu', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0u-mda3zktqv0gn19']::text[], 'shopee:67347177348', E'2025-08-11T08:21:51Z'),
  ('22711607802', E'd*****i', 5, E'Tekstur:cair
Aroma:wangi
Keaslian:asli

Gak tau udh brp tahun pake reglow, Alhamdulillah cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7rbka-makj6dbgsyqh75']::text[], 'shopee:46369569994', E'2025-06-03T23:34:53Z'),
  ('22711607802', E'm*****m', 5, E'Pengiriman cepat, udah repeat kesekian kali produknya bagus original, terimakasih seller 🤩', array['https://down-id.img.susercontent.com/file/id-11134103-7r98w-lxq8odrbi8fibc']::text[], 'shopee:15845434233', E'2024-07-15T02:04:41Z'),
  ('48561004134', E't*****n', 5, E'Tekstur:testur lembut moist baru 1 mingguan dicoba semoga cocok sepaket skincare nya', array['https://down-id.img.susercontent.com/file/id-11134103-822wn-mpow0kw4uj2985']::text[], 'shopee:101347863436', E'2026-06-20T08:59:52Z'),
  ('48561004134', E'a***************0', 5, E'Tekstur:cream
Manfaat:mencerahkan
Cocok Untuk:semua jenis kulit

Biasanya pake yg dark spot treathment pengen coba yg ini dulu kali aja cocok. Thanks reglow 💞', array['https://down-id.img.susercontent.com/file/id-11134103-822wn-mpaxyv46bk0f8e', 'https://down-id.img.susercontent.com/file/id-11134103-822wg-mpaxyv3snx8r98']::text[], 'shopee:100231379672', E'2026-06-10T14:30:08Z'),
  ('48561004134', E'r********s', 5, E'Tekstur:lembut dan mudah meresap
Pencerahan:hari pertama kulit terasa halus

Barang diterima dalam keadaan baik tanpa ada kerusakan. Semua produk masih tersegel dg baik dan masa pakai masih sangat lama. Terima kasih seller!', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mqi8xl5hkgzx30']::text[], 'shopee:104292992216', E'2026-07-10T22:41:25Z'),
  ('48561004134', E'y*****0', 5, E'Tekstur:lembut
Pencerahan:baru pertama kali coba

Alhamdulillah barang datang sesuai pesanan semoga cocok...', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mre5vcpprsw1fb']::text[], 'shopee:106134791138', E'2026-08-02T07:20:57Z'),
  ('48561004134', E'z********v', 5, E'Manfaat:mengatasi kulit kusam
Cocok Untuk:semua
Tekstur:lembut

First time cobain skincare paketan dari dulu aku pake reglow, sekarang aku pake varian yang baru ini ternyata cocok, tekstur nya lembut ga bikin ketarik, yang masih ragu boleh cobain dulu deh💖⭐️⭐️⭐️⭐️⭐️⭐️', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-muapride47b8b3']::text[], 'shopee:113891336293', E'2026-10-14T13:25:09Z'),
  ('48561004134', E'm**************3', 5, E'Tekstur:ringan saat dipakai dan pastinya lembut
Pencerahan:Kulit cerah dan sehat seketika saat digunakan

Pokoknya harus kasih bintang 🌟🌟🌟🌟🌟 
Mantulllll the best pokoknya, kalau bisa beli produk ini sangat mudah digunakan dan praktis. Saya sarankan untuk membeli produk ini. Asli dan terjamin kualitasnya.', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mrl4u7dsctfo00', 'https://down-id.img.susercontent.com/file/id-11134103-81zth-mrl4u7dse8040d', 'https://down-id.img.susercontent.com/file/id-11134103-81ztk-mrl4u7dsfmkkc6', 'https://down-id.img.susercontent.com/file/id-11134103-81ztf-mrl4u7dsifpg2b']::text[], 'shopee:106816018829', E'2026-08-07T04:53:34Z'),
  ('48561004134', E'e*******i', 5, E'Tekstur:ringan
Pencerahan:meningkatkan tone kulit

Baru pertama nyoba dan enak dikulit, lebih segar dan nyaman dipakai tidak lengket. Sudah 3hari pemakaian kemudian review produk nya. Semoga membawa perubahan untuk kulitku menjadi lebih sehat juga bersih. Next langganan kalau cocok.  Pengemasan rapi serta pengiriman cepat thanks shopee', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mr2kcs0rk36427']::text[], 'shopee:105076527917', E'2026-07-25T04:21:44Z'),
  ('48561004134', E'a*****n', 5, E'tekstur ringan:ringan
mencerahkan:tampak lebih cerah
mudah meresap:cepat meresap

pembelian ke 2,dilanjut karena cocok dan hasilnya terlihat.', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-mu0o0qvawmirc0']::text[], 'shopee:112928165968', E'2026-10-07T12:26:01Z'),
  ('48561004134', E'w**********9', 5, E'Tekstur:lembut
Pencerahan:baru coba

Mudah2an sih cocok yaaa', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-msil56rusfly94', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-msil5n3zn08y6c', 'https://down-id.img.susercontent.com/file/id-11134103-81ztj-msil62chl2bma6', 'https://down-id.img.susercontent.com/file/id-11134103-81ztd-msil94ts7gnd70']::text[], 'shopee:107931329808', E'2026-08-30T15:07:01Z'),
  ('48561004134', E'r***********i', 5, E'Baru pertama pakai mudah mudahan cocok, tekturnya ringan tidak lenfket mudah di aplikasikan nyaman di pakai dan cepat meresap,, mudah mudahan cepat mencerahkan juga.. respon penjual sangat ramah cepat sampai harga ekonomis satu paket dapat 5 produk.', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mtgp8z5aodft49']::text[], 'shopee:110932847586', E'2026-09-23T12:43:22Z'),
  ('48561004134', E's***************2', 5, E'tekstur ringan:ringan
mencerahkan:kulit
mudah meresap:mudah meresap

Alhamdulillah paket sampai dengan selamat. Semoga cocok di kulit saya. Terima kasih.', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-mu0in6v5qjuv89']::text[], 'shopee:112920393213', E'2026-10-07T09:59:10Z'),
  ('48561004134', E'f*****_', 5, E'Tekstur:lembut
Pencerahan:baru coba

First impression coba pore cleanser nya.. enteng banget di wajah.. berasa fresh dan gak ketarik sama sekali.. 
Untuk printilan yang lain juga abis di aplikasikan ke wajah berasa enteng.. gak lengket, gak tebel diwajah, gak kaku juga... 
Semoga cocok deh sama ini... Bakal repurchase klo cocok. 
Makasih seller 🥰', array['https://down-id.img.susercontent.com/file/id-11134103-81ztc-mqztt8hj4sg7fe']::text[], 'shopee:105042465895', E'2026-07-23T06:16:08Z'),
  ('48561004134', E's*****3', 5, E'Terimakasih paketnya sudah sampai dengan cepat dan packing nya rapi', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-mq38xqbnc55702', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mq38xqbwxou88b']::text[], 'shopee:102769201523', E'2026-06-30T10:26:09Z'),
  ('48561004134', E'3*****m', 5, E'Alhamdulillah...paket sudah datang. Packingnya rapi, jadi barangnya aman. Semoga cocok di kulit. Terimakasih kak', array['https://down-id.img.susercontent.com/file/id-11134103-822wi-mpwzv67uvmyq70']::text[], 'shopee:102151707891', E'2026-06-26T01:20:33Z'),
  ('48561004134', E'f************a', 5, E'Tekstur:ringan dan tidak mengiritasi kulit
Fungsi:semoga cocok dikulit wajah

Terima kasih kak, datang dengan cepat dan sesuai orderan', array['https://down-id.img.susercontent.com/file/id-11134103-822wr-mphzt5gmwsu98a']::text[], 'shopee:100571374983', E'2026-06-15T13:03:57Z'),
  ('48561004134', E'i*****h', 5, E'tekstur ringan:ringan
mencerahkan:belum tahu
melembapkan:lembab

Baru pertama pakai sebelumnya sepaket dark spot
Semoga lebih cocok dan manjur buat keluhan kulitku
Terimakasih seller, shopee dan kurir', array['https://down-id.img.susercontent.com/file/id-11134103-81ztc-mu4mmxgur4zp3f']::text[], 'shopee:113285451869', E'2026-10-10T07:08:32Z'),
  ('48561004134', E'k******3', 5, E'mencerahkan:setelah di pakai kulit agak cerahan
mudah meresap:produk bagus mudah meresap dan tdak lengket
tekstur ringan:tekstur ringan

Sdah mau habis 1 pket udah keliatan hasil ny', array[]::text[], 'shopee:113828426459', E'2026-10-13T21:58:48Z'),
  ('48561004134', E'k**********8', 5, E'Tekstur:lembut
Manfaat:untuk kulit
Cocok Untuk:kulit kusam,jerawat', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mu4pnzwqik2214']::text[], 'shopee:113287665953', E'2026-10-10T08:51:06Z'),
  ('48561004134', E'v***********z', 5, E'Manfaat:Bagus untuk kulit
Cocok Untuk:aku baru 4 kali pake tpi udah ngerasa enak bnget, plus kulit jadi lembut lembab plumpy gtu gayyss, kalian wajib coba sih produk barunya reglow yg pdrn ini', array['https://down-id.img.susercontent.com/file/id-11134103-822wh-moxcego1x05oaa']::text[], 'shopee:99219778505', E'2026-06-01T01:50:48Z'),
  ('48561004134', E'v*****a', 5, E'Barang sampai dengan baik, packing juga baik. Ini pertama kali mau mencoba. Semoga cocok. Terimakasih seller.', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mqndfrxl1pfm31']::text[], 'shopee:104747313376', E'2026-07-14T12:52:17Z'),
  ('48561004134', E'p*****8', 5, E'baru pertama beli ini semoga cocok si.. barang sesuai pesanan, packing aman, pengiriman cepat, kali cocok next bisa order lagi diisni.. thank seller', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-msk0nfx1dekle6', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-msk0nfym0z5z06', 'https://down-id.img.susercontent.com/file/id-11134103-81ztq-msk0nfx1hm9y95']::text[], 'shopee:108020064569', E'2026-08-31T15:10:13Z'),
  ('48561004134', E'd*****8', 5, E'Tekstur:cept meresap
Cocok Untuk:kulit kering,kusam,kasar

Bagus banget baru coba rangkaian PDRn series selama 3 hari tp udah terasa bedanya,kulit jauh lebih halus dan lembab', array['https://down-id.img.susercontent.com/file/id-11134103-822wl-mpa5cdh3r9jff4']::text[], 'shopee:100209321340', E'2026-06-10T01:07:54Z'),
  ('48561004134', E'n************i', 5, E'Manfaat:untuk memcerahkan dan menghilangkan flek hitam
Cocok Untuk:usia dewasa
Tekstur:lembut, ringan dan mudah diaplikasikan', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-mue8pjt6wlq936', 'https://down-id.img.susercontent.com/file/id-11134103-81ztc-mue8pjt61p8j91']::text[], 'shopee:114291193801', E'2026-10-17T00:43:18Z'),
  ('48561004134', E'_*****************_', 5, E'Tekstur:tekstur terasa ringan saat dipakai...tidak lengket sama sekali
Pencerahan:setelah pemakaian kulit tampak cerah dan sehat', array[]::text[], 'shopee:104974278214', E'2026-07-19T08:28:19Z'),
  ('48561004134', E'm******u', 5, E'Gileeee loooo,, pesen pagi tengah hari sdh sampe,, good,, okelah kita coba yaa memperbaiki wajahku yg sedang kusam,,,', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-msz6fpz8ledh94']::text[], 'shopee:109344028345', E'2026-09-11T06:02:56Z'),
  ('48561004134', E'r*****h', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mrzd3uahtvyg58', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mrzd3uam06ps6b', 'https://down-id.img.susercontent.com/file/id-11134103-81ztd-mrzd3uam1la89d']::text[], 'shopee:107174541565', E'2026-08-17T03:49:07Z'),
  ('48561004134', E'd************a', 5, E'Tekstur:lembut ringan dipakai tidak lengket
Pencerahan:lebih cerah

Pengiriman cepat terimakasih kakak', array[]::text[], 'shopee:107188210723', E'2026-08-18T00:35:56Z'),
  ('48561004134', E'g***********1', 5, E'Tekstur:tidak lengket
Pencerahan:kulit tampak cerah

Pertama kali coba paket ini semoga cocok.
Terima kasih', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-mszdcu7n7bb55a']::text[], 'shopee:109360037673', E'2026-09-11T09:18:24Z'),
  ('48561004134', E'e*****0', 5, E'mencerahkan:infonya men-cerahkan
mudah meresap:meresap
tekstur ringan:ringan

Baru pertama kali pesan dan pakai, mudah-mudahan bermanfaat untuk kulit dan tidak mempunyai efek samping.', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mtg65fvs3c3ped']::text[], 'shopee:110905642912', E'2026-09-23T03:47:25Z'),
  ('48561004134', E'd******z', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-822wn-mpez514cvrbgf7', 'https://down-id.img.susercontent.com/file/id-11134103-822wt-mpez577vacct80', 'https://down-id.img.susercontent.com/file/id-11134103-822wi-mpez5wi7p2iq5c', 'https://down-id.img.susercontent.com/file/id-11134103-822wi-mpez6egnutjf20']::text[], 'shopee:100523900090', E'2026-06-13T10:19:33Z'),
  ('48561004134', E's*****3', 5, E'Tekstur:lembut
Pencerahan:belum kelihatan dah 7 hari tp sabar

2 hari pngrmny ny k Jaksel aku baru cb produk baru ny red glow yg nh moga mknin cerah muka aku ny ntr', array['https://down-id.img.susercontent.com/file/id-11134103-822wk-mplidnxvdmvja9']::text[], 'shopee:101028244690', E'2026-06-18T00:11:48Z'),
  ('48561004134', E'd*******e', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-822ws-mprlzo7cqaks94']::text[], 'shopee:101609352738', E'2026-06-22T06:46:29Z'),
  ('48561004134', E'r********5', 5, E'Pencerahan:semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mqiz4ecearkd4a']::text[], 'shopee:104409859215', E'2026-07-11T10:54:18Z'),
  ('48561004134', E'u*****5', 5, E'Tekstur:lembut dan adem
Fungsi:mencerahkan kulit SMG cocok', array[]::text[], 'shopee:100688028680', E'2026-06-16T06:15:20Z'),
  ('48561004134', E's**********7', 5, E'Paket dh si terima.. Smg cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81ztn-mqj7s69fwy6k6c', 'https://down-id.img.susercontent.com/file/id-11134103-81ztn-mqj7s69fah3599']::text[], 'shopee:104435036609', E'2026-07-11T14:56:41Z'),
  ('48561004134', E'f*****s', 5, E'Baru mau coba semoga cocok sih bisa mencerahkan', array['https://down-id.img.susercontent.com/file/id-11134103-822wh-mq0huu6k0bv208', 'https://down-id.img.susercontent.com/file/id-11134103-822wi-mq0huu6nd4p77b', 'https://down-id.img.susercontent.com/file/id-11134103-822wt-mq0huu6nej9n2d', 'https://down-id.img.susercontent.com/file/id-11134103-822wt-mq0huu6nhcejce']::text[], 'shopee:102476615228', E'2026-06-28T12:09:56Z'),
  ('48561004134', E'y*******9', 5, E'Paket sudah datang...sudah 3 hari datang nya...maaf telat kasih nilai...kok jdi kusam ya wajah say setelah pemakaian 3 hari...mohon pencerahan nya kak...', array['https://down-id.img.susercontent.com/file/id-11134103-822wl-mpg4ea8j5ds073']::text[], 'shopee:100538896291', E'2026-06-14T05:35:47Z'),
  ('48561004134', E'd***************i', 5, E'Tekstur:mudah meresap
Pencerahan:baru 3 kali pemakain alhamdulillah udah ada sedikit perubahan, yg awalnya wajah berkerut sudah sedikit hilang dan muka berasa kencang', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-msjli8n9x5og64']::text[], 'shopee:108011440513', E'2026-08-31T08:02:06Z'),
  ('48561004134', E'u*****7', 5, E'Overall ok, tapi kmren pas live katanya pake pouch, ini mah langsung di bubble wrap aj.', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mq3z2do9ne30d6', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mq3z2do9osng29']::text[], 'shopee:102828222174', E'2026-06-30T22:46:50Z'),
  ('48561004134', E'r********n', 5, E'Manfaat:mengatasi kulit kusam
Tekstur:lembut
Cocok Untuk:semua

First time cobain skincare paketan dari dulu aku pake reglow, sekarang aku pake varian yang baru ini ternyata cocok, tekstur nya lembut ga bikin ketarik, yang masih ragu boleh cobain dulu deh 🥰💕⭐️⭐️⭐️⭐️', array[]::text[], 'shopee:99207151873', E'2026-05-31T09:35:36Z'),
  ('48561004134', E's*********4', 5, E'Barang dikemas dgn baik dan rapi, segel masing2 produk aman..semoga produk ini cocok utk kulitku ..', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mq3n5b2euww169', 'https://down-id.img.susercontent.com/file/id-11134103-81zti-mq3n5b2ewbgh84']::text[], 'shopee:102861994405', E'2026-07-01T01:11:18Z'),
  ('48561004134', E'e*****2', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztc-mut246i8crux5b']::text[], 'shopee:115643563619', E'2026-10-27T09:49:44Z'),
  ('48561004134', E'a*************2', 5, E'Biasanya pakai rangkaian yg hijau,skrg coba yg rangkaian terbaru Semoga cocok dan sesuai yg diharapkan', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mstkq1a1k8as4d', 'https://down-id.img.susercontent.com/file/id-11134103-81ztq-mstkq19z0xe09b']::text[], 'shopee:108809257924', E'2026-09-07T08:55:53Z'),
  ('48561004134', E'p******h', 5, E'Tekstur:saya suka tekstur
Pencerahan:setelah pemakaian

Baiklah', array[]::text[], 'shopee:109495930674', E'2026-09-12T11:19:12Z'),
  ('48561004134', E'a*******w', 5, E'Tekstur:lembut
Pencerahan:baru pertama kali mungkin butuh beberapa waktu

Semoga cocok yaaa', array['https://down-id.img.susercontent.com/file/id-11134103-822ws-mplwjm8d3m6kd5']::text[], 'shopee:101052550847', E'2026-06-18T07:16:34Z'),
  ('48561004134', E'a*********7', 5, E'Tekstur:sangat baik

Membantu mencerahkan kulit wajah, melembabkan sehingga terlihat lebih sehat pengiriman cepat dan aman', array[]::text[], 'shopee:99775909891', E'2026-06-07T01:24:33Z'),
  ('48561004134', E'4********8', 5, E'Manfaat:Belum tau, karena baru mau dicoba, semoga cocok
Tekstur:Lembut dn halus
Cocok Untuk:Semua jenis kulit', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-muemf4y2b6kq9e']::text[], 'shopee:114346387045', E'2026-10-17T07:07:40Z'),
  ('48561004134', E'm******************i', 5, E'Tekstur:ringan banget mudah meresap
Pencerahan:baru nyoba belum tau

suka banget sama tekstur semua produknya yang rangkaian ini, benar benar ringan banget tidak lengket sama sekali dan aromanya kalem bgt hampir tidak berbau aneh2, nyaman bgt pokoknya. baru nyoba pertama langsung jatuh hati sama produknya, semoga hasilnya juga memuaskan, Aamiin ❤', array[]::text[], 'shopee:104434981555', E'2026-07-11T14:55:26Z'),
  ('48561004134', E'l************4', 5, E'Tekstur:bagus
Pencerahan:baru mau coba

Smoga cocok dr skintifik  ke reglow', array['https://down-id.img.susercontent.com/file/id-11134103-822wi-mpknsgox2o7562']::text[], 'shopee:100917439411', E'2026-06-17T09:53:49Z'),
  ('48561004134', E'p******h', 5, E'Tekstur:saya suka tekstur
Pencerahan:setelah pemakaian

Baiklah', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mt0x5qgmibd35d']::text[], 'shopee:109496087479', E'2026-09-12T11:20:42Z'),
  ('48561004134', E'w**************9', 5, E'Brang udah nympe, dpt 5pcs 
Blum dcba mdah"n cocok di kulit aku yg kusam', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mtmgx36liz9f9d']::text[], 'shopee:111485934124', E'2026-09-27T13:41:46Z'),
  ('48561004134', E'a************5', 5, E'First time pake reglow, semoga cocok yaaa thank you min 🪷', array[]::text[], 'shopee:109911003421', E'2026-09-15T12:16:30Z'),
  ('48561004134', E'c*******a', 5, E'Tekstur:tekstur nya ringan tidak dempul, ada efek toneup nya dan matte, tapi lembab
Pencerahan:efek tune up

tidak membuat keringatan dan lengket
hasilnya lembab dan matte suka banget hasil akhirnya cerah', array[]::text[], 'shopee:108758174512', E'2026-09-07T01:16:07Z'),
  ('48561004134', E's*******1', 5, E'Pengiriman cepat baru mau dicona semoga cocok dkulit ku ... cmn sayang gk dkasi tas nya padhal beli 1pket 😄', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-msuz9cxm1fre7a']::text[], 'shopee:108927616890', E'2026-09-08T07:26:41Z'),
  ('48561004134', E'h*****************5', 5, E'Tekstur:mudah meresap
Pencerahan:kulit tampak cerah dan sehat', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-mrpnt88kj11cbf']::text[], 'shopee:107028883520', E'2026-08-10T08:40:09Z'),
  ('48561004134', E'v*****n', 5, E'Alhamdulillah barang sudah sampai sesuai pesanan. Baru mau coba reglow yang series PDRN setelah sebelumnya pakai yang series lain. Semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mw1fzahihhcafa', 'https://down-id.img.susercontent.com/file/id-11134103-81ztn-mw1fzahk4h744c', 'https://down-id.img.susercontent.com/file/id-11134103-81ztd-mw1fzahlc0sv91', 'https://down-id.img.susercontent.com/file/id-11134103-81zth-mw1fzahwszrc30']::text[], 'shopee:119304415717', E'2026-11-27T12:11:24Z'),
  ('48561004134', E'z*****0', 5, E'tekstur ringan:tekstur ringan
mencerahkan:kulit terawat
mudah meresap:meresap

Produknya bagus, semoga cocok dg kulitku', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mw6ntxch1u6d8b', 'https://down-id.img.susercontent.com/file/id-11134103-81ztk-mw6ntxch38qte5']::text[], 'shopee:119860442605', E'2026-12-01T10:34:00Z'),
  ('48561004134', E'r********i', 5, E'mencerahkan:semoga cocok
mudah meresap:ya sangat mudah meresap diwajah
melembapkan:bagus untuk melembabkan kulit', array[]::text[], 'shopee:117341364354', E'2026-11-09T10:01:55Z'),
  ('48561004134', E's****************r', 5, E'Paket sampai sesuai pesanan,paket lengkap ,11.11 dapet harga special.', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-mvhmlvte92pxd0', 'https://down-id.img.susercontent.com/file/id-11134103-81ztf-mvhmlvykdblw87']::text[], 'shopee:117893939048', E'2026-11-13T14:59:06Z'),
  ('48561004134', E'l***************7', 5, E'Baru mau pakai mudah mudahan cocok di muka akuu', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-mvd6gv8n241za2']::text[], 'shopee:117506273161', E'2026-11-10T12:09:51Z'),
  ('48561004134', E'f*****i', 5, E'Tekstur:ada yg rada kental n cream
Pencerahan:bner2 bkin cerah walau bru brp x pke, muka q jg jdi lembut, cm untuk mengencangkn blm mengurangi sih hrs rutin x pake nya

Paket lengkap, packingnya rapi sesuai, mgkn bakal langangganan produk ini', array[]::text[], 'shopee:105924422706', E'2026-08-01T04:15:27Z'),
  ('48561004134', E'a******1', 5, E'Nyoba series lengkap PDRN semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mriz366hlla9c1']::text[], 'shopee:106548541444', E'2026-08-05T16:20:23Z'),
  ('48561004134', E'd**********6', 5, E'Terimakasih paketnya sudah sampai dan sesuai pesanan semuanya', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mqy5nzgybu9zf4']::text[], 'shopee:105023285860', E'2026-07-22T05:57:28Z'),
  ('48561004134', E't*****2', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-822wq-mpaiecr49se994']::text[], 'shopee:100223719592', E'2026-06-10T07:13:04Z'),
  ('48561004134', E's****w', 3, E'Tekstur:bagus
Fungsi:manfaat nya seharusnya mencerahkn, dgn kebutuhan sy aktif di  lapangan, mmg segar di kulit. dan tida kering krna paparan matahari, tapi tida cerah. apa lgi putih. hnya melembabkan. untuk pemakaian brp hri iniya. -+ k sekitaran 1 minggu lebih', array[]::text[], 'shopee:100645514912', E'2026-06-16T00:38:36Z'),
  ('48561004134', E'y**********2', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mvr1uq4p998kbc', 'https://down-id.img.susercontent.com/file/id-11134103-81ztj-mvr1uq4pant002']::text[], 'shopee:118681597094', E'2026-11-20T10:38:50Z'),
  ('48561004134', E'a***********7', 5, E'', array[]::text[], 'shopee:100374472420', E'2026-06-11T06:13:18Z'),
  ('48561004134', E'n*****************3', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-822wo-mp7tgf9ueozve6', 'https://down-id.img.susercontent.com/file/id-11134103-822wp-mp7tgf9s10cid4']::text[], 'shopee:99944570030', E'2026-06-08T09:56:02Z'),
  ('48561004134', E'y*****i', 5, E'Akhirnya samapai juga. Semoga cocok. Produk ori', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mt4ka4mdl1j8a4']::text[], 'shopee:109853582826', E'2026-09-15T00:35:11Z'),
  ('48561004134', E'a*************3', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81zti-mtxf64wh8idk4e', 'https://down-id.img.susercontent.com/file/id-11134103-81ztc-mtxf64vijrib7a']::text[], 'shopee:112593825451', E'2026-10-05T05:50:11Z'),
  ('48561004134', E'g*****************a', 5, E'', array[]::text[], 'shopee:112419945706', E'2026-10-04T09:02:08Z'),
  ('48561004134', E'j******p', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-822wp-mp33dxbw95he73']::text[], 'shopee:99299189554', E'2026-06-05T09:52:46Z'),
  ('48561004134', E'm**********a', 5, E'', array[]::text[], 'shopee:100519992070', E'2026-06-13T07:11:17Z'),
  ('48561004134', E'd*****_', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mrmlwllocu8858', 'https://down-id.img.susercontent.com/file/id-11134103-81ztn-mrmlwllx7p5148']::text[], 'shopee:106970262542', E'2026-08-08T05:20:02Z'),
  ('48561004134', E'a***********8', 5, E'', array[]::text[], 'shopee:116142174611', E'2026-10-30T22:39:46Z'),
  ('48561004134', E'c*******e', 5, E'', array[]::text[], 'shopee:116799623972', E'2026-11-05T02:47:46Z'),
  ('48561004134', E'r************h', 5, E'Alhamdulillah sudah sampai dan semoga cocok di pakai Barokallahu Fiik', array[]::text[], 'shopee:104209895431', E'2026-07-10T02:54:07Z'),
  ('48561004134', E'u******m', 5, E'', array[]::text[], 'shopee:106615368123', E'2026-08-05T23:15:04Z'),
  ('48561004134', E'p********a', 5, E'', array[]::text[], 'shopee:118216529282', E'2026-11-16T03:09:09Z'),
  ('48561004134', E's**********7', 5, E'Pesenan dh sampai.. Beli yg ke 2x nya.. Tp bl 1set kok ndk dpt puch  nya ya..', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-mrprpmn9qnt141']::text[], 'shopee:107030935715', E'2026-08-10T10:30:35Z'),
  ('48561004134', E'a***************h', 5, E'Cocok Untuk:kulit', array['https://down-id.img.susercontent.com/file/id-11134103-822ws-mpgfl6mfp43y8e']::text[], 'shopee:100544548257', E'2026-06-14T10:47:38Z'),
  ('48561004134', E'h*******i', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-822wg-mprfrpvup88y39']::text[], 'shopee:101606259889', E'2026-06-22T03:50:36Z'),
  ('48561004134', E'a*****6', 5, E'', array[]::text[], 'shopee:107030089610', E'2026-08-10T09:44:56Z'),
  ('48561004134', E'p*****n', 5, E'Pengiriman cepat, sudah lama pakai produk reglow dan emang sebagus itu apalagi moisturizer nya, ini baru mau coba yg produk baru semoga cocok, thanks seller😉', array[]::text[], 'shopee:115422074889', E'2026-10-25T13:50:05Z'),
  ('48561004134', E'i*******a', 5, E'Tekstur:ringan mudah meresap
Pencerahan:pelan tapi pasti

Nyaman dipakai, pelan tapi pasti, melembabkan tapi gak berminyak, mantab', array[]::text[], 'shopee:103040886675', E'2026-07-01T22:42:15Z'),
  ('48561004134', E'a************4', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81zth-mrh659ut3vnw4b']::text[], 'shopee:106409315130', E'2026-08-04T09:53:56Z'),
  ('48561004134', E'e*****i', 5, E'tekstur ringan:aku baru pakai 2 hari. sejauh ini kulit aku ringan dan sehat. alhamdulillah. terimakasih kaaaaa', array[]::text[], 'shopee:119572568158', E'2026-11-29T06:05:00Z'),
  ('48561004134', E'j*****h', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-msgvv5l8232926']::text[], 'shopee:107788491261', E'2026-08-29T10:31:30Z'),
  ('48561004134', E'i**********8', 5, E'Bismillah baru mau coba semoga cocok...🤲😊', array['https://down-id.img.susercontent.com/file/id-11134103-81ztf-muofd5qhxvr59b']::text[], 'shopee:115232819984', E'2026-10-24T03:56:50Z'),
  ('48561004134', E'm********d', 5, E'Selama berganti² skincare, baru reglow ini packagingnya ter-lux menurutku, material packaging nya kaya skincare mahal padahal affordable. Semoga kualitasnya sebanding dengan packagingnya ya', array[]::text[], 'shopee:105563134549', E'2026-07-29T13:42:27Z'),
  ('48561004134', E'q*********5', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztc-mtvz2razbshvc2']::text[], 'shopee:112416174809', E'2026-10-04T05:31:18Z'),
  ('48561004134', E'm*******a', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-822wj-moyxz1feqeww8e']::text[], 'shopee:99243150669', E'2026-06-02T04:42:47Z'),
  ('48561004134', E'y*************7', 5, E'semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-822wq-mpce94jbloul7a']::text[], 'shopee:100437761033', E'2026-06-11T14:54:40Z'),
  ('48561004134', E'n************3', 5, E'Semua kulit', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mtm4o6n44qo7da']::text[], 'shopee:111453438121', E'2026-09-27T07:58:13Z'),
  ('48561004134', E'v*****u', 5, E'Msh mau di coba..', array['https://down-id.img.susercontent.com/file/id-11134103-81ztm-mrmn9mxbipduc5']::text[], 'shopee:106972658482', E'2026-08-08T05:58:02Z'),
  ('48561004134', E's*************a', 5, E'Cocok Untuk:mantap
Manfaat:memutihkan
Tekstur:bagus enak d pakai', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mtymeueccu846a']::text[], 'shopee:112701553935', E'2026-10-06T02:02:26Z'),
  ('48561004134', E'q*************8', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-mr78646zlo1t71']::text[], 'shopee:105334081991', E'2026-07-29T05:17:17Z'),
  ('48561004134', E'a**********7', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81zto-mr9ldrout8u9ec']::text[], 'shopee:105639173102', E'2026-07-30T02:28:56Z'),
  ('48561004134', E'a*********d', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztl-msl2jhveu9z44b']::text[], 'shopee:108036124363', E'2026-09-01T08:48:25Z'),
  ('48561004134', E's************a', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81ztp-msesrwookrgp46']::text[], 'shopee:107620839031', E'2026-08-27T23:22:03Z'),
  ('48561004134', E'o*****a', 5, E'Semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-msrriq66h9fl71']::text[], 'shopee:108635084436', E'2026-09-06T01:22:11Z'),
  ('48561004134', E'b************g', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mu9vu5ddqadc23']::text[], 'shopee:113838512500', E'2026-10-13T23:25:09Z'),
  ('27253773838', E'i*****a', 5, E'Tekstur:cair agak kental
Efek:memberikan hasil yang bagus
Daya Serap:cepat meresap tanpa meninggalkan residu

Kenapa ada tulisan yang harus di tutup dgn stiker?
Sejauh ini masih aman sih penggunaannya...cepat meresap di kulit wajah dan melembabkan juga.
Lumayan dapet harga promo.', array['https://down-id.img.susercontent.com/file/id-11134103-7rase-m55et39b43lsca', 'https://down-id.img.susercontent.com/file/id-11134103-7rasj-m55et39b5i68d8']::text[], 'shopee:28920170468', E'2025-01-18T07:15:44Z'),
  ('27253773838', E'a*****3', 5, E'Tekstur:cair. ringan
Daya Serap:sangat bagus
Efek:efektif melindungi dari sinar UV

Yg ke 3 x nya pakai sunscreen Reglow ini. Di wajah Jd lembab. Noda hitam mulai memudar. 🥰 Cocok buat aku yg sll aktif kerja lapangan di bawah sinar matahari 🫰😍', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkb-m7alj742e3n060']::text[], 'shopee:32798631068', E'2025-03-13T11:25:21Z'),
  ('27253773838', E'i*****y', 5, E'Efek Pada Wajah:melindungi dari sinar matahari

Barang sampai dgn aman..cuma..kemasannya kenapa tulisan by  dr Shindy putri di tutup..??
Apa ini bukan produk nya dr Shindy??', array['https://down-id.img.susercontent.com/file/id-11134103-7rasl-m33ilsk13ljh9c', 'https://down-id.img.susercontent.com/file/id-11134103-7ras9-m33ilsk1503x92', 'https://down-id.img.susercontent.com/file/id-11134103-7rasd-m33ilsk17t8t55']::text[], 'shopee:19775391980', E'2024-11-27T12:14:08Z'),
  ('27253773838', E's*****i', 5, E'Tekstur:tekstur lembut
Efek:memberikan efek mencerahkan pada wajah
Keaslian:terverifikasi dan otentik

Suncreen teksturnya lembut mudah diaplikasikan melindungi wajah dari paparan sinar matahari harga ketika promo sangat terjangkau kurirnya ramah dan sopan terrima seller semoga berkah', array['https://down-id.img.susercontent.com/file/id-11134103-7ras9-m3rotmwext7h75', 'https://down-id.img.susercontent.com/file/id-11134103-7rasd-m3rotmwez7rx84', 'https://down-id.img.susercontent.com/file/id-11134103-7rask-m3rotmwf0mcd86', 'https://down-id.img.susercontent.com/file/id-11134103-7rasa-m3rotmwf20wt1b', 'https://down-id.img.susercontent.com/file/id-11134103-7rasd-m3rotmwf3fh90d']::text[], 'shopee:22492341279', E'2024-12-14T10:35:54Z'),
  ('27253773838', E'b******n', 5, E'Tekstur:lembut dan mudah di aplikasikan
Daya Serap:mudah menyerap
Efek:efektif menyamarkan noda hitam

Original, enak digunakan karna cepat meresap di kulit, membuat kulit terlihat lebih bersih dan cerah', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk7-m6gjtm7wcd1l5e', 'https://down-id.img.susercontent.com/file/id-11134103-7rbke-m6gjtm7wdrm12d']::text[], 'shopee:31317104721', E'2025-02-20T08:12:55Z'),
  ('27253773838', E'a*****e', 5, E'Efek:melindungi dari sinar uv
Efek Pada Wajah:nyaman
Kualitas:baik

Beli karena kemakan iklannya exp 02.2026 Tekstur cair berwarna putih botol spray lembut dikulit langsung menyerap dan halus ada efek ketarik dan mengkilap wajah nya.. harga lumayan ya hee', array['https://down-id.img.susercontent.com/file/id-11134103-7rasd-m1tdkfk4827v4e', 'https://down-id.img.susercontent.com/file/id-11134103-7rase-m1tdkfk4dohn42', 'https://down-id.img.susercontent.com/file/id-11134103-7rasb-m1tdkfk4ghmj3f', 'https://down-id.img.susercontent.com/file/id-11134103-7rasg-m1tdkfk4jarff2']::text[], 'shopee:17460777834', E'2024-10-26T04:45:21Z'),
  ('27253773838', E's*********8', 5, E'Tekstur:pas mantap
Daya Serap:cepat menyerap
Efek:baru 2 hari pakai sudah cukup terlihat efeknya

Mudahan cocok dengan produk ini. 
Pemakaian sunscreen diawal sedikit ada rasa sensasi sedikit perih di area lipatan hidung. 
Efek glowing nya mantap. Mudahan gak menimbulkan jerawat. Krn kulitku sensitif dg bbrp merek dan jenis sunscreen setelah pemakaian timbul jerawat.', array['https://down-id.img.susercontent.com/file/id-11134103-8224w-miu3c7y5exvq62', 'https://down-id.img.susercontent.com/file/id-11134103-8224t-miu3c7yavldsc3']::text[], 'shopee:83401942237', E'2025-12-29T11:06:06Z'),
  ('27253773838', E'w*******i', 5, E'Efek:benar-benar nyata
Efek Pada Wajah:wajah jadi glowing
Kualitas:kemasan yang baik,simple dan aman

Yeyy...senang sekali paketnya sudah sampai dengan aman. 
Semenjak pakai sunscreen ini jadi gak sering jerawatan lagi apalagi kalau mau datang bulan biasanya muncul jerawat besar ehh sekarang udah gak lagi deh semenjak aq pakai sunscreen ini, benar-benar top the best ♥️🥰', array['https://down-id.img.susercontent.com/file/id-11134103-7r990-ly20x1tocomk4a']::text[], 'shopee:15934518497', E'2024-07-23T08:39:45Z'),
  ('27253773838', E'a*****3', 5, E'Tekstur:cair
Daya Serap:oke
Efek:oke

Suka si sama sunscreenya, tapi bagi aku ga biasa make yang semprot gini kaya boros yang ada,,, lebih suka yang tekstur creamnya, semoga reglow ngeluarin sunscreen yang creamnya jga ya', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkc-m6fzrsryruzr4d']::text[], 'shopee:31309028180', E'2025-02-19T21:53:28Z'),
  ('27253773838', E'r*****k', 5, E'Tekstur:lembut dan mudah diaplikasikn oada wajah
Efek:memberikan efek mencerahkan pada kulit
Keaslian:terverifikasi dan otentik

Maaf k\' baru sempat foto, pengirimannya cepat, kurir baik, paket aman, pengemasan rapih, in syaa Allah cocok sma produknya reglow 😍😍
Klu untuk sunscreenya baru pertama kali pakai, mudah2an cocok 😇😍', array['https://down-id.img.susercontent.com/file/id-11134103-7rasl-m3sxaprdhj37f8', 'https://down-id.img.susercontent.com/file/id-11134103-7rasb-m3sxaprdixnnbb']::text[], 'shopee:22660718613', E'2024-12-15T07:19:57Z'),
  ('27253773838', E'a*****9', 5, E'Tekstur:cair
Daya Serap:lumayan
Efek:lembut dna glowing

Terimakasih sudah sampai sunscreen nya. Sempet pindah ke produk lain. Tapi malah banyak jerawat dan komedo banyak. Jadi balik lagi deh ke reglow. Thanks seller', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0j-mczy4bmcdn2wee', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0q-mczy4bmcgg7s72', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0i-mczy4bmchus8fd', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0j-mczy4bmcj9co6e']::text[], 'shopee:65424224527', E'2025-08-04T05:34:36Z'),
  ('27253773838', E'x********c', 5, E'Tekstur:cair
Efek:bagus
Kenyamanan:nyaman saat dipakai

Blm tau hasilnya krn baru pertama pakai sun screen reglow tp sdh lama pakai produk skin care reglow yg lainnya dan hasilnya bagus, memuaskan .
Semoga juga cocok pakai sun screen reglownya', array['https://down-id.img.susercontent.com/file/id-11134103-7ras9-m48y33ovh58a73', 'https://down-id.img.susercontent.com/file/id-11134103-7rasg-m48y33ovh4je9b', 'https://down-id.img.susercontent.com/file/id-11134103-7rasi-m48y33ovh4po1d', 'https://down-id.img.susercontent.com/file/id-11134103-7rask-m48y33olhj7282']::text[], 'shopee:25446303130', E'2024-12-26T13:17:53Z'),
  ('27253773838', E'r*****a', 5, E'Tekstur:cair
Efek:memberikan efek mencerahkan
Efek Pada Wajah:wajah jadi glowing

Pengiriman cepat sesuai estimasi. Tapi ga tau kenapa kok tulisan dr sindy nya ditutup stiker ya?', array['https://down-id.img.susercontent.com/file/id-11134103-7rasi-m3hmibeufgnj97', 'https://down-id.img.susercontent.com/file/id-11134103-7rask-m3hmibeugv7z95', 'https://down-id.img.susercontent.com/file/id-11134103-7rask-m3hmibeui9sf8a']::text[], 'shopee:21284232475', E'2024-12-07T10:14:11Z'),
  ('27253773838', E'a****1', 5, E'Tekstur:lembut
Daya Serap:cepat memyerap
Efek:ok

First time pake produk reglow...semoga cocok dan ada perubahan yg baik utk wajah aku..semoga hasilnya memuaskan...klo cocok aku bakalan beli lagi..tx ya seller', array['https://down-id.img.susercontent.com/file/id-11134103-8224v-mhb9z1ljkrnsa7', 'https://down-id.img.susercontent.com/file/id-11134103-8224q-mhb9z1ljm68800']::text[], 'shopee:79437334538', E'2025-11-21T01:25:13Z'),
  ('27253773838', E'n********4', 5, E'Tekstur:Cair mudah diaplikasikan
Penyerapan:Sunscreen ini cepat meresap

Paket nya udh smpe sesuai dgn pesanan. Packingnya rapih aman pk Bubble wrap Pengemasanya lumayan cepat 
Nyaman dipakai nya lembut diwajah
Semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-822wr-mp5xx6s3n8xs75', 'https://down-id.img.susercontent.com/file/id-11134103-822wr-mp5xx6s3oni885']::text[], 'shopee:99793759098', E'2026-06-07T02:32:08Z'),
  ('27253773838', E'i*****2', 5, E'Tekstur:nyaman
Daya Serap:cepat menyerap
Efek:efektid menyamarkan flek hitam

Barang sesuai dengan pesanan dan cocok untuk jenis kulit muka saya', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk0-m71r5109s6ix54', 'https://down-id.img.susercontent.com/file/id-11134103-7rbke-m71r56s3c2b1fc']::text[], 'shopee:32343883063', E'2025-03-07T03:47:05Z'),
  ('27253773838', E'n*****9', 5, E'Tekstur:menyenangkan dan sesuai harapan
Daya Serap:cepat menyerap
Efek:hasil nya sesuai harapan, beneran glass skin

Ini botol ke dua ku sunscreen reglow, awalnya belum biasa pake sunscreen spray, tapi lama2 jadi nagih, karena efeknya yg bagus banget', array['https://down-id.img.susercontent.com/file/id-11134103-7rasg-m5bbl8gk7o2gc3']::text[], 'shopee:29250756541', E'2025-01-22T10:01:34Z'),
  ('27253773838', E't*****a', 5, E'Profil Kecantikan:menarik dan bagus
Pengalaman Penggunaan:sangat antusias terhadap tekstur dan after pemakaiannya

Bagus banget! Beneran deh ini sunscreen bikin wajah tambah glowing, lembap dan cerah. Worth it banget apalagi di spray jadi gampang untuk reapply', array['https://down-id.img.susercontent.com/file/id-11134103-7r98r-lxmq23atq8q44a']::text[], 'shopee:15820841309', E'2024-07-12T15:03:25Z'),
  ('27253773838', E'r*****1', 5, E'Tekstur:cair
Daya Serap:mudah meresap
Efek:melindungi dari sinar matahari

Produk oke, pas disemprot warna cairannya putih, jadi musti diratain pakai tangan, gak langsung menyatu, efek setelahnya muka jadi cerah, expired masih lama, wangi masih normal gak menyengat, pengemasan rapi dan aman, pengiriman termasuk cepat, isi 30 ml', array['https://down-id.img.susercontent.com/file/id-11134103-81ztm-mf3t3glkwnpl61', 'https://down-id.img.susercontent.com/file/id-11134103-81ztp-mf3t3gljuqdq90', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mf3t3gljw4y654']::text[], 'shopee:75259004749', E'2025-09-26T09:07:52Z'),
  ('27253773838', E'i*****l', 5, E'Tekstur:ringan dan nyaman dipakai
Daya Serap:cepat menyerap
Efek:mencerahkan kulit

Paket diterima pd tgl 25, mmaf baru update sekrg, pengemasan aman dng bubble dan kardus, pengiriman standart, respon penjual ok, exp mash 11.2026', array['https://down-id.img.susercontent.com/file/id-11134103-7rase-m5h9nm1p6cnx67']::text[], 'shopee:29323816984', E'2025-01-26T14:00:10Z'),
  ('27253773838', E'2**********.', 5, E'Tekstur:halus
Daya Serap:menyerap
Efek:melembutkan secara efektif

Baru pertama kali pakai reglow, mudah²an cocok,Lumayanlah produk nya, soalnya belum habis, tapii enak di kulit bikin adem', array['https://down-id.img.susercontent.com/file/id-11134103-7rasa-m5gj14vpns0te5', 'https://down-id.img.susercontent.com/file/id-11134103-7ras8-m5gj14vpp6l92e', 'https://down-id.img.susercontent.com/file/id-11134103-7rasd-m5gj4rfoc3xk3e']::text[], 'shopee:29317087633', E'2025-01-26T01:37:22Z'),
  ('27253773838', E'w*****u', 5, E'Spf nya udah 50 pa+++ cocok bgt buat aku yang sering aktivitas outdor, kemasannya juga rapi, pengiriman aman', array['https://down-id.img.susercontent.com/file/id-11134103-7r991-lxbzowl8hlod9a']::text[], 'shopee:15726249510', E'2024-07-05T02:33:49Z'),
  ('27253773838', E'y*****i', 5, E'Efek:baru dicoba
Efek Pada Wajah:baru dicoba
Kualitas:bagus

Ini pertama kali saya belanja di toko ini tapi sangat puas karena toko ini sangat amanah. Awalnya saya pesan cukup banyak dan sunscreen ini tidak dikirim, tapi setelah saya komplain Alhamdulillah adminnya baik, ramah, fast respon dan langsung dikirim sunscreen nya keesokan harinya. 
Semoga sunscreen ini cocok di muka saya dan terimakasih banyak buat team admin toko ini sudah amanah dalam bekerja🤗☺️', array['https://down-id.img.susercontent.com/file/id-11134103-7ras9-m16t5n5r781ca2']::text[], 'shopee:17046671482', E'2024-10-10T09:05:07Z'),
  ('27253773838', E't*****a', 5, E'Tekstur:cair lembut dan adem
Daya Serap:memuaskan menyerap langsung  ke kulit wajah
Efek:efektif menyamarkan noda hitam dan kulit wajah terlihat cerah

Dapat harga promo, terima kasih', array['https://down-id.img.susercontent.com/file/id-11134103-8224z-mj3ip5osixvl10']::text[], 'shopee:84151283910', E'2026-01-05T01:38:56Z'),
  ('27253773838', E'a************a', 5, E'Tekstur:cair
Efek:sedikit memerah jika sedang berolah raga dibawah terik matahari
Daya Serap:cepet nyerap

Alhamdulillah reglow nya nyampe cepet banget 
Seperti biasa pengemasanya rapih.prodduk ini bener2 bagus di kulitkuh sekalipun saya hampir setiap hari panas2an olahraga.makasih ya seller malasih juga kurirnya baik', array['https://down-id.img.susercontent.com/file/id-11134103-7rasg-m556ovyojy084e', 'https://down-id.img.susercontent.com/file/id-11134103-7rask-m556ovyygq716d']::text[], 'shopee:28917245650', E'2025-01-18T02:50:13Z'),
  ('27253773838', E't*****a', 5, E'Efek:bagus
Efek Pada Wajah:lembap
Kualitas:sangat bagus

Sunscreen nya bagus dan sat set banget buat glowing, suka banget after pemakaiannya wajah aku lembap dan glowing kaya kulit sehat gitu', array['https://down-id.img.susercontent.com/file/id-11134103-7r98z-ly2a0x5bunpmf1']::text[], 'shopee:15937145249', E'2024-07-23T12:40:10Z'),
  ('27253773838', E'w*****a', 5, E'Efek:untuk mencerahkan
Efek Pada Wajah:muka
Kualitas:baik

Perlindungan dari paparan sinar matahari langsung.
Semoga membantu.
Terima kasih.', array['https://down-id.img.susercontent.com/file/id-11134103-7rase-m1cc5q5je0h38b']::text[], 'shopee:17158015182', E'2024-10-14T05:43:32Z'),
  ('27253773838', E's*********e', 5, E'Efek:baru mau coba
Tekstur:lembut

Baru mau cba. Smoga cocok ya 😇 dan ini ada sticker di tutup pake sticker. Ak buka tulisan dr. Shindily putri. Tp napa ditutup ya? Apa bukan racikan dr. Shindy lg kah.. Tq seller', array['https://down-id.img.susercontent.com/file/id-11134103-7rask-m2p1rhbsakxe64']::text[], 'shopee:19181098083', E'2024-11-17T08:46:40Z'),
  ('27253773838', E'p**********4', 5, E'Tekstur:cair
Daya Serap:menyerap
Efek:melindungi kulit dari sinar matahari

Semoga cocok, langsung coba tak ada masalah aman- aman aja,penasaran setelah pemakaian dengan hasilnya', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk7-m71x1k9d50fwe2', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk9-m71x1k9d6f0cf2', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk8-m71x1k9d7tksed']::text[], 'shopee:32346144977', E'2025-03-07T06:34:37Z'),
  ('27253773838', E'd***********h', 5, E'Tekstur:Teksturnya cair dan lembut,mudah diaplikasikan ke wajah
Penyerapan:Sunscreen ini mudah menyerap tanpa meninggalkan residu', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mr4fbhd7hhxe03', 'https://down-id.img.susercontent.com/file/id-11134103-81ztf-mr4fbhdh4g7ga8']::text[], 'shopee:105098517007', E'2026-07-26T11:38:01Z'),
  ('27253773838', E'n*******y', 5, E'Tekstur:cair lembut
Daya Serap:mudah menyerap
Efek:lembut glow up

Pengiriman cepat. Awalnya coba dulu pakai serumnya terus mulai beli night creamnya ternyata hasilnya langsung keliatan, wajah lebih lembut dan lebih cerah. Akhirnya tertarik nambah sunscreen lagi dong. Bismillah ikhtiar wajah halus cerah dan glow up. Semoga semakin banyak promonya menarik ke depannya.', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkd-m6qcjyqifprob6']::text[], 'shopee:31690521426', E'2025-02-27T04:02:03Z'),
  ('27253773838', E'n***********s', 5, E'Tekstur:mudah diaplikasikan
Daya Serap:oke
Efek:oke

Sunscreen semprot, simple untuk digunakan, pengiriman cepat, packing aman, dapat free kunciran, makasi Kak', array['https://down-id.img.susercontent.com/file/id-11134103-7ras9-m5he0an8ud9925']::text[], 'shopee:29324643483', E'2025-01-26T16:01:17Z'),
  ('27253773838', E'h**********a', 5, E'Tekstur:nyaman dan halus
Daya Serap:mudah menyerap sunscreen nya
Efek:memberikan hasil yang baru

Alhamdulillah baru saja nyampe sore ini paketnya. tadi aku udah aplikasi kan di tangan dan memang mudah menyerap. 
Baru kali ini beli produk skincare nya dokter Shindy. Next kalau ada hasilnya aku kasih tau hehehe', array['https://down-id.img.susercontent.com/file/id-11134103-8224o-mj3zrh4rc54yd9']::text[], 'shopee:84174110649', E'2026-01-05T09:46:36Z'),
  ('27253773838', E's*****i', 5, E'Tekstur:tekstur cair
Daya Serap:saat diaplikasikan mudah menyerap
Efek:efeknya membuat wajah glowing

Suncreen ini bagus, mudah menyerap dan bikin glowing', array['https://down-id.img.susercontent.com/file/id-11134103-7rbka-m750lr2rqgks68']::text[], 'shopee:32516935414', E'2025-03-09T10:44:46Z'),
  ('27253773838', E'n**********i', 5, E'Pengalaman Penggunaan:pagi siang malam. Janhan lupa membersihkan wajah terlebih dahulu
Kemasan:menarik. Tebal juga
Manfaat:harapannya dapat melindungi kulit dari sinr matahari', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mu7p78muglqc7c']::text[], 'shopee:113613340418', E'2026-10-12T10:44:13Z'),
  ('27253773838', E'3********g', 5, E'Tekstur:cair, lembut, agak lengket, cepat kering/terserap.
Efek:utk melindungi dr paparan sinar matahari/UV
Kenyamanan:sesuai

Baru pertama kali menggunakan, semoga cocok', array['https://down-id.img.susercontent.com/file/id-11134103-7rash-m4du9vjnwk647d']::text[], 'shopee:25481780838', E'2024-12-29T23:12:36Z'),
  ('27253773838', E'h****s', 5, E'Tekstur:ringan dan nyaman saat dipakai
Daya Serap:cepeat menyerap cairan tanpa meninggalkan residu
Efek:memberikan hasil yg maksimal

Membuat wajah cerah dan terlindungi dari sinar matahari', array['https://down-id.img.susercontent.com/file/id-11134103-7rbka-m9in025ui1gt02']::text[], 'shopee:41379588888', E'2025-05-08T10:28:58Z'),
  ('27253773838', E's*****8', 5, E'Tekstur:cair
Daya Serap:mudah menyerap
Efek:tone up

bagus, ada efek tone upnya juga dan mudah diaplikasikan', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk3-maqqp0dal9umf4', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk8-maqqpjt258s8e8']::text[], 'shopee:47404143330', E'2025-06-08T07:58:42Z'),
  ('27253773838', E'r*****9', 5, E'Tekstur:cair
Daya Serap:lumayan
Efek:glowing

Enak..gampang tinggal spray,hasil glowing cm kusam aja jadi nya di wajah ku', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk9-m6xivoqe38dm9f']::text[], 'shopee:32067450915', E'2025-03-04T04:55:54Z'),
  ('27253773838', E's********9', 5, E'Tekstur:lembut putih sedikit cair
Penyerapan:cepat menyerapannya

Baru mau dicoba moga”cocok mudah digunakannya tinggal cemprot aja  terimah kasih seller n soppy barangnya dibungkus rapi sekali . Semonga lancar selalu . Amin', array['https://down-id.img.susercontent.com/file/id-11134103-822wi-mp7c8ahmc5c161']::text[], 'shopee:99919622684', E'2026-06-08T01:57:48Z'),
  ('27253773838', E's************5', 5, E'Tekstur:Belum di lht , semiga cocok
Daya Serap:Belum di coba , semoga cocok
Efek:Semoga hasilnya cocok

Alhamdulillah cepat sampainya , packing rapih , ongkir gratis , baru mau coba pakai perawatan ini ,semoga cocok , tks buat tokonya , sukses buat shopee.', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mhn7dylnknpc54', 'https://down-id.img.susercontent.com/file/id-11134103-8224p-mhn7dylf591k55']::text[], 'shopee:80145170025', E'2025-11-29T10:09:34Z'),
  ('27253773838', E'n*****9', 5, E'Tekstur:lembut dan tidak menimbulkan rasa lengket
Daya Serap:cepat menyerap , cairan tanps residu
Efek:memberikan hasil yang bagus', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkd-m67p8veckg6g17']::text[], 'shopee:30922060051', E'2025-02-14T02:30:45Z'),
  ('27253773838', E'r*****i', 5, E'Tekstur:teksturnya lembut dan mudah diaplikasikan di wajah
Penyerapan:sunscreen ini mudah menyerap tanpa meninggalkan residu', array['https://down-id.img.susercontent.com/file/id-11134103-822wt-mldijs2j1s75ef', 'https://down-id.img.susercontent.com/file/id-11134103-822wj-mldijs2j7egza1']::text[], 'shopee:90748973211', E'2026-03-03T12:27:43Z'),
  ('27253773838', E's*****2', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-7rbke-m754ubc8pfflbe', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk0-m754ubc8qu0183']::text[], 'shopee:32518774876', E'2025-03-09T12:59:26Z'),
  ('27253773838', E'f***********1', 5, E'Tekstur:cair
Daya Serap:cepat menyerap
Efek:semoga benar2 bisa mengatasi flek melasma ya', array['https://down-id.img.susercontent.com/file/id-11134103-82252-mk9goujstzb681']::text[], 'shopee:87487477478', E'2026-02-03T10:53:52Z'),
  ('27253773838', E'd*****7', 5, E'Tekstur:ringan dan nyaman
Efek:memberi efek glowing pada kulit
Keaslian:asli sih sudah scan barcode

Suncreen nya ringan dan nyaman, memberi efek glowing pada kulit', array['https://down-id.img.susercontent.com/file/id-11134103-7rasb-m45nzthy1mwq42']::text[], 'shopee:24937653606', E'2024-12-24T05:32:41Z'),
  ('27253773838', E'c**********9', 5, E'Efek:bagus untuk kulit muka
Efek Pada Wajah:glowing
Kualitas:sangat baik

Alhamdulillah pesanannya udah nyampe, langsung dipake, semoga cocok, karena produk reglow lainnya udah biasa pake, mudah"an jadi tambah bagus, terimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-7rasj-m13u4sepsvrn07']::text[], 'shopee:17008418715', E'2024-10-08T07:04:50Z'),
  ('27253773838', E's*****3', 5, E'Profil Kecantikan:warna kulit
Tips Pengguna:baik
Kemasan:tebal

terimakasih paketnya sudah sampai dengan cepat dan packing nya rapi', array['https://down-id.img.susercontent.com/file/id-11134103-8224r-mklbs90rbx8n40', 'https://down-id.img.susercontent.com/file/id-11134103-8224v-mklbs90rdbt352']::text[], 'shopee:88439406718', E'2026-02-11T18:34:39Z'),
  ('27253773838', E'1*****y', 5, E'Daya Serap:cepat menyerap

2 minggu pakai, Alhamdulillah cocok dan tidak ada masalah. Wangi dan nyaman dipakai.', array['https://down-id.img.susercontent.com/file/id-11134103-7rasd-m5bf6h1dara08e']::text[], 'shopee:29253035976', E'2025-01-22T11:38:44Z'),
  ('27253773838', E'w************o', 5, E'Tekstur:cair
Efek:mencerahkan wajah
Daya Serap:mudah menyerap

Alhamdulillah cocok dg muka sy,ada hasil yg nyata,stelah berganti2 produk.smoga hasilnya makin bagus.trimkash', array['https://down-id.img.susercontent.com/file/id-11134103-7rasi-m4shvwswwmhfbc']::text[], 'shopee:27318735788', E'2025-01-09T10:32:31Z'),
  ('27253773838', E'a*****5', 5, E'Tekstur:cair
Daya Serap:cepat menyerap
Efek:membuat glowing

cepat meresapnya tetapi baunya kurang tak sedap', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk1-m91djd4ivoyl5d']::text[], 'shopee:39379431162', E'2025-04-26T08:10:46Z'),
  ('27253773838', E'f***********i', 5, E'Tekstur:ok
Efek:ok
Keaslian:ok

Pakainya butuh agak lama unt kering dan lanjut pakai bedak', array['https://down-id.img.susercontent.com/file/id-11134103-7rasb-m42pbh1s1bpm77']::text[], 'shopee:24410378231', E'2024-12-22T04:23:50Z'),
  ('27253773838', E'd*****i', 5, E'Tekstur:cair
Daya Serap:sangat cepat
Efek:kulit cerah

Bismillah semoga cocok ya😍', array['https://down-id.img.susercontent.com/file/id-11134103-8224z-mk9gbho7iu4lf9', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mk9gbho7k8p1d3']::text[], 'shopee:87487239299', E'2026-02-03T10:50:09Z'),
  ('27253773838', E'h*************a', 5, E'Tekstur:teksturnya lembut
Daya Serap:cepat meresap n bikin glowing
Efek:dengan efektif

respon cepat n barang nya berkualitas baik', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0q-mb4nswjheaec6a', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0p-mb4nswjhfoys55']::text[], 'shopee:49821597277', E'2025-06-18T02:03:56Z'),
  ('27253773838', E'k*****a', 5, E'Tekstur:cair, lengket
Daya Serap:mudah menyerap
Efek:glow

Pengiriman agak lama, padahal barengan sama yg satu paket', array['https://down-id.img.susercontent.com/file/id-11134103-8224w-mi4eyyz3nz0k5b', 'https://down-id.img.susercontent.com/file/id-11134103-8224p-mi4eyyz3pdl008', 'https://down-id.img.susercontent.com/file/id-11134103-8224p-mi4eyyz3qs5g51', 'https://down-id.img.susercontent.com/file/id-11134103-8224w-mi4eyyz3tlac96']::text[], 'shopee:81390500132', E'2025-12-11T11:20:37Z'),
  ('27253773838', E'i*******n', 5, E'mudah menyerah, bikin glowing, ga lengket, bentuk cair, ga bikin white cast', array['https://down-id.img.susercontent.com/file/id-11134103-8224u-mj9mbs290tts78', 'https://down-id.img.susercontent.com/file/id-11134103-8224r-mj9mbs2ndqtfde']::text[], 'shopee:84563934467', E'2026-01-09T08:10:59Z'),
  ('27253773838', E't**********a', 5, E'Tekstur:cair
Daya Serap:bagus
Efek:melindungi dari sinar UV

Barang udh sampe orderan yg ke 2..pengiriman cepat, dapet harga murah flash sale
.thanks', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0s-mc8icybg5c9s57', 'https://down-id.img.susercontent.com/file/id-11134103-7ra0t-mc8icybg6qu86b']::text[], 'shopee:60455637612', E'2025-07-16T00:07:20Z'),
  ('27253773838', E'd*****h', 5, E'kelembapan:kulit terasa lebih lembap dan nyaman setelah  pemakaian
daya serap:teksrutnya cepet meresap dikulit dan terasa ringan saat dipakai
efek glowing:wajah lebih glowing dan cerah', array['https://down-id.img.susercontent.com/file/id-11134103-81zte-mvaejkxxe70n26']::text[], 'shopee:117265498948', E'2026-11-08T13:43:44Z'),
  ('27253773838', E's*****2', 5, E'kelembapan:kulit terasa lebih lembab setelah pemakaian
daya serap:tekstur nya cepat meresap di kulit dan terasa ringan
efek glowing:setelah di pakai ,wajah terasa lebih glowing dan tampak lebih cerah', array['https://down-id.img.susercontent.com/file/id-11134103-81ztm-mvqq8uho31twd7']::text[], 'shopee:118623990115', E'2026-11-20T00:03:20Z'),
  ('27253773838', E'r********t', 5, E'daya serap:mudah meresap dan ringan di pakai
kelembapan:terasa lebih lembab
melindungi dari sinar UV:membntu melindungin kulit dari paparan sinar matahari

Pengiriman cepat sblm Estimasi
Pelayanan penjual cept Respon Ramah
 klau sudah hbis bli lagi
Karena sudah cocok di muka saya', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mvygt0oqtkp696']::text[], 'shopee:119111320903', E'2026-11-25T10:12:22Z'),
  ('27253773838', E'i*****h', 5, E'efek glowing:bagus
kelembapan:lembab
aroma:soft

Beralih ke prdn ini, sebelumnya sepaket daek spot
Semoga bersahabat cocok dengan keluhan
Terimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mu4mmxgsg9hi48', 'https://down-id.img.susercontent.com/file/id-11134103-81ztj-mu4mmxgupqf94e']::text[], 'shopee:113285451867', E'2026-10-10T07:08:32Z'),
  ('27253773838', E'd*****a', 5, E'Tekstur:sesuai harapan
Efek:sesuai harapan
Daya Serap:mudah menyerap

Semua oke. Eh tapi kok ada tulisan by dr Cindy di tube yg ditutup, kenapa ya?', array['https://down-id.img.susercontent.com/file/id-11134103-7rash-m53pa9i1ytig42', 'https://down-id.img.susercontent.com/file/id-11134103-7rasb-m53pa9i2082wcc', 'https://down-id.img.susercontent.com/file/id-11134103-7rasi-m53pa9i21mnc39']::text[], 'shopee:28904798555', E'2025-01-17T01:55:01Z'),
  ('27253773838', E'u*************o', 5, E'Tekstur:bagus sesuai yang di harapkan
Daya Serap:sangat bagus ringan saat di gunakan
Efek:melembabkan, melembutkan dan untuk melindungi kulit dari paparan sinar uv', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk4-m6pbzqfjqsn05d']::text[], 'shopee:31596089880', E'2025-02-26T11:08:11Z'),
  ('27253773838', E'n***********1', 5, E'Tekstur:ringan sesuai harapan
Daya Serap:cukup memuaskan
Efek:memberikan hasil yang bagus', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkb-m66alxn9vdc09f', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk1-m66alxn9wrwgd1']::text[], 'shopee:30850419990', E'2025-02-13T02:48:57Z'),
  ('27253773838', E'w********1', 5, E'Tekstur:lembut, mudah diaplikasikan
Penyerapan:secap meresap

Kemasan baik, pengiriman cepat, produk ORI dan expired masih lama', array['https://down-id.img.susercontent.com/file/id-11134103-822wu-mne672ax45xd29', 'https://down-id.img.susercontent.com/file/id-11134103-822wr-mne672bajdada7', 'https://down-id.img.susercontent.com/file/id-11134103-822wh-mne672b58c1vc0', 'https://down-id.img.susercontent.com/file/id-11134103-822wk-mne672av7c3n45']::text[], 'shopee:96765106843', E'2026-04-23T10:06:53Z'),
  ('27253773838', E'n*****6', 5, E'Tekstur:belum dibuka
Efek:belum dicoba
Keaslian:asli original insyaalloh

Alhamdulillah pesanan reglow ss udah sampe, dibungkus rapi dan aman,ini pertama kali coba semoga cocok dan bermanfaat buat kulit saya , dapat harga diskon pas 1212, terimakasih seller semoga tokonya semakin sukses terimakasih juga pak kurir semoga rejekinya lancar aamiin', array['https://down-id.img.susercontent.com/file/id-11134103-7rasd-m3u5mks8wr8ub1']::text[], 'shopee:22897093247', E'2024-12-16T04:05:16Z'),
  ('27253773838', E'm******e', 5, E'Tekstur:lembut
Daya Serap:sangat cepat
Efek:mencerahkan

Barang yang dipesan sesuai dengan pesanan dan murah', array['https://down-id.img.susercontent.com/file/id-11134103-7rasb-m5lfxvzz67ggba', 'https://down-id.img.susercontent.com/file/id-11134103-7rask-m5lfxvzz7m0w82']::text[], 'shopee:29610381922', E'2025-01-29T12:13:31Z'),
  ('27253773838', E'r*****u', 5, E'Tekstur:lembut
Daya Serap:mudah terserap
Efek:mencerahkan kulit muka

Pesanan sampai dengan aman, 
Jumlah dan jenis sesuai pesanan.
Penjual responsif
Pengiriman sesuai estimasi
Terimakasih penjual, kurir dan shopee', array['https://down-id.img.susercontent.com/file/id-11134103-7rasc-m5nom9fkaxubdc']::text[], 'shopee:29757461389', E'2025-01-31T01:56:49Z'),
  ('27253773838', E's*****8', 5, E'Tekstur:cair
Daya Serap:cepat menyerap
Efek:tone up

bagus banget, cukup di semprot dan ada efwk tone upnya', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk1-maqqv6lfe3899d', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk6-maqqvpnlhyop1d']::text[], 'shopee:47404205040', E'2025-06-08T08:03:25Z'),
  ('27253773838', E'u*****h', 5, E'Tekstur:mudah diaplikasikan, tekstur cair warna kek foundation
Daya Serap:baik
Efek:ada rasa perih dimata

Baik tapi aku kurang teliti, baru nyadar kalo PA plus nya hanya 3 gak 4', array['https://down-id.img.susercontent.com/file/id-11134103-81ztd-mfki0xfec0ll65']::text[], 'shopee:75563021752', E'2025-10-08T01:50:17Z'),
  ('27253773838', E'i*****a', 5, E'Tekstur:cair
Daya Serap:cepat
Efek:glowing

Kualitas produk baik produk original pemgiriman cepat pemakaiannya sangat enak recomended seller', array['https://down-id.img.susercontent.com/file/id-11134103-81ztk-mexx7868i4nb22']::text[], 'shopee:74660562707', E'2025-09-22T06:07:46Z'),
  ('27253773838', E'a*****a', 5, E'Tekstur:cair spray
Daya Serap:cepat menyerap
Efek:menyamarkan noda hitam

Semoga produk re glow cocok di kulit saya yg kusam supaya lebih bersih dan cerah', array['https://down-id.img.susercontent.com/file/id-11134103-8224x-mj44qjk3rldx42', 'https://down-id.img.susercontent.com/file/id-11134103-8224w-mj44qjk3szyd10', 'https://down-id.img.susercontent.com/file/id-11134103-8224t-mj44qjk3ueitdb', 'https://down-id.img.susercontent.com/file/id-11134103-8224z-mj44qjk3vt39a9']::text[], 'shopee:84176843949', E'2026-01-05T12:19:29Z'),
  ('27253773838', E'd*****h', 5, E'Tekstur:mudah di aplikasikan
Efek:bagus
Keaslian:asli

Padahal berharap photocard arbani, buat koleksi, eh tapi tetep gak dapet juga, tp cocok ke wajah sunscreen nya', array['https://down-id.img.susercontent.com/file/id-11134103-7rase-m3q7esr5ab6757']::text[], 'shopee:22434809245', E'2024-12-13T09:43:50Z'),
  ('27253773838', E'j************4', 5, E'Tekstur:lembut
Efek:mencerahkan wajah dan melindungi dari sinar matahari
Keaslian:ori

Trimaksh KK barang sudah sampai dengan cepat mudah mudahan cocok di wajah sya karna ini baru mau coba, klo cocok nanti maubprsan lagi', array['https://down-id.img.susercontent.com/file/id-11134103-7rasl-m3zq92eu86m032']::text[], 'shopee:24067598328', E'2024-12-20T01:43:51Z'),
  ('27253773838', E'f************a', 5, E'daya serap:semoga cepet meresap
aroma:enak dan nyaman
kelembapan:kulit terasa lembab

Terima kasih kak', array['https://down-id.img.susercontent.com/file/id-11134103-81ztc-muhuucbxutxg22']::text[], 'shopee:114603194075', E'2026-10-19T13:27:55Z'),
  ('27253773838', E'n*********i', 5, E'Tekstur:cair
Efek:mencerahkan
Efek Pada Wajah:baik

Semoga cocok ..karena belum dicoba jadi belum tahu hasilnya', array['https://down-id.img.susercontent.com/file/id-11134103-7rask-m3f28wxtarmgd8', 'https://down-id.img.susercontent.com/file/id-11134103-7rasi-m3f28wxtc66wff', 'https://down-id.img.susercontent.com/file/id-11134103-7rask-m3f28wxtdkrcaf', 'https://down-id.img.susercontent.com/file/id-11134103-7rasm-m3f28wxtezbs5e', 'https://down-id.img.susercontent.com/file/id-11134103-7rasj-m3f28wxtgdw8d0']::text[], 'shopee:20683629588', E'2024-12-05T14:15:38Z'),
  ('27253773838', E'b***************1', 5, E'Tekstur:ringan
Daya Serap:cepat meresap
Efek:glow up

Alhamdulillah pesanan sudah sampai dengan aman, packing nya rapih banget,produknya juga 100% asli,,GK nyesel aku langganan di sini
Dan aku akan selalu menjadi pelanggan di sini,karena sudah terbukti hasilnya glow up banget', array['https://down-id.img.susercontent.com/file/id-11134103-7rasl-m5jtzef2kfpe77']::text[], 'shopee:29532337590', E'2025-01-28T09:06:35Z'),
  ('27253773838', E'a*****a', 5, E'Tekstur:memiliki tekstur yang lembut
Efek:memberikan efek cerah pada kulit
Keaslian:terjamin asli

👍👍', array['https://down-id.img.susercontent.com/file/id-11134103-7rasc-m3rhhig3eqnjb8']::text[], 'shopee:22489209647', E'2024-12-14T07:05:27Z'),
  ('27253773838', E'm********d', 5, E'Tekstur:cair
Daya Serap:baik
Efek:melindungi kulit dari SU

Barang udh nyampek...trimakacieh 🫰', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkb-m81yt7hftizi98', 'https://down-id.img.susercontent.com/file/id-11134103-7rbkd-m81yt7hfuxjy1c', 'https://down-id.img.susercontent.com/file/id-11134103-7rbk7-m81yt7hfwc4eae']::text[], 'shopee:35212675216', E'2025-04-01T12:49:11Z'),
  ('27253773838', E't*************7', 5, E'Tekstur:tekstur cair
Penyerapan:sunscreen cepat meresap

Ini di semprot tapi aku kurang suka teksturnya karena jadi berminyak di wajah', array['https://down-id.img.susercontent.com/file/id-11134103-822wu-mnc6hxerowzp2c', 'https://down-id.img.susercontent.com/file/id-11134103-822wt-mnc6hxerqbk50e']::text[], 'shopee:96594362388', E'2026-04-22T00:49:12Z'),
  ('27253773838', E'o*****0', 5, E'Tekstur:bagus
Daya Serap:memuaskan sekali
Efek:menembutkan wajah

Tekstur cair, pakaging bagus, aman,  siap beli disitu lagi nanti', array['https://down-id.img.susercontent.com/file/id-11134103-81ztq-mey5oo8wtw5f6d']::text[], 'shopee:74668549582', E'2025-09-22T10:03:55Z'),
  ('27253773838', E'u*****p', 5, E'Tekstur:cair
Daya Serap:blm tau
Efek:blm tau

Baru pertama beli ss ini. Mudah2an cocok di muka q. Klo mois nya udah cocok..', array['https://down-id.img.susercontent.com/file/id-11134103-7rasc-m62kid5y4ewy53']::text[], 'shopee:30592042554', E'2025-02-10T12:09:43Z'),
  ('27253773838', E'w***********7', 5, E'Tekstur:lembut
Daya Serap:cepat menresap
Efek:menyamarkan noda hitam

Pengemasan d pengiriman cepat, mksh kak', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk5-m6rud0antdl5ad']::text[], 'shopee:31764093627', E'2025-02-28T05:10:57Z'),
  ('27253773838', E't*********a', 5, E'Efek:belom coba
Efek Pada Wajah:belom coba
Kualitas:belom coba

Barang yang datang sesuai dengan pesanan, barang baru pertama kali di beli dan belom di coba, jika cocok Insyaalloh order kembali. Pengiriman cepat bgt👌🏻', array['https://down-id.img.susercontent.com/file/id-11134103-7rash-m1ku6zqtoh1708']::text[], 'shopee:17265191327', E'2024-10-20T04:37:43Z'),
  ('27253773838', E'k***********t', 5, E'Efek:bikin cerah
Tekstur:cair
Efek Pada Wajah:glowing dan mencerahkan

bagus bgt pas udah diaplikasiin ke muka bikin glowinggg🩷🩷🩷', array['https://down-id.img.susercontent.com/file/id-11134103-7rasm-m2dmyjqfjzii18']::text[], 'shopee:18043830525', E'2024-11-09T08:51:58Z'),
  ('27253773838', E'f*****i', 5, E'aroma:kalem
melindungi dari sinar UV:melindungi kulit dr sinar UV
daya serap:baik

Barang cepat dtg dan packing aman,semoga cocok.tq seller dan pak kurir🙏🏻', array['https://down-id.img.susercontent.com/file/id-11134103-81ztg-murj6vx8n0ub87', 'https://down-id.img.susercontent.com/file/id-11134103-81ztf-murj6vx8ofer41']::text[], 'shopee:115509036800', E'2026-10-26T12:52:41Z'),
  ('27253773838', E'a************g', 5, E'Barang ori, ada barcode nya...expired masih lama, mencerahkan kulit gak perlu pakai krim atau bedak udah auto glowing, suka sama product reglow🥰🥰
Terima kasih Shopee, Kak Seller dan Mas Kurir...berkah buat semua🤲🤲🤲', array['https://down-id.img.susercontent.com/file/id-11134103-82252-mg5u8awnso3xe9', 'https://down-id.img.susercontent.com/file/id-11134103-82252-mg5u8awnu2odfd']::text[], 'shopee:77298106721', E'2025-10-23T00:42:28Z'),
  ('27253773838', E'd******i', 5, E'Tekstur:lembut
Daya Serap:cukup
Efek:proteksi

Makasih seller, barang dah sampai. Baru pertama kali coba 🙏🏻🙏🏻', array['https://down-id.img.susercontent.com/file/id-11134103-7ra0j-mc2r3b93p60138']::text[], 'shopee:59402385249', E'2025-07-11T23:20:07Z'),
  ('27253773838', E'a****a', 5, E'Tekstur:cair, lembut
Penyerapan:sunscreen cpt meresap, cuman lebih baik jgn yg di botol semprot sprti ini krn nyemprotnya jadi ke mana2, tapi di wadah crem sprti biasa aja

Ini sdh mau habis, agak cerah sih cuman belum trlalu kelihatan, mau coba order lagi', array[]::text[], 'shopee:93914323616', E'2026-03-30T18:30:36Z'),
  ('27253773838', E'l************3', 5, E'Tekstur:belum di lihat
Daya Serap:belum di coba
Efek:semoga cocok

Baru pertama kali mau pakai semoga cocok soalnya kulitku sensitif .pengiriman cepat packing rapi jadi tidak mudah bocor', array['https://down-id.img.susercontent.com/file/id-11134103-7rasg-m59ghm7eifsy49']::text[], 'shopee:29161532717', E'2025-01-21T02:38:58Z'),
  ('27253773838', E'6********r', 5, E'Tekstur:sangat lembut dan nyaman
Efek:memberikan hasil yg bagus
Kenyamanan:sangat cocok untuk kulit

Makasih paketnya udah sampai sesuai AQ suka semoga cocok dengan kulitque ya makasi tokonya amanah...', array['https://down-id.img.susercontent.com/file/id-11134103-7ras9-m4fjjpvyd9oa77']::text[], 'shopee:25494446379', E'2024-12-31T03:44:24Z'),
  ('27253773838', E'a*****n', 5, E'', array['https://down-id.img.susercontent.com/file/id-11134103-7rash-m4a23mwjsqm233']::text[], 'shopee:25453401059', E'2024-12-27T07:24:13Z'),
  ('27253773838', E'a*********7', 5, E'Tekstur:cair dan lembut mudah diaplikasikan ke wajah
Penyerapan:menyerap dengan baik

Lihat reviewnya bagus bagus semoga cocok diwajahku bisa makin cerah bersih dan sehat pengiriman aman dan cepat', array[]::text[], 'shopee:99775909881', E'2026-06-07T01:24:33Z'),
  ('27253773838', E'l*****7', 5, E'Tekstur:memiliki tekstur yang bagus
Daya Serap:cukup
Efek:efektif menyamarkan noda hitam

Terimakasih', array['https://down-id.img.susercontent.com/file/id-11134103-7rbkc-m7tf70nw66gn71']::text[], 'shopee:34215801393', E'2025-03-26T13:10:24Z'),
  ('27253773838', E't**********7', 5, E'Tekstur:cair dan lembut, mudah di play di muka

Sangat cocok di aku yang sering terpapar sinar matahari', array['https://down-id.img.susercontent.com/file/id-11134103-81ztc-mt2anyhheupu2d', 'https://down-id.img.susercontent.com/file/id-11134103-81ztd-mt2anyhdcrnp36', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mt2anyhde685cb', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mt2anyhdfksl16', 'https://down-id.img.susercontent.com/file/id-11134103-81zte-mt2anyhdgzd108']::text[], 'shopee:109636595840', E'2026-09-13T10:29:29Z'),
  ('27253773838', E'd******h', 5, E'Tekstur:bentuknya spray ternyata ya
Penyerapan:trial dulu besok deh

Semoga next ada sunscreen bentuk cream', array['https://down-id.img.susercontent.com/file/id-11134103-822wk-mmvo8txgl3b772']::text[], 'shopee:95350709954', E'2026-04-10T11:06:22Z'),
  ('27253773838', E'd*****b', 5, E'Tekstur:terasa berminyak setelah dipakai
Daya Serap:cepat meresap
Efek:memberikan efek mencerahkan diwajah', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk5-ma2nvndi7bbh35']::text[], 'shopee:43544700960', E'2025-05-22T11:06:48Z'),
  ('27253773838', E'i*******s', 5, E'Tekstur:setelah di aplikasi,serasa melembabkn kulit wajah.
Daya Serap:sangat mudah menyerap
Efek:hasilnya bagus', array['https://down-id.img.susercontent.com/file/id-11134103-7rbk0-matga0xvb3aj8c']::text[], 'shopee:47801126771', E'2025-06-10T05:45:14Z'),
  ('27253773838', E'a*****a', 5, E'Alhamdulillah paketnya datang dengan cepat. Tapi   penyok sedikit, Barcotnya di tempel. Semoga bener asli. Sukses selalu untuk tokonya. semoga tetap amanah', array['https://down-id.img.susercontent.com/file/id-11134103-8224r-mgkhtzyugqh584', 'https://down-id.img.susercontent.com/file/id-11134103-82251-mgkhtzyui51l8e', 'https://down-id.img.susercontent.com/file/id-11134103-8224o-mgkhtzyujjm1c7']::text[], 'shopee:78102142058', E'2025-11-02T10:57:50Z'),
  ('27253773838', E'e*****7', 5, E'Tekstur:cair ringan
Efek:efek glowing
Keaslian:asli

Sat set tinggal semprot
Dan tidak ada warna nya jadi aman sekali buat tone kulit apapun', array[]::text[], 'shopee:24073309847', E'2024-12-20T07:37:06Z'),
  ('27253773838', E'i*************7', 5, E'Tekstur:cair

Agak kaget ternyata sunscreen ini di semprot gtu
Semoga baik lh manfaat nyaa', array['https://down-id.img.susercontent.com/file/id-11134103-81ztj-mq224jnmwnbf89']::text[], 'shopee:102669386415', E'2026-06-29T14:28:25Z'),
  ('27253773838', E's*****************3', 5, E'Tekstur:kental
Efek:mencerahkan kulit
Efek Pada Wajah:cerah

Perdana gunakan sunsreen ini
Mudah2 an sesuai dg yg di promo2 buat cerah 
Barang cepat datang dari prediksi keren', array['https://down-id.img.susercontent.com/file/id-11134103-7rasm-m37tknkdj36i36']::text[], 'shopee:19971276906', E'2024-11-30T12:24:34Z')
) as v(shopee_id, name, rating, text, photos, ext_id, reviewed_at)
join products p on p.shopee_id = v.shopee_id
on conflict (ext_id) do nothing;
