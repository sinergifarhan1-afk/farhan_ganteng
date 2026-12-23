import { provinceKey } from "./region";
import type { CheckoutSecrets, CheckoutSettings } from "./config";
import { enabledMethods, snapJsUrl } from "./midtrans";
import { productVouchers, shipVouchers, type CheckoutProduct } from "./pricing";

const REST = "/api/checkout";
const digits = (s: string) => String(s ?? "").replace(/\D+/g, "");

/** JSON yang aman ditaruh di dalam <script>. */
export function safeJson(v: unknown): string {
  return JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

interface CheckoutInput {
  settings: CheckoutSettings;
  secrets: CheckoutSecrets;
  products: Record<string, CheckoutProduct>;
  store: { vouchers?: unknown; store_name?: unknown; badge_all?: unknown };
  now: Date;
  pixels?: { key: string; id: string }[];
}

/** window.RGCS_CONFIG untuk rgcs.js (bentuk sama dengan RGC_Shopee::render). Kunci rahasia tidak pernah ikut. */
export function checkoutConfig({ settings, secrets, products, store, now, pixels = [] }: CheckoutInput) {
  const payMethods: { key: string; label: string; group: string; desc: string }[] = [];
  if (settings.cod_enabled) payMethods.push({ key: "cod", label: "COD - Bayar di Tempat", group: "Bayar di Tempat", desc: "Bayar tunai ke kurir saat paket diterima" });
  if (secrets.midtrans.serverKey && secrets.midtrans.clientKey) {
    for (const [key, m] of Object.entries(enabledMethods(settings))) payMethods.push({ key, label: m.label, group: m.group, desc: m.desc });
  }
  const ship = shipVouchers(store, now);
  return {
    rest: REST,
    snapJs: snapJsUrl(secrets.midtrans.production),
    clientKey: secrets.midtrans.clientKey,
    thankyouUrl: "/terima-kasih",
    shop: { name: String(store.store_name ?? "").trim() || "Reglow Official", badge: String(store.badge_all ?? "").trim() },
    adminWa: digits(settings.admin_whatsapp),
    products: Object.values(products).map((p) => ({ id: p.id, name: p.name, price: p.price, image: p.image, compare: p.compare_price, catalog: p.catalog, ...(p.stock !== undefined && p.stock !== null ? { stock: p.stock } : {}) })),
    limited: false,
    cartKey: "rgt_cart",
    preselect: [] as string[],
    payMethods,
    pixels,
    feePercent: Math.max(0, Number(settings.service_fee_percent) || 0),
    otherFee: Math.max(0, Math.round(Number(settings.other_fee) || 0)),
    /** Provinsi tanpa COD (dicocokkan dengan label kecamatan di browser, server tetap memeriksa). */
    codBlocked: (settings.cod_blocked_provinces ?? []).map(provinceKey),
    vouchers: {
      tiers: productVouchers(store, now),
      shipCod: ship.cod.value,
      shipCodMin: ship.cod.min,
      shipOnline: ship.online.value,
      shipOnlineMin: ship.online.min,
    },
  };
}

/** window.RGCT_CONFIG untuk rgct.js (bentuk sama dengan RGC_Thankyou::render). */
export function thankyouConfig({ settings, secrets }: { settings: CheckoutSettings; secrets: CheckoutSecrets }) {
  return {
    rest: REST,
    snapJs: snapJsUrl(secrets.midtrans.production),
    clientKey: secrets.midtrans.clientKey,
    adminWa: digits(settings.admin_whatsapp),
    waText: settings.thankyou_wa_text,
    shopUrl: "/",
  };
}
