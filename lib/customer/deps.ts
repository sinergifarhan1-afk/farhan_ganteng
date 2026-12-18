import "server-only";
import { db } from "@/lib/db/server";
import type { Db } from "@/lib/db/sql";
import { getSettings } from "@/lib/settings";
import { getCheckoutSettings } from "@/lib/checkout/config";
import { loadCheckoutSecrets } from "@/lib/checkout/secrets";
import { lincah } from "@/lib/checkout/shipping/lincah";
import { currentStore } from "@/lib/store/site";
import type { FollowupDeps } from "./followup";
import type { AkunCtx } from "./http";

/** Alamat situs + nama toko untuk pesan follow up WhatsApp manual. */
export async function followupDeps(conn: Db = db()): Promise<FollowupDeps> {
  const site = currentStore();
  const store = await getSettings(conn, site);
  const secrets = await loadCheckoutSecrets(conn);
  return { db: conn, siteUrl: secrets.siteUrl, storeName: String(store.store_name || site.title || "Reglow"), site: site.id };
}

/** Konteks API akun: toko deploy ini + tracking Lincah (bila kurir memakai Lincah). */
export async function akunCtx(): Promise<AkunCtx> {
  const conn = db();
  const settings = await getCheckoutSettings(conn);
  const secrets = await loadCheckoutSecrets(conn);
  const client = settings.shipping_provider === "lincah" && secrets.lincah.token
    ? lincah({ token: secrets.lincah.token, partnerId: secrets.lincah.partnerId, settings, db: conn }) : null;
  return { db: conn, store: currentStore().id, track: client ? (id) => client.track(id) : undefined };
}
