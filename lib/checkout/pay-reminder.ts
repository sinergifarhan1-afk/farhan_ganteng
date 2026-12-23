/**
 * Pengingat bayar lewat WhatsApp: order transfer yang belum dibayar 1 jam setelah dibuat dikirimi satu pesan
 * (template n8n "pengingat_bayar") berisi link halaman pembayaran. Dipicu berkala oleh n8n lewat
 * POST /api/checkout/pay-reminders; situs memilih order yang jatuh tempo lalu memanggil webhook n8n per order.
 * Satu order dikirim sekali (kolom pay_reminder_sent_at); gagal kirim dicoba lagi, maksimal 3 kali.
 */
import { timingSafeEqual } from "node:crypto";
import type { Db } from "@/lib/db/sql";
import { addLog } from "./orders";
import { normalizePhone } from "@/lib/customer/account";
import { rupiah } from "./service";

export interface ReminderHook { url: string; secret: string }
export interface PayReminderDeps {
  db: Db; fetch?: typeof fetch; now: () => Date; siteUrl: string; hook: ReminderHook;
  /** Menit setelah order dibuat sebelum pengingat dikirim. */
  afterMinutes: number;
  /** Masa berlaku pembayaran (menit). Order yang lebih tua tidak diingatkan. */
  expiryMinutes: number;
}

const MAX_TRIES = 3;
const BATCH = 20;
let colDone = false;
export async function ensureReminderColumns(db: Db): Promise<void> {
  if (colDone) return;
  await db.query("alter table orders add column if not exists pay_reminder_sent_at timestamptz");
  await db.query("alter table orders add column if not exists pay_reminder_tries int not null default 0");
  colDone = true;
}

export async function sendPayReminders(d: PayReminderDeps): Promise<{ sent: number; failed: number }> {
  const out = { sent: 0, failed: 0 };
  if (!d.hook.url || !d.hook.secret) return out;
  await ensureReminderColumns(d.db);
  const now = d.now();
  const due = new Date(now.getTime() - d.afterMinutes * 60_000).toISOString();
  const oldest = new Date(now.getTime() - d.expiryMinutes * 60_000).toISOString();
  const rows = await d.db.query<{ id: number; order_code: string; customer_name: string; customer_phone: string; total: string }>(
    `select o.id, o.order_code, o.customer_name, o.customer_phone, o.total from orders o
      where o.payment_status = 'pending' and o.pay_reminder_sent_at is null and o.pay_reminder_tries < ${MAX_TRIES}
        and o.created_at <= $1 and o.created_at > $2
        and coalesce((o.payment_info->>'expires_at')::timestamptz, 'infinity'::timestamptz) > $3
        and not exists (
          select 1 from orders x where x.customer_phone = o.customer_phone and x.id <> o.id
             and x.payment_status in ('paid', 'cod') and x.created_at >= o.created_at)
      order by o.created_at limit ${BATCH}`,
    [due, oldest, now.toISOString()]);
  const site = d.siteUrl.replace(/\/$/, "");

  for (const o of rows) {
    // Klaim: hanya satu proses yang mengirim untuk order ini.
    const [claimed] = await d.db.query<{ id: number }>(
      "update orders set pay_reminder_sent_at = $2 where id = $1 and pay_reminder_sent_at is null and payment_status = 'pending' returning id",
      [o.id, now.toISOString()]);
    if (!claimed) continue;
    try {
      const phone = normalizePhone(o.customer_phone);
      if (!phone) throw new Error("nomor WhatsApp tidak valid");
      const res = await (d.fetch ?? fetch)(d.hook.url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-reglow-secret": d.hook.secret },
        body: JSON.stringify({
          type: "pay_reminder",
          phone,
          customer_name: (o.customer_name || "Kak").trim().split(/\s+/)[0],
          order_code: o.order_code,
          total: rupiah(Number(o.total)),
          pay_url: `${site}/terima-kasih?order=${encodeURIComponent(o.order_code)}`,
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`n8n menjawab HTTP ${res.status}`);
      await addLog(d.db, o.id, "Pengingat bayar WhatsApp terkirim (link halaman pembayaran).", now);
      out.sent++;
    } catch (e) {
      await d.db.query("update orders set pay_reminder_sent_at = null, pay_reminder_tries = pay_reminder_tries + 1 where id = $1", [o.id]);
      await addLog(d.db, o.id, `Pengingat bayar WhatsApp GAGAL: ${e instanceof Error ? e.message : "error"}.`, now);
      out.failed++;
    }
  }
  return out;
}

const same = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Dipanggil n8n berkala (header x-reglow-secret = rahasia webhook WhatsApp di admin). */
export async function payRemindersHttp(req: Request, d: PayReminderDeps): Promise<Response> {
  if (!d.hook.url || !d.hook.secret) return Response.json({ ok: false, error: "Pengingat bayar belum diatur di admin." }, { status: 503 });
  if (!same(req.headers.get("x-reglow-secret") ?? "", d.hook.secret)) return Response.json({ ok: false }, { status: 401 });
  return Response.json({ ok: true, ...(await sendPayReminders(d)) });
}
