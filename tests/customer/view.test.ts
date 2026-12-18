import { describe, expect, it } from "vitest";
import { orderSteps, reorderUrl, trackHistory } from "@/lib/customer/view";

const o = (x: Record<string, unknown>) => ({ created_at: new Date("2026-12-01T03:00:00Z"), payment_status: "pending", paid_at: null, resi: "", shipping_status: "", lincah_order_id: "", items: [], ...x });

describe("timeline status pesanan", () => {
  it("menunggu pembayaran", () => {
    const s = orderSteps(o({}));
    expect(s.label).toBe("Menunggu Pembayaran");
    expect(s.steps.map((x) => [x.key, x.done])).toEqual([["dibuat", true], ["dibayar", false], ["dikemas", false], ["dikirim", false], ["diterima", false]]);
  });
  it("dibayar → dikemas → dikirim → diterima", () => {
    expect(orderSteps(o({ payment_status: "paid", paid_at: new Date() })).label).toBe("Dikemas");
    expect(orderSteps(o({ payment_status: "cod", lincah_order_id: "L1", shipping_status: "pickup" })).label).toBe("Dikemas");
    expect(orderSteps(o({ payment_status: "paid", resi: "JX123", shipping_status: "on_delivery" })).label).toBe("Dikirim");
    const done = orderSteps(o({ payment_status: "cod", resi: "JX1", shipping_status: "delivered" }));
    expect(done.label).toBe("Pesanan Diterima");
    expect(done.steps.every((x) => x.done)).toBe(true);
  });
  it("gagal / dibatalkan", () => {
    expect(orderSteps(o({ payment_status: "failed" })).label).toBe("Dibatalkan");
    expect(orderSteps(o({ payment_status: "refunded" })).label).toBe("Dana Dikembalikan");
  });
});

describe("riwayat resi dari Lincah", () => {
  it("mengambil daftar riwayat dari bentuk data yang umum, terbaru dulu", () => {
    const h = trackHistory({ data: { history: [
      { date: "2026-12-02 10:00", desc: "Paket diterima di gudang", city: "Jakarta" },
      { date: "2026-12-03 09:00", description: "Paket diantar kurir" },
    ] } });
    expect(h).toEqual([{ time: "2026-12-03 09:00", text: "Paket diantar kurir", place: "" }, { time: "2026-12-02 10:00", text: "Paket diterima di gudang", place: "Jakarta" }]);
    expect(trackHistory({ data: { manifest: [{ manifest_date: "2026-12-02", manifest_description: "X", city_name: "Bdg" }] } }))
      .toEqual([{ time: "2026-12-02", text: "X", place: "Bdg" }]);
    expect(trackHistory(null)).toEqual([]);
  });
});

describe("beli lagi", () => {
  it("link checkout dengan produk & jumlah yang sama", () => {
    expect(reorderUrl([{ id: "RGC-1", qty: 2 }, { id: "shp-9", qty: 1 }, { id: "RGC-1", qty: 1 }])).toBe("/checkout?rg_items=RGC-1%3A3%2Cshp-9%3A1&rg_keep=1");
    expect(reorderUrl([])).toBe("");
  });
});
