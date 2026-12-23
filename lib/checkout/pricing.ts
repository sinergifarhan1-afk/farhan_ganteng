/**
 * Hitungan checkout di server. Port dari plugin Reglow Checkout 1.14.0 (RGC_Settings, RGC_Rest, RGC_Lincah)
 * dan Reglow Toko (RGT_Checkout). Nilai dari browser tidak pernah dipercaya.
 */

export interface CheckoutProduct {
  id: string;
  name: string;
  price: number;
  weight: number; // gram
  sku?: string; // kode SKU master, untuk gudang
  length: number; // cm
  width: number;
  height: number;
  image: string;
  compare_price: number;
  catalog: boolean;
  /** Sisa stok; tidak ada / null = tidak dibatasi. */
  stock?: number | null;
}

export interface Line { product: CheckoutProduct; qty: number }

export interface ProductVoucher { code: string; label: string; type: "nominal" | "persen"; value: number; min: number; max: number }
export interface ShipVoucher { value: number; min: number }
export interface ShipVouchers { cod: ShipVoucher; online: ShipVoucher }

export type ShipGroup = "reguler" | "hemat" | "nextday";
export interface Rate {
  key: string; courier: string; courier_name: string; service: string; service_name: string; cost: number; etd: string;
  /** Opsi pengiriman yang dilihat pembeli (diisi groupRates). */
  group?: ShipGroup; group_label?: string;
}

const jakartaDate = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d);
const int = (v: unknown) => Math.trunc(Number(v) || 0);

interface StoreVoucher { code?: unknown; label?: unknown; type?: unknown; value?: unknown; min?: unknown; max?: unknown; until?: unknown; secret?: unknown }

function activeVouchers(settings: { vouchers?: unknown }, now: Date): StoreVoucher[] {
  const today = jakartaDate(now);
  return (Array.isArray(settings.vouchers) ? settings.vouchers : [])
    .filter((v): v is StoreVoucher => !!v && typeof v === "object")
    .filter((v) => !v.until || String(v.until) >= today);
}

const toProductVoucher = (v: StoreVoucher): ProductVoucher => ({
  code: String(v.code ?? "").replace(/[^A-Za-z0-9_-]/g, "").toUpperCase(),
  label: String(v.label ?? ""),
  type: v.type === "persen" ? "persen" as const : "nominal" as const,
  value: Number(v.value) || 0,
  min: Math.max(0, int(v.min)),
  max: Math.max(0, int(v.max)),
});
const isSecret = (v: StoreVoucher) => v.secret === true || v.secret === "1" || v.secret === "true";

/** Voucher potongan toko (nominal/persen) yang masih berlaku dan dipakai otomatis (bukan voucher khusus kode). */
export function productVouchers(settings: { vouchers?: unknown }, now: Date): ProductVoucher[] {
  return activeVouchers(settings, now)
    .filter((v) => (v.type === "nominal" || v.type === "persen") && !isSecret(v))
    .map(toProductVoucher)
    .filter((v) => v.value > 0);
}

/** Voucher khusus kode: hanya berlaku bila pembeli memasukkan kodenya di baris Voucher Toko. */
export function codeVoucher(settings: { vouchers?: unknown }, now: Date, raw: unknown):
  { ok: true; voucher: ProductVoucher } | { ok: false; message: string } {
  const code = String(raw ?? "").trim().replace(/[^A-Za-z0-9_-]/g, "").toUpperCase();
  const all = activeVouchers(settings, now).filter((v) => v.type === "nominal" || v.type === "persen");
  const hit = code ? all.find((v) => toProductVoucher(v).code === code) : undefined;
  if (hit && !isSecret(hit)) return { ok: false, message: "Voucher ini sudah otomatis terpasang di baris Voucher." };
  const v = hit ? toProductVoucher(hit) : null;
  if (!v || v.value <= 0) return { ok: false, message: "Kode voucher tidak ditemukan atau sudah berakhir." };
  return { ok: true, voucher: v };
}

/** Voucher ongkir toko: ongkir_cod untuk COD, ongkir_tf untuk bayar online. */
export function shipVouchers(settings: { vouchers?: unknown }, now: Date): ShipVouchers {
  const out: ShipVouchers = { cod: { value: 0, min: 0 }, online: { value: 0, min: 0 } };
  for (const v of activeVouchers(settings, now)) {
    const s = { value: Math.max(0, int(v.value)), min: Math.max(0, int(v.min)) };
    if (v.type === "ongkir_cod") out.cod = s;
    else if (v.type === "ongkir_tf") out.online = s;
  }
  return out;
}

export function voucherAmount(v: ProductVoucher, subtotal: number): number {
  if (subtotal <= 0 || subtotal < v.min) return 0;
  let d = v.type === "persen" ? (subtotal * v.value) / 100 : v.value;
  if (v.max > 0) d = Math.min(d, v.max);
  return Math.trunc(Math.min(Math.round(d), subtotal));
}

