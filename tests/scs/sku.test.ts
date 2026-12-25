import { describe, expect, it } from "vitest";
import { scsItems } from "@/lib/scs/sku";

const it1 = (sku: string, price: number, qty = 1) => ({ id: "x", name: "Produk", price, qty, weight: 100, sku });
const total = (r: ReturnType<typeof scsItems>) => r.items.reduce((s, i) => s + i.qty * i.price, 0) - r.extraDiscount;

describe("SKU website -> master SCS", () => {
  it("nama item dipotong maksimal 200 huruf (batas SCS), juga nama bundling", () => {
    const long = "Reglow Rice PDRN ".repeat(20);
    const r = scsItems([it1("RG-PDRN", 333000), it1("RG-IW-20 RG-PG-20", 185000)].map((x) => ({ ...x, name: long })));
    for (const i of r.items) expect(new TextEncoder().encode(i.name).length).toBeLessThanOrEqual(200);
    const dash = scsItems([{ ...it1("RG-PDRN", 1), name: "Reglow – Paket “PDRN” … ".repeat(15) }]).items[0].name;
    expect(new TextEncoder().encode(dash).length).toBeLessThanOrEqual(200);
    expect(dash.endsWith("...")).toBe(true);
    expect(r.items[1].name.endsWith("(bundling)")).toBe(true);
  });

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

  it("SKU kosong dan kode yang tidak ada di daftar SCS tidak ditebak", () => {
    expect(scsItems([{ id: "shp-9", name: "A", price: 1, qty: 1, weight: 1 }]).items[0].sku).toBe("shp-9");
    expect(scsItems([it1("RG-CB-30 BUT-NB-4", 200000)]).items[0].sku).toBe("RG-CB-30 BUT-NB-4");
    expect(scsItems([it1("NED-RG-CEH-100", 99000)]).items[0].sku).toBe("NED-RG-CEH-100");
  });

  it("Reglow: contoh SCS RG-IW-20 RG-PG-20 (185.000) jadi 95.000 + 90.000", () => {
    const r = scsItems([it1("RG-IW-20 RG-PG-20", 185000)], new Map([["RG-IW-20", 95000], ["RG-PG-20", 90000]]));
    expect(r.items.map((i) => [i.sku, i.qty, i.price])).toEqual([["RG-IW-20", 1, 95000], ["RG-PG-20", 1, 90000]]);
    expect(r.extraDiscount).toBe(0);
  });

  it("Reglow: paket RG-PDRN dikirim utuh, juga sebagai isi paket gabungan; SKU TIDAK diganti penggantinya", () => {
    expect(scsItems([it1("RG-PDRN", 333000)]).items[0].sku).toBe("RG-PDRN");
    expect(scsItems([it1("RG-PDRN RG-SL-30", 400000)]).items.map((i) => i.sku)).toEqual(["RG-PDRN", "RG-SL-30"]);
    expect(scsItems([it1("NED-RG-TE-20", 129900)]).items[0].sku).toBe("RG-TE-20");
    expect(scsItems([it1("RG-SR", 90000)]).items[0].sku).toBe("RG-PG-20");
  });

  it("hadiah di dalam paket dikirim dengan harga 0, total tetap", () => {
    const r = scsItems([it1("RG-IW-20 RG-PG-20 RG-PCH", 185000, 2)], new Map([["RG-IW-20", 95000], ["RG-PG-20", 90000]]));
    expect(r.items.map((i) => [i.sku, i.qty, i.price])).toEqual([["RG-IW-20", 2, 95000], ["RG-PG-20", 2, 90000], ["RG-PCH", 2, 0]]);
    expect(total(r)).toBe(370000);
  });
});
