import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db/server";
import { getCheckoutSettings } from "@/lib/checkout/config";
import { localPhone, setupLinkCustomer } from "@/lib/customer/account";
import { currentStore } from "@/lib/store/site";
import { AkunSetup } from "../akun-client";

export const metadata: Metadata = { title: `Buat Password | ${currentStore().title}`, robots: { index: false, follow: false }, referrer: "no-referrer" };

async function Atur({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  await connection();
  const conn = db();
  const token = String((await searchParams).t ?? "");
  const c = await setupLinkCustomer(conn, token);
  const cs = String((await getCheckoutSettings(conn)).admin_whatsapp || "").replace(/\D/g, "");
  return <AkunSetup token={c ? token : ""} name={c?.name ?? ""} phone={c ? localPhone(c.phone) : ""} cs={cs} />;
}

export default function Page(props: { searchParams: Promise<{ t?: string }> }) {
  return <Suspense fallback={null}><Atur {...props} /></Suspense>;
}
