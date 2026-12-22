/**
 * WhatsApp otomatis saat closing: setelah order COD dibuat atau order online lunas, situs memanggil webhook n8n
 * ("Akses Akun Pelanggan Reglow (WhatsApp)") yang mengirim template WhatsApp resmi berisi ucapan terima kasih
 * dan link pantau pesanan (+ link buat password untuk pelanggan baru). Password tidak pernah dikirim.
 * Satu order dikirim sekali (kolom access_sent_at, sama dengan follow up manual di /admin/follow-up-akun).
 */
import type { Db } from "@/lib/db/sql";
import { addLog, getOrder } from "@/lib/checkout/orders";
import { createSetupLink, ensureCustomer } from "./account";
import { ensureColumn } from "./followup";

export interface AccessHook { url: string; secret: string }
export interface AutoAccessDeps { db: Db; fetch?: typeof fetch; now: () => Date; siteUrl: string; hook: AccessHook }

/** true = terkirim ke n8n. Tidak pernah melempar error. */
export async function sendAccessWebhook(d: AutoAccessDeps, orderId: number): Promise<boolean> {
  if (!d.hook.url || !d.hook.secret) return false;
  const now = d.now();
  try {
    await ensureColumn(d.db);
  } catch {
    return false;
  }
  // Klaim: hanya satu proses yang mengirim untuk order ini.
  const [claimed] = await d.db.query<{ id: number }>(
    "update orders set access_sent_at = $2 where id = $1 and access_sent_at is null and payment_status in ('cod', 'paid') returning id",
    [orderId, now.toISOString()],
  );
  if (!claimed) return false;
  const o = await getOrder(d.db, orderId);
  if (!o) return false;
  try {
    const store = String(o.store_id || "reglow");
    const acc = await ensureCustomer(d.db, store, o.customer_phone, o.customer_name, now);
    const site = d.siteUrl.replace(/\/$/, "");
    const setup = acc.needsSetup ? `${site}/akun/atur?t=${encodeURIComponent(await createSetupLink(d.db, acc.id, now))}` : "";
    const res = await (d.fetch ?? fetch)(d.hook.url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-reglow-secret": d.hook.secret },
      body: JSON.stringify({
        phone: acc.phone,
        customer_name: (o.customer_name || "Kak").trim().split(/\s+/)[0],
        order_code: o.order_code,
        store,
        setup_url: setup,
        login_url: `${site}/akun`,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`n8n menjawab HTTP ${res.status}`);
    await addLog(d.db, orderId, `WhatsApp otomatis terkirim ke pembeli (${setup ? "link buat password + pantau pesanan" : "link pantau pesanan"}).`, now);
    return true;
  } catch (e) {
    await d.db.query("update orders set access_sent_at = null where id = $1", [orderId]);
    await addLog(d.db, orderId, `WhatsApp otomatis GAGAL: ${e instanceof Error ? e.message : "error"}. Bisa dikirim manual dari Follow Up Akun.`, now);
    return false;
  }
}
