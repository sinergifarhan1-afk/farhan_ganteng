import { z } from "zod";
import type { Db } from "@/lib/db/sql";
import { putSetting } from "@/lib/settings";
import { BRAND_IDS, type Brand, type StoreDef } from "@/lib/store/site";

const text = z.string().nullish().transform((v) => v ?? "");

/** Kunci yang dikelola halaman Pengaturan Toko (sama dengan RGT_Settings). Kunci lain ditolak. */
export const settingsSchema = z.object({
  store_name: z.string().trim().min(1, "Nama toko wajib diisi"),
  store_logo: text, store_cover: text, store_rating: text, store_followers: text, store_videos: text, store_stats: text,
  chat_url: text, live_url: text, live_video: text,
  /** Live per brand (toko lebih dari satu brand): link Live + video .mp4. Kosong = pakai Live toko. */
  live_brands: z.partialRecord(z.enum(BRAND_IDS as [Brand, ...Brand[]]), z.object({ url: text, video: text })),
  live_offline: z.enum(["hide", "video"]),
  live_source: z.enum(["video", "youtube"]),
  live_chat: z.enum(["web", "youtube", "off"]),
  yt_channel: z.string().trim().max(300),
  chat_badwords: z.string().max(5000),
  weight_default: z.coerce.number().int().min(1),
  badge_all: text,
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Warna harus format #rrggbb"),
  banners: z.array(z.object({ image: z.string().min(1), link: text, title: text })),
  vouchers: z.array(z.object({
    code: z.string().transform((s) => s.replace(/[^A-Za-z0-9_-]/g, "").toUpperCase()).pipe(z.string().min(1, "Kode voucher wajib diisi")),
    type: z.enum(["nominal", "persen", "ongkir_cod", "ongkir_tf"]),
    value: z.coerce.number().min(0),
    min: z.coerce.number().int().min(0).default(0),
    max: z.coerce.number().int().min(0).default(0),
    label: text,
    until: z.preprocess((v) => (v === "" ? null : v), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable()).default(null),
    /** Khusus kode: tidak dipakai otomatis; pembeli memasukkan kodenya di baris Voucher Toko saat checkout. */
    secret: z.boolean().optional(),
  })),
  /** Kode voucher untuk "harga setelah voucher" di toko (tanpa melihat min. belanja). Kosong = mati. */
  price_voucher: z.string().nullish().transform((v) => (v ?? "").replace(/[^A-Za-z0-9_-]/g, "").toUpperCase()),
  trust_badges: z.array(z.object({ title: z.string().min(1), text })).max(3),
  membership_enabled: z.preprocess((v) => v === true || v === "1" || v === "true", z.boolean()),
  membership_title: text, membership_text: text, membership_url: text,
}).partial().strict();

export type SettingsInput = z.input<typeof settingsSchema>;

/** Simpan pengaturan; kunci per toko (STORE_KEYS) disimpan untuk `site`, sisanya bersama. */
export async function saveSettings(db: Db, input: SettingsInput, site?: Pick<StoreDef, "id">): Promise<void> {
  const s = settingsSchema.parse(input);
  await db.tx(async (t) => {
    for (const [k, v] of Object.entries(s)) await putSetting(t, k, v, site);
  });
}
