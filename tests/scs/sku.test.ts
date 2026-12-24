import { describe, expect, it } from "vitest";
import { scsItems } from "@/lib/scs/sku";

const it1 = (sku: string, price: number, qty = 1) => ({ id: "x", name: "Produk", price, qty, weight: 100, sku });
const total = (r: ReturnType<typeof scsItems>) => r.items.reduce((s, i) => s + i.qty * i.price, 0) - r.extraDiscount;

describe("SKU website -> master SCS", () => {
  it("kode singkat Shopee diganti SKU master SCS", () => {
    const r = scsItems([it1("AMBRT", 120000, 2)]);
    expect(r.items).toEqual([{ sku: "AM-BRT-20", name: "Produk", qty: 2, price: 120000 }]);
    expect(r.extraDiscount).toBe(0);
  });

  it("SKU yang sudah sama dengan master dibiarkan", () => {
    expect(scsItems([it1("AM-TS-20", 90000)]).items[0].sku).toBe("AM-TS-20");
    expect(scsItems([it1("AMPDRNC", 150000)]).items[0].sku).toBe("AMPDRNC");
  });

  it("bundling yang ada di master dikirim persis seperti di master", () => {
    expect(scsItems([it1("AMDSP AMPA AMHG", 300000)]).items).toEqual([{ sku: "AMDSP AMPA AMHG", name: "Produk", qty: 1, price: 300000 }]);
    expect(scsItems([it1("AMAMP AM-TS-20", 200000)]).items[0].sku).toBe("AMAMP  AM-TS-20");
  });

  it("bundling lain dipecah ke SKU satuan, harga dibagi menurut harga satuan, total tetap", () => {
    const r = scsItems([it1("AMDSP AMBRT AMHG", 250000, 2)], new Map([["AM-DSP-10", 100000], ["AM-BRT-20", 120000], ["AM-HG-30", 80000]]));
    expect(r.items.map((i) => [i.sku, i.qty])).toEqual([["AM-DSP-10", 2], ["AM-BRT-20", 2], ["AM-HG-30", 2]]);
    expect(r.items.map((i) => i.name)).toEqual(["Produk (bundling)", "Produk (bundling)", "Produk (bundling)"]);
    expect(total(r)).toBe(500000);
    expect(r.extraDiscount).toBeGreaterThanOrEqual(0);
  });

  it("twinpack \"AMRNP 2\" jadi 2 pcs, harga tidak habis dibagi ditutup lewat diskon", () => {
    const r = scsItems([it1("AMRNP 2", 199999)]);
    expect(r.items.map((i) => [i.sku, i.qty, i.price])).toEqual([["AM-RNP-30", 2, 100000]]);
    expect(total(r)).toBe(199999);
    expect(r.extraDiscount).toBe(1);
  });

  it("tanpa harga acuan dibagi rata", () => {
    const r = scsItems([it1("AMNG AMVC", 100001)]);
    expect(r.items.map((i) => i.sku)).toEqual(["AM-NG-20", "AM-VC-15"]);
    expect(total(r)).toBe(100001);
  });

  it("SKU merek lain (Reglow) dan kosong tidak diubah", () => {
    expect(scsItems([it1("RG-SPC-90 RG-SPB-150 RG-RJ-20", 200000)]).items[0].sku).toBe("RG-SPC-90 RG-SPB-150 RG-RJ-20");
    expect(scsItems([{ id: "shp-9", name: "A", price: 1, qty: 1, weight: 1 }]).items[0].sku).toBe("shp-9");
  });
});
