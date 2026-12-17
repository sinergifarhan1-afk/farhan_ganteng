import type { Db } from "@/lib/db/sql";
import { cacheGet, cacheSet } from "../orders";
import type { CheckoutSecrets, CheckoutSettings } from "../config";
import { etaRange, filterHidden, groupRates } from "../pricing";
import { lincah } from "./lincah";
import { rajaOngkir } from "./rajaongkir";
import type { District, Package, Rate, ShippingProvider } from "./types";

export { ShippingError } from "./types";
export type { District, ShippingProvider } from "./types";

/** Penyedia ongkir aktif sesuai Pengaturan Checkout. */
export function shippingProvider(settings: CheckoutSettings, secrets: CheckoutSecrets, db: Db, f: typeof fetch = globalThis.fetch): ShippingProvider {
  return settings.shipping_provider === "lincah"
    ? lincah({ token: secrets.lincah.token, partnerId: secrets.lincah.partnerId, settings, db, fetch: f })
    : rajaOngkir({ key: secrets.rajaongkirKey, settings, db, fetch: f });
}

/**
 * Tarif dari penyedia, tanpa layanan tersembunyi, dikelompokkan jadi opsi Reguler / Hemat / Next Day
 * (satu tarif termurah per opsi), dengan estimasi tiba yang sudah diberi buffer.
 */
export async function getRates(provider: ShippingProvider, settings: CheckoutSettings, destination: string, pkg: Package, destLabel: string): Promise<Rate[]> {
  const rates = groupRates(filterHidden(await provider.rates(destination, pkg), settings.hide_services));
  const eta = { buffer: settings.eta_buffer, bufferRemote: settings.eta_buffer_remote, remoteAreas: settings.eta_remote_areas, fallback: settings.eta_fallback };
  return rates.map((r) => ({ ...r, etd: etaRange(r.etd, destLabel, eta) }));
}

const distKey = (provider: string, code: string) => `dist_${provider}_${code}`;

/**
 * Ingat label tiap kecamatan yang pernah muncul di hasil pencarian. Saat order dibuat, label diambil dari
 * sini berdasarkan kode, sehingga pembeli tidak bisa memakai kode kecamatan murah dengan label/alamat jauh.
 */
export async function rememberDistricts(db: Db, provider: string, list: District[]): Promise<void> {
  for (const d of list) await cacheSet(db, distKey(provider, d.code), d.label, 365 * 86400);
}

export async function districtLabel(db: Db, provider: string, code: string): Promise<string | null> {
  if (!code) return null;
  const v = await cacheGet<string>(db, distKey(provider, code));
  return typeof v === "string" ? v : null;
}
