import "server-only";
import { db } from "@/lib/db/server";
import type { Db } from "@/lib/db/sql";
import { getSettings } from "@/lib/settings";
import { getCheckoutSettings } from "@/lib/checkout/config";
import { loadCheckoutSecrets, storedSecrets } from "@/lib/checkout/secrets";
import { currentStore } from "@/lib/store/site";
import type { AccessDeps } from "./notify";
import type { AkunCtx } from "./http";
import { lincah } from "@/lib/checkout/shipping/lincah";

/** Webhook n8n + rahasia (Vercel env WA_WEBHOOK_SECRET menang atas isian admin). */
export async function accessDeps(conn: Db = db()): Promise<AccessDeps> {
  const site = currentStore();
  const settings = await getCheckoutSettings(conn);
  const store = await getSettings(conn, site);
  const secrets = await loadCheckoutSecrets(conn);
  const secret = (process.env.WA_WEBHOOK_SECRET ?? "").trim() || ((await storedSecrets(conn)).WA_WEBHOOK_SECRET ?? "");
  return { db: conn, url: String(settings.wa_access_webhook || ""), secret, siteUrl: secrets.siteUrl, storeName: String(store.store_name || "Reglow"), site: site.id };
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
