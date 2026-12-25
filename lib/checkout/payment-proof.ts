/** Data bukti pembayaran satu order untuk tim finance: gabungan order di toko dan status langsung dari Midtrans. Murni, tanpa DB. */
import { mapStatus } from "./midtrans";
import type { OrderRow } from "./orders";
import { payLabel, rupiah, wibLabel } from "./service";

export interface ProofItem { name: string; qty: string; price: string; subtotal: string }

export interface PaymentProof {
  code: string;
  total: string;
  /** Akun Midtrans sandbox: gambar wajib diberi tanda uji coba. */
  sandbox: boolean;
  payment: [string, string][];
  items: ProofItem[];
  /** Ongkir, voucher, dan biaya lain. */
  extras: [string, string][];
  createdAt: string;
}

export class ProofError extends Error {
  constructor(message: string, readonly status = 409) { super(message); this.name = "ProofError"; }
}

/** Hanya huruf Latin dan tanda baca umum. Karakter lain (emoji dll.) membuat next/og mengambil font dari server luar. */
export function plain(v: unknown, max = 120): string {
  const s = String(v ?? "").normalize("NFKC").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-")
    .replace(/[^\x20-\x7E\u00C0-\u00FF]/g, " ").replace(/\s+/g, " ").trim();
  return s.length > max ? `${s.slice(0, max - 3).trimEnd()}...` : s;
}

/** "2026-12-18 09:39:00" dari Midtrans (sudah WIB). */
function midtransTime(v: unknown): string {
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})/.exec(String(v ?? ""));
  return m ? `${wibLabel(`${m[1]}T${m[2]}+07:00`)} WIB` : "";
}

function method(st: Record<string, unknown>): string {
  const type = String(st.payment_type ?? "");
  const va = Array.isArray(st.va_numbers) ? (st.va_numbers as { bank?: unknown }[])[0] : undefined;
  if (type === "bank_transfer") {
    const bank = plain(va?.bank ?? (st.permata_va_number ? "permata" : ""), 20).toUpperCase();
    return bank ? `Virtual Account ${bank}` : "Virtual Account";
  }
  if (type === "echannel") return "Virtual Account MANDIRI";
  return plain(payLabel(type), 40);
}

export function paymentProof(order: OrderRow, st: Record<string, unknown>, o: { now: Date; production: boolean }): PaymentProof {
  if (!st.transaction_status) {
    // Midtrans membalas 404 di status_code bila transaksi tidak ada; selain itu (mis. 401) masalahnya kunci atau layanan.
    if (String(st.status_code ?? "") === "404") throw new ProofError("Transaksi order ini tidak ditemukan di Midtrans.", 404);
    throw new ProofError(`Midtrans tidak memberi data transaksi (kode ${plain(st.status_code, 10) || "-"}: ${plain(st.status_message, 120) || "tanpa keterangan"}).`, 502);
  }
  if (String(st.order_id ?? "") !== order.order_code) throw new ProofError("Data Midtrans bukan milik order ini.");
  if (mapStatus(st) !== "paid") throw new ProofError(`Order ini tidak berstatus lunas di Midtrans (status: ${plain(st.transaction_status, 40)}).`);
  if (!plain(st.transaction_id)) throw new ProofError("Midtrans tidak mengirim ID transaksi. Coba lagi, atau cek dashboard Midtrans.", 502);
  const gross = Number(st.gross_amount ?? NaN);
  if (!Number.isFinite(gross)) throw new ProofError("Midtrans tidak mengirim nominal transaksi. Coba lagi, atau cek dashboard Midtrans.", 502);
  if (gross !== order.total) throw new ProofError(`Nominal di Midtrans (${rupiah(gross)}) tidak sama dengan total order (${rupiah(order.total)}). Cek dashboard Midtrans.`);

  const va = Array.isArray(st.va_numbers) ? (st.va_numbers as { va_number?: unknown }[])[0]?.va_number : undefined;
  const payment = ([
    ["Kode order", order.order_code],
    ["Nama pembeli", plain(order.customer_name, 80)],
    ["Waktu order", `${wibLabel(order.created_at)} WIB`],
    ["Metode bayar", method(st)],
    ["Nomor VA", plain(va ?? st.permata_va_number ?? st.bill_key, 40)],
    ["ID transaksi Midtrans", plain(st.transaction_id, 60)],
    ["Status Midtrans", plain(st.transaction_status, 40)],
    ["Waktu transaksi", midtransTime(st.transaction_time)],
    ["Waktu settlement", midtransTime(st.settlement_time)],
  ] as [string, string][]).filter(([, v]) => v);

  const minus = (n: number) => `-${rupiah(n)}`;
  const items = order.items.map((it) => ({
    name: plain(it.name), qty: String(Number(it.qty)), price: rupiah(Number(it.price)), subtotal: rupiah(Number(it.price) * Number(it.qty)),
  }));
  const extras: [string, string][] = [];
  extras.push([plain(`Ongkir ${order.courier_label ?? ""}`, 40), rupiah(order.shipping_cost)]);
  if (order.voucher_product) extras.push(["Voucher Produk", minus(order.voucher_product)]);
  if (order.voucher_shipping) extras.push(["Voucher Ongkir", minus(order.voucher_shipping)]);
  if (order.service_fee) extras.push(["Biaya Layanan", rupiah(order.service_fee)]);
  if (order.other_fee) extras.push(["Biaya Lainnya", rupiah(order.other_fee)]);
  if (order.points_used) extras.push(["Tukar Poin", minus(order.points_used)]);

  return { code: order.order_code, total: rupiah(gross), sandbox: !o.production, payment, items, extras, createdAt: `${wibLabel(o.now)} WIB` };
}
