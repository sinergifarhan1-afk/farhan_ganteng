/**
 * Daftar event perilaku pengunjung. Satu sumber untuk browser (lewat config) dan server.
 * meta: "standard" = event standar Meta, "custom" = event kustom (tetap terlihat di Events Manager).
 *       "none" = catatan internal dashboard, tidak pernah dikirim ke Meta maupun TikTok dan tidak ikut corong.
 * tiktok: nama event standar TikTok, atau null bila hanya dicatat di dashboard + Meta.
 */
export const EVENTS = {
  PageView: { meta: "standard", tiktok: null, label: "Buka halaman" },
  ViewCategory: { meta: "custom", tiktok: null, label: "Lihat katalog/kategori" },
  ViewContent: { meta: "standard", tiktok: "ViewContent", label: "Lihat produk" },
  Search: { meta: "standard", tiktok: "Search", label: "Cari" },
  SelectVariant: { meta: "custom", tiktok: null, label: "Pilih varian" },
  ViewReviews: { meta: "custom", tiktok: null, label: "Baca ulasan" },
  ProductInterest: { meta: "custom", tiktok: null, label: "Tertarik produk" },
  AddToCart: { meta: "standard", tiktok: "AddToCart", label: "Tambah ke keranjang" },
  RemoveFromCart: { meta: "custom", tiktok: null, label: "Hapus dari keranjang" },
  ViewCart: { meta: "custom", tiktok: null, label: "Buka keranjang" },
  InitiateCheckout: { meta: "standard", tiktok: "InitiateCheckout", label: "Mulai checkout" },
  AddPaymentInfo: { meta: "standard", tiktok: "AddPaymentInfo", label: "Pilih pembayaran" },
  Purchase: { meta: "standard", tiktok: "CompletePayment", label: "Beli" },
  ViewLive: { meta: "custom", tiktok: null, label: "Tonton Live" },
  Contact: { meta: "standard", tiktok: "Contact", label: "Chat penjual" },
  ClaimVoucher: { meta: "custom", tiktok: null, label: "Klaim voucher" },
  ApplyVoucherCode: { meta: "custom", tiktok: null, label: "Pakai kode voucher" },
  PopupShown: { meta: "none", tiktok: null, label: "Pop-up tampil" },
  PopupClicked: { meta: "none", tiktok: null, label: "Klik pop-up" },
  PopupClosed: { meta: "none", tiktok: null, label: "Tutup pop-up" },
  PushEnabled: { meta: "none", tiktok: null, label: "Aktifkan notifikasi" },
} as const;

export type EventName = keyof typeof EVENTS;

export const isEvent = (n: unknown): n is EventName => typeof n === "string" && Object.prototype.hasOwnProperty.call(EVENTS, n);
export const metaKind = (n: EventName) => EVENTS[n].meta;
export const tiktokName = (n: EventName): string | null => EVENTS[n].tiktok;
export const eventLabel = (n: string) => (isEvent(n) ? EVENTS[n].label : n);

/** Dikirim ke Meta CAPI/TikTok Events API oleh alur pesanan (event_id IC-/PUR- + kode order), bukan oleh /api/track. */
export const isOwnedByOrder = (n: EventName) => n === "InitiateCheckout" || n === "Purchase";

export const isInternal = (n: EventName) => EVENTS[n].meta === "none";

/** Peta ringkas untuk browser: m = s(tandar)/c(ustom)/"" (tidak dikirim), t = nama TikTok ("" = tidak dikirim). Catatan internal hanya ikut bila diminta (toko dengan pop-up). */
export function browserMap(internal = false): Record<string, { m: "s" | "c" | ""; t: string }> {
  return Object.fromEntries((Object.keys(EVENTS) as EventName[]).filter((k) => internal || !isInternal(k)).map((k) => [k, EVENTS[k]] as const).map(([k, v]) => [k, { m: v.meta === "none" ? "" : v.meta === "standard" ? "s" : "c", t: v.tiktok ?? "" }]));
}
