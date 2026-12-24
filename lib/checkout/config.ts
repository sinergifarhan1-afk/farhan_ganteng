import { PROVINCES } from "./region";
import { z } from "zod";
import type { Db } from "@/lib/db/sql";
import { putSetting, settingKey } from "@/lib/settings";
import type { StoreDef } from "@/lib/store/site";

/** Pengaturan checkout non-rahasia. Default sama dengan plugin Reglow Checkout 1.14.0, kecuali ongkir default RajaOngkir. */
export const CHECKOUT_DEFAULTS = {
  shipping_provider: "rajaongkir" as "rajaongkir" | "lincah",
  rajaongkir_couriers: "jne:jnt",
  rajaongkir_origin_id: "",
  rajaongkir_origin_label: "",
  lincah_sandbox: true,
  lincah_sender_type: "picked up" as "picked up" | "drop off",
  lincah_couriers: "",
  lincah_dimension_unit: "mm" as "mm" | "cm" | "m",
  lincah_auto_ship: true,
  origin_name: "",
  origin_address_ref: "",
  origin_district_code: "",
  origin_district_name: "",
  origin_contact_name: "",
  origin_contact_phone: "",
  origin_print_name: "Reglow Official",
  origin_print_phone: "",
  hide_services: "JTR, SPS",
  cod_enabled: true,
  service_fee_percent: 4,
  other_fee: 0,
  /** Poin pelanggan berlaku untuk pesanan sejak tanggal ini (YYYY-MM-DD, WIB). Kosong = poin mati. */
  points_since: "",
  /** Kirim order ke SCS untuk pesanan yang closing sejak tanggal ini (YYYY-MM-DD, WIB). Kosong = mati. */
  scs_since: "",
  /** Link sosial di /akun → Hubungi Kami. Kosong = tidak ditampilkan. */
  instagram_url: "",
  tiktok_url: "",
  /** Provinsi tanpa COD (hanya transfer), nama seperti di lib/checkout/region.ts. */
  cod_blocked_provinces: [] as string[],
  eta_buffer: 1,
  eta_buffer_remote: 3,
  eta_remote_areas: "Papua, Maluku, Nusa Tenggara Timur",
  eta_fallback: "1",
  midtrans_enabled_payments: "",
  midtrans_expiry_minutes: 1440,
  admin_whatsapp: "",
  thankyou_wa_text: "Halo admin, saya sudah order {kode}",
};

export type CheckoutSettings = typeof CHECKOUT_DEFAULTS;

const text = z.string().trim().max(500);
const bool = z.preprocess((v) => v === true || v === "1" || v === "true" || v === "yes", z.boolean());
const int = (min: number, max: number) => z.coerce.number().int().min(min).max(max);

