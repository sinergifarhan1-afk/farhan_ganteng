import { createHash, timingSafeEqual } from "node:crypto";
import type { CheckoutSettings } from "./config";
import type { OrderRow, PaymentStatus } from "./orders";

/** Metode yang bisa dipilih pembeli sebelum Snap dibuka. Kode = nilai enabled_payments Midtrans. */
export const PAY_METHODS: Record<string, { label: string; group: string; desc: string }> = {
  other_qris: { label: "QRIS", group: "QRIS & E-Wallet", desc: "Scan pakai e-wallet / m-banking apa saja" },
  gopay: { label: "GoPay", group: "QRIS & E-Wallet", desc: "" },
  shopeepay: { label: "ShopeePay", group: "QRIS & E-Wallet", desc: "" },
  bca_va: { label: "Bank BCA", group: "Transfer Bank (Virtual Account)", desc: "Dicek otomatis" },
  bni_va: { label: "Bank BNI", group: "Transfer Bank (Virtual Account)", desc: "Dicek otomatis" },
  bri_va: { label: "Bank BRI", group: "Transfer Bank (Virtual Account)", desc: "Dicek otomatis" },
  echannel: { label: "Bank Mandiri", group: "Transfer Bank (Virtual Account)", desc: "Dicek otomatis" },
  permata_va: { label: "Bank Permata", group: "Transfer Bank (Virtual Account)", desc: "Dicek otomatis" },
  cimb_va: { label: "Bank CIMB Niaga", group: "Transfer Bank (Virtual Account)", desc: "Dicek otomatis" },
  credit_card: { label: "Kartu Kredit/Debit", group: "Kartu", desc: "Visa, Mastercard, JCB" },
};

const list = (s: string) => String(s ?? "").split(",").map((v) => v.trim()).filter(Boolean);

/**
 * Metode yang ditampilkan: hanya yang aktif di akun Midtrans (midtrans_active, dari Snap Preferences), lalu disaring
 * "Metode yang ditampilkan" bila diisi admin. Urutan tetap seperti PAY_METHODS. Daftar Midtrans belum diketahui atau
 * tidak ada yang cocok sama sekali = semua (perilaku lama), supaya checkout tidak kosong.
 */
export function enabledMethods(settings: Pick<CheckoutSettings, "midtrans_enabled_payments"> & { midtrans_active?: string[] | null }) {
  const only = new Set(list(settings.midtrans_enabled_payments));
  const active = new Set(settings.midtrans_active ?? []);
  const useActive = Object.keys(PAY_METHODS).some((k) => active.has(k));
  return Object.fromEntries(Object.entries(PAY_METHODS).filter(([k]) => (!useActive || active.has(k)) && (!only.size || only.has(k))));
}

export const snapJsUrl = (production: boolean) =>
  production ? "https://app.midtrans.com/snap/snap.js" : "https://app.sandbox.midtrans.com/snap/snap.js";

interface SnapOptions { expiryMinutes: number; enabledPayments: string; onlyPayment: string; finishUrl: string }

/** Body transaksi Snap, port RGC_Midtrans::create_snap. Jumlah item_details = gross_amount. */
export function snapBody(order: OrderRow, o: SnapOptions) {
  const cut = (s: unknown, n: number) => Array.from(String(s ?? "")).slice(0, n).join("");
  const items: { id: string; price: number; quantity: number; name: string }[] = order.items.map((it) => ({
    id: cut(it.id, 50), price: Math.trunc(Number(it.price)), quantity: Math.trunc(Number(it.qty)), name: cut(it.name, 50),
  }));
  items.push({ id: "ONGKIR", price: Number(order.shipping_cost), quantity: 1, name: cut(`Ongkir ${order.courier.toUpperCase()} ${order.courier_service.toUpperCase()}`, 50) });
  if (Number(order.voucher_product) > 0) items.push({ id: "VOUCHER-PRODUCT", price: -Number(order.voucher_product), quantity: 1, name: "Voucher Produk" });
  if (Number(order.voucher_shipping) > 0) items.push({ id: "VOUCHER-SHIPPING", price: -Number(order.voucher_shipping), quantity: 1, name: "Voucher Ongkir" });
  if (Number(order.service_fee) > 0) items.push({ id: "BIAYA-LAYANAN", price: Number(order.service_fee), quantity: 1, name: "Biaya Layanan" });
  if (Number(order.other_fee) > 0) items.push({ id: "BIAYA-LAINNYA", price: Number(order.other_fee), quantity: 1, name: "Biaya Lainnya" });
  if (Number(order.points_used) > 0) items.push({ id: "TUKAR-POIN", price: -Number(order.points_used), quantity: 1, name: "Tukar Poin" });

  const name = cut(order.customer_name, 50);
  const customer: Record<string, unknown> = {
    first_name: name,
    phone: order.customer_phone,
    shipping_address: {
      first_name: name, phone: order.customer_phone, address: cut(order.address, 200), city: cut(order.district_label, 100), country_code: "IDN",
    },
  };
  if (order.customer_email) customer.email = order.customer_email;

  const body: {
    transaction_details: { order_id: string; gross_amount: number };
    item_details: typeof items;
    customer_details: Record<string, unknown>;
    expiry: { unit: "minute"; duration: number };
    enabled_payments?: string[];
    callbacks: { finish?: string };
  } = {
    transaction_details: { order_id: order.order_code, gross_amount: Number(order.total) },
    item_details: items,
    customer_details: customer,
    expiry: { unit: "minute", duration: Math.max(15, Math.trunc(Number(o.expiryMinutes) || 0)) },
    callbacks: {},
  };
  const enabled = list(o.enabledPayments);
  if (enabled.length) body.enabled_payments = enabled;
  if (o.onlyPayment && PAY_METHODS[o.onlyPayment]) body.enabled_payments = [o.onlyPayment];
  if (o.finishUrl) body.callbacks.finish = `${o.finishUrl}${o.finishUrl.includes("?") ? "&" : "?"}order=${encodeURIComponent(order.order_code)}`;
  return body;
}

