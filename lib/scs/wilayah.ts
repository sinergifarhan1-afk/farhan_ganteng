/**
 * Kota atau Kabupaten untuk nama daerah dari RajaOngkir ("Bogor" -> "Kota Bogor" / "Kabupaten Bogor").
 * Sumber: paket npm idn-area-data 4.0.1 (kode wilayah Kemendagri). Nama yang tidak ada di KOTA dan KOTA_KEMBAR adalah kabupaten.
 */

/** Hanya ada kotanya (tidak ada kabupaten bernama sama). */
export const KOTA: readonly string[] = [
  "Ambon", "Balikpapan", "Banda Aceh", "Bandar Lampung", "Banjarbaru", "Banjarmasin", "Batam", "Batu", "Bau Bau", "Bengkulu",
  "Binjai", "Bitung", "Bontang", "Bukittinggi", "Cilegon", "Cimahi", "Denpasar", "Depok", "Dumai", "Gunungsitoli",
  "Jakarta Barat", "Jakarta Pusat", "Jakarta Selatan", "Jakarta Timur", "Jakarta Utara", "Jambi", "Kendari", "Kotamobagu",
  "Langsa", "Lhokseumawe", "Lubuk Linggau", "Makassar", "Manado", "Mataram", "Medan", "Metro", "Padang", "Padang Panjang",
  "Padangsidimpuan", "Pagar Alam", "Palangkaraya", "Palembang", "Palopo", "Palu", "Pangkal Pinang", "Parepare", "Pariaman",
  "Payakumbuh", "Pekanbaru", "Pematangsiantar", "Pontianak", "Prabumulih", "Sabang", "Salatiga", "Samarinda", "Sawahlunto",
  "Sibolga", "Singkawang", "Subulussalam", "Sungai Penuh", "Surabaya", "Surakarta", "Tangerang Selatan", "Tanjungbalai",
  "Tanjung Pinang", "Tarakan", "Tebing Tinggi", "Ternate", "Tidore Kepulauan", "Tomohon", "Tual", "Yogyakarta",
];

