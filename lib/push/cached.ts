import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db/server";
import { STORE_TAG } from "@/lib/store/cached";
import { mediaUrl } from "@/lib/store/media";
import { currentStore } from "@/lib/store/site";
import { activePopups } from "./popup";
import { vapidKeys } from "./vapid";

/** Pop-up toko (di-cache; aksi admin memanggil updateTag(STORE_TAG)). Kunci publik hanya ikut bila tombol notifikasi dipasang. */
export async function cachedPopups() {
  "use cache: remote";
  cacheTag(STORE_TAG);
  cacheLife({ stale: 300, revalidate: 600, expire: 86400 });
  const d = db();
  const site = currentStore();
  const popups = await activePopups(d, site.id, mediaUrl);
  return { popups, key: popups.some((p) => p.ask_push) ? (await vapidKeys(d, site.id)).publicKey : "" };
}