/** Metode Virtual Account yang dibayar lewat Core API, supaya nomor VA tampil di halaman toko sendiri. */
export const VA_METHODS: Record<string, { bank: string; label: string }> = {
  bca_va: { bank: "bca", label: "Bank BCA" },
  bni_va: { bank: "bni", label: "Bank BNI" },
  bri_va: { bank: "bri", label: "Bank BRI" },
  permata_va: { bank: "permata", label: "Bank Permata" },
  cimb_va: { bank: "cimb", label: "Bank CIMB Niaga" },
  echannel: { bank: "mandiri", label: "Bank Mandiri" },
};

export interface VaInfo { type: "va"; method: string; bank: string; label: string; number: string; biller_code: string; expires_at: string }

/** Body /v2/charge untuk VA (bank_transfer) atau Mandiri Bill (echannel). Item & customer sama dengan Snap. */
export function chargeBody(order: OrderRow, method: string, expiryMinutes: number) {
  const va = VA_METHODS[method];
  if (!va) throw new MidtransError(`Metode ${method} bukan Virtual Account`, 400);
  const { transaction_details, item_details, customer_details } = snapBody(order, { expiryMinutes, enabledPayments: "", onlyPayment: "", finishUrl: "" });
  const base = {
    transaction_details, item_details, customer_details,
    custom_expiry: { expiry_duration: Math.max(15, Math.trunc(Number(expiryMinutes) || 0)), unit: "minute" },
  };
  return method === "echannel"
    ? { ...base, payment_type: "echannel", echannel: { bill_info1: "Pembayaran", bill_info2: order.order_code.slice(0, 18) } }
    : { ...base, payment_type: "bank_transfer", bank_transfer: { bank: va.bank } };
}

/** "2026-12-18 09:39:00" (WIB, dari Midtrans) -> ISO. Tidak ada: sekarang + masa berlaku. */
function expiryIso(v: unknown, now: Date, minutes: number): string {
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})/.exec(String(v ?? ""));
  const t = m ? Date.parse(`${m[1]}T${m[2]}+07:00`) : NaN;
  return new Date(Number.isNaN(t) ? now.getTime() + minutes * 60_000 : t).toISOString();
}

/** Respons /v2/charge -> info VA. null bila nomor VA tidak ada. */
export function parseCharge(method: string, d: Record<string, unknown>, now: Date, expiryMinutes: number): VaInfo | null {
  const va = VA_METHODS[method];
  if (!va) return null;
  const list = Array.isArray(d.va_numbers) ? (d.va_numbers as { va_number?: unknown }[]) : [];
  const number = String(list[0]?.va_number ?? d.permata_va_number ?? d.bill_key ?? "").trim();
  if (!number) return null;
  return {
    type: "va", method, bank: va.bank, label: va.label, number,
    biller_code: String(d.biller_code ?? "").trim(),
    expires_at: expiryIso(d.expiry_time, now, Math.max(15, Math.trunc(Number(expiryMinutes) || 0))),
  };
}

