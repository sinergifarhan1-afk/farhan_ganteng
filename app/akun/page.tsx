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
import { AkunLogin, AkunView, type OrderCard } from "./akun-client";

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
  return <AkunView storeName={storeName} cs={cs} name={c.name} phone={localPhone(c.phone)} mustChange={c.must_change} orders={orders} />;
}

export default function Page() {
  return <Suspense fallback={null}><Akun /></Suspense>;
}
