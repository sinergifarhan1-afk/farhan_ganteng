import { describe, expect, it } from "vitest";
import {
  bestProductVoucher, buildLines, etaRange, filterHidden, normalizePhone, packageFromLines, pricing, productVouchers, serviceFee, shipVouchers, voucherAmount,
  type CheckoutProduct, type ProductVoucher,
} from "@/lib/checkout/pricing";

const tiers: ProductVoucher[] = [
  { code: "DISKON10", label: "", type: "nominal", value: 10000, min: 60000, max: 0 },
  { code: "DISKON20", label: "", type: "nominal", value: 20000, min: 150000, max: 0 },
  { code: "DISKON25", label: "", type: "nominal", value: 25000, min: 200000, max: 0 },
];
const ship = { cod: { value: 10000, min: 0 }, online: { value: 20000, min: 0 } };

describe("pricing (sama dengan RGC_Settings::pricing)", () => {
  it("COD: voucher terbaik, voucher ongkir COD, biaya layanan setelah voucher", () => {
    expect(pricing({ subtotal: 200000, shipping: 15000, isCod: true, useProd: true, useShip: true, vouchers: tiers, ship, feePercent: 4 }))
      .toEqual({ voucher_product: 25000, voucher_code: "DISKON25", code_discount: 0, voucher_shipping: 10000, service_fee: 7200, other_fee: 0, points_used: 0, total: 187200 });
  });
  it("online: voucher ongkir maks sebesar ongkir, tanpa biaya layanan", () => {
    expect(pricing({ subtotal: 200000, shipping: 15000, isCod: false, useProd: true, useShip: true, vouchers: tiers, ship, feePercent: 4 }))
      .toEqual({ voucher_product: 25000, voucher_code: "DISKON25", code_discount: 0, voucher_shipping: 15000, service_fee: 0, other_fee: 0, points_used: 0, total: 175000 });
  });
  it("biaya lainnya: nominal tetap untuk COD dan transfer, di luar dasar biaya layanan", () => {
    const base = { subtotal: 200000, shipping: 15000, useProd: true, useShip: true, vouchers: tiers, ship, feePercent: 4, otherFee: 4000 };
    expect(pricing({ ...base, isCod: true })).toMatchObject({ service_fee: 7200, other_fee: 4000, total: 191200 });
    expect(pricing({ ...base, isCod: false })).toMatchObject({ service_fee: 0, other_fee: 4000, total: 179000 });
    expect(pricing({ ...base, isCod: false, otherFee: -5 })).toMatchObject({ other_fee: 0, total: 175000 });
  });
  it("tukar poin: harga produk dibayar poin, ongkir & biaya tetap dibayar, biaya layanan COD dari ongkir saja", () => {
    const base = { subtotal: 74000, shipping: 15000, useProd: false, useShip: false, vouchers: tiers, ship, feePercent: 4, otherFee: 4000, pointsUsed: 74000 };
    expect(pricing({ ...base, isCod: false })).toMatchObject({ points_used: 74000, service_fee: 0, total: 19000 });
    expect(pricing({ ...base, isCod: true })).toMatchObject({ points_used: 74000, service_fee: 600, total: 19600 });
    expect(pricing({ ...base, isCod: false, pointsUsed: 999999 })).toMatchObject({ points_used: 74000 });
  });
  it("voucher dilepas pembeli = 0", () => {
    const r = pricing({ subtotal: 200000, shipping: 15000, isCod: false, useProd: false, useShip: false, vouchers: tiers, ship, feePercent: 4 });
    expect([r.voucher_product, r.voucher_code, r.voucher_shipping, r.total]).toEqual([0, "", 0, 215000]);
  });
  it("min belanja voucher ongkir", () => {
    const r = pricing({ subtotal: 50000, shipping: 15000, isCod: false, useProd: true, useShip: true, vouchers: tiers, ship: { ...ship, online: { value: 20000, min: 60000 } }, feePercent: 4 });
    expect(r.voucher_shipping).toBe(0);
    expect(r.voucher_product).toBe(0);
  });
  it("persen dengan batas maksimum", () => {
    expect(voucherAmount({ code: "P", label: "", type: "persen", value: 10, min: 0, max: 5000 }, 100000)).toBe(5000);
    expect(voucherAmount({ code: "N", label: "", type: "nominal", value: 50000, min: 0, max: 0 }, 30000)).toBe(30000);
    expect(bestProductVoucher(tiers, 160000)).toEqual([20000, "DISKON20"]);
    expect(serviceFee(4, 100001, 0)).toBe(4001);
    expect(serviceFee(0, 100000, 1000)).toBe(0);
  });
});

