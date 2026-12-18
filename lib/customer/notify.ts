/**
 * Kirim akses akun ke pembeli lewat WhatsApp resmi, melalui workflow n8n.
 * Akun baru / belum punya password: link pribadi sekali pakai untuk membuat password (setup_url).
 * Akun yang sudah punya password: hanya info pesanan + link login. Password tidak pernah dikirim.
 * Situs hanya memanggil webhook n8n (header X-Reglow-Secret); n8n yang mengirim template WhatsApp.
 */
import type { Db } from "@/lib/db/sql";
import { addLog, getOrder } from "@/lib/checkout/orders";
import { createSetupLink, ensureCustomer, localPhone } from "./account";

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

const base = (d: AccessDeps) => d.siteUrl.replace(/\/$/, "");
const setupUrl = (d: AccessDeps, token: string) => `${base(d)}/akun/atur?t=${encodeURIComponent(token)}`;

function payload(d: AccessDeps, o: { order_code: string; customer_name: string; total: number; payment_status: string }, phone: string) {
  return {
    order_code: o.order_code, customer_name: o.customer_name, total: Number(o.total), payment_status: o.payment_status,
    phone, username: localPhone(phone), login_url: `${base(d)}/akun`, store_name: d.storeName,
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
  const link = acc.needsSetup ? setupUrl(d, await createSetupLink(d.db, acc.id, now)) : null;
  const ok = await post(d, { event: "order_created", new_account: acc.created, setup_url: link, ...payload(d, o, acc.phone) });
  await addLog(d.db, orderId, ok
    ? `Akses akun ${link ? "(link buat password)" : "(akun lama, info pesanan)"} dikirim ke WhatsApp lewat n8n.`
    : "Kirim akses akun ke n8n gagal. Kirim ulang dari halaman order.", now);
  return ok ? "sent" : "failed";
}

/** Admin: buat link buat/ganti password baru dan kirim ulang. Link dikembalikan untuk dikirim manual bila n8n gagal. */
export async function resendAccess(d: AccessDeps, orderId: number): Promise<{ sent: boolean; phone: string; username: string; setup_url: string; login_url: string }> {
  const now = (d.now ?? (() => new Date()))();
  const o = await getOrder(d.db, orderId);
  if (!o) throw new Error("Order tidak ditemukan.");
  const acc = await ensureCustomer(d.db, String(o.store_id || d.site || "reglow"), o.customer_phone, o.customer_name, now);
  const link = setupUrl(d, await createSetupLink(d.db, acc.id, now));
  const body = payload(d, o, acc.phone);
  const sent = await post(d, { event: "access_reset", new_account: acc.created, setup_url: link, ...body });
  await addLog(d.db, orderId, sent ? "Link buat password akun dikirim ulang lewat n8n." : "Link buat password akun dibuat ulang oleh admin.", now);
  return { sent, phone: acc.phone, username: body.username, setup_url: link, login_url: body.login_url };
}
