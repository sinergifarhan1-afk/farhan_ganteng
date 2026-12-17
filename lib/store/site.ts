/**
 * Satu kode untuk beberapa toko. Tiap deploy (project Vercel) memilih tokonya lewat env STORE_ID.
 * Produk, harga, voucher, dan kunci checkout dipakai bersama; yang beda per toko: brand yang tampil,
 * identitas toko (pengaturan per toko), Meta Pixel, dan awalan kode order.
 */
export const BRANDS = { reglow: "Reglow", amura: "Amura" } as const;
export type Brand = keyof typeof BRANDS;
export const BRAND_IDS = Object.keys(BRANDS) as Brand[];
export const isBrand = (v: unknown): v is Brand => typeof v === "string" && v in BRANDS;

export interface StoreDef {
  id: string;
  /** Nama untuk admin (pemilih toko, daftar order). */
  label: string;
  /** Judul tab browser (halaman toko memakai nama toko dari Pengaturan Toko). */
  title: string;
  description: string;
  brands: Brand[];
  /** Awalan kode order, mis. RGI-261217-AB12CD. Harus beda per toko karena akun Midtrans sama. */
  orderPrefix: string;
}

export const DEFAULT_STORE_ID = "reglow";

export const STORES: Record<string, StoreDef> = {
  reglow: {
    id: "reglow", label: "reglowindonesia.com", title: "Reglow Indonesia", description: "Toko resmi Reglow Skincare: 100% original, terdaftar BPOM.",
    brands: ["reglow"], orderPrefix: "RGI",
  },
  ceritacantikku: {
    id: "ceritacantikku", label: "ceritacantikku.com", title: "Cerita Cantikku", description: "Toko resmi Reglow dan Amura: 100% original, terdaftar BPOM.",
    brands: ["reglow", "amura"], orderPrefix: "CCK",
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
