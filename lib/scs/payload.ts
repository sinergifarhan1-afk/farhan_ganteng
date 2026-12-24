/** Bentuk kiriman order ke SCS ("API Order Website -> SCS", versi 1, 22 Desember 2026). Murni, tanpa DB. */
import { wibStamp, type OrderRow } from "@/lib/checkout/orders";
import { parseRegion } from "./region";
import { scsItems } from "./sku";

const line = (s: unknown, max: number) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const isId = (v: string) => /^\d{6,25}$/.test(v);

/** Data order tidak cukup untuk dikirim: tidak dicoba ulang otomatis. */
export class ScsDataError extends Error {}

/** `campaignName`: nama campaign untuk ID di UTM, bila dikenal. `ref`: harga satuan acuan per SKU master SCS (lib/scs/sku.ts). */
export function scsPayload(o: OrderRow, domain: string, campaignName = "", ref?: Map<string, number>) {
  const region = parseRegion(o.district_label);
  if (!region) throw new ScsDataError(`Kecamatan/kota/provinsi tidak bisa dibaca dari "${o.district_label}"`);
  const { kelurahan, postal_code, ...area } = region;

  const utm = o.utm ?? {};
  const campaign = line(utm.utm_campaign, 300);
  const campaignId = [campaign, line(utm.utm_id, 300)].find(isId) ?? "";
  const attribution = Object.fromEntries(Object.entries({
    utm_source: line(utm.utm_source, 300),
    utm_medium: line(utm.utm_medium, 300),
    utm_campaign: line(campaignName, 300) || campaign,
    campaign_id: campaignId,
  }).filter(([, v]) => v));

  const lines = scsItems(o.items, ref);

  return {
    order_no: o.order_code,
    domain,
    ordered_at: `${wibStamp(new Date(o.created_at)).replace(" ", "T")}+07:00`,
    customer: {
      name: line(o.customer_name, 100),
      phone: o.customer_phone,
      address: line(o.address, 500),
      ...(kelurahan ? { kelurahan } : {}),
      ...area,
      ...(postal_code ? { postal_code } : {}),
    },
    // SKU disesuaikan dengan master SCS (bundling dipecah); SKU tidak dikenal tetap masuk dan ditandai untuk dibetulkan admin.
    items: lines.items.map((i) => ({ ...i, sku: line(i.sku, 200) })),
    discount: o.voucher_product + Number(o.points_used ?? 0) + lines.extraDiscount,
    shipping_fee: o.shipping_cost - o.voucher_shipping,
    other_fee: o.service_fee + Number(o.other_fee ?? 0),
    total: o.total,
    // Transfer dibayar lewat Midtrans (lunas otomatis): tidak ada foto bukti, jadi payment_proof_url tidak dikirim.
    payment_type: o.payment_status === "cod" ? "cod" as const : "transfer" as const,
    note: line(o.note, 500),
    ...(Object.keys(attribution).length ? { attribution } : {}),
  };
}