export function bestProductVoucher(vouchers: ProductVoucher[], subtotal: number): [number, string] {
  let best: [number, string] = [0, ""];
  for (const v of vouchers) {
    const d = voucherAmount(v, subtotal);
    if (d > best[0]) best = [d, v.code];
  }
  return best;
}

/** Biaya layanan = persen x (produk + ongkir), dibulatkan ke atas. */
export function serviceFee(percent: number, subtotal: number, shipping: number): number {
  const pct = Math.max(0, Number(percent) || 0);
  return pct > 0 ? Math.ceil(((subtotal + shipping) * pct) / 100) : 0;
}

export interface PricingInput {
  subtotal: number;
  shipping: number;
  isCod: boolean;
  useProd: boolean;
  useShip: boolean;
  vouchers: ProductVoucher[];
  ship: ShipVouchers;
  feePercent: number;
  /** Biaya lainnya (Rp), sama untuk semua order (COD & transfer). */
  otherFee?: number;
  /** Poin yang dipakai menukar produk (1 poin = Rp1), maks sisa harga produk setelah voucher. */
  pointsUsed?: number;
  /** Voucher khusus kode yang dimasukkan pembeli (ditambahkan ke voucher otomatis). */
  code?: ProductVoucher | null;
}

/**
 * Total akhir. Voucher produk terbaik (maks subtotal), voucher ongkir COD/online (maks ongkir),
 * biaya layanan HANYA untuk COD dari (produk + ongkir) SETELAH voucher, biaya lainnya untuk semua order.
 */
export function pricing(i: PricingInput) {
  const [vAuto, code] = i.useProd ? bestProductVoucher(i.vouchers, i.subtotal) : [0, ""];
  // Kode voucher: min. belanja dihitung dari subtotal; potongan tidak melebihi sisa harga produk.
  const vCode = i.code ? Math.min(voucherAmount(i.code, i.subtotal), i.subtotal - vAuto) : 0;
  const vProd = vAuto + vCode;
  const sv = i.isCod ? i.ship.cod : i.ship.online;
  const vShip = i.useShip && i.subtotal >= sv.min ? Math.min(i.shipping, sv.value) : 0;
  const points = Math.min(Math.max(0, Math.round(Number(i.pointsUsed) || 0)), i.subtotal - vProd);
  const fee = i.isCod ? serviceFee(i.feePercent, i.subtotal - vProd - points, i.shipping - vShip) : 0;
  const other = Math.max(0, Math.round(Number(i.otherFee) || 0));
  return {
    voucher_product: vProd,
    voucher_code: code,
    code_discount: vCode,
    voucher_shipping: vShip,
    service_fee: fee,
    other_fee: other,
    points_used: points,
    total: i.subtotal - vProd - points + i.shipping - vShip + fee + other,
  };
}

/** Kunci produk checkout untuk id dari browser, tidak peka huruf besar/kecil. null = tidak dikenal. */
export function productKey(products: Record<string, CheckoutProduct>, raw: unknown): string | null {
  const id = String(raw ?? "").trim();
  if (!id) return null;
  if (Object.prototype.hasOwnProperty.call(products, id)) return id;
  const low = id.toLowerCase();
  return Object.keys(products).find((k) => k.toLowerCase() === low) ?? null;
}

/** Input items [{id, qty}] -> baris tervalidasi. Id tak dikenal / qty <= 0 dibuang, id sama digabung, maks 50. */
export function buildLines(products: Record<string, CheckoutProduct>, raw: unknown): Line[] {
  if (!Array.isArray(raw)) return [];
  const lines = new Map<string, Line>();
  for (const it of raw) {
    if (!it || typeof it !== "object") continue;
    const id = productKey(products, (it as { id?: unknown }).id);
    const qty = Math.trunc(Number((it as { qty?: unknown }).qty) || 0);
    if (qty <= 0 || id === null) continue;
    const cur = lines.get(id);
    if (cur) cur.qty = Math.min(50, cur.qty + qty);
    else lines.set(id, { product: products[id], qty: Math.min(qty, 50) });
  }
  return [...lines.values()];
}

export interface Package { weight_grams: number; value: number; dimensions: [number, number, number] }

