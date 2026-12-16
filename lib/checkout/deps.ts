import "server-only";
import { after } from "next/server";
import { listPixels } from "@/lib/meta/pixels";
import { db } from "@/lib/db/server";
import { getSettings } from "@/lib/settings";
import { mediaUrl } from "@/lib/store/media";
import { checkoutProducts } from "./catalog";
import { getCheckoutSettings } from "./config";
import { loadCheckoutSecrets } from "./secrets";
import type { HttpCtx } from "./http";
import { midtrans } from "./midtrans";
import type { CheckoutDeps } from "./service";
import { shippingProvider } from "./shipping";
import { lincah } from "./shipping/lincah";

/** Merakit dependensi checkout dari database + Environment Variables (dibaca per request). */
export async function checkoutDeps(): Promise<CheckoutDeps> {
  const conn = db();
  const now = new Date();
  const settings = await getCheckoutSettings(conn);
  const store = await getSettings(conn);
  const products = await checkoutProducts(conn, now, mediaUrl);
  const secrets = await loadCheckoutSecrets(conn);
  return {
    db: conn,
    now: () => new Date(),
    settings,
    store,
    secrets,
    products,
    shipping: shippingProvider(settings, secrets, conn),
    midtrans: midtrans({ serverKey: secrets.midtrans.serverKey, production: secrets.midtrans.production, siteUrl: secrets.siteUrl }),
    lincah: settings.shipping_provider === "lincah"
      ? lincah({ token: secrets.lincah.token, partnerId: secrets.lincah.partnerId, settings, db: conn })
      : undefined,
    pixels: await listPixels(conn),
    // Event Meta dikirim setelah respons ke pembeli, agar checkout tidak melambat.
    defer: (fn) => after(fn),
  };
}

export const httpCtx = (): HttpCtx => ({ db: db(), deps: checkoutDeps });
