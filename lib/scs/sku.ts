/**
 * SKU website -> SKU master produk SCS (daftar dari tim SCS, "SKU AMURA UNTUK TIM WEB" dan
 * "SKU REGLOW UNTUK TIM WEB", 24 Desember 2026). Hanya SKU bertanda YA; hadiah dikirim dengan harga 0.
 * SKU Amura di website berasal dari Shopee (kode singkat, mis. "AMBRT") dan bundlingnya berupa gabungan kode
 * ("AMDSP AMBRT AMHG", "AMRNP 2"). Master SCS memakai kode lain ("AM-BRT-20") dan hanya punya sedikit bundling,
 * jadi bundling yang tidak ada di master dipecah menjadi SKU satuan. SKU merek lain dikirim apa adanya.
 */
import type { OrderItem } from "@/lib/checkout/orders";

/** SKU satuan di master SCS. */
const MASTER = [
  // Amura
  "AM-AFW-60", "AMAMP", "AM-BRT-20", "AM-DC-10", "AMBS", "AM-EGC-100", "AM-ESP-10", "AMPRFM", "AMPDRNS", "AMPDRNC", "AM-GL-15",
  "AM-HG-30", "AMHMP", "AM-NG-20", "AM-NC-10", "AM-PA-20", "AM-RT-15", "AM-RNP-30", "AM-DSP-10", "AM-SY-60", "AM-SYTON-100",
  "AM-SS50", "AMTS", "AM-TS-15", "AM-TS-20", "AM-VC-15",
  // Reglow
  "RG-AH-100", "RG-CB-30", "RG-CEH-100", "RG-DA-15", "RG-GG-50", "RG-IW-20", "RG-LBS-4", "RG-PG-20", "RG-PSY-30", "RG-RDC-20",
  "RG-REP-20", "RG-RES-50", "RG-RJ-20", "RG-RNC-20", "RG-RPC-80", "RG-RSR-20", "RG-SB-180", "RG-SB-50", "RG-SL-30", "RG-SP-50",
  "RG-SPB-150", "RG-SPC-90", "RG-TE-20", "RG-TUS-30", "RG-UGSM",
];

/** Hadiah / merchandise: selalu dikirim dengan harga 0. */
const GIFTS = [
  "AM-CMN", "AM-SCR", "AMTB", "JHC", "JHP", "AM-BMU", "AM-KPS", "AM-PCH", "TAS", "AMDH", "AMLH",
  "Free-AM-SY-60", "Free-AM-ESP-10", "Free-AM-RT-15", "Free-AM-SYTON-100",
  "RG-KPS", "RG-PCH", "RG-SCR", "RG-SGS", "RG-TB", "Free-RG-CEH-100", "Free-RG-DC", "Free-RG-NC", "FREE-RG-RES-50",
  "Free-RG-RPC-80", "Free-RG-SPC-90", "Free-RG-SR", "FREE-RG-TE-20", "Free-RG-TR",
];

/** Paket di master SCS yang dikirim utuh, ditulis persis (termasuk spasi ganda). */
const MASTER_BUNDLES = [
  "AMPDRNBDL", "AMAMP  AM-TS-20", "AMAMP  AMDSP AM-TS-20", "AMBS AM-TS-20", "AMDSP AMPA AMHG", "AMPRFM AMDC AMNC AMDSP AMNG",
  "RG-PDRN", "RG-PDRN2", "RG-PDRN3", "RG-PDRN8", "RG-PDRN9",
];

/** Kode singkat Shopee -> SKU master. */
const ALIAS: Record<string, string> = {
  AMAFW: "AM-AFW-60", AMBRT: "AM-BRT-20", AMDC: "AM-DC-10", AMEGC: "AM-EGC-100", AMESP: "AM-ESP-10", AMGL: "AM-GL-15",
  AMHG: "AM-HG-30", AMNG: "AM-NG-20", AMNC: "AM-NC-10", AMPA: "AM-PA-20", AMRT: "AM-RT-15", AMRNP: "AM-RNP-30",
  AMDSP: "AM-DSP-10", AMSY: "AM-SY-60", AMSYTON: "AM-SYTON-100", ASYTON: "AM-SYTON-100", AMSS: "AM-SS50", AMVC: "AM-VC-15",
  // SKU Reglow bertanda TIDAK -> pengganti yang ditunjuk SCS.
  "RG-FW": "RG-SPC-90", "RG-SR": "RG-PG-20", "RG-TR": "RG-SPB-150", "NED-RG-TE-20": "RG-TE-20",
};

const norm = (s: string) => s.trim().replace(/\s+/g, " ");
const bundleSet = new Map(MASTER_BUNDLES.map((s) => [norm(s).toUpperCase(), s]));
const giftSet = new Set(GIFTS);
// Paket utuh satu kode (RG-PDRN) juga boleh menjadi isi paket gabungan dari Shopee.
const masterSet = new Map([...MASTER, ...GIFTS, ...MASTER_BUNDLES.filter((b) => !/\s/.test(b))].map((s) => [s.toUpperCase(), s]));

/** Hadiah: dikirim dengan harga 0. */
export const isGift = (sku: string) => giftSet.has(sku);

/** Satu kode -> SKU master, atau null bila bukan kode Amura yang dikenal. */
export function masterSku(code: string): string | null {
  const c = code.trim().toUpperCase();
  return ALIAS[c] ?? masterSet.get(c) ?? null;
}

export interface ScsItem { sku: string; name: string; qty: number; price: number }

/**
 * SCS menolak nama item lebih dari 200 huruf (invalid_body). Batas dihitung dalam byte UTF-8 dan dipotong
 * dengan "..." biasa, supaya tetap lolos bila SCS menghitung byte (huruf seperti "–" atau "…" = 3 byte).
 */
const NAME_MAX = 200;
const bytes = (s: string) => new TextEncoder().encode(s).length;
function itemName(name: string, suffix = ""): string {
  const base = String(name ?? "").replace(/\s+/g, " ").trim();
  if (bytes(base + suffix) <= NAME_MAX) return base + suffix;
  const room = NAME_MAX - bytes(suffix) - 3;
  let out = "";
  for (const ch of base) {
    if (bytes(out + ch) > room) break;
    out += ch;
  }
  return out.trimEnd() + "..." + suffix;
}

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
      out.push({ sku: bundle ?? raw, name: itemName(i.name), qty, price });
      continue;
    }
    if (ps.length === 1 && ps[0].mult === 1) {
      out.push({ sku: ps[0].sku, name: itemName(i.name), qty, price });
      continue;
    }
    // Harga dibagi ke isi paket menurut harga satuan acuan; hadiah mendapat 0.
    const paid = ps.filter((p) => !isGift(p.sku));
    const useRef = paid.every((p) => (ref.get(p.sku) ?? 0) > 0);
    const w = ps.map((p) => (isGift(p.sku) ? (paid.length ? 0 : 1) : (useRef ? ref.get(p.sku)! : 1)) * p.mult);
    const sumW = w.reduce((a, b) => a + b, 0);
    const shares = w.map((x) => Math.floor((price * x) / sumW));
    shares[w.findIndex((x) => x > 0)] += price - shares.reduce((a, b) => a + b, 0);
    let unitTotal = 0;
    ps.forEach((p, k) => {
      const unit = Math.ceil(shares[k] / p.mult);
      unitTotal += unit * p.mult;
      out.push({ sku: p.sku, name: ps.length > 1 ? itemName(i.name, " (bundling)") : itemName(i.name), qty: qty * p.mult, price: unit });
    });
    extraDiscount += (unitTotal - price) * qty;
  }
  return { items: out, extraDiscount };
}
