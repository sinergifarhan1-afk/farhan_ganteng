/**
 * Kirim akses akun (nomor + password) ke pembeli lewat WhatsApp resmi, melalui workflow n8n.
 * Situs hanya memanggil webhook n8n (header X-Reglow-Secret); n8n yang mengirim template WhatsApp.
 * Password tidak pernah ditulis ke log order.
 */
import type { Db } from "@/lib/db/sql";
import { addLog, getOrder } from "@/lib/checkout/orders";
import { ensureCustomer, localPhone, resetPassword } from "./account";

export interface AccessDeps {
  db: Db;
  /** URL webhook n8n ('' = belum diatur: akun tetap dibuat, pesan tidak dikirim). */
  url: string;
  secret: string;
  siteUrl: string;
  storeName: string;
  /** Toko order ini dibuat (store_id). */
  site: string;
  now?: () => Date;
  fetch?: typeof globalThis.fetch;
}

async function post(d: AccessDeps, body: Record<string, unknown>): Promise<boolean> {
  if (!d.url) return false;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 10_000);
  try {
    const r = await (d.fetch ?? globalThis.fetch)(d.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Reglow-Secret": d.secret },
      body: JSON.stringify(body),
      signal: ctl.signal,
    });
    return r.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}

function payload(d: AccessDeps, o: { order_code: string; customer_name: string; total: number; payment_status: string }, phone: string) {
  return {
    order_code: o.order_code, customer_name: o.customer_name, total: Number(o.total), payment_status: o.payment_status,
    phone, username: localPhone(phone), login_url: `${d.siteUrl.replace(/\/$/, "")}/akun`, store_name: d.storeName,
  };
}

/** Setelah pesanan dibuat: buat akun bila perlu lalu minta n8n mengirim WhatsApp. */
export async function notifyOrderAccess(d: AccessDeps, orderId: number): Promise<"sent" | "skipped" | "failed"> {
  const now = (d.now ?? (() => new Date()))();
  const o = await getOrder(d.db, orderId);
  if (!o) return "skipped";
  const store = String(o.store_id || d.site || "reglow");
  let acc;
  try {
    acc = await ensureCustomer(d.db, store, o.customer_phone, o.customer_name, now);
  } catch {
    await addLog(d.db, orderId, "Akses akun tidak dibuat: nomor WhatsApp tidak valid.", now);
    return "skipped";
  }
  if (!d.url) {
    await addLog(d.db, orderId, `Akses akun ${acc.created ? "dibuat" : "sudah ada"}; webhook WhatsApp (n8n) belum diatur, pesan tidak dikirim.`, now);
    return "skipped";
  }
  const ok = await post(d, { event: "order_created", new_account: acc.created, password: acc.password, ...payload(d, o, acc.phone) });
  await addLog(d.db, orderId, ok
    ? `Akses akun ${acc.created ? "baru (password awal)" : "(akun lama)"} dikirim ke WhatsApp lewat n8n.`
    : "Kirim akses akun ke n8n gagal. Kirim ulang dari halaman order.", now);
  return ok ? "sent" : "failed";
}

/** Admin: buat password baru dan kirim ulang. password dikembalikan untuk dikirim manual bila n8n gagal. */
export async function resendAccess(d: AccessDeps, orderId: number): Promise<{ sent: boolean; phone: string; username: string; password: string; login_url: string }> {
  const now = (d.now ?? (() => new Date()))();
  const o = await getOrder(d.db, orderId);
  if (!o) throw new Error("Order tidak ditemukan.");
  const acc = await ensureCustomer(d.db, String(o.store_id || d.site || "reglow"), o.customer_phone, o.customer_name, now);
  const password = acc.password ?? (await resetPassword(d.db, acc.id));
  const body = payload(d, o, acc.phone);
  const sent = await post(d, { event: "access_reset", new_account: acc.created, password, ...body });
  await addLog(d.db, orderId, sent ? "Akses akun dikirim ulang (password baru) lewat n8n." : "Password akun dibuat ulang oleh admin.", now);
  return { sent, phone: acc.phone, username: body.username, password, login_url: body.login_url };
}
