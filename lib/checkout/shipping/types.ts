import type { Rate, Package } from "../pricing";

export type { Rate, Package };
export interface District { code: string; label: string }

export interface ShippingProvider {
  name?: "rajaongkir" | "lincah";
  searchDistricts(q: string): Promise<District[]>;
  rates(destination: string, pkg: Package): Promise<Rate[]>;
}

/** Kegagalan dari penyedia ongkir; message aman ditampilkan ke admin. */
export class ShippingError extends Error {
  constructor(message: string, readonly status = 502) {
    super(message);
    this.name = "ShippingError";
  }
}

/** Mirip sanitize_title WordPress untuk kunci tarif: huruf kecil, selain [a-z0-9_-] jadi "-". */
export function rateKey(courier: string, service: string): string {
  return `${courier}_${service}`.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}

export const md5ish = (s: string) => {
  // Kunci cache pendek dan stabil (bukan untuk keamanan).
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36) + s.length.toString(36);
};