/** Hanya ada kabupatennya. */
export const KABUPATEN: readonly string[] = [
  "Aceh Barat", "Aceh Barat Daya", "Aceh Besar", "Aceh Jaya", "Aceh Selatan", "Aceh Singkil", "Aceh Tamiang", "Aceh Tengah",
  "Aceh Tenggara", "Aceh Timur", "Aceh Utara", "Agam", "Alor", "Asahan", "Asmat", "Badung", "Balangan", "Bandung Barat",
  "Banggai", "Banggai Kepulauan", "Banggai Laut", "Bangka", "Bangka Barat", "Bangkalan", "Bangka Selatan", "Bangka Tengah",
  "Bangli", "Banjarnegara", "Bantaeng", "Bantul", "Banyuasin", "Banyumas", "Banyuwangi", "Barito Kuala", "Barito Selatan",
  "Barito Timur", "Barito Utara", "Barru", "Batang", "Batanghari", "Batu Bara", "Belitung", "Belitung Timur", "Belu",
  "Bener Meriah", "Bengkalis", "Bengkayang", "Bengkulu Selatan", "Bengkulu Tengah", "Bengkulu Utara", "Berau", "Biak Numfor",
  "Bintan", "Bireuen", "Blora", "Boalemo", "Bojonegoro", "Bolaang Mongondow", "Bolaang Mongondow Selatan",
  "Bolaang Mongondow Timur", "Bolaang Mongondow Utara", "Bombana", "Bondowoso", "Bone", "Bone Bolango", "Boven Digoel",
  "Boyolali", "Brebes", "Buleleng", "Bulukumba", "Bulungan", "Bungo", "Buol", "Buru", "Buru Selatan", "Buton", "Buton Selatan",
  "Buton Tengah", "Buton Utara", "Ciamis", "Cianjur", "Cilacap", "Dairi", "Deiyai", "Deli Serdang", "Demak", "Dharmasraya",
  "Dogiyai", "Dompu", "Donggala", "Empat Lawang", "Ende", "Enrekang", "Fak Fak", "Flores Timur", "Garut", "Gayo Lues", "Gianyar",
  "Gorontalo Utara", "Gowa", "Gresik", "Grobogan", "Gunungkidul", "Gunung Mas", "Halmahera Barat", "Halmahera Selatan",
  "Halmahera Tengah", "Halmahera Timur", "Halmahera Utara", "Hulu Sungai Selatan", "Hulu Sungai Tengah", "Hulu Sungai Utara",
  "Humbang Hasundutan", "Indragiri Hilir", "Indragiri Hulu", "Indramayu", "Intan Jaya", "Jayawijaya", "Jember", "Jembrana",
  "Jeneponto", "Jepara", "Jombang", "Kaimana", "Kampar", "Kapuas", "Kapuas Hulu", "Karanganyar", "Karangasem", "Karawang",
  "Karimun", "Karo", "Katingan", "Kaur", "Kayong Utara", "Kebumen", "Keerom", "Kendal", "Kepahiang", "Kepulauan Anambas",
  "Kepulauan Aru", "Kepulauan Mentawai", "Kepulauan Meranti", "Kepulauan Sangihe", "Kepulauan Selayar", "Kepulauan Seribu",
  "Kepulauan Siau Tagulandang Biaro", "Kepulauan Sula", "Kepulauan Talaud", "Kepulauan Tanimbar", "Kepulauan Yapen", "Kerinci",
  "Ketapang", "Klaten", "Klungkung", "Kolaka", "Kolaka Timur", "Kolaka Utara", "Konawe", "Konawe Kepulauan", "Konawe Selatan",
  "Konawe Utara", "Kotabaru", "Kotawaringin Barat", "Kotawaringin Timur", "Kuantan Singingi", "Kubu Raya", "Kudus",
  "Kulon Progo", "Kuningan", "Kutai Barat", "Kutai Kartanegara", "Kutai Timur", "Labuhanbatu", "Labuhanbatu Selatan",
  "Labuhanbatu Utara", "Lahat", "Lamandau", "Lamongan", "Lampung Barat", "Lampung Selatan", "Lampung Tengah", "Lampung Timur",
  "Lampung Utara", "Landak", "Langkat", "Lanny Jaya", "Lebak", "Lebong", "Lembata", "Lima Puluh Kota", "Lingga", "Lombok Barat",
  "Lombok Tengah", "Lombok Timur", "Lombok Utara", "Lumajang", "Luwu", "Luwu Timur", "Luwu Utara", "Magetan", "Mahakam Ulu",
  "Majalengka", "Majene", "Malaka", "Malinau", "Maluku Barat Daya", "Maluku Tengah", "Maluku Tenggara", "Mamasa",
  "Mamberamo Raya", "Mamberamo Tengah", "Mamuju", "Mamuju Tengah", "Mandailing Natal", "Manggarai", "Manggarai Barat",
  "Manggarai Timur", "Manokwari", "Manokwari Selatan", "Mappi", "Maros", "Maybrat", "Melawi", "Mempawah", "Merangin", "Merauke",
  "Mesuji", "Mimika", "Minahasa", "Minahasa Selatan", "Minahasa Tenggara", "Minahasa Utara", "Morowali", "Morowali Utara",
  "Muara Enim", "Muaro Jambi", "Mukomuko", "Muna", "Muna Barat", "Murung Raya", "Musi Banyuasin", "Musi Rawas",
  "Musi Rawas Utara", "Nabire", "Nagan Raya", "Nagekeo", "Natuna", "Nduga", "Ngada", "Nganjuk", "Ngawi", "Nias", "Nias Barat",
  "Nias Selatan", "Nias Utara", "Nunukan", "Ogan Ilir", "Ogan Komering Ilir", "Ogan Komering Ulu", "Ogan Komering Ulu Selatan",
  "Ogan Komering Ulu Timur", "Pacitan", "Padang Lawas", "Padang Lawas Utara", "Padang Pariaman", "Pakpak Bharat", "Pamekasan",
  "Pandeglang", "Pangandaran", "Pangkajene dan Kepulauan", "Paniai", "Parigi Moutong", "Pasaman", "Pasaman Barat", "Pasangkayu",
  "Paser", "Pati", "Pegunungan Arfak", "Pegunungan Bintang", "Pelalawan", "Pemalang", "Penajam Paser Utara",
  "Penukal Abab Lematang Ilir", "Pesawaran", "Pesisir Barat", "Pesisir Selatan", "Pidie", "Pidie Jaya", "Pinrang", "Pohuwato",
  "Polewali Mandar", "Ponorogo", "Poso", "Pringsewu", "Pulang Pisau", "Pulau Morotai", "Pulau Taliabu", "Puncak", "Puncak Jaya",
  "Purbalingga", "Purwakarta", "Purworejo", "Raja Ampat", "Rejang Lebong", "Rembang", "Rokan Hilir", "Rokan Hulu", "Rote Ndao",
  "Sabu Raijua", "Sambas", "Samosir", "Sampang", "Sanggau", "Sarmi", "Sarolangun", "Sekadau", "Seluma", "Seram Bagian Barat",
  "Seram Bagian Timur", "Serdang Bedagai", "Seruyan", "Siak", "Sidenreng Rappang", "Sidoarjo", "Sigi", "Sijunjung", "Sikka",
  "Simalungun", "Simeulue", "Sinjai", "Sintang", "Situbondo", "Sleman", "Solok Selatan", "Soppeng", "Sorong Selatan", "Sragen",
  "Subang", "Sukamara", "Sukoharjo", "Sumba Barat", "Sumba Barat Daya", "Sumba Tengah", "Sumba Timur", "Sumbawa",
  "Sumbawa Barat", "Sumedang", "Sumenep", "Supiori", "Tabalong", "Tabanan", "Takalar", "Tambrauw", "Tanah Bumbu", "Tanah Datar",
  "Tanah Laut", "Tana Tidung", "Tana Toraja", "Tanggamus", "Tanjung Jabung Barat", "Tanjung Jabung Timur", "Tapanuli Selatan",
  "Tapanuli Tengah", "Tapanuli Utara", "Tapin", "Tebo", "Teluk Bintuni", "Teluk Wondama", "Temanggung", "Timor Tengah Selatan",
  "Timor Tengah Utara", "Toba", "Tojo Una Una", "Tolikara", "Toli-Toli", "Toraja Utara", "Trenggalek", "Tuban", "Tulang Bawang",
  "Tulang Bawang Barat", "Tulungagung", "Wajo", "Wakatobi", "Waropen", "Way Kanan", "Wonogiri", "Wonosobo", "Yahukimo", "Yalimo",
];

