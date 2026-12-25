import { eventRuleError, eventRuleText, MAX_WAIT, type EventRule } from "@/lib/track/event-rule";

/** Pilihan aturan pop-up. Dipakai server (validasi) dan formulir admin; penentunya ada di public/store/popup-rules.js. */
export const TRIGGERS = {
  event: { label: "Setelah event tertentu", unit: "detik", min: 0, max: MAX_WAIT, initial: 30, help: "Memakai event yang sama dengan halaman Perilaku Pengunjung." },
  delay: { label: "Setelah beberapa detik di toko", unit: "detik", min: 0, max: 600, initial: 3, help: "Dihitung sejak toko dibuka." },
  product_idle: { label: "Lama di halaman produk tanpa tambah ke keranjang", unit: "detik", min: 5, max: 600, initial: 30, help: "Batal bila produk itu masuk keranjang sebelum waktunya habis." },
  scroll: { label: "Sudah menggulir halaman", unit: "persen", min: 5, max: 100, initial: 50, help: "Dihitung ulang setiap pindah halaman." },
  idle: { label: "Diam tanpa menyentuh layar", unit: "detik", min: 5, max: 600, initial: 30, help: "Tab yang sedang tidak dilihat tidak dihitung." },
  exit: { label: "Hendak keluar", unit: "", min: 0, max: 0, initial: 0, help: "Muncul saat kursor keluar lewat atas jendela. Hanya bekerja di desktop." },
  views: { label: "Sudah melihat beberapa produk tanpa tambah ke keranjang", unit: "produk", min: 2, max: 30, initial: 3, help: "Dihitung selama satu kunjungan, produk yang sama dihitung sekali." },
  added: { label: "Tepat setelah tambah ke keranjang", unit: "", min: 0, max: 0, initial: 0, help: "Tidak muncul untuk Beli Sekarang, karena pembeli langsung dibawa ke checkout." },
  cart: { label: "Keranjang berisi tapi belum checkout", unit: "menit", min: 1, max: 1440, initial: 10, help: "Dihitung sejak terakhir menambah produk, dan muncul saat pengunjung membuka toko." },
  search_empty: { label: "Pencarian tanpa hasil", unit: "", min: 0, max: 0, initial: 0, help: "" },
} as const;
export type Trigger = keyof typeof TRIGGERS;
export const TRIGGER_KEYS = Object.keys(TRIGGERS) as [Trigger, ...Trigger[]];

export const PAGES = { home: "Beranda toko", catalog: "Daftar produk dan kategori", product: "Detail produk", cart: "Keranjang", search: "Hasil pencarian" } as const;
export type Page = keyof typeof PAGES;
export const PAGE_KEYS = Object.keys(PAGES) as [Page, ...Page[]];

export const DEVICES = { all: "HP dan desktop", phone: "HP saja", desktop: "Desktop saja" } as const;
export const VISITORS = { all: "Semua pengunjung", new: "Pengunjung baru", returning: "Pengunjung yang kembali" } as const;
export const CARTS = { all: "Kosong atau berisi", empty: "Keranjang kosong", filled: "Keranjang berisi" } as const;

export interface RuleFields {
  trigger_type: Trigger; trigger_value: number; pages: Page[];
  /** Hanya untuk pemicu event; tunggunya memakai trigger_value. */
  event_name: string; event_count: number; event_not: string; event_product: string;
  device: keyof typeof DEVICES; visitor: keyof typeof VISITORS; cart: keyof typeof CARTS;
}

export const eventRuleOf = (r: Omit<RuleFields, "pages">): EventRule => ({ event: r.event_name, count: r.event_count, not: r.event_not, wait: r.trigger_value, product: r.event_product });

/** Gabungan pemicu dan syarat yang tidak akan pernah terpenuhi. null = bisa berjalan. */
export function impossible(r: RuleFields): string | null {
  const only = (p: Page) => r.pages.length > 0 && !r.pages.includes(p);
  if (r.trigger_type === "event") return eventRuleError(eventRuleOf(r));
  if (r.trigger_type === "exit" && r.device === "phone") return "Pemicu Hendak keluar hanya bekerja di desktop. Pilih perangkat desktop atau semua.";
  if (r.trigger_type === "product_idle" && only("product")) return "Pemicu ini butuh halaman Detail produk. Centang halaman itu, atau kosongkan pilihan halaman.";
  if (r.trigger_type === "search_empty" && only("search")) return "Pemicu ini butuh halaman Hasil pencarian. Centang halaman itu, atau kosongkan pilihan halaman.";
  if ((r.trigger_type === "cart" || r.trigger_type === "added") && r.cart === "empty") return "Pemicu ini hanya terjadi saat keranjang berisi. Ubah syarat keranjangnya.";
  return null;
}

export const triggerText = (r: RuleFields, productName?: string) => {
  if (r.trigger_type === "event") return eventRuleText(eventRuleOf(r), productName);
  const t = TRIGGERS[r.trigger_type];
  return t.unit ? `${t.label}: ${r.trigger_value} ${t.unit}` : t.label;
};

export function conditionText(r: RuleFields): string {
  const parts = [r.pages.length ? r.pages.map((p) => PAGES[p]).join(", ") : "Semua halaman toko"];
  if (r.device !== "all") parts.push(DEVICES[r.device]);
  if (r.visitor !== "all") parts.push(VISITORS[r.visitor]);
  if (r.cart !== "all") parts.push(CARTS[r.cart]);
  return parts.join(" / ");
}