/** Berat (gram, min 100), nilai barang, dan dimensi paket dalam satuan Lincah. */
export function packageFromLines(lines: Line[], unit: string): Package {
  let weight = 0, value = 0, maxL = 1, maxW = 1, maxH = 1, volume = 0, hasDim = false;
  for (const { product: p, qty } of lines) {
    weight += p.weight * qty;
    value += p.price * qty;
    if (p.length > 0 || p.width > 0 || p.height > 0) hasDim = true;
    const l = p.length > 0 ? p.length : 1, w = p.width > 0 ? p.width : 1, h = p.height > 0 ? p.height : 1;
    maxL = Math.max(maxL, l); maxW = Math.max(maxW, w); maxH = Math.max(maxH, h);
    volume += l * w * h * qty;
  }
  let cm: [number, number, number] = [1, 1, 1];
  if (hasDim) {
    const base = Math.max(1, maxL * maxW);
    cm = [Math.max(1, Math.ceil(maxL)), Math.max(1, Math.ceil(maxW)), Math.max(1, Math.trunc(Math.max(maxH, Math.ceil(volume / base))))];
  }
  const mult = unit === "cm" ? 1 : unit === "m" ? 0.01 : 10;
  return {
    weight_grams: Math.max(100, Math.trunc(weight)),
    value: Math.trunc(value),
    dimensions: cm.map((v) => Math.max(1, Math.ceil(v * mult))) as [number, number, number],
  };
}

export interface EtaOptions { buffer: number; bufferRemote: number; remoteAreas: string; fallback: string }

/** Estimasi tampil = hari tercepat kurir s.d. hari terlama + buffer (wilayah jauh: buffer khusus). */
export function etaRange(etd: string, destLabel: string, o: EtaOptions): string {
  const re = /(\d+)(?:\s*-\s*(\d+))?/;
  let m = re.exec(String(etd ?? "").trim());
  if (!m || (Number(m[1]) === 0 && !m[2])) {
    m = re.exec(String(o.fallback ?? ""));
    if (!m) return "";
  }
  const min = Math.max(1, Number(m[1]));
  const max = Math.max(min, Number(m[2] ?? m[1]));
  let buffer = int(o.buffer);
  const label = String(destLabel ?? "").toLowerCase();
  for (const raw of String(o.remoteAreas ?? "").split(",")) {
    const area = raw.trim().toLowerCase();
    if (area && label && label.includes(area)) { buffer = int(o.bufferRemote); break; }
  }
  const end = max + Math.max(0, buffer);
  return end > min ? `${min}-${end}` : String(min);
}

/** Buang layanan kurir yang kodenya diawali salah satu nilai di pengaturan (mis. "JTR, SPS"). */
export function filterHidden(rates: Rate[], hide: string): Rate[] {
  const list = String(hide ?? "").split(",").map((v) => v.trim().toUpperCase()).filter(Boolean);
  if (!list.length) return rates;
  return rates.filter((r) => {
    const svc = (r.service !== "" ? r.service : r.service_name).toUpperCase();
    return !list.some((h) => svc.startsWith(h));
  });
}

export function normalizePhone(phone: unknown): string {
  let d = String(phone ?? "").replace(/\D+/g, "");
  if (d.startsWith("62")) d = "0" + d.slice(2);
  else if (d.startsWith("8")) d = "0" + d;
  return d;
}

/**
 * Opsi pengiriman ala Shopee: pembeli memilih Reguler / Hemat / Next Day, kurirnya dipilih otomatis
 * (tarif termurah di tiap opsi). Disepakati Rene 17 Des 2026:
 * Reguler = J&T EZ, JNE REG, JNE CTC (+ layanan lain yang tak dikenal) · Next Day = JNE YES, JNE CTCYES ·
 * Hemat = JNE OKE, JNE JTR (hanya bila lebih murah dari Reguler) · same day (SPS, CTCSPS) tidak ditampilkan.
 */
const SHIP_LABEL: Record<ShipGroup, string> = { reguler: "Reguler", hemat: "Hemat", nextday: "Next Day" };
const NEXTDAY = new Set(["YES", "CTCYES"]);
const HEMAT = new Set(["OKE", "JTR"]);
const SAMEDAY = new Set(["SPS", "CTCSPS"]);

export function groupRates(rates: Rate[]): Rate[] {
  const best: Partial<Record<ShipGroup, Rate>> = {};
  for (const r of rates) {
    const svc = (r.service !== "" ? r.service : r.service_name).toUpperCase().replace(/\s+/g, "");
    if (SAMEDAY.has(svc)) continue;
    // JTR>130 / JTR>200 = kargo JNE kelas berat: tetap kelompok Hemat.
    const g: ShipGroup = NEXTDAY.has(svc) ? "nextday" : HEMAT.has(svc) || svc.startsWith("JTR") ? "hemat" : "reguler";
    if (!best[g] || r.cost < best[g]!.cost) best[g] = r;
  }
  if (best.hemat && best.reguler && best.hemat.cost >= best.reguler.cost) delete best.hemat;
  return (["reguler", "hemat", "nextday"] as const).filter((g) => best[g]).map((g) => ({ ...best[g]!, group: g, group_label: SHIP_LABEL[g] }));
}
