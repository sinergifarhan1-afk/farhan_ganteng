import { connection } from "next/server";
import { httpCtx } from "@/lib/checkout/deps";
import { payRemindersHttp } from "@/lib/checkout/pay-reminder";

/** Pengingat bayar transfer via WhatsApp. Dipanggil n8n tiap 10 menit (lib/checkout/pay-reminder.ts). */
export async function POST(req: Request) {
  await connection();
  const d = await httpCtx().deps();
  return payRemindersHttp(req, {
    db: d.db, fetch: d.capiFetch, now: d.now, siteUrl: d.secrets.siteUrl,
    hook: { url: d.secrets.waReminderUrl ?? "", secret: d.secrets.waAccess?.secret ?? "" },
    afterMinutes: 60,
    expiryMinutes: d.settings.midtrans_expiry_minutes,
  });
}
