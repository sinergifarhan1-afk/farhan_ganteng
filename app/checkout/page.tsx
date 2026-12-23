import type { Metadata } from "next";
import { cookies } from "next/headers";
import { sessionCustomer } from "@/lib/customer/account";
import { COOKIE } from "@/lib/customer/http";
import { pointBalance } from "@/lib/customer/points";
import Script from "next/script";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db/server";
import { getSettings } from "@/lib/settings";
import { mediaUrl } from "@/lib/store/media";
import { checkoutProducts } from "@/lib/checkout/catalog";
import { getCheckoutSettings } from "@/lib/checkout/config";
import { withActiveChannels } from "@/lib/checkout/active-methods";
import { loadCheckoutSecrets } from "@/lib/checkout/secrets";
import { CHECKOUT_HTML } from "@/lib/checkout/markup";
import { checkoutConfig, safeJson } from "@/lib/checkout/page-config";
import { safePublicPixels } from "@/lib/meta/pixels";
import { currentStore } from "@/lib/store/site";
import { safeTiktokPixels } from "@/lib/track/tiktok-pixels";
import { TrackScript } from "@/components/track-script";

const site = currentStore();

export const metadata: Metadata = { title: `Checkout | ${site.title}`, robots: { index: false, follow: false } };

/** Data checkout (harga, voucher, metode bayar) dibaca saat request. */
async function Checkout({ params }: { params: Promise<{ tukar?: string }> }) {
  await connection();
  const tukar = (await params).tukar === "1";
  const conn = db();
  const now = new Date();
  const secrets = await loadCheckoutSecrets(conn);
  // Hanya metode yang aktif di akun Midtrans (dibaca dari Midtrans, disimpan 6 jam).
  const settings = await withActiveChannels(conn, await getCheckoutSettings(conn), secrets.midtrans);
  const store = await getSettings(conn, site);
  const products = await checkoutProducts(conn, now, mediaUrl, site.brands);
  const pixels = await safePublicPixels(conn, site);
  const tiktok = (await safeTiktokPixels(conn, site)).map((p) => p.pixel_code);
  const cfg = checkoutConfig({ settings, secrets, products, store, now, pixels });
  // ?tukar=1 dari menu Tukar Poin di /akun: harga produk dibayar poin akun yang masuk.
  const redeem = tukar && settings.points_since
    ? await (async () => {
      const c = await sessionCustomer(conn, (await cookies()).get(COOKIE)?.value).catch(() => null);
      return { loggedIn: !!c, balance: c ? await pointBalance(conn, site.id, c.phone) : 0 };
    })()
    : null;
  if (redeem) Object.assign(cfg, { redeem });
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: `window.RGCS_CONFIG=${safeJson(cfg)};` }} />
      <div dangerouslySetInnerHTML={{ __html: CHECKOUT_HTML }} />
      <TrackScript meta={pixels.map((p) => p.id)} tiktok={tiktok} />
      <Script src="/checkout/rgcs.js" strategy="afterInteractive" />
      <Script src="/checkout/lead.js" strategy="afterInteractive" />
    </>
  );
}

export default function CheckoutPage({ searchParams }: { searchParams: Promise<{ tukar?: string }> }) {
  return (
    <>
      <link rel="stylesheet" href="/checkout/rgcs.css" precedence="default" />
      <Suspense fallback={<div className="rgcs"><div className="rgcs-main"><div className="rgcs-card">Memuat checkout…</div></div></div>}>
        <Checkout params={searchParams} />
      </Suspense>
    </>
  );
}
