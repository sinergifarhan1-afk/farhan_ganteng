import type { Db } from "@/lib/db/sql";
import type { CheckoutSettings } from "../config";
import { cacheGet, cacheSet, type OrderRow } from "../orders";
import { packageFromLines, type CheckoutProduct } from "../pricing";
import { md5ish, rateKey, ShippingError, type District, type Package, type Rate, type ShippingProvider } from "./types";

const PROD = "https://api.lincah.id/openapi";
const DEV = "https://dev-api.lincah.id/openapi";

interface Opts { token: string; partnerId: string; settings: CheckoutSettings; db: Db; fetch?: typeof fetch }

export interface LincahClient extends ShippingProvider {
  me(): Promise<unknown>;
  track(id: string): Promise<{ data?: unknown }>;
  createShipment(order: OrderRow, products: Record<string, CheckoutProduct>): Promise<{ data?: Record<string, unknown> }>;
}

/** Klien API Lincah, port RGC_Lincah (format payload mengikuti plugin resmi Lincah Shipping 1.0.3). */
export function lincah({ token, partnerId, settings, db, fetch: f = globalThis.fetch }: Opts): LincahClient {
  const base = settings.lincah_sandbox ? DEV : PROD;

  async function request(method: "GET" | "POST", path: string, params: Record<string, unknown> = {}, timeoutMs = 30_000) {
    if (!token || !partnerId) throw new ShippingError("API Token / Partner ID Lincah belum diisi di Vercel.", 503);
    let url = base + path;
    const init: RequestInit = {
      method,
      headers: { Authorization: `Bearer ${token}`, "partner-id": partnerId, "Content-Type": "application/json", Accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
    };
    if (method === "GET") {
      const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
      if ([...qs].length) url += `?${qs}`;
    } else init.body = JSON.stringify(params);
    let res: Response;
    try { res = await f(url, init); } catch { throw new ShippingError("Lincah tidak bisa dihubungi."); }
    const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (res.status < 200 || res.status >= 300) {
      const m = data?.message;
      throw new ShippingError(m ? (Array.isArray(m) ? m.map(String).join("; ") : String(m)) : `Lincah API error (HTTP ${res.status})`, res.status);
    }
    return data ?? {};
  }

  const couriers = String(settings.lincah_couriers ?? "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);

  return {
    name: "lincah",
    me: () => request("GET", "/me"),
    track: (id) => request("GET", `/order/${encodeURIComponent(id)}/track`) as Promise<{ data?: unknown }>,

    async searchDistricts(q: string): Promise<District[]> {
      q = q.trim();
      if (q.length < 3) return [];
      const ck = `lc_dist_${md5ish(q.toLowerCase())}`;
      const cached = await cacheGet<District[]>(db, ck);
      if (cached) return cached;
      const res = await request("GET", "/district/search", { q }, 15_000);
      const out: District[] = [];
      for (const d of (Array.isArray(res.data) ? res.data : []) as Record<string, unknown>[]) {
        if (!d.code) continue;
        out.push({
          code: String(d.code),
          label: d.fullName ? String(d.fullName) : [d.name, d.city, d.province].filter(Boolean).join(", "),
        });
      }
      await cacheSet(db, ck, out, 86400);
      return out;
    },

    async rates(destination: string, pkg: Package): Promise<Rate[]> {
      const origin = String(settings.origin_district_code ?? "").trim();
      if (!origin) throw new ShippingError("Alamat gudang (origin) belum diatur.", 503);
      const params: Record<string, unknown> = {
        isPickup: settings.lincah_sender_type === "picked up",
        isCod: false,
        dimensions: pkg.dimensions,
        weight: pkg.weight_grams,
        packagePrice: pkg.value,
        origin: { code: origin },
        destination: { code: String(destination) },
      };
      if (couriers.length) params.logistics = couriers;
      const ck = `lc_rates_${md5ish(JSON.stringify(params))}`;
      const cached = await cacheGet<Rate[]>(db, ck);
      if (cached) return cached;
      const res = await request("POST", "/ongkir", params);
      const byKey = new Map<string, Rate>();
      for (const rate of (Array.isArray(res.data) ? res.data : []) as Record<string, unknown>[]) {
        const courier = String(rate.code ?? rate.courier ?? "");
        if (!courier) continue;
        const courierName = String(rate.name ?? rate.courier_name ?? courier);
        const costs = (rate.costs ?? rate.services ?? [rate]) as Record<string, unknown>[];
        for (const c of Array.isArray(costs) ? costs : []) {
          const svc = String(c.service ?? c.service_name ?? "");
          const svcName = String(c.service_name ?? svc);
          let fee = 0;
          const cost = c.cost as Record<string, unknown> | undefined;
          if (cost && typeof cost === "object") fee = Number(cost.afterDiscount ?? cost.value ?? 0) / 1000;
          else if (c.fee !== undefined) fee = Number(c.fee);
          fee = Math.round(fee || 0);
          if (fee <= 0) continue;
          const k = rateKey(courier, svc !== "" ? svc : svcName);
          byKey.set(k, {
            key: k, courier, courier_name: courierName, service: svc, service_name: svcName !== "" ? svcName : svc, cost: fee,
            etd: String((cost && typeof cost === "object" ? cost.etd : undefined) ?? c.etd ?? ""),
          });
        }
      }
      const rates = [...byKey.values()].sort((a, b) => a.cost - b.cost);
      if (rates.length) await cacheSet(db, ck, rates, 30 * 60);
      return rates;
    },

    async createShipment(order, products) {
      const names: string[] = [];
      let qtyTotal = 0;
      const lines = order.items.map((it) => {
        const p = products[it.id] ?? { id: it.id, name: it.name, price: 0, weight: 0, length: 0, width: 0, height: 0, image: "", compare_price: 0, catalog: true };
        names.push(`${it.name} x${it.qty}`);
        qtyTotal += Number(it.qty);
        return { product: { ...p, price: Number(it.price), weight: Number(it.weight) }, qty: Number(it.qty) };
      });
      const pkg = packageFromLines(lines, settings.lincah_dimension_unit);
      const data: Record<string, unknown> = {
        sender_type: settings.lincah_sender_type,
        address_ref: settings.origin_address_ref,
        name: order.customer_name,
        phone: order.customer_phone,
        address: order.address,
        destination: order.district_code,
        type: "regular",
        courier: order.courier,
        courier_service: order.courier_service,
        dimensions: pkg.dimensions,
        weight: Math.ceil(pkg.weight_grams / 1000),
        quantity: Math.max(1, qtyTotal),
        product_name: names.slice(0, 3).join(", "),
        product_price: Number(order.subtotal),
        note: order.note ?? "",
        email: order.customer_email ?? "",
      };
      const extra: [string, keyof CheckoutSettings][] = [
        ["print_name", "origin_print_name"], ["print_phone", "origin_print_phone"],
        ["sender_name", "origin_contact_name"], ["sender_phone", "origin_contact_phone"],
      ];
      for (const [field, key] of extra) if (String(settings[key] ?? "") !== "") data[field] = String(settings[key]);
      return request("POST", "/order", data, 60_000) as Promise<{ data?: Record<string, unknown> }>;
    },
  };
}
