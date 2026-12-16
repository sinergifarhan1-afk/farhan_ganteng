import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db/server";
import { getSetting } from "@/lib/settings";
import { mediaUrl } from "./media";
import { buildStorePayload, serializePayload } from "./payload";
import { youtubeKey } from "@/lib/live/deps";

export const STORE_TAG = "store";

/** Payload toko (di-cache; admin memanggil revalidateTag(STORE_TAG) setelah menyimpan). */
export async function cachedStore() {
  "use cache";
  cacheTag(STORE_TAG);
  cacheLife("minutes");
  const d = db();
  const payload = await buildStorePayload(d, { baseUrl: "", mediaUrl, now: new Date(), youtubeKey: !!(await youtubeKey(d)) });
  const accent = String((await getSetting(d, "accent")) || "#ee4d2d");
  return { json: serializePayload(payload), accent, title: payload.store.name };
}
