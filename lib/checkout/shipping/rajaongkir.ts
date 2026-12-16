import type { Db } from "@/lib/db/sql";
import type { CheckoutSettings } from "../config";
import { cacheGet, cacheSet } from "../orders";
import { md5ish, rateKey, ShippingError, type District, type Package, type Rate, type ShippingProvider } from "./types";

const BASE = "https://rajaongkir.komerce.id/api/v1";

const ucwords = (s: string) => s.toLowerCase().replace(/(^|\s)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());

interface Opts { key: string; settings: CheckoutSettings; db: Db; fetch?: typeof fetch }

/** Klien RajaOngkir API V2 (Komerce), port RGC_RajaOngkir. */
export function rajaOngkir({ key, settings, db, fetch: f = globalThis.fetch }: Opts): ShippingProvider {
  async function request(method: "GET" | "POST", path: string, params: Record<string, string | number>, timeoutMs: number) {
    if (!key) throw new ShippingError("API Key RajaOngkir belum diisi di Vercel.", 503);
    const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
    const headers: Record<string, string> = { key, Accept: "application/json" };
    let url = BASE + path;
    const init: RequestInit = { method, headers, signal: AbortSignal.timeout(timeoutMs) };
    if (method === "GET") url += `?${qs}`;
    else { headers["Content-Type"] = "application/x-www-form-urlencoded"; init.body = qs.toString(); }
    let res: Response;
    try { res = await f(url, init); } catch { throw new ShippingError("RajaOngkir tidak bisa dihubungi."); }
    const data = (await res.json().catch(() => null)) as { meta?: { message?: string }; data?: unknown } | null;
    if (res.status < 200 || res.status >= 300) {
      throw new ShippingError(data?.meta?.message ? String(data.meta.message) : `RajaOngkir API error (HTTP ${res.status})`, res.status);
    }
    return data ?? {};
  }

  return {
    name: "rajaongkir",
    async searchDistricts(q: string): Promise<District[]> {
      q = q.trim();
      if (q.length < 3) return [];
      const ck = `ro_dest_${md5ish(q.toLowerCase())}`;
      const cached = await cacheGet<District[]>(db, ck);
      if (cached) return cached;
      let res;
      try {
        res = await request("GET", "/destination/domestic-destination", { search: q, limit: 20, offset: 0 }, 20_000);
      } catch (e) {
        if (e instanceof ShippingError && e.status === 404) return [];
        throw e;
      }
      const out: District[] = [];
      for (const d of (Array.isArray(res.data) ? res.data : []) as Record<string, unknown>[]) {
        if (!d.id) continue;
        const label = d.label ? String(d.label)
          : [d.subdistrict_name, d.district_name, d.city_name, d.province_name, d.zip_code].filter(Boolean).join(", ");
        out.push({ code: String(d.id), label: ucwords(label) });
      }
      await cacheSet(db, ck, out, 7 * 86400);
      return out;
    },

    async rates(destination: string, pkg: Package): Promise<Rate[]> {
      const origin = String(settings.rajaongkir_origin_id ?? "").trim();
      if (!origin) throw new ShippingError("Alamat gudang (origin) RajaOngkir belum diatur.", 503);
      const couriers = String(settings.rajaongkir_couriers ?? "").trim().toLowerCase().replace(/[\s,]+/g, ":").replace(/^:+|:+$/g, "") || "jne:jnt:sicepat:anteraja:pos";
      const params = { origin, destination: String(destination), weight: Math.max(1, Math.trunc(pkg.weight_grams)), courier: couriers, price: "lowest" };
      const ck = `ro_rates_${md5ish(JSON.stringify(params))}`;
      const cached = await cacheGet<Rate[]>(db, ck);
      if (cached) return cached;
      const res = await request("POST", "/calculate/domestic-cost", params, 30_000);
      const byKey = new Map<string, Rate>();
      for (const r of (Array.isArray(res.data) ? res.data : []) as Record<string, unknown>[]) {
        const code = String(r.code ?? "").toLowerCase();
        const svc = String(r.service ?? "");
        const cost = Math.round(Number(r.cost) || 0);
        if (!code || !svc || cost <= 0) continue;
        const k = rateKey(code, svc);
        byKey.set(k, {
          key: k, courier: code, courier_name: code.toUpperCase(), service: svc, service_name: svc, cost,
          etd: String(r.etd ?? "").replace(/hari|days|day/gi, "").trim(),
        });
      }
      const rates = [...byKey.values()].sort((a, b) => a.cost - b.cost);
      if (rates.length) await cacheSet(db, ck, rates, 6 * 3600);
      return rates;
    },
  };
}