/** Kota dan kabupaten bernama sama: dibedakan lewat kecamatan milik kotanya. */
export const KOTA_KEMBAR: Record<string, readonly string[]> = {
  "Bandung": [
    "Sukasari", "Coblong", "Babakan Ciparay", "Bojongloa Kaler", "Andir", "Cicendo", "Sukajadi", "Cidadap", "Bandung Wetan",
    "Astanaanyar", "Regol", "Batununggal", "Lengkong", "Cibeunying Kidul", "Bandung Kulon", "Kiaracondong", "Bojongloa Kidul",
    "Cibeunying Kaler", "Sumur Bandung", "Antapani", "Bandung Kidul", "Buahbatu", "Rancasari", "Arcamanik", "Cibiru",
    "Ujungberung", "Gedebage", "Panyileukan", "Cinambo", "Mandalajati",
  ],
  "Banjar": [
    "Banjar", "Pataruman", "Purwaharja", "Langensari",
  ],
  "Bekasi": [
    "Bekasi Timur", "Bekasi Barat", "Bekasi Utara", "Bekasi Selatan", "Rawalumbu", "Medansatria", "Bantargebang", "Pondokgede",
    "Jatiasih", "Jatisampurna", "Mustikajaya", "Pondokmelati",
  ],
  "Bima": [
    "Rasanae Barat", "Rasanae Timur", "Asakota", "Raba", "Mpunda",
  ],
  "Blitar": [
    "Kepanjenkidul", "Sukorejo", "Sananwetan",
  ],
  "Bogor": [
    "Bogor Selatan", "Bogor Timur", "Bogor Tengah", "Bogor Barat", "Bogor Utara", "Tanah Sareal",
  ],
  "Cirebon": [
    "Kejaksan", "Lemahwungkuk", "Harjamukti", "Pekalipan", "Kesambi",
  ],
  "Gorontalo": [
    "Kota Barat", "Kota Selatan", "Kota Utara", "Dungingi", "Kota Timur", "Kota Tengah", "Sipatana", "Dumbo Raya",
    "Hulonthalangi",
  ],
  "Jayapura": [
    "Jayapura Utara", "Jayapura Selatan", "Abepura", "Muara Tami", "Heram",
  ],
  "Kediri": [
    "Mojoroto", "Kota", "Pesantren",
  ],
  "Kupang": [
    "Alak", "Maulafa", "Kelapa Lima", "Oebobo", "Kota Raja", "Kota Lama",
  ],
  "Madiun": [
    "Kartoharjo", "Manguharjo", "Taman",
  ],
  "Magelang": [
    "Magelang Selatan", "Magelang Utara", "Magelang Tengah",
  ],
  "Malang": [
    "Blimbing", "Klojen", "Kedungkandang", "Sukun", "Lowokwaru",
  ],
  "Mojokerto": [
    "Prajuritkulon", "Magersari", "Kranggan",
  ],
  "Pasuruan": [
    "Gadingrejo", "Purworejo", "Bugul Kidul", "Panggungrejo",
  ],
  "Pekalongan": [
    "Pekalongan Barat", "Pekalongan Timur", "Pekalongan Utara", "Pekalongan Selatan",
  ],
  "Probolinggo": [
    "Kademangan", "Wonoasih", "Mayangan", "Kanigaran", "Kedopok",
  ],
  "Semarang": [
    "Semarang Tengah", "Semarang Utara", "Semarang Timur", "Gayamsari", "Genuk", "Pedurungan", "Semarang Selatan", "Candisari",
    "Gajahmungkur", "Tembalang", "Banyumanik", "Gunungpati", "Semarang Barat", "Mijen", "Ngaliyan", "Tugu",
  ],
  "Serang": [
    "Serang", "Kasemen", "Walantaka", "Curug", "Cipocok Jaya", "Taktakan",
  ],
  "Solok": [
    "Lubuk Sikarah", "Tanjung Harapan",
  ],
  "Sorong": [
    "Sorong", "Sorong Timur", "Sorong Barat", "Sorong Kepulauan", "Sorong Utara", "Sorong Manoi", "Sorong Kota", "Klaurung",
    "Malaimsimsa", "Maladum Mes",
  ],
  "Sukabumi": [
    "Gunung Puyuh", "Cikole", "Citamiang", "Warudoyong", "Baros", "Lembursitu", "Cibeureum",
  ],
  "Tangerang": [
    "Tangerang", "Jatiuwung", "Batuceper", "Benda", "Cipondoh", "Ciledug", "Karawaci", "Periuk", "Cibodas", "Neglasari",
    "Pinang", "Karang Tengah", "Larangan",
  ],
  "Tasikmalaya": [
    "Cihideung", "Cipedes", "Tawang", "Indihiang", "Kawalu", "Cibeureum", "Tamansari", "Mangkubumi", "Bungursari", "Purbaratu",
  ],
  "Tegal": [
    "Tegal Barat", "Tegal Timur", "Tegal Selatan", "Margadana",
  ],
};
