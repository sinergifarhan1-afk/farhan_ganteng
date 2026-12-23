import type { Metadata } from "next";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db/server";
import { getCheckoutSettings } from "@/lib/checkout/config";
import { getSettings } from "@/lib/settings";
import { customerOrders, localPhone, sessionCustomer } from "@/lib/customer/account";
import { COOKIE } from "@/lib/customer/http";
import { orderSteps, reorderUrl } from "@/lib/customer/view";
import { currentStore } from "@/lib/store/site";
import { pointBalance, pointHistory, syncEarnedPoints } from "@/lib/customer/points";
import { checkoutProducts } from "@/lib/checkout/catalog";
import { mediaUrl } from "@/lib/store/media";
import { AkunLogin, AkunView, type OrderCard, type PointRow, type Reward } from "./akun-client";

export const metadata: Metadata = { title: `Pesanan Saya | ${currentStore().title}`, robots: { index: false, follow: false } };

async function Akun() {
  await connection();
  const conn = db();
  const site = currentStore();
  const store = await getSettings(conn, site);
  const cs = String((await getCheckoutSettings(conn)).admin_whatsapp || "").replace(/\D/g, "");
  const storeName = String(store.store_name || site.title);
  const c = await sessionCustomer(conn, (await cookies()).get(COOKIE)?.value);
  if (!c) return <AkunLogin storeName={storeName} cs={cs} />;
  const orders: OrderCard[] = (await customerOrders(conn, site.id, c.phone)).map((o) => {
    const st = orderSteps(o);
    const items = (Array.isArray(o.items) ? o.items : []) as { id: string; name: string; price: number; qty: number }[];
    return {
      code: o.order_code, created: new Date(o.created_at).toISOString(), total: o.total, status: st.label, tone: st.tone,
      steps: st.steps.map((s) => ({ title: s.title, done: s.done })), resi: o.resi, courier: o.courier_label,
      canTrack: !!o.resi || !!o.lincah_order_id, pending: o.payment_status === "pending",
      items: items.map((i) => ({ name: String(i.name), qty: Number(i.qty), price: Number(i.price) })),
      reorder: reorderUrl(items.map((i) => ({ id: String(i.id), qty: Number(i.qty) }))),
    };
  });
  // Poin: masuk otomatis untuk pesanan yang sudah diterima (sejak tanggal fitur aktif, WIB).
  const settings = await getCheckoutSettings(conn);
  const since = settings.points_since ? new Date(`${settings.points_since}T00:00:00+07:00`) : null;
  let points = 0;
  let history: PointRow[] = [];
  let rewards: Reward[] = [];
  if (since) {
    await syncEarnedPoints(conn, site.id, c.phone, since).catch(() => 0);
    points = await pointBalance(conn, site.id, c.phone).catch(() => 0);
    history = (await pointHistory(conn, site.id, c.phone, 30).catch(() => [])).map((h) => ({ reason: h.reason, delta: h.delta, code: h.order_code, at: new Date(h.created_at).toISOString() }));
    const products = await checkoutProducts(conn, new Date(), mediaUrl, site.brands).catch(() => ({}));
    rewards = Object.values(products)
      .filter((p) => p.catalog && p.price > 0 && (p.stock === undefined || p.stock === null || p.stock > 0))
      .sort((a, b) => a.price - b.price)
      .map((p) => ({ id: p.id, name: p.name, image: p.image, points: p.price }));
  }
  return (
    <AkunView storeName={storeName} cs={cs} name={c.name} email={c.email ?? ""} phone={localPhone(c.phone)} mustChange={c.must_change} orders={orders}
      points={since ? { balance: points, history, rewards, since: settings.points_since } : null}
      social={{ instagram: settings.instagram_url || "", tiktok: settings.tiktok_url || "" }} />
  );
}

export default function Page() {
  return <Suspense fallback={null}><Akun /></Suspense>;
}
