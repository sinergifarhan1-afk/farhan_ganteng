/**
 * Aturan event: "setelah X terjadi N kali, tunggu T detik, selama Y belum terjadi".
 * Tidak tahu soal pop-up, jadi bisa dipakai campaign lain. Penentunya di public/store/event-rule.js (browser dan server).
 */
import { EVENTS, eventLabel, type EventName } from "./events";

export interface EventRule { event: string; count: number; /** "" = tanpa pembatal */ not: string; /** detik */ wait: number; /** slug, "" = produk apa saja */ product: string }

/** Event yang benar-benar dipancarkan halaman toko (toko.js track). Event checkout tidak terlihat dari toko, jadi tidak ada di sini. */
export const RULE_EVENTS = [
  "ViewCategory", "ViewContent", "ProductInterest", "SelectVariant", "ViewReviews", "Search", "AddToCart", "RemoveFromCart", "ViewCart", "ViewLive", "Contact", "ClaimVoucher",
] as const satisfies readonly EventName[];
/** Event yang selalu tentang satu produk (membawa _slug). */
export const PRODUCT_EVENTS: readonly string[] = ["ViewContent", "ProductInterest", "SelectVariant", "ViewReviews", "AddToCart", "RemoveFromCart"];
export const EVENT_OPTIONS = Object.fromEntries(RULE_EVENTS.map((e) => [e, EVENTS[e].label])) as Record<string, string>;
export const MAX_COUNT = 20, MAX_WAIT = 3600;

const known = (e: string) => (RULE_EVENTS as readonly string[]).includes(e);
const within = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;

/** Alasan aturan ditolak, atau null bila bisa dipakai. */
export function eventRuleError(r: EventRule): string | null {
  if (!known(r.event)) return "Pilih event yang memulai aturan ini.";
  if (r.not && !known(r.not)) return "Event pembatal tidak dikenal.";
  if (r.not === r.event) return "Event pembatal harus berbeda dari event yang memulai.";
  if (!within(r.count, 1, MAX_COUNT)) return `Jumlah kejadian diisi 1 sampai ${MAX_COUNT}.`;
  if (!within(r.wait, 0, MAX_WAIT)) return `Waktu tunggu diisi 0 sampai ${MAX_WAIT} detik.`;
  if (r.product && !PRODUCT_EVENTS.includes(r.event)) return "Pilihan produk hanya untuk event tentang satu produk.";
  if (r.product && !/^[a-z0-9][a-z0-9._-]{0,199}$/i.test(r.product)) return "Produk tidak valid.";
  return null;
}

export function eventRuleText(r: EventRule, productName = r.product): string {
  const start = r.wait > 0 ? `${r.wait} detik setelah` : "Langsung setelah";
  const stop = r.not ? `, selama "${eventLabel(r.not)}" belum terjadi sesudahnya` : "";
  return `${start} "${eventLabel(r.event)}"${r.product ? ` untuk ${productName}` : ""} terjadi ${r.count} kali${stop}`;
}
