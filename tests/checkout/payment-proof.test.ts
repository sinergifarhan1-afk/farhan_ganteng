import { describe, expect, it } from "vitest";
import type { OrderRow } from "@/lib/checkout/orders";
import { paymentProof, plain } from "@/lib/checkout/payment-proof";
import { proofHeight, proofImage, wrap } from "@/lib/checkout/payment-proof-image";

const order = {
  order_code: "CCK-261225-AAAAAA", customer_name: "Sari Dewi 🌸", created_at: new Date("2026-12-25T02:00:00Z"), courier_label: "JNE REG",
  items: [{ id: "1", name: "Amura Dark Spot Serum", price: 100000, qty: 2, weight: 200 }],
  subtotal: 200000, shipping_cost: 15000, voucher_product: 25000, voucher_shipping: 15000, service_fee: 7200, total: 182200,
} as unknown as OrderRow;
const st = {
  order_id: "CCK-261225-AAAAAA", transaction_id: "9aed5972-5b6a-401e-894b-a32c91ed1a3a", transaction_status: "settlement", fraud_status: "accept",
  gross_amount: "182200.00", payment_type: "bank_transfer", va_numbers: [{ bank: "bca", va_number: "812785002530231" }],
  transaction_time: "2026-12-25 09:01:00", settlement_time: "2026-12-25 09:05:30",
};
const o = { now: new Date("2026-12-25T05:00:00Z"), production: true };

describe("bukti pembayaran", () => {
  it("memuat data transaksi Midtrans dan rincian order", () => {
    const p = paymentProof(order, st, o);
    expect(Object.fromEntries(p.payment)).toMatchObject({
      "Kode order": "CCK-261225-AAAAAA", "Nama pembeli": "Sari Dewi", "Metode bayar": "Virtual Account BCA", "Nomor VA": "812785002530231",
      "ID transaksi Midtrans": st.transaction_id, "Waktu settlement": "25 Des 2026, 09:05 WIB",
    });
    expect(p.items).toEqual([{ name: "Amura Dark Spot Serum", qty: "2", price: "Rp100.000", subtotal: "Rp200.000" }]);
    expect(p.extras.map(([l]) => l)).toEqual(["Ongkir JNE REG", "Voucher Produk", "Voucher Ongkir", "Biaya Layanan"]);
    expect(p.sandbox).toBe(false);
  });
  it.each([
    ["belum lunas", { transaction_status: "pending" }, /tidak berstatus lunas/],
    ["sudah refund", { transaction_status: "refund" }, /tidak berstatus lunas/],
    ["capture yang masih ditinjau", { transaction_status: "capture", fraud_status: "challenge" }, /tidak berstatus lunas/],
    ["nominal beda", { gross_amount: "1000.00" }, /tidak sama/],
    ["nominal kosong", { gross_amount: undefined }, /tidak mengirim nominal/],
    ["nominal beda pecahan", { gross_amount: "182200.40" }, /tidak sama/],
    ["tanpa ID transaksi", { transaction_id: undefined }, /tidak mengirim ID/],
    ["tanpa kode order", { order_id: undefined }, /bukan milik/],
    ["chargeback", { transaction_status: "chargeback" }, /tidak berstatus lunas/],
    ["kunci ditolak", { transaction_status: undefined, status_code: "401", status_message: "Unknown Merchant" }, /kode 401: Unknown Merchant/],
    ["order lain", { order_id: "RGI-1" }, /bukan milik/],
    ["tidak ada di Midtrans", { transaction_status: undefined, status_code: "404" }, /tidak ditemukan/],
  ])("menolak: %s", (_n, over, msg) => {
    expect(() => paymentProof(order, { ...st, ...over }, o)).toThrow(msg);
  });
  it("membuang karakter yang memicu unduhan font dari luar", () => {
    expect(plain("Serum ✨ “Glow” – 日本 30ml")).toBe('Serum "Glow" - 30ml');
  });
  it("nama produk panjang turun baris tanpa kehilangan huruf", () => {
    const name = `PAKET LENGKAP SKINCARE DARK SPOT ${"X".repeat(60)} serum`;
    const lines = wrap(name, 440, 24);
    expect(lines.length).toBeGreaterThan(2);
    expect(lines.join("").replace(/ /g, "")).toBe(name.replace(/ /g, ""));
  });
  it("menghasilkan PNG dan bertambah tinggi untuk banyak produk", async () => {
    const p = paymentProof(order, st, o);
    const buf = Buffer.from(await (await proofImage(p, { name: "Toko", domain: "bydokshin.com" })).arrayBuffer());
    expect(buf.subarray(1, 4).toString()).toBe("PNG");
    expect(proofHeight({ ...p, items: [...p.items, ...p.items] })).toBeGreaterThan(proofHeight(p));
  });
});
