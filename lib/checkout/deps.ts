import "server-only";
import { after } from "next/server";
import { safePixels } from "@/lib/meta/pixels";
import { db } from "@/lib/db/server";
import { getSettings } from "@/lib/settings";
import { mediaUrl } from "@/lib/store/media";
import { checkoutProducts } from "./catalog";
import { getCheckoutSettings } from "./config";
import { withActiveChannels } from "./active-methods";
import { loadCheckoutSecrets } from "./secrets";
import type { HttpCtx } from "./http";
import { midtrans } from "./midtrans";
import type { CheckoutDeps } from "./service";
import { shippingProvider } from "./shipping";
import { lincah } from "./shipping/lincah";
import { currentStore } from "@/lib/store/site";
import { notifyOrderAccess } from "@/lib/customer/notify";
import { accessDeps } from "@/lib/customer/deps";

/** Merakit dependensi checkout dari database + Environment Variables (dibaca per request). */
export async function checkoutDeps(): Promise<CheckoutDeps> {
  const conn = db();
  const now = new Date();
  const site = currentStore();
  const store = await getSettings(conn, site);
  const products = await checkoutProducts(conn, now, mediaUrl, site.brands);
  const secrets = await loadCheckoutSecrets(conn);
  // Metode yang tidak aktif di akun Midtrans ditolak saat order (sama dengan yang tampil di checkout).
  const settings = await withActiveChannels(conn, await getCheckoutSettings(conn), secrets.midtrans);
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
    pixels: await safePixels(conn, site),
    site,
    access: async (orderId) => notifyOrderAccess(await accessDeps(conn), orderId),
    // Event Meta dikirim setelah respons ke pembeli, agar checkout tidak melambat.
    defer: (fn) => after(fn),
  };
}

export const httpCtx = (): HttpCtx => ({ db: db(), deps: checkoutDeps });