export const checkoutSettingsSchema = z.object({
  shipping_provider: z.enum(["rajaongkir", "lincah"]),
  rajaongkir_couriers: text,
  rajaongkir_origin_id: text,
  rajaongkir_origin_label: text,
  lincah_sandbox: bool,
  lincah_sender_type: z.enum(["picked up", "drop off"]),
  lincah_couriers: text,
  lincah_dimension_unit: z.enum(["mm", "cm", "m"]),
  lincah_auto_ship: bool,
  origin_name: text,
  origin_address_ref: text,
  origin_district_code: text,
  origin_district_name: text,
  origin_contact_name: text,
  origin_contact_phone: text,
  origin_print_name: text,
  origin_print_phone: text,
  hide_services: text,
  cod_enabled: bool,
  service_fee_percent: z.coerce.number().min(0, "Biaya layanan tidak boleh negatif").max(50),
  cod_blocked_provinces: z.array(z.string().max(40)).max(38).refine((a) => a.every((x) => (PROVINCES as readonly string[]).includes(x)), "Provinsi tidak dikenal"),
  instagram_url: z.string().trim().max(200).refine((v) => v === "" || /^https:\/\/(www\.)?instagram\.com\//.test(v), "Link Instagram harus diawali https://instagram.com/"),
  tiktok_url: z.string().trim().max(200).refine((v) => v === "" || /^https:\/\/(www\.)?tiktok\.com\//.test(v), "Link TikTok harus diawali https://tiktok.com/"),
  points_since: z.string().trim().regex(/^(\d{4}-\d{2}-\d{2})?$/, "Tanggal poin harus YYYY-MM-DD atau kosong"),
  scs_since: z.string().trim().refine((v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), "Tanggal mulai SCS harus YYYY-MM-DD atau kosong"),
  other_fee: z.coerce.number().int("Biaya lainnya harus angka bulat").min(0, "Biaya lainnya tidak boleh negatif").max(100000),
  eta_buffer: int(0, 30),
  eta_buffer_remote: int(0, 30),
  eta_remote_areas: text,
  eta_fallback: z.string().trim().regex(/^\d+(\s*-\s*\d+)?$/, "Format estimasi: angka atau rentang, mis. 1 atau 2-3"),
  midtrans_enabled_payments: text,
  midtrans_expiry_minutes: int(15, 10080),
  admin_whatsapp: text,
  thankyou_wa_text: text,
}).partial().strict();

export type CheckoutSettingsInput = z.input<typeof checkoutSettingsSchema>;

const KEYS = Object.keys(CHECKOUT_DEFAULTS);

/** Pengaturan checkout milik satu toko (default: toko deploy ini). */
export async function getCheckoutSettings(db: Db, site?: Pick<StoreDef, "id">): Promise<CheckoutSettings> {
  const keys = KEYS.map((k) => settingKey(k, site));
  const rows = await db.query<{ key: string; value: unknown }>("select key, value from settings where key = any($1)", [keys]);
  const out: Record<string, unknown> = { ...CHECKOUT_DEFAULTS };
  for (const r of rows) out[r.key.split("@")[0]] = r.value;
  return out as CheckoutSettings;
}

export async function saveCheckoutSettings(db: Db, input: CheckoutSettingsInput, site?: Pick<StoreDef, "id">): Promise<void> {
  const s = checkoutSettingsSchema.parse(input);
  await db.tx(async (t) => {
    for (const [k, v] of Object.entries(s)) await putSetting(t, k, v, site);
  });
}

export interface CheckoutSecrets {
  midtrans: { serverKey: string; clientKey: string; production: boolean };
  rajaongkirKey: string;
  lincah: { token: string; partnerId: string; webhookSecret: string };
  siteUrl: string;
  /** Webhook n8n untuk WhatsApp otomatis ke pembeli setelah closing (lib/customer/auto-access.ts). */
  waAccess?: { url: string; secret: string };
  /** Webhook n8n untuk pengingat bayar order transfer (lib/checkout/pay-reminder.ts). Rahasia sama dengan waAccess. */
  waReminderUrl?: string;
  /** Kunci API order SCS (lib/scs/push.ts). Berbeda per toko; isian admin menang atas Vercel. */
  scsKey?: string;
}

type Env = Record<string, string | undefined>;

/**
 * Kunci rahasia (hanya kode server): Environment Variables Vercel, atau bila kosong, isian Admin
 * (tabel `secrets`, dibaca lewat loadCheckoutSecrets).
 */
export function checkoutSecrets(env: Env = process.env, stored: Record<string, string | undefined> = {}): CheckoutSecrets {
  const v = (k: string) => (env[k] ?? "").trim() || (stored[k] ?? "").trim();
  return {
    midtrans: { serverKey: v("MIDTRANS_SERVER_KEY"), clientKey: v("MIDTRANS_CLIENT_KEY"), production: v("MIDTRANS_PRODUCTION") === "yes" },
    rajaongkirKey: v("RAJAONGKIR_API_KEY"),
    lincah: { token: v("LINCAH_API_TOKEN"), partnerId: v("LINCAH_PARTNER_ID"), webhookSecret: v("LINCAH_WEBHOOK_SECRET") },
    siteUrl: (v("SITE_URL") || "https://reglowindonesia.com").replace(/\/+$/, ""),
    waAccess: { url: v("WA_ACCESS_WEBHOOK_URL"), secret: v("WA_ACCESS_WEBHOOK_SECRET") },
    waReminderUrl: v("WA_REMINDER_WEBHOOK_URL"),
    scsKey: (stored.SCS_API_KEY ?? "").trim() || (env.SCS_API_KEY ?? "").trim(),
  };
}
