import { z } from "zod";
import type { Db } from "@/lib/db/sql";
import { mapStatus } from "@/lib/checkout/midtrans";
import { addLog, getOrder, setPaymentStatusUnlessPaid, updateOrder } from "@/lib/checkout/orders";
import { markPaid, rupiah, ship, type CheckoutDeps } from "@/lib/checkout/service";

export const SHIPPING_STATUSES = ["", "diproses", "dikirim", "diterima", "retur"] as const;

export const setShippingInput = z.object({
  resi: z.string().trim().max(60, "Resi maksimal 60 karakter"),
  // Pilihan admin (SHIPPING_STATUSES) atau status yang datang dari Lincah, mis. "pickup".
  shipping_status: z.string().trim().max(30, "Status kirim maksimal 30 karakter"),
});

/** Isi resi & status kirim manual (dipakai saat ongkir RajaOngkir; RajaOngkir tidak membuat pengiriman). */
export async function setShipping(db: Db, id: number, input: z.input<typeof setShippingInput>): Promise<void> {
  const v = setShippingInput.parse(input);
  if (!(await getOrder(db, id))) throw new Error("Order tidak ditemukan.");
  await updateOrder(db, id, { resi: v.resi, shipping_status: v.shipping_status });
  await addLog(db, id, `Resi diisi admin: ${v.resi || "-"} (${v.shipping_status || "tanpa status"}).`);
}

/** Cek status langsung ke Midtrans; lunas hanya bila nominal cocok. Mengembalikan pesan untuk admin. */
export async function syncMidtrans(d: CheckoutDeps, id: number): Promise<string> {
  const o = await getOrder(d.db, id);
  if (!o) throw new Error("Order tidak ditemukan.");
  let st: Record<string, unknown>;
  try {
    st = await d.midtrans.getStatus(o.order_code);
  } catch (e) {
    return `Gagal cek Midtrans: ${e instanceof Error ? e.message : "error"}`;
  }
  if (!st.transaction_status) return `Gagal cek Midtrans: ${String(st.status_message ?? "tidak ada transaksi")}`;
  const mapped = mapStatus(st);
  const gross = Math.round(Number(st.gross_amount));
  if (gross !== o.total) {
    const warn = `PERINGATAN: Midtrans ${st.transaction_status} ${rupiah(gross)}, tidak sama dengan total order ${rupiah(o.total)}. Order tidak diubah.`;
    await addLog(d.db, id, warn);
    return warn;
  }
  if (mapped === "paid") await markPaid(d, o, String(st.payment_type ?? ""));
  else if (o.payment_status !== "cod") await setPaymentStatusUnlessPaid(d.db, id, mapped);
  return `Status Midtrans: ${st.transaction_status}`;
}

export async function shipLincah(d: CheckoutDeps, id: number): Promise<string> {
  if (!d.lincah) return "Lincah belum aktif di Pengaturan Checkout.";
  return (await ship(d, id)) ? "Pengiriman dibuat di Lincah." : "Gagal membuat pengiriman. Lihat log.";
}

export async function trackLincah(d: CheckoutDeps, id: number): Promise<string> {
  if (!d.lincah) return "Lincah belum aktif di Pengaturan Checkout.";
  const o = await getOrder(d.db, id);
  if (!o) throw new Error("Order tidak ditemukan.");
  try {
    const tr = await d.lincah.track(o.resi || o.lincah_order_id);
    await addLog(d.db, id, `Tracking: ${JSON.stringify(tr.data ?? tr)}`);
    return "Data tracking ditambahkan ke log.";
  } catch (e) {
    return `Gagal lacak: ${e instanceof Error ? e.message : "error"}`;
  }
}
