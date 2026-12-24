/**
 * SKU website -> SKU master produk SCS (daftar dari tim SCS, "SKU AMURA UNTUK TIM WEB", 24 Desember 2026).
 * SKU Amura di website berasal dari Shopee (kode singkat, mis. "AMBRT") dan bundlingnya berupa gabungan kode
 * ("AMDSP AMBRT AMHG", "AMRNP 2"). Master SCS memakai kode lain ("AM-BRT-20") dan hanya punya sedikit bundling,
 * jadi bundling yang tidak ada di master dipecah menjadi SKU satuan. SKU merek lain dikirim apa adanya.
 */
import type { OrderItem } from "@/lib/checkout/orders";

/** SKU satuan & hadiah Amura di master SCS. */
const MASTER = [
  "AM-AFW-60", "AMAMP", "AM-BRT-20", "AM-DC-10", "AMBS", "AM-EGC-100", "AM-ESP-10", "AMPRFM", "AMPDRNS", "AMPDRNC", "AM-GL-15",
  "AM-HG-30", "AMHMP", "AM-NG-20", "AM-NC-10", "AM-PA-20", "AM-RT-15", "AM-RNP-30", "AM-DSP-10", "AM-SY-60", "AM-SYTON-100",
  "AM-SS50", "AMTS", "AM-TS-15", "AM-TS-20", "AM-VC-15",
  "AM-CMN", "AM-SCR", "AMTB", "JHC", "JHP", "AM-BMU", "AM-KPS", "AM-PCH", "TAS", "AMDH", "AMLH",
  "Free-AM-SY-60", "Free-AM-ESP-10", "Free-AM-RT-15", "Free-AM-SYTON-100",
];

/** Bundling di master SCS, ditulis persis (termasuk spasi ganda). */
const MASTER_BUNDLES = [
  "AMPDRNBDL", "AMAMP  AM-TS-20", "AMAMP  AMDSP AM-TS-20", "AMBS AM-TS-20", "AMDSP AMPA AMHG", "AMPRFM AMDC AMNC AMDSP AMNG",
];

/** Kode singkat Shopee -> SKU master. */
const ALIAS: Record<string, string> = {
  AMAFW: "AM-AFW-60", AMBRT: "AM-BRT-20", AMDC: "AM-DC-10", AMEGC: "AM-EGC-100", AMESP: "AM-ESP-10", AMGL: "AM-GL-15",
  AMHG: "AM-HG-30", AMNG: "AM-NG-20", AMNC: "AM-NC-10", AMPA: "AM-PA-20", AMRT: "AM-RT-15", AMRNP: "AM-RNP-30",
  AMDSP: "AM-DSP-10", AMSY: "AM-SY-60", AMSYTON: "AM-SYTON-100", ASYTON: "AM-SYTON-100", AMSS: "AM-SS50", AMVC: "AM-VC-15",
};

const norm = (s: string) => s.trim().replace(/\s+/g, " ");
const masterSet = new Map(MASTER.map((s) => [s.toUpperCase(), s]));
const bundleSet = new Map(MASTER_BUNDLES.map((s) => [norm(s).toUpperCase(), s]));

/** Satu kode -> SKU master, atau null bila bukan kode Amura yang dikenal. */
export function masterSku(code: string): string | null {
  const c = code.trim().toUpperCase();
  return ALIAS[c] ?? masterSet.get(c) ?? null;
}

export interface ScsItem { sku: string; name: string; qty: number; price: number }

/** "AMDSP AMBRT", "AMRNP 2" -> [{sku, mult}]; null bila ada kode yang tidak dikenal. */
function parts(sku: string): { sku: string; mult: number }[] | null {
  const out: { sku: string; mult: number }[] = [];
  for (const t of norm(sku).split(" ")) {
    if (/^\d+$/.test(t)) {
      const last = out[out.length - 1];
      if (!last || Number(t) < 1) return null;
      last.mult *= Number(t);
      continue;
    }
    const m = masterSku(t);
    if (!m) return null;
    const same = out.find((p) => p.sku === m);
    if (same) same.mult++;
    else out.push({ sku: m, mult: 1 });
  }
  return out.length ? out : null;
}

/**
 * Item order -> item untuk SCS. `ref`: harga satuan acuan per SKU master (untuk membagi harga bundling).
 * Harga pecahan dibulatkan ke atas; kelebihannya dikembalikan lewat `extraDiscount` supaya total tetap sama.
 */
export function scsItems(items: OrderItem[], ref: Map<string, number> = new Map()): { items: ScsItem[]; extraDiscount: number } {
  const out: ScsItem[] = [];
  let extraDiscount = 0;
  for (const i of items) {
    const qty = Number(i.qty), price = Number(i.price);
    const raw = String(i.sku ?? "").trim() || i.id;
    const bundle = bundleSet.get(norm(raw).toUpperCase());
    const ps = bundle ? null : parts(raw);
    if (bundle || !ps) {
      out.push({ sku: bundle ?? raw, name: i.name, qty, price });
      continue;
    }
    if (ps.length === 1 && ps[0].mult === 1) {
      out.push({ sku: ps[0].sku, name: i.name, qty, price });
      continue;
    }
    const useRef = ps.every((p) => (ref.get(p.sku) ?? 0) > 0);
    const w = ps.map((p) => (useRef ? ref.get(p.sku)! : 1) * p.mult);
    const sumW = w.reduce((a, b) => a + b, 0);
    const shares = w.map((x) => Math.floor((price * x) / sumW));
    shares[0] += price - shares.reduce((a, b) => a + b, 0);
    let unitTotal = 0;
    ps.forEach((p, k) => {
      const unit = Math.ceil(shares[k] / p.mult);
      unitTotal += unit * p.mult;
      out.push({ sku: p.sku, name: ps.length > 1 ? `${i.name} (bundling)` : i.name, qty: qty * p.mult, price: unit });
    });
    extraDiscount += (unitTotal - price) * qty;
  }
  return { items: out, extraDiscount };
}
