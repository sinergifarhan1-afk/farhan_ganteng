import type { Db } from "@/lib/db/sql";
import type { CheckoutSecrets, CheckoutSettings } from "../config";
import { etaRange, filterHidden } from "../pricing";
import { lincah } from "./lincah";
import { rajaOngkir } from "./rajaongkir";
import type { Package, Rate, ShippingProvider } from "./types";

export { ShippingError } from "./types";
export type { District, ShippingProvider } from "./types";

/** Penyedia ongkir aktif sesuai Pengaturan Checkout. */
export function shippingProvider(settings: CheckoutSettings, secrets: CheckoutSecrets, db: Db, f: typeof fetch = globalThis.fetch): ShippingProvider {
  return settings.shipping_provider === "lincah"
    ? lincah({ token: secrets.lincah.token, partnerId: secrets.lincah.partnerId, settings, db, fetch: f })
    : rajaOngkir({ key: secrets.rajaongkirKey, settings, db, fetch: f });
}

/** Tarif dari penyedia, tanpa layanan tersembunyi, dengan estimasi tiba yang sudah diberi buffer. */
export async function getRates(provider: ShippingProvider, settings: CheckoutSettings, destination: string, pkg: Package, destLabel: string): Promise<Rate[]> {
  const rates = filterHidden(await provider.rates(destination, pkg), settings.hide_services);
  const eta = { buffer: settings.eta_buffer, bufferRemote: settings.eta_buffer_remote, remoteAreas: settings.eta_remote_areas, fallback: settings.eta_fallback };
  return rates.map((r) => ({ ...r, etd: etaRange(r.etd, destLabel, eta) }));
}
