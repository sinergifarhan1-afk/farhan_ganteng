/**
 * Satu kode untuk beberapa toko. Tiap deploy (project Vercel) memilih tokonya lewat env STORE_ID.
 * Produk, harga, voucher, dan kunci checkout dipakai bersama; yang beda per toko: brand yang tampil,
 * identitas toko (pengaturan per toko), Meta Pixel, dan awalan kode order.
 */
export const BRANDS = { reglow: "Reglow", amura: "Amura", purela: "Purela" } as const;
export type Brand = keyof typeof BRANDS;
export const BRAND_IDS = Object.keys(BRANDS) as Brand[];
export const isBrand = (v: unknown): v is Brand => typeof v === "string" && v in BRANDS;

export interface StoreDef {
  id: string;
  /** Harga kartu memakai varian pertama yang masih ada stoknya, dan "Merek" di spesifikasi memakai brand produk. */
  accurateCards?: boolean;
  /** Nama untuk admin (pemilih toko, daftar order). */
  label: string;
  /** Judul tab browser (halaman toko memakai nama toko dari Pengaturan Toko). */
  title: string;
  description: string;
  brands: Brand[];
  /** Awalan kode order, mis. RGI-261217-AB12CD. Harus beda per toko karena akun Midtrans sama. */
  orderPrefix: string;
  /** Gaya tampilan: "marketplace" (ala Shopee, oranye) "appleseed" (aplikasi skincare: latar aurora, kartu kaca, tombol hitam),
   *  atau "space" (My Beauty Space: hijau mint, kartu lembut, scan wajah). */
  theme: StoreTheme;
  /** Pop-up dan notifikasi web. Toko tanpa tanda ini tidak memuat skripnya, tidak punya menunya, dan API-nya menjawab 404. */
  popups?: boolean;
  /** Pencarian longgar: "darkspot" menemukan "Dark Spot". Tanpa tanda ini hanya potongan nama yang persis. */
  flexibleSearch?: boolean;
  /** Tombol unduh bukti bayar (PNG) di detail order. */
  paymentProof?: boolean;
  /** Desain admin dan login baru (components/admin-new). Tanpa tanda ini admin memakai tampilan lama (components/admin). */
  newAdmin?: boolean;
  /** Link buat password yang sudah terkirim tetap berlaku saat link baru dibuat. Tanpa tanda ini link baru mematikan yang lama. */
  keepSetupLinks?: boolean;
  /** Journey otomatis (Admin -> Journey dan Tugas CS). Tanpa tanda ini menunya tidak ada dan API-nya menjawab 404. */
  journeys?: boolean;
}

export type StoreTheme = "marketplace" | "appleseed" | "space";

/** Warna aksen bawaan per gaya tampilan, dipakai bila admin belum memilih warna sendiri. */
export const THEME_ACCENT: Record<StoreTheme, string> = { marketplace: "#ee4d2d", appleseed: "#15131C", space: "#4E6B4B" };

export const DEFAULT_STORE_ID = "reglow";

export const STORES: Record<string, StoreDef> = {
  reglow: {
    id: "reglow", label: "reglowindonesia.com", title: "Reglow Indonesia", description: "Toko resmi Reglow Skincare: 100% original, terdaftar BPOM.",
    brands: ["reglow"], orderPrefix: "RGI", theme: "marketplace",
  },
  ceritacantikku: {
    accurateCards: true,
    id: "ceritacantikku", label: "bydokshin.com", title: "Cerita Cantikku", description: "Toko resmi Reglow dan Amura: 100% original, terdaftar BPOM.",
    brands: ["reglow", "amura"], orderPrefix: "CCK", theme: "appleseed", popups: true, flexibleSearch: true, paymentProof: true, keepSetupLinks: true, journeys: true, newAdmin: true,
  },
  mybeautyspace: {
    id: "mybeautyspace", label: "mybeautyspace.id", title: "My Beauty Space", description: "Toko resmi Reglow, Amura, dan Purela: 100% original, terdaftar BPOM.",
    brands: ["reglow", "amura", "purela"], orderPrefix: "MBS", theme: "space",
  },
};

export const STORE_LIST = Object.values(STORES);

export function storeById(id: string | null | undefined): StoreDef {
  return STORES[String(id ?? "").trim()] ?? STORES[DEFAULT_STORE_ID];
}

/** Toko milik deploy ini (env STORE_ID). Kosong atau tidak dikenal = reglowindonesia.com. */
export function currentStore(): StoreDef {
  return storeById(process.env.STORE_ID);
}

export const isDefaultStore = (s: StoreDef) => s.id === DEFAULT_STORE_ID;

/** Warna aksen toko: pilihan admin, kecuali masih warna bawaan lama (#ee4d2d) di toko bergaya lain. */
export function storeAccent(site: StoreDef, saved: unknown): string {
  const v = String(saved || "").trim();
  if (!v || (v.toLowerCase() === THEME_ACCENT.marketplace && site.theme !== "marketplace")) return THEME_ACCENT[site.theme];
  return v;
}