/** signature_key = SHA512(order_id + status_code + gross_amount + ServerKey). */
export function verifySignature(p: Record<string, unknown>, serverKey: string): boolean {
  if (!serverKey || !p.signature_key || p.order_id === undefined || p.status_code === undefined || p.gross_amount === undefined) return false;
  const expected = createHash("sha512").update(`${p.order_id}${p.status_code}${p.gross_amount}${serverKey}`).digest();
  const given = Buffer.from(String(p.signature_key), "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Status Midtrans -> status pembayaran internal. */
export function mapStatus(d: Record<string, unknown>): Exclude<PaymentStatus, "cod"> {
  const ts = String(d.transaction_status ?? "");
  const fraud = String(d.fraud_status ?? "accept");
  if (ts === "settlement") return "paid";
  if (ts === "capture") return fraud === "accept" ? "paid" : "pending";
  if (ts === "pending" || ts === "authorize") return "pending";
  if (ts === "refund" || ts === "partial_refund") return "refunded";
  if (["deny", "cancel", "expire", "failure"].includes(ts)) return "failed";
  return "pending";
}

export class MidtransError extends Error {
  constructor(message: string, readonly status = 502) { super(message); this.name = "MidtransError"; }
}

export interface MidtransClient {
  createSnap(order: OrderRow, onlyPayment: string, o: { expiryMinutes: number; enabledPayments: string }): Promise<{ token: string; redirect_url: string }>;
  /** Buat VA lewat Core API. Opsional: tanpa ini (atau bila gagal) checkout memakai Snap. */
  chargeVa?(order: OrderRow, method: string, o: { expiryMinutes: number }): Promise<VaInfo>;
  getStatus(orderCode: string): Promise<Record<string, unknown>>;
  /** Metode pembayaran yang aktif di akun (Snap Preferences: payment_channels.enabled). */
  getActiveChannels?(): Promise<string[]>;
}

interface Opts { serverKey: string; production: boolean; siteUrl: string; fetch?: typeof fetch }

export function midtrans({ serverKey, production, siteUrl, fetch: f = globalThis.fetch }: Opts): MidtransClient {
  const auth = "Basic " + Buffer.from(`${serverKey}:`).toString("base64");
  const snapUrl = production ? "https://app.midtrans.com/snap/v1/transactions" : "https://app.sandbox.midtrans.com/snap/v1/transactions";
  const apiBase = production ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com";
  const prefUrl = production ? "https://app.midtrans.com/snap/v3/merchant-preferences" : "https://app.sandbox.midtrans.com/snap/v3/merchant-preferences";

  return {
    async createSnap(order, onlyPayment, o) {
      const body = snapBody(order, { ...o, onlyPayment, finishUrl: `${siteUrl}/terima-kasih` });
      let res: Response;
      try {
        res = await f(snapUrl, {
          method: "POST",
          headers: {
            Accept: "application/json", "Content-Type": "application/json", Authorization: auth,
            // URL notifikasi situs ini ditambahkan tanpa menimpa URL di dashboard Midtrans.
            "X-Append-Notification": `${siteUrl}/api/checkout/midtrans-notify`,
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(30_000),
        });
      } catch {
        throw new MidtransError("Midtrans tidak bisa dihubungi.");
      }
      const data = (await res.json().catch(() => ({}))) as { token?: string; redirect_url?: string; error_messages?: string[] };
      if (res.status !== 201 || !data.token) {
        throw new MidtransError(data.error_messages?.length ? data.error_messages.join("; ") : `Midtrans error (HTTP ${res.status})`, res.status);
      }
      return { token: data.token, redirect_url: data.redirect_url ?? "" };
    },

    async chargeVa(order, method, o) {
      const body = chargeBody(order, method, o.expiryMinutes);
      let res: Response;
      try {
        res = await f(`${apiBase}/v2/charge`, {
          method: "POST",
          headers: {
            Accept: "application/json", "Content-Type": "application/json", Authorization: auth,
            "X-Append-Notification": `${siteUrl}/api/checkout/midtrans-notify`,
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(30_000),
        });
      } catch {
        throw new MidtransError("Midtrans tidak bisa dihubungi.");
      }
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      const info = String(data.status_code ?? "") === "201" ? parseCharge(method, data, new Date(), o.expiryMinutes) : null;
      if (!info) throw new MidtransError(String(data.status_message ?? `Midtrans error (HTTP ${res.status})`), res.status || 502);
      return info;
    },

    async getActiveChannels() {
      let res: Response;
      try {
        res = await f(prefUrl, { headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: auth }, signal: AbortSignal.timeout(10_000) });
      } catch {
        throw new MidtransError("Midtrans tidak bisa dihubungi.");
      }
      const data = (await res.json().catch(() => null)) as { payment_channels?: { name?: unknown; enabled?: unknown }[]; error_messages?: string[] } | null;
      if (!res.ok || !data || !Array.isArray(data.payment_channels)) {
        throw new MidtransError(data?.error_messages?.join("; ") || `Gagal membaca metode pembayaran Midtrans (HTTP ${res.status})`, res.status || 502);
      }
      return data.payment_channels.filter((c) => c && c.enabled === true && typeof c.name === "string").map((c) => String(c.name));
    },

    async getStatus(code) {
      let res: Response;
      try {
        res = await f(`${apiBase}/v2/${encodeURIComponent(code)}/status`, {
          headers: { Accept: "application/json", Authorization: auth }, signal: AbortSignal.timeout(20_000),
        });
      } catch {
        throw new MidtransError("Midtrans tidak bisa dihubungi.");
      }
      const data = await res.json().catch(() => null);
      if (!data || typeof data !== "object") throw new MidtransError("Respons status Midtrans tidak valid");
      return data as Record<string, unknown>;
    },
  };
}
