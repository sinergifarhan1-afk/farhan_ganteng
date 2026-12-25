import { notFound } from "next/navigation";
import { connection } from "next/server";
import { PopupManager } from "@/components/admin/popup-manager";
import { PushPanel } from "@/components/admin/push-panel";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { listPopups, popupsOn, productChoices } from "@/lib/push/popup";
import { listMessages } from "@/lib/push/send";
import { subscriberStats } from "@/lib/push/subscriptions";
import { vapidKeys } from "@/lib/push/vapid";
import { currentStore } from "@/lib/store/site";
import { toJakartaInput } from "@/lib/time";

export default async function PopupPage() {
  await connection();
  await requireAdmin("store");
  const site = currentStore();
  if (!site.popups) notFound();
  const conn = db();
  const popups = await listPopups(conn, site.id);
  const on = await popupsOn(conn, site.id);
  const products = await productChoices(conn, site.id);
  const stats = await subscriberStats(conn, site.id);
  const messages = await listMessages(conn, site.id);
  const { publicKey } = await vapidKeys(conn, site.id);
  return (
    <div className="popup-admin">
      <div><h1 className="h1">Pop-up dan Notifikasi</h1><p className="sub">Berlaku untuk {site.label} saja. Pop-up muncul sendiri sesuai aturannya, tidak pernah di checkout dan pembayaran.</p></div>
      <PopupManager on={on} rows={popups} products={products} now={toJakartaInput(new Date()) ?? ""} />
      <PushPanel stats={stats} messages={messages} publicKey={publicKey} askPush={on && popups.some((p) => p.enabled && p.ask_push)} />
    </div>
  );
}
