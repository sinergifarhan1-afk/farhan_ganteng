import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db/server";
import { getSetting } from "@/lib/settings";
import { mediaUrl } from "./media";
import { buildStorePayload, serializePayload } from "./payload";
import { youtubeKey } from "@/lib/live/deps";
import { safePublicPixels } from "@/lib/meta/pixels";
import { safeTiktokPixels } from "@/lib/track/tiktok-pixels";
import { currentStore, storeAccent } from "./site";

export const STORE_TAG = "store";

/**
 * Payload toko (di-cache; admin memanggil updateTag(STORE_TAG) setelah menyimpan).
 * "use cache: remote": cache dibagi semua instance server di Vercel, jadi katalog tidak dibaca ulang
 * dari database oleh tiap instance baru. Ini penyumbang terbesar kuota Egress Supabase.
 */
export async function cachedStore() {
  "use cache: remote";
  cacheTag(STORE_TAG);
  cacheLife({ stale: 300, revalidate: 600, expire: 86400 });
  const d = db();
  const site = currentStore();
  const payload = await buildStorePayload(d, { baseUrl: "", mediaUrl, now: new Date(), youtubeKey: !!(await youtubeKey(d)), site });
  const accent = storeAccent(site, await getSetting(d, "accent", site));
  // ID Pixel ikut di-cache (admin menyimpan Pixel -> updateTag(STORE_TAG) menyegarkannya).
  const pixels = (await safePublicPixels(d, site)).map((p) => p.id);
  const tiktok = (await safeTiktokPixels(d, site)).map((p) => p.pixel_code);
  return { json: serializePayload(payload), accent, title: payload.store.name, pixels, tiktok };
}
