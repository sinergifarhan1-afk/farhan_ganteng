// Disalin dari plugin Reglow Toko 1.17.1 lewat config/reglow.php (port Laravel). Kunci rahasia ada di env.
export const config = {
    "categories": {
        "rice-pdrn-series": "Rice PDRN Series",
        "korean-glass-skin": "Korean Glass Skin",
        "glowing-skin-treatment": "Glowing Skin Treatment",
        "skin-barrier-series": "Skin Barrier Series",
        "sunscreen": "Sunscreen",
        "peeling-eksfoliasi": "Peeling & Eksfoliasi",
        "treatment-khusus": "Treatment Khusus",
        "body-care": "Body Care",
        "paket-hemat": "Paket Hemat",
        "lainnya": "Lainnya"
    },
    "sku_series": {
        "RG-RPC-80": "rice-pdrn-series",
        "RG-RES-50": "rice-pdrn-series",
        "RG-RSR-20": "rice-pdrn-series",
        "RG-RDC-20": "rice-pdrn-series",
        "RG-RNC-20": "rice-pdrn-series",
        "RG-REP-20": "rice-pdrn-series",
        "RG-PDRN": "rice-pdrn-series",
        "RG-PDRN2": "rice-pdrn-series",
        "RG-PDRN3": "rice-pdrn-series",
        "RG-PDRN8": "rice-pdrn-series",
        "RG-PDRN9": "rice-pdrn-series",
        "RG-PG-20": "korean-glass-skin",
        "RG-IW-20": "korean-glass-skin",
        "RG-UGSM": "korean-glass-skin",
        "RGSR": "korean-glass-skin",
        "RGNC": "korean-glass-skin",
        "RGSM": "korean-glass-skin",
        "RG-SPC-90": "glowing-skin-treatment",
        "RG-SPB-150": "glowing-skin-treatment",
        "RG-RJ-20": "glowing-skin-treatment",
        "RGFW": "glowing-skin-treatment",
        "RGTN": "glowing-skin-treatment",
        "RGDC": "glowing-skin-treatment",
        "DARKSPOT": "glowing-skin-treatment",
        "RG-CB-30": "skin-barrier-series",
        "RG-CEH-100": "skin-barrier-series",
        "RG-AH-100": "skin-barrier-series",
        "RGMO": "skin-barrier-series",
        "NED-RG-CEH-100": "skin-barrier-series",
        "RG-SL-30": "sunscreen",
        "RG-TUS-30": "sunscreen",
        "RG-PSY-30": "sunscreen",
        "RGSS": "sunscreen",
        "RG-SP-50": "peeling-eksfoliasi",
        "RG-TE-20": "peeling-eksfoliasi",
        "RGPS": "peeling-eksfoliasi",
        "NED-RG-TE-20": "peeling-eksfoliasi",
        "RG-DA-15": "treatment-khusus",
        "RG-GG-50": "treatment-khusus",
        "RG-LBS-4": "treatment-khusus",
        "RG-SB": "body-care",
        "RG-SB-180": "body-care",
        "RG-SB-50": "body-care",
        "BUT": "lainnya"
    },
    "concerns": {
        "kusam": "Kusam & warna kulit tidak merata",
        "flek": "Flek hitam / bekas jerawat",
        "tekstur": "Pori besar & tekstur kasar",
        "jerawat": "Jerawat aktif",
        "barrier": "Kemerahan / skin barrier lemah",
        "aging": "Garis halus & kurang kenyal",
        "kering": "Kulit kering & kasar"
    },
    "skin_types": {
        "berminyak": "Berminyak",
        "kering": "Kering",
        "kombinasi": "Kombinasi",
        "normal": "Normal",
        "sensitif": "Sensitif"
    },
    "times": {
        "pagi": "Pagi",
        "malam": "Malam",
        "pagi-malam": "Pagi & Malam"
    },
    "defaults": {
        "store_name": "Reglow Indonesia Official Store",
        "store_logo": "",
        "store_cover": "",
        "store_rating": "4.9",
        "store_followers": "74,8RB",
        "store_videos": "40",
        "store_stats": "24RB+ Membeli Lagi\n164RB+ Terjual\n756RB+ Masuk Keranjang",
        "chat_url": "",
        "live_url": "https://id.shp.ee/WuCCQK5s",
        "live_video": "https://bundacantikalami.com/wp-content/uploads/2026/12/live.mp4",
        "live_brands": {},
        "live_source": "video",
        "live_offline": "hide",
        "live_chat": "web",
        "chat_badwords": "",
        "yt_channel": "",
        "weight_default": "200",
        "badge_all": "Mall",
        "accent": "#ee4d2d",
        "banners": [],
        "vouchers": [
            {
                "code": "DISKON10",
                "type": "nominal",
                "value": 10000,
                "min": 60000,
                "max": 0,
                "label": "Diskon Rp10RB",
                "until": null
            },
            {
                "code": "DISKON20",
                "type": "nominal",
                "value": 20000,
                "min": 150000,
                "max": 0,
                "label": "Diskon Rp20RB",
                "until": null
            },
            {
                "code": "DISKON25",
                "type": "nominal",
                "value": 25000,
                "min": 200000,
                "max": 0,
                "label": "Diskon Rp25RB",
                "until": null
            },
            {
                "code": "DISKON40",
                "type": "nominal",
                "value": 40000,
                "min": 300000,
                "max": 0,
                "label": "Diskon Rp40RB",
                "until": null
            },
            {
                "code": "ONGKIRCOD10",
                "type": "ongkir_cod",
                "value": 10000,
                "min": 0,
                "max": 0,
                "label": "Gratis Ongkir s/d Rp10RB",
                "until": null
            },
            {
                "code": "ONGKIRTF20",
                "type": "ongkir_tf",
                "value": 20000,
                "min": 0,
                "max": 0,
                "label": "Gratis Ongkir s/d Rp20RB",
                "until": null
            }
        ],
        "trust_badges": [
            {
                "title": "100% Original",
                "text": "Langsung dari Reglow"
            },
            {
                "title": "Terdaftar BPOM",
                "text": "No. BPOM di tiap produk"
            },
            {
                "title": "Halal",
                "text": "Bersertifikat halal"
            }
        ],
        "membership_enabled": "",
        "membership_title": "Gabung Brand Membership",
        "membership_text": "Nikmati keuntungan eksklusif: voucher member, info promo lebih dulu, dan hadiah ulang tahun.",
        "membership_url": ""
    }
} as const;

export type SettingKey = keyof typeof config.defaults;