describe("voucher dari pengaturan toko", () => {
  const settings = { vouchers: [
    { code: "diskon10", type: "nominal", value: 10000, min: 60000, max: 0, label: "Diskon", until: null },
    { code: "LAMA", type: "nominal", value: 99000, min: 0, max: 0, label: "", until: "2026-12-15" },
    { code: "COD", type: "ongkir_cod", value: 10000, min: 0, max: 0, label: "", until: null },
    { code: "TF", type: "ongkir_tf", value: 20000, min: 50000, max: 0, label: "", until: null },
  ] };
  const now = new Date("2026-12-16T02:00:00+07:00");
  it("hanya nominal/persen yang masih berlaku", () => {
    expect(productVouchers(settings, now).map((v) => v.code)).toEqual(["DISKON10"]);
  });
  it("voucher ongkir COD dan transfer", () => {
    expect(shipVouchers(settings, now)).toEqual({ cod: { value: 10000, min: 0 }, online: { value: 20000, min: 50000 } });
    expect(shipVouchers({ vouchers: [] }, now)).toEqual({ cod: { value: 0, min: 0 }, online: { value: 0, min: 0 } });
  });
});

const prod = (id: string, over: Partial<CheckoutProduct> = {}): CheckoutProduct => ({
  id, name: id, price: 100000, weight: 200, length: 0, width: 0, height: 0, image: "", compare_price: 0, catalog: true, ...over,
});

describe("buildLines", () => {
  const products = { a: prod("a"), b: prod("b") };
  it("buang id tak dikenal dan qty tidak valid, gabung, maks 50", () => {
    const lines = buildLines(products, [{ id: "a", qty: 80 }, { id: "x", qty: 1 }, { id: "b", qty: 0 }, { id: "b", qty: -2 }, { id: "b", qty: "2" }, { id: "b", qty: 1.7 }]);
    expect(lines.map((l) => [l.product.id, l.qty])).toEqual([["a", 50], ["b", 3]]);
  });
  it("input bukan array", () => {
    expect(buildLines(products, null)).toEqual([]);
    expect(buildLines(products, "a:1")).toEqual([]);
  });
});

describe("paket, ETA, layanan, HP", () => {
  it("berat total dengan minimum 100 gram", () => {
    expect(packageFromLines([{ product: prod("a"), qty: 2 }], "mm")).toEqual({ weight_grams: 400, value: 200000, dimensions: [10, 10, 10] });
    expect(packageFromLines([{ product: prod("a", { weight: 50 }), qty: 1 }], "mm").weight_grams).toBe(100);
  });
  it("dimensi dalam mm", () => {
    expect(packageFromLines([{ product: prod("a", { length: 10, width: 5, height: 2 }), qty: 3 }], "mm").dimensions).toEqual([100, 50, 60]);
  });
  const eta = { buffer: 1, bufferRemote: 3, remoteAreas: "Papua, Maluku", fallback: "1" };
  it("estimasi tiba", () => {
    expect(etaRange("2-3", "Kab. Jayapura, Papua", eta)).toBe("2-6");
    expect(etaRange("", "Bogor", eta)).toBe("1-2");
    expect(etaRange("1", "Bogor", eta)).toBe("1-2");
    expect(etaRange("2-3 day", "Bogor", { ...eta, buffer: 0 })).toBe("2-3");
    expect(etaRange("2", "Bogor", { ...eta, buffer: 0 })).toBe("2");
  });
  it("layanan tersembunyi dibuang berdasar awalan", () => {
    const r = (service: string) => ({ key: service, courier: "jnt", courier_name: "JNT", service, service_name: service, cost: 1, etd: "" });
    expect(filterHidden([r("JTR"), r("EZ"), r("SPS-1")], "JTR, SPS").map((x) => x.service)).toEqual(["EZ"]);
  });
  it("normalisasi nomor HP", () => {
    expect(normalizePhone("+62 812-3456")).toBe("08123456");
    expect(normalizePhone("8123")).toBe("08123");
    expect(normalizePhone("0812")).toBe("0812");
  });
});
